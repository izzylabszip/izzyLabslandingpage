// Shared design system: 645×54 desktop rail, no rail on Contact.
// Lenis smooth wheel motion, native touch/keyboard and reduced-motion fallback.
(()=>{
 const bar=document.querySelector('.site-header,header.top');
 if(!bar)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const isContact=()=>document.body.classList.contains('contact-view')||location.pathname.replace(/\/$/,'')==='/contact';
 const paint=()=>{
  const contact=isContact();
  bar.toggleAttribute('data-rail',!contact);
  if(contact){bar.removeAttribute('data-compact');bar.style.removeProperty('--shrink');return;}
  const t=Math.max(0,Math.min(1,scrollY/Math.max(1,Math.min(320,document.documentElement.scrollHeight-innerHeight))));
  const p=reduced.matches?Number(t>.5):t;
  bar.style.setProperty('--shrink',p.toFixed(4));
  if(innerWidth>=781&&bar.classList.contains('site-header')){
   const offset=Math.max(12,(innerWidth-645)/2)*p,scale=(innerWidth-2*offset)/innerWidth;
   bar.style.setProperty('--rail-offset',offset+'px');
   bar.style.setProperty('--rail-scale',scale.toFixed(5));
   bar.style.setProperty('--rail-y',(12*p)+'px');
   bar.style.setProperty('--rail-rx',(27*p/scale)+'px');
  }
  bar.toggleAttribute('data-compact',p>0);
 };
 let smooth;
 const overlay=()=>document.body.classList.contains('has-overlay')||document.body.classList.contains('menu-open')||!!document.querySelector('dialog[open]');
 const setMotion=()=>{
  if(smooth){smooth.destroy();smooth=undefined;}
  if(!reduced.matches&&typeof Lenis!=='undefined'){
   smooth=new Lenis({autoRaf:true,lerp:.1,smoothWheel:true,syncTouch:false,
    prevent:n=>!!n.closest?.('dialog,.menu-panel,.mobile-menu,.table-wrap,.studio-photo-strip,[data-lenis-prevent]'),
    virtualScroll:()=>!overlay()});
  }
 };
 let paintFrame=0,syncFrame=0;
 const queuePaint=()=>{if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;paint();});};
 const sync=()=>{if(!syncFrame)syncFrame=requestAnimationFrame(()=>{syncFrame=0;smooth?.resize();smooth?.scrollTo(window.scrollY,{immediate:true,force:true});queuePaint();});};
 window.izzyResetRouteScroll=()=>{
  if(syncFrame){cancelAnimationFrame(syncFrame);syncFrame=0;}
  if(smooth)smooth.scrollTo(0,{immediate:true,force:true});
  else if(scrollY)window.scrollTo({left:0,top:0,behavior:'instant'});
  bar.removeAttribute('data-compact');bar.style.setProperty('--shrink','0');
 };
 let hadOverlay=overlay();
 new MutationObserver(()=>{
  const active=overlay();
  if(active&&!hadOverlay)smooth?.scrollTo(window.scrollY,{immediate:true,force:true});
  hadOverlay=active;
 }).observe(document.body,{attributes:true,attributeFilter:["class"]});
 addEventListener('scroll',queuePaint,{passive:true});
 addEventListener('pageshow',sync);
 addEventListener('resize',sync,{passive:true});
 document.addEventListener('contentroutechange',sync);
 document.addEventListener('izzylabs:layoutchange',sync);
 reduced.addEventListener('change',()=>{setMotion();sync();});
 // Native browser scrolling in dialogs, menus, horizontal scrollers and touch.
 setMotion();paint();
})();
