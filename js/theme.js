/* ==========================================================================
   QQCorporation — Circular Wave Theme Reveal (from Button) + Auto-Dark Scroll
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const STORAGE_KEY = 'qq_theme';
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let manualTheme = 'light';
  let autoDarkActive = false;
  let waveRingEl = null;
  let activeWaveAnim = null;
  let activeViewTransition = null;
  let shutterBackdropEl = null;
  let shutterCols = [];

  function syncThemeColorMeta() {
    const isDark = manualTheme === 'dark' || autoDarkActive;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0C0E10' : '#F1F2EE');
    }
    document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
    });
  }

  function applyManualTheme(theme, persist) {
    manualTheme = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', manualTheme);

    if (manualTheme === 'light' && persist) {
      root.classList.remove('is-auto-dark');
      autoDarkActive = false;
    }

    if (shutterBackdropEl && (manualTheme === 'dark' || (manualTheme === 'light' && persist))) {
      shutterBackdropEl.style.opacity = '0';
      shutterBackdropEl.style.visibility = 'hidden';
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, manualTheme);
      } catch (_) {}
    }

    syncThemeColorMeta();
  }

  function ensureWaveRing() {
    if (waveRingEl) return waveRingEl;
    waveRingEl = document.createElement('div');
    waveRingEl.className = 'theme-wave-ring';
    waveRingEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(waveRingEl);
    return waveRingEl;
  }

  function playWaveRing(x, y, maxRadius) {
    const ring = ensureWaveRing();
    const baseSize = 280;
    const endScale = Math.max(1.8, (maxRadius * 2.06) / baseSize);

    ring.style.left = (x - baseSize * 0.5) + 'px';
    ring.style.top = (y - baseSize * 0.5) + 'px';

    if (activeWaveAnim) {
      try { activeWaveAnim.cancel(); } catch (_) {}
      activeWaveAnim = null;
    }

    if (typeof ring.animate === 'function') {
      activeWaveAnim = ring.animate(
        [
          { transform: 'scale(0.05)', opacity: 0.78 },
          { transform: 'scale(' + (endScale * 0.52).toFixed(3) + ')', opacity: 0.45, offset: 0.45 },
          { transform: 'scale(' + endScale.toFixed(3) + ')', opacity: 0 }
        ],
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );
      activeWaveAnim.onfinish = function () {
        activeWaveAnim = null;
      };
    }
  }

  function revealThemeFromButton(targetTheme, triggerEl) {
    if (reducedMotion || !triggerEl) {
      applyManualTheme(targetTheme, true);
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const x = rect.left + rect.width * 0.5;
    const y = rect.top + rect.height * 0.5;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (typeof document.startViewTransition === 'function') {
      if (activeViewTransition) {
        try { activeViewTransition.skipTransition(); } catch (_) {}
        activeViewTransition = null;
      }

      root.classList.add('is-theme-vt');
      const vt = document.startViewTransition(function () {
        applyManualTheme(targetTheme, true);
      });
      activeViewTransition = vt;

      vt.ready.then(function () {
        if (activeViewTransition !== vt) return;
        document.documentElement.animate(
          {
            clipPath: [
              'circle(0px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)',
              'circle(' + Math.ceil(maxRadius * 1.04) + 'px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)'
            ]
          },
          {
            duration: 460,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
        playWaveRing(x, y, maxRadius);
      }).catch(function () {});

      vt.finished.finally(function () {
        if (activeViewTransition === vt) {
          activeViewTransition = null;
          root.classList.remove('is-theme-vt');
        }
      });
      return;
    }

    applyManualTheme(targetTheme, true);
    playWaveRing(x, y, maxRadius);
  }

  function ensureDarkShutterBackdrop() {
    if (shutterBackdropEl) return shutterBackdropEl;
    shutterBackdropEl = document.createElement('div');
    shutterBackdropEl.className = 'dark-shutter-bg';
    shutterBackdropEl.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 6; i++) {
      const col = document.createElement('div');
      col.className = 'dark-shutter-bg__col';
      shutterBackdropEl.appendChild(col);
      shutterCols.push(col);
    }
    document.body.insertBefore(shutterBackdropEl, document.body.firstChild);
    return shutterBackdropEl;
  }

  function setAutoDark(active) {
    if (manualTheme === 'dark') {
      autoDarkActive = false;
      root.classList.remove('is-auto-dark');
      return;
    }
    const next = Boolean(active);
    if (next === autoDarkActive) return;
    autoDarkActive = next;
    root.classList.toggle('is-auto-dark', autoDarkActive);
    syncThemeColorMeta();
  }

  function initScrollDarkTrigger() {
    if (typeof window.ScrollTrigger === 'undefined') return;
    const marquee = document.getElementById('contact-marquee');
    if (!marquee) return;

    if (reducedMotion || typeof window.gsap === 'undefined') {
      window.ScrollTrigger.create({
        trigger: marquee,
        start: 'top 62%',
        end: 'bottom top',
        onEnter: function () { setAutoDark(true); },
        onLeaveBack: function () { setAutoDark(false); }
      });
      return;
    }

    ensureDarkShutterBackdrop();

    // Physical scroll-scrubbed 6-column obsidian curtain tied directly to your scroll wheel
    // Center columns lead slightly, outer columns follow — mirrors the 6-column blueprint grid & preloader
    const colOffsets = [0.22, 0.11, 0.0, 0.0, 0.11, 0.22];

    window.ScrollTrigger.create({
      trigger: marquee,
      start: 'top 95%',
      end: 'top 24%',
      scrub: true,
      onUpdate: function (self) {
        if (manualTheme === 'dark') {
          shutterBackdropEl.style.opacity = '0';
          shutterBackdropEl.style.visibility = 'hidden';
          return;
        }
        const p = self.progress;
        const show = p > 0.005;
        shutterBackdropEl.style.opacity = show ? '1' : '0';
        shutterBackdropEl.style.visibility = show ? 'visible' : 'hidden';

        const activeCols = window.innerWidth <= 768 ? 3 : shutterCols.length;
        for (let i = 0; i < activeCols; i++) {
          const start = colOffsets[i];
          const localP = Math.max(0, Math.min(1, (p - start) / (1 - start)));
          const eased = 1 - Math.pow(1 - localP, 2.2);
          const yPct = (1 - eased) * 100;
          shutterCols[i].style.transform = 'translate3d(0, ' + yPct.toFixed(3) + '%, 0)';
        }

        // Hysteresis prevents flicker at the boundary; flips early enough so headlines/cards
        // smoothly crossfade BEFORE the rising obsidian columns reach them (zero black-on-black)
        if (!autoDarkActive && p >= 0.34) {
          setAutoDark(true);
        } else if (autoDarkActive && p <= 0.26) {
          setAutoDark(false);
        }
      },
      onLeave: function () {
        if (manualTheme === 'dark') return;
        shutterBackdropEl.style.visibility = 'visible';
        shutterBackdropEl.style.opacity = '1';
        shutterCols.forEach(function (c) { c.style.transform = 'translate3d(0, 0%, 0)'; });
        setAutoDark(true);
      },
      onLeaveBack: function () {
        shutterBackdropEl.style.opacity = '0';
        shutterBackdropEl.style.visibility = 'hidden';
        shutterCols.forEach(function (c) { c.style.transform = 'translate3d(0, 100%, 0)'; });
        setAutoDark(false);
      }
    });
  }

  function init() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (_) {}

    applyManualTheme(saved === 'dark' ? 'dark' : 'light', false);

    document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach(function (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        const currentlyDark = manualTheme === 'dark' || autoDarkActive;
        revealThemeFromButton(currentlyDark ? 'light' : 'dark', toggleBtn);
      });
    });
  }

  window.QQ.theme = {
    init: init,
    initScrollDarkTrigger: initScrollDarkTrigger,
    setAutoDark: setAutoDark
  };
})();
