import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AccountRecord,
  GroupRecord,
  StoreState,
  TagRecord,
} from './types.ts';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const DEFAULT_ACCOUNTS_PATH = path.join(DATA_DIR, 'default-accounts.txt');

export const SECRET_KEY =
  process.env.SECRET_KEY ||
  crypto.createHash('sha256').update(`outlook-email-secret-${process.cwd()}`).digest('hex');

const DEFAULT_PASSWORD = process.env.LOGIN_PASSWORD || '!123456qweQWEQWE';

export function nowIso(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function loadDefaultAccountLines(): Array<{
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
  remark: string;
}> {
  try {
    if (!fs.existsSync(DEFAULT_ACCOUNTS_PATH)) {
      return [];
    }
    const raw = fs.readFileSync(DEFAULT_ACCOUNTS_PATH, 'utf-8');
    const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const parsed: Array<{
      email: string;
      password: string;
      client_id: string;
      refresh_token: string;
      remark: string;
    }> = [];
    const seen = new Set<string>();

    for (const line of lines) {
      const parts = line.split('----').map((p) => p.trim());
      if (parts.length < 4 || !parts[0] || !parts[0].includes('@') || !parts[2] || !parts[3]) {
        continue;
      }
      const key = parts[0].toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const recoveryParts: string[] = [];
      if (parts[4]) recoveryParts.push(`辅助邮箱: ${parts[4]}`);
      if (parts[5]) recoveryParts.push(`辅助密码: ${parts[5]}`);

      parsed.push({
        email: parts[0],
        password: parts[1] || '',
        client_id: parts[2],
        refresh_token: parts[3],
        remark: recoveryParts.join(' | '),
      });
    }
    return parsed;
  } catch (err) {
    console.warn('[Store] Failed to read default accounts seed file:', err);
    return [];
  }
}

function seedDefaultAccountsIntoState(state: StoreState): boolean {
  const defaultEntries = loadDefaultAccountLines();
  if (defaultEntries.length === 0) {
    return false;
  }

  const existingEmails = new Set(state.accounts.map((a) => a.email.toLowerCase()));
  const defaultGroup = state.groups.find((g) => g.name === '默认分组') || state.groups.find((g) => g.id === 1);
  const groupId = defaultGroup ? defaultGroup.id : 1;
  const now = nowIso();
  let added = 0;

  for (const entry of defaultEntries) {
    if (existingEmails.has(entry.email.toLowerCase())) {
      continue;
    }
    const id = state.nextIds.account++;
    state.accounts.push({
      id,
      email: entry.email,
      password: entry.password,
      client_id: entry.client_id,
      refresh_token: entry.refresh_token,
      group_id: groupId,
      remark: entry.remark,
      status: 'active',
      account_type: 'outlook',
      provider: 'outlook',
      imap_host: 'outlook.live.com',
      imap_port: 993,
      imap_password: '',
      authorization_type: 'graph',
      graph_token_scope: '',
      forward_enabled: false,
      proxy_url: '',
      fallback_proxy_url_1: '',
      fallback_proxy_url_2: '',
      sort_order: null,
      manual_order: state.accounts.length + 1,
      last_refresh_at: null,
      last_refresh_success_at: null,
      refresh_token_updated_at: now,
      refresh_token_expires_at: null,
      last_refresh_status: null,
      last_refresh_error: null,
      last_refresh_token_rotated: null,
      aliases: [],
      tag_ids: [],
      created_at: now,
      updated_at: now,
    });
    existingEmails.add(entry.email.toLowerCase());
    added++;
  }

  state.settings.default_accounts_seeded = 'true';
  state.settings.enable_scheduled_refresh = 'true';
  state.settings.refresh_strategy_mode = 'expiry';
  state.settings.refresh_token_include_missing_anchor = 'true';
  if (!state.settings.refresh_interval_days || state.settings.refresh_interval_days === '30') {
    state.settings.refresh_interval_days = '7';
  }
  return added > 0;
}

function createInitialState(seedDefaults = true): StoreState {
  const now = nowIso();
  const hashedPassword = bcrypt.hashSync(DEFAULT_PASSWORD, 10);

  const initialState: StoreState = {
    nextIds: {
      group: 3,
      account: 1,
      tag: 1,
      tempEmail: 1,
      cloudflareChannel: 1,
      emailShare: 1,
      uploadAccount: 1,
      refreshLog: 1,
      forwardingLog: 1,
      notificationChannel: 1,
      forwardingPolicy: 1,
      icloudAccount: 1,
    },
    settings: {
      login_password: hashedPassword,
      login_session_version: '1',
      app_timezone: 'Asia/Shanghai',
      active_skin_id: 'classic',
      mail_fetch_timeout_seconds: String(Number(process.env.MAIL_FETCH_OVERALL_TIMEOUT) || 120),
      gptmail_base_url: process.env.GPTMAIL_BASE_URL || 'https://mail.chatgpt.org.uk',
      gptmail_api_key: process.env.GPTMAIL_API_KEY || 'gpt-test',
      duckmail_base_url: process.env.DUCKMAIL_BASE_URL || 'https://api.duckmail.sbs',
      duckmail_api_key: process.env.DUCKMAIL_API_KEY || '',
      cloudflare_worker_domain: '',
      cloudflare_email_domains: '',
      cloudflare_admin_password: '',
      cloudflare_ai_username_enabled: 'false',
      cloudflare_ai_username_api_url: '',
      cloudflare_ai_username_model: '',
      cloudflare_ai_username_prompt: '',
      cloudflare_ai_username_api_key: '',
      external_api_key: '',
      external_api_key_permission: 'readonly',
      email_share_public_base_url: '',
      refresh_strategy_mode: 'expiry',
      refresh_token_expires_within_days: '7',
      refresh_token_default_lifetime_days: '90',
      refresh_token_include_missing_anchor: 'true',
      enable_scheduled_refresh: 'true',
      refresh_legacy_retired: 'false',
      use_cron_schedule: 'false',
      refresh_cron: '0 2 * * *',
      refresh_interval_days: '7',
      default_accounts_seeded: 'false',
      show_account_created_at: 'true',
      show_account_sort_order: 'false',
      show_group_id: 'true',
      show_project_management: 'false',
      normal_mail_local_retention_enabled: 'false',
      forward_check_interval_minutes: '5',
      forward_check_interval_seconds: '300',
      forward_execution_mode: 'sequential',
      forward_parallel_workers: '3',
      forward_account_delay_seconds: '0',
      forward_email_window_minutes: '0',
      forward_include_junkemail: 'false',
      forward_keywords: '',
      email_forward_recipient: '',
      smtp_host: '',
      smtp_port: '465',
      smtp_username: '',
      smtp_password: '',
      smtp_from_email: '',
      smtp_provider: 'custom',
      smtp_use_tls: 'false',
      smtp_use_ssl: 'true',
      telegram_bot_token: '',
      telegram_chat_id: '',
      telegram_topic_id: '',
      telegram_proxy_url: '',
      wecom_webhook_url: '',
      feishu_webhook_url: '',
      feishu_sign_secret: '',
      webdav_backup_enabled: 'false',
      webdav_backup_url: '',
      webdav_backup_username: '',
      webdav_backup_password: '',
      webdav_backup_cron: '0 3 * * *',
      webdav_backup_last_run_at: '',
      webdav_backup_last_status: '',
      webdav_backup_last_message: '',
      webdav_backup_last_filename: '',
    },
    groups: [
      {
        id: 2,
        name: '临时邮箱',
        description: 'GPTMail / DuckMail 临时邮箱服务',
        color: '#00bcf2',
        proxy_url: '',
        fallback_proxy_url_1: '',
        fallback_proxy_url_2: '',
        is_system: 1,
        parent_id: null,
        level: 1,
        sort_order: 0,
        created_at: now,
        updated_at: now,
      },
      {
        id: 1,
        name: '默认分组',
        description: '未分组的邮箱',
        color: '#666666',
        proxy_url: '',
        fallback_proxy_url_1: '',
        fallback_proxy_url_2: '',
        is_system: 0,
        parent_id: null,
        level: 1,
        sort_order: 1,
        created_at: now,
        updated_at: now,
      },
    ],
    tags: [],
    accounts: [],
    tempEmails: [],
    cloudflareChannels: [],
    emailShares: [],
    projects: [],
    projectAccounts: [],
    uploadAccounts: [],
    refreshLogs: [],
    forwardingLogs: [],
    notificationChannels: [],
    forwardingPolicies: [],
    icloudAccounts: [],
  };

  if (seedDefaults) {
    seedDefaultAccountsIntoState(initialState);
  }
  return initialState;
}

class DataStore {
  public state: StoreState;

  constructor() {
    this.state = this.load();
  }

  private load(): StoreState {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        const initial = createInitialState(false);
        const merged: StoreState = {
          ...initial,
          ...parsed,
          nextIds: { ...initial.nextIds, ...(parsed.nextIds || {}) },
          settings: { ...initial.settings, ...(parsed.settings || {}) },
        };
        if (parsed.settings?.default_accounts_seeded !== 'true') {
          seedDefaultAccountsIntoState(merged);
          this.saveState(merged);
        }
        return merged;
      }
    } catch (err) {
      console.warn('[Store] Failed to load persisted store, using fresh state:', err);
    }
    const fresh = createInitialState(true);
    this.saveState(fresh);
    return fresh;
  }

  private saveState(state: StoreState): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[Store] Could not write store.json (using memory only):', err);
    }
  }

  public save(): void {
    this.saveState(this.state);
  }

  public verifyLoginPassword(plain: string): boolean {
    const stored = this.state.settings.login_password || '';
    if (!stored) return false;
    if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
      return bcrypt.compareSync(plain, stored);
    }
    return plain === stored;
  }

  public setLoginPassword(newPlain: string): void {
    this.state.settings.login_password = bcrypt.hashSync(newPlain, 10);
    const ver = Number(this.state.settings.login_session_version || '1') + 1;
    this.state.settings.login_session_version = String(ver);
    this.save();
  }

  public getSetting(key: string, defaultValue = ''): string {
    const val = this.state.settings[key];
    return val !== undefined ? val : defaultValue;
  }

  public setSetting(key: string, value: string): void {
    this.state.settings[key] = value;
  }

  public getSortedGroups(): Array<GroupRecord & { account_count: number; descendant_account_count: number; sort_position: number | null }> {
    const sorted = [...this.state.groups].sort((a, b) => {
      if (a.name === '临时邮箱' && b.name !== '临时邮箱') return -1;
      if (b.name === '临时邮箱' && a.name !== '临时邮箱') return 1;
      if (a.level !== b.level) return a.level - b.level;
      if ((a.parent_id ?? 0) !== (b.parent_id ?? 0)) return (a.parent_id ?? 0) - (b.parent_id ?? 0);
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.id - b.id;
    });

    const getDescendantIds = (groupId: number): number[] => {
      const ids = [groupId];
      for (const g of this.state.groups) {
        if (g.parent_id === groupId) {
          ids.push(...getDescendantIds(g.id));
        }
      }
      return ids;
    };

    const nonSystem = sorted.filter((g) => g.name !== '临时邮箱');
    return sorted.map((group) => {
      if (group.name === '临时邮箱') {
        return {
          ...group,
          account_count: this.state.tempEmails.length,
          descendant_account_count: this.state.tempEmails.length,
          sort_position: null,
        };
      }
      const directCount = this.state.accounts.filter((a) => a.group_id === group.id).length;
      const descendantIds = new Set(getDescendantIds(group.id));
      const descendantCount = this.state.accounts.filter((a) => descendantIds.has(a.group_id)).length;
      const siblings = nonSystem.filter((g) => g.parent_id === group.parent_id);
      const pos = siblings.findIndex((g) => g.id === group.id) + 1;
      return {
        ...group,
        account_count: directCount,
        descendant_account_count: descendantCount,
        sort_position: pos > 0 ? pos : null,
      };
    });
  }

  public getTagsForIds(tagIds: number[]): TagRecord[] {
    const set = new Set(tagIds);
    return this.state.tags.filter((t) => set.has(t.id));
  }

  public serializeAccountSummary(account: AccountRecord): Record<string, unknown> {
    const group = this.state.groups.find((g) => g.id === account.group_id);
    const hasProxyOverride = Boolean(
      account.proxy_url || account.fallback_proxy_url_1 || account.fallback_proxy_url_2
    );

    let refreshWarning = '';
    if (account.refresh_token_expires_at && account.account_type === 'outlook') {
      const expiresMs = Date.parse(account.refresh_token_expires_at);
      const windowDays = Number(this.getSetting('refresh_token_expires_within_days', '7')) || 7;
      if (!Number.isNaN(expiresMs)) {
        const diffDays = (expiresMs - Date.now()) / (1000 * 60 * 60 * 24);
        if (diffDays <= 0) refreshWarning = 'expired';
        else if (diffDays <= windowDays) refreshWarning = 'expiring_soon';
      }
    }

    return {
      id: account.id,
      email: account.email,
      group_id: account.group_id,
      group_name: group?.name || '默认分组',
      group_color: group?.color || '#666666',
      remark: account.remark || '',
      status: account.status || 'active',
      sort_order: account.sort_order,
      manual_order: account.manual_order,
      account_type: account.account_type || 'outlook',
      provider: account.provider || 'outlook',
      authorization_type: account.authorization_type || (account.account_type === 'imap' ? 'imap' : 'graph'),
      graph_token_scope: account.graph_token_scope || '',
      forward_enabled: Boolean(account.forward_enabled),
      proxy_override_enabled: hasProxyOverride,
      last_refresh_at: account.last_refresh_at,
      last_refresh_success_at: account.last_refresh_success_at,
      refresh_token_updated_at: account.refresh_token_updated_at,
      refresh_token_expires_at: account.refresh_token_expires_at,
      refresh_token_warning: refreshWarning,
      last_refresh_status: account.last_refresh_status,
      last_refresh_error: account.last_refresh_error,
      last_refresh_token_rotated: account.last_refresh_token_rotated,
      created_at: account.created_at,
      updated_at: account.updated_at,
      tags: this.getTagsForIds(account.tag_ids || []),
    };
  }

  public addRefreshLog(entry: {
    account_id: number;
    account_email: string;
    refresh_type: string;
    status: 'success' | 'failed';
    error_message?: string;
    token_rotated?: boolean;
  }): void {
    this.state.refreshLogs.unshift({
      id: this.state.nextIds.refreshLog++,
      account_id: entry.account_id,
      account_email: entry.account_email,
      refresh_type: entry.refresh_type,
      status: entry.status,
      error_message: entry.error_message || '',
      token_rotated: Boolean(entry.token_rotated),
      created_at: nowIso(),
    });
    if (this.state.refreshLogs.length > 500) {
      this.state.refreshLogs.length = 500;
    }
  }
}

export const store = new DataStore();

// Signed cookie token helpers
export function signSessionCookie(payload: {
  loggedIn: boolean;
  version: string;
  exp: number | null;
}): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET_KEY).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionCookie(token: string | undefined): {
  loggedIn: boolean;
  version: string;
  exp: number | null;
} | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET_KEY).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as {
      loggedIn?: boolean;
      version?: string;
      exp?: number | null;
    };
    if (!parsed.loggedIn) return null;
    if (parsed.exp && Date.now() > parsed.exp) return null;
    const currentVer = store.getSetting('login_session_version', '1');
    if (parsed.version !== currentVer) return null;
    return {
      loggedIn: true,
      version: parsed.version,
      exp: parsed.exp ?? null,
    };
  } catch {
    return null;
  }
}
