/* ==========================================================================
   QQCorporation — Fast ~1s 6-Column Obsidian Shutter Preloader
   Plays once per browser session so repeat reloads / policy returns stay instant.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const SESSION_KEY = 'qq_preloaded';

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
    const heroReveals = document.querySelectorAll('.js-hero-reveal');
    const orbital = document.getElementById('qq-orbital-wrap');

    let alreadyPlayed = false;
    try {
      alreadyPlayed = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch (_) {}

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!preloader || reducedMotion || alreadyPlayed || typeof window.gsap === 'undefined') {
      finishImmediately(preloader);
      return;
    }

    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch (_) {}

    if (window.QQ.lenis) window.QQ.lenis.stop();

    window.gsap.set(heroLines, { yPercent: 108 });
    window.gsap.set(heroReveals, { y: 14, opacity: 0 });
    if (orbital) window.gsap.set(orbital, { scale: 0.93, opacity: 0 });

    const counter = { val: 0 };
    const tl = window.gsap.timeline({
      onComplete: function () {
        finishImmediately(preloader);
      }
    });

    // Crisp ~1.05s total shutter choreography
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
      .to(heroLines, {
        yPercent: 0,
        duration: 0.58,
        stagger: 0.055,
        ease: 'power3.out'
      }, '-=0.32')
      .to(orbital, {
        scale: 1,
        opacity: 1,
        duration: 0.62,
        ease: 'power3.out'
      }, '-=0.48')
      .to(heroReveals, {
        y: 0,
        opacity: 1,
        duration: 0.48,
        stagger: 0.06,
        ease: 'power3.out'
      }, '-=0.44');

    setTimeout(function () {
      if (!preloader.classList.contains('is-done')) {
        window.gsap.set([heroLines, heroReveals, orbital], { clearProps: 'transform,opacity' });
        finishImmediately(preloader);
      }
    }, 2400);
  }

  window.QQ.preloader = { play: play };
})();
