/* ==========================================================================
   QQCorporation — Fast ~1s 6-Column Obsidian Shutter Preloader
   Plays once per browser session so repeat reloads / policy returns stay instant.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const SESSION_KEY = 'qq_preloaded';
  // Testing mode: play full preloader + hero motion on every reload (set false for production once-per-session)
  const PLAY_ON_EVERY_LOAD = true;

  function finishImmediately(preloader) {
    if (preloader) {
      preloader.classList.add('is-done');
      preloader.style.display = 'none';
    }
    if (window.QQ.lenis) window.QQ.lenis.start();
  }

  function play() {
    const preloader = document.getElementById('preloader');
    const counterEl = document.getElementById('preloader-counter');
    const barEl = document.getElementById('preloader-bar');
    const hudEl = document.getElementById('preloader-hud');
    const cols = document.querySelectorAll('.preloader__col');
    const heroLines = document.querySelectorAll('.js-hero-line');
    const heroCorps = document.querySelectorAll('.js-hero-corp');
    const heroReveals = document.querySelectorAll('.js-hero-reveal');
    const orbital = document.getElementById('qq-orbital-wrap');

    let alreadyPlayed = false;
    if (!PLAY_ON_EVERY_LOAD) {
      try {
        alreadyPlayed = sessionStorage.getItem(SESSION_KEY) === '1';
      } catch (_) {}
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!preloader || reducedMotion || alreadyPlayed || typeof window.gsap === 'undefined') {
      finishImmediately(preloader);
      if (!reducedMotion && window.QQ.heroMotion && typeof window.QQ.heroMotion.play === 'function') {
        requestAnimationFrame(function () {
          window.QQ.heroMotion.play();
        });
      }
      return;
    }

    if (!PLAY_ON_EVERY_LOAD) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch (_) {}
    }

    if (window.QQ.lenis) window.QQ.lenis.stop();

    if (window.QQ.heroMotion && typeof window.QQ.heroMotion.prepare === 'function') {
      window.QQ.heroMotion.prepare();
    } else {
      window.gsap.set(heroLines, { yPercent: 108 });
      window.gsap.set(heroCorps, { y: 32, opacity: 0 });
      window.gsap.set(heroReveals, { y: 14, opacity: 0 });
      if (orbital) window.gsap.set(orbital, { scale: 0.93, opacity: 0 });
    }

    const counter = { val: 0 };
    const tl = window.gsap.timeline({
      onComplete: function () {
        finishImmediately(preloader);
      }
    });

    // Crisp ~1.05s total shutter choreography -> triggers Hero Motion CAD Plotter
    tl.to(counter, {
      val: 100,
      duration: 0.42,
      ease: 'power2.out',
      onUpdate: function () {
        const pct = Math.round(counter.val);
        if (counterEl) counterEl.textContent = String(pct).padStart(2, '0') + '%';
        if (barEl) barEl.style.transform = 'scaleX(' + (counter.val / 100).toFixed(3) + ')';
      }
    })
      .to(hudEl, {
        y: -18,
        opacity: 0,
        duration: 0.2,
        ease: 'power3.out'
      }, '-=0.04')
      .to(cols, {
        scaleY: 0,
        duration: 0.46,
        stagger: { each: 0.032, from: 'center' },
        ease: 'power4.inOut'
      }, '-=0.08')
      .call(function () {
        if (window.QQ.heroMotion && typeof window.QQ.heroMotion.play === 'function') {
          window.QQ.heroMotion.play();
        }
      }, null, '-=0.08');

    setTimeout(function () {
      if (!preloader.classList.contains('is-done')) {
        finishImmediately(preloader);
      }
    }, 2400);
  }

  window.QQ.preloader = { play: play };
})();
