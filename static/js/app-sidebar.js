(function () {
  'use strict';

  const STORAGE_KEY = 'app_active_feature_view';

  function getElements() {
    return {
      sideMenu: document.getElementById('appSideMenu'),
      mainContainer: document.querySelector('.main-container'),
      postizContainer: document.getElementById('postizPageContainer'),
      postizFrame: document.getElementById('postizAppFrame'),
      vaultContainer: document.getElementById('vaultPageContainer'),
      vaultFrame: document.getElementById('vaultAppFrame'),
      botsContainer: document.getElementById('botsPageContainer'),
      botsFrame: document.getElementById('botsAppFrame'),
    };
  }

  let pendingVaultEmail = null;

  function syncVaultEmailFilter(vaultFrame, email) {
    if (!vaultFrame) return;
    const normalized = String(email || '').trim();
    const baseSrc = vaultFrame.dataset.src || '/vault';
    const targetSrc = normalized ? `${baseSrc}?email=${encodeURIComponent(normalized)}` : baseSrc;

    if (!vaultFrame.getAttribute('src')) {
      pendingVaultEmail = normalized;
      vaultFrame.setAttribute('src', targetSrc);
      return;
    }

    try {
      if (vaultFrame.contentWindow) {
        vaultFrame.contentWindow.postMessage(
          { type: 'vault:set-email', email: normalized },
          window.location.origin
        );
      }
    } catch {
      vaultFrame.setAttribute('src', targetSrc);
    }
  }

  function setActiveFeatureView(view, options = {}) {
    const target =
      view === 'postiz' ? 'postiz' : view === 'vault' ? 'vault' : view === 'bots' ? 'bots' : 'mail';
    const {
      sideMenu,
      mainContainer,
      postizContainer,
      postizFrame,
      vaultContainer,
      vaultFrame,
      botsContainer,
      botsFrame,
    } = getElements();
    if (!sideMenu || !mainContainer || !postizContainer) return;

    sideMenu.querySelectorAll('.app-side-menu-item[data-feature-view]').forEach((btn) => {
      const isActive = btn.dataset.featureView === target;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    mainContainer.classList.toggle('is-feature-hidden', target !== 'mail');
    postizContainer.hidden = target !== 'postiz';
    if (vaultContainer) {
      vaultContainer.hidden = target !== 'vault';
    }
    if (botsContainer) {
      botsContainer.hidden = target !== 'bots';
    }

    document.body.classList.toggle('is-postiz-view', target === 'postiz');
    document.body.classList.toggle('is-vault-view', target === 'vault');
    document.body.classList.toggle('is-bots-view', target === 'bots');

    if (target === 'postiz') {
      if (postizFrame && !postizFrame.getAttribute('src')) {
        postizFrame.setAttribute('src', postizFrame.dataset.src || '/postiz');
      }
    } else if (target === 'vault' && vaultFrame) {
      if (Object.prototype.hasOwnProperty.call(options, 'email')) {
        syncVaultEmailFilter(vaultFrame, options.email);
      } else if (!vaultFrame.getAttribute('src')) {
        vaultFrame.setAttribute('src', vaultFrame.dataset.src || '/vault');
      }
    } else if (target === 'bots' && botsFrame) {
      if (!botsFrame.getAttribute('src')) {
        botsFrame.setAttribute('src', botsFrame.dataset.src || '/bots');
      }
    }

    try {
      sessionStorage.setItem(STORAGE_KEY, target);
    } catch {
      // Ignore storage failures in restricted contexts
    }

    if (window.location.hash !== `#${target}`) {
      try {
        history.replaceState(null, '', `#${target}`);
      } catch {
        // Ignore history errors
      }
    }
  }

  window.switchAppFeatureView = setActiveFeatureView;
  window.openPasswordVaultForEmail = function openPasswordVaultForEmail(email) {
    setActiveFeatureView('vault', { email: String(email || '').trim() });
  };

  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'vault:back-to-mail') {
      setActiveFeatureView('mail');
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const { sideMenu, vaultFrame } = getElements();
    if (!sideMenu) return;

    if (vaultFrame) {
      vaultFrame.addEventListener('load', () => {
        if (pendingVaultEmail !== null && vaultFrame.contentWindow) {
          try {
            vaultFrame.contentWindow.postMessage(
              { type: 'vault:set-email', email: pendingVaultEmail },
              window.location.origin
            );
          } catch {
            // Ignore postMessage failures
          }
          pendingVaultEmail = null;
        }
      });
    }

    sideMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('.app-side-menu-item[data-feature-view]');
      if (!btn) return;
      const view = btn.dataset.featureView;
      if (view === 'vault') {
        setActiveFeatureView('vault', { email: '' });
      } else {
        setActiveFeatureView(view);
      }
    });

    const hash = window.location.hash.replace(/^#/, '');
    let initial = 'mail';
    if (hash === 'postiz' || hash === 'vault' || hash === 'bots') {
      initial = hash;
    } else if (hash !== 'mail') {
      try {
        const stored = sessionStorage.getItem(STORAGE_KEY);
        if (stored === 'postiz' || stored === 'vault' || stored === 'bots') {
          initial = stored;
        }
      } catch {
        // Ignore
      }
    }
    setActiveFeatureView(initial);
  });
})();
