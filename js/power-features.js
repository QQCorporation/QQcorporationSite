/* ==========================================================================
   QQCorporation — Power Features:
     1. Smart Right-Click Menu (empty canvas only) + Instant Ctrl+K Palette
     2. Live Scope Timeline Estimator in Request Form
     3. Magnetic Buttons + 2px GPU Scroll Progress Bar
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  function tr(key, fallback) {
    return window.QQ.i18n ? window.QQ.i18n.t(key) : fallback;
  }

  function scrollToSection(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    if (window.QQ.lenis) {
      window.QQ.lenis.scrollTo(target, { offset: 0, duration: 1.1 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // ---------- 1. Shared Command Dispatcher ----------
  function executeCommand(cmd) {
    switch (cmd) {
      case 'go-hero':
        scrollToSection('#hero');
        break;
      case 'go-about':
        scrollToSection('#about');
        break;
      case 'go-projects':
        scrollToSection('#projects');
        break;
      case 'go-contact':
        scrollToSection('#contact');
        break;
      case 'toggle-theme': {
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) themeBtn.click();
        break;
      }
      case 'toggle-lang': {
        const cur = window.QQ.i18n ? window.QQ.i18n.getLang() : 'ru';
        if (window.QQ.i18n) window.QQ.i18n.setLang(cur === 'ru' ? 'en' : 'ru');
        break;
      }
      case 'fire-rocket': {
        scrollToSection('#contact');
        const lBtn = document.getElementById('launcher-btn');
        if (lBtn) {
          // Rapidly charge remaining clicks to trigger countdown & launch
          let clicks = 0;
          const burst = setInterval(function () {
            lBtn.click();
            clicks += 1;
            if (clicks >= 5 || lBtn.classList.contains('is-armed')) {
              clearInterval(burst);
            }
          }, 95);
        }
        break;
      }
      case 'open-palette':
        if (window.QQ.openPalette) window.QQ.openPalette();
        break;
      default:
        break;
    }
  }

  // ---------- 3. Smart Right-Click Context Menu + Instant Ctrl+K Palette ----------
  function initContextMenuAndPalette() {
    const ctxMenu = document.getElementById('ctx-menu');
    const cmdBackdrop = document.getElementById('cmd-backdrop');
    const cmdInput = document.getElementById('cmd-input');
    const cmdList = document.getElementById('cmd-list');

    // --- Smart Right-Click Menu (only on empty background, never breaks links/inputs/selection) ---
    function closeCtx() {
      if (!ctxMenu) return;
      ctxMenu.classList.remove('is-open');
      ctxMenu.setAttribute('aria-hidden', 'true');
    }

    if (ctxMenu) {
      document.addEventListener('contextmenu', function (e) {
        if (e.shiftKey) { closeCtx(); return; }

        const selection = window.getSelection ? String(window.getSelection()).trim() : '';
        if (selection.length > 0) { closeCtx(); return; }

        const target = e.target;
        if (target && target.closest && target.closest('a, input, textarea, img, [contenteditable="true"], .ctx-menu, .cmd-dialog')) {
          closeCtx();
          return;
        }

        e.preventDefault();
        const menuW = 260;
        const menuH = ctxMenu.offsetHeight || 310;
        const x = Math.min(e.clientX, window.innerWidth - menuW - 12);
        const y = Math.min(e.clientY, window.innerHeight - menuH - 12);

        ctxMenu.style.left = Math.max(10, x) + 'px';
        ctxMenu.style.top = Math.max(10, y) + 'px';
        ctxMenu.classList.add('is-open');
        ctxMenu.setAttribute('aria-hidden', 'false');
      });

      ctxMenu.querySelectorAll('[data-cmd]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const cmd = btn.getAttribute('data-cmd');
          closeCtx();
          executeCommand(cmd);
        });
      });

      document.addEventListener('click', function (e) {
        if (ctxMenu.classList.contains('is-open') && !ctxMenu.contains(e.target)) {
          closeCtx();
        }
      });

      window.addEventListener('scroll', closeCtx, { passive: true });
      window.addEventListener('resize', closeCtx, { passive: true });
    }

    // --- Instant Ctrl+K Command Palette ---
    if (!cmdBackdrop || !cmdInput || !cmdList) return;

    const COMMANDS = [
      { id: 'go-projects', key: 'cmd.projects', kbd: '02' },
      { id: 'go-contact', key: 'cmd.contact', kbd: '03' },
      { id: 'go-about', key: 'cmd.about', kbd: '01' },
      { id: 'go-hero', key: 'cmd.home', kbd: 'TOP' },
      { id: 'toggle-theme', key: 'cmd.theme', kbd: 'THEME' },
      { id: 'toggle-lang', key: 'cmd.lang', kbd: 'RU/EN' },
      { id: 'fire-rocket', key: 'cmd.rocket', kbd: 'QQ-01' }
    ];

    let activeIndex = 0;
    let filtered = COMMANDS.slice();

    function renderList() {
      const q = (cmdInput.value || '').trim().toLowerCase();
      filtered = COMMANDS.filter(function (c) {
        const label = tr(c.key, c.id).toLowerCase();
        return !q || label.includes(q) || c.id.includes(q) || c.kbd.toLowerCase().includes(q);
      });
      activeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));
      cmdList.textContent = '';

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'cmd-empty';
        empty.textContent = tr('cmd.empty', 'No matching commands');
        cmdList.appendChild(empty);
        return;
      }

      filtered.forEach(function (item, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cmd-item' + (idx === activeIndex ? ' is-active' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', String(idx === activeIndex));

        const spanLabel = document.createElement('span');
        spanLabel.textContent = tr(item.key, item.id);
        const spanMeta = document.createElement('span');
        spanMeta.className = 'cmd-item__meta';
        spanMeta.textContent = item.kbd;

        btn.appendChild(spanLabel);
        btn.appendChild(spanMeta);
        btn.addEventListener('click', function () {
          closePalette();
          executeCommand(item.id);
        });
        cmdList.appendChild(btn);
      });
    }

    function openPalette() {
      closeCtx();
      cmdBackdrop.hidden = false;
      cmdInput.value = '';
      activeIndex = 0;
      renderList();
      cmdInput.focus();
      if (window.QQ.lenis) window.QQ.lenis.stop();
    }

    function closePalette() {
      if (cmdBackdrop.hidden) return;
      cmdBackdrop.hidden = true;
      if (window.QQ.lenis) window.QQ.lenis.start();
    }

    window.QQ.openPalette = openPalette;

    cmdInput.addEventListener('input', function () {
      activeIndex = 0;
      renderList();
    });

    cmdInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = filtered[activeIndex];
        if (chosen) {
          closePalette();
          executeCommand(chosen.id);
        }
      }
    });

    cmdBackdrop.addEventListener('click', function (e) {
      if (e.target === cmdBackdrop) closePalette();
    });

    window.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault();
        if (cmdBackdrop.hidden) openPalette();
        else closePalette();
      } else if (e.key === 'Escape') {
        closeCtx();
        closePalette();
      }
    });
  }

  // ---------- 4. Live Scope Estimate Sync (RU / EN + Chip Clicks) ----------
  function initScopeEstimate() {
    const timeEl = document.getElementById('scope-est-time');
    const descEl = document.getElementById('scope-est-deliverables');
    const chips = document.querySelectorAll('.scope-chip');
    if (!timeEl || !descEl || !chips.length) return;

    let currentScope = 'website';

    function renderEstimate() {
      timeEl.textContent = tr('est.' + currentScope + '.time', '~7–14 DAYS');
      descEl.textContent = tr('est.' + currentScope + '.desc', 'DESIGN · NUXT · SEO');
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        currentScope = chip.getAttribute('data-scope') || 'website';
        renderEstimate();
      });
    });

    // Re-sync whenever user toggles RU / EN
    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTimeout(renderEstimate, 10);
      });
    });

    renderEstimate();
  }

  // ---------- 5. 2px GPU Scroll Progress Bar & Magnetic Buttons ----------
  function initScrollProgressAndMagnetics() {
    const bar = document.getElementById('scroll-progress');
    if (bar) {
      function updateProgress() {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      window.addEventListener('scroll', updateProgress, { passive: true });
      window.addEventListener('resize', updateProgress, { passive: true });
      if (window.QQ.lenis) {
        window.QQ.lenis.on('scroll', updateProgress);
      }
      updateProgress();
    }

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reduced || typeof window.gsap === 'undefined') return;

    document.querySelectorAll('[data-magnetic]').forEach(function (el) {
      const quickX = window.gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
      const quickY = window.gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });

      el.addEventListener('pointermove', function (e) {
        const r = el.getBoundingClientRect();
        const relX = (e.clientX - (r.left + r.width * 0.5)) / (r.width * 0.5);
        const relY = (e.clientY - (r.top + r.height * 0.5)) / (r.height * 0.5);
        quickX(Math.max(-1, Math.min(1, relX)) * 7);
        quickY(Math.max(-1, Math.min(1, relY)) * 5);
      }, { passive: true });

      el.addEventListener('pointerleave', function () {
        quickX(0);
        quickY(0);
      });
    });
  }

  function init() {
    initContextMenuAndPalette();
    initScopeEstimate();
    initScrollProgressAndMagnetics();
  }

  window.QQ.powerFeatures = { init: init };
})();
