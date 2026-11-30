/* ==========================================================================
   QQCorporation — Hybrid Geo-Location + Browser + Manual RU/EN Localization
   Includes Fast Technical Decode / Scramble Transition on Manual Toggle
   ========================================================================== */
(function () {
  window.QQ = window.QQ || {};

  const STORAGE_KEY = 'qq_lang';
  const GEO_CACHE_KEY = 'qq_geo_lang';
  const CIS_COUNTRIES = new Set(['RU', 'BY', 'KZ', 'KG', 'AM', 'UZ', 'TJ', 'MD']);
  const SCRAMBLE_GLYPHS = '/#_01X[]+*<>';

  let currentLang = 'en';
  let userOverrode = false;
  let swapToken = 0;

  function detectBrowserLang() {
    const langs = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || 'en'];
    for (let i = 0; i < langs.length; i++) {
      const code = String(langs[i] || '').toLowerCase();
      if (code.startsWith('ru') || code.startsWith('be') || code.startsWith('kk') || code.startsWith('uk')) {
        return 'ru';
      }
    }
    return 'en';
  }

  function isInViewport(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > -40 && r.top < window.innerHeight + 40;
  }

  function scrambleElement(el, targetText, token, durationMs) {
    return new Promise(function (resolve) {
      const start = performance.now();
      const chars = Array.from(targetText);
      const total = chars.length;

      function frame(now) {
        if (token !== swapToken) {
          resolve();
          return;
        }
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / durationMs);
        // Cubic ease-out lock-in from left to right
        const eased = 1 - Math.pow(1 - progress, 3);
        const locked = Math.floor(eased * total);

        let out = '';
        for (let i = 0; i < total; i++) {
          const ch = chars[i];
          if (ch === ' ' || ch === '\u00A0') {
            out += ch;
          } else if (i < locked) {
            out += ch;
          } else if (i < locked + 4) {
            out += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
          } else {
            out += SCRAMBLE_GLYPHS[(i + Math.floor(elapsed / 36)) % SCRAMBLE_GLYPHS.length];
          }
        }

        el.textContent = out;

        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          el.textContent = targetText;
          el.dataset.rawText = targetText;
          resolve();
        }
      }

      requestAnimationFrame(frame);
    });
  }

  function commitStaticNodes(dict, skipSet) {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (skipSet && skipSet.has(el)) return;
      const key = el.getAttribute('data-i18n');
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
        if (el.classList.contains('js-kinetic')) {
          el.dataset.rawText = dict[key];
        }
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      if (skipSet && skipSet.has(el)) return;
      const key = el.getAttribute('data-i18n-html');
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.innerHTML = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    const orbitText = document.getElementById('orbit-badge-text');
    if (orbitText && dict['projects.orbit']) {
      orbitText.textContent = dict['projects.orbit'];
    }
  }

  function applyLanguage(lang, options) {
    const opts = options || {};
    const dict = (window.QQ.DICT && window.QQ.DICT[lang]) || window.QQ.DICT.en;
    currentLang = lang === 'ru' ? 'ru' : 'en';
    const token = ++swapToken;

    document.documentElement.lang = currentLang;

    if (dict['meta.title']) document.title = dict['meta.title'];
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && dict['meta.desc']) metaDesc.setAttribute('content', dict['meta.desc']);

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      const isMatch = btn.getAttribute('data-lang-btn') === currentLang;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    if (opts.persist) {
      userOverrode = true;
      try {
        localStorage.setItem(STORAGE_KEY, currentLang);
      } catch (_) {}
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!opts.animate || reducedMotion) {
      commitStaticNodes(dict, null);
      if (window.QQ.kinetic && typeof window.QQ.kinetic.rebuild === 'function') {
        window.QQ.kinetic.rebuild();
      }
      if (typeof window.ScrollTrigger !== 'undefined') window.ScrollTrigger.refresh();
      return;
    }

    // Animated Decode/Scramble (visible headings) + Soft Blur Crossfade (visible body copy)
    const animatedSet = new Set();
    const scrambleTargets = [];
    const fadeTargets = [];

    document.querySelectorAll('[data-i18n], [data-i18n-html]').forEach(function (el) {
      if (!isInViewport(el)) return;
      const isHtml = el.hasAttribute('data-i18n-html');
      const key = el.getAttribute(isHtml ? 'data-i18n-html' : 'data-i18n');
      if (!key || !Object.prototype.hasOwnProperty.call(dict, key)) return;

      animatedSet.add(el);
      if (!isHtml && el.classList.contains('js-kinetic')) {
        scrambleTargets.push({ el: el, text: dict[key] });
      } else {
        fadeTargets.push({ el: el, val: dict[key], isHtml: isHtml });
      }
    });

    // Update offscreen nodes, placeholders, and SVG textPath immediately
    commitStaticNodes(dict, animatedSet);

    // 1. Soft blur+opacity crossfade for visible body/UI copy
    fadeTargets.forEach(function (item) {
      item.el.classList.add('lang-fade', 'is-swapping');
    });

    setTimeout(function () {
      if (token !== swapToken) return;
      fadeTargets.forEach(function (item) {
        const freshKey = item.el.getAttribute(item.isHtml ? 'data-i18n-html' : 'data-i18n');
        const freshVal = (freshKey && Object.prototype.hasOwnProperty.call(dict, freshKey)) ? dict[freshKey] : item.val;
        if (item.isHtml) item.el.innerHTML = freshVal;
        else item.el.textContent = freshVal;
      });
      requestAnimationFrame(function () {
        if (token !== swapToken) return;
        fadeTargets.forEach(function (item) {
          item.el.classList.remove('is-swapping');
        });
      });
    }, 115);

    // 2. Technical left-to-right Decode / Scramble on visible monumental headings
    const jobs = scrambleTargets.map(function (item, idx) {
      item.el.dataset.rawText = item.text;
      return scrambleElement(item.el, item.text, token, 300 + Math.min(idx * 55, 110));
    });

    Promise.all(jobs).then(function () {
      if (token !== swapToken) return;
      if (window.QQ.kinetic && typeof window.QQ.kinetic.rebuild === 'function') {
        window.QQ.kinetic.rebuild();
      }
      if (typeof window.ScrollTrigger !== 'undefined') window.ScrollTrigger.refresh();
    });
  }

  async function fetchCountryWithTimeout(url, parser, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () {
      controller.abort();
    }, timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) return null;
      return await parser(res);
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function detectGeoLanguage() {
    if (userOverrode) return;

    try {
      const cached = sessionStorage.getItem(GEO_CACHE_KEY);
      if (cached === 'ru' || cached === 'en') {
        if (cached !== currentLang && !userOverrode) {
          applyLanguage(cached, { persist: false, animate: false });
        }
        return;
      }
    } catch (_) {}

    let country = await fetchCountryWithTimeout(
      'https://get.geojs.io/v1/ip/country.json',
      async function (r) {
        const data = await r.json();
        return data && data.country ? String(data.country).toUpperCase() : null;
      },
      1600
    );

    if (!country) {
      country = await fetchCountryWithTimeout(
        'https://ipapi.co/country/',
        async function (r) {
          const text = (await r.text()).trim().toUpperCase();
          return /^[A-Z]{2}$/.test(text) ? text : null;
        },
        1600
      );
    }

    if (!country || userOverrode) return;

    const geoLang = CIS_COUNTRIES.has(country) ? 'ru' : 'en';
    try {
      sessionStorage.setItem(GEO_CACHE_KEY, geoLang);
    } catch (_) {}

    if (geoLang !== currentLang && !userOverrode) {
      applyLanguage(geoLang, { persist: false, animate: false });
    }
  }

  function init() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (_) {}

    if (saved === 'ru' || saved === 'en') {
      userOverrode = true;
      applyLanguage(saved, { persist: false, animate: false });
    } else {
      applyLanguage(detectBrowserLang(), { persist: false, animate: false });
      detectGeoLanguage();
    }

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetLang = btn.getAttribute('data-lang-btn');
        if (targetLang && targetLang !== currentLang) {
          applyLanguage(targetLang, { persist: true, animate: true });
        }
      });
    });
  }

  window.QQ.i18n = {
    init: init,
    getLang: function () { return currentLang; },
    t: function (key) {
      const dict = (window.QQ.DICT && window.QQ.DICT[currentLang]) || {};
      return dict[key] || key;
    },
    setLang: function (lang) { applyLanguage(lang, { persist: true, animate: true }); }
  };
})();
