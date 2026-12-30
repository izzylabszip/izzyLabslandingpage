"use strict";
// Render the exact paused shine off the UI thread. No animation runs here.
let base,reflection,frame,light,ctx,scratch;
self.onmessage=event=>{
 const {type,request,progress}=event.data;
 if(type==="init"){
  base?.close();reflection?.close();base=event.data.base;reflection=event.data.reflection;
  frame=new OffscreenCanvas(base.width,base.height);light=new OffscreenCanvas(base.width,base.height);
  ctx=frame.getContext("2d");scratch=light.getContext("2d");
  self.postMessage({type:"ready"});return;
 }
 if(type!=="render"||!frame||!ctx||!scratch)return;
 const w=base.width,h=base.height;
 scratch.globalCompositeOperation="source-over";scratch.clearRect(0,0,w,h);scratch.drawImage(reflection,0,0,w,h);
 const a=105*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),len=4*w*Math.abs(dx)+h*Math.abs(dy);
 const cx=2*w-3*w*(1-progress),cy=h/2;
 const gradient=scratch.createLinearGradient(cx-dx*len/2,cy-dy*len/2,cx+dx*len/2,cy+dy*len/2);
 for(const [stop,alpha] of [[.25,0],[.44,136/255],[.50,1],[.56,136/255],[.75,0]])gradient.addColorStop(stop,"rgba(255,255,255,"+alpha+")");
 scratch.globalCompositeOperation="destination-in";scratch.fillStyle=gradient;scratch.fillRect(0,0,w,h);
 ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0,w,h);
 ctx.globalCompositeOperation="screen";ctx.drawImage(light,0,0,w,h);ctx.globalCompositeOperation="source-over";
 const bitmap=frame.transferToImageBitmap();
 self.postMessage({type:"frame",request,bitmap},[bitmap]);
};
