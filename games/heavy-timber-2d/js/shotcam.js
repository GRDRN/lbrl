// The shot camera rides behind a bullet that is going to hit. This file holds its flight path and what is drawn over the scene:
// the bullet, its wake and the range readout. The binoculars' mask and labels are here too.
import {U,T,plate,fade,GOLD,ICE,GREY,INK} from './ui.js?v=7';
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x);
export const GZ=3.6; // power of the binoculars
export const flight=yd=>1.15+yd/400*.95; // seconds the ride lasts
// how far along the bullet's camera is (0 to 1 of the range) once u of the ride has passed; zf is how much larger the deer looks at the end
export const travel=(u,zf)=>(1-1/zf)*(1-(1-clamp(u))**1.6);
// where the bullet sits on screen: in from the rifle at lower right, alongside, then away from the camera into the deer
export function seat(u,cx,cy){const a=ease(clamp(u/.16)),b=clamp((u-.72)/.28)**1.5;return{x:cx+lerp(lerp(120,46,a),0,b),y:cy+lerp(lerp(92,37,a),0,b),s:lerp(lerp(1.9,.66,a),.03,b),b}}
const line=(x0,y0,x1,y1,w,c)=>{U.strokeStyle=c;U.lineWidth=w;U.beginPath();U.moveTo(x0,y0);U.lineTo(x1,y1);U.stroke()};
export function bullet(img,u,cx,cy,W,H,real){const q=seat(u,cx,cy);if(u>.16)q.x=cx+Math.min(q.x-cx,Math.max(12,W-40-cx));const fly=1-q.b,R=Math.hypot(W,H);U.save();U.lineCap='round';
 // air streaming past, outward from where the bullet is headed
 for(let i=0;i<34;i++){const v=Math.sin(i*91.7)*4373,r=v-Math.floor(v),a=i/34*6.283+r*.2,p=((real*(1.5+r)+r*7)%1)**2,r0=(.16+p*.62)*R,l=(.02+.09*p)*R;U.globalAlpha=.34*fly*p**.5;line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*(r0+l),cy+Math.sin(a)*(r0+l),.4+p*1.1,'#f4fbff')}
 // the wake: a twisting thread of vapour and rings of pressed air spreading back past the camera
 const tx=q.x+27*q.s,ty=q.y+20*q.s,dx=.80,dy=.60;for(let j=0;j<2;j++){U.beginPath();for(let i=0;i<=40;i++){const l=i/40*170*q.s,w=Math.sin(i*.5-real*26+j*3.14)*(1+i*.16)*q.s;U.lineTo(tx+dx*l-dy*w,ty+dy*l+dx*w)}U.globalAlpha=.42*fly;U.strokeStyle=fade(tx,ty,tx+dx*170*q.s,ty+dy*170*q.s,'#ffffff','#e8f4ff00');U.lineWidth=2.2*q.s;U.stroke()}
 for(let i=0;i<4;i++){const p=(real*1.7+i/4)%1,l=(-22+p*150)*q.s,r=(7+p*62)*q.s;U.globalAlpha=(1-p)*.55*fly;for(const[c,w,o]of[['#ffffff',1.1,0],['#28406a',.8,1.3]]){U.strokeStyle=c;U.lineWidth=w;U.beginPath();U.ellipse(q.x+dx*l,q.y+dy*l,(r+o)*.62,r+o,Math.atan2(dy,dx),0,7);U.stroke()}}
 // the shock wave: a pale cone trailing from the nose
 const nx=q.x-27*q.s,ny=q.y-21*q.s;for(const s of[-1,1]){const a=Math.atan2(dy,dx)+s*.50,l=150*q.s,ex=nx+Math.cos(a)*l,ey=ny+Math.sin(a)*l;U.globalAlpha=.55*fly;line(nx,ny,ex,ey,1.1*q.s+.3,fade(nx,ny,ex,ey,'#ffffff','#ffffff00'));U.globalAlpha=.3*fly;line(nx+1.6,ny+1.6*s,ex+3,ey+3*s,.9*q.s+.2,fade(nx,ny,ex,ey,'#1c3058','#1c305800'))}
 U.globalAlpha=1;const f=Math.floor(real*20)%12,s=150*q.s;U.drawImage(img,f%4*256,(f>>2)*256,256,256,q.x-s*.57,q.y-s*.57,s,s);U.restore()}
// cinema bars, and the range running down with the speed the bullet has left
export function readout(W,H,yd,left,fps,a,touch,hit){const h=17*a;U.fillStyle='#05060c';U.fillRect(-2,-2,W+4,h+2);U.fillRect(-2,H-h,W+4,h+4);if(a<1)return;const x=W*.05;T(yd+' YARD SHOT',x-3,4.6,9,GOLD);if(hit)return;plate(x-6,H-56,84,33,fade(x,0,x+84,0,'#0b0f1ce0','#0b0f1c66'),8);plate(x-8,H-56,2.5,33,'#f2a92c',8);T(String(Math.max(0,Math.round(left))),x+8,H-51,17,GOLD);T('YD TO GO',x+42,H-46.5,8,GREY);T(fps.toLocaleString('en-US')+' FPS',x+3,H-32,8.6,ICE);T(touch?'TAP TO SKIP':'CLICK TO SKIP',W-8,H-12.4,8,GREY,2)}
export function mask(W,H,q){const r=100,o=W<300?26:60,cy=H/2;U.save();U.globalAlpha=clamp(q*1.6);U.fillStyle='#05060c';U.fillRect(-2,-2,W+4,H+4);U.globalAlpha=1;U.globalCompositeOperation='destination-out';for(const s of[-1,1]){const x=W/2+s*o,g=U.createRadialGradient(x,cy,r*.86,x,cy,r);g.addColorStop(0,'#000');g.addColorStop(.6,'#000000b0');g.addColorStop(1,'#00000000');U.fillStyle=g;U.beginPath();U.arc(x,cy,r,0,7);U.fill()}U.restore()}
export function name(s,sub,x,y,W){U.font='italic 800 9.5px BC,sans-serif';const w=Math.max(U.measureText(s).width,U.measureText(sub).width*.95)+15;x=clamp(x,w/2+4,W-w/2-8);plate(x-w/2,y-23,w,22,'#0b0f1cd8',5);plate(x-w/2,y-1.6,w,1.6,'#5cd0ff',0);T(s,x+2,y-20.4,9.5,ICE,1);T(sub,x+2,y-10.8,8.6,GOLD,1)}
