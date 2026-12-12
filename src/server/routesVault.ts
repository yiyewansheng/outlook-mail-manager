import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, Router } from 'express';
import { requireLogin } from './routesCore.ts';
import { SECRET_KEY, store } from './store.ts';

interface EncryptedPayload {
  iv: string;
  tag: string;
  data: string;
}

interface StoredVaultItem {
  id: string;
  platform: string;
  platformName: string;
  category: 'social' | 'dev_ai' | 'general';
  linkedEmail: string;
  username: string;
  passwordEnc: EncryptedPayload;
  url: string;
  notesEnc: EncryptedPayload | null;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

interface VaultStoreData {
  version: number;
  items: StoredVaultItem[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const VAULT_STORE_PATH = path.join(DATA_DIR, 'vault-store.json');
const VAULT_KEY = crypto.scryptSync(SECRET_KEY, 'outlook-vault-aes256gcm-v1', 32);

const ALLOWED_CATEGORIES = new Set(['social', 'dev_ai', 'general']);

function encryptSecret(plain: string): EncryptedPayload {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', VAULT_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  };
}

function decryptSecret(payload: EncryptedPayload | null | undefined): string {
  if (!payload || !payload.iv || !payload.tag || typeof payload.data !== 'string') {
    return '';
  }
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      VAULT_KEY,
      Buffer.from(payload.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.data, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

function sanitizeHttpUrl(raw: unknown): string {
  const trimmed = String(raw || '').trim().slice(0, 500);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    // Allow shorthand domain like x.com -> https://x.com if safe
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?$/.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return '';
  }
}

function computeVaultCsrfToken(req: Request): string {
  const sessionCookie = String(req.cookies?.outlook_manager_session || '').trim();
  return crypto
    .createHmac('sha256', VAULT_KEY)
    .update(`vault-csrf-v1:${sessionCookie}`)
    .digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

function verifyVaultCsrf(req: Request, res: Response): boolean {
  const expected = computeVaultCsrfToken(req);
  const bodyToken =
    req.body && typeof req.body === 'object' ? String((req.body as Record<string, unknown>)._csrf || '').trim() : '';
  const headerToken = String(req.headers['x-vault-csrf'] || '').trim();
  const queryToken = String(req.query._csrf || '').trim();
  const provided = headerToken || bodyToken || queryToken;

  if (provided && timingSafeHexEqual(provided, expected)) {
    return true;
  }

  // Fallback for direct API tooling carrying explicit XMLHttpRequest header on same-host requests
  const xrw = String(req.headers['x-requested-with'] || '');
  const fetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (xrw === 'XMLHttpRequest' && fetchSite !== 'cross-site') {
    const origin = String(req.headers.origin || '').trim();
    if (!origin) {
      return true;
    }
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const reqHosts = new Set<string>();
      for (const h of [req.headers['x-forwarded-host'], req.headers.host]) {
        const v = String(h || '').split(',')[0].trim().toLowerCase();
        if (v) reqHosts.add(v);
      }
      for (const u of [process.env.APP_URL, process.env.SHARED_APP_URL]) {
        if (!u) continue;
        try {
          reqHosts.add(new URL(u).host.toLowerCase());
        } catch {
          // Ignore malformed env URL
        }
      }
      if (reqHosts.has(originHost)) {
        return true;
      }
    } catch {
      // Reject malformed origin
    }
  }

  res.status(403).json({ success: false, error: '安全校验未通过，请刷新页面后重试' });
  return false;
}

class VaultStore {
  public data: VaultStoreData;
  private lastMtimeMs = 0;

  constructor() {
    this.data = this.load();
  }

  private load(): VaultStoreData {
    try {
      if (fs.existsSync(VAULT_STORE_PATH)) {
        const stat = fs.statSync(VAULT_STORE_PATH);
        const raw = fs.readFileSync(VAULT_STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<VaultStoreData>;
        if (Array.isArray(parsed.items)) {
          this.lastMtimeMs = stat.mtimeMs;
          return {
            version: Number(parsed.version) || 1,
            items: parsed.items,
          };
        }
      }
    } catch (err) {
      console.warn('[Vault] Failed to load vault store, initializing empty store:', err);
    }
    const empty: VaultStoreData = { version: 1, items: [] };
    this.saveData(empty);
    return empty;
  }

  public syncFromDisk(): void {
    try {
      if (!fs.existsSync(VAULT_STORE_PATH)) return;
      const stat = fs.statSync(VAULT_STORE_PATH);
      if (stat.mtimeMs <= this.lastMtimeMs) return;
      const raw = fs.readFileSync(VAULT_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<VaultStoreData>;
      if (Array.isArray(parsed.items)) {
        this.data = {
          version: Number(parsed.version) || 1,
          items: parsed.items,
        };
        this.lastMtimeMs = stat.mtimeMs;
      }
    } catch (err) {
      console.warn('[Vault] Failed to sync vault store from disk:', err);
    }
  }

  private saveData(data: VaultStoreData): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const serialized = JSON.stringify(data, null, 2);
    const tmpPath = `${VAULT_STORE_PATH}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    let fd: number | null = null;
    try {
      fd = fs.openSync(tmpPath, 'w', 0o600);
      fs.writeFileSync(fd, serialized, 'utf8');
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = null;
      fs.renameSync(tmpPath, VAULT_STORE_PATH);
      // Verify file is readable on disk with expected record count
      const verifyRaw = fs.readFileSync(VAULT_STORE_PATH, 'utf8');
      const verifyParsed = JSON.parse(verifyRaw) as Partial<VaultStoreData>;
      if (!Array.isArray(verifyParsed.items) || verifyParsed.items.length !== data.items.length) {
        throw new Error('Vault persistence verification failed');
      }
      this.lastMtimeMs = fs.statSync(VAULT_STORE_PATH).mtimeMs;
    } catch (err) {
      if (fd !== null) {
        try {
          fs.closeSync(fd);
        } catch {
          // Ignore close error
        }
      }
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup error
      }
      throw err;
    }
  }

  public save(): void {
    this.saveData(this.data);
  }
}

const vaultStore = new VaultStore();

function toPublicItem(item: StoredVaultItem) {
  return {
    id: item.id,
    platform: item.platform,
    platformName: item.platformName,
    category: item.category,
    linkedEmail: item.linkedEmail,
    username: item.username,
    url: item.url,
    hasNotes: Boolean(item.notesEnc),
    favorite: Boolean(item.favorite),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function getFileHash(relativePath: string): string {
  try {
    const content = fs.readFileSync(path.join(process.cwd(), relativePath));
    return crypto.createHash('md5').update(content).digest('hex').slice(0, 10);
  } catch {
    return String(Date.now());
  }
}

function getLinkedOutlookEmails(): string[] {
  return store.state.accounts
    .map((a) => a.email)
    .filter(Boolean);
}

export function registerVaultRoutes(router: Router): void {
  // Standalone Password Manager page
  router.get('/vault', requireLogin, (req: Request, res: Response) => {
    vaultStore.syncFromDisk();
    const htmlPath = path.join(process.cwd(), 'templates', 'vault.html');
    if (!fs.existsSync(htmlPath)) {
      res.status(500).send('Password vault template not found');
      return;
    }

    const cssVer = getFileHash('static/css/vault.css');
    const jsVer = getFileHash('static/js/vault.js');
    const initialEmail = String(req.query.email || '').trim().slice(0, 200);
    const bootstrapJson = JSON.stringify({
      initialEmail,
      csrfToken: computeVaultCsrfToken(req),
      outlookEmails: getLinkedOutlookEmails(),
      items: vaultStore.data.items.map(toPublicItem),
    }).replace(/</g, '\\u003c');

    let html = fs.readFileSync(htmlPath, 'utf8');
    html = html
      .replace(/\/static\/css\/vault\.css(\?v=[^"']*)?/g, `/static/css/vault.css?v=${cssVer}`)
      .replace(/\/static\/js\/vault\.js(\?v=[^"']*)?/g, `/static/js/vault.js?v=${jsVer}`)
      .replace(
        '</head>',
        `<script>window.__VAULT_BOOTSTRAP__ = ${bootstrapJson};</script>\n</head>`
      );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  });

  // List vault credentials (passwords masked; decrypt only via /reveal)
  router.get('/api/vault/items', requireLogin, (req: Request, res: Response) => {
    vaultStore.syncFromDisk();
    const emailFilter = String(req.query.email || '').trim().toLowerCase();
    const platformFilter = String(req.query.platform || '').trim().toLowerCase();
    const categoryFilter = String(req.query.category || '').trim().toLowerCase();
    const favoriteOnly = String(req.query.favorite || '') === '1';
    const q = String(req.query.q || '').trim().toLowerCase();

    const allItems = vaultStore.data.items;
    const filtered = allItems.filter((item) => {
      if (emailFilter && item.linkedEmail.toLowerCase() !== emailFilter) return false;
      if (platformFilter && item.platform.toLowerCase() !== platformFilter) return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (favoriteOnly && !item.favorite) return false;
      if (q) {
        const hay = `${item.platformName} ${item.platform} ${item.username} ${item.linkedEmail} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      csrfToken: computeVaultCsrfToken(req),
      items: filtered.map(toPublicItem),
      totalCount: allItems.length,
      outlookEmails: getLinkedOutlookEmails(),
    });
  });

  // Create credential
  router.post('/api/vault/items', requireLogin, (req: Request, res: Response) => {
    if (!verifyVaultCsrf(req, res)) return;
    vaultStore.syncFromDisk();

    const body = (req.body || {}) as Record<string, unknown>;
    const platform = String(body.platform || 'custom').trim().toLowerCase().slice(0, 60) || 'custom';
    const platformName = String(body.platformName || '').trim().slice(0, 80);
    const categoryRaw = String(body.category || 'general').trim().toLowerCase();
    const category = (ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : 'general') as StoredVaultItem['category'];
    const linkedEmail = String(body.linkedEmail || '').trim().slice(0, 200);
    const username = String(body.username || '').trim().slice(0, 200);
    const password = String(body.password || '').slice(0, 500);
    const url = sanitizeHttpUrl(body.url);
    const notes = String(body.notes || '').trim().slice(0, 2000);
    const favorite = Boolean(body.favorite);

    if (!platformName) {
      res.status(400).json({ success: false, error: '请选择或填写平台名称' });
      return;
    }
    if (!username) {
      res.status(400).json({ success: false, error: '请输入账号或用户名' });
      return;
    }
    if (!password) {
      res.status(400).json({ success: false, error: '请输入密码' });
      return;
    }

    const now = new Date().toISOString();
    const record: StoredVaultItem = {
      id: `vlt_${crypto.randomBytes(8).toString('hex')}`,
      platform,
      platformName,
      category,
      linkedEmail,
      username,
      passwordEnc: encryptSecret(password),
      url,
      notesEnc: notes ? encryptSecret(notes) : null,
      favorite,
      createdAt: now,
      updatedAt: now,
    };

    vaultStore.data.items.unshift(record);
    try {
      vaultStore.save();
    } catch (err) {
      vaultStore.data.items.shift();
      console.error('[Vault] Failed to write credential to disk:', err);
      res.status(500).json({ success: false, error: '密码写入失败，请稍后重试' });
      return;
    }

    console.log(`[Vault] Saved credential ${record.id} (total=${vaultStore.data.items.length})`);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, item: toPublicItem(record), totalCount: vaultStore.data.items.length });
  });

  // Update credential
  router.put('/api/vault/items/:id', requireLogin, (req: Request, res: Response) => {
    if (!verifyVaultCsrf(req, res)) return;
    vaultStore.syncFromDisk();

    const idx = vaultStore.data.items.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: '记录不存在' });
      return;
    }

    const prevSnapshot = { ...vaultStore.data.items[idx] };
    const target = vaultStore.data.items[idx];
    const body = (req.body || {}) as Record<string, unknown>;

    if (typeof body.platform === 'string' && body.platform.trim()) {
      target.platform = body.platform.trim().toLowerCase().slice(0, 60);
    }
    if (typeof body.platformName === 'string') {
      const name = body.platformName.trim().slice(0, 80);
      if (!name) {
        res.status(400).json({ success: false, error: '平台名称不能为空' });
        return;
      }
      target.platformName = name;
    }
    if (typeof body.category === 'string') {
      const cat = body.category.trim().toLowerCase();
      if (ALLOWED_CATEGORIES.has(cat)) {
        target.category = cat as StoredVaultItem['category'];
      }
    }
    if (typeof body.linkedEmail === 'string') {
      target.linkedEmail = body.linkedEmail.trim().slice(0, 200);
    }
    if (typeof body.username === 'string') {
      const user = body.username.trim().slice(0, 200);
      if (!user) {
        res.status(400).json({ success: false, error: '账号或用户名不能为空' });
        return;
      }
      target.username = user;
    }
    if (typeof body.password === 'string' && body.password.length > 0) {
      target.passwordEnc = encryptSecret(body.password.slice(0, 500));
    }
    if (typeof body.url === 'string') {
      target.url = sanitizeHttpUrl(body.url);
    }
    if (typeof body.notes === 'string') {
      const trimmedNotes = body.notes.trim().slice(0, 2000);
      target.notesEnc = trimmedNotes ? encryptSecret(trimmedNotes) : null;
    }
    if (typeof body.favorite === 'boolean') {
      target.favorite = body.favorite;
    }

    target.updatedAt = new Date().toISOString();
    try {
      vaultStore.save();
    } catch (err) {
      vaultStore.data.items[idx] = prevSnapshot;
      console.error('[Vault] Failed to update credential on disk:', err);
      res.status(500).json({ success: false, error: '密码更新写入失败，请稍后重试' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, item: toPublicItem(target) });
  });

  // Reveal single credential password & notes on demand
  router.post('/api/vault/items/:id/reveal', requireLogin, (req: Request, res: Response) => {
    if (!verifyVaultCsrf(req, res)) return;
    vaultStore.syncFromDisk();

    const target = vaultStore.data.items.find((item) => item.id === req.params.id);
    if (!target) {
      res.status(404).json({ success: false, error: '记录不存在' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      id: target.id,
      password: decryptSecret(target.passwordEnc),
      notes: decryptSecret(target.notesEnc),
    });
  });

  // Toggle favorite
  router.post('/api/vault/items/:id/favorite', requireLogin, (req: Request, res: Response) => {
    if (!verifyVaultCsrf(req, res)) return;
    vaultStore.syncFromDisk();

    const target = vaultStore.data.items.find((item) => item.id === req.params.id);
    if (!target) {
      res.status(404).json({ success: false, error: '记录不存在' });
      return;
    }

    const prevFav = target.favorite;
    const prevUpdated = target.updatedAt;
    target.favorite = !target.favorite;
    target.updatedAt = new Date().toISOString();
    try {
      vaultStore.save();
    } catch (err) {
      target.favorite = prevFav;
      target.updatedAt = prevUpdated;
      console.error('[Vault] Failed to persist favorite toggle:', err);
      res.status(500).json({ success: false, error: '收藏状态写入失败，请稍后重试' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, item: toPublicItem(target) });
  });

  // Delete credential
  router.delete('/api/vault/items/:id', requireLogin, (req: Request, res: Response) => {
    if (!verifyVaultCsrf(req, res)) return;
    vaultStore.syncFromDisk();

    const idx = vaultStore.data.items.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: '记录不存在' });
      return;
    }

    const [removed] = vaultStore.data.items.splice(idx, 1);
    try {
      vaultStore.save();
    } catch (err) {
      vaultStore.data.items.splice(idx, 0, removed);
      console.error('[Vault] Failed to persist credential deletion:', err);
      res.status(500).json({ success: false, error: '删除写入失败，请稍后重试' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, totalCount: vaultStore.data.items.length });
  });
}
