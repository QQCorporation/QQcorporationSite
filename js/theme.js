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

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, manualTheme);
      } catch (_) {}
    }

    syncThemeColorMeta();
  }

  function revealThemeFromButton(targetTheme, triggerEl) {
    const supportsVT = typeof document.startViewTransition === 'function';
    if (reducedMotion || !supportsVT || !triggerEl) {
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

    const transition = document.startViewTransition(function () {
      applyManualTheme(targetTheme, true);
    });

    transition.ready.then(function () {
      document.documentElement.animate(
        {
          clipPath: [
            'circle(0px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)',
            'circle(' + maxRadius.toFixed(1) + 'px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)'
          ]
        },
        {
          duration: 620,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    }).catch(function () {});
  }

  function setAutoDark(active) {
    if (manualTheme === 'dark') {
      autoDarkActive = false;
      root.classList.remove('is-auto-dark');
      return;
    }
    autoDarkActive = Boolean(active);
    root.classList.toggle('is-auto-dark', autoDarkActive);
    syncThemeColorMeta();
  }

  function initScrollDarkTrigger() {
    if (typeof window.ScrollTrigger === 'undefined') return;
    const marquee = document.getElementById('contact-marquee');
    if (!marquee) return;

    window.ScrollTrigger.create({
      trigger: marquee,
      start: 'top 62%',
      end: 'bottom top',
      onEnter: function () { setAutoDark(true); },
      onLeaveBack: function () { setAutoDark(false); }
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
