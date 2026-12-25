// Heavy Timber 2D. A side-on hunt in detailed pixel art with moving light, water reflections and weighty hits.
import {U,setUI,clear,T,plate,fade,bar,burst,wide,INK,GOLD,ICE,RED,LEAF,GREY} from './ui.js?v=7';
import {Sound} from './sound.js?v=7';
import {solve} from './ballistics.js?v=7';
import * as C from './camp.js?v=7';
import * as F from './shotcam.js?v=7';
const $=i=>document.getElementById(i),cv=$('c'),hv=$('h'),X=cv.getContext('2d',{alpha:false}),S=new Sound(),R=Math.random,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x),KEY='heavy-timber-16';
const H=224,ZOOM=9,ZERO=250,SPAN=1100; // every layer is painted twice: for the open view, and with finer detail for the scope
// A stand is its painted layers [how fast each slides, where it hangs], which of them go behind each lane, and where deer walk:
// sliding speed, ground line, pixels per metre, yards away
// deer walk three lines, 100 to 400 yards out. Distance sets their size, and size sets how high up the ground they stand
function spots(yd,wade,ys=[]){return yd.map((d,i)=>{const ppm=13*(100/d)**.77,y=ys[i]||102+4.75*ppm;return{f:i<2?.65:.82,y,ppm,yd:d,...(wade&&i&&{wade,f:DEPTH(y)})}})}
function open(name,p,face,yd,ys){return{name,face,to:'to the deer',layers:{sky:[.05,0],[p+'mtn']:[.18,24],[p+'far']:[.34,22],[p+'bank']:[.65,0],[p+'mid']:[.82,20],[p+'shore']:[1,164],[p+'fore']:[1.3,-12]},more:[],back:[[p+'mtn',p+'far',p+'bank'],[],[p+'mid'],[p+'shore']],fore:p+'fore',trees:p+'mid',lanes:spots(yd,0,ys)}}
// the river slides line by line, each a little faster than the one behind
function DEPTH(y){return lerp(.65,1,clamp((y-150)/50))}
const STANDS={
 river:{name:'River Crossing',face:0,to:'to the river',water:1,layers:{sky:[.05,0],mtn:[.18,24],far:[.34,22],bank:[.65,0],shore:[1,164],fore:[1.3,-12]},more:['water','glint0','glint1'],back:[['mtn','far','bank'],[],[],['shore']],fore:'fore',
  lanes:spots([340,200,110],.30,[129,154,172])},
 ridge:{name:'Oak Ridge',face:1.6,to:'to the deer',layers:{sky:[.05,0],rmtn:[.18,24],rfar:[.34,22],rbank:[.65,0],rmid:[.82,20],rshore:[1,164],rfore:[1.3,-12]},more:[],back:[['rmtn','rfar','rbank'],[],['rmid'],['rshore']],fore:'rfore',trees:'rmid',
  lanes:spots([280,180,100])},
 field:open('Hayfield','h',3.1,[400,260,130]),line:open('Powerline','p',4.7,[380,240,120],[129,137])};
let ST=STANDS.river,LAYERS=ST.layers,LANES=ST.lanes,site='river';
const KIND={doe:{name:'Doe',lb:138,pts:0,net:0},young:{name:'Young buck',lb:168,pts:6,net:78.25},mature:{name:'Mature buck',lb:256,pts:12,net:181.75},king:{name:'The Governor',lb:546,pts:12,net:241.875}};
const A={walk:[0,24],run:[24,16],graze:[40,8],nib:[48,4],look:[52,7],flick:[59,4],fall:[63,14]};
const DAY=220,has=C.has,gunNow=()=>C.GUNS[C.S.gun],swayBy=()=>has('rest')?.5:1;
let W=398,k=4,img={},info={},mode='load',t=0,cam=0,aim={x:199,y:120},scope=0,scoped=false,hold=false,air=1,deer=[],parts=[],bullet=null,mag=4,cyc=0,kick=0,shake=0,clock=0,tags=3,score=0,bag=[],shots=0,spawnT=0,seen=0,wind={mph:4,a:0},msg=null,card=null,touch=matchMedia('(pointer:coarse)').matches,callT=0,best=0,view={z:1,ax:0,ay:0,cx:0,cy:0},
 // impact: the freeze, slow motion, camera punch, flash and big words that sell a hit. real is a clock that never stops
 // ride is the shot camera, following a bullet to the deer it will hit; glass is the binoculars and gl how far they are raised
 ride=null,glass=false,gl=0,
 real=0,stop=0,slow=0,punch=0,white=0,muzzle=0,hits=[],pop=null,intro=null;
const slot=()=>KEY+(site==='river'?'':'-'+site),readBest=()=>{try{best=+localStorage.getItem(slot())||0}catch{best=0}};readBest();

const load=n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(img[n]=i);i.onerror=()=>no(Error("missing "+n));i.src=`assets/${n}.webp?v=6`});
const BIG=!matchMedia('(pointer:coarse)').matches; // computers also get the finest sheets for the nearest deer
const sheets=q=>[...Object.keys(q.layers),...q.more].flatMap(n=>n===q.fore?[n]:[n,n+'z']);
// change stands on the title screen, fetching its paintings the first time
async function go(id){if(id===site||mode!=='title')return;const q=STANDS[id],need=sheets(q).filter(n=>!img[n]);if(need.length){mode='load';let d=0;loading(0);try{await Promise.all(need.map(n=>load(n).then(()=>loading(++d/need.length))))}catch{mode='title';say('Could not load '+q.name,'red');return}}for(const n of sheets(ST))if(!sheets(q).includes(n))delete img[n];site=id;ST=q;LAYERS=q.layers;LANES=q.lanes;readBest();lens();title()}
async function boot(){const L=['logo','bullet','g243s','g270s','g300s'];L.push('mist','mistz',...sheets(ST));for(const n in KIND)L.push(n+16,n+26,n+38,n+48,n+76,n+120);L.push('king190');let d=0;await document.fonts.load('italic 800 20px BC').catch(()=>0);document.fonts.load('700 20px BC').catch(()=>0);loading(0);
 await Promise.all([...L.map(n=>load(n).then(()=>{d++;if(mode==='load')loading(d/L.length)})),...Object.keys(KIND).map(meta),rifle()]);lens();title()}
const meta=async n=>info[n]=await(await fetch(`assets/${n}.json?v=6`)).json();
// the rifle in hand; its sheet arrives when it is first carried
let held='g270';async function rifle(){const id=C.S.gun;if(!img[id])await Promise.all([meta(id),load(id)]);held=id}
// close-up sheets are large, so they load as an animal arrives and only two kinds stay in memory
const near=[],ask={};function closeup(kind){near.splice(near.indexOf(kind)>>>0,1);near.push(kind);for(const z of BIG?[190,300]:[190]){const n=kind+z;if(!img[n]&&!ask[n]){ask[n]=1;const i=new Image;i.src=`assets/${n}.webp?v=6`;i.decode().then(()=>img[n]=i,()=>0).finally(()=>ask[n]=0)}}
 while(near.length>2){const o=near.findIndex(q=>!deer.some(d=>d.kind===q));if(o<0||o===near.length-1)break;const[q]=near.splice(o,1);delete img[q+300];delete img[q+190]}}
// on a slow device the picture first drops to one screen pixel per art pixel, then loses the glow and sun shafts
let easy=0,pace=16,calm=0;
function watch(ms){if(ms<200&&(mode==='hunt'||mode==='title'))pace+=(ms-pace)*.03;if(++calm>90&&pace>25&&easy<2){easy++;calm=0;pace=16;size()}}
function size(){const w=innerWidth,h=innerHeight,p=h>w*1.05;$('app').classList.toggle('port',p);W=p?256:clamp(Math.round(H*w/h),300,520);const px=(p?w*H/W:h)*devicePixelRatio;k=px>H*2.6&&!easy?4:2;cv.width=W*k;cv.height=H*k;$('v').style.height=p?w*H/W+'px':'100%';const u=clamp(px/H,1.5,5);hv.width=Math.round(W*u);hv.height=Math.round(H*u);setUI(hv.getContext('2d'),u);glow.canvas.width=W/2|0;glow.canvas.height=H/2;glow.imageSmoothingEnabled=true;aim.x=clamp(aim.x,8,W-8)}
addEventListener('resize',size);

// ---- drawing: positions are in game units but land on real screen pixels, so slow movement stays smooth. Art holds 2 pixels per unit, or 5 for the scope
const P=v=>Math.round(v*k),VX=x=>(x-view.ax)*view.z+view.cx,VY=y=>(y-view.ay)*view.z+view.cy,zoomed=()=>view.z>1;
const rect=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(P(x),P(y),Math.max(1,P(w)),Math.max(1,P(h)))};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
// draw an art image at game position x,y, reading only the part on screen
const dots=()=>(zoomed()?5:2)/view.z; // art pixels to a screen unit; scenery in the scope is softened, like glass focused on the animal
function art(i,x,y){const q=dots(),e=k/q,sx=clamp(Math.floor(-x*q),0,i.width),sy=clamp(Math.floor(-y*q),0,i.height),w=Math.min(i.width-sx,Math.ceil(W*q)+2),h=Math.min(i.height-sy,Math.ceil(H*q)+2);if(w>0&&h>0&&x<W&&y<H)X.imageSmoothingEnabled=zoomed(),X.drawImage(i,sx,sy,w,h,P(x)+sx*e,P(y)+sy*e,w*e,h*e),X.imageSmoothingEnabled=false}
function layer(n,off=0){const[f,y]=LAYERS[n];if(ride){const z=fly(n.match(/sky|mtn|far|bank|mid|shore$/)[0]);if(z>14)return;X.globalAlpha=clamp((14-z)/6)}art(img[n+(zoomed()?'z':'')],VX(-cam*f+off),VY(y));X.globalAlpha=1}
// the shot camera moves through the painting: each layer grows by its own distance, so near trees rush past and the hills barely move.
// the animal and the ground it stands on share one distance. returns how much larger that layer now looks
const eye=(z,x,y,q)=>{const l=x+cam*.65,r=W-x+(SPAN-W-cam)*.65;return{z,ax:x,ay:y,cx:clamp(lerp(x,W/2,q),W-r*z,l*z),cy:clamp(lerp(y,H/2,q),H-(H-y)*z,y*z)}};
function fly(n){const{D,s,lane,x,y,out}=ride,flat=ST.water||lane<2,Z=yd=>yd-s*D<yd/40?40:yd/(yd-s*D),g=Z(D)*out,b=flat?g:Z(LANES[1].yd),z=n==='sky'?1+(b-1)*.03:n==='mtn'?1+(b-1)*.07:n==='far'?1+(b-1)*.2:n==='bank'?b:n==='mid'?flat?Z(LANES[2].yd):g:Z(70);view=eye(Math.max(1.0001,z),x,y,clamp((z-1)/1.6));return z}
let mir=canvas(1,1),glow=canvas(1,1),shafts,vig,blurFore,soft;
function river(){const zz=zoomed(),D=zz?5:2,suf=zz?'z':'',e=k/dots(),ax=VY(150),st=zz?.8:1;
 if(ax>4){const m=mir.canvas,h=Math.min(ax,64*view.z);m.width=Math.ceil(cv.width/2);m.height=Math.ceil(P(h)/2);mir.drawImage(cv,0,P(ax-h),cv.width,P(h),0,0,m.width,m.height);mir.h=h}else mir.h=0;
 for(let y=146;y<210;y+=st){const Y=VY(y);if(Y<-3||Y>H)continue;const near=.4+.8*(y-146)/54,hh=P(VY(y+st))-P(Y);
  for(const[n,v,wob,a]of[['water',5,0,1],['mir'],['glint0',13,1.2,.9],['glint1',-6,2,.8]]){
   if(n==='mir'){const q=(Y-ax)*1.25;if(mir.h&&q>=0&&q<mir.h-1){const m=mir.canvas,r=(1-q/mir.h)*m.height,dx=(Math.sin(y*1.9+t*2.6)*.9+Math.sin(y*.7-t*1.7)*1.3)*near*view.z;X.globalAlpha=.62*(1-q/mir.h)**.6;X.drawImage(m,0,Math.max(0,r-1),m.width,1.5,P(dx),P(Y),cv.width,hh)}continue}
   const i=img[n+suf],w=i.width,o=(((cam*DEPTH(y)+t*v*near+Math.sin(t*1.7+y*.9)*wob*near+(n==='glint1'?170:0)+view.ax-view.cx/view.z)*D)%w+w)%w;X.globalAlpha=a;for(let x=-Math.round(o*e);x<cv.width;x+=w*e)if(x+w*e>0)X.drawImage(i,0,(y-146)*D,w,st*D,x,P(Y),w*e,hh)}
  X.globalAlpha=1}}
const frame=d=>{const[a,n]=A[d.an];return a+clamp(Math.floor(d.fr),0,n-1)};
// the sheet closest to the size wanted (m pixels per metre) among those loaded: [image, cell, size ratio]
const PPM=[16,26,38,48,76,120,190,300];
function sheet(d,m,f=frame(d)){const F=info[d.kind].ppm;let b=0,bs=9;for(const z of PPM){const s=z>=m?Math.log(z/m):Math.log(m/z)*1.5;if(s<bs&&img[d.kind+z]&&F[z][f]){b=z;bs=s}}return[img[d.kind+b],F[b][f],m/b]}
const tint=canvas(4,4);
function blot(x,y,w,h,a){X.globalAlpha=a;X.imageSmoothingEnabled=true;X.drawImage(soft.canvas,P(x-w),P(y-h),P(w*2),P(h*2));X.imageSmoothingEnabled=false;X.globalAlpha=1}
function sprite(d){const L=LANES[d.lane],z=view.z,dpu=zoomed()?2:k,[i,c,r]=sheet(d,L.ppm*z*dpu),[ax,ay,w,h,ox,oy]=c,e=r/dpu,jit=stop>0&&d.flash>0?Math.sin(real*150)*1.6:0,x=VX(d.x-cam*L.f)+jit,lie=d.an==='fall'&&!L.wade?Math.max(0,-(oy+h)*e-.02*L.ppm*z)*clamp(d.fr/9):0,base=VY(d.y),y=base+lie+(d.sink||0)*L.ppm*z,X0=d.dir>0?x+ox*e:x-(ox+w)*e;if(X0>W+20||X0+w*e<-20)return;
 let vis=h;if(L.wade)vis=clamp(Math.floor((base-(y+oy*e))/e),0,h);else{const f=d.an==='fall'?1.15:.8,up=d.an==='fall'?.13*L.ppm*z*clamp(d.fr/9):0;blot(x+L.ppm*z*.10,base+z*.6-up,L.ppm*z*f,L.ppm*z*.13,.55);blot(x,base-up,L.ppm*z*f*.6,L.ppm*z*.07,.5)}
 let s=i,sx=ax,sy=ay;if(d.flash>0){const T=tint.canvas;T.width=w;T.height=h;tint.drawImage(i,ax,ay,w,h,0,0,w,h);tint.globalCompositeOperation='source-atop';tint.fillStyle=`rgba(255,250,232,${clamp(d.flash*14)})`;tint.fillRect(0,0,w,h);tint.globalCompositeOperation='source-over';s=T;sx=sy=0}
 X.save();X.imageSmoothingEnabled=Math.abs(r-1)>.02;if(d.dir<0){X.translate(P(X0)*2+P(w*e),0);X.scale(-1,1)}
 if(vis>0)X.drawImage(s,sx,sy,w,vis,P(X0),P(y+oy*e),w*e*k,vis*e*k);
 if(L.wade){const n=Math.min(vis*e,30*z*L.ppm/38),q=.5*z**.5;for(let v=0;v<n;v+=q){X.globalAlpha=.5*(1-v/n)**.8;X.drawImage(s,sx,sy+vis-(v+q)/e,w,q/e,P(X0+Math.sin(t*4+v*.55/z)*(.4+v*.06/z)*z),P(base+v*.8),w*e*k,Math.ceil(q*.8*k))}}
 X.restore();X.globalAlpha=1;
 if(L.wade&&vis>0)for(let r=0;r<5;r++){const q=(t*.6+r*.2)%1,ww=(.30+q*.62)*L.ppm*z,yy=base+q*3.4*z;X.globalAlpha=(1-q)*.85;X.strokeStyle='#eafcf4';X.lineWidth=Math.max(1,k*.5*z**.5*(1-q*.5));X.beginPath();X.ellipse(P(x+d.dir*2),P(yy),P(ww),P(ww*.11),0,-.15+r,2.5+r);X.stroke();X.globalAlpha=1}}
function scene(){
 rect(0,0,W,H,'#2a62b8');layer('sky',-((t*1.1)%40));for(const n of ST.back[0]){layer(n);if(ride&&/far$/.test(n))turf(FAR)}if(ST.water){river();layer('bank')}if(ride){if(!ST.water)turf(177);defocus(clamp((view.z-1)/3))}else if(view.z>=ZOOM)defocus();if(!ride)haze();
 for(let l=0;l<4;l++){if(l===2&&!ride)mist();if(l)for(const n of ST.back[l])layer(n);if(ride){if(l===2&&ride.lane===2&&!ST.water)defocus(clamp((view.z-1)/3)*.85);if(fly(l<2||ST.water?'bank':l<3?'mid':'shore')>14)continue}for(const d of deer)if(d.lane===l)sprite(d);for(const p of parts)if(p.l===l){const s=p.s*(zoomed()?1.5:1),x=VX(p.x-cam*(LANES[l]?.f??1)),y=VY(p.y);if(p.puff){X.globalCompositeOperation='screen';X.globalAlpha=clamp(p.life*1.4)*.5;X.imageSmoothingEnabled=true;const r=s*(2.4-p.life*1.6);X.drawImage(puff.canvas,P(x-r),P(y-r),P(r*2),P(r*2));X.imageSmoothingEnabled=false;X.globalCompositeOperation='source-over'}else{X.globalAlpha=clamp(p.life*3);rect(x,y,s*.7,s*.7,p.c)}X.globalAlpha=1}}
 if(!ride){scent();motes()}if(!zoomed()&&!ride){X.imageSmoothingEnabled=true;const f=LAYERS[ST.fore],o=blurFore.canvas;X.drawImage(o,P(-cam*f[0]+Math.sin(t*.7)*.8),P(f[1]),P(o.width*1.5),P(o.height*1.5));X.imageSmoothingEnabled=false}light();if(ride&&!ride.hit&&easy<1)rush();post()}
// the far ground is only painted down to where nearer ground covers it, so the colour of its last strip is carried on downward
const FAR=141;
function turf(at){const y=P(VY(at)),n=Math.ceil(3*view.z*k),c=tint.canvas;if(y>=cv.height||y<=n)return;c.width=24;c.height=1;tint.imageSmoothingEnabled=true;tint.drawImage(cv,0,y-n,cv.width,n,0,0,24,1);X.imageSmoothingEnabled=true;X.drawImage(c,0,y,cv.width,cv.height-y);X.imageSmoothingEnabled=false}
// everything smears outward while the camera is moving fast
function rush(){const a=.30*Math.sin(clamp(ride.u*1.1)*3.14),x=view.cx*k,y=view.cy*k;X.imageSmoothingEnabled=true;for(const g of[1.02,1.045]){X.globalAlpha=a;X.drawImage(cv,x-x*g,y-y*g,cv.width*g,cv.height*g)}X.globalAlpha=1;X.imageSmoothingEnabled=false}
// through the scope only the animal is sharp: the far background is shrunk and stretched back, which blurs it
let d1=canvas(1,1),d2=canvas(1,1);
function defocus(a=1){let from=cv;for(const[c,q]of[[d1,3],[d2,k*4]]){const o=c.canvas;o.width=cv.width/q;o.height=cv.height/q;c.imageSmoothingQuality='medium';c.drawImage(from,0,0,o.width,o.height);from=o}X.imageSmoothingEnabled=true;X.globalAlpha=a;X.drawImage(from,0,0,cv.width,cv.height);X.globalAlpha=1;X.imageSmoothingEnabled=false}
// morning air between the hunter and the tree line, so the animals stand out from what is behind them
function haze(){const a=P(VY(20)),b=P(VY(132)),g=X.createLinearGradient(0,a,0,b);g.addColorStop(0,'#a8c8e600');g.addColorStop(.7,'#a8c8e64a');g.addColorStop(1,'#c8d8d000');X.fillStyle=g;X.fillRect(0,Math.max(0,a),cv.width,b-Math.max(0,a))}
function mist(){const a=clamp(1.1-clock/75)*.9;if(a<=0)return;const i=img[zoomed()?'mistz':'mist'],s=zoomed()?5:2,e=k/dots();for(const[y,f,v]of[[132,.7,4],[150,.85,-6]]){X.globalAlpha=a;const o=(((cam*f+t*v-VX(0)/view.z)*s)%i.width+i.width)%i.width;for(let x=-Math.round(o*e);x<cv.width;x+=i.width*e)X.drawImage(i,x,P(VY(y)),i.width*e,i.height*e)}X.globalAlpha=1}
// early light: cool and dim near the ground, warm from the sun, clearing over the first minute
function light(){const q=clamp(1-clock/60);if(q<=0)return;const g=X.createLinearGradient(0,P(VY(0)),0,P(VY(170)));for(let i=0;i<4;i++){const u=i/3;g.addColorStop(u,`rgb(${[lerp(166,255,u),lerp(156,214,u),lerp(210,186,u)].map(v=>Math.round(lerp(255,v,q)))})`)}X.globalCompositeOperation='multiply';X.fillStyle=g;X.fillRect(0,0,cv.width,cv.height);X.globalCompositeOperation='source-over'}
// the last two hunts of the season come with snow in the air
function flurry(m){for(let i=0;i<90;i++){const z=.4+i%5*.22,u=(((i*61.7+t*(4+wind.mph*2*Math.sin(wind.a))*z-cam*z)%(W+20))+W+20)%(W+20)-10+Math.sin(t*1.3+i)*3,y=(i*47.3+t*(16+i%7*3)*z)%(H+8)-4;X.globalAlpha=(.45+.5*(i%3)/2)*m;rect(u,y,z*1.5,z*1.5,'#f6fbff')}X.globalAlpha=1}
// aspen leaves and pollen in the sunlight
function motes(){const m=zoomed()?.5:1;if(C.S.n-(mode==='over')>=8){flurry(m);return}for(let i=0;i<26;i++){const leaf=i<6,v=leaf?9:3,u=((i*97.3+t*(v+i%5)*Math.sign(wind.a||1)-cam*(.6+i%3*.3))%(W+20)+W+20)%(W+20)-10,y=leaf?(i*53+t*(9+i))%190+10:(i*37.7+Math.sin(t*.5+i)*14)%170+20,s=leaf?1.6+Math.sin(t*5+i)*1.1:.7;X.globalAlpha=(leaf?.9:.35+.35*Math.sin(t*1.5+i*2))*m;if(X.globalAlpha>.05)rect(u+Math.sin(t*1.8+i)*4,y,Math.abs(s)+.4,leaf?1.2:.7,leaf?(i%2?'#f2c04a':'#c8862e'):'#fff6cf')}X.globalAlpha=1}
// the camera's own effects: glow off bright things, sun shafts, darker corners, flash
function post(){X.imageSmoothingEnabled=true;if(easy<2){const g=glow.canvas;glow.globalCompositeOperation='copy';glow.drawImage(cv,0,0,g.width,g.height);glow.globalCompositeOperation='multiply';glow.drawImage(g,0,0);glow.drawImage(g,0,0);
 X.globalCompositeOperation='screen';X.globalAlpha=.34;X.drawImage(g,0,0,cv.width,cv.height);const a=zoomed()?.4:.8;for(const[o,v]of[[0,.13],[60,-.09]]){X.globalAlpha=a*(.55+.25*Math.sin(t*v*4+o));X.drawImage(shafts.canvas,P(-60+Math.sin(t*v+o)*24-cam*.05+o),0,P(W+120),P(H))}
 }X.globalCompositeOperation='multiply';X.globalAlpha=1;X.drawImage(vig.canvas,0,0,cv.width,cv.height);X.globalCompositeOperation='source-over';if(white>0){X.globalAlpha=clamp(white);rect(0,0,W,H,'#fff6dc');X.globalAlpha=1}X.imageSmoothingEnabled=false}
let puff;
function lens(){ // everything soft is painted once at a small size
 vig=canvas(64,36);let g=vig.createRadialGradient(32,17,14,32,18,40);g.addColorStop(0,'#fff');g.addColorStop(.6,'#dfe0ee');g.addColorStop(1,'#565a86');vig.fillStyle=g;vig.fillRect(0,0,64,36);
 soft=canvas(64,64);g=soft.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#0a1024');g.addColorStop(.45,'#0a1024b0');g.addColorStop(1,'#0a102400');soft.fillStyle=g;soft.fillRect(0,0,64,64);
 puff=canvas(64,64);g=puff.createRadialGradient(28,26,2,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.5,'#b8c0cc90');g.addColorStop(1,'#8890a000');puff.fillStyle=g;puff.fillRect(0,0,64,64);
 shafts=canvas(320,144);g=shafts.createRadialGradient(40,-10,4,40,-10,300);g.addColorStop(0,'#ffeec0');g.addColorStop(.3,'#ffe2a066');g.addColorStop(1,'#ffdf9000');shafts.fillStyle=g;for(let i=0;i<9;i++){const a=.35+i*.13,w=.018+.022*((i*7)%5)/4;for(let j=0;j<6;j++){shafts.globalAlpha=.09;shafts.beginPath();shafts.moveTo(40,-20);shafts.lineTo(40+Math.cos(a-w*j/5)*420,-20+Math.sin(a-w*j/5)*420);shafts.lineTo(40+Math.cos(a+w*j/5)*420,-20+Math.sin(a+w*j/5)*420);shafts.fill()}}shafts.globalAlpha=.35;shafts.fillRect(0,0,320,144);
 const f=img[ST.fore],s=3;blurFore=canvas(f.width/s|0,f.height/s|0);blurFore.imageSmoothingQuality='high';blurFore.drawImage(f,0,0,blurFore.canvas.width,blurFore.canvas.height)}
// your scent drifts out over the water when the wind blows that way
const toRiver=()=>Math.cos(wind.a),scentX=(y,L)=>SPAN/2-(SPAN-W)*(1-L.f)*.5+Math.tan(clamp(wind.a,-1.25,1.25))*3*(214-y);
function scent(){if(mode!=='hunt'||toRiver()<.15)return;X.globalCompositeOperation='screen';X.imageSmoothingEnabled=true;for(let i=0;i<18;i++){const q=(t*.10+i/18)%1,y0=lerp(214,LANES[0].y-4,q),l=y0>LANES[1].y+8?2:y0>LANES[0].y+5?1:0,L=LANES[l],x=VX(scentX(y0,L)+Math.sin(t*1.3+i*2.1)*5-cam*L.f),y=VY(y0+Math.sin(t+i)*3),n=lerp(15,6,q)*view.z;X.globalAlpha=.55*Math.sin(q*3.14);X.drawImage(scentC().canvas,P(x-n),P(y-n*.35),P(n*2),P(n*.7))}X.globalAlpha=1;X.imageSmoothingEnabled=false;X.globalCompositeOperation='source-over'}
let sc0;const scentC=()=>{if(sc0)return sc0;sc0=canvas(64,64);const g=sc0.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#c8f070');g.addColorStop(1,'#90c84000');sc0.fillStyle=g;sc0.fillRect(0,0,64,64);return sc0};
// the rifle: the bore always points at the crosshair. The nearest of 44 pictures is turned about the grip until its muzzle sits
// exactly where a barrel aimed there would, so the swing is smooth
const EYE=[.165,.172,.5],FOC=112/Math.tan(Math.PI/9),PIV=[EYE[0]/EYE[2]*FOC,EYE[1]/EYE[2]*FOC];
function gun(){const G=gunNow(),sx=(aim.x-W/2)*.22-(touch&&W>256?50:0)-(W<300?22:0),sy=Math.max(0,aim.y-118)*.28,dx=aim.x-W/2-sx,dy=aim.y-112-sy,len=Math.hypot(dx,dy,FOC),q=G.tip/len,mz=EYE[2]+FOC*q,mx=(EYE[0]+dx*q)/mz*FOC,my=(EYE[1]+dy*q)/mz*FOC;
 let c=null,near=1e9;for(const f of info[held]){const v=(f[6]-dx)**2+(f[7]-dy)**2;if(v<near){near=v;c=f}}const[ax,ay,w,h,x0,y0,,,m0,m1]=c,cx=cyc>0?Math.sin(clamp((G.cyc-cyc)/G.cyc)*3.14)*9:0,ox=W/2+sx+kick*5+cx*.5,oy=112+sy+kick*8+cx+Math.sin(t*1.6)*.5,a0=Math.atan2(m1-PIV[1],m0-PIV[0]),a1=Math.atan2(my-PIV[1],mx-PIV[0]),z=Math.hypot(mx-PIV[0],my-PIV[1])/Math.hypot(m0-PIV[0],m1-PIV[1]),turn=a1-a0+kick*.09,ca=Math.cos(kick*.09),sa=Math.sin(kick*.09),ux=mx-PIV[0],uy=my-PIV[1],x=ox+PIV[0]+ux*ca-uy*sa,y=oy+PIV[1]+ux*sa+uy*ca;
 X.save();X.imageSmoothingEnabled=true;X.translate((ox+PIV[0])*k,(oy+PIV[1])*k);X.rotate(turn);X.scale(z*k,z*k);X.drawImage(img[held],ax,ay,w,h,x0-PIV[0],y0-PIV[1],w/2,h/2);X.restore();sprite.line=[x,y,ox+PIV[0],oy+PIV[1]];if(muzzle>0){const a=clamp(muzzle/.09);X.globalCompositeOperation='lighter';X.imageSmoothingEnabled=true;X.globalAlpha=a;const s=90;X.drawImage(fireC().canvas,P(x-s),P(y-s),P(s*2),P(s*2));X.fillStyle='#fff4c8';for(let i=0;i<7;i++){const b=-2.3+i*.5+R()*.2,l=(i===3?38:16+R()*14)*a;X.beginPath();X.moveTo(P(x+2+Math.sin(b)*3),P(y+2-Math.cos(b)*3));X.lineTo(P(x+2+Math.cos(b)*l),P(y+2+Math.sin(b)*l));X.lineTo(P(x+2-Math.sin(b)*3),P(y+2+Math.cos(b)*3));X.fill()}X.globalAlpha=1;X.imageSmoothingEnabled=false;X.globalCompositeOperation='source-over'}sprite.muzzle=[x,y]}
let fr0;const fireC=()=>{if(fr0)return fr0;fr0=canvas(64,64);const g=fr0.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#fff6d0');g.addColorStop(.18,'#ffc860c0');g.addColorStop(1,'#ff802000');fr0.fillStyle=g;fr0.fillRect(0,0,64,64);return fr0};

function render(){X.setTransform(1,0,0,1,0,0);X.imageSmoothingEnabled=false;
 if(ride)fly('bank');else if(gl>.5){const q=sway();view=eye(F.GZ,aim.x+q[0]*.5,aim.y+q[1]*.5,1)}else if(scope>.5){const q=sway();view={z:ZOOM,ax:aim.x+q[0],ay:aim.y+q[1],cx:W/2,cy:H/2}}else view={z:1,ax:0,ay:0,cx:0,cy:0};
 scene();if(ride)fly(ride.lane<2||ST.water?'bank':'mid');const zv=view;view={z:1,ax:0,ay:0,cx:0,cy:0};if((mode==='hunt'||mode==='pause')&&scope<=.5&&gl<=.5&&!ride)gun();
 // the whole picture jolts and leans in on an impact; the overlay stays still
 const px=shake>0?Math.sin(real*73)*shake*2.2:0,py=shake>0?Math.cos(real*61)*shake*3:0;cv.style.transform=shake>0||punch>.002?`translate(${(px/W*100).toFixed(2)}%,${(py/H*100).toFixed(2)}%) scale(${(1.012*Math.min(1,shake*4)+(1-Math.min(1,shake*4))+punch*.07).toFixed(4)})`:'';
 clear();zones=[];if(mode==='title')front();else if(mode==='camp'){veil(.86,'#090c1a');C.shop(W,H,img,zone,act,touch)}else if(mode==='season'){veil(.84,'#090c1a');C.finale(W,H,real-endR,Object.fromEntries(Object.entries(STANDS).map(([k,v])=>[k,v.name])),(d,x,y,m)=>pose(d,x,y,m,idle()),()=>prompt(touch?'TAP FOR A NEW SEASON':'CLICK FOR A NEW SEASON',W-8,H-13,2))}else if(ride){if(!card){if(!ride.hit)F.bullet(img.bullet,ride.u,zv.cx,zv.cy,W,H,real);const b=ride;F.readout(W,H,b.D,b.D*(1-(b.hit?1:F.travel(b.u,99)/F.travel(1,99))),Math.round(lerp(gunNow().v,b.fps,b.u)/10)*10,clamp(b.age*7),touch,b.hit)}}else if(mode==='hunt'||mode==='pause'){if(gl>.5)glasses(zv);else if(scope>.5)reticle();else if(!card){spot();cross()};if(scope>0&&scope<1&&!gl)iris(Math.abs(scope-.5)*2);else if(gl>0&&gl<1)iris(Math.abs(gl-.5)*2);if(!card)hud()}
 for(const b of hits)burst(b,W,H);if(intro)entrance();if(pop&&!card&&!intro)callout();if(card)trophy();if(mode==='over')over()}
const cross=()=>{const{x,y}=aim,g=1+loose()*1.9+kick*10;U.lineCap='round';for(const[c,w]of[[INK,2.6],['#fff4c0',1.1]]){U.strokeStyle=c;U.lineWidth=w;U.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){U.moveTo(x+a*g,y+b*g);U.lineTo(x+a*(g+4),y+b*(g+4))}U.stroke()}U.fillStyle='#ff5a3c';U.beginPath();U.arc(x,y,.9,0,7);U.fill()};
// a small mark over a deer that has just walked into view, since the far ones are easy to overlook
// one picked out with the binoculars keeps its mark and its range
function spot(){for(const d of deer){const L=LANES[d.lane],x=mx(d);if(d.st==='dead'||d.st==='flee'||x<4||x>W-4)continue;if(d.mark){const y=d.y-2.1*L.ppm-4;arrow(x,y,3,3.1416,'#7fdcff');T(L.yd,x,y-10.5,7.2,ICE,1);continue}d.seen??=t;const a=clamp((3.2-(t-d.seen))*2);if(a<=0)continue;U.globalAlpha=a;arrow(x,d.y-2.1*L.ppm-5+Math.sin(t*6)*1.2,3.6,3.1416,'#ffd27a');U.globalAlpha=1}}
function glasses(v){F.mask(W,H,1);const X=x=>(x-v.ax)*v.z+v.cx,Y=y=>(y-v.ay)*v.z+v.cy;for(const d of deer){if(d.st==='dead')continue;const L=LANES[d.lane],K=KIND[d.kind],x=X(mx(d)),y=Y(d.y-2*L.ppm*(info[d.kind].s??1));if(x<20||x>W-20)continue;if(d.mark)F.name(K.name.toUpperCase()+(K.pts?` ${K.pts} PT`:''),L.yd+' YD',x,Math.max(30,y-3),W);else if(d.gl>0){U.strokeStyle='#7fdcff';U.lineWidth=1.6;U.beginPath();U.arc(x,Y(d.y-L.ppm),13,-1.57,-1.57+6.283*d.gl/LOOK);U.stroke()}}U.fillStyle='#ff5a3c';U.beginPath();U.arc(X(aim.x),Y(aim.y),1.1,0,7);U.fill()}
const LOOK=.45; // seconds of looking before the binoculars name an animal
function reticle(){const r=98,cx=W/2,cy=H/2;U.fillStyle='#05060c';U.beginPath();U.rect(-2,-2,W+4,H+4);U.moveTo(cx+r,cy);U.arc(cx,cy,r,0,6.2832,true);U.fill();let g=U.createRadialGradient(cx,cy,r*.72,cx,cy,r);g.addColorStop(0,'#05060c00');g.addColorStop(.75,'#05060c55');g.addColorStop(1,'#05060cf0');U.fillStyle=g;U.beginPath();U.arc(cx,cy,r+.5,0,7);U.fill();
 U.strokeStyle='#2c3348';U.lineWidth=1.6;U.beginPath();U.arc(cx,cy,r+2,0,7);U.stroke();U.strokeStyle='#8fb4e8';U.lineWidth=.7;U.beginPath();U.arc(cx,cy,r+1,3.5,4.6);U.stroke();
 U.lineCap='butt';U.strokeStyle='#07090f';U.lineWidth=2.6;U.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1]]){U.moveTo(cx+a*30,cy+b*30);U.lineTo(cx+a*r,cy+b*r)}U.stroke();U.lineWidth=.55;U.beginPath();U.moveTo(cx-30,cy);U.lineTo(cx+30,cy);U.moveTo(cx,cy-r);U.lineTo(cx,cy+30);U.stroke();U.fillStyle='#ff4a3c';U.beginPath();U.arc(cx,cy,.8,0,7);U.fill()}
function iris(q){U.fillStyle='#05060c';U.beginPath();const r=Math.max(0,q)*W*.62;U.rect(-2,-2,W+4,H+4);U.moveTo(W/2+r,H/2);U.arc(W/2,H/2,r,0,6.2832,true);U.fill()}
function hud(){const m=6*60+38+clock/DAY*142,h=Math.floor(m/60);
 plate(-8,5,106,16,fade(0,0,100,0,'#0b0f1cee','#0b0f1c99'));plate(98,5,2.5,16,'#f2a92c');T(`${h}:${String(Math.floor(m%60)).padStart(2,'0')}`,8,8.4,14.5);T('AM',37,8.6,8,GREY);T('TAGS',53,8.6,8,GREY);for(let i=0;i<3;i++){const x=74+i*8;plate(x,9,5,8,i<tags?fade(0,9,0,17,'#ffd27a','#e8762c'):'#2b3350',1.6)}
 T('SCORE',8,26.4,8,GREY);T(score.toLocaleString('en-US'),31,25,12,GOLD);
 const wx=W-(touch&&W>256?46:44)-(touch&&W<=256?0:22),bad=toRiver()>.15,c=bad?'#ff6a4a':'#8fe05a',a=wind.a;U.fillStyle='#0b0f1ccc';U.beginPath();U.arc(wx,19,14,0,7);U.fill();U.strokeStyle=c;U.lineWidth=1.4;U.beginPath();U.arc(wx,19,14,-1.57+a-.55,-1.57+a+.55);U.stroke();U.save();U.translate(wx,19);U.rotate(a);U.fillStyle='#fff';U.beginPath();U.moveTo(0,-9.5-Math.sin(t*3)*.6);U.lineTo(4.6,3);U.lineTo(0,.6);U.lineTo(-4.6,3);U.fill();U.restore();T(Math.round(wind.mph)+' MPH',wx,35.5,8.5,bad?RED:LEAF,1);
 for(let i=0;i<gunNow().mag;i++){const x=9+i*7.5,y=H-22,on=i<mag;U.save();U.translate(x,y);U.transform(1,0,-.2,1,0,0);U.fillStyle='#0b0f1ccc';U.fillRect(-1,-1,6.4,17);if(on){U.fillStyle=fade(0,0,4.4,0,'#fff0a8','#e0a040','#8a5418');U.fillRect(0,5,4.4,10);U.fillStyle=fade(0,0,4.4,0,'#ffc8a0','#a8522a');U.beginPath();U.moveTo(.6,5);U.quadraticCurveTo(.7,1,2.2,0);U.quadraticCurveTo(3.7,1,3.8,5);U.fill()}U.restore()}
 if(scoped||hold||air<.98)bar(10+gunNow().mag*7.5+4,H-13,66,5,air,air>.3?['#b8f0ff','#2c9ee0']:RED);if(scoped||hold)T('BREATH',16+gunNow().mag*7.5,H-22,7.5,ICE);
 if(scoped&&scope>.5){const d=target();if(d&&has('dial')){const L=LANES[d.lane],q=solve(gunNow(),ZERO,L.yd,Math.sin(wind.a)*wind.mph),x=W/2+q.drift*.0254*L.ppm*ZOOM,y=H/2-q.drop*.0254*L.ppm*ZOOM;for(const[c,w]of[[INK,2],['#5cd0ff',1]]){U.strokeStyle=c;U.lineWidth=w;U.beginPath();U.arc(x,y,3.2,0,7);U.stroke()}}if(d){plate(W/2+34,H/2+36,48,13,'#0b0f1ccc');T(LANES[d.lane].yd+' YD',W/2+61,H/2+38.6,10.5,GOLD,1);if(LANES[d.lane].yd>300)T('AIM HIGH',W/2+59,H/2+52,8.5,ICE,1)}}
 if(msg&&!intro&&!(pop&&pop.y===26)){const w=wide(msg.s,11)+26,q=ease(clamp(Math.min(msg.t*6,(msg.d-msg.t)*6))),x=W/2-w/2+(1-q)*-60,y=H-40;U.globalAlpha=q;plate(x,y,w,17,'#0b0f1cdd');plate(x-3,y,3,17,msg.c==='red'?'#f0452e':msg.c==='green'?'#7cc04a':'#f2a92c');T(msg.s,W/2+2+(1-q)*-60,y+4.2,11,msg.c==='red'?RED:msg.c==='green'?LEAF:ICE,1);U.globalAlpha=1}}
// the big slanted words that slam in on a hit
function callout(){const p=pop,a=clamp(p.t/.13),out=clamp((p.t-p.d)/.18),s=1+(1-ease(a))*1.5,y=p.y||54,z=Math.min(p.z||30,W*.088);U.save();U.globalAlpha=(1-out)*a;U.translate(W/2+out*90,y+z*.36);const w=wide(p.s,z)+44;U.save();U.scale(clamp(a*1.6),1);plate(-w/2,-z*.62,w,z*1.24,fade(-w/2,0,w/2,0,'#0b0f1c00','#0b0f1ce0','#0b0f1ce0','#0b0f1c00'));plate(-w*.42,z*.62,w*.84,1.6,p.c[1]);U.restore();U.scale(s,s);T(p.s,0,-z*.36,z,p.c,1,{line:.16});U.restore();if(p.sub){U.globalAlpha=(1-out)*clamp(p.t*7-1);T(p.sub,W/2+out*90,y+z*1.12,10.5,ICE,1);U.globalAlpha=1}}
// a deer on the overlay: m units per metre, feet at x,y
function pose(d,x,y,m,f){const[i,c,r]=sheet(d,m*U.canvas.height/H,f),e=m/(m*U.canvas.height/H/r);U.save();U.translate(x,y);U.scale((d.dir||1)*e,e);U.drawImage(i,c[0],c[1],c[2],c[3],c[4],c[5],c[2],c[3]);U.restore()}
const idle=()=>A.look[0]+Math.floor(clamp(Math.sin(real*.5)*5+3,0,6));
// The Governor's entrance
function entrance(){const u=intro.t,q=ease(clamp(u*4)),o=ease(clamp((u-2.5)*4)),y=H*.50,h=62;U.save();U.globalAlpha=q*(1-o);plate(-30+(1-q)*-W+o*W,y,W+60,h,fade(0,y,0,y+h,'#3a1408','#8a2f10','#1a0a10'),0);U.beginPath();U.rect(0,y-26,W,h+26);U.clip();for(let i=0;i<26;i++){const x=((i*71+real*420*(1+i%3*.4))%(W+160))-80;U.globalAlpha=.20*q*(1-o);plate(x,y+(i*23)%h,60+i%4*30,.8,'#ffd890',0)}U.globalAlpha=q*(1-o);const m=66,p=info.king.pts[A.look[0]+4].head;pose({kind:'king',dir:1},W*.25-p[0]*m+(1-q)*-160+u*5,y+34+p[1]*m,m,A.look[0]+Math.floor(clamp(u*6,0,6)));U.restore();U.save();U.globalAlpha=q*(1-o);plate(-30,y-1.5,W+60,1.5,'#ffc860',0);plate(-30,y+h,W+60,1.5,'#ffc860',0);const x=W*.44+(1-q)*160-u*4;T('LEGENDARY WHITETAIL',x+3,y+13,10,GOLD);T('THE GOVERNOR',x,y+25,Math.min(30,W*.083),ICE);U.restore()}
const veil=(a,...c)=>{U.globalAlpha=a;U.fillStyle=c.length>1?fade(0,0,W,0,...c):c[0];U.fillRect(-2,-2,W+4,H+4);U.globalAlpha=1};
const prompt=(s,x,y,al)=>{U.globalAlpha=.65+.35*Math.sin(real*4);T(s,x,y,11,GOLD,al);U.globalAlpha=1};
const RANK={S:['#fff6c8','#ffb02c'],A:['#ffd0b8','#f0452e'],B:['#d8f0ff','#3f8ee0'],C:['#e8eef4','#8a98ac']};
// the winner's screen
function trophy(){const u=card.t,q=ease(clamp(u*4)),d=card.d,K=KIND[d.kind],king=d.kind==='king',s=Math.min(1,W/398),lerpIn=a=>ease(clamp((u-a)*4)),dx=W*.27,dy=H*.875,m=(king?74:84)*s;veil(.80*q,'#090c1a');
 U.save();U.translate((1-q)*-W,0);plate(-60,0,W*.53,H,fade(0,0,0,H,...(king?['#ffc850','#c04a14','#3a0f14']:['#f0a040','#9a4a20','#231a30'])),50);U.save();U.beginPath();U.moveTo(-10,0);U.lineTo(W*.53-10,0);U.lineTo(W*.53-60,H);U.lineTo(-60,H);U.clip();U.translate(dx,H*.42);U.globalAlpha=.16;U.fillStyle='#fff3c0';for(let i=0;i<14;i++){const a=i/14*6.283+real*.10;U.beginPath();U.moveTo(0,0);U.lineTo(Math.cos(a)*400,Math.sin(a)*400);U.lineTo(Math.cos(a+.2)*400,Math.sin(a+.2)*400);U.fill()}U.restore();plate(W*.53-60+1,0,3,H,'#fff3c0',50);U.restore();
 U.save();U.translate((1-lerpIn(.12))*-W*.7,0);U.globalAlpha=.6;U.drawImage(soft.canvas,dx-90*s,dy-9,180*s,18);U.globalAlpha=1;pose({kind:d.kind,dir:1},dx,dy,m,A.look[0]+Math.floor(clamp((u-.9)*6,0,6)));U.restore();
 const x=W*.545,w=W*.40;let o=lerpIn(.2);U.globalAlpha=o;T(king?'LEGENDARY!':card.best?'NEW BEST!':'TAGGED!',x+9+(1-o)*60,H*.075,12*Math.max(.85,s),GOLD);T(K.name.toUpperCase(),x+5+(1-o)*90,H*.145,Math.min(30,W*.078),ICE);U.globalAlpha=1;
 const rows=[[d.hit||'Hit',card.q,['#ffe9a0','#f2a92c'],card.g],K.pts?['Rack',d.net/242,['#ffd0b8','#e8502c'],`${K.pts} pts, ${d.net.toFixed(1)}`]:0,['Weight',d.lb/546,['#d0f0b0','#5aa838'],`${d.lb} lb`],['Range',LANES[d.lane].yd/400,['#c8ecff','#2c8ed8'],`${LANES[d.lane].yd} yd`]].filter(Boolean);
 rows.forEach((r,i)=>{const a=lerpIn(.45+i*.14),y=H*.335+i*H*.098;U.globalAlpha=a;T(r[0],x-i*4+(1-a)*50,y,10,GREY);T(i?r[3]:`Grade ${r[3]}`,x+w-i*4,y,10,ICE,2);bar(x-i*4,y+11,w,4.5,Math.min(1,r[1])*ease(clamp((u-.6-i*.14)*1.6)),r[2])});U.globalAlpha=1;
 const n=ease(clamp((u-1.2)*1.3));if(u>1.2){T('SCORE',x-14,H*.775,10,GREY);T('+'+Math.round(card.pts*n).toLocaleString('en-US'),x-20,H*.83,26*Math.max(.8,s),GOLD)}
 const r=clamp((u-1.65)/.14);if(r>0){U.save();U.translate(W*.885,H*.82);const z=1+(1-ease(r))*3;U.rotate(-.12);U.scale(z,z);U.globalAlpha=r;T(card.g,0,-20,54*Math.max(.8,s),RANK[card.g],1,{line:.13});U.restore()}
 if(u>2.2)prompt(touch?'TAP':'CLICK',W-8,H-13,2)}
function over(){const u=real-endR,q=ease(clamp(u*3)),s=Math.min(1,W/398);veil(.82*q,'#090c1a');U.globalAlpha=q;plate(-40+(1-q)*-W,H*.10,W*.80,H*.17,fade(0,0,W*.8,0,'#e8762c','#8a2f10'));T(`HUNT ${C.S.n} OF ${C.HUNTS} OVER`,W*.05+(1-q)*-W,H*.128,Math.min(26,W*.07),ICE);U.globalAlpha=1;
 for(let i=0;i<3;i++){const g=bag[i],a=ease(clamp((u-.2-i*.13)*4)),w=W*.29,x=W*.045+i*W*.31,y=H*.33+(1-a)*60,h=H*.36;U.globalAlpha=a;plate(x,y,w,h,g?fade(0,y,0,y+h,'#33406a','#141a30'):'#12172a99',10);if(g){plate(x,y+h-1.6,w,1.6,RANK[g.g][1],0);const p=info[g.kind].pts[A.look[0]].head,m=(g.kind==='king'?25:30)*s;pose({kind:g.kind,dir:1},x+w*.46,y+h*.70,m,A.look[0]+2);T(g.name,x+6,y+h*.76,9.5*Math.max(.8,s),ICE);T('+'+g.pts,x+w-3,y+h*.76,10*Math.max(.8,s),GOLD,2);T(g.g,x+14,y+5,17,RANK[g.g])}else T('OPEN TAG',x+w/2+4,y+h*.42,10,GREY,1)}U.globalAlpha=1;
 const n=ease(clamp((u-.6)*1.2));T('SCORE',W*.05,H*.755,10,GREY);T(Math.round(score*n).toLocaleString('en-US'),W*.04,H*.81,30,GOLD);T('SEASON',W*.34,H*.755,10,GREY);T(C.S.total.toLocaleString('en-US'),W*.33,H*.81,22);T('MONEY',W*.60,H*.755,10,GREY);T('$'+C.S.cash.toLocaleString('en-US'),W*.59,H*.81,22,LEAF);if(u>1)prompt(touch?'TAP TO GO ON':'CLICK TO GO ON',W-8,H-13,2)}
// places on the overlay that answer a tap, laid out afresh with every picture
let zones=[];const zone=(x,y,w,h,f)=>zones.push([x,y,w,h,f]);
const arrow=(x,y,r,a,c)=>{U.save();U.translate(x,y);U.rotate(a);U.fillStyle=c;U.beginPath();U.moveTo(0,-r);U.lineTo(r*.62,r*.7);U.lineTo(0,r*.3);U.lineTo(-r*.62,r*.7);U.fill();U.restore()};
function front(){const tall=W<300,s=tall?.86:W/398*.94,l=img.logo,lw=l.width/2*s,lh=l.height/2*s,x=tall?W/2-lw/2:W*.05,n=C.S.n;veil(.75,'#070a18','#070a1890','#070a1800');const m=tall?50:W*.186,kx=W*(tall?.76:.785);if(img.king190){U.globalAlpha=.6;U.drawImage(soft.canvas,kx-m,H*.95-8,m*2,16);U.globalAlpha=1;pose({kind:'king',dir:-1},kx,H*.95,m,idle())}
 U.imageSmoothingEnabled=false;U.drawImage(l,x,H*(tall?.04:.05)+Math.sin(real*1.3),lw,lh);U.imageSmoothingEnabled=true;let y=H*(tall?.04:.05)+lh+3;const px=tall?8:W*.035;
 plate(px+5,y,28,15,fade(0,y,0,y+15,'#ffb040','#d8481c'));T('2D',px+21,y+2.6,14,ICE,1);T(`HUNT ${n+1} OF ${C.HUNTS}`,px+42,y+.5,9.5,GOLD);T(C.DATES[n]+', '+C.phase(n).toLowerCase(),px+41,y+9.5,8.2,GREY);y+=20;
 Object.entries(STANDS).forEach(([id,q],i)=>{const on=id===site,py=y+i*16.5,w=112,v=C.windAt(q.face),bad=Math.cos(v.a)>.15,c=bad?'#ff6a4a':'#8fe05a';if(on)plate(px-3,py,3,14.5,'#f2a92c');plate(px,py,w,14.5,on?fade(0,py,0,py+14.5,'#33406a','#141a30'):'#0b0f1c99');T(q.name.toUpperCase(),px+10,py+3.4,10.8,on?ICE:GREY);arrow(px+w-8,py+7.2,5,v.a,c);zone(px-4,py-1,w+8,16.4,()=>{if(id!==site){S.blip(1);go(id)}})});
 y+=69;C.button('HUNT',px,y,58,20,1,zone,start,14);C.button('GEAR',px+66,y,50,20,0,zone,camp,12.5);if(C.S.cash)T('$'+C.S.cash.toLocaleString('en-US'),px+126,y+5,12,GOLD);
 if(!tall||!touch)T(touch?'Green wind keeps your scent off the deer':'Click: fire   Right click: scope   F: binoculars   Shift: hold breath   G: call   T: gear',px,H-12,8.6,GREY,0,{plain:1});if(best)T('BEST HERE  '+best.toLocaleString('en-US'),W-8,H-13,9.5,ICE,2)}
const camp=()=>{mode='camp';S.blip(1);pad()};
function act(what,id){if(what==='back'){S.blip(0);mode='title';pad()}else if(what==='pick'){C.choose(id);S.blip(0)}else{const q=C.deal();if(q==='bought')S.fanfare(false);else if(q==='took')S.blip(1);if(q&&q!=='poor')rifle().catch(()=>0)}}
function loading(p){clear();U.fillStyle='#090c1a';U.fillRect(-2,-2,W+4,H+4);T('HEAVY TIMBER 2D',W/2,H*.40,20,ICE,1);bar(W/2-60,H*.54,120,5,p,GOLD)}

// ---- the hunt
const say=(s,c,d=2.2)=>msg={s,c,t:0,d};
function title(){if(C.S.n>=C.HUNTS){mode='season';endR=real;pad();return}mode='title';scoped=false;scope=0;$('tip').textContent='A green arrow means the wind keeps your scent off the deer';card=null;deer=[];clock=80;cam=300;spawnT=0;closeup('king');S.music(true);pad()}
function start(){mode='hunt';$('tip').textContent='Drag anywhere to aim';hits=[];intro=null;stop=slow=punch=white=0;pop={s:'HUNT '+(C.S.n+1)+' OF '+C.HUNTS,sub:ST.name+', '+C.DATES[C.S.n],c:GOLD,t:0,d:1.5,y:70};clock=0;tags=3;score=0;bag=[];shots=0;deer=[];parts=[];card=null;mag=gunNow().mag;cyc=0;spawnT=2;seen=0;scoped=false;scope=0;ride=null;setGlass(false);gl=0;air=1;cam=(SPAN-W)/2;aim={x:W/2,y:125};wind=C.windAt(ST.face);S.music(false);S.fanfare(false);say(toRiver()>.15?'Your scent blows '+ST.to:toRiver()<-.5?'Wind is in your face':'Wind blows across',toRiver()>.15?'red':'green',3.4);pad()}
const pad=()=>{$('app').classList.toggle('pad',mode==='hunt'&&touch&&!card&&!ride);$('app').classList.toggle('home',mode==='title')};
// bucks move most in the rut, answer the rattle, and The Governor gets bolder as the season runs out
let lured=false;function spawn(){seen++;const r=R(),n0=C.S.n,big=has('cams')?1.5:1,king=(.06+n0*.007)*big,doe=lured?0:C.rut()?.28:.40,kind=mode==='title'?(r<.5?'young':'doe'):seen>3&&r<king&&!bag.some(b=>b.kind==='king')?'king':r<king+doe?'doe':r<1-(C.rut()?.38:.30)*big?'young':'mature',lane=mode==='title'?1:seen===1?1:R()<.34?0:R()<.62?1:2,L=LANES[lane],dir=R()<.5?1:-1,n=kind==='doe'&&R()<.5?2:1;lured=false;
 for(let i=0;i<n;i++){const v=1+(R()-.5)*.1,x=cam*L.f+(dir>0?-L.ppm*1.4-i*L.ppm*2.3:W+L.ppm*1.4+i*L.ppm*2.3);if(!i){closeup(kind);if(kind==='king'&&mode==='hunt'){intro={t:0};S.fanfare(true)}}deer.push({kind,lane,dir,x,y:L.y+(i-n/2)*2+(R()-.5)*4,an:'walk',fr:R()*24,st:'walk',tm:0,stops:[.25+R()*.2,.5+R()*.25].map(q=>q+i*.02),x0:x,nerv:0,want:1+R()*.25,v:1,sink:L.wade||0,lb:Math.round(KIND[kind].lb*v),net:KIND[kind].net*v,id:R()})}}
const mx=(d,L=LANES[d.lane])=>d.x-cam*L.f;
function flee(d,why){if(d.st==='flee'||d.st==='dead')return;d.st='flee';d.tm=0;d.an='run';d.fr=0;if(R()<.6)d.dir=mx(d)<W/2?-1:1;S.play('blow',.55*(1-d.yd0||1),(mx(d)/W-.5)*1.6);if(why&&mode==='hunt')say(why,'red')}
function think(d,dt){const L=LANES[d.lane],s=info[d.kind].s??1,go=(v,cyc,n)=>{d.x+=d.dir*v*L.ppm*dt;d.fr=(d.fr+v*dt/(cyc*s)*n)%n};d.tm+=dt;
 if(d.st==='walk'){d.an='walk';d.v+=(d.want-d.v)*dt*3;go(d.v,.8,24);const q=Math.abs(d.x-d.x0)/(W+L.ppm*2.8);if(d.stops.length&&q>d.stops[0]){d.stops.shift();d.tm=0;d.st=R()<.62?'graze':'look';d.dur=3+R()*4;d.an=d.st;d.fr=0}}
 else if(d.st==='graze'){if(d.tm<.9){d.an='graze';d.fr=d.tm/.9*7.99}else if(d.tm<d.dur){d.an='nib';d.fr=(d.tm*2)%4}else{d.an='graze';d.fr=clamp(1-(d.tm-d.dur)/.8)*7.99;if(d.tm>d.dur+.8)d.st='walk'}}
 else if(d.st==='look'){const q=d.tm<.45?d.tm/.45:d.tm>d.dur?1-(d.tm-d.dur)/.5:1;d.an='look';d.fr=clamp(q)*6.99;if(d.tm>d.dur+.5){d.st='walk'}}
 else if(d.st==='flee'){d.an='run';go(d.hurt?5.6:8.2,3.4,16);if(d.bleed&&(d.bleed-=dt)<=0)drop(d);const n=d.fr/16;if(L.wade){splash(d,2)}else if(R()<dt*20)parts.push({l:d.lane,x:d.x-d.dir*L.ppm*.5,y:d.y,vx:-d.dir*7,vy:-7-R()*8,s:.5+R()*.5,life:.35,c:d.lane?'#b8a888':'#8a9a48'})}
 else if(d.st==='dead'){d.an='fall';d.fr=Math.min(13.99,d.tm/.75*14);d.v*=1-dt*4;d.x+=d.dir*d.v*L.ppm*dt;if(L.wade)d.sink=lerp(L.wade,.10,clamp(d.tm/1.2));if(d.tm>1.7&&!d.done){d.done=1;tag(d)}}
 // the dead deer's splash, and legs pushing through water
 if(L.wade&&d.st==='walk'&&R()<dt*9)splash(d,1,.5);
 if(mode==='hunt'&&d.st!=='flee'&&d.st!=='dead'){const y=toRiver();if(y>.15&&Math.abs(d.x-scentX(L.y,L))<L.ppm*(1+L.yd*.02)){const was=d.nerv;d.nerv+=dt*(has('scent')?.2:.42)*(1.25-L.yd/600)*y*(wind.mph/6);if(was<.35&&d.nerv>=.35){d.st='look';d.tm=0;d.dur=2.6}if(d.nerv>1)flee(d,'It smelled you')}}
 const x=mx(d);if(x<-L.ppm*2.6-W*.6||x>W*1.6+L.ppm*2.6||(d.st!=='dead'&&(d.dir>0?x>W+L.ppm*2:x<-L.ppm*2)))d.gone=1}
function splash(d,n,p=1){const L=LANES[d.lane];for(let i=0;i<n;i++)parts.push({l:d.lane,x:d.x+(R()-.5)*L.ppm*1.1,y:d.y,vx:(R()-.5)*20*p,vy:-(12+R()*24)*p*(L.ppm/13)**.5,s:(R()<.4?1.2:.7)*(L.ppm/13)**.5,life:.6,c:R()<.5?'#ffffff':'#a8e4e4'})}
function drop(d){d.st='dead';d.tm=0;d.bleed=0;d.v=d.v>2?2.4:.4;if(LANES[d.lane].wade)splash(d,26,1.4);S.play('fall',.8,(mx(d)/W-.5)*1.6,.35)}
const GRADE=h=>({'Heart shot':'S','Double lung':'A','Shoulder':'B','Neck shot':'B','Head shot':'B'})[h]||'C';
function tag(d){tags--;const K=KIND[d.kind],q={'Heart shot':1.5,'Double lung':1.35,'Shoulder':1.1,'Neck shot':1.2,'Head shot':1}[d.hit]||.8,g=GRADE(d.hit),pts=Math.round((d.kind==='doe'?60:d.net*(d.kind==='king'?5:d.kind==='mature'?2:1.4))*q*(d.poor?.5:1)*(1+LANES[d.lane].yd/400));score+=pts;bag.push({name:K.name,kind:d.kind,pts,g});scoped=false;const nb=score>best;if(nb)best=score;try{localStorage.setItem(slot(),best)}catch{}card={d,pts,g,q:{S:1,A:.88,B:.68,C:.42}[g],t:0,best:nb&&bag.length>1};pad();S.fanfare(d.kind!=='doe')}
const sway=()=>{const a=(hold&&air>0?.18:1)*(scoped?swayBy()*.3:.3)*1.5;return[Math.sin(t*1.07)*a*1.2+Math.sin(t*2.3+1)*a*.4,Math.sin(t*1.63+.6)*a+Math.sin(t*2.9)*a*.3-kick*(scoped?5:16)]};
// which animal is under a screen point, tested against its own pixels, nearest first
function under(x,y){let best=null;for(const d of deer){if(d.lane<2&&behindTree(x,y))continue;const L=LANES[d.lane],[i,c,r]=sheet(d,L.ppm*12),f=12/r,u=(x-mx(d))*f*d.dir-c[4],v=(y-d.y-(d.sink||0)*L.ppm)*f-c[5];if(u<0||v<0||u>=c[2]||v>=c[3]||(L.wade&&y>d.y))continue;if(solid(i,c[0]+(u|0),c[1]+(v|0))&&(!best||d.lane>best.lane))best=d}return best}
// a trunk or crown in front of the far lane stops both the eye and the bullet
const behindTree=(x,y)=>{if(!ST.trees)return false;const i=img[ST.trees],[f,top]=LAYERS[ST.trees],u=(x+cam*f)*2|0,v=(y-top)*2|0;return u>=0&&v>=0&&u<i.width&&v<i.height&&solid(i,u,v)};
const pk=document.createElement('canvas').getContext('2d',{willReadFrequently:true});pk.canvas.width=pk.canvas.height=1;
const solid=(i,x,y)=>{pk.clearRect(0,0,1,1);pk.drawImage(i,x,y,1,1,0,0,1,1);return pk.getImageData(0,0,1,1).data[3]>99};
// where a bullet comes down: real drop and wind drift, in the deer's own scale
function fall(b){let[x,y]=b.p;x-=cam-b.cam;const d=nearest(x,y,3),L=LANES[d?d.lane:1],s=solve(gunNow(),ZERO,L.yd,Math.sin(wind.a)*wind.mph);return[x+s.drift*.0254*L.ppm,y-s.drop*.0254*L.ppm,s]}
// a scoped shot that is going to connect gets the camera. Walking deer are moved on by the time of flight, then put back
function follow(b){const w=deer.filter(d=>d.st==='walk').map(d=>[d,d.x]);for(const[d]of w)d.x+=d.dir*d.v*LANES[d.lane].ppm*b.t;const[x,y,s]=fall(b),d=under(x,y),end=d&&{x:d.x,y:d.y,an:d.an,fr:d.fr};for(const[d,x]of w)d.x=x;if(!d||d.st==='dead')return;const L=LANES[d.lane];ride={d,lane:d.lane,D:L.yd,x,y,end,hits:[x,y,s],zf:Math.max(3.4,62/L.ppm),fps:s.fps,dur:F.flight(L.yd),u:0,s:0,out:1,age:0,hit:0};hold=false;pad();S.whoosh(ride.dur)}
const point=()=>{const q=scope>.5?sway():sway().map(v=>v*.6);return[aim.x+q[0],aim.y+q[1]]},target=()=>nearest(...point(),1.6);
// the live deer the sight is on, or just above when holding over: within m metres
function nearest(x,y,m){let b=null,q=1;for(const d of deer){if(d.st==='dead')continue;const L=LANES[d.lane],v=Math.hypot(x-mx(d),y-d.y+.8*L.ppm)/L.ppm/m;if(v<q){q=v;b=d}}return b}
// without the scope a shot lands somewhere inside the open crosshair, and that circle covers more of a deer the farther it is
const loose=()=>scoped?0:4.6*(hold&&air>0?.65:1)*(has('rest')?.75:1);
// a shot also quiets the woods, so it is a while before another deer walks out
function fire(){if(mode==='pause'||card||ride)return;if(glass){setGlass(false);return}if(cyc>0||bullet)return;if(mag<=0){reload();return}mag--;shots++;spawnT=Math.max(spawnT,(has('can')?6:12)+R()*8);const G=gunNow();cyc=G.cyc;const p=point(),ra=R()*6.283,rr=loose()*Math.sqrt(-2*Math.log(1-R()*.93)),d=nearest(...p,3),yd=d?LANES[d.lane].yd:150;p[0]+=Math.cos(ra)*rr;p[1]+=Math.sin(ra)*rr;S.play('rifle',has('can')?.35:.9,0,0,has('can')?1.25:1/Math.sqrt(G.kick)**.4);S.play('bolt',.6,0,.45*G.cyc/1.25);bullet={p,t:yd/950,T:yd/950,yd,cam,open:!scoped};if(scoped)follow(bullet);muzzle=has('can')?.03:.09;white=Math.max(white,.16);kick=G.kick;shake=.55*G.kick;punch=Math.max(punch,.35);const[a,b]=sprite.muzzle||[W*.7,H*.6];if(!scoped)for(let i=0;i<10;i++)parts.push({l:3,x:a+cam+R()*6,y:b+R()*6,vx:-14+R()*22,vy:-10-R()*20,s:7+R()*8,life:.5+R()*.6,puff:1,g:-1})}
function reload(){if(cyc>0)return;cyc=2.2;mag=gunNow().mag;S.play('bolt',.7);S.play('bolt',.5,0,.9);say('Reloading')}
// everything that happens on the frame a bullet lands: freeze, flash, sparks, camera punch, then the words
function slam(d,x,y,h){const kill=h&&h!=='Double lung',king=d.kind==='king',v=ride&&(fly(ride.lane<2||ST.water?'bank':'mid'),view),q=scope>.5?sway():0,sx=v?(x-v.ax)*v.z+v.cx:q?(x-aim.x-q[0])*ZOOM+W/2:x,sy=v?(y-v.ay)*v.z+v.cy:q?(y-aim.y-q[1])*ZOOM+H/2:y,p=king?1.25:kill?1:.7;stop=king?.22:kill?.14:.09;slow=king?1.3:kill?.75:0;punch=p;shake=.5+p*.4;white=.22;d.flash=.07;cv.style.transformOrigin=`${sx/W*100}% ${sy/H*100}%`;hits.push({x:sx,y:sy,t:0,p,seed:R()*99,c:h?['#ffe9a0','#ffb23c']:['#ffd0b8','#f0683c']});if(h)pop={s:h.toUpperCase()+'!',sub:h==='Double lung'?'It won\'t go far':'',c:{S:GOLD,A:RED,B:ICE,C:ICE}[GRADE(h)],t:0,d:kill?1.5:1.1,y:h&&scope>.5?26:50}}
function land(b){if(ride&&ride.d.st!=='dead')Object.assign(ride.d,ride.end); // what the camera promised is what happens
 const[x,y,s]=ride?ride.hits:fall(b),d=under(x,y);if(d&&d.st!=='dead'){const M=LANES[d.lane],pt=info[d.kind].pts[frame(d)],z=info[d.kind].s||1,u=(x-mx(d))*d.dir/M.ppm,v=(y-d.y)/M.ppm-(d.sink||0),near=n=>Math.hypot(u-pt[n][0],v+pt[n][1])/z;for(let i=0;i<7;i++)parts.push({l:d.lane,x:x+cam*M.f,y,vx:(R()-.5)*14,vy:-R()*14,s:.5,life:.35,c:R()<.6?'#c23a30':'#e8d8c0'});S.play('thump',1,(x/W-.5)*1.4);
  const h=near('v')<.075?'Heart shot':near('head')<.12?'Head shot':near('neck')<.15?'Neck shot':near('v')<.17?'Double lung':near('sh')<.14?'Shoulder':'';
  slam(d,x,y,h||(d.hurt&&'Follow-up hit'));if(h){d.hit=h;if(h==='Double lung'&&!gunNow().power){flee(d);d.an='run';d.bleed=.9;d.hurt=1}else drop(d)}else if(d.hurt){d.hit='Follow-up';drop(d)}else{d.hurt=d.poor=1;flee(d);say('Hit far back. Shoot again!','red')}}
 else{const water=ST.water&&y>146&&y<190,l=y<LANES[0].y+4?0:y<150?1:y<185?2:3;for(let i=0;i<14;i++)parts.push({l,x:x+cam*(LANES[l]?.f??1),y,vx:(R()-.5)*30,vy:-(water?60:34)*R(),s:R()<.3?2:1,life:.6,c:water?'#eafcff':'#9a8c70'});if(deer.some(e=>e.st!=='dead'&&mx(e)>0&&mx(e)<W))say(b.open?'Missed. Use the scope at this range':s.drop<-7?'Shot fell low. Aim higher this far out':Math.abs(s.drift)>7?'The wind pushed it. Aim into the wind':'Missed',b.open||s.drop<-7||Math.abs(s.drift)>7?'':'red',2.8)}
 for(const e of deer)if(e.st!=='dead'&&!e.hurt){const near=mx(e)>-40&&mx(e)<W+40;if(near&&!(has('can')&&R()<.6))setTimeout(()=>mode==='hunt'&&flee(e),120+R()*380);else if(near&&e.st!=='flee'){e.st='look';e.an='look';e.fr=0;e.tm=0;e.dur=2.5}}}
function call(){if(mode!=='hunt'||card||callT>0)return;S.play('grunt',.9);callT=1.2;let hit=0;for(const d of deer){if(d.st!=='walk'&&d.st!=='graze')continue;const x=mx(d);if(x<-20||x>W+20)continue;d.called=(d.called||0)+1;if(d.called>(has('calls')?4:2)){flee(d,'Called too much');continue}if(d.kind==='doe'&&R()<.5)continue;d.st='look';d.an='look';d.fr=0;d.tm=0;d.dur=3.2;hit=1}if(!hit&&deer.length<3){spawnT=Math.min(spawnT,has('calls')?1:2.5);lured=has('calls')}}
function setGlass(v){if(v===glass||v&&(mode!=='hunt'||card||ride||bullet))return;if(v){setScope(false);scope=0}glass=v;S.blip(v);$('glass').classList.toggle('on',v)}
function setScope(v){if(mode!=='hunt'||card||ride||v===scoped)return;if(v&&glass){setGlass(false);gl=0;scope=.5}scoped=v;S.blip(v);$('scope').classList.toggle('on',v)}

// moves the shot camera on by dt real seconds; returns how slowly the world runs meanwhile, so the bullet lands as the camera arrives
function drive(dt){const r=ride,d=r.d;r.age+=dt;if(!r.hit){r.u=bullet?1-bullet.t/bullet.T:1;r.s=F.travel(r.u,r.zf);return bullet?bullet.T/r.dur:1}
 // after the hit, ease back and keep the animal in the picture until it is down
 const L=LANES[r.lane];r.hit+=dt;r.s=F.travel(1,r.zf);r.out=lerp(1,.7,ease(clamp(r.hit/1.3)));if(!d.gone){const q=1-Math.exp(-dt*5);r.x+=(mx(d)-r.x)*q;r.y+=(d.y+(d.sink||0)*L.ppm*.5-.75*L.ppm-r.y)*q*.6}
 if(!card&&r.hit>(d.st==='dead'?4:d.bleed>0?3:1.1)){ride=null;pad()}return 1}
function step(dt){real+=dt;muzzle-=dt;punch*=Math.exp(-dt*6);white=Math.max(0,white-dt*3.2);for(const h of hits)h.t+=dt;hits=hits.filter(h=>h.t<.62);for(const d of deer)if(d.flash>0)d.flash-=dt;if(pop&&(pop.t+=dt)>pop.d+.18)pop=null;if(intro&&(intro.t+=dt)>2.75)intro=null;
 if(stop>0){stop-=dt;shake=Math.max(0,shake-dt*2);return}if(slow>0){slow-=dt;if(!card)dt*=lerp(1,.28,clamp(slow*4))}
 if(ride)dt*=drive(dt);
 t+=dt;kick*=Math.exp(-dt*7);shake=Math.max(0,shake-dt*2.5);if(cyc>0&&(cyc-=dt)<=0&&mag<=0&&mode==='hunt')reload();callT-=dt;if(msg&&(msg.t+=dt)>msg.d)msg=null;
 for(const p of parts){p.life-=dt;p.vy+=(p.g??150)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.life>0);
 if(card){card.t+=dt;if(card.close){const d=card.d;card=null;d.gone=1;ride=null;pad();if(tags<=0)end()}}
 else if(mode==='hunt'||mode==='title'||mode==='camp'||mode==='season'){scope=clamp(scope+(scoped?dt:-dt)*5);gl=clamp(gl+(glass?dt:-dt)*6);
  if(mode==='hunt'){clock+=dt;if(clock>=DAY&&!deer.some(d=>d.st==='dead'))end();air=clamp(air+(hold?-dt/4.5:dt/3));if(air<=0)hold=false;
   const e=W*.2,l=clamp((e-aim.x)/e),r=clamp((aim.x-W+e)/e);if(!ride)cam=clamp(cam+(r*r-l*l)*dt*(scoped?25:glass?110:230),0,SPAN-W);if(gl>.9)for(const d of deer){const m=LANES[d.lane].ppm,x=mx(d);if(!d.mark&&d.st!=='dead'&&Math.abs(x-aim.x)<W*.36/F.GZ&&Math.abs(d.y-m-aim.y)<78/F.GZ&&!(d.lane<2&&behindTree(x,d.y-m))&&(d.gl=(d.gl||0)+dt)>LOOK){d.mark=1;S.blip(1)}}wind.a+=Math.sin(t*.13)*dt*.02;if(bullet&&(bullet.t-=dt)<=0){const b=bullet;bullet=null;if(ride){ride.u=1;ride.s=F.travel(1,ride.zf)}land(b);if(ride)ride.hit=.001}}
  else cam=(SPAN-W)*(.5+.42*Math.sin(t*.06));
  for(const d of deer)think(d,dt);deer=deer.filter(d=>!d.gone);deer.sort((a,b)=>a.y-b.y);if(deer.length<(mode==='hunt'?4:1)&&(spawnT-=dt)<0){spawn();spawnT=mode==='hunt'?6+R()*9:3+R()*5}}
 let w=0,r=0,pan=0;for(const d of deer){if(d.st==='walk')w=Math.max(w,[.12,.3,.5][d.lane]);if(d.st==='flee')r=Math.max(r,[.3,.5,.8][d.lane]);pan=mx(d)/W-.5}if(S.c){S.set('steps',w,pan);S.set('run',r,pan);S.set('woods',mode==='hunt'?.35:.12);S.set('wind',mode==='hunt'?.03+wind.mph*.012:0);S.set('water',!ST.water?0:mode==='hunt'?.12:.06)}}
function end(){C.record(site,score,bag);mode='over';ride=null;setGlass(false);scoped=false;scope=0;S.music(true);pad();endT=t;endR=real}
let endT=0,endR=0,last=0;
function loop(n){watch(n-last);const dt=Math.min(.05,(n-last)/1000||0);last=n;if(mode!=='load'&&mode!=='pause')step(dt);if(mode!=='load')render();requestAnimationFrame(loop)}

// ---- controls: mouse points straight at the target; a finger drags the sight from anywhere
let drag=null,ox=0,oy=0;const scr=e=>{const r=$('v').getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
const press=e=>{S.start();if(mode==='load')return 1;if(e){const[x,y]=scr(e),q=zones.find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);if(q){q[4]();return 1}}if(mode==='title'){if(!e)start();return 1}if(mode==='camp'){if(!e)act('back');return 1}if(mode==='season'){if(real-endR>2){C.renew();title()}return 1}if(mode==='over'){if(t-endT>1){if(C.S.n>=C.HUNTS){mode='season';endR=real;pad()}else title()}return 1}if(card){if(card.t<1.6)card.t=1.6+1;else card.close=1;return 1}if(ride){if(ride.hit>.5){if(ride.d.st!=='dead')ride=null;pad()}else if(bullet)ride.dur=Math.min(ride.dur,.12);return 1}};
function move(dx,dy){if(ride)return;const s=scoped?.12:glass?.32:1;aim.x=clamp(aim.x+dx*s,6,W-6);aim.y=clamp(aim.y+dy*s,30,214)}
$('app').addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;touch=e.pointerType!=='mouse';if(press(e))return;pad();if(touch){drag=e.pointerId;[ox,oy]=scr(e)}else if(e.button===2)setScope(!scoped);else fire()});
addEventListener('pointermove',e=>{const[x,y]=scr(e);if(e.pointerType==='mouse'){if(scoped||glass)move(x-ox,y-oy);else if(mode==='hunt'&&!ride){aim.x=clamp(x,6,W-6);aim.y=clamp(y,30,214)}ox=x;oy=y}else if(drag===e.pointerId){const g=scoped?1:1.35;move((x-ox)*g,(y-oy)*g);ox=x;oy=y}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag===e.pointerId)drag=null;if(e.target?.id!=='hold'||n==='pointercancel'||1){hold=e.pointerType==='mouse'?hold:holdId===e.pointerId?false:hold;if(!hold)$('hold').classList.remove('on')}});
let holdId=null;$('hold').addEventListener('pointerdown',e=>{holdId=e.pointerId;hold=air>.1;$('hold').classList.add('on')});
const btn=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(id!=='mute'&&press())return;f()});btn('fire',()=>fire());btn('scope',()=>setScope(!scoped));btn('call',call);btn('glass',()=>setGlass(!glass));btn('mute',()=>{S.start();S.mute(S.on);$('mute').style.opacity=S.on?.85:.4});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat)return;const c=e.code;const by={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[c];if(mode==='title'){const k=Object.keys(STANDS),n=+c.replace('Digit','');if(by||k[n-1]){go(by?k[(k.indexOf(site)+by+k.length)%k.length]:k[n-1]);return}if(c==='KeyT'){camp();return}}if(mode==='camp'){e.preventDefault();if(by)C.choose(C.ITEMS[(C.ITEMS.indexOf(C.pick)+(/Up|Down/.test(c)?by*3:by)+9)%9]);else act(c==='Enter'||c==='Space'?'deal':'back');return}if(c==='Space'||c==='Enter'){e.preventDefault();if(!press())fire()}else if(c==='ShiftLeft'||c==='ShiftRight')hold=air>.1;else if(c==='KeyE')setScope(!scoped);else if(c==='KeyF')setGlass(!glass);else if(c==='KeyG')call();else if(c==='KeyR'&&mag<gunNow().mag)reload();else if(c==='KeyM')$('mute').dispatchEvent(new Event('pointerdown'))});
addEventListener('keyup',e=>{if(e.code.startsWith('Shift'))hold=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='hunt')mode='pause';S.c?.suspend()}else{if(mode==='pause')mode='hunt';if(S.c)S.c.resume();last=performance.now()}});
size();boot().then(()=>{if(!window.__manual)requestAnimationFrame(loop)});
window.__g={setGlass,follow,go,solve,ZERO,nearest,line:()=>sprite.line,C,camp,act,zones:()=>zones,closeup,slam,step,render,start,fire,setScope,call,under,point,size,title,get s(){return{ride,glass,gl,bullet,touch,mode,site,LANES,cam,aim,deer,scoped,scope,mag,tags,score,card,clock,wind,W,k,bag,shots,msg,parts:parts.length,stop,slow,hits,pop,easy,pace,img,near}},set(o){if('cam'in o)cam=o.cam;if('clock'in o)clock=o.clock;if('wind'in o)wind=o.wind;if('hold'in o)hold=o.hold;if('aim'in o)aim=o.aim;if('scope'in o){scope=o.scope;scoped=o.scope>0}if('t'in o)t=o.t;if('easy'in o){easy=o.easy;size()}if('spawnT'in o)spawnT=o.spawnT;if(o.intro)intro={t:0};if(o.card){card=o.card}},add:o=>{deer.push({kind:'mature',lane:1,dir:1,x:300,y:LANES[o.lane??1].y,an:'walk',fr:0,st:'walk',tm:0,stops:[],x0:0,nerv:0,want:.85,v:.85,sink:LANES[o.lane??1].wade||0,lb:250,net:180,...o});return deer.at(-1)},press};
