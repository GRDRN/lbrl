// Between hunts: the ten-hunt season, money, rifles and gear, and the two screens that show them.
import {U,T,plate,fade,bar,wide,INK,GOLD,ICE,LEAF,GREY,RED} from './ui.js?v=7';
const KEY='heavy-timber-2d-season',R=Math.random;
export const HUNTS=10,DATES=['Oct 3','Oct 11','Oct 19','Oct 27','Nov 2','Nov 8','Nov 12','Nov 17','Nov 30','Dec 12'];
export const phase=n=>n<3?'Early season':n<4?'Pre-rut':n<8?'Peak rut':'Late season';
// muzzle speed (fps), G1 ballistic coefficient and bullet weight are typical factory figures; cyc is seconds between shots, tip the metres from grip to muzzle
export const GUNS={
 g270:{name:'Ridgeline 270',v:3060,bc:.433,gr:130,mag:4,cyc:1.25,kick:1,tip:0.8,price:0,note:'Walnut stock, fast and flat. A good all-round deer rifle.'},
 g243:{name:'Kestrel 243',v:2960,bc:.405,gr:100,mag:5,cyc:.8,kick:.55,tip:0.78,price:900,note:'Five quick shots and little kick. The light bullet drifts more in wind.'},
 g300:{name:'Highmark 300',v:2960,bc:.507,gr:180,mag:3,cyc:1.5,kick:1.5,power:1,tip:0.86,price:2600,note:'Holds true in wind, and a lung shot drops a deer where it stands. It kicks.'}};
export const GEAR={
 rest:{name:'Shooting rail',price:500,note:'Rest the rifle on it and the scope sways half as much.'},
 calls:{name:'Rattling antlers',price:600,note:'Calling brings bucks in sooner, and deer put up with twice as many calls.'},
 scent:{name:'Carbon suit',price:700,note:'Deer downwind take about twice as long to smell you.'},
 dial:{name:'Holdover reticle',price:900,note:'A blue ring in the scope marks where the bullet will land, wind and drop included.'},
 cams:{name:'Trail cameras',price:1200,note:'Know where the big ones walk: more mature bucks, and better odds of The Governor.'},
 can:{name:'Suppressor',price:1500,note:'Other deer often stay put after your shot.'}};
const breeze=()=>({mph:3+R()*8,a:R()*6.283});
const fresh=()=>({n:0,total:0,log:[],top:null,wind:breeze()});
export const S={...fresh(),cash:0,best:0,gun:'g270',own:['g270'],...(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}})()};
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
export const has=id=>S.own.includes(id);
export const rut=()=>S.n>=4&&S.n<8;
// each stand faces its own way, so one morning's wind helps some and hurts others. 0 blows straight at the deer
export const windAt=face=>{const a=S.wind.a-face;return{mph:S.wind.mph,a:Math.atan2(Math.sin(a),Math.cos(a))}};
export function record(site,score,bag){S.n++;S.total+=score;S.cash+=score;S.log.push({site,score});for(const b of bag)if(!S.top||b.pts>S.top.pts)S.top={name:b.name,kind:b.kind,pts:b.pts,g:b.g};S.wind=breeze();if(S.n>=HUNTS)S.best=Math.max(S.best,S.total);save()}
export function renew(){Object.assign(S,fresh());save()}
export let pick='g270';export const choose=id=>pick=id;
export const ITEMS=[...Object.keys(GUNS),...Object.keys(GEAR)],item=id=>GUNS[id]||GEAR[id];
// buys the chosen thing, or takes a rifle already owned. returns what happened
export function deal(){const it=item(pick);if(!has(pick)){if(S.cash<it.price)return'poor';S.cash-=it.price;S.own.push(pick);if(GUNS[pick])S.gun=pick;save();return'bought'}if(GUNS[pick]&&S.gun!==pick){S.gun=pick;save();return'took'}return''}
const money=v=>'$'+Math.round(v).toLocaleString('en-US');
function wrap(s,x,y,w,size,c){let l='';for(const q of s.split(' ')){if(l&&wide(l+' '+q,size,1)>w){T(l,x,y,size,c,0,{plain:1});y+=size*1.22;l=q}else l=l?l+' '+q:q}T(l,x,y,size,c,0,{plain:1})}
export function button(s,x,y,w,h,on,zone,f,big){plate(x,y,w,h,on?fade(0,y,0,y+h,'#ffb040','#d8481c'):fade(0,y,0,y+h,'#46568c','#1c2444'));T(s,x+w/2+h*.14,y+h*.5-(big||h*.62)*.36,big||h*.62,ICE,1);zone(x,y,w+h*.28,h,f)}
export function shop(W,H,img,zone,act,touch){const m=W*.03,g=5,cw=(W-m*2-g*2-8)/3,s=Math.min(1,W/360),right=W-m-(W>256?28:0);
 button('BACK',m,8,46,17,0,zone,()=>act('back'));T('GEAR',m+60,8.5,19,ICE);T(money(S.cash),right,8.5,19,GOLD,2);
 ITEMS.forEach((id,i)=>{const it=item(id),gun=GUNS[id],r=i<3?0:1+((i-3)/3|0),x=m+(i%3)*(cw+g),y=[33,83,111][r],h=gun?46:25,on=pick===id,own=has(id),use=S.gun===id;if(on)plate(x-1.5,y-1.5,cw+3,h+3,'#f2a92c',6);plate(x,y,cw,h,on?fade(0,y,0,y+h,'#7084c0','#1a2140'):gun?fade(0,y,0,y+h,'#5a688ed0','#161c34e0'):'#0b0f1cd0',6);
  if(gun&&img[id+'s']){const q=img[id+'s'],w=cw-12;U.drawImage(q,0,4,q.width,82,x+8,y+(W<300?9:5),w,w*82/q.width)}
  T(it.name,x+(gun?7:9),y+(gun?h-13.5:3.6),Math.max(8.4,10*s),own?ICE:GREY);const tag=use?'IN HAND':own?'OWNED':money(it.price),c=use?GOLD:own?LEAF:S.cash>=it.price?GOLD:GREY;if(gun)T(tag,x+cw+2,y+4,8.4,c,2);else T(tag,x+7,y+14.5,8.4,c);zone(x,y,cw,h,()=>act('pick',id))});
 const it=item(pick),own=has(pick),y=143;plate(m,y,W-m*2-8,58,fade(0,y,0,y+58,'#141a30f0','#0b0f1cf0'),8);plate(m+.5,y+57,W-m*2-8,1.5,'#f2a92c',0);T(it.name,m+14,y+6,14,ICE);
 const G=GUNS[pick],bw=W<300?66:78;if(G){const b=[['Speed',(1.7-G.cyc)/1.1],['Punch',G.gr/190],['Kick',G.kick/1.6]];b.forEach(([n,v],i)=>{const x=m+13+i*(W-m*2-bw-34)/3,w=(W-m*2-bw-34)/3-8;T(n,x,y+22.5,7.6,GREY);bar(x,y+31,w,3,v,i===2?RED:GOLD)})}
 wrap(it.note,m+(G?9:11),y+(G?38:24),W-m*2-bw-34,8.8,'#cfd9ea');
 const s2=!own?'BUY '+money(it.price):G&&S.gun!==pick?'TAKE IT':G?'IN HAND':'OWNED',can=!own?S.cash>=it.price:G&&S.gun!==pick;button(s2,W-m-bw-16,y+17,bw,22,can,zone,()=>act('deal'),11.5);if(!own&&!can)T(money(it.price-S.cash)+' short',W-m-bw/2-12,y+43.5,8.4,GREY,1);
 T(touch?'Your hunting score is your pay.':'Your hunting score is your pay.   Arrows and Enter work too.',m,H-14,8.8,GREY,0,{plain:1})}
const RANKS=[[12000,'S','LEGEND OF THE TIMBER',['#fff6c8','#ffb02c']],[8000,'A','MASTER HUNTER',['#ffd0b8','#f0452e']],[4500,'B','SEASONED HUNTER',['#d8f0ff','#3f8ee0']],[0,'C','ROOKIE SEASON',['#e8eef4','#8a98ac']]];
// ten bars, one a hunt, then the total and the rank it earns
export function finale(W,H,u,names,pose,ask){const s=Math.min(1,W/398),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},[,g,title,c]=RANKS.find(r=>S.total>=r[0]),q=e(u*3);plate(-40+(1-q)*-W,H*.06,W*.84,H*.15,fade(0,0,W*.8,0,'#e8762c','#8a2f10'));T('SEASON COMPLETE',W*.05+(1-q)*-W,H*.088,Math.min(24,W*.066),ICE);
 const top=Math.max(1,...S.log.map(l=>l.score)),x0=W*.05,w=W*.56/HUNTS,by=H*.66;S.log.forEach((l,i)=>{const a=e((u-.3-i*.1)*3),h=Math.max(2,l.score/top*H*.30*a),x=x0+i*w;plate(x,by-h,w*.72,h,l.score===top?fade(0,by-h,0,by,'#ffe9a0','#f2a92c'):fade(0,by-h,0,by,'#7ea2e0','#2c4684'),1);T(String(i+1),x+w*.36,by+3,8,GREY,1)});
 T('BEST DAY '+top.toLocaleString('en-US')+'  '+(names[(S.log.find(l=>l.score===top)||{}).site]||'').toUpperCase(),x0,by+14,8.8,GREY);
 const n=e((u-1.4)*1.1);T('SEASON',x0,H*.79,9,GREY);T(Math.round(S.total*n).toLocaleString('en-US'),x0-3,H*.835,26*Math.max(.85,s),GOLD);T('BEST SEASON',W*.36,H*.79,9,GREY);T(S.best.toLocaleString('en-US'),W*.355,H*.845,18*Math.max(.85,s),ICE);
 if(S.top){const a=e((u-.8)*3);U.globalAlpha=a;pose({kind:S.top.kind,dir:-1},W*.81,H*.70,(S.top.kind==='king'?46:54)*s);T('BEST DEER',W*.81,H*.725,8,GREY,1);T(S.top.name,W*.81,H*.765,11,ICE,1);U.globalAlpha=1}
 if(u>2.2){const r=e((u-2.2)*7);U.globalAlpha=r;U.save();U.translate(W*.90,H*.15);U.scale(4-3*r,4-3*r);U.rotate(-.1);T(g,0,-17,44*Math.max(.85,s),c,1,{line:.13});U.restore();T(title,W-8,H*.835,Math.min(13,W*.034),c,2);U.globalAlpha=1;ask()}}
