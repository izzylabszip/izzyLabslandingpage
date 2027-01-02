(() => {
  const form = document.querySelector('form[data-contact-enhanced]');
  if (!form || location.pathname.replace(/\/$/,'') !== '/contact') return;
  const status = document.querySelector('#enquiry-status');
  const button = form.querySelector('button[type=submit]');
  const label = button.querySelector('[data-submit-label]');
  const challenge = document.querySelector('#enquiry-challenge');
  const retry = document.querySelector('#retry-check');
  const LINE_CONTROL = /[\u0000-\u001f\u007f]/u;
  const BODY_CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
  function validEmail(value) {
    if (!value || value.length > 254 || LINE_CONTROL.test(value) || /\s/u.test(value)) return false;
    const at = value.lastIndexOf('@');
    if (at < 1 || at !== value.indexOf('@')) return false;
    const local = value.slice(0, at), domain = value.slice(at + 1);
    if (local.length > 64 || !/^[a-z\d.!#$%&'*+\/=?^_`{|}~-]+$/i.test(local) ||
        local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
    // Restrict to conventional ASCII domains; internationalized domains can use punycode.
    const labels = domain.split('.');
    return labels.length >= 2 && labels.every(s => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(s));
  }

  // Keep native constraints for no-script users. Enhance with persistent inline errors.
  form.noValidate = true;
  const checks = {
    name: v => v.trim() ? '' : 'Enter your name.',
    email: v => validEmail(v.trim()) ? '' : 'Enter a valid email address.',
    service: v => v ? '' : 'Choose a starting point.',
    referral: () => '',
    brief: v => v.trim().length >= 10 ? '' : 'Enter at least 10 characters.'
  };
  function validate(field) {
    const value = field.value;
    const invalidText = (field.name === 'brief' ? BODY_CONTROL : LINE_CONTROL).test(value);
    const error = invalidText ? 'Remove control characters.' :
      field.maxLength > 0 && value.length > field.maxLength ? 'Use fewer characters.' :
      checks[field.name](value);
    const id = 'enquiry-error-' + field.name;
    let hint = document.getElementById(id);
    if (error) {
      if (!hint) {
        hint = document.createElement('span');
        hint.id = id;
        hint.className = 'field-error';
        field.after(hint);
      }
      hint.textContent = error;
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',id);
    } else if (hint) {
      hint.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    return !error;
  }
  const controls = Object.keys(checks).map(name => form.elements.namedItem(name));
  for (const field of controls) {
    const recheck = () => { if (field.hasAttribute('aria-invalid')) validate(field); };
    field.addEventListener('input',recheck);
    field.addEventListener('change',recheck);
  }
  retry.onclick = () => {
    retry.hidden = true;
    message('Checking…','checking');
    if (widget !== undefined && window.turnstile) resetCheck();
    else configure();
  };
  const layout = document.querySelector('#contact .contact-layout');
  window.addEventListener('wheel', e => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 960 ||
        document.documentElement.scrollHeight > innerHeight + 1 || e.target.closest('textarea,select,dialog') || e.ctrlKey) return;
    layout.getAnimations().filter(a=>a.id==='contact-drift').forEach(a=>a.cancel());
    layout.animate([{translate:'0 0'},{translate:'0 '+Math.max(-7,Math.min(7,-e.deltaY*.08))+'px',offset:.28},{translate:'0 0'}],
      {id:'contact-drift',duration:550,easing:'ease-out'});
  }, {passive:true});
  let token = '', widget, ready = false, busy = false, resetTimer;
  function buttonState(state,text){button.dataset.submitState=state;label.textContent=text;label.classList.remove('submit-transition');void label.offsetWidth;label.classList.add('submit-transition');}
  form.addEventListener('input',()=>{if(button.dataset.submitState==='success'){clearTimeout(resetTimer);buttonState('idle','Submit');message('');}});
  function message(text, state = '') { retry.hidden = !((state==='error'||state==='security') && !ready); status.textContent = text; status.dataset.state = state; }
  const local = ['localhost','127.0.0.1'].includes(location.hostname);
  let timer, attempt = 0;
  function watchCheck() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!ready && !busy && status.dataset.state !== 'success')
        message('Security check unavailable. Please try again or email us directly.','security');
    }, 15000);
  }
  function resetCheck() {
    token = ''; ready = false;
    watchCheck();
    try { window.turnstile.reset(widget); }
    catch { widget = undefined; configure(); }
  }
  async function configure() {
    const current = ++attempt;
    watchCheck();
    try {
      const res = await fetch('/api/enquiry-config', {cache:'no-store'});
      const config = await res.json();
      if (current !== attempt) return;
      if (local && config.preview === true) {
        token='local-preview-not-a-real-token'; ready=true;
        challenge.textContent='Local preview · submissions are simulated, no email is sent.';
        return;
      }
      if (!res.ok || typeof config.siteKey !== "string" || !/^[A-Za-z0-9_-]{10,100}$/.test(config.siteKey)) throw new Error();
      const script = document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
      script.onload = () => {
        if (current !== attempt) return;
        try { widget=window.turnstile.render(challenge,{sitekey:config.siteKey,'response-field':false,action:'enquiry',theme:document.body.classList.contains('care-light')?'light':'dark',appearance:'interaction-only',size:challenge.clientWidth < 300 ? 'compact' : 'flexible',
          callback:value=>{clearTimeout(timer);token=value;ready=true;retry.hidden=true;if(button.dataset.submitState!=='success' && ['checking','security'].includes(status.dataset.state))message('');},
          'refresh-expired':'auto','expired-callback':()=>{token='';ready=false;watchCheck();},
          'error-callback':()=>{token='';ready=false;message('Security check unavailable. Please try again or email us directly.','security');}}); } catch { message('Security check unavailable. Please email us directly.','security'); }
      };
      script.onerror=()=>current===attempt && message('Security check unavailable. Please email us directly.','security');
      document.head.append(script);
    } catch { if(current!==attempt)return; message('The enquiry form is not available right now. Please email hello@izzylabs.ca.','error'); }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || button.dataset.submitState === 'success') return;
    const invalid = controls.filter(field => !validate(field));
    if (invalid.length) { invalid[0].focus(); return; }
    for(const name of ['name','brief','email']) form.elements[name].value=form.elements[name].value.trim();
    if (!ready || !token) { message('Please complete the security check before sending.','security'); return; }
    const fields = new FormData(form);
    const data=Object.fromEntries(['name','email','service','referral','brief','website'].map(name=>[name, String(fields.get(name) ?? '')]));
    data.turnstileToken=token;
    if(fields.has('newsletter')) data.newsletter=true;
    const from=new URLSearchParams(location.search).get('from');
    if(['web-development-sudbury','ai-integration-canada','software-development-sudbury'].includes(from))data.source=from;
    clearTimeout(resetTimer);busy=true;button.disabled=true;form.setAttribute('aria-busy','true');buttonState('sending','Sending');message('');
    const started=Date.now();let accepted=false;
    try {
      const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(26000)});
      if (response.status === 429) { message('Too many attempts. Please wait a minute and try again.','error'); return; }
      const result=await response.json();
      await new Promise(resolve=>setTimeout(resolve,Math.max(0,(local?1600:650)-(Date.now()-started))));
      if(!response.ok||result.ok!==true){if(result.code?.startsWith('verification')) ready=false;message(result.error||'We could not send your message. Please try again.','error');return;}
      form.reset();accepted=true;buttonState('success','Message received');
      message(local?'Preview complete — no email sent.':result.newsletter==='subscribed'?'Message received. You are also subscribed to our newsletter.':result.newsletter==='pending'?'Message received. Check your inbox to confirm your subscription.':result.newsletter==='unconfirmed'?'Message received. Newsletter signup was not confirmed. You can sign up on Latest News.':'Message received.','success');
      // A tracking failure cannot reverse a successful delivery response.
      if (!local) { try { window.izzyAnalytics?.recordConfirmedEnquiry(); } catch {} }
    }catch{message('We could not confirm delivery. Your details are preserved. Please email us directly before retrying.','error');}
    finally{
      busy=false;button.disabled=false;form.removeAttribute('aria-busy');if(accepted){resetTimer=setTimeout(()=>buttonState('idle','Submit'),4500);}else buttonState('idle','Submit');
      if(!local && widget!==undefined) resetCheck();
    }
  });
  configure();
})();
