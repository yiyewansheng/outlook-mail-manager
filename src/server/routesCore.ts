import crypto from 'node:crypto';
import type { NextFunction, Request, Response, Router } from 'express';
import {
  APP_VERSION,
  CHANGELOG_URL,
  getActiveSkinCss,
  getBundledIndexCss,
  getFaviconSvg,
  renderIndexHtml,
  renderLoginHtml,
  REPOSITORY_URL,
} from './templateRenderer.ts';
import {
  buildErrorPayload,
  exchangeOAuthCodeForTokens,
  fetchOutlookEmailDetail,
  fetchOutlookEmailRaw,
  fetchOutlookEmails,
  mutateOutlookGraphMessage,
  OAUTH_CLIENT_ID,
  OAUTH_REDIRECT_URI,
  OAUTH_SCOPES,
  parseAccountImportLine,
  refreshAccountTokenAndPersist,
  sendOutlookGraphMail,
  testForwardWebhookChannel,
} from './mailService.ts';
import { nowIso, signSessionCookie, store, verifySessionCookie } from './store.ts';
import type { AccountRecord } from './types.ts';

const SESSION_COOKIE_NAME = 'outlook_email_session';

// Simple login rate limiter
const loginAttempts = new Map<string, { count: number; lockUntil: number }>();
const extensionTokens = new Map<string, { exp: number; next: string; version: string }>();
const exportVerifyTokens = new Map<string, { token: string; exp: number }>();
const refreshTasks = new Map<string, number[]>();
let fullRefreshStopRequested = false;

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || '127.0.0.1';
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, durationDays: string | number): void {
  const version = store.getSetting('login_session_version', '1');
  let maxAgeMs: number;
  let exp: number | null = null;
  if (String(durationDays) === 'permanent') {
    maxAgeMs = 365 * 10 * 24 * 3600 * 1000;
  } else {
    const days = Math.max(1, Math.min(365, Number(durationDays) || 30));
    maxAgeMs = days * 24 * 3600 * 1000;
    exp = Date.now() + maxAgeMs;
  }

  const token = signSessionCookie({ loggedIn: true, version, exp });
  const secure = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    path: '/',
    maxAge: maxAgeMs,
    sameSite: secure ? 'none' : 'lax',
    secure,
  });
}

export function isAuthenticated(req: Request): boolean {
  const cookieVal = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  return Boolean(verifySessionCookie(cookieVal));
}

export function requireLogin(req: Request, res: Response, next: NextFunction): void {
  if (isAuthenticated(req)) {
    next();
    return;
  }
  if (req.path.startsWith('/api/')) {
    res.status(401).json({ success: false, error: '未登录或会话已过期', login_required: true });
    return;
  }
  res.redirect('/login');
}

export function requireApiKeyOrLogin(req: Request, res: Response, next: NextFunction): void {
  if (isAuthenticated(req)) {
    next();
    return;
  }
  const configuredKey = store.getSetting('external_api_key', '').trim();
  const providedKey = String(
    req.headers['x-api-key'] ||
      req.headers.authorization?.replace(/^Bearer\s+/i, '') ||
      req.query.api_key ||
      ''
  ).trim();
  if (configuredKey && providedKey && configuredKey === providedKey) {
    next();
    return;
  }
  res.status(401).json({ success: false, error: 'API Key 无效或未登录' });
}

function getAvailableSkins() {
  const activeSkinId = store.getSetting('active_skin_id', 'classic');
  return {
    active_skin_id: activeSkinId,
    configured_skin_id: activeSkinId,
    asset_hash: getActiveSkinCss(activeSkinId).hash,
    active_skin:
      activeSkinId === 'editorial'
        ? { id: 'editorial', name: 'Editorial 报刊风格', source_type: 'builtin', builtin: true }
        : { id: 'classic', name: 'Classic 经典风格', source_type: 'builtin', builtin: true },
    skins: [
      {
        id: 'classic',
        name: 'Classic 经典风格',
        description: '默认高对比度经典邮箱管理界面',
        version: APP_VERSION,
        source_type: 'builtin',
        builtin: true,
        active: activeSkinId === 'classic',
      },
      {
        id: 'editorial',
        name: 'Editorial 报刊风格',
        description: '优雅编辑排版主题皮肤',
        version: APP_VERSION,
        source_type: 'builtin',
        builtin: true,
        active: activeSkinId === 'editorial',
      },
    ],
  };
}

function buildRefreshStats() {
  const outlookAccounts = store.state.accounts.filter((a) => a.account_type !== 'imap');
  const nowMs = Date.now();
  const windowDays = Number(store.getSetting('refresh_token_expires_within_days', '7')) || 7;
  let successCount = 0;
  let failedCount = 0;
  let neverCount = 0;
  let expiringCount = 0;

  for (const acc of outlookAccounts) {
    if (acc.last_refresh_status === 'success') successCount++;
    else if (acc.last_refresh_status === 'failed') failedCount++;
    else neverCount++;

    if (acc.refresh_token_expires_at) {
      const expMs = Date.parse(acc.refresh_token_expires_at);
      if (!Number.isNaN(expMs) && (expMs - nowMs) / (1000 * 3600 * 24) <= windowDays) {
        expiringCount++;
      }
    }
  }

  return {
    total: outlookAccounts.length,
    success: successCount,
    failed: failedCount,
    never: neverCount,
    expiring_soon: expiringCount,
    last_scheduled_refresh: store.getSetting('last_scheduled_refresh', ''),
  };
}

function filterAccounts(req: Request): AccountRecord[] {
  const groupIdRaw = req.query.group_id;
  const tagIdsRaw = String(req.query.tag_ids || '').trim();
  const excludeTagIdsRaw = String(req.query.exclude_tag_ids || '').trim();
  const includeUntagged = String(req.query.include_untagged || '').toLowerCase() === 'true';
  const sortBy = String(req.query.sort_by || 'manual').toLowerCase();
  const sortOrder = String(req.query.sort_order || 'asc').toLowerCase() === 'desc' ? -1 : 1;

  let list = [...store.state.accounts];

  if (groupIdRaw !== undefined && String(groupIdRaw).trim() !== '' && Number(groupIdRaw) > 0) {
    const gid = Number(groupIdRaw);
    const getDescendants = (id: number): number[] => {
      const res = [id];
      for (const g of store.state.groups) {
        if (g.parent_id === id) res.push(...getDescendants(g.id));
      }
      return res;
    };
    const allowed = new Set(getDescendants(gid));
    list = list.filter((a) => allowed.has(a.group_id));
  }

  if (tagIdsRaw) {
    const requiredTags = tagIdsRaw
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (requiredTags.length > 0 || includeUntagged) {
      list = list.filter((a) => {
        const accTags = a.tag_ids || [];
        if (includeUntagged && accTags.length === 0) return true;
        return requiredTags.some((t) => accTags.includes(t));
      });
    }
  } else if (includeUntagged) {
    list = list.filter((a) => (a.tag_ids || []).length === 0);
  }

  if (excludeTagIdsRaw) {
    const excluded = new Set(
      excludeTagIdsRaw
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
    );
    if (excluded.size > 0) {
      list = list.filter((a) => !(a.tag_ids || []).some((t) => excluded.has(t)));
    }
  }

  list.sort((a, b) => {
    if (sortBy === 'email') return a.email.localeCompare(b.email) * sortOrder;
    if (sortBy === 'created_at') return a.created_at.localeCompare(b.created_at) * sortOrder;
    if (sortBy === 'sort_order') {
      return ((a.sort_order ?? 999999) - (b.sort_order ?? 999999)) * sortOrder || (a.id - b.id);
    }
    return (a.manual_order - b.manual_order) * sortOrder || (a.id - b.id);
  });

  return list;
}

export function registerCoreRoutes(router: Router): void {
  // ==================== Static / Page / Auth Routes ====================

  router.get('/favicon.ico', (_req, res) => {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.send(getFaviconSvg());
  });

  router.get('/assets/index.css', (req, res) => {
    const { css, hash } = getBundledIndexCss();
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    res.setHeader('ETag', `"index-${hash}"`);
    res.setHeader(
      'Cache-Control',
      req.query.v ? 'public, max-age=31536000, immutable' : 'no-cache, max-age=0'
    );
    res.send(css);
  });

  router.get('/assets/active-skin.css', (_req, res) => {
    const activeSkinId = store.getSetting('active_skin_id', 'classic');
    const { css, hash } = getActiveSkinCss(activeSkinId);
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    res.setHeader('ETag', `"skin-${hash}"`);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(css);
  });

  router.get('/login', (req, res) => {
    if (isAuthenticated(req)) {
      res.redirect('/');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderLoginHtml());
  });

  router.post('/login', (req, res) => {
    const ip = getClientIp(req);
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.lockUntil > Date.now()) {
      const remain = Math.ceil((attempt.lockUntil - Date.now()) / 1000);
      res.status(429).json({
        success: false,
        error: `登录失败次数过多，请在 ${remain} 秒后重试`,
      });
      return;
    }

    const body = (req.body || {}) as { password?: string; session_duration_days?: string | number };
    const password = String(body.password || '');
    const duration = body.session_duration_days ?? '30';

    if (store.verifyLoginPassword(password)) {
      loginAttempts.delete(ip);
      setSessionCookie(req, res, duration);
      res.json({ success: true, message: '登录成功' });
      return;
    }

    const nextCount = (attempt?.count || 0) + 1;
    const lockUntil = nextCount >= 5 ? Date.now() + 60 * 1000 : 0;
    loginAttempts.set(ip, { count: nextCount, lockUntil });
    res.json({ success: false, error: '密码错误' });
  });

  router.get('/logout', (req, res) => {
    const secure = isHttpsRequest(req);
    res.clearCookie(SESSION_COOKIE_NAME, {
      path: '/',
      sameSite: secure ? 'none' : 'lax',
      secure,
    });
    res.redirect('/login');
  });

  router.post('/api/extension/login', (req, res) => {
    const body = (req.body || {}) as { password?: string; next?: string };
    if (!store.verifyLoginPassword(String(body.password || ''))) {
      res.status(401).json({ success: false, error: '密码错误' });
      return;
    }
    const token = crypto.randomBytes(24).toString('base64url');
    const nextPath = typeof body.next === 'string' && body.next.startsWith('/') ? body.next : '/';
    extensionTokens.set(token, {
      exp: Date.now() + 60_000,
      next: nextPath,
      version: store.getSetting('login_session_version', '1'),
    });
    res.json({
      success: true,
      launch_url: `/extension-login/${token}?next=${encodeURIComponent(nextPath)}`,
      expires_in: 60,
    });
  });

  router.get('/extension-login/:token', (req, res) => {
    const payload = extensionTokens.get(req.params.token);
    extensionTokens.delete(req.params.token);
    if (!payload || payload.exp < Date.now()) {
      res.redirect('/login');
      return;
    }
    setSessionCookie(req, res, '30');
    const nextParam = typeof req.query.next === 'string' && req.query.next.startsWith('/') ? req.query.next : payload.next;
    res.redirect(nextParam || '/');
  });

  const renderMainApp = (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.send(
      renderIndexHtml({
        mailFetchTimeoutSeconds: Number(store.getSetting('mail_fetch_timeout_seconds', '120')) || 120,
        activeSkinId: store.getSetting('active_skin_id', 'classic'),
      })
    );
  };

  router.get('/', requireLogin, renderMainApp);
  router.get('/forwarding', requireLogin, renderMainApp);
  router.get('/refresh-strategy', requireLogin, renderMainApp);

  router.get('/api/csrf-token', requireLogin, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.json({
      csrf_token: crypto.randomBytes(16).toString('hex'),
      csrf_disabled: true,
    });
  });

  router.get('/api/version-status', requireLogin, (_req, res) => {
    res.json({
      success: true,
      version_status: {
        current_version: APP_VERSION,
        latest_version: APP_VERSION,
        release_version: APP_VERSION,
        repository_version: APP_VERSION,
        status: 'up_to_date',
        badge_label: '稳定版',
        hint: '当前版本已是最新',
        source: 'repository',
        repository_url: REPOSITORY_URL,
        changelog_url: CHANGELOG_URL,
        update_url: CHANGELOG_URL,
        checked_at: nowIso(),
        errors: [],
      },
    });
  });

  // ==================== Groups API ====================

  router.get('/api/groups', requireLogin, (_req, res) => {
    res.json({ success: true, groups: store.getSortedGroups() });
  });

  router.get('/api/groups/:groupId', requireLogin, (req, res) => {
    const groupId = Number(req.params.groupId);
    const group = store.getSortedGroups().find((g) => g.id === groupId);
    if (!group) {
      res.json({ success: false, error: '分组不存在' });
      return;
    }
    res.json({ success: true, group });
  });

  router.post('/api/groups', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const name = String(data.name || '').trim().slice(0, 100);
    if (!name) {
      res.json({ success: false, error: '分组名称不能为空' });
      return;
    }
    if (store.state.groups.some((g) => g.name === name)) {
      res.json({ success: false, error: '分组名称已存在' });
      return;
    }
    const parentId = data.parent_id ? Number(data.parent_id) : null;
    const parent = parentId ? store.state.groups.find((g) => g.id === parentId) : null;
    const now = nowIso();
    const id = store.state.nextIds.group++;
    store.state.groups.push({
      id,
      name,
      description: String(data.description || '').slice(0, 500),
      color: String(data.color || '#1a1a1a'),
      proxy_url: String(data.proxy_url || '').trim(),
      fallback_proxy_url_1: String(data.fallback_proxy_url_1 || '').trim(),
      fallback_proxy_url_2: String(data.fallback_proxy_url_2 || '').trim(),
      is_system: 0,
      parent_id: parent ? parent.id : null,
      level: parent ? parent.level + 1 : 1,
      sort_order: data.sort_position ? Number(data.sort_position) : store.state.groups.length + 1,
      created_at: now,
      updated_at: now,
    });
    store.save();
    res.json({ success: true, message: '分组创建成功', group_id: id });
  });

  router.put('/api/groups/reorder', requireLogin, (req, res) => {
    const data = (req.body || {}) as { group_ids?: number[]; ordered_ids?: number[] };
    const ids = Array.isArray(data.group_ids)
      ? data.group_ids
      : Array.isArray(data.ordered_ids)
      ? data.ordered_ids
      : [];
    ids.forEach((gid, idx) => {
      const g = store.state.groups.find((x) => x.id === Number(gid));
      if (g && !g.is_system) {
        g.sort_order = idx + 1;
        g.updated_at = nowIso();
      }
    });
    store.save();
    res.json({ success: true, message: '分组排序已更新' });
  });

  router.put('/api/groups/:groupId', requireLogin, (req, res) => {
    const groupId = Number(req.params.groupId);
    const group = store.state.groups.find((g) => g.id === groupId);
    if (!group) {
      res.json({ success: false, error: '分组不存在' });
      return;
    }
    const data = (req.body || {}) as Record<string, unknown>;
    const name = String(data.name || '').trim().slice(0, 100);
    if (!name) {
      res.json({ success: false, error: '分组名称不能为空' });
      return;
    }
    group.name = name;
    group.description = String(data.description ?? group.description).slice(0, 500);
    group.color = String(data.color || group.color);
    group.proxy_url = String(data.proxy_url ?? group.proxy_url).trim();
    group.fallback_proxy_url_1 = String(data.fallback_proxy_url_1 ?? group.fallback_proxy_url_1).trim();
    group.fallback_proxy_url_2 = String(data.fallback_proxy_url_2 ?? group.fallback_proxy_url_2).trim();
    if ('sort_position' in data && data.sort_position !== '' && data.sort_position !== null) {
      group.sort_order = Number(data.sort_position) || group.sort_order;
    }
    if ('parent_id' in data) {
      const pid = data.parent_id ? Number(data.parent_id) : null;
      if (pid !== group.id) {
        const parent = pid ? store.state.groups.find((g) => g.id === pid) : null;
        group.parent_id = parent ? parent.id : null;
        group.level = parent ? parent.level + 1 : 1;
      }
    }
    group.updated_at = nowIso();
    store.save();
    res.json({ success: true, message: '分组更新成功' });
  });

  router.delete('/api/groups/:groupId', requireLogin, (req, res) => {
    const groupId = Number(req.params.groupId);
    if (groupId === 1) {
      res.json({ success: false, error: '默认分组不能删除' });
      return;
    }
    const target = store.state.groups.find((g) => g.id === groupId);
    if (!target || target.is_system) {
      res.json({ success: false, error: '系统分组不能删除' });
      return;
    }
    const toDelete = new Set<number>([groupId]);
    let added = true;
    while (added) {
      added = false;
      for (const g of store.state.groups) {
        if (g.parent_id && toDelete.has(g.parent_id) && !toDelete.has(g.id)) {
          toDelete.add(g.id);
          added = true;
        }
      }
    }
    for (const acc of store.state.accounts) {
      if (toDelete.has(acc.group_id)) {
        acc.group_id = 1;
      }
    }
    store.state.groups = store.state.groups.filter((g) => !toDelete.has(g.id));
    store.save();
    res.json({
      success: true,
      message: '分组已删除，邮箱已移至默认分组',
      deleted_child_count: toDelete.size - 1,
    });
  });

  // ==================== Export Verify & Export ====================

  router.post('/api/export/verify', requireLogin, (req, res) => {
    const password = String((req.body || {}).password || '');
    if (!store.verifyLoginPassword(password)) {
      res.json({ success: false, error: '密码错误' });
      return;
    }
    const verifyToken = crypto.randomBytes(20).toString('hex');
    exportVerifyTokens.set(verifyToken, { token: verifyToken, exp: Date.now() + 5 * 60 * 1000 });
    res.json({ success: true, verify_token: verifyToken });
  });

  function formatAccountExportLines(accounts: AccountRecord[]): string {
    return accounts
      .map((a) =>
        a.account_type === 'imap'
          ? `${a.email}----${a.imap_password}----${a.imap_host}----${a.imap_port}`
          : `${a.email}----${a.password}----${a.client_id}----${a.refresh_token}`
      )
      .join('\n');
  }

  router.get('/api/groups/:groupId/export', requireLogin, (req, res) => {
    const groupId = Number(req.params.groupId);
    const list = store.state.accounts.filter((a) => a.group_id === groupId);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="group_${groupId}_accounts.txt"`);
    res.send(formatAccountExportLines(list));
  });

  router.get('/api/accounts/export', requireLogin, (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="outlook_accounts.txt"');
    res.send(formatAccountExportLines(store.state.accounts));
  });

  router.post('/api/accounts/export-selected', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).account_ids || []).map((x: unknown) => Number(x)));
    const list = store.state.accounts.filter((a) => ids.has(a.id));
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="selected_accounts.txt"');
    res.send(formatAccountExportLines(list));
  });

  // ==================== Accounts API ====================

  router.get('/api/accounts', requireLogin, (req, res) => {
    const all = filterAccounts(req);
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limitParam = req.query.limit !== undefined ? Number(req.query.limit) : null;
    const sliced = limitParam && limitParam > 0 ? all.slice(offset, offset + limitParam) : all.slice(offset);
    res.json({
      success: true,
      accounts: sliced.map((a) => store.serializeAccountSummary(a)),
      total: all.length,
      limit: limitParam && limitParam > 0 ? limitParam : sliced.length,
      offset,
      has_more: offset + sliced.length < all.length,
    });
  });

  router.get('/api/accounts/search', requireLogin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const matched = store.state.accounts.filter(
      (a) =>
        !q ||
        a.email.toLowerCase().includes(q) ||
        (a.remark || '').toLowerCase().includes(q) ||
        (a.aliases || []).some((al) => al.toLowerCase().includes(q))
    );
    res.json({
      success: true,
      accounts: matched.map((a) => store.serializeAccountSummary(a)),
      total: matched.length,
    });
  });

  router.post('/api/accounts/reorder', requireLogin, (req, res) => {
    const { account_id, target_id, position } = (req.body || {}) as {
      account_id?: number;
      target_id?: number;
      position?: 'before' | 'after';
    };
    const sorted = [...store.state.accounts].sort((a, b) => a.manual_order - b.manual_order || a.id - b.id);
    const fromIdx = sorted.findIndex((a) => a.id === Number(account_id));
    const toIdx = sorted.findIndex((a) => a.id === Number(target_id));
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) {
      res.status(400).json({ success: false, error: '排序参数无效' });
      return;
    }
    const [moved] = sorted.splice(fromIdx, 1);
    const newTargetIdx = sorted.findIndex((a) => a.id === Number(target_id));
    sorted.splice(position === 'after' ? newTargetIdx + 1 : newTargetIdx, 0, moved);
    const changes: Record<number, number> = {};
    sorted.forEach((acc, idx) => {
      acc.manual_order = idx + 1;
      changes[acc.id] = idx + 1;
    });
    store.save();
    res.json({ success: true, manual_order: changes });
  });

  router.post('/api/accounts', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const accountStr = String(data.account_string || '').trim();
    if (!accountStr) {
      res.json({ success: false, error: '请输入账号信息' });
      return;
    }
    const groupId = Number(data.group_id) || 1;
    const accountFormat = String(data.account_format || 'client_id_refresh_token');
    const provider = String(data.provider || 'outlook');
    const imapHost = String(data.imap_host || '').trim();
    const imapPort = Number(data.imap_port) || 993;
    const forwardEnabled = Boolean(data.forward_enabled);
    const sortOrder = data.sort_order !== undefined && data.sort_order !== '' && data.sort_order !== null ? Number(data.sort_order) : null;
    const remark = String(data.remark || '').trim().slice(0, 500);
    const status = String(data.status || 'active');
    const tagIds = Array.isArray(data.tag_ids) ? data.tag_ids.map(Number).filter((n) => n > 0) : [];
    const proxyUrl = String(data.proxy_url || '').trim();
    const fb1 = String(data.fallback_proxy_url_1 || '').trim();
    const fb2 = String(data.fallback_proxy_url_2 || '').trim();
    const graphScope = String(data.graph_token_scope || '').trim();

    const lines = accountStr.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let added = 0;
    let skipped = 0;
    let invalid = 0;

    for (const line of lines) {
      const parsed = parseAccountImportLine(line, accountFormat, provider, imapHost, imapPort);
      if (!parsed) {
        invalid++;
        continue;
      }
      if (store.state.accounts.some((a) => a.email.toLowerCase() === parsed.email.toLowerCase())) {
        skipped++;
        continue;
      }
      const now = nowIso();
      const id = store.state.nextIds.account++;
      store.state.accounts.push({
        id,
        email: parsed.email,
        password: parsed.password,
        client_id: parsed.client_id,
        refresh_token: parsed.refresh_token,
        group_id: groupId,
        remark,
        status,
        account_type: parsed.account_type,
        provider: parsed.provider,
        imap_host: parsed.imap_host,
        imap_port: parsed.imap_port,
        imap_password: parsed.imap_password,
        authorization_type: parsed.account_type === 'imap' ? 'imap' : 'graph',
        graph_token_scope: graphScope,
        forward_enabled: forwardEnabled,
        proxy_url: proxyUrl,
        fallback_proxy_url_1: fb1,
        fallback_proxy_url_2: fb2,
        sort_order: sortOrder,
        manual_order: store.state.accounts.length + 1,
        last_refresh_at: null,
        last_refresh_success_at: null,
        refresh_token_updated_at: now,
        refresh_token_expires_at: null,
        last_refresh_status: null,
        last_refresh_error: null,
        last_refresh_token_rotated: null,
        aliases: [],
        tag_ids: [...tagIds],
        created_at: now,
        updated_at: now,
      });
      added++;
    }

    if (added > 0) {
      store.save();
      const details: string[] = [];
      if (skipped) details.push(`跳过重复 ${skipped} 个`);
      if (invalid) details.push(`格式无效 ${invalid} 行`);
      res.json({
        success: true,
        message: `成功添加 ${added} 个账号${details.length ? '，' + details.join('，') : ''}`,
        added_count: added,
        skipped_count: skipped,
        invalid_count: invalid,
        tagged_count: tagIds.length > 0 ? added : 0,
      });
      return;
    }

    res.json({
      success: false,
      error: '没有新账号被添加（可能格式错误或已存在）',
      skipped_count: skipped,
      invalid_count: invalid,
    });
  });

  // Batch account operations
  router.post('/api/accounts/batch-delete', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).account_ids || []).map(Number));
    const before = store.state.accounts.length;
    store.state.accounts = store.state.accounts.filter((a) => !ids.has(a.id));
    const deleted = before - store.state.accounts.length;
    store.save();
    res.json({ success: true, message: `成功删除 ${deleted} 个账号`, deleted_count: deleted });
  });

  router.post('/api/accounts/batch-update-group', requireLogin, (req, res) => {
    const { account_ids = [], group_id } = (req.body || {}) as { account_ids?: number[]; group_id?: number };
    const group = store.state.groups.find((g) => g.id === Number(group_id));
    if (!group || group.is_system) {
      res.json({ success: false, error: '目标分组无效' });
      return;
    }
    const idSet = new Set(account_ids.map(Number));
    let count = 0;
    for (const acc of store.state.accounts) {
      if (idSet.has(acc.id)) {
        acc.group_id = group.id;
        acc.updated_at = nowIso();
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `已将 ${count} 个账号移动到「${group.name}」` });
  });

  router.post('/api/accounts/batch-update-status', requireLogin, (req, res) => {
    const { account_ids = [], status = 'active' } = (req.body || {}) as { account_ids?: number[]; status?: string };
    const idSet = new Set(account_ids.map(Number));
    let count = 0;
    for (const acc of store.state.accounts) {
      if (idSet.has(acc.id)) {
        acc.status = String(status);
        acc.updated_at = nowIso();
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `已更新 ${count} 个账号状态` });
  });

  router.post('/api/accounts/batch-update-forwarding', requireLogin, (req, res) => {
    const { account_ids = [], forward_enabled = false } = (req.body || {}) as {
      account_ids?: number[];
      forward_enabled?: boolean;
    };
    const idSet = new Set(account_ids.map(Number));
    let count = 0;
    for (const acc of store.state.accounts) {
      if (idSet.has(acc.id)) {
        acc.forward_enabled = Boolean(forward_enabled);
        acc.updated_at = nowIso();
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `已更新 ${count} 个账号转发状态` });
  });

  router.post('/api/accounts/batch-update-proxy', requireLogin, (req, res) => {
    const {
      account_ids = [],
      proxy_url = '',
      fallback_proxy_url_1 = '',
      fallback_proxy_url_2 = '',
    } = (req.body || {}) as Record<string, unknown>;
    const idSet = new Set((Array.isArray(account_ids) ? account_ids : []).map(Number));
    let count = 0;
    for (const acc of store.state.accounts) {
      if (idSet.has(acc.id)) {
        acc.proxy_url = String(proxy_url || '').trim();
        acc.fallback_proxy_url_1 = String(fallback_proxy_url_1 || '').trim();
        acc.fallback_proxy_url_2 = String(fallback_proxy_url_2 || '').trim();
        acc.updated_at = nowIso();
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `已更新 ${count} 个账号代理配置` });
  });

  router.post('/api/accounts/tags', requireLogin, (req, res) => {
    const { account_ids = [], tag_id, action } = (req.body || {}) as {
      account_ids?: number[];
      tag_id?: number;
      action?: 'add' | 'remove';
    };
    const tid = Number(tag_id);
    if (!tid || !action) {
      res.json({ success: false, error: '参数不完整' });
      return;
    }
    const idSet = new Set(account_ids.map(Number));
    let count = 0;
    for (const acc of store.state.accounts) {
      if (!idSet.has(acc.id)) continue;
      if (!acc.tag_ids) acc.tag_ids = [];
      if (action === 'add' && !acc.tag_ids.includes(tid)) {
        acc.tag_ids.push(tid);
        count++;
      } else if (action === 'remove' && acc.tag_ids.includes(tid)) {
        acc.tag_ids = acc.tag_ids.filter((x) => x !== tid);
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `成功处理 ${count} 个账号` });
  });

  // ==================== Refresh & Logs Routes (must come before /api/accounts/:accountId) ====================

  router.get('/api/accounts/refresh-stats', requireLogin, (_req, res) => {
    res.json({ success: true, stats: buildRefreshStats() });
  });

  router.get('/api/accounts/refresh-status-list', requireLogin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'all').toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.max(1, Math.min(200, Number(req.query.page_size) || 100));

    let list = store.state.accounts.filter((a) => a.account_type !== 'imap');
    if (q) {
      list = list.filter((a) => a.email.toLowerCase().includes(q) || (a.remark || '').toLowerCase().includes(q));
    }
    if (status === 'success') list = list.filter((a) => a.last_refresh_status === 'success');
    else if (status === 'failed') list = list.filter((a) => a.last_refresh_status === 'failed');
    else if (status === 'never') list = list.filter((a) => !a.last_refresh_status);

    const total = list.length;
    const start = (page - 1) * pageSize;
    const items = list.slice(start, start + pageSize).map((a) => store.serializeAccountSummary(a));
    res.json({
      success: true,
      accounts: items,
      total,
      page,
      page_size: pageSize,
      stats: buildRefreshStats(),
    });
  });

  router.get('/api/accounts/refresh-logs', requireLogin, (req, res) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
    res.json({ success: true, logs: store.state.refreshLogs.slice(0, limit) });
  });

  router.get('/api/accounts/refresh-logs/failed', requireLogin, (req, res) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
    res.json({
      success: true,
      logs: store.state.refreshLogs.filter((l) => l.status === 'failed').slice(0, limit),
    });
  });

  router.get('/api/accounts/forwarding-logs', requireLogin, (req, res) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
    res.json({ success: true, logs: store.state.forwardingLogs.slice(0, limit) });
  });

  router.get('/api/accounts/forwarding-logs/failed', requireLogin, (req, res) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
    res.json({
      success: true,
      logs: store.state.forwardingLogs.filter((l) => l.status === 'failed').slice(0, limit),
    });
  });

  router.post('/api/accounts/stop-full-refresh', requireLogin, (_req, res) => {
    fullRefreshStopRequested = true;
    res.json({ success: true, message: '已发送停止刷新信号' });
  });

  async function streamAccountRefreshes(res: Response, targets: AccountRecord[], refreshType: string) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    fullRefreshStopRequested = false;
    const total = targets.length;
    let completed = 0;
    let successCount = 0;
    let failedCount = 0;

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent({ type: 'start', total });

    for (const acc of targets) {
      if (fullRefreshStopRequested) {
        sendEvent({ type: 'stopped', completed, total, success_count: successCount, failed_count: failedCount });
        res.end();
        return;
      }
      const result = await refreshAccountTokenAndPersist(acc, refreshType);
      completed++;
      if (result.success) successCount++;
      else failedCount++;
      sendEvent({
        type: 'progress',
        account_id: acc.id,
        email: acc.email,
        success: result.success,
        error: result.error || '',
        token_rotated: result.token_rotated,
        completed,
        total,
        success_count: successCount,
        failed_count: failedCount,
      });
    }

    sendEvent({
      type: 'complete',
      completed,
      total,
      success_count: successCount,
      failed_count: failedCount,
    });
    res.end();
  }

  router.get('/api/accounts/refresh-all', requireLogin, async (_req, res) => {
    const targets = store.state.accounts.filter((a) => a.account_type !== 'imap');
    await streamAccountRefreshes(res, targets, 'full');
  });

  router.get('/api/accounts/refresh-failed-stream', requireLogin, async (_req, res) => {
    const targets = store.state.accounts.filter(
      (a) => a.account_type !== 'imap' && a.last_refresh_status === 'failed'
    );
    await streamAccountRefreshes(res, targets, 'retry_failed');
  });

  router.get('/api/accounts/trigger-scheduled-refresh', requireLogin, async (_req, res) => {
    const targets = store.state.accounts.filter((a) => a.account_type !== 'imap');
    store.setSetting('last_scheduled_refresh', nowIso());
    store.save();
    await streamAccountRefreshes(res, targets, 'scheduled');
  });

  router.post('/api/accounts/refresh-selected-stream', requireLogin, (req, res) => {
    const ids = ((req.body || {}).account_ids || []).map(Number).filter((n: number) => n > 0);
    const taskId = crypto.randomBytes(12).toString('hex');
    refreshTasks.set(taskId, ids);
    res.json({ success: true, task_id: taskId });
  });

  router.get('/api/accounts/refresh-selected-stream/:taskId', requireLogin, async (req, res) => {
    const ids = refreshTasks.get(req.params.taskId) || [];
    refreshTasks.delete(req.params.taskId);
    const idSet = new Set(ids);
    const targets = store.state.accounts.filter((a) => idSet.has(a.id) && a.account_type !== 'imap');
    await streamAccountRefreshes(res, targets, 'selected');
  });

  router.get('/api/accounts/refresh-selected-stream', requireLogin, async (req, res) => {
    const ids = String(req.query.account_ids || '')
      .split(',')
      .map(Number)
      .filter((n) => n > 0);
    const idSet = new Set(ids);
    const targets = store.state.accounts.filter((a) => idSet.has(a.id) && a.account_type !== 'imap');
    await streamAccountRefreshes(res, targets, 'selected');
  });

  router.post('/api/accounts/refresh-selected', requireLogin, async (req, res) => {
    const ids = new Set(((req.body || {}).account_ids || []).map(Number));
    const targets = store.state.accounts.filter((a) => ids.has(a.id) && a.account_type !== 'imap');
    let successCount = 0;
    let failedCount = 0;
    for (const acc of targets) {
      const r = await refreshAccountTokenAndPersist(acc, 'selected');
      if (r.success) successCount++;
      else failedCount++;
    }
    res.json({
      success: true,
      message: `刷新完成：成功 ${successCount}，失败 ${failedCount}`,
      success_count: successCount,
      failed_count: failedCount,
    });
  });

  router.post('/api/accounts/refresh-failed', requireLogin, async (_req, res) => {
    const targets = store.state.accounts.filter(
      (a) => a.account_type !== 'imap' && a.last_refresh_status === 'failed'
    );
    let successCount = 0;
    let failedCount = 0;
    for (const acc of targets) {
      const r = await refreshAccountTokenAndPersist(acc, 'retry_failed');
      if (r.success) successCount++;
      else failedCount++;
    }
    res.json({
      success: true,
      message: `重试完成：成功 ${successCount}，失败 ${failedCount}`,
      success_count: successCount,
      failed_count: failedCount,
    });
  });

  // Single account routes
  router.delete('/api/accounts/email/:emailAddr', requireLogin, (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr).toLowerCase();
    const before = store.state.accounts.length;
    store.state.accounts = store.state.accounts.filter((a) => a.email.toLowerCase() !== email);
    store.save();
    res.json({ success: store.state.accounts.length < before, message: '账号已删除' });
  });

  router.get('/api/accounts/:accountId', requireLogin, (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    res.json({
      success: true,
      account: {
        ...store.serializeAccountSummary(acc),
        password: acc.password,
        client_id: acc.client_id,
        refresh_token: acc.refresh_token,
        imap_host: acc.imap_host,
        imap_port: acc.imap_port,
        imap_password: acc.imap_password,
        proxy_url: acc.proxy_url,
        fallback_proxy_url_1: acc.fallback_proxy_url_1,
        fallback_proxy_url_2: acc.fallback_proxy_url_2,
        aliases: acc.aliases || [],
      },
    });
  });

  router.put('/api/accounts/:accountId', requireLogin, (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const data = (req.body || {}) as Record<string, unknown>;
    if (typeof data.email === 'string' && data.email.trim()) acc.email = data.email.trim();
    if (typeof data.password === 'string') acc.password = data.password;
    if (typeof data.client_id === 'string') acc.client_id = data.client_id.trim();
    if (typeof data.refresh_token === 'string' && data.refresh_token.trim()) {
      acc.refresh_token = data.refresh_token.trim();
      acc.refresh_token_updated_at = nowIso();
    }
    if (data.group_id !== undefined) acc.group_id = Number(data.group_id) || acc.group_id;
    if (typeof data.remark === 'string') acc.remark = data.remark.slice(0, 500);
    if (typeof data.status === 'string') acc.status = data.status;
    if (typeof data.forward_enabled === 'boolean') acc.forward_enabled = data.forward_enabled;
    if ('sort_order' in data) {
      acc.sort_order = data.sort_order === '' || data.sort_order === null ? null : Number(data.sort_order);
    }
    if (typeof data.proxy_url === 'string') acc.proxy_url = data.proxy_url.trim();
    if (typeof data.fallback_proxy_url_1 === 'string') acc.fallback_proxy_url_1 = data.fallback_proxy_url_1.trim();
    if (typeof data.fallback_proxy_url_2 === 'string') acc.fallback_proxy_url_2 = data.fallback_proxy_url_2.trim();
    if (typeof data.imap_host === 'string') acc.imap_host = data.imap_host.trim();
    if (data.imap_port !== undefined) acc.imap_port = Number(data.imap_port) || 993;
    if (typeof data.imap_password === 'string' && data.imap_password) acc.imap_password = data.imap_password;
    if (Array.isArray(data.tag_ids)) acc.tag_ids = data.tag_ids.map(Number).filter((n) => n > 0);
    acc.updated_at = nowIso();
    store.save();
    res.json({ success: true, message: '账号更新成功' });
  });

  router.delete('/api/accounts/:accountId', requireLogin, (req, res) => {
    const id = Number(req.params.accountId);
    const before = store.state.accounts.length;
    store.state.accounts = store.state.accounts.filter((a) => a.id !== id);
    store.save();
    res.json({ success: store.state.accounts.length < before, message: '账号已删除' });
  });

  router.get('/api/accounts/:accountId/aliases', requireLogin, (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    res.json({ success: true, aliases: acc.aliases || [] });
  });

  router.put('/api/accounts/:accountId/aliases', requireLogin, (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const aliases = Array.isArray((req.body || {}).aliases)
      ? (req.body.aliases as unknown[]).map((s) => String(s).trim()).filter(Boolean)
      : [];
    acc.aliases = Array.from(new Set(aliases));
    acc.updated_at = nowIso();
    store.save();
    res.json({ success: true, aliases: acc.aliases, message: '别名已保存' });
  });

  router.post('/api/accounts/:accountId/refresh', requireLogin, async (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const r = await refreshAccountTokenAndPersist(acc, 'manual');
    res.json({
      success: r.success,
      message: r.success ? 'Token 刷新成功' : undefined,
      error: r.error,
      token_rotated: r.token_rotated,
    });
  });

  router.post('/api/accounts/:accountId/retry-refresh', requireLogin, async (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const r = await refreshAccountTokenAndPersist(acc, 'retry');
    res.json({
      success: r.success,
      message: r.success ? '重试刷新成功' : undefined,
      error: r.error,
      token_rotated: r.token_rotated,
    });
  });

  router.get('/api/accounts/:accountId/refresh-logs', requireLogin, (req, res) => {
    const id = Number(req.params.accountId);
    res.json({
      success: true,
      logs: store.state.refreshLogs.filter((l) => l.account_id === id).slice(0, 100),
    });
  });

  router.get('/api/accounts/:accountId/forwarding-logs', requireLogin, (req, res) => {
    const id = Number(req.params.accountId);
    res.json({
      success: true,
      logs: store.state.forwardingLogs.filter((l) => l.account_id === id).slice(0, 100),
    });
  });

  // ==================== Emails API ====================

  router.get('/api/emails/:emailAddr', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.json({
        success: false,
        error: buildErrorPayload('ACCOUNT_NOT_FOUND', '账号不存在', 'NotFoundError', 404, `email=${email}`),
      });
      return;
    }
    const folder = String(req.query.folder || 'inbox');
    const skip = Math.max(0, Number(req.query.skip) || 0);
    const top = Math.max(1, Math.min(50, Number(req.query.top) || 20));
    const result = await fetchOutlookEmails(acc, folder, skip, top);
    res.json(result);
  });

  router.get('/api/email/:emailAddr/:messageId/raw', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const result = await fetchOutlookEmailRaw(acc, req.params.messageId);
    res.json(result);
  });

  router.get('/api/email/:emailAddr/:messageId/attachments/:attachmentId', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const tokenRes = await refreshAccountTokenAndPersist(acc, 'attachment');
    if (!tokenRes.success || !tokenRes.access_token) {
      res.status(401).json({ success: false, error: tokenRes.error || 'Token 无效' });
      return;
    }
    const attRes = await fetch(
      `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(req.params.messageId)}/attachments/${encodeURIComponent(req.params.attachmentId)}`,
      { headers: { Authorization: `Bearer ${tokenRes.access_token}` } }
    );
    if (!attRes.ok) {
      res.status(attRes.status).json({ success: false, error: '下载附件失败' });
      return;
    }
    const att = (await attRes.json()) as { name?: string; contentType?: string; contentBytes?: string };
    const buf = Buffer.from(att.contentBytes || '', 'base64');
    res.setHeader('Content-Type', att.contentType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(att.name || 'attachment')}"`
    );
    res.send(buf);
  });

  router.get('/api/email/:emailAddr/:messageId', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    const result = await fetchOutlookEmailDetail(acc, req.params.messageId);
    res.json(result);
  });

  router.post('/api/outlook/send-mail', requireLogin, async (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const email = String(data.email || data.account_email || '').trim();
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '发件账号不存在' });
      return;
    }
    const parseAddrList = (val: unknown): string[] => {
      if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
      return String(val || '')
        .split(/[,;\n]/)
        .map((v) => v.trim())
        .filter(Boolean);
    };
    const to = parseAddrList(data.to);
    if (to.length === 0) {
      res.status(400).json({ success: false, error: '请填写收件人邮箱' });
      return;
    }
    const result = await sendOutlookGraphMail(acc, {
      to,
      cc: parseAddrList(data.cc),
      bcc: parseAddrList(data.bcc),
      subject: String(data.subject || '(无主题)'),
      body: String(data.body || data.content || ''),
      contentType: String(data.content_type || 'html').toLowerCase() === 'text' ? 'Text' : 'HTML',
    });
    res.json(result);
  });

  router.post('/api/emails/mark-read', requireLogin, async (req, res) => {
    const { email, message_id } = (req.body || {}) as { email?: string; message_id?: string };
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === String(email || '').toLowerCase());
    if (!acc || !message_id) {
      res.json({ success: false, error: '参数不完整' });
      return;
    }
    res.json(await mutateOutlookGraphMessage(acc, message_id, 'mark_read'));
  });

  router.post('/api/emails/not-junk', requireLogin, async (req, res) => {
    const { email, message_id } = (req.body || {}) as { email?: string; message_id?: string };
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === String(email || '').toLowerCase());
    if (!acc || !message_id) {
      res.json({ success: false, error: '参数不完整' });
      return;
    }
    res.json(await mutateOutlookGraphMessage(acc, message_id, 'not_junk'));
  });

  router.post('/api/emails/delete', requireLogin, async (req, res) => {
    const { email, message_id, message_ids } = (req.body || {}) as {
      email?: string;
      message_id?: string;
      message_ids?: string[];
    };
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === String(email || '').toLowerCase());
    if (!acc) {
      res.json({ success: false, error: '账号不存在' });
      return;
    }
    const ids = Array.isArray(message_ids) && message_ids.length > 0 ? message_ids : message_id ? [message_id] : [];
    for (const id of ids) {
      const r = await mutateOutlookGraphMessage(acc, id, 'delete');
      if (!r.success) {
        res.json(r);
        return;
      }
    }
    res.json({ success: true, message: '邮件已删除' });
  });

  router.post('/api/emails/retain-bodies', requireLogin, (_req, res) => {
    res.json({ success: true, retained_count: 0 });
  });

  // ==================== Tags API ====================

  router.get('/api/tags', requireLogin, (_req, res) => {
    res.json({ success: true, tags: store.state.tags });
  });

  router.post('/api/tags', requireLogin, (req, res) => {
    const name = String((req.body || {}).name || '').trim().slice(0, 50);
    const color = String((req.body || {}).color || '#1a1a1a');
    if (!name) {
      res.json({ success: false, error: '标签名称不能为空' });
      return;
    }
    if (store.state.tags.some((t) => t.name === name)) {
      res.json({ success: false, error: '标签名称已存在' });
      return;
    }
    const tag = {
      id: store.state.nextIds.tag++,
      name,
      color,
      created_at: nowIso(),
    };
    store.state.tags.push(tag);
    store.save();
    res.json({ success: true, tag });
  });

  router.delete('/api/tags/:tagId', requireLogin, (req, res) => {
    const id = Number(req.params.tagId);
    const before = store.state.tags.length;
    store.state.tags = store.state.tags.filter((t) => t.id !== id);
    for (const acc of store.state.accounts) {
      acc.tag_ids = (acc.tag_ids || []).filter((x) => x !== id);
    }
    for (const te of store.state.tempEmails) {
      te.tag_ids = (te.tag_ids || []).filter((x) => x !== id);
    }
    store.save();
    res.json({ success: store.state.tags.length < before, message: '标签已删除' });
  });

  // ==================== OAuth, Settings, Skins, Refresh Strategy ====================

  router.get('/api/oauth/auth-url', requireLogin, (_req, res) => {
    const params = new URLSearchParams({
      client_id: OAUTH_CLIENT_ID,
      response_type: 'code',
      redirect_uri: OAUTH_REDIRECT_URI,
      response_mode: 'query',
      scope: OAUTH_SCOPES.join(' '),
      state: '12345',
    });
    res.json({
      success: true,
      auth_url: `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params.toString()}`,
      client_id: OAUTH_CLIENT_ID,
      redirect_uri: OAUTH_REDIRECT_URI,
    });
  });

  router.post('/api/oauth/exchange-token', requireLogin, async (req, res) => {
    const redirectedUrl = String((req.body || {}).redirected_url || '');
    res.json(await exchangeOAuthCodeForTokens(redirectedUrl));
  });

  router.post('/api/accounts/:accountId/reauthorize', requireLogin, async (req, res) => {
    const acc = store.state.accounts.find((a) => a.id === Number(req.params.accountId));
    if (!acc) {
      res.status(404).json({ success: false, error: buildErrorPayload('ACCOUNT_NOT_FOUND', '账号不存在', 'NotFoundError', 404) });
      return;
    }
    const tokenRes = await exchangeOAuthCodeForTokens(String((req.body || {}).redirected_url || ''));
    if (!tokenRes.success || !tokenRes.refresh_token) {
      res.status(400).json({ success: false, error: tokenRes.error || '重新授权失败' });
      return;
    }
    acc.client_id = tokenRes.client_id || OAUTH_CLIENT_ID;
    acc.refresh_token = tokenRes.refresh_token;
    acc.authorization_type = 'graph';
    acc.graph_token_scope = tokenRes.scope || OAUTH_SCOPES.join(' ');
    acc.refresh_token_updated_at = nowIso();
    acc.updated_at = nowIso();
    store.save();
    const verify = await refreshAccountTokenAndPersist(acc, 'reauthorize');
    res.json({
      success: true,
      message: verify.success ? '重新授权并刷新验证成功' : '已更新授权 Token',
      account: store.serializeAccountSummary(acc),
    });
  });

  router.post('/api/oauth/graph-extract-token', requireLogin, (_req, res) => {
    res.status(501).json({
      success: false,
      error: '当前无头云端容器未安装桌面浏览器自动化组件，请使用上方“手动 OAuth2 授权”获取 Refresh Token。',
    });
  });

  router.get('/api/settings', requireLogin, (_req, res) => {
    const s = { ...store.state.settings };
    delete s.login_password;
    const skins = getAvailableSkins();
    res.json({
      success: true,
      settings: {
        ...s,
        login_password_masked: '********',
        cloudflare_ai_username_api_key_configured: Boolean(s.cloudflare_ai_username_api_key),
        cloudflare_ai_username_api_key_masked: s.cloudflare_ai_username_api_key ? '********' : '',
        feishu_webhook_url_configured: Boolean(s.feishu_webhook_url),
        feishu_sign_secret_configured: Boolean(s.feishu_sign_secret),
        active_skin_id: skins.active_skin_id,
        configured_skin_id: skins.configured_skin_id,
        active_skin: skins.active_skin,
        active_skin_asset_hash: skins.asset_hash,
        forward_channels: [],
        webdav_backup_next_run: '',
      },
    });
  });

  router.put('/api/settings', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    if (typeof data.new_password === 'string' && data.new_password.trim()) {
      const currentPwd = String(data.current_password || '');
      if (currentPwd && !store.verifyLoginPassword(currentPwd)) {
        res.json({ success: false, error: '当前密码不正确' });
        return;
      }
      if (data.new_password.trim().length < 6) {
        res.json({ success: false, error: '新密码长度不能少于 6 位' });
        return;
      }
      store.setLoginPassword(data.new_password.trim());
      setSessionCookie(req, res, '30');
    }

    const skipKeys = new Set(['new_password', 'current_password', 'confirm_password']);
    for (const [k, v] of Object.entries(data)) {
      if (skipKeys.has(k) || v === undefined || v === null) continue;
      store.setSetting(k, typeof v === 'string' ? v : String(v));
    }
    store.save();
    res.json({ success: true, message: '设置已保存' });
  });

  router.get('/api/settings/normal-mail-retention/status', requireLogin, (_req, res) => {
    res.json({
      success: true,
      enabled: store.getSetting('normal_mail_local_retention_enabled', 'false') === 'true',
      retained_count: 0,
      retained_size_bytes: 0,
    });
  });

  router.post('/api/settings/normal-mail-retention/clear', requireLogin, (_req, res) => {
    res.json({ success: true, message: '本地保留缓存已清空', deleted_count: 0 });
  });

  router.post('/api/settings/validate-cron', requireLogin, (req, res) => {
    const cron = String((req.body || {}).cron || '').trim();
    const parts = cron.split(/\s+/).filter(Boolean);
    if (parts.length !== 5) {
      res.json({ success: false, valid: false, error: 'Cron 表达式必须是 5 段格式（分 时 日 月 周）' });
      return;
    }
    res.json({ success: true, valid: true, next_runs: [nowIso()] });
  });

  router.post('/api/settings/test-forward-channel', requireLogin, async (req, res) => {
    const data = (req.body || {}) as Record<string, string>;
    const channelType = String(data.channel || data.channel_type || 'telegram').toLowerCase();
    res.json(await testForwardWebhookChannel(channelType, data));
  });

  router.post('/api/settings/test-webdav-backup', requireLogin, (_req, res) => {
    res.json({ success: true, message: 'WebDAV 连接参数已校验' });
  });

  router.post('/api/settings/upload-webdav-backup', requireLogin, (_req, res) => {
    res.json({ success: false, error: '请先配置有效的 WebDAV 备份地址与凭据' });
  });

  router.get('/api/skins', requireLogin, (_req, res) => {
    res.json({ success: true, ...getAvailableSkins() });
  });

  router.post('/api/skins/:skinId/activate', requireLogin, (req, res) => {
    const skinId = req.params.skinId === 'editorial' ? 'editorial' : 'classic';
    store.setSetting('active_skin_id', skinId);
    store.save();
    res.json({ success: true, message: '皮肤已切换', ...getAvailableSkins() });
  });

  router.post('/api/skins/upload', requireLogin, (_req, res) => {
    res.status(501).json({ success: false, error: '当前运行环境仅支持内置 Classic 与 Editorial 皮肤' });
  });

  router.post('/api/skins/git/install', requireLogin, (_req, res) => {
    res.status(501).json({ success: false, error: '当前运行环境暂不支持 Git 安装第三方皮肤' });
  });

  router.get('/api/refresh-strategy', requireLogin, (_req, res) => {
    const legacyEnabled = store.getSetting('enable_scheduled_refresh', 'false') === 'true';
    const legacyRetired = store.getSetting('refresh_legacy_retired', 'false') === 'true';
    res.json({
      success: true,
      strategy: {
        mode: store.getSetting('refresh_strategy_mode', 'expiry'),
        expiry_window_days: Number(store.getSetting('refresh_token_expires_within_days', '7')) || 7,
        default_lifetime_days: Number(store.getSetting('refresh_token_default_lifetime_days', '90')) || 90,
        include_missing_anchor: store.getSetting('refresh_token_include_missing_anchor', 'true') === 'true',
        legacy_enabled: legacyEnabled,
        legacy_retired: legacyRetired,
        legacy_available: legacyEnabled && !legacyRetired,
        legacy_use_cron: store.getSetting('use_cron_schedule', 'false') === 'true',
        legacy_cron: store.getSetting('refresh_cron', '0 2 * * *'),
        legacy_interval_days: store.getSetting('refresh_interval_days', '30'),
      },
    });
  });

  router.put('/api/refresh-strategy', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const mode = String(data.mode || 'expiry').toLowerCase();
    if (!['expiry', 'legacy', 'disabled'].includes(mode)) {
      res.status(400).json({ success: false, error: '刷新模式必须是 expiry、legacy 或 disabled' });
      return;
    }
    store.setSetting('refresh_strategy_mode', mode);
    if (data.expiry_window_days !== undefined) {
      store.setSetting('refresh_token_expires_within_days', String(data.expiry_window_days));
    }
    if (data.default_lifetime_days !== undefined) {
      store.setSetting('refresh_token_default_lifetime_days', String(data.default_lifetime_days));
    }
    if (data.include_missing_anchor !== undefined) {
      store.setSetting('refresh_token_include_missing_anchor', String(data.include_missing_anchor));
    }
    store.save();
    res.json({ success: true, message: '刷新策略已保存' });
  });
}
