import type { AccountRecord, EmailMessageItem, TempEmailRecord } from './types.ts';
import { nowIso, store } from './store.ts';

export const OAUTH_CLIENT_ID =
  process.env.OAUTH_CLIENT_ID || '9e5f94bc-e8a4-4e73-b8be-63364c29d753';
export const OAUTH_REDIRECT_URI =
  process.env.OAUTH_REDIRECT_URI || 'http://localhost:8080';

export const OAUTH_SCOPES = [
  'https://graph.microsoft.com/Mail.Read',
  'https://graph.microsoft.com/Mail.ReadWrite',
  'https://graph.microsoft.com/Mail.Send',
  'https://graph.microsoft.com/User.Read',
  'offline_access',
];

const TOKEN_URL_GRAPH = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const TOKEN_URL_CONSUMERS = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';
const TOKEN_URL_LIVE = 'https://login.live.com/oauth20_token.srf';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAIL_PROVIDERS: Record<
  string,
  { key: string; label: string; imap_host: string; imap_port: number; account_type: 'outlook' | 'imap' }
> = {
  outlook: {
    key: 'outlook',
    label: 'Outlook',
    imap_host: 'outlook.live.com',
    imap_port: 993,
    account_type: 'outlook',
  },
  gmail: {
    key: 'gmail',
    label: 'Gmail',
    imap_host: 'imap.gmail.com',
    imap_port: 993,
    account_type: 'imap',
  },
  qq: {
    key: 'qq',
    label: 'QQ 邮箱',
    imap_host: 'imap.qq.com',
    imap_port: 993,
    account_type: 'imap',
  },
  '163': {
    key: '163',
    label: '网易 163',
    imap_host: 'imap.163.com',
    imap_port: 993,
    account_type: 'imap',
  },
  '126': {
    key: '126',
    label: '网易 126',
    imap_host: 'imap.126.com',
    imap_port: 993,
    account_type: 'imap',
  },
  icloud: {
    key: 'icloud',
    label: 'iCloud',
    imap_host: 'imap.mail.me.com',
    imap_port: 993,
    account_type: 'imap',
  },
  custom: {
    key: 'custom',
    label: '自定义 IMAP',
    imap_host: '',
    imap_port: 993,
    account_type: 'imap',
  },
};

export function buildErrorPayload(
  code: string,
  message: string,
  type = 'Error',
  status = 400,
  details = ''
) {
  return { code, message, type, status, details };
}

export function parseAccountImportLine(
  line: string,
  accountFormat = 'client_id_refresh_token',
  provider = 'outlook',
  imapHost = '',
  imapPort = 993
): {
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
  provider: string;
  account_type: 'outlook' | 'imap';
  imap_host: string;
  imap_port: number;
  imap_password: string;
} | null {
  const parts = line
    .trim()
    .split('----')
    .map((p) => p.trim());
  if (!parts[0] || !parts[0].includes('@')) {
    return null;
  }

  const normalizedProvider = (provider || 'outlook').trim().toLowerCase();

  if (normalizedProvider === 'outlook') {
    if (parts.length < 4) return null;
    const [email, password, third, fourth] = parts;
    let clientId = third;
    let refreshToken = fourth;

    if (accountFormat === 'refresh_token_client_id') {
      refreshToken = third;
      clientId = fourth;
    } else if (accountFormat === 'auto' || (!UUID_REGEX.test(third) && UUID_REGEX.test(fourth))) {
      refreshToken = third;
      clientId = fourth;
    }

    if (!clientId || !refreshToken) return null;
    return {
      email,
      password,
      client_id: clientId,
      refresh_token: refreshToken,
      provider: 'outlook',
      account_type: 'outlook',
      imap_host: 'outlook.live.com',
      imap_port: 993,
      imap_password: '',
    };
  }

  // IMAP provider
  if (parts.length < 2) return null;
  const email = parts[0];
  const password = parts[1];
  const meta = MAIL_PROVIDERS[normalizedProvider] || MAIL_PROVIDERS.custom;
  let host = meta.imap_host || imapHost;
  let port = meta.imap_port || imapPort || 993;

  if (meta.key === 'custom' && parts.length >= 4) {
    host = parts[2] || host;
    const parsedPort = Number(parts[3] || port);
    if (!Number.isFinite(parsedPort) || parsedPort <= 0) return null;
    port = parsedPort;
  }

  if (!password || !host) return null;

  return {
    email,
    password: '',
    client_id: '',
    refresh_token: '',
    provider: meta.key,
    account_type: 'imap',
    imap_host: host,
    imap_port: port,
    imap_password: password,
  };
}

export interface TokenRefreshResult {
  success: boolean;
  access_token?: string;
  refresh_token?: string;
  token_rotated?: boolean;
  scope?: string;
  expires_in?: number;
  method?: string;
  error?: string;
}

export async function refreshMicrosoftAccessToken(
  clientId: string,
  refreshToken: string,
  preferredScope = ''
): Promise<TokenRefreshResult> {
  if (!clientId || !refreshToken) {
    return { success: false, error: '缺少 client_id 或 refresh_token' };
  }

  const attempts: Array<{ url: string; method: string; params: Record<string, string> }> = [
    {
      url: TOKEN_URL_GRAPH,
      method: 'graph',
      params: {
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        scope: preferredScope || 'https://graph.microsoft.com/.default offline_access',
      },
    },
    {
      url: TOKEN_URL_CONSUMERS,
      method: 'consumers_graph',
      params: {
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        scope: 'https://graph.microsoft.com/Mail.ReadWrite https://graph.microsoft.com/Mail.Send offline_access',
      },
    },
    {
      url: TOKEN_URL_LIVE,
      method: 'live',
      params: {
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      },
    },
  ];

  let lastError = 'Token 刷新失败';

  for (const attempt of attempts) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(attempt.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(attempt.params).toString(),
        signal: controller.signal,
      });
      clearTimeout(timer);

      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (response.ok && typeof data.access_token === 'string' && data.access_token) {
        const newRefreshToken =
          typeof data.refresh_token === 'string' && data.refresh_token
            ? data.refresh_token
            : refreshToken;
        return {
          success: true,
          access_token: data.access_token,
          refresh_token: newRefreshToken,
          token_rotated: newRefreshToken !== refreshToken,
          scope: typeof data.scope === 'string' ? data.scope : '',
          expires_in: typeof data.expires_in === 'number' ? data.expires_in : 3600,
          method: attempt.method,
        };
      }

      const desc =
        (typeof data.error_description === 'string' && data.error_description) ||
        (typeof data.error === 'string' && data.error) ||
        `HTTP ${response.status}`;
      lastError = desc;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return { success: false, error: lastError };
}

export async function refreshAccountTokenAndPersist(
  account: AccountRecord,
  refreshType = 'manual'
): Promise<{
  success: boolean;
  access_token?: string;
  token_rotated: boolean;
  error?: string;
}> {
  if (account.account_type === 'imap') {
    return {
      success: false,
      token_rotated: false,
      error: 'IMAP 账号不支持 OAuth Token 刷新',
    };
  }

  const result = await refreshMicrosoftAccessToken(
    account.client_id,
    account.refresh_token,
    account.graph_token_scope
  );
  const now = nowIso();
  account.last_refresh_at = now;
  account.updated_at = now;

  if (result.success && result.access_token) {
    const lifetimeDays = Number(store.getSetting('refresh_token_default_lifetime_days', '90')) || 90;
    const expiresDate = new Date(Date.now() + lifetimeDays * 24 * 3600 * 1000)
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19);

    account.last_refresh_status = 'success';
    account.last_refresh_error = null;
    account.last_refresh_success_at = now;
    account.last_refresh_token_rotated = Boolean(result.token_rotated);
    if (result.refresh_token && result.refresh_token !== account.refresh_token) {
      account.refresh_token = result.refresh_token;
      account.refresh_token_updated_at = now;
    }
    account.refresh_token_expires_at = expiresDate;
    if (result.scope) {
      account.graph_token_scope = result.scope;
    }
    store.addRefreshLog({
      account_id: account.id,
      account_email: account.email,
      refresh_type: refreshType,
      status: 'success',
      token_rotated: Boolean(result.token_rotated),
    });
    store.save();
    return {
      success: true,
      access_token: result.access_token,
      token_rotated: Boolean(result.token_rotated),
    };
  }

  account.last_refresh_status = 'failed';
  account.last_refresh_error = result.error || 'Token 刷新失败';
  account.last_refresh_token_rotated = false;
  store.addRefreshLog({
    account_id: account.id,
    account_email: account.email,
    refresh_type: refreshType,
    status: 'failed',
    error_message: account.last_refresh_error,
    token_rotated: false,
  });
  store.save();
  return {
    success: false,
    token_rotated: false,
    error: account.last_refresh_error,
  };
}

export async function exchangeOAuthCodeForTokens(redirectedUrlOrCode: string): Promise<{
  success: boolean;
  refresh_token?: string;
  access_token?: string;
  client_id?: string;
  email?: string;
  scope?: string;
  error?: string;
}> {
  const raw = (redirectedUrlOrCode || '').trim();
  if (!raw) {
    return { success: false, error: '请提供重定向后的 URL 或授权码' };
  }

  let code = raw;
  if (raw.includes('code=')) {
    try {
      const parsed = new URL(raw.startsWith('http') ? raw : `http://localhost/?${raw}`);
      const c = parsed.searchParams.get('code');
      if (c) code = c;
    } catch {
      const match = raw.match(/[?&]code=([^&]+)/);
      if (match) code = decodeURIComponent(match[1]);
    }
  }

  try {
    const response = await fetch(TOKEN_URL_GRAPH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: OAUTH_CLIENT_ID,
        grant_type: 'authorization_code',
        code,
        redirect_uri: OAUTH_REDIRECT_URI,
        scope: OAUTH_SCOPES.join(' '),
      }).toString(),
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok || typeof data.refresh_token !== 'string') {
      return {
        success: false,
        error:
          (typeof data.error_description === 'string' && data.error_description) ||
          (typeof data.error === 'string' && data.error) ||
          `换取 Token 失败 (HTTP ${response.status})`,
      };
    }

    let email = '';
    if (typeof data.access_token === 'string') {
      try {
        const meRes = await fetch('https://graph.microsoft.com/v1.0/me', {
          headers: { Authorization: `Bearer ${data.access_token}` },
        });
        if (meRes.ok) {
          const me = (await meRes.json()) as Record<string, unknown>;
          email = String(me.mail || me.userPrincipalName || '');
        }
      } catch {
        // optional
      }
    }

    return {
      success: true,
      refresh_token: data.refresh_token,
      access_token: typeof data.access_token === 'string' ? data.access_token : '',
      client_id: OAUTH_CLIENT_ID,
      email,
      scope: typeof data.scope === 'string' ? data.scope : OAUTH_SCOPES.join(' '),
    };
  } catch (err) {
    return {
      success: false,
      error: `网络请求失败: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

function mapGraphFolder(folder: string): string {
  const f = (folder || 'inbox').toLowerCase();
  if (f === 'junkemail' || f === 'junk' || f === 'spam') return 'junkemail';
  if (f === 'sentitems' || f === 'sent') return 'sentitems';
  if (f === 'deleteditems' || f === 'trash' || f === 'deleted') return 'deleteditems';
  if (f === 'drafts') return 'drafts';
  return 'inbox';
}

function formatGraphAddress(recipient: unknown): string {
  if (!recipient || typeof recipient !== 'object') return '';
  const emailAddr = (recipient as { emailAddress?: { name?: string; address?: string } }).emailAddress;
  if (!emailAddr) return '';
  if (emailAddr.name && emailAddr.address && emailAddr.name !== emailAddr.address) {
    return `${emailAddr.name} <${emailAddr.address}>`;
  }
  return emailAddr.address || emailAddr.name || '';
}

function mapGraphMessage(raw: Record<string, unknown>, folder: string): EmailMessageItem {
  const toRecipients = Array.isArray(raw.toRecipients)
    ? raw.toRecipients.map(formatGraphAddress).filter(Boolean).join(', ')
    : '';
  const ccRecipients = Array.isArray(raw.ccRecipients)
    ? raw.ccRecipients.map(formatGraphAddress).filter(Boolean).join(', ')
    : '';
  const bodyObj = (raw.body || {}) as { contentType?: string; content?: string };
  const isHtml = (bodyObj.contentType || '').toLowerCase() === 'html';

  return {
    id: String(raw.id || ''),
    subject: String(raw.subject || '(无主题)'),
    from: formatGraphAddress(raw.from) || '未知发件人',
    to: toRecipients,
    cc: ccRecipients,
    date: String(raw.receivedDateTime || raw.sentDateTime || ''),
    is_read: Boolean(raw.isRead),
    has_attachments: Boolean(raw.hasAttachments),
    body_preview: String(raw.bodyPreview || ''),
    folder,
    body_html: isHtml ? String(bodyObj.content || '') : undefined,
    body_text: !isHtml ? String(bodyObj.content || '') : undefined,
  };
}

export async function fetchOutlookEmails(
  account: AccountRecord,
  folder = 'inbox',
  skip = 0,
  top = 20
): Promise<Record<string, unknown>> {
  if (account.account_type === 'imap') {
    return {
      success: false,
      error: buildErrorPayload(
        'IMAP_UNAVAILABLE_IN_SANDBOX',
        '当前云端 Node 运行环境仅支持 HTTPS 出站（Microsoft Graph API），不支持直连外部 IMAP 993 端口。请使用 Outlook OAuth2 / Graph 授权账号。',
        'UnsupportedProtocolError',
        501
      ),
    };
  }

  const tokenResult = await refreshAccountTokenAndPersist(account, 'mail_fetch');
  if (!tokenResult.success || !tokenResult.access_token) {
    return {
      success: false,
      error: buildErrorPayload(
        'TOKEN_REFRESH_FAILED',
        tokenResult.error || '无法获取 Microsoft Graph access_token',
        'AuthError',
        401
      ),
    };
  }

  const normalizedFolder = (folder || 'inbox').toLowerCase();
  const foldersToFetch = normalizedFolder === 'all' ? ['inbox', 'junkemail'] : [mapGraphFolder(normalizedFolder)];

  const allEmails: EmailMessageItem[] = [];
  for (const targetFolder of foldersToFetch) {
    const url =
      `https://graph.microsoft.com/v1.0/me/mailFolders/${encodeURIComponent(targetFolder)}/messages` +
      `?$top=${Math.min(50, Math.max(1, top))}&$skip=${Math.max(0, skip)}` +
      `&$orderby=receivedDateTime desc` +
      `&$select=id,subject,from,toRecipients,receivedDateTime,isRead,hasAttachments,bodyPreview`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${tokenResult.access_token}`,
        Accept: 'application/json',
      },
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = (data.error || {}) as { code?: string; message?: string };
      return {
        success: false,
        error: buildErrorPayload(
          errObj.code || 'GRAPH_API_ERROR',
          errObj.message || `Microsoft Graph 请求失败 (HTTP ${res.status})`,
          'GraphError',
          res.status
        ),
      };
    }

    const items = Array.isArray(data.value) ? data.value : [];
    for (const item of items) {
      allEmails.push(mapGraphMessage(item as Record<string, unknown>, targetFolder));
    }
  }

  allEmails.sort((a, b) => Date.parse(b.date || '0') - Date.parse(a.date || '0'));

  return {
    success: true,
    emails: allEmails,
    method: 'Graph API',
    folder: normalizedFolder,
    has_more: allEmails.length >= top,
  };
}

export async function fetchOutlookEmailDetail(
  account: AccountRecord,
  messageId: string
): Promise<Record<string, unknown>> {
  const tokenResult = await refreshAccountTokenAndPersist(account, 'mail_detail');
  if (!tokenResult.success || !tokenResult.access_token) {
    return {
      success: false,
      error: buildErrorPayload(
        'TOKEN_REFRESH_FAILED',
        tokenResult.error || '无法获取 access_token',
        'AuthError',
        401
      ),
    };
  }

  const headers = {
    Authorization: `Bearer ${tokenResult.access_token}`,
    Accept: 'application/json',
  };

  const msgRes = await fetch(
    `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}`,
    { headers }
  );
  const msgData = (await msgRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (!msgRes.ok) {
    const errObj = (msgData.error || {}) as { code?: string; message?: string };
    return {
      success: false,
      error: buildErrorPayload(
        errObj.code || 'GRAPH_API_ERROR',
        errObj.message || `获取邮件详情失败 (HTTP ${msgRes.status})`,
        'GraphError',
        msgRes.status
      ),
    };
  }

  const mapped = mapGraphMessage(msgData, 'inbox');
  const attachments: EmailMessageItem['attachments'] = [];

  if (mapped.has_attachments) {
    try {
      const attRes = await fetch(
        `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}/attachments`,
        { headers }
      );
      if (attRes.ok) {
        const attData = (await attRes.json()) as { value?: Array<Record<string, unknown>> };
        for (const att of attData.value || []) {
          attachments.push({
            id: String(att.id || ''),
            name: String(att.name || 'attachment'),
            content_type: String(att.contentType || 'application/octet-stream'),
            size: Number(att.size || 0),
            is_inline: Boolean(att.isInline),
          });
        }
      }
    } catch {
      // ignore attachment list failure
    }
  }

  return {
    success: true,
    email: {
      ...mapped,
      attachments,
      body: mapped.body_html || mapped.body_text || mapped.body_preview || '',
      body_type: mapped.body_html ? 'html' : 'text',
    },
  };
}

export async function fetchOutlookEmailRaw(
  account: AccountRecord,
  messageId: string
): Promise<{ success: boolean; raw_source?: string; error?: ReturnType<typeof buildErrorPayload> }> {
  const tokenResult = await refreshAccountTokenAndPersist(account, 'mail_raw');
  if (!tokenResult.success || !tokenResult.access_token) {
    return {
      success: false,
      error: buildErrorPayload('TOKEN_REFRESH_FAILED', tokenResult.error || '无法获取 access_token', 'AuthError', 401),
    };
  }

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}/$value`,
    { headers: { Authorization: `Bearer ${tokenResult.access_token}` } }
  );
  if (!res.ok) {
    return {
      success: false,
      error: buildErrorPayload('GRAPH_RAW_ERROR', `无法获取原始邮件 (HTTP ${res.status})`, 'GraphError', res.status),
    };
  }
  return { success: true, raw_source: await res.text() };
}

export async function sendOutlookGraphMail(
  account: AccountRecord,
  payload: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    body: string;
    contentType?: 'HTML' | 'Text';
  }
): Promise<{ success: boolean; message?: string; error?: ReturnType<typeof buildErrorPayload> }> {
  const tokenResult = await refreshAccountTokenAndPersist(account, 'mail_send');
  if (!tokenResult.success || !tokenResult.access_token) {
    return {
      success: false,
      error: buildErrorPayload('TOKEN_REFRESH_FAILED', tokenResult.error || '无法获取发信权限 Token', 'AuthError', 401),
    };
  }

  const toRecipients = payload.to.map((addr) => ({ emailAddress: { address: addr } }));
  const ccRecipients = (payload.cc || []).map((addr) => ({ emailAddress: { address: addr } }));
  const bccRecipients = (payload.bcc || []).map((addr) => ({ emailAddress: { address: addr } }));

  const res = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenResult.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        subject: payload.subject,
        body: {
          contentType: payload.contentType || 'HTML',
          content: payload.body,
        },
        toRecipients,
        ccRecipients,
        bccRecipients,
      },
      saveToSentItems: true,
    }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
    return {
      success: false,
      error: buildErrorPayload(
        data.error?.code || 'GRAPH_SEND_FAILED',
        data.error?.message || `发送邮件失败 (HTTP ${res.status})`,
        'GraphError',
        res.status
      ),
    };
  }

  return { success: true, message: '邮件发送成功' };
}

export async function mutateOutlookGraphMessage(
  account: AccountRecord,
  messageId: string,
  action: 'mark_read' | 'not_junk' | 'delete'
): Promise<{ success: boolean; error?: string }> {
  const tokenResult = await refreshAccountTokenAndPersist(account, 'mail_action');
  if (!tokenResult.success || !tokenResult.access_token) {
    return { success: false, error: tokenResult.error || '无法获取 access_token' };
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${tokenResult.access_token}`,
    'Content-Type': 'application/json',
  };

  let res: Response;
  if (action === 'mark_read') {
    res = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isRead: true }),
    });
  } else if (action === 'not_junk') {
    res = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}/move`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ destinationId: 'inbox' }),
    });
  } else {
    res = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers,
    });
  }

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    return { success: false, error: data.error?.message || `操作失败 (HTTP ${res.status})` };
  }
  return { success: true };
}

// ==================== Temp Email Integrations (GPTMail / DuckMail) ====================

export async function generateTempEmailFromProvider(options: {
  provider?: string;
  prefix?: string;
  domain?: string;
}): Promise<{ success: boolean; email?: string; provider?: string; error?: string }> {
  const provider = (options.provider || 'gptmail').toLowerCase();

  if (provider === 'gptmail') {
    const baseUrl = store.getSetting('gptmail_base_url', 'https://mail.chatgpt.org.uk').replace(/\/+$/, '');
    const apiKey = store.getSetting('gptmail_api_key', 'gpt-test');
    try {
      const hasCustom = Boolean(options.prefix || options.domain);
      const url = `${baseUrl}/api/generate-email`;
      const res = await fetch(url, {
        method: hasCustom ? 'POST' : 'GET',
        headers: {
          'X-API-Key': apiKey,
          'Content-Type': 'application/json',
        },
        body: hasCustom
          ? JSON.stringify({
              ...(options.prefix ? { prefix: options.prefix } : {}),
              ...(options.domain ? { domain: options.domain } : {}),
            })
          : undefined,
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { email?: string };
        email?: string;
        error?: string;
      };
      const generatedEmail = data.data?.email || data.email;
      if (res.ok && generatedEmail) {
        return { success: true, email: generatedEmail, provider: 'gptmail' };
      }
      return { success: false, error: data.error || `GPTMail 生成失败 (HTTP ${res.status})` };
    } catch (err) {
      return { success: false, error: `GPTMail 请求异常: ${err instanceof Error ? err.message : String(err)}` };
    }
  }

  // Fallback local/custom address generation for DuckMail / Cloudflare
  const randomPrefix =
    options.prefix ||
    `tmp${Math.random().toString(36).slice(2, 10)}`;
  const domains = store
    .getSetting('cloudflare_email_domains', '')
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);
  const chosenDomain = options.domain || domains[0] || (provider === 'duckmail' ? 'duckmail.sbs' : 'example.com');
  return {
    success: true,
    email: `${randomPrefix}@${chosenDomain}`,
    provider,
  };
}

export async function fetchTempEmailMessages(
  tempEmail: TempEmailRecord
): Promise<{ success: boolean; messages: EmailMessageItem[]; error?: string }> {
  const provider = (tempEmail.provider || 'gptmail').toLowerCase();
  if (provider === 'gptmail') {
    const baseUrl = store.getSetting('gptmail_base_url', 'https://mail.chatgpt.org.uk').replace(/\/+$/, '');
    const apiKey = store.getSetting('gptmail_api_key', 'gpt-test');
    try {
      const res = await fetch(
        `${baseUrl}/api/emails?email=${encodeURIComponent(tempEmail.email)}`,
        { headers: { 'X-API-Key': apiKey } }
      );
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { emails?: Array<Record<string, unknown>> };
        emails?: Array<Record<string, unknown>>;
        error?: string;
      };
      if (!res.ok) {
        return { success: false, messages: [], error: data.error || `获取临时邮件失败 (HTTP ${res.status})` };
      }
      const list = data.data?.emails || data.emails || [];
      const messages: EmailMessageItem[] = list.map((item) => ({
        id: String(item.id || ''),
        subject: String(item.subject || '(无主题)'),
        from: String(item.from_address || item.from || '未知发件人'),
        to: String(item.to_address || tempEmail.email),
        date: String(item.created_at || item.date || new Date().toISOString()),
        is_read: false,
        has_attachments: Boolean(item.has_attachments),
        body_preview: String(item.content || item.text || '').slice(0, 140),
        body_html: typeof item.html_content === 'string' ? item.html_content : undefined,
        body_text: typeof item.content === 'string' ? item.content : undefined,
      }));
      return { success: true, messages };
    } catch (err) {
      return {
        success: false,
        messages: [],
        error: `获取临时邮件异常: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  return { success: true, messages: [] };
}

export async function fetchTempEmailMessageDetail(
  tempEmail: TempEmailRecord,
  messageId: string
): Promise<{ success: boolean; message?: EmailMessageItem; error?: string }> {
  const provider = (tempEmail.provider || 'gptmail').toLowerCase();
  if (provider === 'gptmail') {
    const baseUrl = store.getSetting('gptmail_base_url', 'https://mail.chatgpt.org.uk').replace(/\/+$/, '');
    const apiKey = store.getSetting('gptmail_api_key', 'gpt-test');
    try {
      const res = await fetch(`${baseUrl}/api/email/${encodeURIComponent(messageId)}`, {
        headers: { 'X-API-Key': apiKey },
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: Record<string, unknown>;
        error?: string;
      };
      if (!res.ok || !data.data) {
        return { success: false, error: data.error || `获取邮件详情失败 (HTTP ${res.status})` };
      }
      const item = data.data;
      return {
        success: true,
        message: {
          id: String(item.id || messageId),
          subject: String(item.subject || '(无主题)'),
          from: String(item.from_address || item.from || '未知发件人'),
          to: String(item.to_address || tempEmail.email),
          date: String(item.created_at || item.date || new Date().toISOString()),
          is_read: true,
          has_attachments: Boolean(item.has_attachments),
          body_preview: String(item.content || '').slice(0, 140),
          body_html: typeof item.html_content === 'string' ? item.html_content : undefined,
          body_text: typeof item.content === 'string' ? item.content : undefined,
        },
      };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  }
  return { success: false, error: '未找到该邮件详情' };
}

export async function testForwardWebhookChannel(channelType: string, config: Record<string, string>) {
  try {
    if (channelType === 'telegram') {
      const token = config.telegram_bot_token || store.getSetting('telegram_bot_token');
      const chatId = config.telegram_chat_id || store.getSetting('telegram_chat_id');
      if (!token || !chatId) return { success: false, error: '请填写 Telegram Bot Token 和 Chat ID' };
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: '✅ Outlook 邮件管理通知通道测试成功' }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
      if (!res.ok || !data.ok) {
        return { success: false, error: data.description || `Telegram 测试失败 (HTTP ${res.status})` };
      }
      return { success: true, message: 'Telegram 测试消息发送成功' };
    }
    if (channelType === 'wecom') {
      const url = config.wecom_webhook_url || store.getSetting('wecom_webhook_url');
      if (!url) return { success: false, error: '请填写企业微信 Webhook URL' };
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msgtype: 'text', text: { content: 'Outlook 邮件管理通知通道测试成功' } }),
      });
      if (!res.ok) return { success: false, error: `企业微信测试失败 (HTTP ${res.status})` };
      return { success: true, message: '企业微信测试消息发送成功' };
    }
    if (channelType === 'feishu') {
      const url = config.feishu_webhook_url || store.getSetting('feishu_webhook_url');
      if (!url) return { success: false, error: '请填写飞书 Webhook URL' };
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msg_type: 'text', content: { text: 'Outlook 邮件管理通知通道测试成功' } }),
      });
      if (!res.ok) return { success: false, error: `飞书测试失败 (HTTP ${res.status})` };
      return { success: true, message: '飞书测试消息发送成功' };
    }
    return { success: false, error: `暂不支持测试通道类型: ${channelType}` };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
