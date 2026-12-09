/* ==========================================================================
   QQCorporation — Click-to-Charge Laser Beam & Signal Rocket Launch
   Tap 5 times -> T-3..2..1 countdown -> Neon-Lime Laser + Rocket QQ-01 Lift!
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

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
      const speed = 40 + Math.random() * 110;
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

  function init() {
    const btn = document.getElementById('launcher-btn');
    const btnText = document.getElementById('launcher-btn-text');
    const statusEl = document.getElementById('launcher-status');
    const cells = Array.from(document.querySelectorAll('.launcher-cell'));
    const beam = document.getElementById('laser-beam');
    const flash = document.getElementById('laser-flash');
    const rocket = document.getElementById('launch-rocket');
    const toast = document.getElementById('launch-toast');

    if (!btn || !cells.length) return;

    const MAX_CHARGE = 5;
    let charge = 0;
    let locked = false;
    let decayTimer = null;

    function updateMeter() {
      cells.forEach(function (cell, idx) {
        cell.classList.toggle('is-charged', idx < charge);
      });
      if (statusEl && !locked) {
        const prefix = t('launcher.charge', 'CHARGE');
        statusEl.textContent = prefix + ' ' + charge + '/' + MAX_CHARGE;
        statusEl.classList.toggle('is-hot', charge >= 3);
      }
      if (btnText && !locked) {
        btnText.textContent = t('launcher.btn', 'TAP TO CHARGE');
      }
    }

    function resetDecay() {
      if (decayTimer) clearTimeout(decayTimer);
      if (charge > 0 && charge < MAX_CHARGE && !locked) {
        decayTimer = setTimeout(function () {
          if (!locked && charge > 0) {
            charge -= 1;
            updateMeter();
            resetDecay();
          }
        }, 4200);
      }
    }

    function fireLaserAndRocket() {
      const rect = btn.getBoundingClientRect();
      const originX = rect.left + rect.width * 0.5;
      const originY = rect.top + rect.height * 0.5;

      if (statusEl) {
        statusEl.textContent = t('launcher.firing', 'FIRING LASER...');
        statusEl.classList.add('is-hot');
      }

      spawnSparks(originX, originY, 22);

      if (beam) {
        beam.style.left = originX + 'px';
      }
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
          tl.set(rocket, { y: 0, opacity: 1, scale: 0.85 }, 0.04)
            .to(rocket, {
              y: -(window.innerHeight + 160),
              scale: 1.15,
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
        charge = 0;
        locked = false;
        btn.classList.remove('is-armed');
        updateMeter();
      }, 3200);
    }

    function startCountdown() {
      locked = true;
      if (decayTimer) clearTimeout(decayTimer);
      btn.classList.add('is-armed');

      let step = 3;
      function tickCountdown() {
        const cdLabel = t('launcher.countdown', 'LAUNCH IN T-') + step;
        if (statusEl) {
          statusEl.textContent = cdLabel;
          statusEl.classList.add('is-hot');
        }
        if (btnText) btnText.textContent = 'T-' + step + '...';

        if (typeof window.gsap !== 'undefined') {
          window.gsap.fromTo(btn, { x: -3 }, { x: 3, duration: 0.05, repeat: 5, yoyo: true, clearProps: 'x' });
        }

        if (step <= 1) {
          setTimeout(fireLaserAndRocket, 520);
        } else {
          step -= 1;
          setTimeout(tickCountdown, 560);
        }
      }

      tickCountdown();
    }

    btn.addEventListener('pointerdown', function () {
      if (!locked) btn.classList.add('is-kick');
    }, { passive: true });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      btn.addEventListener(ev, function () {
        btn.classList.remove('is-kick');
      }, { passive: true });
    });

    btn.addEventListener('click', function () {
      if (locked) return;

      charge = Math.min(MAX_CHARGE, charge + 1);
      btn.classList.add('is-kick');
      setTimeout(function () { btn.classList.remove('is-kick'); }, 130);

      const rect = btn.getBoundingClientRect();
      spawnSparks(rect.left + rect.width * 0.5, rect.top, 4 + charge * 2);
      updateMeter();

      if (charge >= MAX_CHARGE) {
        startCountdown();
      } else {
        resetDecay();
      }
    });

    updateMeter();
  }

  window.QQ.doorEasterEgg = { init: init };
})();
