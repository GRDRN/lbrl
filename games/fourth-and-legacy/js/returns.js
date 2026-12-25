'use strict';
// ---- Kickoffs and returns. The kick itself is a short scene behind the kicker; while the ball hangs, the field turns round
// and the return is an ordinary live play with the receiving team driving toward +y.
// shed: how fast blocks come apart, grab: how surely a blocker gets hold, pace: how hard the coverage runs before the catch, sf: how far back the two safety men stay, com: when they step up
const RET={shed:{ko:1,punt:1.5},grab:14,ko:.6,punt:.9,sf:[11,20],com:7,tire:.13};
const fast_=l=>[...l.WR.slice(2),...l.HB.slice(1,2),...l.CB.slice(1,3)].filter(Boolean).sort((a,b)=>(b.r.spd*.6+b.r.agi*.3+b.r.car*.1)-(a.r.spd*.6+a.r.agi*.3+a.r.car*.1));
class KickOff{
 constructor(m,o){const G=m.G,O=G.lu[o],D=G.lu[1-o];Object.assign(this,{kick:1,kind:'ko',pu:false,ph:'pre',t:0,A:[],rec:[],human:null,los:35,bx:0,fd:-99,play:{t:'k'},car:null,res:null,S:{},ev:[]});
  const add=(t,p,x,y,st,rl)=>{const a=new Agent(t,'k'+this.A.length,p,x,y,0);a.st=st;a.rl=rl;this.A.push(a);return a},pool=(q,ks,no)=>{const u=new Set(no);return()=>{for(const[k,i]of ks)if(q[k][i]&&!u.has(q[k][i])){u.add(q[k][i]);return q[k][i]}return q.OL[0]}};
  const r=[...fast_(D),...D.WR,...D.CB].filter((p,i,A)=>A.indexOf(p)==i).slice(0,2),cv=pool(O,[['CB',1],['CB',2],['S',1],['LB',1],['LB',2],['LB',3],['S',2],['WR',3],['CB',3],['WR',4],['S',0],['LB',0],['HB',1],['TE',1],['LB',4]]),bk=pool(D,[['TE',1],['LB',2],['LB',3],['TE',2],['LB',1],['S',2],['S',1],['HB',1],['LB',0],['CB',2],['S',0],['LB',4],['TE',0]],r);
  [-24,-18.5,-13,-8,-3.5,3.5,8,13,18.5,24].forEach(x=>add(0,cv(),x,34,'st2','cov'));this.kk=add(0,O.K[0],-2.2,26.5,'idle','k');
  [-19,-9.5,0,9.5,19].forEach(x=>add(1,bk(),x,47,'ready','fr'));[-13,-4.5,4.5,13].forEach(x=>add(1,bk(),x,68,'ready','md'));this.rt=add(1,r[0],-6,97,'ready','ret');add(1,r[1]||D.WR[0],7,94,'ready','up');
  this.qb=this.kk;this.ball={x:0,y:35,z:.15,st:'tee'}}
 e(n,d){this.ev.push([n,d])}
 go(aim,pow,out){this.ph='live';this.out=out;this.t=0;for(const a of this.A)a.st=null}
 to(...a){Kick.prototype.to.apply(this,a)}
 step(dt){this.t+=dt;for(const a of this.A)if(a.act){a.act.t+=dt;if(a.act.t>a.act.T)a.act=null}if(this.ph=='pre')return;const b=this.ball,t=this.t,k=this.kk,T0=.95,T1=1.57;
  if(t<T0)this.to(k,-.75,33.2,t<.15?2:7.6,dt);else if(t<T1){if(!k.act)k.act={n:'kick',t:0,T:1.35};k.vx=(-.35-k.x)/(T1-t+.05);k.vy=(34.6-k.y)/(T1-t+.05)}else{k.vx*=.93;k.vy*=.93}
  if(t>T1&&b.st=='tee'){const o=this.out;Object.assign(b,{st:'air',sx:0,sy:35,tx:o.x,ty:o.y,T:o.T,t:0,z0:.15,vz:(1.35-.15)/o.T+G*o.T/2,h:Math.atan2(o.x,o.y-35),spin:0,tum:true,z1:1.35});this.e('kick')}
  if(b.st=='air'){b.t+=dt;const u=Math.min(1,b.t/b.T);b.x=b.sx+(b.tx-b.sx)*u;b.y=b.sy+(b.ty-b.sy)*u;b.z=Math.max(.1,b.z0+b.vz*b.t-G*b.t*b.t/2);b.spin+=dt*30}
  for(const a of this.A){if(a==k)continue;if(!a.t){if(t>T1-.3)this.to(a,a.x0*.96,90,a.top*.96,dt)}else if(t>T1)this.to(a,a.x0*.8+(b.tx||0)*.15,a.rl=='ret'||a.rl=='up'?a.y0:a.y0+9,a.rl=='ret'?3:5,dt,Math.PI);else this.to(a,a.x,a.y,0,dt,Math.PI)}
  for(const a of this.A){a.x+=a.vx*dt;a.y+=a.vy*dt}}
}
class Ret extends Play{
 constructor(o){super({los:20,togo:100,play:{t:'ret',f:'gun',tag:'ret',nm:'Return',hole:0},dplay:DPLAYS[1],off:o.from,def:null,...o});this.kind=o.kind;this.ph='live';this.mode='run';this.handed=1;this.fd=999;this.qb={none:1,p:null,R:{}};this.fc=0;this.still=0;for(const a of this.A)a.st=null}
 // the same twenty-two men, seen from the other end
 build(K){this.S={};this.rec=[];this.ol=[];this.dl=[];this.sf=[];this.cb=[];for(const s of K.A){const t=1-s.t,a=new Agent(t,(t?'C':'B')+this.A.length,s.p,-s.x,100-s.y,t?this.bonD:this.bonO);a.x0=-s.x0;a.rl=s.rl;a.h=s.h+Math.PI;a.vx=-s.vx;a.vy=-s.vy;a.job={k:'cov'};this.A.push(a);if(s==K.rt)this.rt=a}
  this.O=this.A.filter(a=>!a.t);this.D=this.A.filter(a=>a.t);this.lb=this.D.filter(a=>a.rl!='k').sort((a,b)=>Math.abs(a.x0)-Math.abs(b.x0));for(const a of this.D){a.dl_=rnd()*.5;a.sfy=a.rl=='pp'||a.rl=='cov'&&a.x0==8?1:a.rl=='line'&&Math.abs(a.x0)<.5||a.rl=='cov'&&a.x0==-8?2:0;if(a.sfy==2)a.free=1e9}}
 // a long run takes it out of him, so the chase gets a chance
 kb(c){return super.kb(c)*(1-RET.tire*cl((c.y-this.los-22)/25,0,1))}
 // whoever can get under it takes it
 kicked(b){const X=-b.tx,Y=100-b.ty;if(this.kind=='ko'){const q=this.O.filter(a=>a.rl=='ret'||a.rl=='up'||a.rl=='md'&&Y>18),m=q.sort((a,c)=>hyp(a.x-X,a.y-Y)-hyp(c.x-X,c.y-Y)+(c.rl=='ret'?1:0)-(a.rl=='ret'?1:0))[0];this.rt=m}this.ball={...b,x:-b.x,y:100-b.y,sx:-b.sx,sy:100-b.sy,tx:-b.tx,ty:100-b.ty,h:b.h+Math.PI,r:this.rt};this.let=this.kind=='punt'&&this.ball.ty<5;this.los=Math.max(1,this.ball.ty)}
 out(k,spot){if(this.res)return;this.ph='dead';this.deadT=0;this.res={k,spot,yds:0,x:0,ret:1};this.ball.r=null;this.wh_=null;this.e('whistle',k);for(const a of this.D)if(a.eng)this.unlock(a)}
 end(r,c){if(this.res)return;super.end(r,c);const R=this.res;R.ret=1;if(R.safety){R.safety=0;R.k='tb'}}
 flight(dt){const b=this.ball,r=this.rt;if(this.ph=='dead'){if(b.st=='air'){b.t+=dt;b.z=Math.max(.15,b.z-dt*6);if(b.z<=.15)b.st='ground'}return}
  b.t+=dt;const u=Math.min(1,b.t/b.T);b.x=b.sx+(b.tx-b.sx)*u;b.y=b.sy+(b.ty-b.sy)*u;b.z=Math.max(.1,b.z0+b.vz*b.t-G*b.t*b.t/2);b.spin+=dt*30;if(u<1)return;
  if(Math.abs(b.tx)>HW)return this.out(this.kind=='ko'?'kob':'pob',Math.max(1,b.ty));
  if(b.ty<-9)return this.out('tb');if(this.let){const y=b.ty-2+rnd()*4-1.5;return y<=.5||rnd()<.35?this.out('tb'):this.out('dn',Math.max(1,y))}
  if(hyp(r.x-b.x,r.y-b.y)>2.2)return this.out('dn',Math.max(1,b.ty));
  b.st='held';b.r=null;this.car=r;this.gotT=this.t;r.cz=1.35;r.arms='carry';this.los=r.y;r.set('catch',.45);r.act.over=1;this.e('catch',{});if(this.fc){r.arms='carry';this.out('fc',Math.max(1,r.y));this.car=r;b.st='held'}}
 offence(dt){const b=this.ball,c=this.car,r=this.rt,I=this.I[0];if(this.H[0])this.C[0]=r;
  if(!c){const left=b.T-b.t,d=hyp(b.tx-r.x,b.ty-r.y);if(this.let)this.to(r,b.tx+4,b.ty+5,dt,4,0);else{if(d>.3)this.go(r,b.tx-r.x,b.ty-r.y,Math.min(13,Math.max(3.5,d/Math.max(.2,left-.3))),dt,d<4?0:undefined);else this.go(r,0,0,0,dt,0);const m=this.near(r,this.D,a=>!a.down)[1];
    if(this.kind=='punt'&&left>.12){if(I.fair&&this.H[0]){I.fair=0;this.fc=1}else if(!this.H[0]&&left<1&&!this.fc&&!this.dc){if(m<9.5+left*4)this.fc=1;if(left<.35)this.dc=1}}
    r.arms=this.fc&&left>.45?'armsup':left<.42?'reachc':''}}
  else if(this.isH(c)){const l=hyp(I.mx,I.my);if(c.y<.3){this.still+=l>.12?-9:dt;if(I.kneel||this.still>1.6){I.kneel=0;return this.out('tb')}}if(l>.12)this.go(c,I.mx,I.my,c.top*this.kb(c)*Math.min(1,l*1.1),dt);else if(c.y>=.3&&this.t-this.gotT<.6)this.runAI(c,dt);else this.go(c,0,1,c.y<.3?0:c.top*.55,dt);this.moves(c,dt)}
  else{if(c.y<-1&&this.dk==null)this.dk=rnd()<cl(.45-c.y*.12,0,.95);if(this.dk&&c.y<.2)return this.out('tb');this.runAI(c,dt)}
  const by=b.st=='air'?b.ty:c?c.y:b.y;for(const a of this.O){if(a==r||a.down||a.stun>0||a.eng)continue;const m=this.near(a,this.D,d=>!d.eng&&!d.down)[1];if(m<(c?12:5.5)||c)this.lead_(a,dt);else{const o={fr:23,md:13,up:7,jam:16,drop:13,rush:15}[a.rl]||14;a.arms='';const ty=Math.max(3,by)+o;this.to(a,a.x0*.62+b.tx*.3,Math.min(ty,a.y+30),dt,a.top*.9,ty<a.y-6?undefined:0)}}}
 job(a,dt){this.cover(a,dt)}
 cover(a,dt){const c=this.car,b=this.ball;a.arms='';if(!c){const g=a.rl=='gun',halo=this.fc?2.6:1.8,y=Math.max(2,b.ty)+(a.rl=='k'?30:g?halo:4+a.dl_*8);this.to(a,g?b.tx+(a.x0>0?1:-1)*1.2:a.x0*.5+b.tx*.5,y,dt,a.top*(a.rl=='k'?.55:RET[this.kind]));return}
  const D=hyp(c.x-a.x,c.y-a.y);if(this.t<this.gotT+a.dl_*.35&&D>6){this.go(a,a.vx,a.vy,a.top*.9,dt);return}
  if(a.rl=='k'&&D>9){this.to(a,c.x*.7,Math.max(c.y+15,a.y-3*dt),dt,a.top*.8,Math.PI);return}a.arms=D<2.2?'wrap':'';if(a.sfy&&D>RET.com&&c.y<a.y+1){// two men hang back in case he gets loose
   const n=RET.sf[a.sfy-1];this.to(a,c.x*.75+a.x0*.25,Math.max(c.y+n,a.y-4*dt),dt,a.top*.95,Math.PI);return}if(D<17||c.y>a.y-2)this.pursue(a,c,dt);else this.go(a,c.x*.6+a.x0*.4-a.x,c.y+3-a.y,a.top,dt)}
 defence(dt){const I=this.I[1],b=this.ball,c=this.car;if(this.H[1]){if(!this.C[1]||this.C[1].t!=1)this.C[1]=this.lb[0];if(I.sw){I.sw=0;const T=c||{x:b.tx,y:b.ty};this.C[1]=this.D.filter(a=>a!=this.C[1]&&!a.down).sort((x,y)=>hyp(x.x-T.x,x.y-T.y)-hyp(y.x-T.x,y.y-T.y))[0];this.e('switch')}}
  I.grab=0;if(!c)I.tackle=0;for(const a of this.D){if(a.down||a.stun>0||a.eng){if(this.isH(a)&&a.eng&&I.tackle){I.tackle=0;a.shed=(a.shed||0)+.35}continue}if(this.isH(a)&&(hyp(I.mx,I.my)>.12||c&&I.tackle||a.diveT))this.userD(a,dt);else this.cover(a,dt)}}
}
const ytx=y=>{const n=Math.round(y);return n==50?'midfield':n<50?'own '+Math.max(1,n):'opp '+Math.max(1,100-n)};
Object.assign(Match.prototype,{
 mkKick(kind,o){return kind=='ko'?new KickOff(this,o):new Kick(this,kind,{los:kind=='xp'?85:this.G.los,o})},
 kickoff_(){const G=this.G;G.kp=0;if(1-G.pos==this.me)this.userKick('ko');else this.cpuKick('ko')},
 // ball is hanging: turn the field round
 toRet(){const G=this.G,K=this.P,ko=K.kind=='ko';if(!ko){G.tick(3);const g=Math.round(this.kk.o.y-G.los);this.pg=g;G.turnover(Math.min(99,this.kk.o.y))}this.startRet(K,K.kind)},
 startRet(K,kind){const G=this.G,o=G.pos,u=o==this.me;this.V.offT=o;const L=this.opt||this.app.st,on=k=>this.opt?!!L[k]:L[k]!==false,b=this.bon;this.P=new Ret({from:K,kind,arc:this.arc,tm:[o,1-o],hard:on('hits'),inj:on('hurt'),human:u?'off':'def',both:!!this.vs,bonO:u?-b*.4:b*.6,bonD:u?b*.6:-b*.4});const P=this.P;P.inp=this.inp;for(const k in this.inp)if(k[0]!='m'&&k!='turbo')this.inp[k]=0;this.done=0;this.live0=0;this.mode='';this.V.setPlay(P,this.dir());this.V.fU.show.value=0;this.V.cine=null;this.V.cut=1;P.kicked(K.ball);P.C=[P.rt,P.lb[0]];
  $('#ban').className='';if(u){this.acts([]);this.hint(kind=='punt'&&this.once('pr1')?'Tap Fair catch if tacklers are close.':kind=='ko'&&this.once('kr1')?'Catch it, then drag to run it back.':'')}else{this.defUI(1);this.hint('')}},
 ctxR(P){if(P.human!='off')return;const c=P.car,m=c?c.y<.3?'kneel':'run':P.kind=='punt'&&!P.fc&&!P.let?'fair':'none';if(m==this.mode)return;this.mode=m;if(m=='run')this.runBtns();else if(m=='fair')this.acts([['fair','Fair catch',1,()=>{this.inp.fair=1;this.acts([])}]]);else if(m=='kneel')this.acts([['kneel','Kneel',1,()=>{this.inp.kneel=1;this.acts([])}]]);else this.acts([])},
 afterRet(){const P=this.P,R=P.res,G=this.G,V=this.V,o=G.pos,ko=P.kind=='ko',T=TEAMS[G.t[o]];$('#icons').innerHTML='';this.acts([]);this.hint('');this.mode='';G.tick(Math.min(6,this.live0||0));G.mend();const hu=R.hurt&&G.hurt(R.hurt)?R.hurt:null;if(hu)this.hurtShow(hu);
  const ab=y=>{const n=cl(Math.round(y),1,99);return n==50?'50':n<50?`${T.ab} ${n}`:`${TEAMS[G.t[1-o]].ab} ${100-n}`};const w=R.runner,nm=w?`${w.fn[0]}. ${w.ln}`:'';let t='',s='',c='',ms=1600,W=1.4,e='';if(w){G.ad(w,ko?'kr':'pr');G.ad(w,ko?'kry':'pry',Math.max(0,R.yds))}if(R.by&&!R.td)G.ad(R.by,'tk');
  if(R.td){e='td';G.pts(o,6);G.ad(w,'rttd');G.tdlog.push({q:G.q,t:o,p:w,y:R.yds,k:'ret'});G.pat=o;t='Touchdown';s=`${w.fn} ${w.ln}, ${R.yds}-yard return`;c='td';ms=3300;W=3.7;this.cheerTd(P.car,o)}
  else if(R.turn){e='to';t='Fumble';s=`Recovered by ${TEAMS[G.t[1-o]].name}`;c='bd';ms=2000;W=2;Snd.say('fum');Snd.play(o==0?'groan':'cheer',.8);G.turnover(cl(R.spot,1,99))}
  else{let y=R.k=='tb'?ko?30:20:R.k=='kob'?40:R.spot;const B=R.runner&&R.yds>7&&this.pens()&&rnd()<.08;if(B){const n=Math.min(10,Math.floor(y/2));y-=n;this.flagAt(P.car.x+3,P.car.y-6);G.ts[o].pn=(G.ts[o].pn||0)+1;G.ts[o].pnY=(G.ts[o].pnY||0)+n}
   G.los=cl(Math.round(y),1,99);G.bx=0;G.newDrive();t={tb:'Touchback',kob:'Kicked out of bounds',pob:'Out of bounds',fc:'Fair catch',dn:'Downed'}[R.k]||(ko?'Kickoff return':'Punt return');s=R.runner&&R.k!='tb'?`${nm}, ${R.yds} yard${R.yds==1?'':'s'} to the ${ab(R.spot)}`:`${T.name} ball at the ${ab(G.los)}`;if(R.k=='tb'||R.k=='fc')Snd.say(R.k=='tb'?'tb':'fair');if(B){t='Flag: block in the back';s=`${T.name} back to the ${ab(G.los)}`;c='fl';ms=2300;W=2.1;Snd.say(pickR(['flag','flag2']),.1)}else if(R.yds>=28){c='gd';Snd.say('big1');Snd.play(o==0?'cheer':'groan',.7)}}
  if(R.td||R.turn||R.yds>=20)this.arcAfter({...R,comp:0,int:0,first:false},e,o);else this.arc.rest();
  if(hu)W+=1.5;this.ban(t,s,c,ms);this.bug();const go=()=>{this.skip=null;this.tm=null;this.done=0;this.P=null;V.cine=null;V.cut=1;$('#ban').className='';this.next()};this.wait(W,go);setTimeout(()=>{if(this.done)this.skip=go},350)},
 cheerTd(a,o){const V=this.V,G=this.G,hm=o==0;Snd.say('rtd');Snd.play(hm?'cheer':'groan',1);V.exc=hm?1.3:.4;if(a&&a.an&&a.an.p){a.cel=1;a.celK=pickR(['td','armsup','hips']);a.stun=0;V.cine={a,t:0,a0:a.an.p.h+(rnd()-.5)*.8,w:.35,r:V.asp<.85?5:4.4,h:1.5};const[x,z]=W2(a.x,a.y),T=TEAMS[G.t[o]];if(hm)for(let i=0;i<5;i++)V.puff(x+(rnd()-.5)*8,6+rnd()*3,z+(rnd()-.5)*8,22,[T.c1,T.c2,'#ffffff'],2.5,1,3.4)}},
 pens(){return this.opt?!!this.opt.pen:this.app.st.pen!==false}
});
