import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, Router } from 'express';
import {
  autoFillCodeInSession,
  autoFillEmailInSession,
  captureSessionFrame,
  dispatchSessionInput,
  stopBrowserSession,
} from './botsBrowserManager.ts';
import { fetchOutlookEmails } from './mailService.ts';
import { requireLogin } from './routesCore.ts';
import { store } from './store.ts';

export interface BotMessage {
  id: string;
  role: 'system' | 'user' | 'assistant';
  text: string;
  time: string;
}

export interface BotInstance {
  id: string;
  index: number;
  app: 'muse' | 'hark' | 'redroid' | 'cloak';
  name: string;
  account: string;
  targetUrl: string;
  avatar: string;
  plan: string;
  usagePercent: number;
  resetDate: string;
  quotaLabel: string;
  status: 'running' | 'idle' | 'stopped';
  // 三层架构：编排层 -> 实例层 -> 指纹层
  orchestrator: string;
  containerEngine: string;
  adbPort: number;
  cdpPort: number;
  // 网络与环境一致性 (DroidFarm / Super Farm)
  proxyType: 'SOCKS5' | 'HTTP' | 'VPN';
  proxyHost: string;
  useProxy?: boolean;
  geoCountry: string;
  geoCity: string;
  timezone: string;
  language: string;
  gpsLat: string;
  gpsLng: string;
  // OS 级设备指纹伪装 (android-container-platform / damru / CloakBrowser)
  deviceModel: string;
  osVersion: string;
  imei: string;
  androidId: string;
  serial: string;
  buildFingerprint: string;
  macAddress: string;
  spoofMethod: string;
  messages: BotMessage[];
  updatedAt: string;
}

interface BotsStoreData {
  version: number;
  instances: BotInstance[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const BOTS_STORE_PATH = path.join(DATA_DIR, 'bots-store.json');

const GEO_PRESETS: Record<
  string,
  { city: string; timezone: string; language: string; lat: string; lng: string }
> = {
  US: { city: 'Los Angeles', timezone: 'America/Los_Angeles', language: 'en-US', lat: '34.0522', lng: '-118.2437' },
  JP: { city: 'Tokyo', timezone: 'Asia/Tokyo', language: 'ja-JP', lat: '35.6762', lng: '139.6503' },
  SG: { city: 'Singapore', timezone: 'Asia/Singapore', language: 'en-SG', lat: '1.3521', lng: '103.8198' },
  DE: { city: 'Frankfurt', timezone: 'Europe/Berlin', language: 'de-DE', lat: '50.1109', lng: '8.6821' },
  GB: { city: 'London', timezone: 'Europe/London', language: 'en-GB', lat: '51.5072', lng: '-0.1276' },
};

const DEVICE_MODELS = [
  { model: 'Pixel 8 Pro', os: 'Android 14', build: 'google/husky/husky:14/AP2A.240805.005/12025142:user/release-keys' },
  { model: 'Galaxy S24 Ultra', os: 'Android 14', build: 'samsung/e3qxxx/e3q:14/UP1A.231005.007/S928BXXU2AXE4:user/release-keys' },
  { model: 'OnePlus 12', os: 'Android 14', build: 'OnePlus/CPH2581/OP5958L1:14/UKQ1.230924.001/T.18c3e9a-1:user/release-keys' },
  { model: 'Xiaomi 14', os: 'Android 14', build: 'Xiaomi/houji/houji:14/UKQ1.230804.001/V816.0.32.0.UNCCNXM:user/release-keys' },
];

function randomDigits(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) out += Math.floor(Math.random() * 10).toString();
  return out;
}

function randomHex(len: number): string {
  return crypto.randomBytes(Math.ceil(len / 2)).toString('hex').slice(0, len);
}

function randomMac(): string {
  const bytes = Array.from({ length: 6 }, (_, i) => {
    const b = Math.floor(Math.random() * 256);
    return (i === 0 ? (b & 0xfe) | 0x02 : b).toString(16).padStart(2, '0');
  });
  return bytes.join(':').toUpperCase();
}

export function generateSpoofedFingerprint(geoCountry = 'US') {
  const device = DEVICE_MODELS[Math.floor(Math.random() * DEVICE_MODELS.length)];
  const geo = GEO_PRESETS[geoCountry] || GEO_PRESETS.US;
  return {
    deviceModel: device.model,
    osVersion: device.os,
    imei: `35${randomDigits(13)}`,
    androidId: randomHex(16),
    serial: `R5CT${randomHex(7).toUpperCase()}`,
    buildFingerprint: device.build,
    macAddress: randomMac(),
    geoCountry,
    geoCity: geo.city,
    timezone: geo.timezone,
    language: geo.language,
    gpsLat: geo.lat,
    gpsLng: geo.lng,
  };
}

function createDefaultInstances(): BotInstance[] {
  const now = new Date().toISOString();
  const baseDefs: Array<{
    index: number;
    app: BotInstance['app'];
    name: string;
    account: string;
    avatar: string;
    plan: string;
    usagePercent: number;
    quotaLabel: string;
    status: BotInstance['status'];
    orchestrator: string;
    containerEngine: string;
    spoofMethod: string;
    geo: string;
    proxyHost: string;
  }> = [
    {
      index: 1,
      app: 'muse',
      name: 'Muse · Node 01',
      account: 'alex.chen91@outlook.com',
      avatar: '🐣',
      plan: '免费版',
      usagePercent: 1,
      quotaLabel: '额外 0% · 余 140 亿',
      status: 'running',
      orchestrator: 'android-container-platform',
      containerEngine: 'Redroid 14 Docker',
      spoofMethod: 'damru OS-level',
      geo: 'US',
      proxyHost: '104.28.14.91:1080',
    },
    {
      index: 2,
      app: 'muse',
      name: 'Muse · Node 02',
      account: 'luna.park84@outlook.com',
      avatar: '🧸',
      plan: '免费版',
      usagePercent: 0,
      quotaLabel: '额外 0% · 余 10 亿',
      status: 'idle',
      orchestrator: 'DroidFarm',
      containerEngine: 'Redroid 14 Docker',
      spoofMethod: 'Redroid Kernel',
      geo: 'JP',
      proxyHost: '45.76.210.33:1080',
    },
    {
      index: 3,
      app: 'muse',
      name: 'Muse · Node 03',
      account: 'milo.reed22@outlook.com',
      avatar: '🧸',
      plan: '免费版',
      usagePercent: 5,
      quotaLabel: '额外 0% · 余 10 亿',
      status: 'running',
      orchestrator: 'android-container-platform',
      containerEngine: 'Redroid 14 + CDP',
      spoofMethod: 'damru OS-level',
      geo: 'SG',
      proxyHost: '139.180.192.44:1080',
    },
    {
      index: 4,
      app: 'muse',
      name: 'Muse · Node 04',
      account: 'nora.kim07@outlook.com',
      avatar: '🧸',
      plan: '免费版',
      usagePercent: 0,
      quotaLabel: '额外 0% · 余 10 亿',
      status: 'stopped',
      orchestrator: 'Super Farm',
      containerEngine: 'Redroid 13 Docker',
      spoofMethod: 'Redroid Kernel',
      geo: 'DE',
      proxyHost: '85.214.132.17:1080',
    },
    {
      index: 5,
      app: 'muse',
      name: 'Muse · Node 05',
      account: 'kai.tanaka@outlook.com',
      avatar: '🧸',
      plan: '免费版',
      usagePercent: 0,
      quotaLabel: '额外 0% · 余 10 亿',
      status: 'running',
      orchestrator: 'CloakBrowser Manager',
      containerEngine: 'Chromium CDP',
      spoofMethod: 'CloakBrowser CDP',
      geo: 'GB',
      proxyHost: '51.89.174.12:1080',
    },
    {
      index: 1,
      app: 'hark',
      name: 'Hark · Worker 01',
      account: 'hark.ops01@outlook.com',
      avatar: '🦅',
      plan: 'Pro 节点',
      usagePercent: 18,
      quotaLabel: '并发 12/50 · 独立代理',
      status: 'running',
      orchestrator: 'android-container-platform',
      containerEngine: 'Redroid 14 Docker',
      spoofMethod: 'damru OS-level',
      geo: 'US',
      proxyHost: '172.86.112.5:1080',
    },
  ];

  return baseDefs.map((d, idx) => {
    const fp = generateSpoofedFingerprint(d.geo);
    return {
      id: `bot-${d.app}-${idx + 1}`,
      index: d.index,
      app: d.app,
      name: d.name,
      account: d.account,
      targetUrl: d.app === 'hark' ? 'https://hark.ai' : 'https://muse.ai',
      avatar: d.avatar,
      plan: d.plan,
      usagePercent: d.usagePercent,
      resetDate: idx === 3 ? '11月26日重置' : '11月27日重置',
      quotaLabel: d.quotaLabel,
      status: d.status,
      orchestrator: d.orchestrator,
      containerEngine: d.containerEngine,
      adbPort: 5555 + idx * 2,
      cdpPort: 9222 + idx,
      proxyType: 'SOCKS5',
      proxyHost: d.proxyHost,
      ...fp,
      spoofMethod: d.spoofMethod,
      messages: [
        {
          id: `msg-${idx}-1`,
          role: 'assistant',
          text: `实例 #${d.index} (${d.account}) 已就绪。\n编排层：${d.orchestrator} · 实例层：${d.containerEngine}\n网络隔离：${d.proxyHost} (${fp.geoCity}, ${fp.timezone})\n设备指纹：${fp.deviceModel} · IMEI ${fp.imei.slice(0, 6)}***`,
          time: '11:37',
        },
      ],
      updatedAt: now,
    };
  });
}

function readBotsStore(): BotsStoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BOTS_STORE_PATH)) {
      const seeded: BotsStoreData = { version: 1, instances: createDefaultInstances() };
      fs.writeFileSync(BOTS_STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
      return seeded;
    }
    const raw = fs.readFileSync(BOTS_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as BotsStoreData;
    if (Array.isArray(parsed.instances) && parsed.instances.length > 0) {
      return parsed;
    }
  } catch {
    // fallback to seed
  }
  const seeded: BotsStoreData = { version: 1, instances: createDefaultInstances() };
  try {
    fs.writeFileSync(BOTS_STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
  } catch {
    // ignore write error
  }
  return seeded;
}

function writeBotsStore(data: BotsStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(BOTS_STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function registerBotsRoutes(router: Router): void {
  router.get('/bots', requireLogin, (_req: Request, res: Response) => {
    const htmlPath = path.join(process.cwd(), 'templates', 'bots.html');
    res.sendFile(htmlPath);
  });

  router.get('/api/bots/instances', requireLogin, (_req: Request, res: Response) => {
    const data = readBotsStore();
    const realAccounts = store.state.accounts || [];
    if (realAccounts.length > 0) {
      const byEmail = new Map(data.instances.map((item) => [item.account.toLowerCase(), item]));
      let changed = false;
      const synced: BotInstance[] = [];

      realAccounts.forEach((acc, i) => {
        const key = acc.email.toLowerCase();
        const existing = byEmail.get(key);
        if (existing) {
          if (existing.index !== i + 1) {
            existing.index = i + 1;
            changed = true;
          }
          synced.push(existing);
        } else {
          const fp = generateSpoofedFingerprint('US');
          const created: BotInstance = {
            id: `bot-acc-${acc.id}`,
            index: i + 1,
            app: 'muse',
            name: `Muse · ${acc.email.split('@')[0]}`,
            account: acc.email,
            targetUrl: 'https://muse.ai',
            avatar: '🤖',
            plan: acc.account_type === 'imap' ? 'IMAP' : 'Outlook',
            usagePercent: 0,
            resetDate: '独立沙盒',
            quotaLabel: '已绑定邮箱收件',
            status: 'running',
            orchestrator: 'android-container-platform',
            containerEngine: 'Chrome Headless CDP',
            adbPort: 5555 + i * 2,
            cdpPort: 9222 + i,
            proxyType: 'SOCKS5',
            proxyHost: `104.28.14.${10 + i}:1080`,
            ...fp,
            spoofMethod: 'CloakBrowser CDP',
            messages: [],
            updatedAt: new Date().toISOString(),
          };
          synced.push(created);
          changed = true;
        }
      });

      if (changed) {
        data.instances = synced;
        writeBotsStore(data);
      } else {
        data.instances = synced;
      }
    }
    res.json({
      success: true,
      instances: data.instances,
      geoPresets: GEO_PRESETS,
    });
  });

  router.post('/api/bots/instances', requireLogin, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const data = readBotsStore();
    const app = (['muse', 'hark', 'redroid', 'cloak'].includes(String(body.app))
      ? String(body.app)
      : 'muse') as BotInstance['app'];
    const sameAppCount = data.instances.filter((item) => item.app === app).length;
    const geoCountry = String(body.geoCountry || 'US').toUpperCase();
    const fp = generateSpoofedFingerprint(geoCountry);

    const nextIdx = sameAppCount + 1;
    const now = new Date().toISOString();
    const instance: BotInstance = {
      id: `bot-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      index: nextIdx,
      app,
      name: String(body.name || `${app.toUpperCase()} · Node ${String(nextIdx).padStart(2, '0')}`).trim(),
      account: String(body.account || `node${nextIdx}@outlook.com`).trim(),
      targetUrl: String(body.targetUrl || (app === 'hark' ? 'https://hark.ai' : 'https://muse.ai')).trim(),
      avatar: String(body.avatar || '🤖').trim(),
      plan: String(body.plan || '免费版').trim(),
      usagePercent: Number(body.usagePercent) || 0,
      resetDate: String(body.resetDate || '11月27日重置').trim(),
      quotaLabel: String(body.quotaLabel || '额外 0% · 余 10 亿').trim(),
      status: 'running',
      orchestrator: String(body.orchestrator || 'android-container-platform'),
      containerEngine: String(body.containerEngine || 'Redroid 14 Docker'),
      adbPort: 5555 + data.instances.length * 2,
      cdpPort: 9222 + data.instances.length,
      proxyType: (['SOCKS5', 'HTTP', 'VPN'].includes(String(body.proxyType))
        ? String(body.proxyType)
        : 'SOCKS5') as BotInstance['proxyType'],
      proxyHost: String(body.proxyHost || `104.28.${Math.floor(Math.random() * 200)}.${10 + nextIdx}:1080`).trim(),
      ...fp,
      spoofMethod: String(body.spoofMethod || 'damru OS-level'),
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          text: `新实例 #${nextIdx} 已创建并完成环境隔离初始化（${fp.geoCity} · ${fp.deviceModel}）。`,
          time: new Date().toTimeString().slice(0, 5),
        },
      ],
      updatedAt: now,
    };

    data.instances.push(instance);
    writeBotsStore(data);
    res.json({ success: true, instance });
  });

  router.put('/api/bots/instances/:id', requireLogin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const data = readBotsStore();
    const idx = data.instances.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }

    const current = data.instances[idx];
    const updated: BotInstance = {
      ...current,
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      account: body.account !== undefined ? String(body.account).trim() : current.account,
      targetUrl: body.targetUrl !== undefined ? String(body.targetUrl).trim() : current.targetUrl,
      plan: body.plan !== undefined ? String(body.plan).trim() : current.plan,
      orchestrator: body.orchestrator !== undefined ? String(body.orchestrator) : current.orchestrator,
      containerEngine: body.containerEngine !== undefined ? String(body.containerEngine) : current.containerEngine,
      proxyType: body.proxyType !== undefined ? (String(body.proxyType) as BotInstance['proxyType']) : current.proxyType,
      proxyHost: body.proxyHost !== undefined ? String(body.proxyHost).trim() : current.proxyHost,
      useProxy: body.useProxy !== undefined ? Boolean(body.useProxy) : current.useProxy,
      geoCountry: body.geoCountry !== undefined ? String(body.geoCountry).toUpperCase() : current.geoCountry,
      timezone: body.timezone !== undefined ? String(body.timezone).trim() : current.timezone,
      language: body.language !== undefined ? String(body.language).trim() : current.language,
      gpsLat: body.gpsLat !== undefined ? String(body.gpsLat).trim() : current.gpsLat,
      gpsLng: body.gpsLng !== undefined ? String(body.gpsLng).trim() : current.gpsLng,
      spoofMethod: body.spoofMethod !== undefined ? String(body.spoofMethod) : current.spoofMethod,
      updatedAt: new Date().toISOString(),
    };

    data.instances[idx] = updated;
    if (body.proxyHost !== undefined || body.proxyType !== undefined || body.useProxy !== undefined) {
      stopBrowserSession(id);
    }
    writeBotsStore(data);
    res.json({ success: true, instance: updated });
  });

  router.post('/api/bots/instances/:id/action', requireLogin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const action = String(body.action || '');
    const data = readBotsStore();
    const idx = data.instances.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }

    const item = data.instances[idx];
    const nowTime = new Date().toTimeString().slice(0, 5);

    if (action === 'start') {
      item.status = 'running';
      item.messages.push({
        id: `msg-${Date.now()}`,
        role: 'system',
        text: `容器实例已启动 (${item.containerEngine} · ADB:${item.adbPort} / CDP:${item.cdpPort})`,
        time: nowTime,
      });
    } else if (action === 'stop') {
      item.status = 'stopped';
      item.messages.push({
        id: `msg-${Date.now()}`,
        role: 'system',
        text: '容器实例已停止，指纹与代理状态已保留。',
        time: nowTime,
      });
    } else if (action === 'randomize-fingerprint') {
      const fp = generateSpoofedFingerprint(item.geoCountry);
      Object.assign(item, fp);
      item.messages.push({
        id: `msg-${Date.now()}`,
        role: 'system',
        text: `已重新生成 OS 级设备指纹：${fp.deviceModel} · IMEI ${fp.imei} · Android ID ${fp.androidId}`,
        time: nowTime,
      });
    } else if (action === 'sync-geoip') {
      const geo = GEO_PRESETS[item.geoCountry] || GEO_PRESETS.US;
      item.geoCity = geo.city;
      item.timezone = geo.timezone;
      item.language = geo.language;
      item.gpsLat = geo.lat;
      item.gpsLng = geo.lng;
      item.messages.push({
        id: `msg-${Date.now()}`,
        role: 'system',
        text: `已按代理 GeoIP (${item.geoCountry}) 自动匹配：时区 ${geo.timezone} · 语言 ${geo.language} · GPS (${geo.lat}, ${geo.lng})`,
        time: nowTime,
      });
    } else if (action === 'send-message') {
      const text = String(body.text || '').trim();
      if (text) {
        item.messages.push({
          id: `msg-${Date.now()}-u`,
          role: 'user',
          text,
          time: nowTime,
        });
        item.messages.push({
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          text: `[${item.orchestrator}] 已在隔离环境 #${item.index} (${item.proxyHost} / ${item.deviceModel}) 中接收指令：「${text}」，正在通过 ${item.spoofMethod} 执行。`,
          time: nowTime,
        });
      }
    }

    item.updatedAt = new Date().toISOString();
    writeBotsStore(data);
    res.json({ success: true, instance: item });
  });

  router.delete('/api/bots/instances/:id', requireLogin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = readBotsStore();
    const before = data.instances.length;
    data.instances = data.instances.filter((item) => item.id !== id);
    if (data.instances.length === before) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }
    stopBrowserSession(id);
    writeBotsStore(data);
    res.json({ success: true });
  });

  // Headless isolated browser CDP live frame stream
  router.get('/api/bots/instances/:id/cdp/frame', requireLogin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = readBotsStore();
    const inst = data.instances.find((item) => item.id === id);
    if (!inst) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }
    try {
      const vw = Number(req.query.vw) || 1280;
      const vh = Number(req.query.vh) || 820;
      const mobile = req.query.mobile === '1';
      const frame = await captureSessionFrame(inst, { width: vw, height: vh, mobile });
      res.json({ success: true, image: frame.imageBase64, url: frame.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({ success: false, error: message });
    }
  });

  // Headless isolated browser CDP input dispatch (click / wheel / text / key / navigate / reload)
  router.post('/api/bots/instances/:id/cdp/input', requireLogin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = readBotsStore();
    const inst = data.instances.find((item) => item.id === id);
    if (!inst) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }
    try {
      const body = (req.body || {}) as {
        type: 'click' | 'wheel' | 'text' | 'key' | 'navigate' | 'reload';
        x?: number;
        y?: number;
        deltaY?: number;
        text?: string;
        key?: string;
        url?: string;
        viewport?: { width: number; height: number; mobile: boolean };
      };
      await dispatchSessionInput(inst, body);
      if (body.type === 'navigate' && body.url) {
        inst.targetUrl = body.url;
        inst.updatedAt = new Date().toISOString();
        writeBotsStore(data);
      }
      const frame = await captureSessionFrame(inst, body.viewport);
      res.json({ success: true, image: frame.imageBase64, url: frame.url });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({ success: false, error: message });
    }
  });

  router.post('/api/bots/instances/:id/cdp/stop', requireLogin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    stopBrowserSession(id);
    res.json({ success: true });
  });

  router.post('/api/bots/instances/:id/cdp/fill-email', requireLogin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = readBotsStore();
    const inst = data.instances.find((item) => item.id === id);
    if (!inst) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }
    try {
      const filled = await autoFillEmailInSession(inst);
      const frame = await captureSessionFrame(inst);
      res.json({ success: true, filled, image: frame.imageBase64, url: frame.url });
    } catch (err) {
      res.status(502).json({ success: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/api/bots/instances/:id/cdp/auto-code', requireLogin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const data = readBotsStore();
    const inst = data.instances.find((item) => item.id === id);
    if (!inst) {
      res.status(404).json({ success: false, error: '实例不存在' });
      return;
    }

    const account = store.state.accounts.find((a) => a.email.toLowerCase() === inst.account.toLowerCase());
    if (!account) {
      res.status(404).json({ success: false, error: `未在项目中找到邮箱 ${inst.account}，请先在邮箱管理中导入` });
      return;
    }

    try {
      const mailRes = await fetchOutlookEmails(account, 'all', 0, 8);
      const emails = Array.isArray(mailRes.emails) ? (mailRes.emails as Array<Record<string, unknown>>) : [];
      let extractedCode = '';
      let matchedSubject = '';

      for (const mail of emails) {
        const subject = String(mail.subject || '');
        const preview = String(mail.body_preview || '');
        const text = `${subject}\n${preview}`;
        const keywordMatch = text.match(/(?:code|verification|otp|pin|验证码)[^0-9]{0,24}(\d{4,8})/i);
        const standaloneMatch = text.match(/\b(\d{6})\b/);
        const code = keywordMatch?.[1] || standaloneMatch?.[1] || '';
        if (code) {
          extractedCode = code;
          matchedSubject = subject;
          break;
        }
      }

      if (!extractedCode) {
        res.json({ success: false, error: '最新邮件中未检测到 4~8 位验证码，请稍后重试' });
        return;
      }

      const filled = await autoFillCodeInSession(inst, extractedCode);
      const frame = await captureSessionFrame(inst);
      res.json({
        success: true,
        code: extractedCode,
        subject: matchedSubject,
        filled,
        image: frame.imageBase64,
        url: frame.url,
      });
    } catch (err) {
      res.status(502).json({ success: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Reverse proxy for live browser viewport (strips X-Frame-Options / CSP frame-ancestors)
  router.all('/api/bots/proxy', requireLogin, async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      res.status(400).send('Missing url parameter');
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        res.status(400).send('Unsupported protocol');
        return;
      }
    } catch {
      res.status(400).send('Invalid URL');
      return;
    }

    try {
      const forwardHeaders: Record<string, string> = {
        'user-agent':
          String(req.headers['user-agent'] || '') ||
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        accept: String(req.headers.accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'),
        'accept-language': String(req.headers['accept-language'] || 'zh-CN,zh;q=0.9,en;q=0.8'),
      };

      const fetchInit: RequestInit = {
        method: req.method,
        headers: forwardHeaders,
        redirect: 'follow',
      };

      if (req.method !== 'GET' && req.method !== 'HEAD' && req.body !== undefined) {
        if (typeof req.body === 'string') {
          fetchInit.body = req.body;
        } else if (Buffer.isBuffer(req.body)) {
          fetchInit.body = new Uint8Array(req.body);
        } else {
          fetchInit.body = JSON.stringify(req.body);
          forwardHeaders['content-type'] = 'application/json';
        }
      }

      const upstream = await fetch(parsed.toString(), fetchInit);
      const finalUrl = new URL(upstream.url || parsed.toString());
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-store');

      if (contentType.includes('text/html')) {
        let html = await upstream.text();
        const origin = finalUrl.origin;
        const baseHref = finalUrl.href;
        const shim = `<base href="${baseHref.replace(/"/g, '&quot;')}">
<script>
(function(){
  var ORIGIN = ${JSON.stringify(origin)};
  function toProxy(u) {
    if (!u || typeof u !== 'string') return u;
    if (u.startsWith('/api/bots/proxy')) return u;
    try {
      var abs = new URL(u, ORIGIN);
      if (abs.origin === ORIGIN && (abs.pathname.startsWith('/api') || abs.pathname.startsWith('/graphql'))) {
        return '/api/bots/proxy?url=' + encodeURIComponent(abs.href);
      }
    } catch(e) {}
    return u;
  }
  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function(input, init) {
      if (typeof input === 'string') input = toProxy(input);
      return origFetch.call(this, input, init);
    };
  }
  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(m, u) {
    arguments[1] = toProxy(u);
    return origOpen.apply(this, arguments);
  };
})();
</script>`;
        if (/<head[^>]*>/i.test(html)) {
          html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${shim}`);
        } else {
          html = `${shim}\n${html}`;
        }
        res.send(html);
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res
        .status(502)
        .type('html')
        .send(
          `<div style="font-family:sans-serif;padding:32px;color:#334155;"><h3>无法加载目标页面</h3><p>${parsed.href}</p><pre style="color:#ef4444;">${message}</pre></div>`
        );
    }
  });
}
