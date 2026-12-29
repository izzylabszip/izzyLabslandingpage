(() => {
  const form = document.querySelector('form[data-contact-enhanced]');
  if (!form || location.pathname.replace(/\/$/,'') !== '/contact') return;
  const status = document.querySelector('#enquiry-status');
  const button = form.querySelector('button[type=submit]');
  const label = button.querySelector('[data-submit-label]');
  const challenge = document.querySelector('#enquiry-challenge');
  const retry = document.querySelector('#retry-check');
  retry.onclick = () => {
    retry.hidden = true;
    message('Checking…','checking');
    if (widget !== undefined && window.turnstile) window.turnstile.reset(widget);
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
  async function configure() {
    try {
      const res = await fetch('/api/enquiry-config', {cache:'no-store'});
      const config = await res.json();
      if (local && config.preview === true) {
        token='local-preview-not-a-real-token'; ready=true;
        challenge.textContent='Local preview · submissions are simulated, no email is sent.';
        return;
      }
      if (!res.ok || typeof config.siteKey !== "string" || !/^[A-Za-z0-9_-]{10,100}$/.test(config.siteKey)) throw new Error();
      const script = document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
      script.onload = () => {
        try { widget=window.turnstile.render(challenge,{sitekey:config.siteKey,'response-field':false,action:'enquiry',theme:document.body.classList.contains('care-light')?'light':'dark',appearance:'interaction-only',size:challenge.clientWidth < 300 ? 'compact' : 'flexible',
          callback:value=>{token=value;ready=true;retry.hidden=true;if(button.dataset.submitState!=='success' && ['checking','security'].includes(status.dataset.state))message('');},
          'refresh-expired':'auto','expired-callback':()=>{token='';ready=false;},
          'error-callback':()=>{token='';ready=false;message('Security check unavailable. Please try again or email us directly.','security');}}); } catch { message('Security check unavailable. Please email us directly.','security'); }
      };
      script.onerror=()=>message('Security check unavailable. Please email us directly.','security');
      document.head.append(script);
    } catch { message('The enquiry form is not available right now. Please email hello@izzylabs.ca.','error'); }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    for(const name of ['name','brief','email']) form.elements[name].value=form.elements[name].value.trim();
    if (!form.reportValidity()) return;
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
      if (!local) window.izzyAnalytics?.recordConfirmedEnquiry();
    }catch{message('We could not confirm delivery. Your details are preserved. Please email us directly before retrying.','error');}
    finally{
      busy=false;button.disabled=false;form.removeAttribute('aria-busy');if(accepted){resetTimer=setTimeout(()=>buttonState('idle','Submit'),4500);}else buttonState('idle','Submit');
      if(!local){token='';ready=false;if(widget!==undefined)window.turnstile?.reset(widget);}
    }
  });
  configure();
})();
