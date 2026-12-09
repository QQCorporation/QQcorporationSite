/* ==========================================================================
   QQCorporation — Restrained Swiss-Editorial Scroll Motion
   Calm, physical, zero-gimmick, immediate readability at any scroll speed.
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  function revealGroup(gsap, els, opts) {
    const items = Array.from(els || []).filter(Boolean);
    if (!items.length) return;
    const o = opts || {};

    gsap.from(items, {
      y: o.y !== undefined ? o.y : 20,
      opacity: 0,
      duration: o.duration || 0.62,
      stagger: o.stagger || 0.06,
      ease: 'expo.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: o.trigger || items[0],
        start: o.start || 'top 92%',
        once: true
      }
    });
  }

  function initAbout(gsap) {
    const about = document.getElementById('about');
    if (!about) return;

    const sidebar = about.querySelector('.about__sidebar');
    if (sidebar) revealGroup(gsap, [sidebar], { y: 18, duration: 0.6 });

    const lead = about.querySelector('.about__lead');
    if (lead) {
      revealGroup(gsap, [lead], { y: 22, duration: 0.68 });
      // Subtle editorial marker sweep tied gently to scroll
      gsap.fromTo(
        lead,
        { '--mark-fill': '0%' },
        {
          '--mark-fill': '100%',
          ease: 'none',
          scrollTrigger: {
            trigger: lead,
            start: 'top 84%',
            end: 'top 50%',
            scrub: 0.35
          }
        }
      );
    }

    const capRows = about.querySelectorAll('.cap-row');
    if (capRows.length) {
      revealGroup(gsap, capRows, {
        trigger: about.querySelector('.cap-list') || capRows[0],
        y: 18,
        stagger: 0.075,
        duration: 0.58
      });
    }
  }

  function initProjects(gsap) {
    const projects = document.getElementById('projects');
    if (!projects) return;

    const headerEls = [
      projects.querySelector('.projects__heading-group'),
      projects.querySelector('.orbit-badge')
    ];
    revealGroup(gsap, headerEls, {
      trigger: projects.querySelector('.projects__header') || projects,
      y: 22,
      stagger: 0.08,
      duration: 0.65
    });

    // Subtle physical rotation on the GitHub star tied to scroll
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

    // Crisp, unified card reveal (no multi-stage lag) + subtle image depth parallax
    const cards = Array.from(projects.querySelectorAll('.project-card'));
    cards.forEach(function (card, idx) {
      gsap.from(card, {
        y: 28,
        opacity: 0,
        duration: 0.66,
        delay: (idx % 2) * 0.06,
        ease: 'expo.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: card,
          start: 'top 92%',
          once: true
        }
      });

      const img = card.querySelector('.project-card__img');
      if (img) {
        gsap.set(img, { scale: 1.08 });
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
  }

  function initProcess(gsap) {
    const process = document.getElementById('process');
    if (!process) return;

    const header = process.querySelector('.process__header');
    if (header) revealGroup(gsap, [header], { y: 18, duration: 0.6 });

    const grid = process.querySelector('.process__grid');
    const progressFill = document.getElementById('process-progress-fill');
    const steps = Array.from(process.querySelectorAll('.process-step'));

    if (steps.length) {
      revealGroup(gsap, steps, {
        trigger: grid || process,
        y: 20,
        stagger: 0.065,
        duration: 0.58
      });
    }

    if (grid && progressFill && steps.length) {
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
      duration: 0.65
    });

    const card = contact.querySelector('.request-card');
    if (card) {
      revealGroup(gsap, [card], {
        trigger: card,
        start: 'top 88%',
        y: 26,
        duration: 0.68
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

  window.QQ.scrollChoreography = { init: init };
})();
