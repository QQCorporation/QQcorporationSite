/* ==========================================================================
   QQCorporation — Live Liquid Orbital QQ Monogram + Pointer Telemetry
   Organic harmonic wave morphing + mouse velocity fluid wake + live coords
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function buildClosedLiquidLoop(cx, cy, rx, ry, segments, time, phase, amp, wake) {
    const pts = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const w1 = Math.sin(angle * 3 + time * 1.4 + phase) * amp;
      const w2 = Math.cos(angle * 5 - time * 1.05 + phase * 1.6) * (amp * 0.55);

      let x = cx + Math.cos(angle) * (rx + w1 + w2);
      let y = cy + Math.sin(angle) * (ry + w1 * 0.85 - w2);

      if (wake.energy > 0.02) {
        const dist = Math.hypot(x - wake.x, y - wake.y) || 1;
        const inf = Math.max(0, 1 - dist / 220);
        const f = inf * inf;
        x += wake.vx * f * 1.4;
        y += wake.vy * f * 1.4;
      }

      pts.push({ x: x, y: y });
    }

    let d = '';
    for (let i = 0; i < segments; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % segments];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      if (i === 0) {
        const prev = pts[segments - 1];
        d += 'M ' + ((prev.x + p0.x) * 0.5).toFixed(1) + ' ' + ((prev.y + p0.y) * 0.5).toFixed(1) + ' ';
      }
      d += 'Q ' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ';
    }
    return d + 'Z';
  }

  function buildLiquidTail(p0, p1, time, phase, wake) {
    const pts = [p0, p1].map(function (p, i) {
      let x = p.x + Math.sin(time * 1.5 + i + phase) * 2.4;
      let y = p.y + Math.cos(time * 1.3 + i + phase) * 2.4;
      if (wake.energy > 0.02) {
        const dist = Math.hypot(x - wake.x, y - wake.y) || 1;
        const inf = Math.max(0, 1 - dist / 210);
        x += wake.vx * inf * inf * 1.25;
        y += wake.vy * inf * inf * 1.25;
      }
      return { x: x, y: y };
    });
    const mx = (pts[0].x + pts[1].x) * 0.5 + Math.sin(time * 1.4 + phase) * 3;
    const my = (pts[0].y + pts[1].y) * 0.5 + Math.cos(time * 1.2 + phase) * 3;
    return 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1) +
      ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + pts[1].x.toFixed(1) + ' ' + pts[1].y.toFixed(1);
  }

  function setCrosshair(cx, cy, lineX, lineY, core) {
    if (lineX) {
      lineX.setAttribute('x1', (cx - 26).toFixed(1));
      lineX.setAttribute('x2', (cx + 26).toFixed(1));
      lineX.setAttribute('y1', cy.toFixed(1));
      lineX.setAttribute('y2', cy.toFixed(1));
    }
    if (lineY) {
      lineY.setAttribute('x1', cx.toFixed(1));
      lineY.setAttribute('x2', cx.toFixed(1));
      lineY.setAttribute('y1', (cy - 26).toFixed(1));
      lineY.setAttribute('y2', (cy + 26).toFixed(1));
    }
    if (core) {
      core.setAttribute('cx', cx.toFixed(1));
      core.setAttribute('cy', cy.toFixed(1));
    }
  }

  function init() {
    const svg = document.getElementById('qq-orbital');
    const outerOrbit = document.getElementById('qq-orbit-outer');
    const ringLeft = document.getElementById('qq-ring-left');
    const tailLeft = document.getElementById('qq-tail-left');
    const ringRight = document.getElementById('qq-ring-right');
    const tailRight = document.getElementById('qq-tail-right');
    const crossLX = document.getElementById('qq-cross-lx');
    const crossLY = document.getElementById('qq-cross-ly');
    const coreL = document.getElementById('qq-core-left');
    const crossRX = document.getElementById('qq-cross-rx');
    const crossRY = document.getElementById('qq-cross-ry');
    const coreR = document.getElementById('qq-core-right');
    const monoReticleL = document.getElementById('qq-mono-reticle-l');
    const monoReticleR = document.getElementById('qq-mono-reticle-r');
    const coordsEl = document.getElementById('pointer-coords');

    if (!svg || !ringLeft || !ringRight) return;

    const wake = { x: 320, y: 240, vx: 0, vy: 0, energy: 0 };
    const gaze = { nx: 0, ny: 0, cx: 0, cy: 0 };
    let lastLocalX = 320;
    let lastLocalY = 240;
    let isVisible = true;
    let t = 0;

    function renderFrame(timeVal) {
      if (outerOrbit) {
        outerOrbit.setAttribute('d', buildClosedLiquidLoop(320, 240, 278, 198, 28, timeVal * 0.65, 1.1, 4.5, wake));
      }
      ringLeft.setAttribute('d', buildClosedLiquidLoop(208, 240, 102, 102, 22, timeVal, 0, 3.6, wake));
      ringRight.setAttribute('d', buildClosedLiquidLoop(432, 240, 102, 102, 22, timeVal, 2.3, 3.6, wake));
      if (tailLeft) {
        tailLeft.setAttribute('d', buildLiquidTail({ x: 268, y: 300 }, { x: 326, y: 358 }, timeVal, 0.7, wake));
      }
      if (tailRight) {
        tailRight.setAttribute('d', buildLiquidTail({ x: 492, y: 300 }, { x: 550, y: 358 }, timeVal, 2.9, wake));
      }

      gaze.cx += (gaze.nx - gaze.cx) * 0.09;
      gaze.cy += (gaze.ny - gaze.cy) * 0.09;

      setCrosshair(208 + gaze.cx * 28, 240 + gaze.cy * 24, crossLX, crossLY, coreL);
      setCrosshair(432 + gaze.cx * 28, 240 + gaze.cy * 24, crossRX, crossRY, coreR);

      if (monoReticleL && monoReticleR) {
        const mx = (gaze.cx * 11).toFixed(2);
        const my = (gaze.cy * 9).toFixed(2);
        const tr = 'translate(' + mx + ' ' + my + ')';
        monoReticleL.setAttribute('transform', tr);
        monoReticleR.setAttribute('transform', tr);
      }

      wake.vx *= 0.9;
      wake.vy *= 0.9;
      wake.energy = Math.hypot(wake.vx, wake.vy);
    }

    renderFrame(0);
    if (reducedMotion) return;

    const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const orbitalWrap = document.getElementById('qq-orbital-wrap');
    let isMobileViewport = window.innerWidth <= 768;
    let cachedRect = null;

    function refreshRect() {
      isMobileViewport = window.innerWidth <= 768;
      cachedRect = (!isMobileViewport && svg) ? svg.getBoundingClientRect() : null;
    }

    window.addEventListener('resize', refreshRect, { passive: true });
    refreshRect();

    if (supportsFinePointer) {
      window.addEventListener('pointermove', function (e) {
        if (isMobileViewport) return;
        if (coordsEl) {
          coordsEl.textContent = 'PTR X:' + String(Math.round(e.clientX)).padStart(4, '0') +
            ' Y:' + String(Math.round(e.clientY)).padStart(4, '0');
        }
        if (!isVisible) return;
        const rect = cachedRect || svg.getBoundingClientRect();
        cachedRect = rect;
        if (!rect.width || !rect.height) return;

        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + rect.height * 0.5;
        gaze.nx = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth * 0.45)));
        gaze.ny = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight * 0.45)));

        const localX = ((e.clientX - rect.left) / rect.width) * 640;
        const localY = ((e.clientY - rect.top) / rect.height) * 480;

        if (localX > -80 && localX < 720 && localY > -80 && localY < 560) {
          const dvx = Math.max(-38, Math.min(38, (localX - lastLocalX) * 0.85));
          const dvy = Math.max(-38, Math.min(38, (localY - lastLocalY) * 0.85));
          wake.x = localX;
          wake.y = localY;
          wake.vx = wake.vx * 0.5 + dvx * 0.5;
          wake.vy = wake.vy * 0.5 + dvy * 0.5;
          wake.energy = Math.hypot(wake.vx, wake.vy);
        }

        lastLocalX = localX;
        lastLocalY = localY;
      }, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        new IntersectionObserver(function (entries) {
          isVisible = entries[0].isIntersecting;
          if (isVisible) refreshRect();
        }, { threshold: 0.01 }).observe(heroEl);
      }
    }

    let frameAccum = 0;

    function tick(_, deltaTime) {
      if (!isVisible || isMobileViewport || (orbitalWrap && orbitalWrap.offsetParent === null)) return;
      const dt = Math.min(deltaTime || 16.6, 50) * 0.001;
      t += dt;
      // Cap organic background SVG morph at ~30fps — identical fluidity, half the CPU/DOM cost
      frameAccum += dt;
      if (frameAccum < 0.032) return;
      frameAccum = 0;
      renderFrame(t);
    }

    if (typeof window.gsap !== 'undefined' && window.gsap.ticker) {
      window.gsap.ticker.add(tick);
    } else {
      let prev = performance.now();
      (function loop(now) {
        tick(0, now - prev);
        prev = now;
        requestAnimationFrame(loop);
      })(prev);
    }
  }

  window.QQ.liquidMascot = { init: init };
})();
