// Heavy Timber 2D: River Crossing. A side-on hunt in 16-bit pixel art that scrolls and animates at full display speed.
import {text,box,width} from './text.js';
import {Sound} from './sound.js';
import {solve} from './ballistics.js';
const $=i=>document.getElementById(i),cv=$('c'),X=cv.getContext('2d',{alpha:false}),S=new Sound(),R=Math.random,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x),KEY='heavy-timber-16';
const H=224,ZOOM=2.5,SPAN=1100; // every layer is drawn at 1x, and again at 2.5x with finer detail for the scope
// how far each sheet slides (f) and where it hangs (y); w is its width
const LAYERS={sky:[.05,0],mtn:[.18,24],far:[.34,22],bank:[.65,0],shore:[1,164],fore:[1.3,-12]};
// where deer walk: sliding speed, ground line, pixels per metre, yards away
const LANES=[{f:.65,y:138,ppm:24,z:60,yd:90},{f:.82,y:174,ppm:38,z:95,yd:50,wade:.30},{f:1,y:207,ppm:58,z:145,yd:25}];
const KIND={doe:{name:'Doe',lb:138,pts:0,net:0},young:{name:'Young buck',lb:168,pts:6,net:78.25},mature:{name:'Mature buck',lb:256,pts:12,net:181.75},king:{name:'The Governor',lb:546,pts:12,net:241.875}};
const A={walk:[0,24],run:[24,16],graze:[40,8],nib:[48,4],look:[52,7],flick:[59,4],fall:[63,14]};
const GUN={v:3060,bc:.433,gr:130},MAG=4,DAY=170;
let W=398,k=4,img={},info={},mode='load',t=0,cam=0,aim={x:199,y:120},scope=0,scoped=false,hold=false,air=1,deer=[],parts=[],fx=[],bullet=null,mag=MAG,cyc=0,kick=0,shake=0,clock=0,tags=3,score=0,bag=[],shots=0,spawnT=0,seen=0,wind={mph:4,a:0},msg=null,card=null,touch=matchMedia('(pointer:coarse)').matches,callT=0,best=0,view={z:1,ax:0,ay:0,cx:0,cy:0},sx=0,sy=0;
try{best=+localStorage.getItem(KEY)||0}catch{}

const load=n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(img[n]=i);i.onerror=no;i.src=`assets/${n}.webp`});
async function boot(){const L=['logo','g270'];for(const n of[...Object.keys(LAYERS),'water','glint0','glint1','mist'])L.push(n,n+'z');for(const n in KIND)for(const l of LANES)L.push(n+l.ppm,n+l.z);let d=0;
 await Promise.all([...L.map(n=>load(n).then(()=>{d++;if(mode==='load')loading(d/L.length)})),...[...Object.keys(KIND),'g270'].map(async n=>info[n]=await(await fetch(`assets/${n}.json`)).json())]);title()}
function size(){const w=innerWidth,h=innerHeight,p=h>w*1.05;$('app').classList.toggle('port',p);W=p?256:clamp(Math.round(H*w/h),300,520);const px=(p?w*H/W:h)*devicePixelRatio;k=clamp(Math.round(px/H),2,5);cv.width=W*k;cv.height=H*k;cv.style.height=p?w*H/W+'px':'100%';X.imageSmoothingEnabled=false;aim.x=clamp(aim.x,8,W-8)}
addEventListener('resize',size);

// ---- drawing: positions are in game pixels but land on real screen pixels, so slow movement stays smooth
const P=v=>Math.round(v*k),VX=x=>(x-view.ax)*view.z+view.cx,VY=y=>(y-view.ay)*view.z+view.cy;
const flat=(i,x,y,z=1)=>X.drawImage(i,P(x),P(y),Math.round(i.width*z*k),Math.round(i.height*z*k));
const rect=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(P(x),P(y),Math.max(1,P(w)),Math.max(1,P(h)))};
function layer(n,off=0){const[f,y]=LAYERS[n],i=view.z>1?img[n+'z']:img[n];X.drawImage(i,P(VX(-cam*f+off)),P(VY(y+sy)),i.width*k,i.height*k)}
const DEPTH=y=>lerp(.65,1,clamp((y-150)/50)); // the river slides line by line, each a little faster than the one behind
function river(){const zz=view.z>1,s=zz?ZOOM:1,rows=64*s,suf=zz?'z':'';
 for(const[n,v,wob]of[['water',5,0],['glint0',13,1.2],['glint1',-6,2]]){const i=img[n+suf],w=i.width;for(let r=0;r<rows;r++){const y=146+r/s,Y=VY(y+sy);if(Y<-2||Y>H)continue;const near=.4+.8*(y-146)/54;let o=(cam*DEPTH(y)+t*v*near+Math.sin(t*1.7+y*.9)*wob*near+(n==='glint1'?170:0))*s-0;const x0=VX(0)*1;o=((o-(x0/view.z)*s*1)%w+w)%w;
   const h=Math.ceil(k)+(k>1?0:0);for(let x=-o;x<W;x+=w)X.drawImage(i,0,r,w,1,P(x),P(Y),w*k,h)}}}
const frame=d=>{const[a,n]=A[d.an];return a+clamp(Math.floor(d.fr),0,n-1)},cell=(d,z)=>info[d.kind].ppm[z][frame(d)];
function sprite(d){const L=LANES[d.lane],zz=view.z>1,z=zz?L.z:L.ppm,c=cell(d,z),i=img[d.kind+z],[ax,ay,w,h,ox,oy]=c,s=zz?1:1,x=VX(d.x-cam*L.f),sink=(d.sink||0)*L.ppm*view.z,y=VY(d.y+sy)+sink,X0=d.dir>0?x+ox:x-ox-w;if(X0>W+20||X0+w<-20)return;
 let vis=h;if(L.wade){vis=clamp(Math.floor(VY(d.y+sy)-(y+oy)),0,h)}else{const sw=(d.an==='fall'?.95:.62)*L.ppm*view.z;X.globalAlpha=.30;for(let r=-2*view.z;r<=2*view.z;r++){const q=Math.sqrt(1-(r/(2.2*view.z))**2);rect(x-sw*q,VY(d.y+sy)+r,sw*2*q,1,'#0c1020')}X.globalAlpha=1}
 X.save();if(d.dir<0){X.translate(P(X0)+P(w),0);X.scale(-1,1);X.translate(-P(X0),0)}
 if(vis>0)X.drawImage(i,ax,ay,w,vis,P(X0),P(y+oy),w*k,vis*k);
 if(L.wade){X.globalAlpha=.34;const n=Math.min(vis,Math.round(34*view.z*L.ppm/38));for(let r=0;r<n;r++)X.drawImage(i,ax,ay+vis-1-r,w,1,P(X0+Math.sin(t*4+r*.55/view.z)*(.6+r*.05/view.z)*view.z),P(VY(d.y+sy)+r),w*k,k);X.globalAlpha=1}
 X.restore();
 if(L.wade&&vis>0)for(let r=0;r<4;r++){const q=(t*.7+r*.25)%1,ww=(.35+q*.5)*L.ppm*view.z;X.globalAlpha=(1-q)*.8;rect(x-ww+d.dir*2,VY(d.y+sy)+q*3*view.z,ww*.55,1,'#eafcf4');rect(x+ww*.4+d.dir*2,VY(d.y+sy)+q*3*view.z,ww*.6,1,'#eafcf4');X.globalAlpha=1}}
function scene(){
 rect(0,0,W,H,'#2a62b8');layer('sky',-((t*1.1)%40)+0);layer('mtn');layer('far');river();layer('bank');
 for(let l=0;l<3;l++){if(l===2){mist();layer('shore')}for(const d of deer)if(d.lane===l)sprite(d);for(const p of parts)if(p.l===l){X.globalAlpha=clamp(p.life*3);rect(VX(p.x-cam*LANES[l].f),VY(p.y+sy),p.s*(view.z>1?1.6:1),p.s*(view.z>1?1.6:1),p.c);X.globalAlpha=1}}
 scent();if(view.z===1)layer('fore',Math.sin(t*.7)*.8);light()}
function mist(){const a=clamp(1.1-clock/75)*.9;if(a<=0)return;const i=img[view.z>1?'mistz':'mist'],s=view.z>1?ZOOM:1;for(const[y,f,v]of[[132,.7,4],[150,.85,-6]]){X.globalAlpha=a;let o=((cam*f+t*v-VX(0)/view.z)*s%i.width+i.width)%i.width;for(let x=-o;x<W;x+=i.width)X.drawImage(i,P(x),P(VY(y+sy)),i.width*k,i.height*k)}X.globalAlpha=1}
function light(){const q=clamp(1-clock/60);if(q<=0)return;const n=8;X.globalCompositeOperation='multiply';for(let i=0;i<n;i++){const u=i/(n-1),c=[lerp(150,255,u),lerp(150,214,u),lerp(214,190,u)].map(v=>Math.round(lerp(255,v,q)));X.fillStyle=`rgb(${c})`;const y0=VY(i*20),y1=i===n-1?H:VY(i*20+20);X.fillRect(0,P(Math.max(0,y0)),cv.width,Math.max(0,P(Math.min(H,y1))-P(Math.max(0,y0))))}X.globalCompositeOperation='source-over'}
// your scent drifts out over the water when the wind blows that way
const toRiver=()=>Math.cos(wind.a),scentX=(yd,L)=>SPAN/2-(SPAN-W)*(1-L.f)*.5+Math.tan(clamp(wind.a,-1.25,1.25))*yd*.35*L.ppm*.5;
function scent(){if(mode!=='hunt'||toRiver()<.15)return;for(let i=0;i<16;i++){const q=(t*.10+i/16)%1,l=q<.33?2:q<.7?1:0,L=LANES[l],yd=lerp(12,95,q),x=scentX(yd,L)+Math.sin(t*1.3+i*2.1)*5,y=lerp(214,128,q)+Math.sin(t+i)*3;X.globalAlpha=.42*Math.sin(q*3.14);const n=lerp(9,4,q)*view.z;rect(VX(x-cam*L.f)-n/2,VY(y),n,1,'#d8f29a');rect(VX(x-cam*L.f)-n/4,VY(y)-view.z,n*.7,1,'#eefcc4')}X.globalAlpha=1}
function gun(){const n=clamp(Math.round((1-aim.x/W)*16),0,16),[ax,ay,w,h,x0,y0]=info.g270[n],cx=cyc>0?Math.sin(clamp((1.25-cyc)/1.25)*3.14)*9:0,x=W-377+x0+(aim.x-W/2)*.22+8-(touch&&W>256?92:0)+kick*5+cx*.5-(W>420?0:(420-W)*-.10),y=H-212+y0+kick*9+cx+Math.max(0,aim.y-120)*.16+Math.sin(t*1.6)*.7+4;
 X.drawImage(img.g270,ax,ay,w,h,P(x),P(y),w*k,h*k);const f=fx.find(e=>e.flash>0);if(f){const s=16+R()*8;for(const[a,b]of[[s,3],[3,s],[s*.6,s*.6]])rect(x+2-a/2,y+2-b/2,a,b,'#fff2a8');rect(x-3,y-3,10,10,'#ffffff')}sprite.muzzle=[x,y]}
function reticle(){const r=98,cx=W/2,cy=H/2;X.fillStyle='#07080e';X.beginPath();X.rect(0,0,cv.width,cv.height);const step=1;for(let y=-r;y<=r;y+=step){const w=Math.round(Math.sqrt(r*r-y*y));X.rect(P(cx+w),P(cy+y),-P(cx+w)+P(cx-w),P(cy+y+step)-P(cy+y))}X.fill();
 X.globalAlpha=.5;for(let y=-r;y<=r;y++){const w=Math.round(Math.sqrt(r*r-y*y)),q=Math.round(Math.sqrt(Math.max(0,(r-5)**2-y*y)));rect(cx-w,cy+y,w-q,1,'#07080e');rect(cx+q,cy+y,w-q,1,'#07080e')}X.globalAlpha=1;
 const c='#0a0c12';rect(cx-r,cy-1,r-30,3,c);rect(cx+30,cy-1,r-30,3,c);rect(cx-1,cy+30,3,r-30,c);rect(cx-30,cy,60,1,c);rect(cx,cy-r,1,r+30,c);rect(cx,cy,1,1,'#ff4a3c')}

function render(){X.imageSmoothingEnabled=false;X.setTransform(1,0,0,1,0,0);sy=shake>0?Math.round(Math.sin(t*70)*shake*3):0;const b=flat;
 if(scope>.5){const q=sway();view={z:ZOOM,ax:aim.x+q[0],ay:aim.y+q[1],cx:W/2,cy:H/2}}else view={z:1,ax:0,ay:0,cx:0,cy:0};
 scene();view={z:1,ax:0,ay:0,cx:0,cy:0};
 if(mode==='title'){flat(img.logo,W/2-img.logo.width/2,20+Math.sin(t*1.3)*1.5);text(b,'2D',W/2,88,'gold',1,2);text(b,'River crossing',W/2,111,'white',1);if(t%1.1<.75)text(b,touch?'Tap to start':'Click to start',W/2,150,'white',1);if(best)text(b,'Best '+best,W/2,166,'green',1);text(b,touch?'Drag to aim':'Mouse aim  right click scope  shift breath  G call',W/2,206,'grey',1);return}
 if(mode==='hunt'||mode==='pause'){if(scope>.5)reticle();else{gun();const x=aim.x,y=aim.y;for(const[a,b,w,h]of[[-7,0,4,1],[4,0,4,1],[0,-7,1,4],[0,4,1,4]]){rect(x+a-1,y+b-1,w+2,h+2,'#10121e');rect(x+a,y+b,w,h,'#fff4c0')}}
  if(scope>0&&scope<1){const q=Math.abs(scope-.5)*2;iris(q)}hud(b)}
 if(card)trophy(b);if(mode==='over')over(b)}
function iris(q){const r=Math.max(0,q)*W*.62,cx=W/2,cy=H/2;X.fillStyle='#07080e';for(let y=0;y<H;y+=2){const d=Math.abs(y-cy),w=d<r?Math.sqrt(r*r-d*d):0;X.fillRect(0,P(y),P(cx-w),P(2));X.fillRect(P(cx+w),P(y),cv.width,P(2))}}
function hud(b){const m=6*60+38+clock/DAY*142,h=Math.floor(m/60);text(b,`${h}:${String(Math.floor(m%60)).padStart(2,'0')} AM`,7,6);text(b,'Score '+score,7,17,'gold');
 for(let i=0;i<3;i++){const on=i<tags;rect(7+i*11,29,9,7,'#10121e');rect(8+i*11,30,7,5,on?'#f08a3c':'#454b62');rect(9+i*11,31,1,1,'#10121e')}
 const wx=W-(touch&&W>256?74:30)-14;box(X,k,wx-16,4,44,30);const cx=wx+6,cy=15,dx=Math.sin(wind.a),dy=-Math.cos(wind.a);for(let i=-6;i<=6;i++)rect(cx+dx*i-.5,cy+dy*i-.5,2,2,'#ffffff');for(let i=0;i<4;i++)for(const s of[-1,1])rect(cx+dx*(6-i)+s*dy*i-.5,cy+dy*(6-i)-s*dx*i-.5,2,2,'#ffe070');text(b,Math.round(wind.mph)+'MPH',cx+1,22,toRiver()>.15?'red':'green',1);
 for(let i=0;i<MAG;i++){const x=7+i*7,y=H-17,on=i<mag;rect(x,y,5,12,'#10121e');rect(x+1,y+1,3,10,on?'#e0a84a':'#2c3146');if(on){rect(x+1,y+1,3,3,'#c87848');rect(x+1,y+4,1,7,'#fff0b0')}}
 if(scoped||hold){rect(39,H-13,42,6,'#10121e');rect(40,H-12,40*air,4,air>.3?'#6cd0f0':'#e8483c')}
 if(scoped&&scope>.5){const d=target();if(d)text(b,LANES[d.lane].yd+' yd',W/2+40,H/2+40,'white')}
 if(msg){const w=width(msg.s)+20,q=ease(clamp(Math.min(msg.t*5,(msg.d-msg.t)*5)));box(X,k,W/2-w/2,H-34+(1-q)*40-(W<300?8:0),w,20);text(b,msg.s,W/2+1,H-29+(1-q)*40-(W<300?8:0),msg.c||'white',1)}}
function trophy(b){const q=ease(clamp(card.t*2.2)),w=Math.min(W-12,300),h=150,x=W/2-w/2,y=H/2-h/2-(1-q)*H;X.globalAlpha=.45*q;rect(0,0,W,H,'#0a0c1e');X.globalAlpha=1;box(X,k,x,y,w,h);const n=Math.floor(card.t*34);let left=n;const line=(s,X0,Y,c,al)=>{if(left>0)text(b,s.slice(0,left),X0,Y,c,al);left-=s.length};
 const d=card.d,K=KIND[d.kind],z=60,c=info[d.kind].ppm[z][A.look[0]+Math.floor(clamp((card.t-.7)*5,0,6))],i=img[d.kind+z],px=x+w*.25,py=y+h-18;X.save();X.beginPath();X.rect(P(x+5),P(y+5),P(w*.50),P(h-10));X.clip();for(let r=-3;r<=3;r++)rect(px-52*Math.sqrt(1-(r/3.5)**2),py+r,104*Math.sqrt(1-(r/3.5)**2),1,'#0a1030');X.drawImage(i,c[0],c[1],c[2],c[3],P(px+c[4]),P(py+c[5]),c[2]*k,c[3]*k);X.restore();
 const tx=x+w*.52;line(d.kind==='king'?'Legendary!':card.best?'New best!':'Tagged!',tx,y+12,'gold');line(K.name,tx,y+28);if(K.pts)line(`${K.pts} points`,tx,y+41);line(`${d.lb} lb`,tx,y+K.pts*0+(K.pts?54:41));if(K.pts)line(`Rack ${d.net.toFixed(1)}`,tx,y+67,'green');line(d.hit,tx,y+82,'white');line(`${LANES[d.lane].yd} yards`,tx,y+95);line('+'+card.pts,tx,y+112,'gold');if(card.t>2&&t%1<.7)text(b,touch?'Tap':'Click',x+w-12,y+h-17,'white',2)}
function over(b){const w=Math.min(W-12,250),h=140,x=W/2-w/2,y=H/2-h/2;X.globalAlpha=.4;rect(0,0,W,H,'#0a0c1e');X.globalAlpha=1;box(X,k,x,y,w,h);text(b,'Morning hunt over',W/2,y+13,'gold',1);bag.forEach((g,i)=>{text(b,g.name,x+14,y+34+i*13);text(b,g.pts,x+w-14,y+34+i*13,'green',2)});if(!bag.length)text(b,'No deer tagged',W/2,y+44,'grey',1);text(b,`Shots ${shots}`,x+14,y+82);text(b,`Score ${score}`,x+14,y+97,'gold');text(b,`Best ${best}`,x+w-14,y+97,'white',2);if(t%1<.7)text(b,touch?'Tap to hunt again':'Click to hunt again',W/2,y+119,'white',1)}
function loading(q){X.setTransform(1,0,0,1,0,0);rect(0,0,W,H,'#0b0d16');text(flat,'Loading',W/2,96,'white',1);rect(W/2-51,113,102,8,'#e8ecf8');rect(W/2-50,114,100,6,'#1a2348');rect(W/2-50,114,100*q,6,'#5cc86c')}

// ---- the hunt
const say=(s,c,d=2.2)=>msg={s,c,t:0,d};
function title(){mode='title';card=null;deer=[];clock=80;cam=300;spawnT=0;S.music(true);pad()}
function start(){mode='hunt';clock=0;tags=3;score=0;bag=[];shots=0;deer=[];parts=[];card=null;mag=MAG;cyc=0;spawnT=2;seen=0;scoped=false;scope=0;air=1;cam=(SPAN-W)/2;aim={x:W/2,y:125};wind={mph:3+R()*7,a:(R()*2-1)*3.1};S.music(false);S.fanfare(false);say(toRiver()>.15?'Your scent blows to the river':toRiver()<-.5?'Wind is in your face':'Wind blows across',toRiver()>.15?'red':'green',3.4);pad()}
const pad=()=>{$('app').classList.toggle('pad',mode==='hunt'&&touch);$('app').classList.toggle('home',mode==='title')};
function spawn(){seen++;const r=R(),kind=mode==='title'?(r<.5?'mature':'doe'):seen>3&&r<.10&&!bag.some(b=>b.kind==='king')?'king':r<.40?'doe':r<.70?'young':'mature',lane=mode==='title'?1:seen===1?1:R()<.34?0:R()<.62?1:2,L=LANES[lane],dir=R()<.5?1:-1,n=kind==='doe'&&R()<.5?2:1;
 for(let i=0;i<n;i++){const v=1+(R()-.5)*.1,x=cam*L.f+(dir>0?-L.ppm*1.4-i*L.ppm*2.3:W+L.ppm*1.4+i*L.ppm*2.3);deer.push({kind,lane,dir,x,y:L.y+(i-n/2)*2+(R()-.5)*4,an:'walk',fr:R()*24,st:'walk',tm:0,stops:[.25+R()*.2,.5+R()*.25].map(q=>q+i*.02),x0:x,nerv:0,want:.80+R()*.14,v:.85,sink:L.wade||0,lb:Math.round(KIND[kind].lb*v),net:KIND[kind].net*v,id:R()})}}
const mx=(d,L=LANES[d.lane])=>d.x-cam*L.f;
function flee(d,why){if(d.st==='flee'||d.st==='dead')return;d.st='flee';d.tm=0;d.an='run';d.fr=0;if(R()<.6)d.dir=mx(d)<W/2?-1:1;S.play('blow',.55*(1-d.yd0||1),(mx(d)/W-.5)*1.6);if(why&&mode==='hunt')say(why,'red')}
function think(d,dt){const L=LANES[d.lane],s=info[d.kind].s??1,go=(v,cyc,n)=>{d.x+=d.dir*v*L.ppm*dt;d.fr=(d.fr+v*dt/(cyc*s)*n)%n};d.tm+=dt;
 if(d.st==='walk'){d.an='walk';d.v+=(d.want-d.v)*dt*3;go(d.v,.8,24);const q=Math.abs(d.x-d.x0)/(W+L.ppm*2.8);if(d.stops.length&&q>d.stops[0]){d.stops.shift();d.tm=0;d.st=R()<.62?'graze':'look';d.dur=3+R()*4;d.an=d.st;d.fr=0}}
 else if(d.st==='graze'){if(d.tm<.9){d.an='graze';d.fr=d.tm/.9*7.99}else if(d.tm<d.dur){d.an='nib';d.fr=(d.tm*2)%4}else{d.an='graze';d.fr=clamp(1-(d.tm-d.dur)/.8)*7.99;if(d.tm>d.dur+.8)d.st='walk'}}
 else if(d.st==='look'){const q=d.tm<.45?d.tm/.45:d.tm>d.dur?1-(d.tm-d.dur)/.5:1;d.an='look';d.fr=clamp(q)*6.99;if(d.tm>d.dur+.5){d.st='walk'}}
 else if(d.st==='flee'){d.an='run';go(d.hurt?5.6:8.2,3.4,16);if(d.bleed&&(d.bleed-=dt)<=0)drop(d);const n=d.fr/16;if(L.wade){splash(d,2)}else if(R()<dt*20)parts.push({l:d.lane,x:d.x-d.dir*L.ppm*.5,y:d.y,vx:-d.dir*14,vy:-12-R()*14,s:1+R(),life:.5,c:d.lane?'#b8a888':'#8a9a48'})}
 else if(d.st==='dead'){d.an='fall';d.fr=Math.min(13.99,d.tm/.75*14);d.v*=1-dt*4;d.x+=d.dir*d.v*L.ppm*dt;if(L.wade)d.sink=lerp(L.wade,.10,clamp(d.tm/1.2));if(d.tm>1.7&&!d.done){d.done=1;tag(d)}}
 // the dead deer's splash, and legs pushing through water
 if(L.wade&&d.st==='walk'&&R()<dt*9)splash(d,1,.5);
 if(mode==='hunt'&&d.st!=='flee'&&d.st!=='dead'){const y=toRiver();if(y>.15&&Math.abs(d.x-scentX(L.yd,L))<L.ppm*(1+L.yd*.02)){const was=d.nerv;d.nerv+=dt*.42*y*(wind.mph/6);if(was<.35&&d.nerv>=.35){d.st='look';d.tm=0;d.dur=2.6}if(d.nerv>1)flee(d,'It smelled you')}}
 const x=mx(d);if(x<-L.ppm*2.6-W*.6||x>W*1.6+L.ppm*2.6||(d.st!=='dead'&&(d.dir>0?x>W+L.ppm*2:x<-L.ppm*2)))d.gone=1}
function splash(d,n,p=1){const L=LANES[d.lane];for(let i=0;i<n;i++)parts.push({l:d.lane,x:d.x+(R()-.5)*L.ppm*1.1,y:d.y,vx:(R()-.5)*34*p,vy:-(26+R()*46)*p,s:R()<.4?2:1,life:.6,c:R()<.5?'#ffffff':'#a8e4e4'})}
function drop(d){d.st='dead';d.tm=0;d.bleed=0;d.v=d.v>2?2.4:.4;if(LANES[d.lane].wade)splash(d,26,1.4);S.play('fall',.8,(mx(d)/W-.5)*1.6,.35)}
function tag(d){tags--;const K=KIND[d.kind],q={'Heart shot':1.5,'Double lung':1.35,'Shoulder':1.1,'Neck shot':1.2,'Head shot':1}[d.hit]||.8,pts=Math.round((d.kind==='doe'?60:d.net*(d.kind==='king'?5:d.kind==='mature'?2:1.4))*q*(1+LANES[d.lane].yd/300));score+=pts;bag.push({name:K.name,kind:d.kind,pts});scoped=false;const nb=score>best;if(nb)best=score;try{localStorage.setItem(KEY,best)}catch{}card={d,pts,t:0,best:nb&&bag.length>1};S.fanfare(d.kind!=='doe')}
const sway=()=>{const a=(hold&&air>0?.18:1)*(scoped?1:.3)*1.5;return[Math.sin(t*1.07)*a*1.2+Math.sin(t*2.3+1)*a*.4,Math.sin(t*1.63+.6)*a+Math.sin(t*2.9)*a*.3-kick*16]};
// which animal is under a screen point, tested against its own pixels, nearest first
function under(x,y){let best=null;for(const d of deer){const L=LANES[d.lane],c=cell(d,L.z),f=ZOOM,u=(x-mx(d))*f*d.dir-c[4],v=(y-d.y-(d.sink||0)*L.ppm)*f-c[5];if(u<0||v<0||u>=c[2]||v>=c[3]||(L.wade&&y>d.y))continue;if(solid(d.kind+L.z,c[0]+(u|0),c[1]+(v|0))&&(!best||d.lane>best.lane))best=d}return best}
const pk=document.createElement('canvas').getContext('2d',{willReadFrequently:true});pk.canvas.width=pk.canvas.height=1;
const solid=(n,x,y)=>{pk.clearRect(0,0,1,1);pk.drawImage(img[n],x,y,1,1,0,0,1,1);return pk.getImageData(0,0,1,1).data[3]>99};
const point=()=>{const q=scope>.5?sway():sway().map(v=>v*.6);return[aim.x+q[0],aim.y+q[1]]},target=()=>under(...point());
function fire(){if(mode==='pause'||card)return;if(cyc>0||bullet)return;if(mag<=0){reload();return}mag--;shots++;cyc=1.25;const p=point(),d=under(...p),yd=d?LANES[d.lane].yd:60;S.play('rifle',.9);S.play('bolt',.6,0,.45);bullet={p,t:yd/950,yd,cam};fx.push({flash:.06});kick=1;shake=.5;const[a,b]=sprite.muzzle||[W*.7,H*.6];if(!scoped)for(let i=0;i<9;i++)parts.push({l:2,x:a+cam+R()*6,y:b+R()*6,vx:-10+R()*20,vy:-8-R()*14,s:2+R()*3,life:.35+R()*.4,c:'#dfe4ec',g:-1})}
function reload(){if(cyc>0)return;cyc=2.2;mag=MAG;S.play('bolt',.7);S.play('bolt',.5,0,.9);say('Reloading')}
function land(b){const cross=Math.sin(wind.a)*wind.mph;let[x,y]=b.p;x-=(cam-b.cam);const d0=under(x,y),L=d0?LANES[d0.lane]:LANES[1],s=solve(GUN,100,L.yd,cross);x+=s.drift*.0254*L.ppm;y-=s.drop*.0254*L.ppm; // real drop and wind drift, in the deer's own scale
 const d=under(x,y);if(d&&d.st!=='dead'){const M=LANES[d.lane],pt=info[d.kind].pts[frame(d)],z=info[d.kind].s||1,u=(x-mx(d))*d.dir/M.ppm,v=(y-d.y)/M.ppm-(d.sink||0),near=n=>Math.hypot(u-pt[n][0],v+pt[n][1])/z;for(let i=0;i<7;i++)parts.push({l:d.lane,x:x+cam*M.f,y,vx:(R()-.5)*30,vy:-R()*26,s:1,life:.4,c:R()<.6?'#c23a30':'#e8d8c0'});S.play('thump',.8,(x/W-.5)*1.4,.08);
  const h=near('v')<.075?'Heart shot':near('head')<.12?'Head shot':near('neck')<.15?'Neck shot':near('v')<.17?'Double lung':near('sh')<.14?'Shoulder':'';
  if(h){d.hit=h;say(h+'!','gold');if(h==='Double lung'){flee(d);d.an='run';d.bleed=.9;d.hurt=1}else drop(d)}else if(d.hurt){d.hit='Follow-up';say('Follow-up hit','gold');drop(d)}else{d.hurt=1;flee(d);say('Hit far back. Shoot again!','red')}}
 else{const water=y>150&&y<190,l=y<150?0:y<190?1:2;for(let i=0;i<14;i++)parts.push({l,x:x+cam*LANES[l].f,y,vx:(R()-.5)*30,vy:-(water?60:34)*R(),s:R()<.3?2:1,life:.6,c:water?'#eafcff':'#9a8c70'});if(deer.some(e=>e.st!=='dead'&&mx(e)>0&&mx(e)<W))say('Missed')}
 for(const e of deer)if(e.st!=='dead'&&!e.hurt){const near=mx(e)>-40&&mx(e)<W+40;if(near)setTimeout(()=>mode==='hunt'&&flee(e),120+R()*380)}}
function call(){if(mode!=='hunt'||card||callT>0)return;S.play('grunt',.9);callT=1.2;let hit=0;for(const d of deer){if(d.st!=='walk'&&d.st!=='graze')continue;const x=mx(d);if(x<-20||x>W+20)continue;d.called=(d.called||0)+1;if(d.called>2){flee(d,'Called too much');continue}if(d.kind==='doe'&&R()<.5)continue;d.st='look';d.an='look';d.fr=0;d.tm=0;d.dur=3.2;hit=1}if(!hit&&!deer.length)spawnT=Math.min(spawnT,2.5)}
function setScope(v){if(mode!=='hunt'||card||v===scoped)return;scoped=v;S.blip(v);$('scope').classList.toggle('on',v)}

function step(dt){t+=dt;kick*=Math.exp(-dt*7);shake=Math.max(0,shake-dt*2.5);if(cyc>0&&(cyc-=dt)<=0&&mag<=0&&mode==='hunt')reload();callT-=dt;fx=fx.filter(f=>(f.flash-=dt)>0);if(msg&&(msg.t+=dt)>msg.d)msg=null;
 for(const p of parts){p.life-=dt;p.vy+=(p.g??150)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.life>0);
 if(card){card.t+=dt;if(card.close){const d=card.d;card=null;d.gone=1;if(tags<=0)end()}}
 else if(mode==='hunt'||mode==='title'){scope=clamp(scope+(scoped?dt:-dt)*5);
  if(mode==='hunt'){clock+=dt;if(clock>=DAY&&!deer.some(d=>d.st==='dead'))end();air=clamp(air+(hold?-dt/4.5:dt/3));if(air<=0)hold=false;
   const e=W*.2,l=clamp((e-aim.x)/e),r=clamp((aim.x-W+e)/e);cam=clamp(cam+(r*r-l*l)*dt*(scoped?90:230),0,SPAN-W);wind.a+=Math.sin(t*.13)*dt*.02;if(bullet&&(bullet.t-=dt)<=0){const b=bullet;bullet=null;land(b)}}
  else cam=(SPAN-W)*(.5+.42*Math.sin(t*.06));
  for(const d of deer)think(d,dt);deer=deer.filter(d=>!d.gone);deer.sort((a,b)=>a.y-b.y);if(!deer.length&&(spawnT-=dt)<0){spawn();spawnT=3+R()*5}else if(mode==='hunt'&&deer.length===1&&deer[0].tm>9&&R()<dt*.06)spawn()}
 let w=0,r=0,pan=0;for(const d of deer){if(d.st==='walk')w=Math.max(w,[.12,.3,.5][d.lane]);if(d.st==='flee')r=Math.max(r,[.3,.5,.8][d.lane]);pan=mx(d)/W-.5}if(S.c){S.set('steps',w,pan);S.set('run',r,pan);S.set('woods',mode==='hunt'?.35:.12);S.set('wind',mode==='hunt'?.03+wind.mph*.012:0);S.set('water',mode==='hunt'?.12:.06)}}
function end(){mode='over';scoped=false;scope=0;S.music(true);pad();endT=t}
let endT=0,last=0;
function loop(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(mode!=='load'&&mode!=='pause')step(dt);if(mode!=='load')render();requestAnimationFrame(loop)}

// ---- controls: mouse points straight at the target; a finger drags the sight from anywhere
let drag=null,ox=0,oy=0;const scr=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
const press=()=>{S.start();if(mode==='title'){start();return 1}if(mode==='over'){if(t-endT>1)start();return 1}if(card){if(card.t<1.6)card.t=1.6+1;else card.close=1;return 1}};
function move(dx,dy){const s=scoped?.42:1;aim.x=clamp(aim.x+dx*s,6,W-6);aim.y=clamp(aim.y+dy*s,30,214)}
$('app').addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;touch=e.pointerType!=='mouse';if(press())return;pad();if(touch){drag=e.pointerId;[ox,oy]=scr(e)}else if(e.button===2)setScope(!scoped);else fire()});
addEventListener('pointermove',e=>{const[x,y]=scr(e);if(e.pointerType==='mouse'){if(scoped)move(x-ox,y-oy);else if(mode==='hunt'){aim.x=clamp(x,6,W-6);aim.y=clamp(y,30,214)}ox=x;oy=y}else if(drag===e.pointerId){const g=scoped?1:1.35;move((x-ox)*g,(y-oy)*g);ox=x;oy=y}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag===e.pointerId)drag=null;if(e.target?.id!=='hold'||n==='pointercancel'||1){hold=e.pointerType==='mouse'?hold:holdId===e.pointerId?false:hold;if(!hold)$('hold').classList.remove('on')}});
let holdId=null;$('hold').addEventListener('pointerdown',e=>{holdId=e.pointerId;hold=air>.1;$('hold').classList.add('on')});
const btn=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(id!=='mute'&&press())return;f()});btn('fire',()=>fire());btn('scope',()=>setScope(!scoped));btn('call',call);btn('mute',()=>{S.start();S.mute(S.on);$('mute').style.opacity=S.on?.85:.4});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat)return;const c=e.code;if(c==='Space'||c==='Enter'){e.preventDefault();if(!press())fire()}else if(c==='ShiftLeft'||c==='ShiftRight')hold=air>.1;else if(c==='KeyE')setScope(!scoped);else if(c==='KeyG')call();else if(c==='KeyR'&&mag<MAG)reload();else if(c==='KeyM')$('mute').dispatchEvent(new Event('pointerdown'))});
addEventListener('keyup',e=>{if(e.code.startsWith('Shift'))hold=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='hunt')mode='pause';S.c?.suspend()}else{if(mode==='pause')mode='hunt';if(S.c)S.c.resume();last=performance.now()}});
size();loading(0);boot().then(()=>{if(!window.__manual)requestAnimationFrame(loop)});
window.__g={step,render,start,fire,setScope,call,under,point,size,title,get s(){return{mode,cam,aim,deer,scoped,scope,mag,tags,score,card,clock,wind,W,k,bag,shots,msg,parts:parts.length}},set(o){if('cam'in o)cam=o.cam;if('clock'in o)clock=o.clock;if('wind'in o)wind=o.wind;if('hold'in o)hold=o.hold;if('aim'in o)aim=o.aim;if('scope'in o){scope=o.scope;scoped=o.scope>0}if('t'in o)t=o.t;if('spawnT'in o)spawnT=o.spawnT},add:o=>{deer.push({kind:'mature',lane:1,dir:1,x:300,y:LANES[o.lane??1].y,an:'walk',fr:0,st:'walk',tm:0,stops:[],x0:0,nerv:0,want:.85,v:.85,sink:LANES[o.lane??1].wade||0,lb:250,net:180,...o});return deer.at(-1)},press};
