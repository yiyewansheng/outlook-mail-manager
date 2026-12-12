(function () {
  'use strict';

  const VIEWPORT_W = 1280;
  const VIEWPORT_H = 820;

  const state = {
    mode: '3d', // Default to 3D overview (Theme 10 HQ)
    appFilter: 'all',
    instances: [],
    selectedId: null,
    pollTimer: null,
    fetchingFrame: false,
    viewportW: 1280,
    viewportH: 820,
    isMobile: false,
  };

  function getTargetViewport() {
    const isMob = window.innerWidth <= 768;
    if (!isMob) {
      state.viewportW = 1280;
      state.viewportH = 820;
      state.isMobile = false;
      return { width: 1280, height: 820, mobile: false };
    }
    const vp = els.viewport();
    const rect = vp ? vp.getBoundingClientRect() : null;
    const w = Math.max(320, Math.round(rect && rect.width > 100 ? rect.width : window.innerWidth));
    const h = Math.max(420, Math.round(rect && rect.height > 100 ? rect.height : window.innerHeight - 110));
    state.viewportW = w;
    state.viewportH = h;
    state.isMobile = true;
    return { width: w, height: h, mobile: true };
  }

  const els = {
    modeTabs: () => document.querySelectorAll('.bots-mode-tab[data-bots-mode]'),
    view3d: () => document.getElementById('botsView3d'),
    viewLive: () => document.getElementById('botsViewLive'),
    listPanel: () => document.getElementById('liveListPanel'),
    listTitle: () => document.getElementById('liveListTitle'),
    listCount: () => document.getElementById('liveListCount'),
    instanceList: () => document.getElementById('liveInstanceList'),
    previewStatusDot: () => document.getElementById('previewStatusDot'),
    previewTopTitle: () => document.getElementById('previewTopTitle'),
    previewIsoPill: () => document.getElementById('previewIsoPill'),
    centerAvatar: () => document.getElementById('liveCenterAvatar'),
    centerIdx: () => document.getElementById('liveCenterIdx'),
    browserUrlInput: () => document.getElementById('browserUrlInput'),
    streamImg: () => document.getElementById('liveBrowserStreamImg'),
    loadingOverlay: () => document.getElementById('liveBrowserLoading'),
    loadingText: () => document.getElementById('liveBrowserLoadingText'),
    viewport: () => document.getElementById('liveBrowserViewport'),
    openExternalBtn: () => document.getElementById('openBrowserExternalBtn'),
    toast: () => document.getElementById('botsToast'),
  };

  function showToast(msg) {
    const toast = els.toast();
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setMode(mode) {
    state.mode = mode === 'live' ? 'live' : '3d';
    els.modeTabs().forEach((btn) => {
      const active = btn.dataset.botsMode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (els.view3d()) els.view3d().hidden = state.mode !== '3d';
    if (els.viewLive()) els.viewLive().hidden = state.mode !== 'live';

    if (state.mode === 'live') {
      if (state.instances.length === 0) {
        loadInstances();
      } else {
        startFramePolling();
      }
    } else {
      stopFramePolling();
    }
  }

  function getFilteredInstances() {
    if (state.appFilter === 'all') return state.instances;
    return state.instances.filter((item) => item.app === state.appFilter);
  }

  function getSelectedInstance() {
    return state.instances.find((item) => item.id === state.selectedId) || getFilteredInstances()[0] || null;
  }

  async function loadInstances() {
    try {
      const res = await fetch('/api/bots/instances');
      const data = await res.json();
      if (!data.success) return;
      state.instances = data.instances || [];
      if (!state.selectedId || !state.instances.some((i) => i.id === state.selectedId)) {
        const first = getFilteredInstances()[0] || state.instances[0];
        state.selectedId = first ? first.id : null;
      }
      renderLive();
    } catch {
      showToast('加载实例列表失败');
    }
  }

  function renderLive() {
    renderInstanceList();
    renderBrowserViewport();
  }

  function renderInstanceList() {
    const filtered = getFilteredInstances();
    const titleMap = {
      muse: 'Muse · Meta',
      hark: 'Hark · Workers',
      all: '全部多开实例',
    };
    if (els.listTitle()) els.listTitle().textContent = titleMap[state.appFilter] || '实例列表';
    if (els.listCount()) els.listCount().textContent = String(filtered.length);

    const container = els.instanceList();
    if (!container) return;

    if (filtered.length === 0) {
      container.innerHTML = '<div style="padding:24px;text-align:center;color:#94a3b8;">暂无实例，点击右上角 + 新增</div>';
      return;
    }

    const current = getSelectedInstance();
    container.innerHTML = filtered
      .map((inst) => {
        const selected = current && current.id === inst.id;
        return `
          <div class="live-inst-card ${selected ? 'is-selected' : ''}" data-inst-id="${escapeHtml(inst.id)}" title="双击复制邮箱地址">
            <div class="live-inst-top">
              <div class="live-inst-identity">
                <span class="live-inst-avatar">${escapeHtml(inst.avatar || '🤖')}</span>
                <span class="live-inst-email">${escapeHtml(inst.account)}</span>
                <span class="live-inst-idx">#${inst.index}</span>
              </div>
              <div class="live-inst-card-actions">
                <button type="button" class="live-inst-mini-btn" data-edit-id="${escapeHtml(inst.id)}" title="编辑实例">✎</button>
                <button type="button" class="live-inst-mini-btn" data-delete-id="${escapeHtml(inst.id)}" title="删除实例">🗑</button>
              </div>
            </div>
            <div class="live-inst-progress-row">
              <span>${escapeHtml(inst.plan)}</span>
              <div class="live-inst-bar"><div class="live-inst-bar-fill" style="width:${Math.min(100, Math.max(0, inst.usagePercent || 0))}%"></div></div>
              <span>${inst.usagePercent || 0}%</span>
            </div>
            <div class="live-inst-meta-row">
              <span>${escapeHtml(inst.resetDate)}</span>
              <span class="live-inst-quota">${escapeHtml(inst.quotaLabel)}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function stopFramePolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  function startFramePolling() {
    stopFramePolling();
    fetchCdpFrame(true);
    state.pollTimer = setInterval(() => {
      if (state.mode === 'live' && !document.hidden) {
        fetchCdpFrame(false);
      }
    }, 1200);
  }

  async function fetchCdpFrame(showLoader) {
    const inst = getSelectedInstance();
    if (!inst || state.fetchingFrame) return;
    state.fetchingFrame = true;

    const img = els.streamImg();
    const loader = els.loadingOverlay();
    const loaderText = els.loadingText();
    if (showLoader && loader) {
      loader.hidden = false;
      if (loaderText) loaderText.textContent = `正在启动 #${inst.index} 独立指纹隔离浏览器...`;
    }

    try {
      const vp = getTargetViewport();
      const qs = `vw=${vp.width}&vh=${vp.height}&mobile=${vp.mobile ? '1' : '0'}`;
      const res = await fetch(`/api/bots/instances/${encodeURIComponent(inst.id)}/cdp/frame?${qs}`);
      const data = await res.json();
      if (data.success && data.image && img) {
        img.src = `data:image/jpeg;base64,${data.image}`;
        img.hidden = false;
        if (loader) loader.hidden = true;
      } else if (showLoader && loaderText) {
        loaderText.textContent = data.error || '无头浏览器加载失败';
      }
    } catch {
      if (showLoader && loaderText) loaderText.textContent = '连接无头浏览器失败';
    } finally {
      state.fetchingFrame = false;
    }
  }

  async function sendCdpInput(payload) {
    const inst = getSelectedInstance();
    if (!inst) return;
    try {
      const vp = getTargetViewport();
      const res = await fetch(`/api/bots/instances/${encodeURIComponent(inst.id)}/cdp/input`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, viewport: vp }),
      });
      const data = await res.json();
      const img = els.streamImg();
      if (data.success && data.image && img) {
        img.src = `data:image/jpeg;base64,${data.image}`;
        img.hidden = false;
      }
    } catch {
      // ignore transient input error
    }
  }

  function renderBrowserViewport() {
    const inst = getSelectedInstance();
    const urlInput = els.browserUrlInput();
    const extBtn = els.openExternalBtn();

    if (!inst) {
      if (els.previewTopTitle()) els.previewTopTitle().textContent = '未选择实例';
      stopFramePolling();
      return;
    }

    const dot = els.previewStatusDot();
    if (dot) {
      dot.className = 'live-status-dot' + (inst.status === 'stopped' ? ' is-stopped' : inst.status === 'idle' ? ' is-idle' : '');
    }
    if (els.previewTopTitle()) {
      els.previewTopTitle().textContent = `${inst.app.toUpperCase()} · ${inst.account} (#${inst.index})`;
    }
    if (els.previewIsoPill()) {
      els.previewIsoPill().textContent = `沙盒 #${inst.index} · ${inst.deviceModel}`;
    }
    if (els.centerAvatar()) {
      els.centerAvatar().textContent = inst.avatar || '🤖';
    }
    if (els.centerIdx()) {
      els.centerIdx().textContent = `#${inst.index} ${inst.name.split('·').pop()?.trim() || ''}`;
    }

    const targetUrl = inst.targetUrl || (inst.app === 'hark' ? 'https://hark.ai' : 'https://muse.ai');
    if (urlInput) urlInput.value = targetUrl;
    if (extBtn) extBtn.href = targetUrl;

    if (state.mode === 'live') {
      startFramePolling();
    }
  }

  function mapImgCoords(e, img) {
    const vw = state.viewportW || 1280;
    const vh = state.viewportH || 820;
    const rect = img.getBoundingClientRect();
    const imgAspect = vw / vh;
    const boxAspect = rect.width / rect.height;
    let renderW = rect.width;
    let renderH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (boxAspect > imgAspect) {
      renderW = rect.height * imgAspect;
      offsetX = (rect.width - renderW) / 2;
    } else {
      renderH = rect.width / imgAspect;
      offsetY = (rect.height - renderH) / 2;
    }

    const x = Math.round(((e.clientX - rect.left - offsetX) / renderW) * vw);
    const y = Math.round(((e.clientY - rect.top - offsetY) / renderH) * vh);
    return {
      x: Math.max(0, Math.min(vw, x)),
      y: Math.max(0, Math.min(vh, y)),
    };
  }

  function openInstanceModal(inst = null) {
    const backdrop = document.getElementById('instanceModalBackdrop');
    if (!backdrop) return;
    document.getElementById('instanceModalTitle').textContent = inst ? '编辑多开实例' : '新增多开实例';
    document.getElementById('formInstanceId').value = inst ? inst.id : '';
    document.getElementById('formApp').value = inst ? inst.app : state.appFilter === 'hark' ? 'hark' : 'muse';
    document.getElementById('formName').value = inst ? inst.name : '';
    document.getElementById('formAccount').value = inst ? inst.account : '';
    document.getElementById('formTargetUrl').value = inst ? inst.targetUrl || 'https://muse.ai' : 'https://muse.ai';
    document.getElementById('formOrchestrator').value = inst ? inst.orchestrator : 'android-container-platform';
    document.getElementById('formContainerEngine').value = inst ? inst.containerEngine : 'Redroid 14 Docker';
    document.getElementById('formSpoofMethod').value = inst ? inst.spoofMethod : 'damru OS-level';
    document.getElementById('formProxyType').value = inst ? (inst.proxyType || 'SOCKS5') : 'SOCKS5';
    document.getElementById('formProxyHost').value = inst ? inst.proxyHost : '';
    document.getElementById('formUseProxy').checked = Boolean(inst && inst.useProxy);
    backdrop.hidden = false;
  }

  function closeInstanceModal() {
    const backdrop = document.getElementById('instanceModalBackdrop');
    if (backdrop) backdrop.hidden = true;
  }

  function openAccountListPopup() {
    const panel = els.listPanel();
    const scrim = document.getElementById('liveMobileScrim');
    if (!panel) return;
    if (window.innerWidth <= 768) {
      panel.classList.add('is-mobile-open');
      scrim?.classList.add('is-open');
    } else {
      panel.hidden = !panel.hidden;
    }
  }

  function closeAccountListPopup() {
    const panel = els.listPanel();
    const scrim = document.getElementById('liveMobileScrim');
    if (panel) panel.classList.remove('is-mobile-open');
    scrim?.classList.remove('is-open');
  }

  function bindEvents() {
    els.modeTabs().forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.botsMode));
    });

    document.getElementById('openAccountListBtn')?.addEventListener('click', openAccountListPopup);
    document.getElementById('liveMenuBtn')?.addEventListener('click', openAccountListPopup);
    document.getElementById('closeMobileListBtn')?.addEventListener('click', closeAccountListPopup);
    document.getElementById('liveMobileScrim')?.addEventListener('click', closeAccountListPopup);

    document.getElementById('fillEmailBtn')?.addEventListener('click', async () => {
      const inst = getSelectedInstance();
      if (!inst) return;
      showToast(`正在填充邮箱 ${inst.account}...`);
      try {
        const res = await fetch(`/api/bots/instances/${encodeURIComponent(inst.id)}/cdp/fill-email`, { method: 'POST' });
        const data = await res.json();
        const img = els.streamImg();
        if (data.success && data.image && img) {
          img.src = `data:image/jpeg;base64,${data.image}`;
          img.hidden = false;
        }
        showToast(data.filled ? `已自动填充 ${inst.account}` : '未检测到可填充的邮箱输入框');
      } catch {
        showToast('填充邮箱失败');
      }
    });

    document.getElementById('autoCodeBtn')?.addEventListener('click', async () => {
      const inst = getSelectedInstance();
      if (!inst) return;
      showToast(`正在从 ${inst.account} 收件箱获取验证码...`);
      try {
        const res = await fetch(`/api/bots/instances/${encodeURIComponent(inst.id)}/cdp/auto-code`, { method: 'POST' });
        const data = await res.json();
        if (!data.success) {
          showToast(data.error || '未获取到验证码');
          return;
        }
        const img = els.streamImg();
        if (data.image && img) {
          img.src = `data:image/jpeg;base64,${data.image}`;
          img.hidden = false;
        }
        showToast(data.filled ? `已获取并填入验证码：${data.code}` : `获取到验证码 ${data.code}（未检测到验证码输入框）`);
      } catch {
        showToast('获取验证码失败');
      }
    });

    document.getElementById('liveInstanceList')?.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit-id]');
      if (editBtn) {
        e.stopPropagation();
        const inst = state.instances.find((i) => i.id === editBtn.dataset.editId);
        if (inst) openInstanceModal(inst);
        return;
      }
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        e.stopPropagation();
        const id = delBtn.dataset.deleteId;
        const res = await fetch(`/api/bots/instances/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
          state.instances = state.instances.filter((i) => i.id !== id);
          if (state.selectedId === id) {
            const first = getFilteredInstances()[0];
            state.selectedId = first ? first.id : null;
          }
          renderLive();
          showToast('实例已删除');
        }
        return;
      }
      const card = e.target.closest('.live-inst-card[data-inst-id]');
      if (card) {
        state.selectedId = card.dataset.instId;
        closeAccountListPopup();
        renderLive();
      }
    });

    document.getElementById('liveInstanceList')?.addEventListener('dblclick', async (e) => {
      if (e.target.closest('[data-edit-id], [data-delete-id]')) return;
      const card = e.target.closest('.live-inst-card[data-inst-id]');
      if (!card) return;
      const inst = state.instances.find((i) => i.id === card.dataset.instId);
      if (!inst || !inst.account) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(inst.account);
        } else {
          const ta = document.createElement('textarea');
          ta.value = inst.account;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast(`已复制邮箱：${inst.account}`);
      } catch {
        showToast('复制失败，请手动复制');
      }
    });

    const img = els.streamImg();
    const viewport = els.viewport();

    img?.addEventListener('click', (e) => {
      viewport?.focus();
      const coords = mapImgCoords(e, img);
      sendCdpInput({ type: 'click', x: coords.x, y: coords.y });
    });

    img?.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const coords = mapImgCoords(e, img);
        sendCdpInput({ type: 'wheel', x: coords.x, y: coords.y, deltaY: e.deltaY });
      },
      { passive: false }
    );

    viewport?.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['Enter', 'Backspace', 'Tab', 'Escape'].includes(e.key)) {
        e.preventDefault();
        sendCdpInput({ type: 'key', key: e.key });
      } else if (e.key.length === 1) {
        e.preventDefault();
        sendCdpInput({ type: 'text', text: e.key });
      }
    });

    document.getElementById('browserUrlForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = els.browserUrlInput();
      if (!input) return;
      const url = input.value.trim();
      if (!url) return;
      if (els.openExternalBtn()) els.openExternalBtn().href = url;
      await sendCdpInput({ type: 'navigate', url });
    });

    document.getElementById('reloadBrowserBtn')?.addEventListener('click', () => {
      sendCdpInput({ type: 'reload' });
    });

    document.getElementById('refreshInstancesBtn')?.addEventListener('click', () => {
      loadInstances();
      showToast('已刷新实例列表');
    });

    document.getElementById('addInstanceBtn')?.addEventListener('click', () => openInstanceModal(null));
    document.getElementById('closeInstanceModalBtn')?.addEventListener('click', closeInstanceModal);
    document.getElementById('cancelInstanceModalBtn')?.addEventListener('click', closeInstanceModal);

    document.getElementById('instanceForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('formInstanceId').value;
      const payload = {
        app: document.getElementById('formApp').value,
        name: document.getElementById('formName').value,
        account: document.getElementById('formAccount').value,
        targetUrl: document.getElementById('formTargetUrl').value,
        orchestrator: document.getElementById('formOrchestrator').value,
        containerEngine: document.getElementById('formContainerEngine').value,
        spoofMethod: document.getElementById('formSpoofMethod').value,
        proxyType: document.getElementById('formProxyType').value,
        proxyHost: document.getElementById('formProxyHost').value,
        useProxy: document.getElementById('formUseProxy').checked,
      };
      const url = id ? `/api/bots/instances/${encodeURIComponent(id)}` : '/api/bots/instances';
      const method = id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        closeInstanceModal();
        await loadInstances();
        state.selectedId = data.instance.id;
        renderLive();
        showToast(id ? '实例已更新' : '新实例已创建');
      }
    });

    const openArch = () => {
      const m = document.getElementById('archModalBackdrop');
      if (m) m.hidden = false;
    };
    const closeArch = () => {
      const m = document.getElementById('archModalBackdrop');
      if (m) m.hidden = true;
    };
    document.getElementById('openArchModalBtn')?.addEventListener('click', openArch);
    document.getElementById('railArchBtn')?.addEventListener('click', openArch);
    document.getElementById('closeArchModalBtn')?.addEventListener('click', closeArch);
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    setMode('3d');
  });
})();
