/* ==========================================================================
   QQCorporation — Kinetic Random Character-Swap Loop (eszterbial.com style)
   Splits display headings into masked character tracks and periodically
   slides 1-2 random glyphs horizontally.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let swapTimer = null;
  let charNodes = [];

  function splitElement(el) {
    const rawText = (el.dataset.rawText || el.textContent || '').trim();
    el.dataset.rawText = rawText;

    // Preserve accessibility while animating visual character spans
    el.setAttribute('aria-label', rawText);
    el.textContent = '';

    const frag = document.createDocumentFragment();
    const words = rawText.split(/\s+/);

    words.forEach(function (word, wIdx) {
      if (wIdx > 0) {
        const space = document.createElement('span');
        space.className = 'kinetic-space';
        space.setAttribute('aria-hidden', 'true');
        space.textContent = ' ';
        frag.appendChild(space);
      }

      const wordWrap = document.createElement('span');
      wordWrap.className = 'kinetic-word';
      wordWrap.setAttribute('aria-hidden', 'true');

      for (const ch of word) {
        const wrap = document.createElement('span');
        wrap.className = 'kinetic-char';

        const track = document.createElement('span');
        track.className = 'kinetic-char__track';
        track.textContent = ch;

        const clone = document.createElement('span');
        clone.className = 'kinetic-char__clone';
        clone.textContent = ch;

        if (typeof window.gsap !== 'undefined') {
          window.gsap.set(track, { xPercent: 0 });
          window.gsap.set(clone, { xPercent: -102 });
        } else {
          clone.style.transform = 'translateX(-102%)';
        }

        wrap.appendChild(track);
        wrap.appendChild(clone);
        wordWrap.appendChild(wrap);
        charNodes.push({ wrap: wrap, track: track, clone: clone, busy: false });
      }

      frag.appendChild(wordWrap);
    });

    el.appendChild(frag);
  }

  function animateChar(item) {
    if (!item || item.busy || typeof window.gsap === 'undefined') return;
    item.busy = true;

    const tl = window.gsap.timeline({
      onComplete: function () {
        window.gsap.set(item.track, { xPercent: 0 });
        window.gsap.set(item.clone, { xPercent: -102 });
        item.busy = false;
      }
    });

    tl.to(item.track, {
      xPercent: 102,
      duration: 0.58,
      ease: 'power3.inOut'
    }, 0)
      .to(item.clone, {
        xPercent: 0,
        duration: 0.58,
        ease: 'power3.inOut'
      }, 0);
  }

  function runRandomSwap() {
    if (reducedMotion || !charNodes.length || document.hidden) return;

    // Prefer visible elements inside viewport
    const visible = charNodes.filter(function (item) {
      if (item.busy) return false;
      const rect = item.wrap.getBoundingClientRect();
      return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    });

    const pool = visible.length ? visible : charNodes;
    const count = Math.random() > 0.45 ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      animateChar(pool[idx]);
    }
  }

  function rebuild() {
    if (swapTimer) {
      clearInterval(swapTimer);
      swapTimer = null;
    }
    if (typeof window.gsap !== 'undefined' && charNodes.length) {
      charNodes.forEach(function (item) {
        window.gsap.killTweensOf([item.track, item.clone]);
      });
    }
    charNodes = [];

    const targets = document.querySelectorAll('.js-kinetic');
    targets.forEach(function (el) {
      // Only read textContent if element is NOT already split into track+clone spans
      if (!el.querySelector('.kinetic-char')) {
        el.dataset.rawText = (el.textContent || '').trim();
      }
      if (!reducedMotion) {
        splitElement(el);
      } else if (el.dataset.rawText) {
        el.textContent = el.dataset.rawText;
      }
    });

    if (!reducedMotion && charNodes.length) {
      swapTimer = setInterval(runRandomSwap, 3400);
    }
  }

  window.QQ.kinetic = {
    init: rebuild,
    rebuild: rebuild
  };
})();
