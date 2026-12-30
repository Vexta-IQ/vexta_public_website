/* ============================================
   Site measurement: Google Analytics 4, LinkedIn Insight Tag, Microsoft Clarity.

   - Each tool loads only once its id below is filled in. An empty id loads nothing.
   - Tags load only on the production hosts, so deploy previews, localhost and the
     Lighthouse CI never send data. ?analytics_debug=1 loads them anywhere for the
     rest of the tab's session, with GA4's DebugView on.
   - Visitors in the EU, the UK and Switzerland (told apart by their time zone) see
     a consent banner, and nothing loads until they accept. Everyone else is
     measured by default and can opt out from the privacy policy.
   - The tags load after the page, when the browser is idle, so they do not delay it.
   - ?vexta_internal=1 marks this browser as Vexta's own traffic (traffic_type =
     internal, filtered out in GA4); ?vexta_internal=0 removes the mark.
   - No personal data is sent: never the name or email from the contact form.
   ============================================ */
(function () {
    'use strict';

    var CONFIG = {
        ga4: 'G-MG84KWXZ7E',        // GA4 Measurement ID
        linkedin: '10600780',       // LinkedIn Insight Tag partner id
        linkedinLeadConversion: '31085452', // LinkedIn conversion id for a sent contact form
        clarity: 'zrvfvxo3dh',      // Microsoft Clarity project id
        hosts: ['vexta.lat', 'www.vexta.lat']
    };

    var CONSENT_KEY = 'vexta_consent';  // 'granted' | 'denied'
    var INTERNAL_KEY = 'vexta_internal';
    var DEBUG_KEY = 'vexta_analytics_debug';

    var en = document.documentElement.lang === 'en';
    var language = en ? 'en' : 'es';
    var params = new URLSearchParams(location.search);

    function store(storage, key, value) {
        try {
            if (value === null) storage.removeItem(key); else storage.setItem(key, value);
        } catch (e) { /* storage blocked: the choice lasts this page only */ }
    }
    function read(storage, key) {
        try { return storage.getItem(key); } catch (e) { return null; }
    }

    if (params.get('vexta_internal') === '1') store(localStorage, INTERNAL_KEY, '1');
    if (params.get('vexta_internal') === '0') store(localStorage, INTERNAL_KEY, null);
    if (params.get('analytics_debug') === '1') store(sessionStorage, DEBUG_KEY, '1');

    var debug = read(sessionStorage, DEBUG_KEY) === '1';
    var internal = read(localStorage, INTERNAL_KEY) === '1';
    var onProduction = CONFIG.hosts.indexOf(location.hostname) !== -1;

    // EU, EEA, UK and Switzerland, by time zone: no network call, and it errs on the
    // side of asking (Europe/* also covers a few countries outside the GDPR).
    function inConsentRegion() {
        var zone = '';
        try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
        return /^Europe\//.test(zone) ||
            /^Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)$/.test(zone) ||
            /^Arctic\/Longyearbyen$/.test(zone);
    }
    var needsConsent = inConsentRegion();

    function consent() {
        var choice = read(localStorage, CONSENT_KEY);
        if (choice === 'granted' || choice === 'denied') return choice;
        return needsConsent ? null : 'granted';
    }

    // gtag queue: events pushed before (or without) gtag.js are simply never sent.
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;

    // Google Ads is not used: its storage and signals stay off for everyone.
    gtag('consent', 'default', {
        analytics_storage: consent() === 'granted' ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    });

    function addScript(src) {
        var s = document.createElement('script');
        s.async = true;
        s.src = src;
        document.head.appendChild(s);
    }

    // Netlify serves every page with and without .html. GA4 would list them as two
    // pages, so both report the address without it, the one in the canonical link.
    function pageLocation() {
        var path = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
        return location.origin + path + location.search + location.hash;
    }

    var loaded = false;
    function loadTags() {
        if (loaded || consent() !== 'granted' || !(onProduction || debug)) return;
        loaded = true;

        if (CONFIG.ga4) {
            gtag('js', new Date());
            var config = { site_language: language, page_location: pageLocation() };
            if (internal) config.traffic_type = 'internal';
            if (debug) config.debug_mode = true;
            gtag('config', CONFIG.ga4, config);
            addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4));
        }

        if (CONFIG.linkedin && !internal) {
            window._linkedin_partner_id = CONFIG.linkedin;
            window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
            window._linkedin_data_partner_ids.push(CONFIG.linkedin);
            if (!window.lintrk) {
                window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
                window.lintrk.q = [];
            }
            addScript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
        }

        if (CONFIG.clarity && !internal) {
            window.clarity = window.clarity || function () {
                (window.clarity.q = window.clarity.q || []).push(arguments);
            };
            if (needsConsent) window.clarity('consent');
            addScript('https://www.clarity.ms/tag/' + encodeURIComponent(CONFIG.clarity));
        }
    }

    function loadWhenIdle() {
        var go = function () {
            if ('requestIdleCallback' in window) requestIdleCallback(loadTags, { timeout: 3000 });
            else setTimeout(loadTags, 1500);
        };
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', go, { once: true });
    }

    function setConsent(choice) {
        var before = consent();
        store(localStorage, CONSENT_KEY, choice);
        gtag('consent', 'update', { analytics_storage: choice });
        if (choice === 'granted') {
            loadTags();
        } else if (before === 'granted' && loaded) {
            // LinkedIn and Clarity cannot be switched off once running: start over.
            location.reload();
        }
    }

    // ---------- Consent banner and the privacy policy's preferences button ----------

    var banner = null;
    function hideBanner() {
        if (banner) { banner.remove(); banner = null; }
    }
    function showBanner() {
        if (banner) return;
        var privacy = (en ? '/en' : '') + '/politica-de-privacidad.html#cookies';
        banner = document.createElement('div');
        banner.className = 'consent-banner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', en ? 'Cookie preferences' : 'Preferencias de cookies');
        banner.innerHTML =
            '<p class="consent-text">' + (en
                ? 'We use analytics cookies to understand how the site is used and improve it. '
                : 'Usamos cookies de analítica para entender cómo se usa el sitio y mejorarlo. ') +
            '<a href="' + privacy + '">' + (en ? 'Learn more' : 'Más información') + '</a></p>' +
            '<div class="consent-actions">' +
            '<button type="button" class="btn consent-btn" data-consent="denied">' + (en ? 'Reject' : 'Rechazar') + '</button>' +
            '<button type="button" class="btn consent-btn" data-consent="granted">' + (en ? 'Accept' : 'Aceptar') + '</button>' +
            '</div>';
        banner.addEventListener('click', function (e) {
            var button = e.target.closest('[data-consent]');
            if (!button) return;
            hideBanner();
            setConsent(button.getAttribute('data-consent'));
        });
        document.body.appendChild(banner);
    }

    // ---------- Events ----------

    function track(name, data) {
        gtag('event', name, data || {});
    }

    // Where on the page a click happened: header, footer, or the section's id.
    function clickArea(el) {
        if (el.closest('header')) return 'header';
        if (el.closest('footer')) return 'footer';
        var section = el.closest('section');
        if (section) return section.id || section.classList[0] || 'section';
        return 'page';
    }

    // .html is optional: Netlify drops it from the links of the published pages.
    var MODULE_PAGE = /(prodeng|operations|inspections|reservoir|drilling)-iq(?:\.html)?(?:[?#]|$)/;

    document.addEventListener('click', function (e) {
        var zoom = e.target.closest('.product-zoom');
        if (zoom) {
            var img = zoom.querySelector('img');
            track('screenshot_zoom', { content_id: img ? img.alt : '', cta_location: clickArea(zoom) });
            return;
        }
        var link = e.target.closest('a[href]');
        if (!link) return;
        var href = link.getAttribute('href');
        var moduleMatch = href.match(MODULE_PAGE);
        if (/wa\.me\//.test(href)) {
            track('contact_whatsapp', { cta_location: clickArea(link) });
        } else if (/#contacto$/.test(href)) {
            track('cta_demo_click', { cta_location: clickArea(link) });
        } else if (link.closest('.nav-lang-switch')) {
            track('language_switch', { site_language: /\/en\//.test(href) ? 'en' : 'es' });
        } else if (moduleMatch) {
            track('select_content', { content_type: 'module', content_id: moduleMatch[1], cta_location: clickArea(link) });
        }
    });

    // First interaction with the contact form: with generate_lead, it shows how many
    // start the form and do not send it.
    var formStarted = false;
    document.addEventListener('focusin', function (e) {
        if (formStarted || !e.target.closest('#contactForm')) return;
        formStarted = true;
        track('form_start', { form_name: 'demo' });
    });

    // script.js dispatches vexta:lead once Netlify accepted the form.
    document.addEventListener('vexta:lead', function (e) {
        var detail = e.detail || {};
        track('generate_lead', { form_name: 'demo', module: detail.module || '', site_language: language });
        if (CONFIG.linkedinLeadConversion && window.lintrk) {
            window.lintrk('track', { conversion_id: Number(CONFIG.linkedinLeadConversion) });
        }
    });

    // ---------- Start ----------

    function start() {
        document.querySelectorAll('[data-consent-settings]').forEach(function (button) {
            button.hidden = false;
            button.addEventListener('click', showBanner);
        });
        if (consent() === null) showBanner();
        loadWhenIdle();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
