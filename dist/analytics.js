/* izzyLabs analytics: basic opt-in, with explicit sanitized page and lead events. */
(() => {
  'use strict';
  if (window.izzyAnalytics) return;
  const id = 'G-2195VTXNBD';
  const choiceKey = 'izzy-analytics-choice-v1';
  const pendingKey = 'izzy-enquiry-return-v1';
  const production = location.origin === 'https://izzylabs.ca';
  const routes = new Set(['/', '/what-we-do', '/about-us', '/contact', '/careers', '/work', '/ventures', '/clients',
    '/work/glow', '/work/carenearby', '/work/lami-nepal', '/work/amit-blends', '/latest-news',
    '/web-development-sudbury', '/ai-integration-canada', '/software-development-sudbury',
    '/latest-news/build-your-first-app-sudbury', '/latest-news/what-to-automate-first-sudbury',
    '/latest-news/compare-website-quotes-sudbury', '/latest-news/ai-agents-vs-traditional-automation', '/latest-news/when-to-redesign-website-sudbury']);
  const path = () => location.pathname.replace(/\/$/, '') || '/';
  const safePage = () => routes.has(path()) ? location.origin + path() : null;
  const safeReferrer = () => {
    try {
      const ref = new URL(document.referrer);
      if (!['https:', 'http:'].includes(ref.protocol)) return '';
      return ref.origin === location.origin && routes.has(ref.pathname) ? ref.origin + ref.pathname : ref.origin;
    } catch { return ''; }
  };
  function get(store, key) { try { return window[store].getItem(key); } catch { return null; } }
  function put(store, key, value) { try { window[store].setItem(key, value); return true; } catch { return false; } }
  function remove(store, key) { try { window[store].removeItem(key); } catch {} }
  let choice = get('localStorage', choiceKey);
  let initialized = false, previousPage = null, leadReturn = false;
  const optedIn = () => choice === 'allow';
  const available = () => production && optedIn() && Boolean(safePage());
  function tag() { window.dataLayer.push(arguments); }
  function trackPage() {
    if (!available() || !initialized) return;
    const page = safePage();
    if (page === previousPage) return;
    const ref = previousPage || safeReferrer();
    const values = {page_location: page, page_referrer: ref, page_title: document.title};
    tag('set', values);
    tag('event', 'page_view', values);
    previousPage = page;
  }
  function recordLead() {
    if (!leadReturn || !available() || !initialized) return;
    leadReturn = false;
    tag('event', 'generate_lead', {page_location: safePage(), page_referrer: safeReferrer()});
  }
  function start() {
    if (!available()) return;
    window['ga-disable-' + id] = false;
    if (!initialized) {
      initialized = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || tag;
      tag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
      tag('consent', 'update', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
      tag('set', {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
        page_location:safePage(), page_referrer:safeReferrer()});
      tag('js', new Date());
      tag('config', id, {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false});
      const loader = document.createElement('script');
      loader.async = true;
      loader.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.append(loader);
    } else {
      tag('consent', 'update', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    }
    trackPage();
    recordLead();
  }
  function clearAnalyticsCookies() {
    document.cookie.split(';').map(part => part.split('=')[0].trim()).filter(name => /^_ga(?:_|$)/.test(name) || name === '_gid' || /^_gat(?:_|$)/.test(name)).forEach(name => {
      for (const domain of ['', ';domain=izzylabs.ca', ';domain=.izzylabs.ca']) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax; Secure';
      }
    });
  }
  function stop() {
    window['ga-disable-' + id] = true;
    previousPage = null;
    leadReturn = false;
    remove('sessionStorage', pendingKey);
    document.querySelectorAll('input[data-izzy-return]').forEach(input => input.remove());
    if (initialized) tag('consent', 'update', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    clearAnalyticsCookies();
  }
  // Native FormSubmit still owns CAPTCHA, activation, delivery and the success redirect.
  // Only add a short-lived return token for a visitor who has opted into analytics.
  function prepareEnquiryReturn(form) {
    if (!available() || !window.crypto?.randomUUID) return;
    let next = form.querySelector('input[name="_next"]');
    if (next && !next.hasAttribute('data-izzy-return')) return; // Preserve any existing integration.
    const nonce = crypto.randomUUID();
    if (!put('sessionStorage', pendingKey, JSON.stringify({nonce, expires:Date.now() + 20 * 60 * 1000}))) { next?.remove(); return; }
    if (!next) { next = document.createElement('input'); next.type = 'hidden'; next.name = '_next'; next.setAttribute('data-izzy-return', ''); }
    next.value = location.origin + '/contact?enquiry_return=' + encodeURIComponent(nonce);
    form.append(next);
  }
  function consumeEnquiryReturn() {
    if (path() !== '/contact') return;
    const url = new URL(location.href);
    const nonce = url.searchParams.get('enquiry_return');
    if (!nonce) return;
    url.searchParams.delete('enquiry_return');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    let pending;
    try { pending = JSON.parse(get('sessionStorage', pendingKey) || 'null'); } catch {}
    if (!pending || pending.nonce !== nonce) return;
    remove('sessionStorage', pendingKey);
    if (!optedIn() || pending.expires < Date.now()) return;
    leadReturn = true;
    const status = document.querySelector('#enquiry-status');
    if (status) status.textContent = 'Thank you. Your enquiry has been submitted.';
  }
  function makeConsentUI() {
    const root = document.createElement('div');
    root.id = 'izzy-analytics-consent';
    root.innerHTML = '<section class="izzy-privacy-panel" aria-label="Analytics privacy choices" hidden><h2>Privacy choices</h2><p>With your permission, izzyLabs uses Google Analytics to understand website visits and successful enquiries. Analytics is optional and does not receive the details you enter in our contact form.</p><div class="izzy-privacy-actions"><button type="button" data-choice="deny">Reject analytics</button><button type="button" data-choice="allow">Allow analytics</button></div></section><button type="button" class="izzy-privacy-toggle" aria-expanded="false">Privacy choices</button>';
    document.body.append(root);
    const panel = root.querySelector('section'), toggle = root.querySelector('.izzy-privacy-toggle');
    const show = visible => {
      panel.hidden = !visible;
      toggle.hidden = visible;
      toggle.setAttribute('aria-expanded', String(visible));
    };
    show(choice !== 'allow' && choice !== 'deny');
    toggle.addEventListener('click', () => {show(true); panel.querySelector('button').focus();});
    root.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
      const next = button.dataset.choice;
      if (next !== choice) {
        choice = next;
        put('localStorage', choiceKey, choice);
        if (optedIn()) start(); else stop();
      }
      show(false);
      toggle.focus({preventScroll:true});
    }));
    window.addEventListener('storage', event => {
      if (event.key !== choiceKey) return;
      choice = event.newValue;
      if (optedIn()) start(); else stop();
      show(choice !== 'allow' && choice !== 'deny');
    });
  }
  window.izzyAnalytics = Object.freeze({prepareEnquiryReturn, recordConfirmedEnquiry: () => { if (available() && initialized && path() === '/contact') tag('event', 'generate_lead', {page_location:safePage(), page_referrer:safeReferrer()}); }});
  consumeEnquiryReturn();
  makeConsentUI();
  if (optedIn()) start(); else stop();
  document.addEventListener('contentroutechange', trackPage);
  window.addEventListener('pageshow', trackPage);
})();

