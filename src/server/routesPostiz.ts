import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, Router } from 'express';
import { requireLogin } from './routesCore.ts';

export interface PostizChannel {
  id: string;
  identifier: string;
  name: string;
  handle: string;
  group: string;
  color: string;
  disabled: boolean;
  followers: number;
  createdAt: string;
}

export interface PostizPost {
  id: string;
  channelId: string;
  content: string;
  publishDate: string; // ISO string
  state: 'QUEUE' | 'PUBLISHED' | 'DRAFT' | 'ERROR';
  tags: string[];
  mediaIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PostizMediaItem {
  id: string;
  name: string;
  type: 'image' | 'video';
  url: string;
  size: string;
  createdAt: string;
}

export interface PostizAutomation {
  id: string;
  name: string;
  description: string;
  trigger: string;
  action: string;
  platform: string;
  enabled: boolean;
  runs: number;
}

export interface PostizAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedPost?: string;
  createdAt: string;
}

export interface PostizSettings {
  organizationName: string;
  timezone: string;
  theme: 'dark' | 'light';
  language: string;
  publicApiKey: string;
  webhookUrl: string;
  streakDays: number;
}

interface PostizStoreData {
  channels: PostizChannel[];
  posts: PostizPost[];
  media: PostizMediaItem[];
  automations: PostizAutomation[];
  agentMessages: PostizAgentMessage[];
  settings: PostizSettings;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'postiz-store.json');

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isoOffsetDays(daysOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`;
}

function createInitialStore(): PostizStoreData {
  const now = new Date().toISOString();
  return {
    channels: [
      {
        id: 'ch_x_1',
        identifier: 'x',
        name: 'Postiz 官方账号',
        handle: '@postiz_app',
        group: '主品牌',
        color: '#111111',
        disabled: false,
        followers: 18420,
        createdAt: now,
      },
      {
        id: 'ch_li_1',
        identifier: 'linkedin',
        name: 'Postiz 工作区',
        handle: 'company/postiz',
        group: '主品牌',
        color: '#0A66C2',
        disabled: false,
        followers: 9650,
        createdAt: now,
      },
      {
        id: 'ch_ig_1',
        identifier: 'instagram',
        name: 'postiz.social',
        handle: '@postiz.social',
        group: '视觉渠道',
        color: '#E1306C',
        disabled: false,
        followers: 14210,
        createdAt: now,
      },
      {
        id: 'ch_yt_1',
        identifier: 'youtube',
        name: 'Postiz 视频频道',
        handle: '@postiztv',
        group: '视觉渠道',
        color: '#FF0000',
        disabled: false,
        followers: 6380,
        createdAt: now,
      },
    ],
    posts: [
      {
        id: 'post_1',
        channelId: 'ch_x_1',
        content: 'Postiz v2 正式发布：支持多平台定时排期、AI 智能助手工作流与统一数据分析，坚持开源。🚀',
        publishDate: isoOffsetDays(0, 10, 0),
        state: 'QUEUE',
        tags: ['发布', '产品'],
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'post_2',
        channelId: 'ch_li_1',
        content: '我们的研发团队如何每周在不切换标签页的情况下排期发布 40+ 条跨平台动态：Postiz 日历工作流全拆解。',
        publishDate: isoOffsetDays(0, 14, 30),
        state: 'PUBLISHED',
        tags: ['增长'],
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'post_3',
        channelId: 'ch_ig_1',
        content: '每周内容排期日历幕后一览，清爽无干扰的多渠道协同工作区。#开源构建 #postiz',
        publishDate: isoOffsetDays(1, 11, 0),
        state: 'QUEUE',
        tags: ['视觉'],
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'post_4',
        channelId: 'ch_x_1',
        content: '实用技巧：开启自动转发插件，在 12 小时后自动再次推送表现优异的帖子，覆盖不同时区的受众。',
        publishDate: isoOffsetDays(2, 16, 0),
        state: 'DRAFT',
        tags: ['技巧'],
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'post_5',
        channelId: 'ch_yt_1',
        content: '完整教程：自托管部署 Postiz 并实现 20+ 社交平台自动化定时发布。',
        publishDate: isoOffsetDays(-1, 15, 0),
        state: 'PUBLISHED',
        tags: ['视频'],
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    media: [
      {
        id: 'media_1',
        name: 'postiz-release-banner.svg',
        type: 'image',
        url: 'data:image/svg+xml;utf8,' + encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#612BD3"/><stop offset="100%" stop-color="#D82D7E"/></linearGradient></defs><rect width="800" height="450" fill="#131019"/><rect x="40" y="40" width="720" height="370" rx="24" fill="url(#g)" opacity="0.22"/><text x="400" y="210" fill="#FFFFFF" font-family="sans-serif" font-size="44" font-weight="700" text-anchor="middle">Postiz 发布素材包</text><text x="400" y="260" fill="#C4B5FD" font-family="sans-serif" font-size="20" text-anchor="middle">覆盖 25+ 社交渠道的一站式排期</text></svg>'
        ),
        size: '42 KB',
        createdAt: now,
      },
      {
        id: 'media_2',
        name: 'analytics-card-preview.svg',
        type: 'image',
        url: 'data:image/svg+xml;utf8,' + encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="#1A1919"/><path d="M80 350 L210 280 L340 310 L480 180 L610 210 L720 110" fill="none" stroke="#612BD3" stroke-width="8" stroke-linecap="round"/><circle cx="720" cy="110" r="12" fill="#FC69FF"/><text x="80" y="90" fill="#FFFFFF" font-family="sans-serif" font-size="28" font-weight="600">互动增长 +142%</text></svg>'
        ),
        size: '38 KB',
        createdAt: now,
      },
    ],
    automations: [
      {
        id: 'auto_1',
        name: '热门帖子自动转发',
        description: '当 X 平台帖子点赞数超过 25 时，12 小时后自动再次转发以扩大触达。',
        trigger: '6 小时内点赞 >= 25',
        action: '在 X 自动转发',
        platform: 'x',
        enabled: true,
        runs: 18,
      },
      {
        id: 'auto_2',
        name: '评论区自动追加订阅链接',
        description: '当 LinkedIn 帖子评论数达到 10 条以上时，自动回复并附上产品订阅链接。',
        trigger: '评论数 >= 10',
        action: '自动追加评论',
        platform: 'linkedin',
        enabled: true,
        runs: 11,
      },
      {
        id: 'auto_3',
        name: 'RSS 自动同步至排期队列',
        description: '自动抓取博客 RSS 更新，并为已连接的社交渠道生成待发布草稿。',
        trigger: '检测到新 RSS 文章',
        action: '生成草稿帖子',
        platform: 'rss',
        enabled: false,
        runs: 4,
      },
    ],
    agentMessages: [
      {
        id: 'msg_welcome',
        role: 'assistant',
        content: '欢迎使用 Postiz 智能助手。告诉我主题、产品更新或链接，我将为您起草适配多平台的社媒文案，并支持一键加入排期日历。',
        createdAt: now,
      },
    ],
    settings: {
      organizationName: 'Postiz 工作区',
      timezone: 'Asia/Shanghai',
      theme: 'light',
      language: 'zh-CN',
      publicApiKey: `pstz_${crypto.randomBytes(16).toString('hex')}`,
      webhookUrl: '',
      streakDays: 7,
    },
  };
}

class PostizStore {
  private data: PostizStoreData;

  constructor() {
    this.data = this.load();
  }

  private load(): PostizStoreData {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as Partial<PostizStoreData>;
        const defaults = createInitialStore();
        return {
          channels: Array.isArray(parsed.channels) ? parsed.channels : defaults.channels,
          posts: Array.isArray(parsed.posts) ? parsed.posts : defaults.posts,
          media: Array.isArray(parsed.media) ? parsed.media : defaults.media,
          automations: Array.isArray(parsed.automations) ? parsed.automations : defaults.automations,
          agentMessages: Array.isArray(parsed.agentMessages) ? parsed.agentMessages : defaults.agentMessages,
          settings: { ...defaults.settings, ...(parsed.settings || {}) },
        };
      }
    } catch {
      // Fall back to defaults on parse error
    }
    const fresh = createInitialStore();
    this.saveData(fresh);
    return fresh;
  }

  private saveData(data: PostizStoreData): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  }

  public save(): void {
    this.saveData(this.data);
  }

  public getState(): PostizStoreData {
    return this.data;
  }
}

const postizStore = new PostizStore();

function buildAnalytics(data: PostizStoreData) {
  const days = 14;
  const labels: string[] = [];
  const impressions: number[] = [];
  const engagements: number[] = [];
  const clicks: number[] = [];
  const baseFollowers = data.channels.reduce((acc, ch) => acc + (ch.followers || 0), 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
    const seed = (days - i) * 17 + data.posts.length * 13;
    const imp = Math.round(1200 + ((seed * 97) % 1800) + (days - i) * 85);
    const eng = Math.round(imp * (0.065 + ((seed % 5) * 0.01)));
    const clk = Math.round(eng * 0.42);
    impressions.push(imp);
    engagements.push(eng);
    clicks.push(clk);
  }

  return {
    totalFollowers: baseFollowers,
    totalImpressions: impressions.reduce((a, b) => a + b, 0),
    totalEngagements: engagements.reduce((a, b) => a + b, 0),
    totalClicks: clicks.reduce((a, b) => a + b, 0),
    publishedCount: data.posts.filter((p) => p.state === 'PUBLISHED').length,
    queuedCount: data.posts.filter((p) => p.state === 'QUEUE').length,
    labels,
    series: { impressions, engagements, clicks },
  };
}

export function registerPostizRoutes(router: Router): void {
  // Standalone Postiz Application HTML (completely isolated from Outlook CSS)
  router.get('/postiz', requireLogin, (_req: Request, res: Response) => {
    const filePath = path.join(process.cwd(), 'templates', 'postiz.html');
    const cssPath = path.join(process.cwd(), 'static', 'css', 'postiz.css');
    const jsPath = path.join(process.cwd(), 'static', 'js', 'postiz.js');
    const cssHash = crypto.createHash('md5').update(fs.readFileSync(cssPath)).digest('hex').slice(0, 10);
    const jsHash = crypto.createHash('md5').update(fs.readFileSync(jsPath)).digest('hex').slice(0, 10);

    const state = postizStore.getState();
    const bootstrapPayload = {
      success: true,
      ...state,
      analytics: buildAnalytics(state),
    };
    const safeBootstrapJson = JSON.stringify(bootstrapPayload).replace(/</g, '\\u003c');

    let html = fs.readFileSync(filePath, 'utf-8');
    html = html
      .replace('/static/css/postiz.css', `/static/css/postiz.css?v=${cssHash}`)
      .replace('/static/js/postiz.js', `/static/js/postiz.js?v=${jsHash}`)
      .replace(
        '<script src="/static/js/postiz.js',
        `<script>window.__POSTIZ_BOOTSTRAP__ = ${safeBootstrapJson};</script>\n  <script src="/static/js/postiz.js`
      );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.send(html);
  });

  // Bootstrap complete Postiz workspace state
  router.get('/api/postiz/bootstrap', requireLogin, (_req: Request, res: Response) => {
    const state = postizStore.getState();
    res.json({
      success: true,
      ...state,
      analytics: buildAnalytics(state),
    });
  });

  // Channels CRUD
  router.post('/api/postiz/channels', requireLogin, (req: Request, res: Response) => {
    const { identifier, name, handle, group, color } = req.body || {};
    if (!identifier || !name) {
      res.status(400).json({ success: false, error: 'Missing identifier or name' });
      return;
    }
    const channel: PostizChannel = {
      id: `ch_${crypto.randomBytes(6).toString('hex')}`,
      identifier: String(identifier).trim().toLowerCase(),
      name: String(name).trim(),
      handle: String(handle || `@${String(name).toLowerCase().replace(/\s+/g, '')}`).trim(),
      group: String(group || '默认分组').trim(),
      color: String(color || '#612BD3'),
      disabled: false,
      followers: Math.floor(500 + Math.random() * 4500),
      createdAt: new Date().toISOString(),
    };
    postizStore.getState().channels.push(channel);
    postizStore.save();
    res.json({ success: true, channel });
  });

  router.patch('/api/postiz/channels/:id', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    const ch = state.channels.find((c) => c.id === req.params.id);
    if (!ch) {
      res.status(404).json({ success: false, error: 'Channel not found' });
      return;
    }
    if (typeof req.body?.disabled === 'boolean') ch.disabled = req.body.disabled;
    if (typeof req.body?.name === 'string' && req.body.name.trim()) ch.name = req.body.name.trim();
    if (typeof req.body?.group === 'string' && req.body.group.trim()) ch.group = req.body.group.trim();
    postizStore.save();
    res.json({ success: true, channel: ch });
  });

  router.delete('/api/postiz/channels/:id', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    const before = state.channels.length;
    state.channels = state.channels.filter((c) => c.id !== req.params.id);
    state.posts = state.posts.filter((p) => p.channelId !== req.params.id);
    if (state.channels.length === before) {
      res.status(404).json({ success: false, error: 'Channel not found' });
      return;
    }
    postizStore.save();
    res.json({ success: true });
  });

  // Posts CRUD
  router.post('/api/postiz/posts', requireLogin, (req: Request, res: Response) => {
    const { channelIds, channelId, content, publishDate, state: postState, tags, mediaIds } = req.body || {};
    const targets: string[] = Array.isArray(channelIds) && channelIds.length > 0
      ? channelIds.map(String)
      : channelId
      ? [String(channelId)]
      : [];

    if (!targets.length || !String(content || '').trim()) {
      res.status(400).json({ success: false, error: 'Channel and post content are required' });
      return;
    }

    const now = new Date().toISOString();
    const created: PostizPost[] = targets.map((cid) => ({
      id: `post_${crypto.randomBytes(6).toString('hex')}`,
      channelId: cid,
      content: String(content).trim(),
      publishDate: String(publishDate || isoOffsetDays(0, new Date().getHours() + 1, 0)),
      state: (['QUEUE', 'PUBLISHED', 'DRAFT', 'ERROR'].includes(postState) ? postState : 'QUEUE') as PostizPost['state'],
      tags: Array.isArray(tags) ? tags.map(String).filter(Boolean) : [],
      mediaIds: Array.isArray(mediaIds) ? mediaIds.map(String) : [],
      createdAt: now,
      updatedAt: now,
    }));

    postizStore.getState().posts.push(...created);
    postizStore.save();
    res.json({ success: true, posts: created });
  });

  router.patch('/api/postiz/posts/:id', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    const post = state.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ success: false, error: 'Post not found' });
      return;
    }
    if (typeof req.body?.content === 'string') post.content = req.body.content.trim();
    if (typeof req.body?.publishDate === 'string') post.publishDate = req.body.publishDate;
    if (typeof req.body?.channelId === 'string') post.channelId = req.body.channelId;
    if (['QUEUE', 'PUBLISHED', 'DRAFT', 'ERROR'].includes(req.body?.state)) {
      post.state = req.body.state;
    }
    if (Array.isArray(req.body?.tags)) post.tags = req.body.tags.map(String);
    if (Array.isArray(req.body?.mediaIds)) post.mediaIds = req.body.mediaIds.map(String);
    post.updatedAt = new Date().toISOString();
    postizStore.save();
    res.json({ success: true, post });
  });

  router.delete('/api/postiz/posts/:id', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    state.posts = state.posts.filter((p) => p.id !== req.params.id);
    postizStore.save();
    res.json({ success: true });
  });

  // Media Library
  router.post('/api/postiz/media', requireLogin, (req: Request, res: Response) => {
    const { name, url, type, size } = req.body || {};
    if (!url || !name) {
      res.status(400).json({ success: false, error: 'Media name and URL are required' });
      return;
    }
    const item: PostizMediaItem = {
      id: `media_${crypto.randomBytes(6).toString('hex')}`,
      name: String(name).trim(),
      type: type === 'video' ? 'video' : 'image',
      url: String(url),
      size: String(size || '128 KB'),
      createdAt: new Date().toISOString(),
    };
    postizStore.getState().media.unshift(item);
    postizStore.save();
    res.json({ success: true, media: item });
  });

  router.delete('/api/postiz/media/:id', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    state.media = state.media.filter((m) => m.id !== req.params.id);
    postizStore.save();
    res.json({ success: true });
  });

  // Automations / Plugs
  router.post('/api/postiz/automations', requireLogin, (req: Request, res: Response) => {
    const { name, description, trigger, action, platform } = req.body || {};
    if (!name) {
      res.status(400).json({ success: false, error: 'Automation name is required' });
      return;
    }
    const auto: PostizAutomation = {
      id: `auto_${crypto.randomBytes(6).toString('hex')}`,
      name: String(name).trim(),
      description: String(description || '自定义社交媒体自动化规则。').trim(),
      trigger: String(trigger || '帖子发布后').trim(),
      action: String(action || '跨平台同步 / 追加互动').trim(),
      platform: String(platform || 'x').trim(),
      enabled: true,
      runs: 0,
    };
    postizStore.getState().automations.unshift(auto);
    postizStore.save();
    res.json({ success: true, automation: auto });
  });

  router.post('/api/postiz/automations/:id/toggle', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    const item = state.automations.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ success: false, error: 'Automation not found' });
      return;
    }
    item.enabled = !item.enabled;
    postizStore.save();
    res.json({ success: true, automation: item });
  });

  // Postiz Agent (local draft generator)
  router.post('/api/postiz/agents/chat', requireLogin, (req: Request, res: Response) => {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ success: false, error: 'Prompt is required' });
      return;
    }
    const now = new Date().toISOString();
    const state = postizStore.getState();
    const userMsg: PostizAgentMessage = {
      id: `msg_${crypto.randomBytes(5).toString('hex')}`,
      role: 'user',
      content: prompt,
      createdAt: now,
    };
    const isEn = state.settings.language === 'en';
    const draft = isEn
      ? `${prompt}\n\nKey takeaways:\n• Faster workflow with scheduled multi-channel distribution\n• Consistent publishing across X, LinkedIn, Instagram & YouTube\n• Track engagement in one unified calendar\n\n#Postiz #ContentStrategy`
      : `${prompt}\n\n核心亮点：\n• 多平台一站式定时分发，大幅提升内容运营效率\n• 同步覆盖 X、LinkedIn、Instagram 与 YouTube 渠道\n• 在统一排期日历中实时追踪曝光与互动表现\n\n#Postiz #内容运营`;
    const replyMsg: PostizAgentMessage = {
      id: `msg_${crypto.randomBytes(5).toString('hex')}`,
      role: 'assistant',
      content: isEn
        ? 'Here is a ready-to-schedule social post tailored to your prompt. Click "Schedule Draft" below to open it in the Postiz composer:'
        : '已根据您的需求生成可直接排期发布的社媒草稿。点击下方按钮即可在 Postiz 编辑器中打开并排期：',
      suggestedPost: draft,
      createdAt: new Date().toISOString(),
    };
    state.agentMessages.push(userMsg, replyMsg);
    if (state.agentMessages.length > 40) {
      state.agentMessages = state.agentMessages.slice(-40);
    }
    postizStore.save();
    res.json({ success: true, messages: [userMsg, replyMsg] });
  });

  // Settings update
  router.patch('/api/postiz/settings', requireLogin, (req: Request, res: Response) => {
    const state = postizStore.getState();
    const s = state.settings;
    if (typeof req.body?.organizationName === 'string' && req.body.organizationName.trim()) {
      s.organizationName = req.body.organizationName.trim();
    }
    if (typeof req.body?.timezone === 'string' && req.body.timezone.trim()) {
      s.timezone = req.body.timezone.trim();
    }
    if (req.body?.theme === 'dark' || req.body?.theme === 'light') {
      s.theme = req.body.theme;
    }
    if (typeof req.body?.language === 'string' && req.body.language.trim()) {
      s.language = req.body.language.trim();
    }
    if (typeof req.body?.webhookUrl === 'string') {
      s.webhookUrl = req.body.webhookUrl.trim();
    }
    if (req.body?.regenerateApiKey === true) {
      s.publicApiKey = `pstz_${crypto.randomBytes(16).toString('hex')}`;
    }
    postizStore.save();
    res.json({ success: true, settings: s });
  });
}
