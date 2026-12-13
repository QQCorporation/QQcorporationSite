/* ==========================================================================
   QQCorporation — Hidden Signal Rocket Easter Egg (Triggered via Ctrl+K / RMB)
   Launches neon-lime beam + QQ-01 rocket from bottom-center on demand.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  let busy = false;

  function t(key, fallback) {
    return window.QQ.i18n ? window.QQ.i18n.t(key) : fallback;
  }

  function spawnSparks(originX, originY, count) {
    const stage = document.getElementById('launch-stage');
    if (!stage || typeof window.gsap === 'undefined') return;

    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.className = 'launch-spark';
      spark.style.left = originX + 'px';
      spark.style.top = originY + 'px';
      stage.appendChild(spark);

      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 45 + Math.random() * 120;
      const dx = Math.cos(angle) * speed;
      const dy = Math.sin(angle) * speed;

      window.gsap.to(spark, {
        x: dx,
        y: dy,
        scale: 0,
        opacity: 0,
        duration: 0.45 + Math.random() * 0.3,
        ease: 'power2.out',
        onComplete: function () { spark.remove(); }
      });
    }
  }

  function fire() {
    if (busy) return;
    const beam = document.getElementById('laser-beam');
    const flash = document.getElementById('laser-flash');
    const rocket = document.getElementById('launch-rocket');
    const toast = document.getElementById('launch-toast');
    if (!beam && !rocket && !toast) return;

    busy = true;
    const originX = window.innerWidth * 0.5;
    const originY = window.innerHeight - 24;

    spawnSparks(originX, originY, 26);

    if (beam) beam.style.left = originX + 'px';
    if (rocket) {
      rocket.style.left = originX + 'px';
      rocket.style.top = (originY - 36) + 'px';
    }

    if (typeof window.gsap !== 'undefined') {
      const tl = window.gsap.timeline();

      if (beam) {
        tl.set(beam, { scaleY: 0, scaleX: 1, opacity: 1 })
          .to(beam, { scaleY: 1, scaleX: 2.2, duration: 0.22, ease: 'power4.out' }, 0)
          .to(beam, { scaleX: 0.3, opacity: 0, duration: 0.48, ease: 'power2.out' }, 0.28);
      }

      if (flash) {
        tl.to(flash, { opacity: 1, duration: 0.14, ease: 'power2.out' }, 0)
          .to(flash, { opacity: 0, duration: 0.65, ease: 'power2.out' }, 0.16);
      }

      if (rocket) {
        tl.set(rocket, { y: 0, opacity: 1, scale: 0.9 }, 0.04)
          .to(rocket, {
            y: -(window.innerHeight + 160),
            scale: 1.18,
            duration: 1.05,
            ease: 'power3.in'
          }, 0.08)
          .set(rocket, { opacity: 0, y: 0 });
      }
    }

    if (toast) {
      toast.textContent = t('launcher.sent', 'SIGNAL TRANSMITTED TO ORBIT ✓');
      toast.classList.add('is-visible');
    }

    setTimeout(function () {
      if (toast) toast.classList.remove('is-visible');
      busy = false;
    }, 3000);
  }

  window.QQ.doorEasterEgg = {
    init: function () {},
    fire: fire
  };
})();
