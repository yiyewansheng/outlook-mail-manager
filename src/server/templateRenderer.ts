import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const TEMPLATES_DIR = path.join(ROOT_DIR, 'templates');
const STATIC_DIR = path.join(ROOT_DIR, 'static');

export const APP_VERSION = (() => {
  try {
    return fs.readFileSync(path.join(ROOT_DIR, 'VERSION'), 'utf-8').trim() || '3.0.37';
  } catch {
    return '3.0.37';
  }
})();

export const REPOSITORY_URL = 'https://github.com/assast/outlookEmail';
export const CHANGELOG_URL = `${REPOSITORY_URL}/blob/main/CHANGELOG.md`;

export const INDEX_CSS_FILES = [
  'css/index/01-base.css',
  'css/index/02-navbar.css',
  'css/index/03-layout.css',
  'css/index/04-account-panel.css',
  'css/index/05-email-content.css',
  'css/index/06-modals-toast.css',
  'css/index/07-meta.css',
  'css/index/08-responsive.css',
  'css/index/09-icloud.css',
  'css/index/forwarding/tokens.css',
  'css/index/forwarding/base.css',
  'css/index/10-forwarding.css',
  'css/index/16-refresh-strategy.css',
  'css/index/99-gray-borderless.css',
];

export const INDEX_JS_FILES = [
  'js/glass-icons.js',
  'js/app-sidebar.js',
  'js/index/01-core.js',
  'js/index/02-groups.js',
  'js/index/03-temp-emails.js',
  'js/index/04-accounts.js',
  'js/index/05-emails.js',
  'js/index/06-utils-oauth.js',
  'js/index/07-settings.js',
  'js/index/08-refresh.js',
  'js/index/09-tags.js',
  'js/index/10-batch-actions.js',
  'js/index/11-email-shares.js',
  'js/index/12-outlook-upload-accounts.js',
  'js/index/13-projects.js',
  'js/index/14-icloud.js',
  'js/index/15-forwarding.js',
  'js/index/16-refresh-strategy.js',
];

export function computeAssetsHash(files: string[]): string {
  const hash = crypto.createHash('sha256');
  for (const relPath of files) {
    const absPath = path.join(STATIC_DIR, relPath);
    if (fs.existsSync(absPath)) {
      hash.update(relPath);
      hash.update(fs.readFileSync(absPath));
    }
  }
  return hash.digest('hex').slice(0, 12);
}

export function getBundledIndexCss(): { css: string; hash: string } {
  const parts: string[] = [];
  for (const relPath of INDEX_CSS_FILES) {
    const absPath = path.join(STATIC_DIR, relPath);
    if (fs.existsSync(absPath)) {
      parts.push(fs.readFileSync(absPath, 'utf-8'));
    }
  }
  const css = parts.join('\n\n');
  const hash = crypto.createHash('sha256').update(css).digest('hex').slice(0, 12);
  return { css, hash };
}

export function getActiveSkinCss(activeSkinId: string): { css: string; hash: string } {
  if (activeSkinId === 'editorial') {
    const editorialPath = path.join(STATIC_DIR, 'css', 'editorial.css');
    if (fs.existsSync(editorialPath)) {
      const css = fs.readFileSync(editorialPath, 'utf-8');
      const hash = crypto.createHash('sha256').update(css).digest('hex').slice(0, 12);
      return { css, hash };
    }
  }
  return { css: '/* classic skin: base styles */\n', hash: 'classic' };
}

export function getFaviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="20" fill="#1a1a1a"/>
  <text x="50" y="55" font-size="60" text-anchor="middle" dominant-baseline="middle">📧</text>
</svg>`;
}

function resolveIncludes(content: string, depth = 0): string {
  if (depth > 8) return content;
  return content.replace(/\{%\s*include\s+["']([^"']+)["']\s*%\}/g, (_match, includePath: string) => {
    const fullPath = path.join(TEMPLATES_DIR, includePath);
    if (!fs.existsSync(fullPath)) {
      return '';
    }
    const partial = fs.readFileSync(fullPath, 'utf-8');
    return resolveIncludes(partial, depth + 1);
  });
}

function escapeHtmlAttr(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderLoginHtml(): string {
  const filePath = path.join(TEMPLATES_DIR, 'login.html');
  return fs.readFileSync(filePath, 'utf-8');
}

export function renderIndexHtml(options: {
  mailFetchTimeoutSeconds: number;
  activeSkinId: string;
}): string {
  const frontendHash = computeAssetsHash([...INDEX_CSS_FILES, ...INDEX_JS_FILES]);
  const dompurifyHash = computeAssetsHash(['vendor/dompurify/purify.min.js']);
  const skinHash = getActiveSkinCss(options.activeSkinId).hash;

  const raw = fs.readFileSync(path.join(TEMPLATES_DIR, 'index.html'), 'utf-8');
  let html = resolveIncludes(raw);

  html = html.replace(/\{\{\s*url_for\('favicon'\)\s*\}\}/g, '/favicon.ico');
  html = html.replace(
    /\{\{\s*url_for\('bundled_index_css',\s*v=frontend_asset_hash\)\s*\}\}/g,
    `/assets/index.css?v=${frontendHash}`
  );
  html = html.replace(
    /\{\{\s*url_for\('active_skin_css',\s*v=skin_asset_hash\)\s*\}\}/g,
    `/assets/active-skin.css?v=${skinHash}`
  );
  html = html.replace(
    /\{\{\s*url_for\('static',\s*filename='([^']+)',\s*v=dompurify_asset_hash\)\s*\}\}/g,
    (_m, filename: string) => `/static/${filename}?v=${dompurifyHash}`
  );
  html = html.replace(
    /\{\{\s*url_for\('static',\s*filename='([^']+)',\s*v=frontend_asset_hash\)\s*\}\}/g,
    (_m, filename: string) => `/static/${filename}?v=${frontendHash}`
  );
  html = html.replace(
    /\{\{\s*url_for\('static',\s*filename='([^']+)'\)\s*\}\}/g,
    (_m, filename: string) => `/static/${filename}`
  );
  html = html.replace(
    /\{\{\s*mail_fetch_timeout_seconds\s*\|\s*tojson\s*\}\}/g,
    JSON.stringify(options.mailFetchTimeoutSeconds)
  );
  html = html.replace(/\{\{\s*app_version\s*\}\}/g, APP_VERSION);
  html = html.replace(/\{\{\s*changelog_url\s*\}\}/g, CHANGELOG_URL);

  return html;
}

export function renderEmailShareHtml(options: {
  shareToken: string;
  shareStatus: string;
  accountEmail: string;
  csrfToken: string;
}): string {
  const dompurifyHash = computeAssetsHash(['vendor/dompurify/purify.min.js']);
  let html = fs.readFileSync(path.join(TEMPLATES_DIR, 'email_share.html'), 'utf-8');

  html = html.replace(
    /\{\{\s*csrf_token\(\)\s+if\s+csrf_token\s+is\s+defined\s+else\s+''\s*\}\}/g,
    escapeHtmlAttr(options.csrfToken)
  );
  html = html.replace(/\{\{\s*url_for\('favicon'\)\s*\}\}/g, '/favicon.ico');
  html = html.replace(
    /\{\{\s*url_for\('static',\s*filename='([^']+)',\s*v=dompurify_asset_hash\)\s*\}\}/g,
    (_m, filename: string) => `/static/${filename}?v=${dompurifyHash}`
  );
  html = html.replace(
    /\{\{\s*url_for\('static',\s*filename='([^']+)'\)\s*\}\}/g,
    (_m, filename: string) => `/static/${filename}`
  );
  html = html.replace(/\{\{\s*share_token\s*\}\}/g, escapeHtmlAttr(options.shareToken));
  html = html.replace(/\{\{\s*share_status\s*\}\}/g, escapeHtmlAttr(options.shareStatus));
  html = html.replace(
    /\{\{\s*account_email\s+or\s+'分享链接'\s*\}\}/g,
    escapeHtmlAttr(options.accountEmail || '分享链接')
  );

  html = html.replace(
    /\{%\s*if\s+share_status\s*==\s*'access_code_required'\s*%\}([\s\S]*?)\{%\s*endif\s*%\}/g,
    (_m, body: string) => (options.shareStatus === 'access_code_required' ? body : '')
  );
  html = html.replace(
    /\{%\s*if\s+share_status\s*!=\s*'access_code_required'\s*%\}([\s\S]*?)\{%\s*endif\s*%\}/g,
    (_m, body: string) => (options.shareStatus !== 'access_code_required' ? body : '')
  );

  return html;
}
