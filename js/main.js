/* ==========================================================================
   QQCorporation — Main Orchestrator
   Lenis + GSAP ScrollTrigger + Button-Unpack Menu Pod + Request Form
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  function initLenisAndScrollTrigger() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const isNarrowViewport = window.innerWidth <= 768;

    if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.config({ ignoreMobileResize: true });
    }

    // Use native 60-120Hz browser scroll on touch & mobile viewports; smooth Lenis on desktop
    if (!reducedMotion && !isCoarsePointer && !isNarrowViewport && typeof window.Lenis !== 'undefined') {
      const lenis = new window.Lenis({
        duration: 0.9,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true,
        touchMultiplier: 1.2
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
    if (window.QQ.scrollChoreography && typeof window.QQ.scrollChoreography.init === 'function') {
      window.QQ.scrollChoreography.init();
      return;
    }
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
  }

  function initUnpackingMenu() {
    const openBtn = document.getElementById('menu-open-btn');
    const btnLabel = document.getElementById('menu-btn-label');
    const pod = document.getElementById('menu-pod');
    const backdrop = document.getElementById('drawer-backdrop');
    if (!openBtn || !pod) return;

    let open = false;
    let menuDecodeToken = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const MENU_GLYPHS = '/#_01X[]+*<>';
    const menuMetaEl = pod.querySelector('.menu-pod__meta');
    const menuLinks = Array.from(pod.querySelectorAll('.menu-pod__link'));
    const menuFootLinks = Array.from(pod.querySelectorAll('.menu-pod__foot a'));

    function resolveNodeText(el) {
      if (!el) return '';
      const key = el.getAttribute('data-i18n');
      if (key && window.QQ.i18n && typeof window.QQ.i18n.t === 'function') {
        const translated = window.QQ.i18n.t(key);
        if (translated && translated !== key) {
          el.dataset.menuRaw = translated;
          return translated;
        }
      }
      if (!el.dataset.menuRaw) {
        el.dataset.menuRaw = (el.textContent || '').trim();
      }
      return el.dataset.menuRaw;
    }

    function decodeTextNode(el, durationMs, delayMs, token) {
      if (!el || reducedMotion) return;
      const target = resolveNodeText(el);
      if (!target) return;
      const chars = Array.from(target);
      const total = chars.length;

      function startAnim() {
        if (token !== menuDecodeToken) return;
        const t0 = performance.now();
        function frame(now) {
          if (token !== menuDecodeToken) {
            el.textContent = target;
            return;
          }
          const elapsed = now - t0;
          const progress = Math.min(1, elapsed / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          const locked = Math.floor(eased * total);

          let out = '';
          for (let i = 0; i < total; i++) {
            const ch = chars[i];
            if (ch === ' ' || ch === '\u00A0' || ch === '/' || ch === '↗') {
              out += ch;
            } else if (i < locked) {
              out += ch;
            } else {
              out += MENU_GLYPHS[(i + Math.floor(elapsed / 28)) % MENU_GLYPHS.length];
            }
          }
          el.textContent = out;

          if (progress < 1) {
            requestAnimationFrame(frame);
          } else {
            el.textContent = target;
          }
        }
        requestAnimationFrame(frame);
      }

      if (delayMs > 0) {
        setTimeout(startAnim, delayMs);
      } else {
        startAnim();
      }
    }

    function playMenuDecode() {
      if (reducedMotion) return;
      const token = ++menuDecodeToken;
      if (menuMetaEl) decodeTextNode(menuMetaEl, 280, 40, token);
      menuLinks.forEach(function (link, idx) {
        const label = link.querySelector('.menu-pod__label');
        const num = link.querySelector('.menu-pod__num');
        if (label) decodeTextNode(label, 340, 75 + idx * 65, token);
        if (num) decodeTextNode(num, 220, 110 + idx * 65, token);
      });
      menuFootLinks.forEach(function (a, idx) {
        decodeTextNode(a, 280, 260 + idx * 60, token);
      });
    }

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
      document.documentElement.classList.toggle('is-menu-open', open);
      updateButtonText();

      if (window.QQ.lenis) {
        if (open) window.QQ.lenis.stop();
        else window.QQ.lenis.start();
      }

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
        playMenuDecode();
      } else {
        menuDecodeToken += 1;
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

    window.addEventListener('orientationchange', function () {
      if (open) setOpen(false);
    });

    document.querySelectorAll('[data-scroll-to]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        const selector = link.getAttribute('data-scroll-to');
        const target = selector ? document.querySelector(selector) : null;
        if (!target) return;
        e.preventDefault();
        setOpen(false);

        const headerEl = document.querySelector('.site-header');
        const offset = selector === '#hero' ? 0 : -(headerEl ? Math.round(headerEl.getBoundingClientRect().height) - 2 : 0);

        if (window.QQ.lenis) {
          window.QQ.lenis.scrollTo(target, { offset: offset, duration: 1.15 });
        } else {
          const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
          window.scrollTo({ top: top, behavior: 'smooth' });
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

    window.QQ.selectScope = function (scopeKey) {
      const targetChip = form.querySelector('.scope-chip[data-scope="' + scopeKey + '"]');
      if (targetChip) targetChip.click();
    };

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

    function validateSingleField(fieldName, el) {
      const val = (el.value || '').trim();
      if (fieldName === 'name') {
        return setFieldError(el, 'err-name', (!val || val.length > 100) ? 'form.errName' : '');
      }
      if (fieldName === 'contact') {
        return setFieldError(el, 'err-contact', (!val || val.length < 3 || val.length > 120) ? 'form.errContact' : '');
      }
      if (fieldName === 'message') {
        return setFieldError(el, 'err-message', (!val || val.length < 5 || val.length > 1500) ? 'form.errMessage' : '');
      }
      return true;
    }

    ['name', 'contact', 'message'].forEach(function (fieldName) {
      const el = form.elements[fieldName];
      if (!el) return;
      el.addEventListener('input', function () {
        setFieldError(el, 'err-' + fieldName, '');
        hideAlert();
      });
      el.addEventListener('blur', function () {
        if ((el.value || '').trim().length > 0) {
          validateSingleField(fieldName, el);
        }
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
        } else if (res.status === 429) {
          if (alertText) alertText.textContent = tr('form.errRateLimit', 'Too many requests. Please wait a bit.');
          if (alertBox) alertBox.hidden = false;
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

  function smoothScrollToTarget(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    const headerEl = document.querySelector('.site-header');
    const offset = selector === '#hero' ? 0 : -(headerEl ? Math.round(headerEl.getBoundingClientRect().height) - 2 : 0);
    if (window.QQ.lenis) {
      window.QQ.lenis.scrollTo(target, { offset: offset, duration: 1.05 });
    } else {
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  function initCaseSheet() {
    const sheet = document.getElementById('case-sheet');
    const backdrop = document.getElementById('case-backdrop');
    const closeBtn = document.getElementById('case-close-btn');
    const scrollEl = document.getElementById('case-scroll');
    const indexEl = document.getElementById('case-index');
    const statusEl = document.getElementById('case-status');
    const urlEl = document.getElementById('case-url');
    const imgEl = document.getElementById('case-img');
    const videoEl = document.getElementById('case-video');
    const titleEl = document.getElementById('case-title');
    const tagsEl = document.getElementById('case-tags');
    const specTypeEl = document.getElementById('case-spec-type');
    const specRoleEl = document.getElementById('case-spec-role');
    const specDeliveryEl = document.getElementById('case-spec-delivery');
    const challengeEl = document.getElementById('case-challenge');
    const solutionEl = document.getElementById('case-solution');
    const outcomeEl = document.getElementById('case-outcome');
    const liveBtn = document.getElementById('case-live-btn');
    const liveLabel = document.getElementById('case-live-label');
    const discussBtn = document.getElementById('case-discuss-btn');
    if (!sheet || !window.QQ.CASES) return;

    let activeCaseId = null;
    let openerEl = null;

    function tr(key, fallback) {
      return window.QQ.i18n ? window.QQ.i18n.t(key) : fallback;
    }

    function renderCase(id) {
      const item = window.QQ.CASES[id];
      if (!item) return;
      const lang = window.QQ.i18n ? window.QQ.i18n.getLang() : 'ru';
      const loc = item[lang] || item.ru;

      if (indexEl) indexEl.textContent = item.index;
      if (statusEl) statusEl.textContent = loc.status;
      if (urlEl) {
        urlEl.textContent = item.liveUrl ? item.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : item.index;
      }
      if (titleEl) titleEl.textContent = loc.title;
      if (specTypeEl) specTypeEl.textContent = loc.specType || '—';
      if (specRoleEl) specRoleEl.textContent = loc.specRole || '—';
      if (specDeliveryEl) specDeliveryEl.textContent = loc.specDelivery || '—';
      if (challengeEl) challengeEl.textContent = loc.challenge;
      if (solutionEl) solutionEl.textContent = loc.solution;
      if (outcomeEl) outcomeEl.textContent = loc.outcome;

      if (videoEl) {
        if (item.videoSrc) {
          videoEl.hidden = false;
          if (videoEl.getAttribute('src') !== item.videoSrc) {
            videoEl.setAttribute('src', item.videoSrc);
          }
          videoEl.play().catch(function () {});
        } else {
          videoEl.pause();
          videoEl.removeAttribute('src');
          videoEl.hidden = true;
        }
      }

      if (imgEl) {
        imgEl.classList.remove('is-broken');
        imgEl.alt = loc.title;
        imgEl.onerror = function () {
          if (item.fallbackImg && imgEl.getAttribute('src') !== item.fallbackImg) {
            imgEl.setAttribute('src', item.fallbackImg);
          } else {
            imgEl.classList.add('is-broken');
          }
        };
        imgEl.setAttribute('src', item.img);
      }

      if (tagsEl) {
        tagsEl.textContent = '';
        (item.tags || []).forEach(function (tag) {
          const span = document.createElement('span');
          span.className = 'stack-tag';
          span.textContent = tag;
          tagsEl.appendChild(span);
        });
      }

      if (liveBtn) {
        if (item.liveUrl) {
          liveBtn.hidden = false;
          liveBtn.setAttribute('href', item.liveUrl);
          if (liveLabel) liveLabel.textContent = loc.liveLabel || tr('case.openLive', 'VISIT LIVE SITE ↗');
        } else {
          liveBtn.hidden = true;
          liveBtn.setAttribute('href', '#contact');
        }
      }

      if (discussBtn) {
        const span = discussBtn.querySelector('span');
        if (span) {
          span.textContent = item.liveUrl
            ? tr('case.discuss', 'ОБСУДИТЬ ПОХОЖИЙ →')
            : tr('case.discussWip', 'ХОЧУ ПОХОЖУЮ ПЛАТФОРМУ →');
        }
      }
    }

    function openCase(id, triggerEl) {
      if (!window.QQ.CASES[id]) return;
      activeCaseId = id;
      openerEl = triggerEl || null;
      renderCase(id);
      if (scrollEl) scrollEl.scrollTop = 0;

      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      if (window.QQ.cursor && typeof window.QQ.cursor.reset === 'function') {
        window.QQ.cursor.reset();
      }
      if (backdrop) {
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
      }
      document.documentElement.classList.add('is-menu-open');
      if (window.QQ.lenis) window.QQ.lenis.stop();
      if (closeBtn) closeBtn.focus();
    }

    function closeCase(restoreFocus) {
      if (!activeCaseId) return;
      activeCaseId = null;
      if (videoEl) videoEl.pause();
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      if (backdrop) {
        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
      }
      const menuPod = document.getElementById('menu-pod');
      if (!menuPod || !menuPod.classList.contains('is-open')) {
        document.documentElement.classList.remove('is-menu-open');
        if (window.QQ.lenis) window.QQ.lenis.start();
      }
      if (restoreFocus && openerEl && typeof openerEl.focus === 'function') {
        openerEl.focus();
      }
    }

    document.querySelectorAll('[data-case]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        // Let Ctrl/Cmd/Shift-click on <a> cards open external URL directly
        if (card.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) {
          return;
        }
        e.preventDefault();
        openCase(card.getAttribute('data-case'), card);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', function () { closeCase(true); });
    if (backdrop) backdrop.addEventListener('click', function () { closeCase(true); });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activeCaseId) closeCase(true);
    });

    if (discussBtn) {
      discussBtn.addEventListener('click', function () {
        const item = activeCaseId ? window.QQ.CASES[activeCaseId] : null;
        closeCase(false);
        if (item && item.scope && typeof window.QQ.selectScope === 'function') {
          window.QQ.selectScope(item.scope);
        }
        smoothScrollToTarget('#contact');
        const nameInput = document.querySelector('#request-form input[name="name"]');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 450);
      });
    }

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (activeCaseId) setTimeout(function () { renderCase(activeCaseId); }, 20);
      });
    });
  }

  function initDirectContacts() {
    const tgLink = document.getElementById('quick-tg-link');
    const emailBtn = document.getElementById('quick-email-btn');
    const emailLabel = document.getElementById('quick-email-label');
    const cfg = window.QQ.CONFIG || {};

    const tr = function (key, fallback) {
      return window.QQ.i18n ? window.QQ.i18n.t(key) : fallback;
    };

    if (tgLink) {
      const url = (cfg.telegramUrl || '').trim();
      const isConfigured = Boolean(url && url.indexOf('YOUR_') === -1);
      if (isConfigured) {
        tgLink.setAttribute('href', url);
      } else {
        tgLink.hidden = true;
      }
    }

    if (emailBtn && emailLabel) {
      const email = (cfg.email || '').trim();
      const isEmailConfigured = Boolean(email && email.indexOf('YOUR_') === -1);
      if (!isEmailConfigured) {
        emailBtn.hidden = true;
      } else {
        let resetTimer = null;
        emailBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(email).catch(function () {});
          } else {
            const ta = document.createElement('textarea');
            ta.value = email;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
            ta.remove();
          }
          emailBtn.classList.add('is-copied');
          emailLabel.textContent = tr('contact.emailCopied', 'EMAIL COPIED ✓');
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            emailBtn.classList.remove('is-copied');
            emailLabel.textContent = tr('contact.emailBtn', 'COPY EMAIL');
          }, 2200);
        });
      }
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
    initCaseSheet();
    initDirectContacts();
    initScrollReveals();

    // Live UTC+3 Studio Clock in Footer (tabular-nums, zero layout shift)
    const clockEl = document.getElementById('studio-clock');
    if (clockEl) {
      function tickClock() {
        const now = new Date();
        const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
        const msk = new Date(utcMs + 3 * 3600000);
        const hh = String(msk.getHours()).padStart(2, '0');
        const mm = String(msk.getMinutes()).padStart(2, '0');
        const ss = String(msk.getSeconds()).padStart(2, '0');
        clockEl.textContent = 'MSK // ' + hh + ':' + mm + ':' + ss + ' UTC+3';
      }
      tickClock();
      setInterval(tickClock, 1000);
    }

    // Floating desktop header: tracks Hero dark-right overlap + scrolled pill backing
    const headerEl = document.getElementById('site-header');
    const heroEl = document.getElementById('hero');
    if (headerEl) {
      let lastScrolled = false;
      let lastOverHero = true;
      let heroBottomY = heroEl ? (heroEl.offsetTop + heroEl.offsetHeight) : window.innerHeight * 0.85;

      function measureHeroBottom() {
        heroBottomY = heroEl ? (heroEl.offsetTop + heroEl.offsetHeight) : window.innerHeight * 0.85;
      }

      function syncHeaderChrome() {
        const y = window.scrollY || window.pageYOffset || 0;
        const scrolled = y > 40;
        const overHero = y < heroBottomY - 56;

        if (scrolled !== lastScrolled) {
          lastScrolled = scrolled;
          headerEl.classList.toggle('is-scrolled', scrolled);
        }
        if (overHero !== lastOverHero) {
          lastOverHero = overHero;
          headerEl.classList.toggle('is-over-hero', overHero);
        }
      }
      measureHeroBottom();
      syncHeaderChrome();
      window.addEventListener('scroll', syncHeaderChrome, { passive: true });
      window.addEventListener('resize', function () {
        measureHeroBottom();
        syncHeaderChrome();
      }, { passive: true });
    }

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
