import { spawn, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { BotInstance } from './routesBots.ts';

interface CdpPending {
  resolve: (val: unknown) => void;
  reject: (err: Error) => void;
}

interface ManagedBrowserSession {
  instanceId: string;
  cdpPort: number;
  proc: ChildProcess | null;
  ws: WebSocket | null;
  msgId: number;
  pending: Map<number, CdpPending>;
  currentUrl: string;
  lastError: string;
  ready: boolean;
  viewportW: number;
  viewportH: number;
  isMobile: boolean;
}

const PROFILES_DIR = path.join(process.cwd(), 'data', 'bots-profiles');
const sessions = new Map<string, ManagedBrowserSession>();
const startingPromises = new Map<string, Promise<ManagedBrowserSession>>();

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function findBrowserExecutable(): string | null {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function buildAntiDetectScript(inst: BotInstance): string {
  const seedHex = crypto.createHash('sha256').update(inst.id + ':' + inst.androidId).digest('hex');
  const noise = (parseInt(seedHex.slice(0, 4), 16) % 7) - 3; // deterministic -3..+3
  const lang = inst.language || 'en-US';
  const shortLang = lang.split('-')[0] || 'en';

  return `
(() => {
  try {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    Object.defineProperty(navigator, 'languages', { get: () => [${JSON.stringify(lang)}, ${JSON.stringify(shortLang)}] });
    Object.defineProperty(navigator, 'language', { get: () => ${JSON.stringify(lang)} });
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => ${4 + (parseInt(seedHex.slice(4, 6), 16) % 5) * 2} });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });

    // Deterministic per-instance Canvas noise
    const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function(...args) {
      const img = origGetImageData.apply(this, args);
      if (img && img.data && img.data.length > 4) {
        img.data[0] = (img.data[0] + ${noise} + 256) % 256;
      }
      return img;
    };

    // WebGL vendor/renderer spoofing
    const origGetParam = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function(param) {
      if (param === 37445) return 'Google Inc. (NVIDIA)';
      if (param === 37446) return 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)';
      return origGetParam.apply(this, arguments);
    };
  } catch (e) {}
})();
`;
}

async function waitForCdpTarget(cdpPort: number, timeoutMs = 12000): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      if (res.ok) {
        const list = (await res.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`CDP 端口 ${cdpPort} 启动超时`);
}

function sendCdp(session: ManagedBrowserSession, method: string, params: Record<string, unknown> = {}): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!session.ws || session.ws.readyState !== WebSocket.OPEN) {
      reject(new Error('CDP WebSocket 未连接'));
      return;
    }
    const id = ++session.msgId;
    session.pending.set(id, { resolve, reject });
    session.ws.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (session.pending.has(id)) {
        session.pending.delete(id);
        reject(new Error(`CDP 调用超时: ${method}`));
      }
    }, 10000);
  });
}

export async function ensureBrowserSession(inst: BotInstance): Promise<ManagedBrowserSession> {
  const existing = sessions.get(inst.id);
  if (existing && existing.ready && existing.ws?.readyState === WebSocket.OPEN) {
    return existing;
  }

  const inflight = startingPromises.get(inst.id);
  if (inflight) {
    return inflight;
  }

  const startPromise = startBrowserSessionInternal(inst).finally(() => {
    startingPromises.delete(inst.id);
  });
  startingPromises.set(inst.id, startPromise);
  return startPromise;
}

async function startBrowserSessionInternal(inst: BotInstance): Promise<ManagedBrowserSession> {
  const exe = findBrowserExecutable();
  if (!exe) {
    throw new Error('未检测到 Chrome 或 Edge 浏览器可执行文件');
  }

  if (!fs.existsSync(PROFILES_DIR)) {
    fs.mkdirSync(PROFILES_DIR, { recursive: true });
  }
  const userDataDir = path.join(PROFILES_DIR, inst.id);
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  const cdpPort = await getFreePort();
  const targetUrl = inst.targetUrl || (inst.app === 'hark' ? 'https://hark.ai' : 'https://muse.ai');

  const args = [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-blink-features=AutomationControlled',
    '--disable-dev-shm-usage',
    '--window-size=1280,820',
    `--lang=${inst.language || 'en-US'}`,
  ];

  // Only pass proxy-server when instance explicitly enables it
  if (inst.useProxy && inst.proxyHost) {
    const scheme = inst.proxyType === 'HTTP' ? 'http' : 'socks5';
    args.push(`--proxy-server=${scheme}://${inst.proxyHost}`);
  }

  args.push('about:blank');

  const proc = spawn(exe, args, { stdio: 'ignore', detached: false });
  const session: ManagedBrowserSession = {
    instanceId: inst.id,
    cdpPort,
    proc,
    ws: null,
    msgId: 0,
    pending: new Map(),
    currentUrl: targetUrl,
    lastError: '',
    ready: false,
    viewportW: 1280,
    viewportH: 820,
    isMobile: false,
  };
  sessions.set(inst.id, session);

  proc.on('exit', () => {
    session.ready = false;
    session.ws = null;
    sessions.delete(inst.id);
  });

  const wsUrl = await waitForCdpTarget(cdpPort);
  const ws = new WebSocket(wsUrl);
  session.ws = ws;

  await new Promise<void>((resolve, reject) => {
    ws.addEventListener('open', () => resolve());
    ws.addEventListener('error', () => reject(new Error('CDP WebSocket 连接失败')));
  });

  ws.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse(String(event.data)) as { id?: number; result?: unknown; error?: { message?: string } };
      if (msg.id && session.pending.has(msg.id)) {
        const handler = session.pending.get(msg.id)!;
        session.pending.delete(msg.id);
        if (msg.error) {
          handler.reject(new Error(msg.error.message || 'CDP error'));
        } else {
          handler.resolve(msg.result);
        }
      }
    } catch {
      // ignore malformed messages
    }
  });

  // Apply OS-level anti-detection & GeoIP consistency overrides
  await sendCdp(session, 'Page.enable');
  await sendCdp(session, 'Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 820,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sendCdp(session, 'Page.addScriptToEvaluateOnNewDocument', {
    source: buildAntiDetectScript(inst),
  });
  if (inst.timezone) {
    await sendCdp(session, 'Emulation.setTimezoneOverride', { timezoneId: inst.timezone }).catch(() => {});
  }
  if (inst.gpsLat && inst.gpsLng) {
    await sendCdp(session, 'Emulation.setGeolocationOverride', {
      latitude: Number(inst.gpsLat) || 34.0522,
      longitude: Number(inst.gpsLng) || -118.2437,
      accuracy: 50,
    }).catch(() => {});
  }
  // Fire navigation without blocking initial frame return
  void sendCdp(session, 'Page.navigate', { url: targetUrl })
    .then(() => {
      setTimeout(() => {
        void autoFillEmailInSession(inst).catch(() => {});
      }, 2200);
    })
    .catch(() => {});
  session.ready = true;
  return session;
}

function buildFillInputScript(value: string, mode: 'email' | 'code'): string {
  return `
(() => {
  const val = ${JSON.stringify(value)};
  const mode = ${JSON.stringify(mode)};
  const setNativeValue = (el, v) => {
    const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    if (proto && proto.set) {
      proto.set.call(el, v);
    } else {
      el.value = v;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const inputs = Array.from(document.querySelectorAll('input')).filter(isVisible);
  if (mode === 'code') {
    const otpBoxes = inputs.filter(el => el.maxLength === 1 || el.getAttribute('inputmode') === 'numeric');
    if (otpBoxes.length >= 4 && otpBoxes.length <= 8 && val.length >= otpBoxes.length) {
      otpBoxes.forEach((box, idx) => {
        box.focus();
        setNativeValue(box, val[idx] || '');
      });
      return { filled: true, count: otpBoxes.length };
    }
    const target =
      inputs.find(el => /one-time-code/i.test(el.autocomplete || '')) ||
      inputs.find(el => /code|otp|pin|verif|校验|验证/i.test((el.name || '') + ' ' + (el.placeholder || '') + ' ' + (el.ariaLabel || ''))) ||
      inputs.find(el => !el.disabled && !el.readOnly && (el.type === 'text' || el.type === 'tel' || el.type === 'number'));
    if (target) {
      target.focus();
      setNativeValue(target, val);
      return { filled: true, count: 1 };
    }
    return { filled: false };
  }
  const emailInput =
    inputs.find(el => el.type === 'email') ||
    inputs.find(el => /email|mail|user|account|phone|number/i.test((el.name || '') + ' ' + (el.placeholder || '') + ' ' + (el.ariaLabel || ''))) ||
    inputs.find(el => !el.disabled && !el.readOnly && el.type === 'text');
  if (emailInput) {
    emailInput.focus();
    setNativeValue(emailInput, val);
    return { filled: true };
  }
  return { filled: false };
})();
`;
}

export async function autoFillEmailInSession(inst: BotInstance): Promise<boolean> {
  if (!inst.account) return false;
  const session = await ensureBrowserSession(inst);
  const res = (await sendCdp(session, 'Runtime.evaluate', {
    expression: buildFillInputScript(inst.account, 'email'),
    returnByValue: true,
  })) as { result?: { value?: { filled?: boolean } } };
  return Boolean(res?.result?.value?.filled);
}

export async function autoFillCodeInSession(inst: BotInstance, code: string): Promise<boolean> {
  if (!code) return false;
  const session = await ensureBrowserSession(inst);
  const res = (await sendCdp(session, 'Runtime.evaluate', {
    expression: buildFillInputScript(code, 'code'),
    returnByValue: true,
  })) as { result?: { value?: { filled?: boolean } } };
  return Boolean(res?.result?.value?.filled);
}

async function syncViewport(
  session: ManagedBrowserSession,
  viewport?: { width: number; height: number; mobile: boolean }
): Promise<void> {
  if (!viewport) return;
  const w = Math.max(320, Math.min(1920, Math.round(viewport.width || 1280)));
  const h = Math.max(320, Math.min(1440, Math.round(viewport.height || 820)));
  const m = Boolean(viewport.mobile);
  if (session.viewportW === w && session.viewportH === h && session.isMobile === m) return;

  session.viewportW = w;
  session.viewportH = h;
  session.isMobile = m;

  await sendCdp(session, 'Emulation.setDeviceMetricsOverride', {
    width: w,
    height: h,
    deviceScaleFactor: m ? 2 : 1,
    mobile: m,
  }).catch(() => {});

  await sendCdp(session, 'Emulation.setTouchEmulationEnabled', {
    enabled: m,
  }).catch(() => {});

  await sendCdp(session, 'Emulation.setUserAgentOverride', m
    ? {
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
        platform: 'Linux armv81',
        userAgentMetadata: {
          brands: [
            { brand: 'Google Chrome', version: '131' },
            { brand: 'Chromium', version: '131' },
            { brand: 'Not_A Brand', version: '24' },
          ],
          fullVersionList: [
            { brand: 'Google Chrome', version: '131.0.6778.139' },
            { brand: 'Chromium', version: '131.0.6778.139' },
            { brand: 'Not_A Brand', version: '24.0.0.0' },
          ],
          platform: 'Android',
          platformVersion: '14.0.0',
          architecture: '',
          model: 'Pixel 8 Pro',
          mobile: true,
        },
      }
    : {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        platform: 'Win32',
        userAgentMetadata: {
          brands: [
            { brand: 'Google Chrome', version: '131' },
            { brand: 'Chromium', version: '131' },
            { brand: 'Not_A Brand', version: '24' },
          ],
          fullVersionList: [
            { brand: 'Google Chrome', version: '131.0.6778.139' },
            { brand: 'Chromium', version: '131.0.6778.139' },
            { brand: 'Not_A Brand', version: '24.0.0.0' },
          ],
          platform: 'Windows',
          platformVersion: '15.0.0',
          architecture: 'x86',
          model: '',
          mobile: false,
        },
      }
  ).catch(() => {});
}

export async function captureSessionFrame(
  inst: BotInstance,
  viewport?: { width: number; height: number; mobile: boolean }
): Promise<{ imageBase64: string; url: string }> {
  const session = await ensureBrowserSession(inst);
  await syncViewport(session, viewport);
  const res = (await sendCdp(session, 'Page.captureScreenshot', {
    format: 'jpeg',
    quality: 82,
  })) as { data?: string };
  return {
    imageBase64: res?.data || '',
    url: session.currentUrl,
  };
}

export async function dispatchSessionInput(
  inst: BotInstance,
  payload: {
    type: 'click' | 'wheel' | 'text' | 'key' | 'navigate' | 'reload';
    x?: number;
    y?: number;
    deltaY?: number;
    text?: string;
    key?: string;
    url?: string;
    viewport?: { width: number; height: number; mobile: boolean };
  }
): Promise<void> {
  const session = await ensureBrowserSession(inst);
  await syncViewport(session, payload.viewport);
  if (payload.type === 'click' && typeof payload.x === 'number' && typeof payload.y === 'number') {
    await sendCdp(session, 'Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: payload.x,
      y: payload.y,
    });
    await sendCdp(session, 'Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: payload.x,
      y: payload.y,
      button: 'left',
      clickCount: 1,
    });
    await sendCdp(session, 'Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: payload.x,
      y: payload.y,
      button: 'left',
      clickCount: 1,
    });
  } else if (payload.type === 'wheel' && typeof payload.deltaY === 'number') {
    await sendCdp(session, 'Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      x: payload.x ?? 640,
      y: payload.y ?? 400,
      deltaX: 0,
      deltaY: payload.deltaY,
    });
  } else if (payload.type === 'text' && payload.text) {
    await sendCdp(session, 'Input.insertText', { text: payload.text });
  } else if (payload.type === 'key' && payload.key) {
    const keyMap: Record<string, { code: string; keyCode: number }> = {
      Enter: { code: 'Enter', keyCode: 13 },
      Backspace: { code: 'Backspace', keyCode: 8 },
      Tab: { code: 'Tab', keyCode: 9 },
      Escape: { code: 'Escape', keyCode: 27 },
    };
    const info = keyMap[payload.key] || { code: payload.key, keyCode: 0 };
    await sendCdp(session, 'Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: payload.key,
      code: info.code,
      windowsVirtualKeyCode: info.keyCode,
    });
    await sendCdp(session, 'Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: payload.key,
      code: info.code,
      windowsVirtualKeyCode: info.keyCode,
    });
  } else if (payload.type === 'navigate' && payload.url) {
    session.currentUrl = payload.url;
    await sendCdp(session, 'Page.navigate', { url: payload.url });
  } else if (payload.type === 'reload') {
    await sendCdp(session, 'Page.reload', { ignoreCache: false });
  }
}

export function stopBrowserSession(instanceId: string): void {
  const session = sessions.get(instanceId);
  if (!session) return;
  try {
    session.ws?.close();
  } catch {
    // ignore
  }
  try {
    session.proc?.kill();
  } catch {
    // ignore
  }
  sessions.delete(instanceId);
}

export function getSessionStatus(instanceId: string): { active: boolean; cdpPort?: number } {
  const s = sessions.get(instanceId);
  return { active: Boolean(s?.ready), cdpPort: s?.cdpPort };
}
