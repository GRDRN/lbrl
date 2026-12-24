// Crisp overlay drawing: slanted type, plates, bars and impact bursts, in the game's own units on a canvas at screen resolution.
export let U;let q=1;
export const setUI=(ctx,scale)=>{U=ctx;q=scale};
export const clear=()=>{U.setTransform(1,0,0,1,0,0);U.clearRect(0,0,U.canvas.width,U.canvas.height);U.setTransform(q,0,0,q,0,0);U.globalAlpha=1;U.imageSmoothingEnabled=true;U.imageSmoothingQuality='high'};
export const INK='#0b0f1c',GOLD=['#fff3b8','#f2a92c'],ICE=['#ffffff','#a9d4ee'],RED=['#ffd0b8','#f0452e'],LEAF=['#f2ffc8','#7cc04a'],GREY=['#dfe6f0','#93a2b8'];
const font=(s,plain)=>U.font=plain?`700 ${s}px BC,sans-serif`:`italic 800 ${s}px BC,sans-serif`;
export const wide=(s,size,plain)=>{font(size,plain);return U.measureText(s).width};
// text hung from its cap line; al 0 left, 1 centre, 2 right
export function T(s,x,y,size=11,c=ICE,al=0,o={}){font(size,o.plain);U.textAlign=['left','center','right'][al];U.textBaseline='alphabetic';U.lineJoin='round';y+=size*.72;if(o.line!==0){U.lineWidth=size*(o.line||.2);U.strokeStyle=o.ink||INK;U.strokeText(s,x,y+size*.03)}
 if(Array.isArray(c)){const g=U.createLinearGradient(0,y-size*.72,0,y);g.addColorStop(.15,c[0]);g.addColorStop(1,c[1]);U.fillStyle=g}else U.fillStyle=c;U.fillText(s,x,y)}
// a slanted panel; k is how far the top leans right
export function plate(x,y,w,h,c=INK,k=h*.28){U.fillStyle=c;U.beginPath();U.moveTo(x+k,y);U.lineTo(x+w+k,y);U.lineTo(x+w,y+h);U.lineTo(x,y+h);U.fill()}
export const fade=(x0,y0,x1,y1,...c)=>{const g=U.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g};
export function bar(x,y,w,h,f,c){plate(x-1,y-1,w+2,h+2,'#0b0f1ccc');plate(x,y,w,h,'#ffffff22');if(f>0){plate(x,y,w*f,h,Array.isArray(c)?fade(0,y,0,y+h,...c):c);plate(x+h*.2,y,Math.max(0,w*f-h*.1),h*.35,'#ffffff55')}}
// the impact: a hard star for a few frames, then a ring and sparks thrown outward
export function burst(b,W,H){const{x,y,t,p,seed,c}=b;U.save();U.translate(x,y);U.globalCompositeOperation='lighter';const rnd=i=>{const v=Math.sin(seed*91+i*47.3)*4373;return v-Math.floor(v)};
 if(t<.2){const a=1-t/.2,s=(30+40*p)*(.55+t*3.4);U.fillStyle=c[1];star(s*1.25,.13+a*.1,9,rnd,0);U.fill();U.fillStyle='#fff';star(s*.8*a+4,.22,9,rnd,0);U.fill()}
 if(t>.03&&t<.5){const u=(t-.03)/.47,r=(1-(1-u)**3)*(46+58*p);U.globalAlpha=1-u;U.strokeStyle=c[0];U.lineWidth=7*(1-u)*p+.4;U.beginPath();U.ellipse(0,0,r,r*.82,0,0,7);U.stroke();U.globalAlpha=1}
 if(t<.6)for(let i=0;i<22*p+5;i++){const a=rnd(i)*6.28,v=(50+130*rnd(i+50))*(1-(1-t/.6)**2.4)*p,l=(1-t/.6)*(5+13*rnd(i+90)),cx=Math.cos(a),cy=Math.sin(a)*.85;U.strokeStyle=i%3?c[1]:'#fff';U.lineWidth=(1-t/.6)*(.8+1.3*rnd(i+7));U.beginPath();U.moveTo(cx*v,cy*v+t*t*70);U.lineTo(cx*(v+l),cy*(v+l)+t*t*70);U.stroke()}
 if(p>.8&&t<.34){U.globalAlpha=(1-t/.34)*.6;U.fillStyle='#fff';const R=Math.hypot(W,H);for(let i=0;i<30;i++){const a=i/30*6.28+rnd(i+Math.floor(t*24)*31)*.2,w=.004+.018*rnd(i+3),r0=(.24+.22*rnd(i+11))*R;U.beginPath();U.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);U.lineTo(Math.cos(a-w)*R,Math.sin(a-w)*R);U.lineTo(Math.cos(a+w)*R,Math.sin(a+w)*R);U.fill()}}
 U.restore()}
function star(r,inner,n,rnd){U.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI+rnd(1),R=i%2?r*inner:r*(.55+.45*rnd(i));U.lineTo(Math.cos(a)*R,Math.sin(a)*R*.85)}U.closePath()}
