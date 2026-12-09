/* ==========================================================================
   QQCorporation — Hero Motion Graphics Choreography
   Hybrid Signature: Dimensional Fracture (#2) + CAD Compass Blueprint (#1)
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DECODE_GLYPHS = '/#_01X[]+*<>';
  let activeTimeline = null;
  let decodeRaf = null;

  function scrambleReveal(el, durationMs) {
    if (!el) return;
    if (decodeRaf) cancelAnimationFrame(decodeRaf);

    const target = (el.dataset.rawText || el.textContent || '').trim();
    if (!target) return;

    const chars = Array.from(target);
    const total = chars.length;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const locked = Math.floor(eased * total);

      let out = '';
      for (let i = 0; i < total; i++) {
        const ch = chars[i];
        if (ch === ' ' || ch === '\u00A0') {
          out += ch;
        } else if (i < locked) {
          out += ch;
        } else {
          out += DECODE_GLYPHS[(i + Math.floor(elapsed / 30)) % DECODE_GLYPHS.length];
        }
      }

      el.textContent = out;

      if (progress < 1) {
        decodeRaf = requestAnimationFrame(step);
      } else {
        el.textContent = target;
        el.dataset.rawText = target;
        decodeRaf = null;
        if (window.QQ.kinetic && typeof window.QQ.kinetic.rebuild === 'function') {
          window.QQ.kinetic.rebuild();
        }
      }
    }

    decodeRaf = requestAnimationFrame(step);
  }

  function getNodes() {
    const hero = document.getElementById('hero');
    if (!hero) return null;

    const lightCorp = hero.querySelector('.hero__center--light .hero__corp');
    const darkCorp = hero.querySelector('.hero__center--dark .hero__corp');

    return {
      hero: hero,
      crosses: Array.from(hero.querySelectorAll('.qq-frame__cross line')),
      hairlines: Array.from(hero.querySelectorAll('.qq-frame__hairline')),
      brackets: Array.from(hero.querySelectorAll('.qq-frame__bracket')),
      rings: Array.from(hero.querySelectorAll('.qq-mono__ring')),
      tails: Array.from(hero.querySelectorAll('.qq-mono__tail')),
      reticleInners: Array.from(hero.querySelectorAll('.qq-mono__reticle-inner')),
      riftCurtain: document.getElementById('hero-rift-curtain'),
      riftEdge: hero.querySelector('.hero__rift-edge'),
      riftTail: document.getElementById('hero-rift-tail'),
      orbital: document.getElementById('qq-orbital-wrap'),
      lightChars: lightCorp ? Array.from(lightCorp.querySelectorAll('.corp-ch')) : [],
      darkChars: darkCorp ? Array.from(darkCorp.querySelectorAll('.corp-ch')) : [],
      subBar: hero.querySelector('.hero__center--light .hero__subline-bar'),
      subtitle: hero.querySelector('.hero__center--light .hero__subtitle'),
      reveals: Array.from(hero.querySelectorAll('.js-hero-reveal'))
    };
  }

  function prepare() {
    if (reducedMotion || typeof window.gsap === 'undefined') return;
    const n = getNodes();
    if (!n) return;

    const gsap = window.gsap;

    // 1. Dimensional Rift (#2): jagged lime crack ready at top, dark half hidden behind seam
    if (n.riftEdge) {
      gsap.set(n.riftEdge, { clipPath: 'inset(0% 0% 100% 0%)', opacity: 1, x: 0 });
    }
    if (n.riftCurtain) {
      gsap.set(n.riftCurtain, { clipPath: 'inset(0% 54% 0% 0%)' });
    }
    if (n.riftTail) {
      gsap.set(n.riftTail, { opacity: 0, scaleY: 0.4 });
    }
    if (n.orbital) {
      gsap.set(n.orbital, { scale: 1.12, x: -30, opacity: 0 });
    }

    // 2. CAD Blueprint Frame + Compass-Drawn QQ (#1)
    gsap.set(n.crosses, { opacity: 0, scale: 0, transformOrigin: 'center center' });
    n.hairlines.forEach(function (line) {
      const len = typeof line.getTotalLength === 'function' ? line.getTotalLength() : 200;
      gsap.set(line, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
    });
    gsap.set(n.brackets, { opacity: 0, scale: 0.94, transformOrigin: 'center center' });

    n.rings.forEach(function (ring) {
      const len = typeof ring.getTotalLength === 'function' ? ring.getTotalLength() : 380;
      const cx = parseFloat(ring.getAttribute('cx')) || 124;
      const cy = parseFloat(ring.getAttribute('cy')) || 105;
      gsap.set(ring, {
        strokeDasharray: len,
        strokeDashoffset: len,
        rotation: -115,
        scale: 1,
        svgOrigin: cx + ' ' + cy,
        opacity: 1
      });
    });

    gsap.set(n.tails, {
      clipPath: 'inset(0% 100% 100% 0%)',
      x: -14,
      y: -18,
      opacity: 0
    });

    n.reticleInners.forEach(function (inner) {
      const cx = inner.getAttribute('data-cx') || '124';
      const cy = inner.getAttribute('data-cy') || '105';
      gsap.set(inner, {
        scale: 1.85,
        rotation: 120,
        opacity: 0,
        svgOrigin: cx + ' ' + cy
      });
    });

    // 3. CORPORATION Hybrid (#2 split recoil from seam + #1 CAD wireframe-to-solid fill)
    n.lightChars.forEach(function (ch, idx) {
      const darkCh = n.darkChars[idx];
      const pair = darkCh ? [ch, darkCh] : [ch];
      const isLeftSide = idx <= 3;
      const distFromSeam = isLeftSide ? (4 - idx) : (idx - 3);

      pair.forEach(function (el) {
        el.classList.remove('is-cad-flash');
        if (!el.classList.contains('corp-ch--outline')) {
          el.classList.add('is-cad-wire');
        }
      });

      gsap.set(pair, {
        opacity: 0,
        x: isLeftSide ? (22 + distFromSeam * 14) : -(24 + distFromSeam * 13),
        y: 0,
        skewX: isLeftSide ? 13 : -13
      });
    });

    // 4. Lime rule + subtitle + HUD rails
    if (n.subBar) gsap.set(n.subBar, { scaleX: 0, transformOrigin: 'left center' });
    if (n.subtitle) gsap.set(n.subtitle, { opacity: 0, y: 6 });
    gsap.set(n.reveals, { y: 12, opacity: 0 });
  }

  function play() {
    if (reducedMotion || typeof window.gsap === 'undefined') return;
    const n = getNodes();
    if (!n) return;

    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
    }

    prepare();

    const gsap = window.gsap;
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: function () {
        if (n.riftCurtain) gsap.set(n.riftCurtain, { clearProps: 'clipPath' });
        if (n.riftEdge) gsap.set(n.riftEdge, { clearProps: 'clipPath,x' });
        gsap.set(n.tails, { clearProps: 'clipPath,x,y' });
        activeTimeline = null;
        initTailScrollGlide();
      }
    });

    activeTimeline = tl;

    // 0.00s — Lightning jagged rift strikes top-to-bottom + short dimensional tremor
    if (n.riftEdge) {
      tl.to(n.riftEdge, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power4.inOut' }, 0.0)
        .to(n.riftEdge, { x: -4, duration: 0.035, ease: 'none' }, 0.3)
        .to(n.riftEdge, { x: 5, duration: 0.035, ease: 'none' }, 0.335)
        .to(n.riftEdge, { x: -2, duration: 0.035, ease: 'none' }, 0.37)
        .to(n.riftEdge, { x: 0, duration: 0.045, ease: 'none' }, 0.405);
    }

    // 0.16s — Obsidian dimension tears outward rightward from the fracture seam
    if (n.riftCurtain) {
      tl.to(n.riftCurtain, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.56,
        ease: 'expo.inOut'
      }, 0.16);
    }

    if (n.riftTail) {
      tl.to(n.riftTail, {
        opacity: 1,
        scaleY: 1,
        duration: 0.58,
        ease: 'power3.out'
      }, 0.44);
    }

    if (n.orbital) {
      tl.to(n.orbital, {
        scale: 1,
        x: 0,
        opacity: 1,
        duration: 0.62,
        ease: 'expo.out'
      }, 0.34);
    }

    // 0.08s — CAD frame crosses & perimeter rails plot around QQ
    tl.to(n.crosses, {
      opacity: 0.72,
      scale: 1,
      duration: 0.24,
      stagger: 0.025,
      ease: 'back.out(2.2)'
    }, 0.08);

    tl.to(n.hairlines, {
      strokeDashoffset: 0,
      duration: 0.48,
      stagger: 0.045,
      ease: 'power2.inOut'
    }, 0.12);

    tl.to(n.brackets, {
      opacity: 1,
      scale: 1,
      duration: 0.3,
      stagger: 0.07,
      ease: 'power3.out'
    }, 0.38);

    // 0.16s — Colossal QQ rings draw 360° like a precision drafting compass
    tl.to(n.rings, {
      strokeDashoffset: 0,
      rotation: 0,
      duration: 0.88,
      stagger: 0.14,
      ease: 'power2.inOut'
    }, 0.16);

    // 0.78s — Acid-Lime diagonal Q tails slice cleanly through the completed rings
    tl.to(n.tails, {
      clipPath: 'inset(0% 0% 0% 0%)',
      x: 0,
      y: 0,
      opacity: 1,
      duration: 0.32,
      stagger: 0.1,
      ease: 'power4.out'
    }, 0.78);

    // 0.76s — Dual optical reticles spin down and lock target focus inside QQ
    tl.to(n.reticleInners, {
      scale: 1,
      rotation: 0,
      opacity: 1,
      duration: 0.46,
      stagger: 0.09,
      ease: 'back.out(1.7)'
    }, 0.76);

    // 0.30s — CORPORATION erupts outward from the rift seam in wireframe, then cascades into solid fill!
    n.lightChars.forEach(function (ch, idx) {
      const darkCh = n.darkChars[idx];
      const pair = darkCh ? [ch, darkCh] : [ch];
      const distFromSeam = idx <= 3 ? (3 - idx) : (idx - 4);
      const tStart = 0.3 + distFromSeam * 0.042;

      tl.to(pair, {
        opacity: 1,
        x: 0,
        skewX: 0,
        duration: 0.46,
        ease: 'expo.out'
      }, tStart);

      if (!ch.classList.contains('corp-ch--outline')) {
        tl.call(function () {
          pair.forEach(function (el) {
            el.classList.remove('is-cad-wire');
            el.classList.add('is-cad-flash');
          });
          setTimeout(function () {
            pair.forEach(function (el) {
              el.classList.remove('is-cad-flash');
            });
          }, 160);
        }, null, 0.74 + distFromSeam * 0.05);
      }
    });

    // 0.84s — Acid-Lime bar shoots across + subtitle decodes + HUD rails settle
    if (n.subBar) {
      tl.to(n.subBar, { scaleX: 1, duration: 0.48, ease: 'expo.out' }, 0.84);
    }
    if (n.subtitle) {
      tl.to(n.subtitle, {
        opacity: 1,
        y: 0,
        duration: 0.28,
        ease: 'power2.out',
        onStart: function () { scrambleReveal(n.subtitle, 400); }
      }, 0.92);
    }
    tl.to(n.reveals, {
      y: 0,
      opacity: 1,
      duration: 0.48,
      stagger: 0.08,
      ease: 'power3.out'
    }, 0.88);
  }

  let scrollGlideInit = false;

  function initTailScrollGlide() {
    if (scrollGlideInit || reducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    const hero = document.getElementById('hero');
    const tail = document.getElementById('hero-rift-tail');
    if (!hero || !tail) return;
    scrollGlideInit = true;

    window.gsap.fromTo(
      tail,
      { scaleY: 1 },
      {
        scaleY: 0.35,
        ease: 'none',
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom 25%',
          scrub: 0.4
        }
      }
    );
  }

  // Alt+R replays hero motion on demand without conflicting with normal typing/navigation
  window.addEventListener('keydown', function (e) {
    if (!e.altKey || e.metaKey || e.ctrlKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
      e.preventDefault();
      play();
    }
  });

  window.QQ.heroMotion = {
    preset: 'hybrid-fracture-cad',
    prepare: prepare,
    play: play,
    replay: play
  };
})();
