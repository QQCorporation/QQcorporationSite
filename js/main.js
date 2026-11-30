/* ==========================================================================
   QQCorporation — Main Orchestrator
   Lenis + GSAP ScrollTrigger + Button-Unpack Menu Pod + Request Form
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  function initLenisAndScrollTrigger() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    if (!reducedMotion && typeof window.Lenis !== 'undefined') {
      const lenis = new window.Lenis({
        duration: 1.15,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        touchMultiplier: 1.4
      });

      window.QQ.lenis = lenis;

      if (typeof window.ScrollTrigger !== 'undefined') {
        lenis.on('scroll', window.ScrollTrigger.update);
      }

      if (typeof window.gsap !== 'undefined' && window.gsap.ticker) {
        window.gsap.ticker.add(function (time) {
          lenis.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        (function raf(time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        })(0);
      }
    }
  }

  function initScrollReveals() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    document.querySelectorAll('.js-scroll-reveal').forEach(function (el) {
      window.gsap.from(el, {
        y: 34,
        opacity: 0,
        duration: 0.88,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 87%',
          once: true
        }
      });
    });

    document.querySelectorAll('.js-project-card').forEach(function (card, idx) {
      window.gsap.from(card, {
        y: 48,
        opacity: 0,
        duration: 0.92,
        delay: (idx % 2) * 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          once: true
        }
      });
    });
  }

  function initUnpackingMenu() {
    const openBtn = document.getElementById('menu-open-btn');
    const btnLabel = document.getElementById('menu-btn-label');
    const pod = document.getElementById('menu-pod');
    const backdrop = document.getElementById('drawer-backdrop');
    if (!openBtn || !pod) return;

    let open = false;

    function computeClosedClip() {
      const btnRect = openBtn.getBoundingClientRect();
      const podRect = pod.getBoundingClientRect();
      if (!podRect.width || !podRect.height) return;

      const top = Math.max(0, btnRect.top - podRect.top);
      const right = Math.max(0, podRect.right - btnRect.right);
      const bottom = Math.max(0, podRect.bottom - btnRect.bottom);
      const left = Math.max(0, btnRect.left - podRect.left);

      return 'inset(' + top.toFixed(1) + 'px ' + right.toFixed(1) + 'px ' +
        bottom.toFixed(1) + 'px ' + left.toFixed(1) + 'px round 2px)';
    }

    function updateButtonText() {
      if (!btnLabel) return;
      const key = open ? 'nav.close' : 'nav.menu';
      btnLabel.setAttribute('data-i18n', key);
      if (window.QQ.i18n) {
        btnLabel.textContent = window.QQ.i18n.t(key);
      }
    }

    function setOpen(state) {
      open = Boolean(state);
      openBtn.setAttribute('aria-expanded', String(open));
      pod.setAttribute('aria-hidden', String(!open));
      updateButtonText();

      if (open) {
        const closedClip = computeClosedClip();
        if (closedClip && !pod.classList.contains('is-open')) {
          pod.style.transition = 'none';
          pod.style.clipPath = closedClip;
          void pod.offsetHeight;
          pod.style.transition = '';
        }
        pod.classList.add('is-open');
        pod.style.clipPath = 'inset(0px 0px 0px 0px round 4px)';
      } else {
        const closedClip = computeClosedClip();
        if (closedClip) pod.style.clipPath = closedClip;
        pod.classList.remove('is-open');
      }

      if (backdrop) {
        backdrop.classList.toggle('is-open', open);
        backdrop.setAttribute('aria-hidden', String(!open));
      }
    }

    openBtn.addEventListener('click', function () { setOpen(!open); });
    if (backdrop) backdrop.addEventListener('click', function () { setOpen(false); });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) setOpen(false);
    });

    document.querySelectorAll('[data-scroll-to]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        const selector = link.getAttribute('data-scroll-to');
        const target = selector ? document.querySelector(selector) : null;
        if (!target) return;
        e.preventDefault();
        setOpen(false);

        if (window.QQ.lenis) {
          window.QQ.lenis.scrollTo(target, { offset: 0, duration: 1.2 });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  function initRequestForm() {
    const form = document.getElementById('request-form');
    const successEl = document.getElementById('request-success');
    const ticketEl = document.getElementById('request-ticket');
    const resetBtn = document.getElementById('request-reset-btn');
    const submitBtn = document.getElementById('request-submit-btn');
    const submitLabel = document.getElementById('request-submit-label');
    const alertBox = document.getElementById('form-alert');
    const alertText = document.getElementById('form-alert-text');
    const copyBriefBtn = document.getElementById('copy-brief-btn');
    const chips = document.querySelectorAll('.scope-chip');
    if (!form) return;

    const tr = function (key, fallback) {
      return window.QQ.i18n ? window.QQ.i18n.t(key) : fallback;
    };

    let selectedScope = 'website';
    let lastBriefText = '';

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('is-selected'); });
        chip.classList.add('is-selected');
        selectedScope = chip.getAttribute('data-scope') || 'website';
      });
    });

    function setFieldError(inputEl, errId, msgKey) {
      const errEl = document.getElementById(errId);
      if (msgKey) {
        inputEl.setAttribute('aria-invalid', 'true');
        inputEl.classList.remove('is-shake');
        void inputEl.offsetWidth;
        inputEl.classList.add('is-shake');
        if (errEl) errEl.textContent = tr(msgKey, msgKey);
        return false;
      }
      inputEl.removeAttribute('aria-invalid');
      inputEl.classList.remove('is-shake');
      if (errEl) errEl.textContent = '';
      return true;
    }

    function hideAlert() {
      if (alertBox) alertBox.hidden = true;
    }

    ['name', 'contact', 'message'].forEach(function (fieldName) {
      const el = form.elements[fieldName];
      if (!el) return;
      el.addEventListener('input', function () {
        setFieldError(el, 'err-' + fieldName, '');
        hideAlert();
      });
    });

    const consentEl = form.elements.consent;
    if (consentEl) {
      consentEl.addEventListener('change', function () {
        setFieldError(consentEl, 'err-consent', '');
        hideAlert();
      });
    }

    if (copyBriefBtn) {
      copyBriefBtn.addEventListener('click', function () {
        if (!lastBriefText) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lastBriefText).catch(function () {});
        }
        copyBriefBtn.textContent = tr('form.briefCopied', 'COPIED');
        setTimeout(function () {
          copyBriefBtn.textContent = tr('form.copyBrief', 'COPY BRIEF');
        }, 2200);
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      hideAlert();

      const nameInput = form.elements.name;
      const contactInput = form.elements.contact;
      const msgInput = form.elements.message;
      const hpInput = form.elements.website;

      const nameVal = (nameInput.value || '').trim();
      const contactVal = (contactInput.value || '').trim();
      const msgVal = (msgInput.value || '').trim();
      const hasConsent = Boolean(consentEl && consentEl.checked);

      let firstInvalid = null;
      if (!nameVal || nameVal.length > 100) {
        setFieldError(nameInput, 'err-name', 'form.errName');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameInput, 'err-name', '');
      }

      if (!contactVal || contactVal.length > 120) {
        setFieldError(contactInput, 'err-contact', 'form.errContact');
        firstInvalid = firstInvalid || contactInput;
      } else {
        setFieldError(contactInput, 'err-contact', '');
      }

      if (msgVal.length < 5 || msgVal.length > 1500) {
        setFieldError(msgInput, 'err-message', 'form.errMessage');
        firstInvalid = firstInvalid || msgInput;
      } else {
        setFieldError(msgInput, 'err-message', '');
      }

      if (!hasConsent) {
        setFieldError(consentEl, 'err-consent', 'form.errConsent');
        firstInvalid = firstInvalid || consentEl;
      } else {
        setFieldError(consentEl, 'err-consent', '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const payload = {
        scope: selectedScope,
        name: nameVal,
        contact: contactVal,
        message: msgVal,
        consent: true,
        website: hpInput ? hpInput.value : ''
      };

      lastBriefText = 'QQCorporation Brief\nType: ' + selectedScope +
        '\nName: ' + nameVal + '\nContact: ' + contactVal + '\nTask: ' + msgVal;

      const endpoint = (window.QQ.CONFIG && window.QQ.CONFIG.formEndpoint) || 'send.php';
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = tr('form.sending', 'SENDING...');

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });

        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.indexOf('application/json') !== -1;
        const body = isJson ? await res.json() : null;

        if (res.ok && body && body.ok && body.ticket) {
          if (ticketEl) ticketEl.textContent = 'TICKET ' + body.ticket;
          form.classList.add('is-hidden');
          if (successEl) successEl.classList.add('is-visible');
        } else if (!isJson || res.status === 404 || res.status === 405) {
          // Honest fallback: static server without PHP execution
          if (alertText) alertText.textContent = tr('form.errNoBackend', 'PHP backend send.php is not active here.');
          if (alertBox) alertBox.hidden = false;
        } else {
          if (alertText) alertText.textContent = tr('form.errNetwork', 'Could not send request.');
          if (alertBox) alertBox.hidden = false;
        }
      } catch (_) {
        if (alertText) alertText.textContent = tr('form.errNetwork', 'Network error.');
        if (alertBox) alertBox.hidden = false;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = tr('form.submit', 'SEND REQUEST');
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        hideAlert();
        ['name', 'contact', 'message'].forEach(function (fieldName) {
          if (form.elements[fieldName]) setFieldError(form.elements[fieldName], 'err-' + fieldName, '');
        });
        if (consentEl) setFieldError(consentEl, 'err-consent', '');
        form.classList.remove('is-hidden');
        if (successEl) successEl.classList.remove('is-visible');
      });
    }
  }

  function bootstrap() {
    initLenisAndScrollTrigger();
    if (window.QQ.i18n) window.QQ.i18n.init();
    if (window.QQ.theme) {
      window.QQ.theme.init();
      window.QQ.theme.initScrollDarkTrigger();
    }
    if (window.QQ.liquidMascot) window.QQ.liquidMascot.init();
    if (window.QQ.cursor) window.QQ.cursor.init();
    if (window.QQ.doorEasterEgg) window.QQ.doorEasterEgg.init();
    if (window.QQ.powerFeatures) window.QQ.powerFeatures.init();

    initUnpackingMenu();
    initRequestForm();
    initScrollReveals();

    if (window.QQ.preloader) {
      window.QQ.preloader.play();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
