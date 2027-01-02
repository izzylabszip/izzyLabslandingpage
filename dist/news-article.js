(()=>{const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const menu=document.querySelector('#menu-panel'),toggle=document.querySelector('.menu-toggle'),theme=document.querySelector('.theme-toggle');
const background = document.querySelectorAll('main,footer');
const close=()=>{background.forEach(el=>el.inert=false);menu.hidden=true; document.body.classList.remove('menu-open');toggle.setAttribute('aria-expanded','false')};
toggle.addEventListener('click',()=>{if(!menu.hidden){close();return;}menu.hidden=false;background.forEach(el=>el.inert=true);document.body.classList.add('menu-open');toggle.setAttribute('aria-expanded','true');menu.querySelector('a').focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();toggle.focus()}});
theme.addEventListener('click',()=>{const light=document.body.classList.toggle('light');theme.setAttribute('aria-pressed',String(light));theme.setAttribute('aria-label',light?'Use dark theme':'Use light theme')});
function clock(){document.querySelector('.header-location').textContent='YYZ '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date())}clock();setInterval(clock,30000);
const dialog=document.querySelector('.article-info');document.querySelectorAll('[data-open-enquiry]').forEach(b=>b.onclick=()=>location.href='/contact');document.querySelectorAll('[data-care-info]').forEach(b=>b.onclick=()=>{const a=b.dataset.careInfo;
if(a==='careers'){location.assign('/careers');return;}
const content={careers:['Join our team','We’re building thoughtful digital products at izzyLabs. Future opportunities and details about working with us will appear here.'],privacy:['Privacy','This page will explain what information izzyLabs collects, how it is used, and how to contact us about your data. The full privacy notice is being prepared.'],accessibility:['Accessibility','We want our website to be welcoming and usable. This page will describe our accessibility approach and how to report barriers. A formal accessibility review is still to come.']};dialog.querySelector('h2').textContent=content[a][0];dialog.querySelector('p').textContent=content[a][1];dialog.showModal()});dialog.querySelector('button').onclick=()=>dialog.close();
const sky=document.querySelector("#cosmos"),ctx=sky.getContext("2d");
const field=document.createElement("canvas");
let sw=0,sh=0,pixelRatio=1,meteorFrame=0,nextMeteor=performance.now()+1800,meteors=[];
function drawCosmos(){
 sw=sky.clientWidth;sh=sky.clientHeight;if(!sw||!sh)return;
 pixelRatio=Math.min(devicePixelRatio||1,3);
 sky.width=field.width=Math.round(sw*pixelRatio);sky.height=field.height=Math.round(sh*pixelRatio);
 const c=field.getContext("2d");c.setTransform(pixelRatio,0,0,pixelRatio,0,0);c.fillStyle="#000";c.fillRect(0,0,sw,sh);
 let seed=91421;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const palette=["169,204,255","255,211,151","245,248,255","255,166,126"];
 const dot=(x,y,r,colour,alpha)=>{c.fillStyle=`rgba(${colour},${alpha})`;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 for(let i=0;i<Math.min(3600,sw*sh/430);i++){
  const x=random()*sw,y=random()*sh,b=random(),colour=palette[Math.floor(random()*palette.length)];
  dot(x,y,.22+b*.36,colour,.25+b*.7);
 }
 const foreground=Math.max(12,Math.min(34,Math.round(sw*sh/55000)));
 for(let i=0;i<foreground;i++){
  const x=random()*sw,y=random()*sh,b=.5+random()*.5,colour=palette[Math.floor(random()*palette.length)],radius=5+b*6;
  const glow=c.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,`rgba(${colour},.65)`);glow.addColorStop(.15,`rgba(${colour},.25)`);glow.addColorStop(.42,`rgba(${colour},.065)`);glow.addColorStop(1,`rgba(${colour},0)`);
  c.fillStyle=glow;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  // Thin diffraction rays provide sharp light rather than unfocused discs.
  for(const angle of [0,Math.PI/2,Math.PI/4,Math.PI*3/4]){
   const len=(angle>Math.PI/2?5:9)*b,dx=Math.cos(angle)*len,dy=Math.sin(angle)*len;
   const ray=c.createLinearGradient(x-dx,y-dy,x+dx,y+dy);
   ray.addColorStop(0,`rgba(${colour},0)`);ray.addColorStop(.5,`rgba(${colour},${.55*b})`);ray.addColorStop(1,`rgba(${colour},0)`);
   c.strokeStyle=ray;c.lineWidth=.55;c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x+dx,y+dy);c.stroke();
  }
  dot(x,y,.8+b*.5,"255,255,255",.98);
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(field,0,0);
}
function animateSky(t){
 if(!document.hidden && (document.body.classList.contains("menu-open") || !document.body.classList.contains("work-view")) && skyVisible){
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(field,0,0);
 if(!reduceMotion.matches){
  if(t>nextMeteor){meteors.push({start:t,x:Math.random()*.7,y:.02+Math.random()*.3,duration:1500+Math.random()*500});nextMeteor=t+4500+Math.random()*3500;}
  meteors=meteors.filter(m=>t-m.start<m.duration);
  for(const m of meteors){
   const p=(t-m.start)/m.duration,x=(m.x+p*.4)*sw,y=(m.y+p*.42)*sh,len=Math.min(240,sw*.22),dx=len*.85,dy=len*.5;
   ctx.save();ctx.scale(pixelRatio,pixelRatio);ctx.globalAlpha=Math.min(1,p*8,(1-p)*5);
   const trail=ctx.createLinearGradient(x-dx,y-dy,x,y);trail.addColorStop(0,"rgba(110,164,255,0)");trail.addColorStop(.7,"rgba(164,205,255,.5)");trail.addColorStop(1,"#fff");
   ctx.strokeStyle=trail;ctx.lineCap="round";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x,y);ctx.stroke();
   const head=ctx.createRadialGradient(x,y,0,x,y,7);head.addColorStop(0,"#fff");head.addColorStop(.2,"rgba(192,222,255,.85)");head.addColorStop(1,"rgba(130,187,255,0)");ctx.fillStyle=head;ctx.fillRect(x-7,y-7,14,14);
   ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,1.25,0,Math.PI*2);ctx.fill();ctx.restore();
  }
 } else {meteors=[];}
 }
 meteorFrame=requestAnimationFrame(animateSky);
}
let skyVisible=true;
new IntersectionObserver(entries=>{skyVisible=entries[0].isIntersecting;},{threshold:0}).observe(sky);
let skyResize;window.addEventListener("resize",()=>{clearTimeout(skyResize);skyResize=setTimeout(drawCosmos,100);});
drawCosmos();if(!reduceMotion.matches)meteorFrame=requestAnimationFrame(animateSky);
reduceMotion.addEventListener("change",()=>{cancelAnimationFrame(meteorFrame);drawCosmos();if(!reduceMotion.matches)meteorFrame=requestAnimationFrame(animateSky);});


})();
