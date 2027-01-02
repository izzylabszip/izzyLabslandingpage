(() => {
 const decorativePhotos = () => document.querySelectorAll('#about-title img').forEach(img=>img.alt='');
 decorativePhotos();
 document.addEventListener('contentroutechange',decorativePhotos);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting)target.classList.add('is-visible');}),{threshold:.08});
 document.querySelectorAll('[data-studio-reveal]').forEach(el=>reveal.observe(el));
 if(!reduced.matches)document.body.classList.add('studio-motion');
 let frame=0;
 function update(){frame=0;if(document.body.classList.contains('menu-open'))return;document.querySelectorAll('.studio-page:not([hidden]) [data-expand]').forEach(el=>{
   const p=Math.max(0,Math.min(1,(innerHeight-el.getBoundingClientRect().top)/(innerHeight*.9)));
   const percent=reduced.matches?94:(innerWidth<781?92:65)+p*(innerWidth<781?8:35);
   // Preserve the exact centered width and crop, but translate rather than reflow the left edge.
   el.style.width=percent+'%';
   el.style.marginInlineStart='0';
   el.style.marginInlineEnd='auto';
   el.style.translate=((100-percent)/(2*percent)*100)+'% 0';
 });}
 function queue(){if(!frame&&!document.body.classList.contains('menu-open'))frame=requestAnimationFrame(update);}
 let menuOpen=document.body.classList.contains('menu-open');
 new MutationObserver(()=>{const open=document.body.classList.contains('menu-open');if(open===menuOpen)return;menuOpen=open;if(open){cancelAnimationFrame(frame);frame=0;}else queue();}).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});document.addEventListener('contentroutechange',queue);
 reduced.addEventListener('change',()=>{document.body.classList.toggle('studio-motion',!reduced.matches);queue();});
 queue();
})();
