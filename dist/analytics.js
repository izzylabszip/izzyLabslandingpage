/* izzyLabs analytics: basic opt-in, with explicit sanitized page and lead events. */
(() => {
  'use strict';
  if (window.izzyAnalytics) return;
  const id = 'G-2195VTXNBD';
  const choiceKey = 'izzy-analytics-choice-v1';
  const perfKey = 'izzy-performance-allowed-v1';
  const pendingKey = 'izzy-enquiry-return-v1';
  const production = location.origin === 'https://izzylabs.ca';
  const routes = new Set(['/', '/privacy-policy', '/what-we-do', '/about-us', '/contact', '/careers', '/work', '/ventures', '/clients',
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
    vitalsActive=false;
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
  // Upgrade the shared templates, including footers rebuilt by the client router.
  function connectPrivacy() {
    function link() {
      const a = document.createElement('a');
      a.href = '/privacy-policy';
      a.className = 'izzy-policy-link';
      a.textContent = 'Privacy';
      return a;
    }
    document.querySelectorAll('[data-care-info="privacy"],footer [aria-disabled="true"],footer [data-privacy-link]').forEach(item => {
      if (item.textContent.trim() === 'Privacy') item.replaceWith(link());
    });
    document.querySelectorAll('footer > .shell,.contact-footer:not(:has(.contact-footer-group))').forEach(group => {
      if (!group.querySelector('a[href="/privacy-policy"]')) group.append(link());
    });
  }

  function dismiss(panel) {
    panel.inert = true;
    panel.style.pointerEvents = 'none';
    if (!panel.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.remove();
      return;
    }
    const fade = panel.animate([
      {opacity: 1, filter: 'blur(0px)'},
      {opacity: 0, filter: 'blur(6px)'}
    ], {duration: 360, easing: 'ease-out', fill: 'forwards'});
    fade.finished.then(() => panel.remove(), () => panel.remove());
  }

  function makeConsentUI() {
    connectPrivacy();
    document.addEventListener('contentroutechange',connectPrivacy);
    const root = document.createElement('div');
    root.id = 'izzy-analytics-consent';
    root.setAttribute('data-lenis-prevent','');
    document.body.append(root);
    const status = document.querySelector('[data-analytics-status]');
    const manage = document.querySelector('[data-analytics-manage]');
    function render(force=false) {
      const known = choice==='allow'||choice==='deny';
      if(status) status.textContent = (optedIn()?'Analytics allowed':known?'Analytics rejected':'Analytics off. No choice saved') + ".";
      root.replaceChildren();
      if(known&&!force) return;
      root.innerHTML = '<section class="izzy-privacy-panel" aria-label="Analytics privacy choices"><h2>Privacy choices</h2><p>May we use Google Analytics cookies to measure visits, page speed, responsiveness and successful enquiries? We don’t send your form details to Google Analytics. You can change your choice in our <a href="/privacy-policy">Privacy Policy</a>.</p><div class="izzy-privacy-actions"><button type="button" data-choice="deny">Reject</button><button type="button" data-choice="allow">Allow</button></div></section>';
      if(force) root.querySelector('button').focus({preventScroll:true});
    }
    manage?.addEventListener('click',()=>render(true));
    root.addEventListener('click',e=>{
      const button=e.target.closest('[data-choice]');
      if(!button||button.closest('[inert]'))return;
      choice=button.dataset.choice;
      const saved=put('localStorage',choiceKey,choice);
      if(!saved) remove('localStorage',choiceKey);
      if(saved && optedIn()) put('localStorage',perfKey,'yes');
      else remove('localStorage',perfKey);
      if(optedIn())start();else stop();
      const panel=button.closest('section');
      if(status) status.textContent=(optedIn()?'Analytics allowed.':'Analytics rejected.')+(saved?'':' This choice applies to this page only.');
      manage?.focus({preventScroll:true});
      try { dismiss(panel); } catch { root.replaceChildren(); }
    });
    function sync() {
      const latest=get('localStorage',choiceKey);
      if(latest===choice)return;
      choice=latest;
      if(optedIn())start();else stop();
      render();
    }
    window.addEventListener('storage',event=>{if(event.key===choiceKey||event.key===null)sync();});
    window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
    render();
  }
  window.izzyAnalytics = Object.freeze({prepareEnquiryReturn, recordConfirmedEnquiry: () => { if (available() && initialized && path() === '/contact') tag('event', 'generate_lead', {page_location:safePage(), page_referrer:safeReferrer()}); }});
  // Only collect full page lifecycles that began with a saved analytics opt-in.
  // Buffered browser entries can otherwise include interactions before consent.
  const mayMeasure = () => available() && get('localStorage',choiceKey)==='allow' && get('localStorage',perfKey)==='yes';
  let vitalsActive = mayMeasure();
  if (vitalsActive) {
    const landing = safePage();
    const timeline = [[0,landing]];
    document.addEventListener('contentroutechange', () => {
      if (vitalsActive) timeline.push([performance.now(),safePage()]);
    });
    import('/vendor/vitals.js').then(({onINP,onCLS,onLCP}) => {
      if (!vitalsActive || !available()) return;
      const report = metric => {
        if (!vitalsActive || !mayMeasure()) return;
        const {name,value,rating,id,entries,attribution}=metric;
        const time = attribution?.interactionTime ?? entries.at(-1)?.startTime ?? 0;
        const page = name==='LCP' ? landing : timeline.slice().reverse().find(row=>row[0]<=time)?.[1];
        if (!page || !Number.isFinite(value)) return;
        const params = {page_location:page,page_referrer:safeReferrer(),
          metric_name:name, metric_id:id, metric_rating:rating, metric_value:value,
          metric_route:new URL(page).pathname, landing_route:new URL(landing).pathname,
          navigation_type:metric.navigationType};
        if(name==='INP') {
          for (const key of ['inputDelay','processingDuration','presentationDelay']) {
            if(Number.isFinite(attribution?.[key])) params[key]=Math.round(attribution[key]);
          }
        }
        tag('event','web_vital',params);
      };
      onINP(report,{generateTarget:()=>''});
      onLCP(report,{generateTarget:()=>''});
      onCLS(report,{generateTarget:()=>''});
    }).catch(()=>{}); // Metrics must never interrupt navigation or enquiries.
  }
  consumeEnquiryReturn();
  makeConsentUI();
  if (optedIn()) start(); else stop();
  document.addEventListener('contentroutechange', trackPage);
  window.addEventListener('pageshow', trackPage);
})();

