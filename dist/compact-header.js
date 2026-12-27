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
 const sync=()=>{smooth?.resize();smooth?.scrollTo(window.scrollY,{immediate:true,force:true});paint();};
 addEventListener('scroll',paint,{passive:true});
 addEventListener('pageshow',sync);
 addEventListener('resize',sync,{passive:true});
 document.addEventListener('contentroutechange',()=>{sync();requestAnimationFrame(sync);});
 document.addEventListener('izzylabs:layoutchange',sync);
 reduced.addEventListener('change',()=>{setMotion();sync();});
 // Native browser scrolling in dialogs, menus, horizontal scrollers and touch.
 setMotion();paint();
})();
