"use strict";
(() => {
  const casePage = document.querySelector('#work-carenearby');
  const preview = document.querySelector('.care-hover-cover');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const careLinks = document.querySelectorAll('.home-work-list [data-home-project],.menu-projects [data-home-project],[data-all-work]');
  const backdrop=document.querySelector('.care-hover-backdrop');
  const covers={
    care:{name:'CareNearby',route:'#work-carenearby',image:'./assets/carenearby/logo-cover.webp',category:'Product Design, Healthcare',copy:['Care that feels personal.','Support that stays close.','A simpler way to connect.']},
    glow:{name:'Gloww',route:'#work-glow',image:'./assets/glow/cover.webp',category:'Product Design, Beauty',copy:['Discover your next favourite.','Make a little time for you.','Beauty, on your terms.']},
    lami:{name:'Lami Nepal',route:'#work-lami',image:'./assets/lami/cover.webp',category:'Product Design, Matchmaking',copy:['A familiar tradition.','A thoughtful digital experience.','A meaningful new beginning.']},
    all:{name:'All work',route:'#all-work',image:'./assets/izzylabs-infinity-chrome.png',category:'Originals & partnerships',copy:[]}
  };
  const wideImage = image => image.replace('.webp','-wide.webp');
  // Decode the three hover scenes ahead of the first pointer sweep.
  function warmCovers() {
    if (!finePointer.matches || document.querySelector('.home-work-list').offsetWidth === 0) return;
    for (const key of ['care','glow','lami']) {
      const image = new Image();
      image.src = wideImage(covers[key].image);
      image.decode().catch(() => {});
    }
  }
  if ('requestIdleCallback' in window) requestIdleCallback(warmCovers,{timeout:1800});
  else setTimeout(warmCovers,700);
  let previewKey='care',transitionDestination=null;
  function setPreview(key) {
    if(!covers[key]||preview.dataset.preview===key)return;
    previewKey=key;const p=covers[key];
    preview.href=pagePath(p.route);preview.setAttribute('aria-label',key==='all'?'Explore all work':'Open '+p.name+' case study');
    preview.dataset.preview=key;backdrop.dataset.preview=key;
    preview.querySelector('img').src=p.image;
    backdrop.querySelector('img').src=key==='all'?p.image:wideImage(p.image);
    preview.querySelector('strong').textContent=p.name;
    const label=preview.querySelector('p');label.firstChild.textContent=p.category+' ';
    backdrop.querySelector('h2').textContent=p.name;
    backdrop.querySelector('.care-cover-category').textContent=p.category;
    backdrop.querySelector('.care-cover-description').replaceChildren(...p.copy.flatMap((line,i)=>i?[document.createElement('br'),document.createTextNode(line)]:[document.createTextNode(line)]));
  }
  // Inline SVG avoids missing arrow glyphs in the display/font fallbacks.
  document.querySelectorAll('.care-help-links [aria-hidden]').forEach(icon => {
    icon.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 18 18 6M6 6h12v12"/></svg>';
  });
  let hideTimer = 0, transition = null, transitionLayer = null, transitionToken = 0;
  function hidePreview(immediate=false) {
    clearTimeout(hideTimer);
    if(preview.hasAttribute('data-route-dismissed')&&!document.body.classList.contains('care-preview-active'))return;
    if(immediate===true){
      for(const element of [preview,backdrop]){
        if(element.hasAttribute('data-route-dismissed'))continue;
        element.setAttribute('data-route-dismissed','');
        element.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
      }
    }
    document.body.classList.remove('care-preview-active','work-preview-all');
    backdrop.style.backgroundImage='';
    preview.setAttribute('aria-hidden', 'true');
    preview.tabIndex = -1;
  }
  function showPreview(key=previewKey) {
    clearTimeout(hideTimer);
    if (transitionLayer || ((document.body.classList.contains('case-view') || document.body.classList.contains('info-view') || document.body.classList.contains('work-view')) && !document.body.classList.contains('menu-open'))) return;
    preview.removeAttribute('data-route-dismissed');backdrop.removeAttribute('data-route-dismissed');
    const active=document.body.classList.contains('care-preview-active');
    if(active && key===previewKey)return;
    const previous=previewKey;
    setPreview(key);
    if(!motion.matches && key!=='all') {
      const art=backdrop.querySelector('img');
      const ease='cubic-bezier(.16,1,.3,1)';
      art.getAnimations().forEach(animation=>animation.cancel());
      art.animate([{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:950,easing:ease});
      if(active) {
        // Keep the outgoing photograph below the incoming one during the dissolve.
        if(previous!=='all') backdrop.style.backgroundImage='url("'+wideImage(covers[previous].image)+'")';
        art.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease-out'});
        for(const el of [preview,preview.firstElementChild,preview.lastElementChild]) el.getAnimations().forEach(animation=>animation.cancel());
        preview.animate([{clipPath:'inset(100% 0 0 0 round 12px)'},{clipPath:'inset(0 0 0 0 round 12px)'}],{duration:800,easing:ease});
        preview.firstElementChild.animate([{transform:'translateY(12%) scale(1.08)'},{transform:'none'}],{duration:1000,easing:ease});
        preview.lastElementChild.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:650,easing:ease});
      }
    }
    document.body.classList.toggle('work-preview-all',key==='all');
    document.body.classList.add('care-preview-active');
    preview.setAttribute('aria-hidden', 'false');
    preview.tabIndex = 0;
  }
  const deferHide = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hidePreview, 1400); };
  careLinks.forEach(link => {
    const key=link.hasAttribute('data-all-work')?'all':link.dataset.homeProject;
    link.addEventListener('pointerenter', () => { if (finePointer.matches) showPreview(key); });
    link.addEventListener('pointerleave', deferHide);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) showPreview(key); });
    link.addEventListener('blur', deferHide);
  });
  preview.addEventListener('pointerenter', () => showPreview());
  preview.addEventListener('pointerleave', deferHide);
  preview.addEventListener('focus', () => showPreview());
  preview.addEventListener('blur', deferHide);
  preview.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if(previewKey==='all')window.openStudioCase('all');else openProject(previewKey);
  });
  document.querySelector('.menu-toggle').addEventListener('click', () => {clearTransition();hidePreview(true);});
  document.querySelectorAll('[data-all-work]').forEach(link=>link.addEventListener('click',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();window.openStudioCase('all');}));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') {clearTransition();hidePreview(true);} });
  document.addEventListener('pointerdown', event => {
    if (!preview.contains(event.target) && !event.target.closest('[data-home-project],[data-all-work]')) hidePreview();
  });
  // Move a stable box using transforms instead of changing layout on every frame.
  // Counter-scale the artwork so the crop follows the window without distortion.
  const layerFrames = new WeakMap();
  function renderBox(layer,box) {
    const info=layerFrames.get(layer);
    if(!info)return;
    const w=Math.max(1,box.width),h=Math.max(1,box.height);
    const sx=w/info.width,sy=h/info.height;
    layer.style.transform='translate3d('+box.left+'px,'+box.top+'px,0) scale('+sx+','+sy+')';
    const radius=box.borderRadius||0;
    layer.style.borderRadius=(radius/sx)+'px / '+(radius/sy)+'px';
    const cover=Math.max(w/info.artWidth,h/info.artHeight);
    info.art.style.transform='translate(-50%,-50%) scale('+cover/sx+','+cover/sy+')';
  }
  function tweenBox(layer, from, to, duration) {
    let raf = 0, reject, done = false;
    const finished = new Promise((resolve, fail) => {
      reject = fail;
      const started = performance.now();
      const tick = now => {
        const progress = Math.min(1,(now-started)/duration);
        const eased = progress < .5 ? 4*progress**3 : 1-((-2*progress+2)**3)/2;
        const box={};
        for (const key of ['left','top','width','height','borderRadius']) {
          const a = from[key] || 0, b = to[key] || 0;
          box[key]=a+(b-a)*eased;
        }
        renderBox(layer,box);
        if (progress === 1) { done = true; resolve(); }
        else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return {finished,cancel(){cancelAnimationFrame(raf);if(!done){done=true;reject(new DOMException('Transition cancelled','AbortError'));}}};
  }
  function clearTransition() {
    if(!transitionLayer&&!transitionDestination&&!transition)return;
    transitionToken++;
    if (transition) { transition.cancel(); transition = null; }
    if (transitionLayer) { transitionLayer.remove(); transitionLayer = null; }
    document.body.classList.remove('care-transitioning', 'care-revealing');
    transitionDestination=null;
    // Heavy 3D initialization must not steal frames from the page entrance.

  }
  window.openStudioCase = async (key='care') => {
    if(!covers[key])return;
    if (transitionLayer) return;
    const destination=covers[key].route;
    const styles=window.izzyPageStyles;
    const ticket=styles?.begin();
    // Keep the cover animation immediate; load destination styling concurrently.
    const styleReady=styles&&!styles.ready?styles.ensure().then(()=>true,()=>false):null;

    const targetPage=document.querySelector(destination);
    transitionDestination=destination;
    if (projectDialog.open) projectDialog.close();
    const bounds = preview.getBoundingClientRect();
    // Touch entry uses the same visible-sized card, without requiring a hover first.
    const width = Math.min(bounds.width || 280, innerWidth - 32);
    const start = {left:innerWidth-width-16,top:innerHeight-width/1.6-16,width,height:width/1.6};
    if (finePointer.matches && bounds.width) Object.assign(start,{left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height});
    const alreadyHere = routeId() === destination;
    const animate = !motion.matches && !alreadyHere;
    const token = ++transitionToken;
    if (animate) {
      transitionLayer = document.createElement('div');
      transitionLayer.className = 'care-transition-layer';
      if(key!=='all')transitionLayer.dataset.appArt=key;
      transitionLayer.setAttribute('aria-hidden', 'true');
      const artwork = new Image();artwork.alt='';artwork.decoding='async';
      artwork.src=covers[key].image.replace('.webp','-hero.webp');
      transitionLayer.append(artwork);
      const ratio=key==='all'?1620/971:1672/941;
      const artWidth=innerWidth,artHeight=innerWidth/ratio;
      layerFrames.set(transitionLayer,{width:innerWidth,height:innerHeight,artWidth,artHeight,art:artwork});
      Object.assign(transitionLayer.style,{left:'0',top:'0',width:innerWidth+'px',height:innerHeight+'px',transformOrigin:'top left',willChange:'transform'});
      Object.assign(artwork.style,{position:'absolute',left:'50%',top:'50%',width:artWidth+'px',height:artHeight+'px',maxWidth:'none',transformOrigin:'center',willChange:'transform'});
      renderBox(transitionLayer,{...start,borderRadius:12});
      document.body.append(transitionLayer);
      document.body.classList.add('care-transitioning');
    }
    closeMenu(false,true); hidePreview(true);
    const navigate = () => { if (!alreadyHere) history.pushState(null, '', pagePath(destination)); routeView(); };
    if (!animate) {
      if(styleReady){
        const ok=await styleReady;
        if(token!==transitionToken||!styles.current(ticket)){if(token===transitionToken)clearTransition();return;}
        if(!ok){location.assign(pagePath(destination));return;}
      }
      navigate();transitionDestination=null;return;
    }
    const full = {left:0,top:0,width:innerWidth,height:innerHeight};
    try {
      // First fill the viewport. Do not reveal the destination until the cover is full.
      transition = tweenBox(transitionLayer,{...start,borderRadius:12},full,660);
      await transition.finished;
      if (token !== transitionToken) return;
      renderBox(transitionLayer,full);
      transition.cancel(); transition = null;
      if(styleReady){
        const ok=await styleReady;
        if(token!==transitionToken||!styles.current(ticket))return;
        if(!ok){location.assign(pagePath(destination));return;}
      }
      navigate();
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (token !== transitionToken || targetPage.hidden) return;
      document.body.classList.add('care-revealing');
      const end = targetPage.querySelector('.care-hero-media').getBoundingClientRect();
      transition = tweenBox(transitionLayer,full,end,820);
      await transition.finished;
    } catch (error) {
      // An explicit cancel is expected on back/resize; surface other failures.
      if (error.name !== 'AbortError') console.warn('CareNearby entrance:', error.message);
    }
    finally { if (token === transitionToken) clearTransition(); }
  };
  window.openCareCase=()=>window.openStudioCase('care');
  window.addEventListener('resize', () => {
    if (!transitionLayer) return;
    const destination=transitionDestination;
    clearTransition();
    if (destination&&routeId()!==destination) navigatePage(destination);
  });
  // A competing route must cancel the old entrance before the destination is painted.
  window.addEventListener('popstate', clearTransition, {capture:true});
  document.addEventListener('contentroutewillchange', event => {
    if (transitionDestination && event.detail.id !== transitionDestination) clearTransition();
    hidePreview(true);
  });
  const reveals = [...document.querySelectorAll('.care-case [data-care-reveal]')];
  if ('IntersectionObserver' in window && !motion.matches) {
    document.body.classList.add('care-motion-ready');
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }), {threshold: .12});
    reveals.forEach(element => revealObserver.observe(element));
  }

  const infoDialog = document.querySelector('.care-info-dialog');
  const infoContent = {
    careers: ['Join our team', 'We’re building thoughtful digital products at izzyLabs. Future opportunities and details about working with us will appear here.'],
    privacy: ['Privacy', 'This page will explain what information izzyLabs collects, how it is used, and how to contact us about your data. The full privacy notice is being prepared.'],
    accessibility: ['Accessibility', 'We want our website to be welcoming and usable. This page will describe our accessibility approach and how to report barriers. A formal accessibility review is still to come.']
  };
  let infoTrigger = null;
  document.querySelectorAll('[data-care-info]').forEach(button => button.addEventListener('click', () => {
    const [title,copy] = infoContent[button.dataset.careInfo];
    infoTrigger = button;
    infoDialog.querySelector('h2').textContent = title;
    infoDialog.querySelector('[data-care-info-copy]').textContent = copy;
    infoDialog.showModal(); document.body.classList.add('has-overlay');
  }));
  infoDialog.querySelector('.care-info-close').addEventListener('click',()=>infoDialog.close());
  infoDialog.addEventListener('click',event=>{if(event.target===infoDialog){const r=infoDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)infoDialog.close();}});
  infoDialog.addEventListener('close',()=>{syncScrollLock();infoTrigger?.focus({preventScroll:true});});

const quiet=matchMedia('(prefers-reduced-motion: reduce)');
// Retain the existing still when media delivery or autoplay fails.
function showStill(v) {
  if (!v.isConnected || !v.dataset.poster) return;
  v.style.opacity = '0';
  v.parentElement.style.backgroundImage = 'url("' + v.dataset.poster + '")';
  v.parentElement.style.backgroundSize = getComputedStyle(v).objectFit;
  v.parentElement.style.backgroundPosition = 'center';
  v.parentElement.style.backgroundRepeat = 'no-repeat';
}
const sync=v=>{if(v.error || quiet.matches||document.hidden||casePage.hidden||document.body.classList.contains("has-overlay")||!v.inFrame)v.pause();else {if(!v.src)v.src=v.dataset.src;v.play().catch(err=>{if(err.name!=='AbortError' && v.paused)showStill(v)})}}
const io=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting})=>{v.inFrame=isIntersecting;if(isIntersecting){
    v.parentElement.classList.add('seen');
    if(!v.poster) v.poster=v.dataset.poster;
  }sync(v)}));
const observe=v=>{v.muted=true;v.autoplay=false;
  v.addEventListener('error',()=>showStill(v));
  v.addEventListener('playing',()=>{
    if(v.style.opacity!=='0')return;
    v.style.removeProperty('opacity');
    for(const prop of ['image','size','position','repeat'])v.parentElement.style.removeProperty('background-'+prop);
  });
  io.observe(v)};
document.querySelectorAll('.cn-studio-options').forEach(group=>{
 const panel=group.parentElement;
 const buttons=[...group.querySelectorAll('button')];
 buttons.forEach((btn,index)=>btn.onclick=()=>{
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 if(panel.matches('.cn-lens')){
 panel.style.setProperty('--focusY',[25.5,33,48.5][index]+'%');
 panel.style.setProperty('--focusH',[7.5,15.5,16][index]+'%');
 panel.querySelector('p').textContent=['The hourly rate and minimum visit length appear together.','Training and checks sit just below the worker’s name.','Families can match specific tasks to the support offered.'][index];
 }else panel.querySelectorAll('img').forEach((im,i)=>im.setAttribute('aria-hidden',String(i!==index)));
 });
});
const vids={forEach:fn=>document.querySelectorAll('.cn-frame video').forEach(fn)};
vids.forEach(observe);
const mq=matchMedia('(max-width:730px)'),booking=document.querySelector('#booking-film');
function selectFilm(){const prev=booking.querySelector('figure');if(prev){let v=prev.querySelector('video');io.unobserve(v);v.pause();prev.remove()}
booking.append(booking.querySelectorAll('template')[Number(mq.matches)].content.cloneNode(true));observe(booking.querySelector('video'))}
selectFilm();mq.onchange=selectFilm;
quiet.onchange=()=>vids.forEach(sync);document.addEventListener('visibilitychange',()=>vids.forEach(sync));

new MutationObserver(()=>vids.forEach(sync)).observe(document.body,{attributes:true,attributeFilter:['class']});
motion.addEventListener('change',()=>{if(motion.matches)document.body.classList.remove('care-motion-ready')});
})();
