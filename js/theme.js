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
  let shutterBackdropEl = null;
  let shutterCols = [];

  function syncThemeColorMeta() {
    const isDark = manualTheme === 'dark' || autoDarkActive;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0C0E10' : '#F1F2EE');
    }
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
    }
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

  function revealThemeFromButton(targetTheme, triggerEl) {
    applyManualTheme(targetTheme, true);

    if (reducedMotion || !triggerEl) return;

    const ring = ensureWaveRing();
    const rect = triggerEl.getBoundingClientRect();
    const x = rect.left + rect.width * 0.5;
    const y = rect.top + rect.height * 0.5;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const diameter = Math.ceil(maxRadius * 2.08);

    ring.style.width = diameter + 'px';
    ring.style.height = diameter + 'px';
    ring.style.left = (x - diameter * 0.5) + 'px';
    ring.style.top = (y - diameter * 0.5) + 'px';

    if (activeWaveAnim) {
      try { activeWaveAnim.cancel(); } catch (_) {}
      activeWaveAnim = null;
    }

    if (typeof ring.animate === 'function') {
      activeWaveAnim = ring.animate(
        [
          { transform: 'scale(0.01)', opacity: 0.72 },
          { transform: 'scale(0.55)', opacity: 0.42, offset: 0.45 },
          { transform: 'scale(1)', opacity: 0 }
        ],
        {
          duration: 520,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards'
        }
      );
      activeWaveAnim.onfinish = function () {
        activeWaveAnim = null;
      };
    }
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
          return;
        }
        const p = self.progress;
        shutterBackdropEl.style.opacity = p > 0.005 ? '1' : '0';

        for (let i = 0; i < shutterCols.length; i++) {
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
        shutterBackdropEl.style.opacity = '1';
        shutterCols.forEach(function (c) { c.style.transform = 'translate3d(0, 0%, 0)'; });
        setAutoDark(true);
      },
      onLeaveBack: function () {
        shutterBackdropEl.style.opacity = '0';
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

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        const currentlyDark = manualTheme === 'dark' || autoDarkActive;
        revealThemeFromButton(currentlyDark ? 'light' : 'dark', toggleBtn);
      });
    }
  }

  window.QQ.theme = {
    init: init,
    initScrollDarkTrigger: initScrollDarkTrigger,
    setAutoDark: setAutoDark
  };
})();
