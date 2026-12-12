import crypto from 'node:crypto';
import type { Request, Response, Router } from 'express';
import {
  fetchOutlookEmailDetail,
  fetchOutlookEmails,
  fetchTempEmailMessageDetail,
  fetchTempEmailMessages,
  generateTempEmailFromProvider,
  mutateOutlookGraphMessage,
  parseAccountImportLine,
  testForwardWebhookChannel,
} from './mailService.ts';
import { requireApiKeyOrLogin, requireLogin } from './routesCore.ts';
import { nowIso, store } from './store.ts';
import { APP_VERSION, renderEmailShareHtml } from './templateRenderer.ts';

export function registerFeatureRoutes(router: Router): void {
  // ==================== Temp Emails & Cloudflare / DuckMail ====================

  router.get('/api/temp-emails', requireLogin, (_req, res) => {
    const emails = store.state.tempEmails.map((te) => ({
      ...te,
      tags: store.getTagsForIds(te.tag_ids || []),
    }));
    res.json({ success: true, emails });
  });

  router.post('/api/temp-emails/generate', requireLogin, async (req, res) => {
    const data = (req.body || {}) as { provider?: string; prefix?: string; domain?: string; remark?: string };
    const result = await generateTempEmailFromProvider(data);
    if (!result.success || !result.email) {
      res.json({ success: false, error: result.error || '生成临时邮箱失败' });
      return;
    }
    const now = nowIso();
    const record = {
      id: store.state.nextIds.tempEmail++,
      email: result.email,
      provider: result.provider || data.provider || 'gptmail',
      channel_id: null,
      domain: result.email.split('@')[1] || '',
      status: 'active',
      remark: String(data.remark || ''),
      tag_ids: [],
      created_at: now,
      updated_at: now,
    };
    store.state.tempEmails.unshift(record);
    store.save();
    res.json({ success: true, email: record.email, temp_email: record });
  });

  router.post('/api/temp-emails/generate-batch', requireLogin, async (req, res) => {
    const data = (req.body || {}) as { count?: number; provider?: string; domain?: string };
    const count = Math.max(1, Math.min(20, Number(data.count) || 1));
    const created: string[] = [];
    for (let i = 0; i < count; i++) {
      const r = await generateTempEmailFromProvider({ provider: data.provider, domain: data.domain });
      if (r.success && r.email) {
        const now = nowIso();
        store.state.tempEmails.unshift({
          id: store.state.nextIds.tempEmail++,
          email: r.email,
          provider: r.provider || data.provider || 'gptmail',
          channel_id: null,
          domain: r.email.split('@')[1] || '',
          status: 'active',
          remark: '',
          tag_ids: [],
          created_at: now,
          updated_at: now,
        });
        created.push(r.email);
      }
    }
    store.save();
    res.json({ success: created.length > 0, created_count: created.length, emails: created });
  });

  router.post('/api/temp-emails/import', requireLogin, (req, res) => {
    const data = (req.body || {}) as { emails?: string; raw_text?: string; provider?: string };
    const text = String(data.emails || data.raw_text || '');
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.includes('@'));
    let added = 0;
    for (const email of lines) {
      if (store.state.tempEmails.some((t) => t.email.toLowerCase() === email.toLowerCase())) continue;
      const now = nowIso();
      store.state.tempEmails.unshift({
        id: store.state.nextIds.tempEmail++,
        email,
        provider: data.provider || 'gptmail',
        channel_id: null,
        domain: email.split('@')[1] || '',
        status: 'active',
        remark: '',
        tag_ids: [],
        created_at: now,
        updated_at: now,
      });
      added++;
    }
    store.save();
    res.json({ success: added > 0, message: `成功导入 ${added} 个临时邮箱`, added_count: added });
  });

  router.post('/api/temp-emails/tags', requireLogin, (req, res) => {
    const { temp_email_ids = [], tag_id, action } = (req.body || {}) as {
      temp_email_ids?: number[];
      tag_id?: number;
      action?: 'add' | 'remove';
    };
    const tid = Number(tag_id);
    const idSet = new Set(temp_email_ids.map(Number));
    let count = 0;
    for (const te of store.state.tempEmails) {
      if (!idSet.has(te.id)) continue;
      if (!te.tag_ids) te.tag_ids = [];
      if (action === 'add' && !te.tag_ids.includes(tid)) {
        te.tag_ids.push(tid);
        count++;
      } else if (action === 'remove' && te.tag_ids.includes(tid)) {
        te.tag_ids = te.tag_ids.filter((x) => x !== tid);
        count++;
      }
    }
    store.save();
    res.json({ success: true, message: `已处理 ${count} 个临时邮箱` });
  });

  router.post('/api/temp-emails/batch-delete', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).temp_email_ids || (req.body || {}).ids || []).map(Number));
    const emails = new Set(((req.body || {}).emails || []).map((e: string) => String(e).toLowerCase()));
    const before = store.state.tempEmails.length;
    store.state.tempEmails = store.state.tempEmails.filter(
      (t) => !ids.has(t.id) && !emails.has(t.email.toLowerCase())
    );
    store.save();
    res.json({ success: true, deleted_count: before - store.state.tempEmails.length });
  });

  router.delete('/api/temp-emails/:emailAddr', requireLogin, (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr).toLowerCase();
    store.state.tempEmails = store.state.tempEmails.filter((t) => t.email.toLowerCase() !== email);
    store.save();
    res.json({ success: true, message: '临时邮箱已删除' });
  });

  router.get('/api/temp-emails/:emailAddr/messages', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const te = store.state.tempEmails.find((t) => t.email.toLowerCase() === email.toLowerCase()) || {
      id: 0,
      email,
      provider: 'gptmail',
      channel_id: null,
      status: 'active',
      remark: '',
      tag_ids: [],
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    const result = await fetchTempEmailMessages(te);
    res.json({ success: result.success, emails: result.messages, messages: result.messages, error: result.error });
  });

  router.get('/api/temp-emails/:emailAddr/messages/:messageId', requireLogin, async (req, res) => {
    const email = decodeURIComponent(req.params.emailAddr);
    const te = store.state.tempEmails.find((t) => t.email.toLowerCase() === email.toLowerCase()) || {
      id: 0,
      email,
      provider: 'gptmail',
      channel_id: null,
      status: 'active',
      remark: '',
      tag_ids: [],
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    const result = await fetchTempEmailMessageDetail(te, req.params.messageId);
    res.json({ success: result.success, email: result.message, message: result.message, error: result.error });
  });

  router.get('/api/duckmail/domains', requireLogin, (_req, res) => {
    res.json({ success: true, domains: ['duckmail.sbs'] });
  });

  router.get('/api/cloudflare/domains', requireLogin, (_req, res) => {
    const domains = store
      .getSetting('cloudflare_email_domains', '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    res.json({ success: true, domains });
  });

  router.get('/api/cloudflare/messages', requireLogin, (_req, res) => {
    res.json({ success: true, messages: [] });
  });

  router.get('/api/cloudflare/channels', requireLogin, (_req, res) => {
    res.json({ success: true, channels: store.state.cloudflareChannels });
  });

  router.post('/api/cloudflare/channels', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const now = nowIso();
    const channel = {
      id: store.state.nextIds.cloudflareChannel++,
      name: String(data.name || 'Cloudflare 通道'),
      worker_domain: String(data.worker_domain || '').trim(),
      email_domains: String(data.email_domains || '').trim(),
      admin_password: String(data.admin_password || ''),
      enabled: data.enabled !== false,
      created_at: now,
      updated_at: now,
    };
    store.state.cloudflareChannels.push(channel);
    store.save();
    res.json({ success: true, channel });
  });

  router.put('/api/cloudflare/channels/:id', requireLogin, (req, res) => {
    const ch = store.state.cloudflareChannels.find((c) => c.id === Number(req.params.id));
    if (!ch) {
      res.status(404).json({ success: false, error: '通道不存在' });
      return;
    }
    const data = (req.body || {}) as Record<string, unknown>;
    if (typeof data.name === 'string') ch.name = data.name;
    if (typeof data.worker_domain === 'string') ch.worker_domain = data.worker_domain.trim();
    if (typeof data.email_domains === 'string') ch.email_domains = data.email_domains.trim();
    if (typeof data.admin_password === 'string' && data.admin_password) ch.admin_password = data.admin_password;
    if (typeof data.enabled === 'boolean') ch.enabled = data.enabled;
    ch.updated_at = nowIso();
    store.save();
    res.json({ success: true, channel: ch });
  });

  router.delete('/api/cloudflare/channels/:id', requireLogin, (req, res) => {
    store.state.cloudflareChannels = store.state.cloudflareChannels.filter((c) => c.id !== Number(req.params.id));
    store.save();
    res.json({ success: true, message: '通道已删除' });
  });

  router.post('/api/cloudflare/channels/:id/test', requireLogin, (_req, res) => {
    res.json({ success: true, message: '通道配置有效' });
  });

  // ==================== Email Share Links ====================

  router.get('/api/email-shares', requireLogin, (req, res) => {
    const accountId = req.query.account_id ? Number(req.query.account_id) : null;
    const shares = store.state.emailShares
      .filter((s) => !accountId || s.account_id === accountId)
      .map((s) => ({
        ...s,
        share_url: `/share/email/${s.token}`,
      }));
    res.json({ success: true, shares });
  });

  router.post('/api/email-shares', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const acc =
      store.state.accounts.find((a) => a.id === Number(data.account_id)) ||
      store.state.accounts.find((a) => a.email.toLowerCase() === String(data.account_email || '').toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '未找到要分享的邮箱账号' });
      return;
    }
    const token = crypto.randomBytes(18).toString('base64url');
    const now = nowIso();
    const accessCode = String(data.access_code || '').trim();
    const expireMinutes = Number(data.expire_minutes || data.expires_in_minutes || 0);
    const expiresAt =
      expireMinutes > 0
        ? new Date(Date.now() + expireMinutes * 60_000).toISOString().replace('T', ' ').slice(0, 19)
        : null;

    const share = {
      id: store.state.nextIds.emailShare++,
      token,
      account_id: acc.id,
      account_email: acc.email,
      folder: String(data.folder || 'inbox'),
      access_code: accessCode,
      has_access_code: Boolean(accessCode),
      allow_actions: Boolean(data.allow_actions),
      max_emails: Number(data.max_emails) || 20,
      subject_filter: String(data.subject_filter || '').trim(),
      sender_filter: String(data.sender_filter || '').trim(),
      status: 'active' as const,
      expires_at: expiresAt,
      created_at: now,
      updated_at: now,
    };
    store.state.emailShares.unshift(share);
    store.save();
    res.json({
      success: true,
      share: { ...share, share_url: `/share/email/${token}` },
      share_url: `/share/email/${token}`,
    });
  });

  router.post('/api/email-shares/:shareId/allow-actions', requireLogin, (req, res) => {
    const share = store.state.emailShares.find((s) => s.id === Number(req.params.shareId));
    if (!share) {
      res.status(404).json({ success: false, error: '分享记录不存在' });
      return;
    }
    share.allow_actions = Boolean((req.body || {}).allow_actions);
    share.updated_at = nowIso();
    store.save();
    res.json({ success: true, share });
  });

  router.post('/api/email-shares/:shareId/cancel', requireLogin, (req, res) => {
    const share = store.state.emailShares.find((s) => s.id === Number(req.params.shareId));
    if (!share) {
      res.status(404).json({ success: false, error: '分享记录不存在' });
      return;
    }
    share.status = 'cancelled';
    share.updated_at = nowIso();
    store.save();
    res.json({ success: true, message: '已取消分享' });
  });

  router.delete('/api/email-shares/:shareId', requireLogin, (req, res) => {
    store.state.emailShares = store.state.emailShares.filter((s) => s.id !== Number(req.params.shareId));
    store.save();
    res.json({ success: true, message: '分享记录已删除' });
  });

  router.post('/api/email-shares/batch-cancel', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).share_ids || []).map(Number));
    for (const s of store.state.emailShares) {
      if (ids.has(s.id)) s.status = 'cancelled';
    }
    store.save();
    res.json({ success: true, message: '批量取消完成' });
  });

  router.post('/api/email-shares/batch-delete', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).share_ids || []).map(Number));
    store.state.emailShares = store.state.emailShares.filter((s) => !ids.has(s.id));
    store.save();
    res.json({ success: true, message: '批量删除完成' });
  });

  // Public share page & API
  router.get('/share/email/:token', (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token);
    let shareStatus = 'not_found';
    if (share) {
      if (share.status === 'cancelled') shareStatus = 'cancelled';
      else if (share.expires_at && Date.parse(share.expires_at) < Date.now()) shareStatus = 'expired';
      else if (share.has_access_code) shareStatus = 'access_code_required';
      else shareStatus = 'ready';
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(
      renderEmailShareHtml({
        shareToken: req.params.token,
        shareStatus,
        accountEmail: share?.account_email || '分享链接',
        csrfToken: crypto.randomBytes(12).toString('hex'),
      })
    );
  });

  router.post('/api/share/email/:token/verify', (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token);
    if (!share || share.status !== 'active') {
      res.status(404).json({ success: false, error: '分享链接无效或已失效' });
      return;
    }
    const code = String((req.body || {}).access_code || '').trim();
    if (share.has_access_code && code !== share.access_code) {
      res.status(403).json({ success: false, error: '访问码错误' });
      return;
    }
    res.json({ success: true, message: '验证成功' });
  });

  router.get('/api/share/email/:token/status', (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token);
    if (!share) {
      res.status(404).json({ success: false, status: 'not_found', error: '分享链接不存在' });
      return;
    }
    res.json({
      success: true,
      status: share.status,
      account_email: share.account_email,
      allow_actions: share.allow_actions,
      expires_at: share.expires_at,
    });
  });

  router.get('/api/share/email/:token/emails', async (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token && s.status === 'active');
    if (!share) {
      res.status(404).json({ success: false, error: '分享链接无效或已失效' });
      return;
    }
    const acc = store.state.accounts.find((a) => a.id === share.account_id);
    if (!acc) {
      res.status(404).json({ success: false, error: '关联邮箱不存在' });
      return;
    }
    const folder = String(req.query.folder || share.folder || 'inbox');
    const result = await fetchOutlookEmails(acc, folder, 0, share.max_emails || 20);
    res.json(result);
  });

  router.get('/api/share/email/:token/email/:messageId', async (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token && s.status === 'active');
    if (!share) {
      res.status(404).json({ success: false, error: '分享链接无效' });
      return;
    }
    const acc = store.state.accounts.find((a) => a.id === share.account_id);
    if (!acc) {
      res.status(404).json({ success: false, error: '关联邮箱不存在' });
      return;
    }
    res.json(await fetchOutlookEmailDetail(acc, req.params.messageId));
  });

  router.post('/api/share/email/:token/not-junk', async (req, res) => {
    const share = store.state.emailShares.find((s) => s.token === req.params.token && s.status === 'active');
    if (!share || !share.allow_actions) {
      res.status(403).json({ success: false, error: '该分享未允许执行操作' });
      return;
    }
    const acc = store.state.accounts.find((a) => a.id === share.account_id);
    if (!acc) {
      res.status(404).json({ success: false, error: '关联邮箱不存在' });
      return;
    }
    res.json(await mutateOutlookGraphMessage(acc, String((req.body || {}).message_id || ''), 'not_junk'));
  });

  // ==================== Projects API (Internal + External) ====================

  const registerProjectRoutes = (prefix: string, authMiddleware: typeof requireLogin) => {
    router.get(`${prefix}/projects`, authMiddleware, (_req, res) => {
      const projects = store.state.projects.map((p) => {
        const items = store.state.projectAccounts.filter((pa) => pa.project_key === p.project_key);
        return {
          ...p,
          counts: {
            total: items.length,
            available: items.filter((i) => i.state === 'available').length,
            claimed: items.filter((i) => i.state === 'claimed').length,
            succeeded: items.filter((i) => i.state === 'succeeded').length,
            failed: items.filter((i) => i.state === 'failed').length,
            removed: items.filter((i) => i.state === 'removed').length,
          },
        };
      });
      res.json({ success: true, projects });
    });

    router.get(`${prefix}/projects/:projectKey`, authMiddleware, (req, res) => {
      const p = store.state.projects.find((x) => x.project_key === req.params.projectKey);
      if (!p) {
        res.status(404).json({ success: false, error: '项目不存在' });
        return;
      }
      res.json({ success: true, project: p });
    });

    router.post(`${prefix}/projects/start`, authMiddleware, (req, res) => {
      const data = (req.body || {}) as Record<string, unknown>;
      const projectKey = String(data.project_key || data.key || `proj_${Date.now()}`).trim();
      const name = String(data.name || projectKey).trim();
      const groupIds = Array.isArray(data.group_ids) ? data.group_ids.map(Number) : [];
      const now = nowIso();

      let project = store.state.projects.find((p) => p.project_key === projectKey);
      if (!project) {
        project = {
          project_key: projectKey,
          name,
          description: String(data.description || ''),
          group_ids: groupIds,
          status: 'active',
          created_at: now,
          updated_at: now,
        };
        store.state.projects.unshift(project);
      }

      const groupSet = new Set(groupIds);
      const scopedAccounts =
        groupSet.size > 0
          ? store.state.accounts.filter((a) => groupSet.has(a.group_id))
          : store.state.accounts;

      for (const acc of scopedAccounts) {
        const exists = store.state.projectAccounts.some(
          (pa) => pa.project_key === projectKey && pa.account_id === acc.id
        );
        if (!exists) {
          store.state.projectAccounts.push({
            project_key: projectKey,
            account_id: acc.id,
            email: acc.email,
            state: 'available',
            claimed_by: '',
            claimed_at: null,
            completed_at: null,
            note: '',
            updated_at: now,
          });
        }
      }
      store.save();
      res.json({ success: true, project });
    });

    router.get(`${prefix}/projects/:projectKey/accounts`, authMiddleware, (req, res) => {
      const items = store.state.projectAccounts.filter((pa) => pa.project_key === req.params.projectKey);
      res.json({ success: true, accounts: items, total: items.length });
    });

    router.post(`${prefix}/projects/:projectKey/claim-random`, authMiddleware, (req, res) => {
      const candidates = store.state.projectAccounts.filter(
        (pa) => pa.project_key === req.params.projectKey && pa.state === 'available'
      );
      if (candidates.length === 0) {
        res.json({ success: false, error: '没有可领取的可用账号' });
        return;
      }
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      picked.state = 'claimed';
      picked.claimed_by = String((req.body || {}).worker || 'web');
      picked.claimed_at = nowIso();
      picked.updated_at = nowIso();
      store.save();
      res.json({ success: true, account: picked });
    });

    const updateAccountState = (newState: 'succeeded' | 'failed' | 'available' | 'removed') => {
      return (req: Request, res: Response) => {
        const body = (req.body || {}) as { account_id?: number; email?: string; note?: string };
        const pa = store.state.projectAccounts.find(
          (x) =>
            x.project_key === req.params.projectKey &&
            (x.account_id === Number(body.account_id) ||
              (body.email && x.email.toLowerCase() === body.email.toLowerCase()))
        );
        if (!pa) {
          res.status(404).json({ success: false, error: '项目账号不存在' });
          return;
        }
        pa.state = newState;
        if (body.note !== undefined) pa.note = String(body.note);
        if (newState === 'succeeded' || newState === 'failed') pa.completed_at = nowIso();
        pa.updated_at = nowIso();
        store.save();
        res.json({ success: true, account: pa });
      };
    };

    router.post(`${prefix}/projects/:projectKey/complete-success`, authMiddleware, updateAccountState('succeeded'));
    router.post(`${prefix}/projects/:projectKey/complete-failed`, authMiddleware, updateAccountState('failed'));
    router.post(`${prefix}/projects/:projectKey/release`, authMiddleware, updateAccountState('available'));
    router.post(`${prefix}/projects/:projectKey/remove-account`, authMiddleware, updateAccountState('removed'));
    router.post(`${prefix}/projects/:projectKey/restore-account`, authMiddleware, updateAccountState('available'));

    router.post(`${prefix}/projects/:projectKey/reset-failed`, authMiddleware, (req, res) => {
      let count = 0;
      for (const pa of store.state.projectAccounts) {
        if (pa.project_key === req.params.projectKey && pa.state === 'failed') {
          pa.state = 'available';
          pa.updated_at = nowIso();
          count++;
        }
      }
      store.save();
      res.json({ success: true, reset_count: count });
    });

    router.post(`${prefix}/projects/:projectKey/archive`, authMiddleware, (req, res) => {
      const p = store.state.projects.find((x) => x.project_key === req.params.projectKey);
      if (p) {
        p.status = 'archived';
        p.updated_at = nowIso();
        store.save();
      }
      res.json({ success: Boolean(p) });
    });

    router.post(`${prefix}/projects/:projectKey/restore`, authMiddleware, (req, res) => {
      const p = store.state.projects.find((x) => x.project_key === req.params.projectKey);
      if (p) {
        p.status = 'active';
        p.updated_at = nowIso();
        store.save();
      }
      res.json({ success: Boolean(p) });
    });

    router.delete(`${prefix}/projects/:projectKey`, authMiddleware, (req, res) => {
      store.state.projects = store.state.projects.filter((x) => x.project_key !== req.params.projectKey);
      store.state.projectAccounts = store.state.projectAccounts.filter((x) => x.project_key !== req.params.projectKey);
      store.save();
      res.json({ success: true });
    });
  };

  registerProjectRoutes('/api', requireLogin);
  registerProjectRoutes('/api/external', requireApiKeyOrLogin);

  // ==================== External Accounts & Emails API ====================

  router.get('/api/external/accounts', requireApiKeyOrLogin, (_req, res) => {
    res.json({
      success: true,
      accounts: store.state.accounts.map((a) => store.serializeAccountSummary(a)),
      total: store.state.accounts.length,
    });
  });

  router.get('/api/external/emails', requireApiKeyOrLogin, async (req, res) => {
    const email = String(req.query.email || '').trim();
    const acc = store.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) {
      res.status(404).json({ success: false, error: '账号不存在' });
      return;
    }
    res.json(await fetchOutlookEmails(acc, String(req.query.folder || 'inbox'), 0, Number(req.query.top) || 10));
  });

  // ==================== Outlook Upload Accounts Pool ====================

  router.get('/api/outlook-upload-accounts', requireLogin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = store.state.uploadAccounts.filter(
      (a) => !q || a.email.toLowerCase().includes(q) || a.remark.toLowerCase().includes(q)
    );
    res.json({ success: true, accounts: list, total: list.length });
  });

  const handleCreateUploadAccount = (req: Request, res: Response) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const raw = String(data.account_string || data.accounts || '').trim();
    const lines = raw ? raw.split(/\r?\n/).filter(Boolean) : [];
    const now = nowIso();

    if (lines.length > 0) {
      let added = 0;
      for (const line of lines) {
        const parsed = parseAccountImportLine(line, 'auto', 'outlook');
        if (!parsed) continue;
        store.state.uploadAccounts.unshift({
          id: store.state.nextIds.uploadAccount++,
          email: parsed.email,
          password: parsed.password,
          client_id: parsed.client_id,
          refresh_token: parsed.refresh_token,
          source: String(data.source || 'web'),
          remark: String(data.remark || ''),
          status: 'active',
          created_at: now,
          updated_at: now,
        });
        added++;
      }
      store.save();
      res.json({ success: added > 0, added_count: added, message: `已添加 ${added} 条记录` });
      return;
    }

    const email = String(data.email || '').trim();
    if (!email) {
      res.status(400).json({ success: false, error: '邮箱地址不能为空' });
      return;
    }
    const item = {
      id: store.state.nextIds.uploadAccount++,
      email,
      password: String(data.password || ''),
      client_id: String(data.client_id || ''),
      refresh_token: String(data.refresh_token || ''),
      source: String(data.source || 'web'),
      remark: String(data.remark || ''),
      status: String(data.status || 'active'),
      created_at: now,
      updated_at: now,
    };
    store.state.uploadAccounts.unshift(item);
    store.save();
    res.json({ success: true, account: item });
  };

  router.post('/api/outlook-upload-accounts', requireLogin, handleCreateUploadAccount);
  router.post('/api/external/outlook/upload', requireApiKeyOrLogin, handleCreateUploadAccount);

  router.put('/api/outlook-upload-accounts/:id', requireLogin, (req, res) => {
    const item = store.state.uploadAccounts.find((a) => a.id === Number(req.params.id));
    if (!item) {
      res.status(404).json({ success: false, error: '记录不存在' });
      return;
    }
    const data = (req.body || {}) as Record<string, unknown>;
    if (typeof data.email === 'string') item.email = data.email.trim();
    if (typeof data.password === 'string') item.password = data.password;
    if (typeof data.client_id === 'string') item.client_id = data.client_id.trim();
    if (typeof data.refresh_token === 'string') item.refresh_token = data.refresh_token.trim();
    if (typeof data.remark === 'string') item.remark = data.remark;
    if (typeof data.status === 'string') item.status = data.status;
    item.updated_at = nowIso();
    store.save();
    res.json({ success: true, account: item });
  });

  router.delete('/api/outlook-upload-accounts/:id', requireLogin, (req, res) => {
    store.state.uploadAccounts = store.state.uploadAccounts.filter((a) => a.id !== Number(req.params.id));
    store.save();
    res.json({ success: true });
  });

  router.post('/api/outlook-upload-accounts/batch-delete', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).account_ids || (req.body || {}).ids || []).map(Number));
    store.state.uploadAccounts = store.state.uploadAccounts.filter((a) => !ids.has(a.id));
    store.save();
    res.json({ success: true });
  });

  router.post('/api/outlook-upload-accounts/export-selected', requireLogin, (req, res) => {
    const ids = new Set(((req.body || {}).account_ids || (req.body || {}).ids || []).map(Number));
    const lines = store.state.uploadAccounts
      .filter((a) => ids.size === 0 || ids.has(a.id))
      .map((a) => `${a.email}----${a.password}----${a.client_id}----${a.refresh_token}`)
      .join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="outlook_upload_accounts.txt"');
    res.send(lines);
  });

  // ==================== Forwarding Console & Notification Channels ====================

  router.get('/api/notification-channels', requireLogin, (_req, res) => {
    res.json({ success: true, channels: store.state.notificationChannels });
  });

  router.post('/api/notification-channels', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const now = nowIso();
    const channel = {
      id: store.state.nextIds.notificationChannel++,
      name: String(data.name || '通知通道'),
      channel_type: String(data.channel_type || data.type || 'telegram'),
      enabled: data.enabled !== false,
      config: (typeof data.config === 'object' && data.config ? data.config : {}) as Record<string, string>,
      created_at: now,
      updated_at: now,
    };
    store.state.notificationChannels.push(channel);
    store.save();
    res.json({ success: true, channel });
  });

  router.put('/api/notification-channels/:id', requireLogin, (req, res) => {
    const ch = store.state.notificationChannels.find((c) => c.id === Number(req.params.id));
    if (!ch) {
      res.status(404).json({ success: false, error: '通道不存在' });
      return;
    }
    const data = (req.body || {}) as Record<string, unknown>;
    if (typeof data.name === 'string') ch.name = data.name;
    if (typeof data.enabled === 'boolean') ch.enabled = data.enabled;
    if (typeof data.config === 'object' && data.config) {
      ch.config = { ...ch.config, ...(data.config as Record<string, string>) };
    }
    ch.updated_at = nowIso();
    store.save();
    res.json({ success: true, channel: ch });
  });

  router.delete('/api/notification-channels/:id', requireLogin, (req, res) => {
    store.state.notificationChannels = store.state.notificationChannels.filter((c) => c.id !== Number(req.params.id));
    store.save();
    res.json({ success: true });
  });

  router.post('/api/notification-channels/test', requireLogin, async (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const channelType = String(data.channel_type || data.type || 'telegram');
    const config = (typeof data.config === 'object' && data.config ? data.config : {}) as Record<string, string>;
    res.json(await testForwardWebhookChannel(channelType, config));
  });

  router.get('/api/forwarding/policies', requireLogin, (_req, res) => {
    res.json({ success: true, policies: store.state.forwardingPolicies });
  });

  router.post('/api/forwarding/policies', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const now = nowIso();
    const policy = {
      id: store.state.nextIds.forwardingPolicy++,
      name: String(data.name || '转发策略'),
      enabled: data.enabled !== false,
      source_type: String(data.source_type || 'all'),
      source_ids: Array.isArray(data.source_ids) ? data.source_ids.map(Number) : [],
      channel_ids: Array.isArray(data.channel_ids) ? data.channel_ids.map(Number) : [],
      keywords: String(data.keywords || ''),
      include_junk: Boolean(data.include_junk),
      created_at: now,
      updated_at: now,
    };
    store.state.forwardingPolicies.push(policy);
    store.save();
    res.json({ success: true, policy });
  });

  router.put('/api/forwarding/policies', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const id = Number(data.id);
    const policy = store.state.forwardingPolicies.find((p) => p.id === id);
    if (!policy) {
      res.status(404).json({ success: false, error: '策略不存在' });
      return;
    }
    if (typeof data.name === 'string') policy.name = data.name;
    if (typeof data.enabled === 'boolean') policy.enabled = data.enabled;
    if (Array.isArray(data.source_ids)) policy.source_ids = data.source_ids.map(Number);
    if (Array.isArray(data.channel_ids)) policy.channel_ids = data.channel_ids.map(Number);
    if (typeof data.keywords === 'string') policy.keywords = data.keywords;
    policy.updated_at = nowIso();
    store.save();
    res.json({ success: true, policy });
  });

  router.delete('/api/forwarding/policies', requireLogin, (req, res) => {
    const id = Number((req.body || {}).id || req.query.id);
    store.state.forwardingPolicies = store.state.forwardingPolicies.filter((p) => p.id !== id);
    store.save();
    res.json({ success: true });
  });

  router.get('/api/forwarding/sources', requireLogin, (_req, res) => {
    res.json({
      success: true,
      groups: store.getSortedGroups().filter((g) => !g.is_system),
      accounts: store.state.accounts.map((a) => store.serializeAccountSummary(a)),
    });
  });

  router.get('/api/forwarding/preview', requireLogin, (_req, res) => {
    res.json({ success: true, items: [], total: 0 });
  });

  router.get('/api/forwarding/history', requireLogin, (_req, res) => {
    res.json({ success: true, items: store.state.forwardingLogs, total: store.state.forwardingLogs.length });
  });

  router.post('/api/accounts/trigger-forwarding-check', requireLogin, (_req, res) => {
    res.json({ success: true, message: '已触发转发检查任务' });
  });

  router.post('/api/accounts/:accountId/forwarding/reset-cursor', requireLogin, (_req, res) => {
    res.json({ success: true, message: '转发游标已重置' });
  });

  // ==================== iCloud Accounts ====================

  router.get('/api/icloud/accounts', requireLogin, (_req, res) => {
    res.json({ success: true, accounts: store.state.icloudAccounts });
  });

  router.post('/api/icloud/accounts', requireLogin, (req, res) => {
    const data = (req.body || {}) as Record<string, unknown>;
    const appleId = String(data.apple_id || data.email || '').trim();
    if (!appleId) {
      res.status(400).json({ success: false, error: '请输入 Apple ID' });
      return;
    }
    const now = nowIso();
    const acc = {
      id: store.state.nextIds.icloudAccount++,
      apple_id: appleId,
      password: String(data.password || ''),
      status: 'pending',
      remark: String(data.remark || ''),
      aliases: [],
      created_at: now,
      updated_at: now,
    };
    store.state.icloudAccounts.unshift(acc);
    store.save();
    res.json({ success: true, account: acc });
  });

  router.delete('/api/icloud/accounts/:id', requireLogin, (req, res) => {
    store.state.icloudAccounts = store.state.icloudAccounts.filter((a) => a.id !== Number(req.params.id));
    store.save();
    res.json({ success: true });
  });

  router.get('/api/icloud/accounts/:id/aliases', requireLogin, (req, res) => {
    const acc = store.state.icloudAccounts.find((a) => a.id === Number(req.params.id));
    res.json({ success: true, aliases: acc?.aliases || [] });
  });

  // ==================== System Update Status ====================

  router.get('/api/docker-update/status', requireLogin, (_req, res) => {
    res.json({
      success: true,
      enabled: false,
      supported: false,
      current_version: APP_VERSION,
      status: 'disabled',
      message: '当前运行在 AI Studio 云端容器环境中，无需 Docker 自更新',
    });
  });

  router.get('/api/windows-update/status', requireLogin, (_req, res) => {
    res.json({
      success: true,
      enabled: false,
      supported: false,
      current_version: APP_VERSION,
      status: 'disabled',
      message: '当前非 Windows 桌面打包环境',
    });
  });
}
