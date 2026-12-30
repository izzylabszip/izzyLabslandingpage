import { landDots } from './team-land.js';

const atlas = document.querySelector('.team-atlas');
const canvas = atlas.querySelector('canvas');
const clock = atlas.querySelector('time');
const note = atlas.querySelector('.team-location');
const picker = atlas.querySelector('.team-countries');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const regions = [
  ['Canada', 'America/Toronto', 1, 'Sudbury', -80.99, 46.49],
  ['United Kingdom', 'Europe/London', 1, 'London', -.13, 51.51],
  ['India', 'Asia/Kolkata', 1, 'Delhi', 77.21, 28.61],
  ['Australia', 'Australia/Sydney', 1, 'Sydney', 151.21, -33.87],
  ['United States', 'America/New_York', 1, 'New York', -74.01, 40.71],
  ['Nepal', 'Asia/Kathmandu', 3, 'Kathmandu', 85.32, 27.72]
];
const formats = regions.map(([,timeZone]) =>
  new Intl.DateTimeFormat('en-US', { timeZone, hour:'numeric', minute:'2-digit' }));
let index = 0, longitude = regions[0][4], latitude = regions[0][5], frame;
const radians = Math.PI / 180;
let visible=false,drawFrame=0,lastLight=document.body.classList.contains('care-light');
function queueDraw(){if(visible&&!drawFrame)drawFrame=requestAnimationFrame(()=>{drawFrame=0;draw();});}
function draw() {
  if(!visible||document.hidden||document.body.classList.contains("menu-open"))return;
  const width = canvas.clientWidth;
  if (!width) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pixels = Math.round(width * Math.min(devicePixelRatio,2));
  if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
  const center = width/2, radius = center-3;
  ctx.setTransform(pixels/width,0,0,pixels/width,0,0);
  ctx.clearRect(0,0,width,width);
  const light = document.body.classList.contains('care-light');
  const tilt = latitude*radians;
  function project(lon,lat) {
    const d=(lon-longitude)*radians, a=lat*radians, side=Math.cos(a)*Math.cos(d);
    return [center+radius*Math.cos(a)*Math.sin(d),
      center-radius*(Math.cos(tilt)*Math.sin(a)-Math.sin(tilt)*side),
      Math.sin(tilt)*Math.sin(a)+Math.cos(tilt)*side];
  }
  function circle(x,y,r,stroke=false) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);if(stroke)ctx.stroke();else ctx.fill();
  }
  ctx.fillStyle=light?'#ede9ee':'#15121b';
  ctx.strokeStyle=light?'#cec5d4':'#413948';
  circle(center,center,radius);circle(center,center,radius,true);
  ctx.fillStyle=light?'#796587':'#b7a3ce';
  for(let i=0;i<landDots.length;i+=2) {
    const [x,y,z]=project(landDots[i],landDots[i+1]);
    if(z>0) {ctx.globalAlpha=.28+.6*z;circle(x,y,Math.max(.75,radius*.0055));}
  }
  ctx.globalAlpha=1;
  regions.forEach((region,i)=>{
    const [x,y,z]=project(region[4],region[5]);
    if(z<=0)return;
    ctx.fillStyle=ctx.strokeStyle=light?'#523061':'#e7d5ff';
    circle(x,y,i===index?3.4:1.7);if(i===index)circle(x,y,7,true);
  });
}
function updateClock() {
  const now = new Date();
  const value=formats[index].format(now);
  if(clock.textContent!==value) {clock.dateTime=now.toISOString();clock.textContent=value;}
}
function select(i,animate) {
  cancelAnimationFrame(frame);
  index=i;
  const [country,,count,city,lon,lat]=regions[i];
  for(const [n,button] of Array.from(picker.children).entries())
    button.setAttribute('aria-pressed',String(n===i));
  note.textContent=count+' team '+(count===1?'member':'members')+' · '+country+' · '+city+' time';
  canvas.setAttribute('aria-label','Globe highlighting '+city+', '+country);
  updateClock();
  const startLon=longitude,startLat=latitude,start=performance.now();
  const distance=((lon-startLon+540)%360+360)%360-180;
  function turn(now) {
    const t=animate&&!motion.matches?Math.min(1,(now-start)/740):1;
    const eased=t*t*(3-2*t);
    longitude=startLon+distance*eased;latitude=startLat+(lat-startLat)*eased;
    draw();
    if(t<1)frame=requestAnimationFrame(turn);
  }
  turn(start);
}
regions.forEach(([name],i)=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=name;
  button.addEventListener('click',()=>select(i,true));
  picker.append(button);
});
select(0,false);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)queueDraw();}).observe(canvas);
new ResizeObserver(queueDraw).observe(atlas);
let menuWasOpen=document.body.classList.contains('menu-open');
new MutationObserver(()=>{
 const light=document.body.classList.contains('care-light'),menu=document.body.classList.contains('menu-open');
 if(light!==lastLight||menuWasOpen!==menu){lastLight=light;menuWasOpen=menu;queueDraw();}
}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateClock();queueDraw();}});
setInterval(()=>{if(visible&&!document.hidden)updateClock();},1000);
