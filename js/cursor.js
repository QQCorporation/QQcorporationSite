/* ==========================================================================
   QQCorporation — Custom Multi-State Cursor (Desktop Fine-Pointer Only)
   Modes: default | link | project ("VIEW WORK") | flower (70px) | cta (146px)
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  function init() {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cursorEl = document.getElementById('custom-cursor');
    if (!canHover || reducedMotion || !cursorEl) return;

    document.body.classList.add('has-custom-cursor');

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let visible = false;
    let currentMode = 'default';

    function setMode(mode) {
      if (currentMode === mode) return;
      currentMode = mode;
      cursorEl.setAttribute('data-mode', mode);
    }

    window.addEventListener('pointermove', function (e) {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        curX = targetX;
        curY = targetY;
        visible = true;
        cursorEl.classList.add('is-visible');
      }

      const target = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      setMode(target ? target.getAttribute('data-cursor') || 'link' : 'default');
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      visible = false;
      cursorEl.classList.remove('is-visible');
    });

    function tick() {
      if (!visible) return;
      const dx = targetX - curX;
      const dy = targetY - curY;
      if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) return;
      // Slower silky lerp in giant CTA aura mode, snappier elsewhere
      const ease = currentMode === 'cta' ? 0.11 : 0.22;
      curX += dx * ease;
      curY += dy * ease;
      cursorEl.style.transform = 'translate3d(' + curX.toFixed(1) + 'px, ' + curY.toFixed(1) + 'px, 0) translate(-50%, -50%)';
    }

    if (typeof window.gsap !== 'undefined' && window.gsap.ticker) {
      window.gsap.ticker.add(tick);
    } else {
      (function loop() {
        tick();
        requestAnimationFrame(loop);
      })();
    }
    window.QQ.cursor.reset = function () {
      setMode('default');
    };
  }

  window.QQ.cursor = { init: init, reset: function () {} };
})();
