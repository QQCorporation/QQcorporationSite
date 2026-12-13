/* ==========================================================================
   QQCorporation — Restrained Swiss-Editorial Scroll Motion
   Typewriter manifest, mobile sticky card stack + shutter reveals,
   sequential vertical mobile timeline & desktop cascade.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  let leadTypedDone = false;
  let leadTypingRaf = null;
  let leadCaretTimer = null;
  let leadPreparedNodes = [];
  let leadCaretEl = null;

  function revealGroup(gsap, els, opts) {
    const items = Array.from(els || []).filter(Boolean);
    if (!items.length) return;
    const o = opts || {};

    gsap.from(items, {
      y: o.y !== undefined ? o.y : 18,
      x: o.x !== undefined ? o.x : 0,
      opacity: 0,
      duration: o.duration || 0.52,
      stagger: o.stagger || 0.06,
      ease: 'expo.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: o.trigger || items[0],
        start: o.start || 'top 90%',
        once: true
      }
    });
  }

  /* ---------- Typewriter Engine for .about__lead (Zero Layout Shift) ---------- */
  function wrapTextToChars(text, outChars) {
    const frag = document.createDocumentFragment();
    const parts = text.split(/(\s+)/);

    parts.forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        const sp = document.createElement('span');
        sp.className = 'tw-ch';
        sp.textContent = ' ';
        frag.appendChild(sp);
        outChars.push(sp);
        return;
      }

      const word = document.createElement('span');
      word.className = 'tw-word';
      for (const ch of part) {
        const span = document.createElement('span');
        span.className = 'tw-ch';
        span.textContent = ch;
        word.appendChild(span);
        outChars.push(span);
      }
      frag.appendChild(word);
    });

    return frag;
  }

  function prepareLeadTypewriter(lead) {
    if (!lead) return [];
    if (leadTypingRaf) {
      cancelAnimationFrame(leadTypingRaf);
      leadTypingRaf = null;
    }
    if (leadCaretTimer) {
      clearTimeout(leadCaretTimer);
      leadCaretTimer = null;
    }

    const chars = [];
    const childNodes = Array.from(lead.childNodes);
    const nextFrag = document.createDocumentFragment();

    childNodes.forEach(function (node) {
      if (node.nodeType === 3) {
        const clean = node.textContent.replace(/\s+/g, ' ');
        if (clean) nextFrag.appendChild(wrapTextToChars(clean, chars));
      } else if (node.nodeType === 1) {
        if (node.classList && node.classList.contains('tw-caret')) return;
        const clone = document.createElement(node.tagName.toLowerCase());
        if (node.className) clone.className = node.className;
        const clean = (node.textContent || '').replace(/\s+/g, ' ');
        if (clean) clone.appendChild(wrapTextToChars(clean, chars));
        nextFrag.appendChild(clone);
      }
    });

    lead.textContent = '';
    lead.appendChild(nextFrag);

    const caret = document.createElement('span');
    caret.className = 'tw-caret';
    caret.setAttribute('aria-hidden', 'true');
    lead.appendChild(caret);

    leadCaretEl = caret;
    leadPreparedNodes = chars;

    if (leadTypedDone) {
      lead.classList.remove('is-tw-ready');
      lead.classList.add('is-mark-lit');
      lead.style.setProperty('--mark-fill', '100%');
      chars.forEach(function (c) { c.classList.add('is-typed'); });
      caret.classList.remove('is-active', 'is-blinking');
    } else {
      lead.classList.add('is-tw-ready');
      lead.classList.remove('is-mark-lit');
      lead.style.setProperty('--mark-fill', '0%');
    }

    return chars;
  }

  function measureCaretPositions(lead, chars, caret) {
    const leadRect = lead.getBoundingClientRect();
    const caretH = (caret && caret.offsetHeight) || 24;
    const maxW = Math.max(0, leadRect.width - 3);
    const positions = new Array(chars.length);

    for (let i = 0; i < chars.length; i++) {
      const r = chars[i].getBoundingClientRect();
      const x = Math.min(maxW, Math.max(0, r.right - leadRect.left + 2));
      const y = Math.max(0, r.top - leadRect.top + (r.height - caretH) * 0.5);
      positions[i] = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0)';
    }
    return positions;
  }

  function playLeadTypewriter(gsap, lead) {
    if (!lead || leadTypedDone) return;
    const chars = leadPreparedNodes.length ? leadPreparedNodes : prepareLeadTypewriter(lead);
    if (!chars.length) return;

    const caret = leadCaretEl;
    // Measure all glyph positions ONCE upfront to avoid layout thrashing during rAF
    const caretPositions = caret ? measureCaretPositions(lead, chars, caret) : null;
    if (caret && caretPositions && caretPositions.length) {
      caret.classList.add('is-active');
      caret.classList.remove('is-blinking');
      caret.style.transform = caretPositions[0];
    }

    // Build natural per-character timestamps (~1.15s total, slight pause on punctuation)
    const schedule = [];
    let acc = 0;
    for (let i = 0; i < chars.length; i++) {
      const t = chars[i].textContent || '';
      schedule.push(acc);
      if (t === '—' || t === ',' || t === '.') acc += 52;
      else if (t === ' ') acc += 6;
      else acc += 12;
    }

    const totalMs = Math.max(acc, 650);
    const scaleFactor = totalMs > 1250 ? 1250 / totalMs : 1;
    const startTs = performance.now();
    let revealed = 0;
    let markTriggered = false;

    function triggerMarkSweep() {
      if (markTriggered) return;
      markTriggered = true;
      lead.classList.add('is-mark-lit');
      gsap.to(lead, {
        '--mark-fill': '100%',
        duration: 0.52,
        ease: 'expo.out'
      });
    }

    function step(now) {
      const elapsed = now - startTs;
      let lastIdx = -1;

      while (revealed < chars.length && elapsed >= schedule[revealed] * scaleFactor) {
        const ch = chars[revealed];
        ch.classList.add('is-typed');
        lastIdx = revealed;
        if (!markTriggered && ch.closest && ch.closest('mark')) {
          triggerMarkSweep();
        }
        revealed++;
      }

      if (lastIdx >= 0 && caret && caretPositions) {
        caret.style.transform = caretPositions[lastIdx];
      }

      if (revealed < chars.length) {
        leadTypingRaf = requestAnimationFrame(step);
      } else {
        leadTypingRaf = null;
        leadTypedDone = true;
        triggerMarkSweep();
        if (caret && caretPositions && caretPositions.length) {
          caret.style.transform = caretPositions[caretPositions.length - 1];
          caret.classList.add('is-blinking');
          leadCaretTimer = setTimeout(function () {
            caret.classList.remove('is-active', 'is-blinking');
          }, 950);
        }
      }
    }

    leadTypingRaf = requestAnimationFrame(step);
  }

  function refreshLeadTypewriter() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lead = document.querySelector('#about .about__lead');
    if (!lead || reducedMotion) return;
    prepareLeadTypewriter(lead);
  }

  function initAbout(gsap) {
    const about = document.getElementById('about');
    if (!about) return;

    const sidebar = about.querySelector('.about__sidebar');
    if (sidebar) revealGroup(gsap, [sidebar], { y: 20, duration: 0.6 });

    const mobileEyebrow = about.querySelector('.about__mobile-eyebrow');
    if (mobileEyebrow) revealGroup(gsap, [mobileEyebrow], { y: 12, duration: 0.45 });

    const lead = about.querySelector('.about__lead');
    if (lead) {
      prepareLeadTypewriter(lead);
      window.ScrollTrigger.create({
        trigger: lead,
        start: 'top 84%',
        once: true,
        onEnter: function () {
          playLeadTypewriter(gsap, lead);
        }
      });
    }

    const capRows = Array.from(about.querySelectorAll('.cap-row'));
    if (capRows.length) {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 769px)', function () {
        revealGroup(gsap, capRows, {
          trigger: about.querySelector('.cap-list') || capRows[0],
          y: 20,
          stagger: 0.09,
          duration: 0.58
        });
      });
      mm.add('(max-width: 768px)', function () {
        capRows.forEach(function (row) {
          gsap.from(row, {
            y: 26,
            opacity: 0,
            duration: 0.55,
            ease: 'expo.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: row,
              start: 'top 88%',
              once: true
            }
          });
        });
      });
    }
  }

  function initProjects(gsap) {
    const projects = document.getElementById('projects');
    if (!projects) return;

    const headerEls = [
      projects.querySelector('.projects__heading-group'),
      projects.querySelector('.orbit-badge'),
      projects.querySelector('.projects__mobile-gh')
    ];
    revealGroup(gsap, headerEls, {
      trigger: projects.querySelector('.projects__header') || projects,
      y: 22,
      stagger: 0.08,
      duration: 0.62
    });

    const star = projects.querySelector('.orbit-badge__star');
    if (star) {
      gsap.to(star, {
        rotation: 180,
        ease: 'none',
        scrollTrigger: {
          trigger: projects,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.5
        }
      });
    }

    const cards = Array.from(projects.querySelectorAll('.project-card'));
    const mm = gsap.matchMedia();

    // Desktop: directional kinetic entrance + vertical shutter clip + subtle parallax
    mm.add('(min-width: 769px)', function () {
      cards.forEach(function (card, idx) {
        const isFeatured = card.classList.contains('project-card--featured');
        const media = card.querySelector('.project-card__media');
        const img = card.querySelector('.project-card__img');
        const tags = Array.from(card.querySelectorAll('.stack-tag'));

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            once: true
          }
        });

        tl.from(card, {
          y: 54,
          x: isFeatured ? 0 : (idx % 2 === 0 ? -20 : 20),
          scale: 0.965,
          opacity: 0,
          duration: 0.74,
          ease: 'expo.out',
          clearProps: 'transform'
        }, 0);

        if (media) {
          tl.fromTo(
            media,
            { clipPath: 'inset(14% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.78,
              ease: 'expo.out',
              clearProps: 'clipPath'
            },
            0.06
          );
        }

        if (tags.length) {
          tl.from(tags, {
            y: 10,
            opacity: 0,
            duration: 0.36,
            stagger: 0.045,
            ease: 'power3.out',
            clearProps: 'transform'
          }, 0.24);
        }

        if (img) {
          gsap.set(img, { scale: 1.09 });
          gsap.fromTo(
            img,
            { yPercent: -3.5 },
            {
              yPercent: 3.5,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
              }
            }
          );
        }
      });
    });

    // Mobile: springy shutter fly-in + Sticky Card Stack depth recession
    mm.add('(max-width: 768px)', function () {
      cards.forEach(function (card, idx) {
        const media = card.querySelector('.project-card__media');
        const img = card.querySelector('.project-card__img');
        const tags = Array.from(card.querySelectorAll('.stack-tag'));

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 92%',
            once: true
          }
        });

        tl.from(card, {
          y: 48,
          scale: 0.96,
          opacity: 0,
          duration: 0.64,
          ease: 'expo.out',
          clearProps: 'opacity'
        }, 0);

        if (media) {
          tl.fromTo(
            media,
            { clipPath: 'inset(12% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.68,
              ease: 'expo.out',
              clearProps: 'clipPath'
            },
            0.05
          );
        }

        if (img) {
          tl.fromTo(
            img,
            { scale: 1.12 },
            {
              scale: 1,
              duration: 0.72,
              ease: 'expo.out',
              clearProps: 'transform'
            },
            0.05
          );
        }

        if (tags.length) {
          tl.from(tags, {
            y: 8,
            opacity: 0,
            duration: 0.34,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'transform'
          }, 0.2);
        }

        // Recede current sticky card smoothly via GPU-only transform (no filter repaint!)
        const nextCard = cards[idx + 1];
        if (nextCard) {
          gsap.fromTo(
            card,
            { scale: 1 },
            {
              scale: 0.95,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: nextCard,
                start: 'top 84%',
                end: 'top 22%',
                scrub: true
              }
            }
          );
        }
      });
    });

    const ossStrip = projects.querySelector('.projects__oss-strip');
    if (ossStrip) {
      revealGroup(gsap, [ossStrip], { y: 20, duration: 0.55 });
    }
  }

  function initProcess(gsap) {
    const process = document.getElementById('process');
    if (!process) return;

    const header = process.querySelector('.process__header');
    if (header) revealGroup(gsap, [header], { y: 18, duration: 0.58 });

    const grid = process.querySelector('.process__grid');
    const progressFill = document.getElementById('process-progress-fill');
    const steps = Array.from(process.querySelectorAll('.process-step'));
    if (!steps.length) return;

    const mm = gsap.matchMedia();

    // Desktop: crisp left-to-right sequential cascade + horizontal progress rail
    mm.add('(min-width: 769px)', function () {
      gsap.from(steps, {
        y: 30,
        opacity: 0,
        duration: 0.62,
        stagger: 0.14,
        ease: 'expo.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: grid || process,
          start: 'top 84%',
          once: true
        }
      });

      if (grid && progressFill) {
        window.ScrollTrigger.create({
          trigger: grid,
          start: 'top 78%',
          end: 'bottom 58%',
          scrub: 0.3,
          onUpdate: function (self) {
            const p = self.progress;
            progressFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
            const activeCount = p <= 0.03 ? 0 : Math.min(steps.length, Math.ceil(p * steps.length));
            steps.forEach(function (step, i) {
              step.classList.toggle('is-step-active', i < activeCount);
            });
          }
        });
      }
    });

    // Mobile: individual one-by-one card entrance + vertical scroll-driven timeline rail
    mm.add('(max-width: 768px)', function () {
      steps.forEach(function (step) {
        gsap.from(step, {
          x: 22,
          y: 16,
          opacity: 0,
          duration: 0.56,
          ease: 'expo.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: step,
            start: 'top 86%',
            once: true
          }
        });

        window.ScrollTrigger.create({
          trigger: step,
          start: 'top 74%',
          end: 'bottom 20%',
          onEnter: function () { step.classList.add('is-step-active'); },
          onLeaveBack: function () { step.classList.remove('is-step-active'); }
        });
      });

      if (grid && progressFill) {
        window.ScrollTrigger.create({
          trigger: grid,
          start: 'top 74%',
          end: 'bottom 68%',
          scrub: 0.25,
          onUpdate: function (self) {
            progressFill.style.transform = 'scaleY(' + self.progress.toFixed(4) + ')';
          }
        });
      }
    });
  }

  function initContact(gsap) {
    const contact = document.getElementById('contact');
    if (!contact) return;

    const infoItems = [
      contact.querySelector('.contact__info-col .lime-chip'),
      contact.querySelector('.contact__headline'),
      contact.querySelector('.contact__lead'),
      contact.querySelector('.contact__meta-list'),
      contact.querySelector('.contact__quick')
    ];

    revealGroup(gsap, infoItems, {
      trigger: contact,
      start: 'top 86%',
      y: 22,
      stagger: 0.06,
      duration: 0.62
    });

    const card = contact.querySelector('.request-card');
    if (card) {
      revealGroup(gsap, [card], {
        trigger: card,
        start: 'top 88%',
        y: 26,
        duration: 0.65
      });
    }
  }

  function init() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    initAbout(gsap);
    initProjects(gsap);
    initProcess(gsap);
    initContact(gsap);
  }

  window.QQ.scrollChoreography = {
    init: init,
    refreshLeadTypewriter: refreshLeadTypewriter
  };
})();
