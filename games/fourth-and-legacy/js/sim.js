'use strict';
// One play, 22 players, no graphics. Yards. The offence always drives toward +y; y=0 is its own goal line, 100 the target.
const HW=26.65,G=10.7;
const cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,rnd=Math.random,gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.0;
const TOP=s=>6.35+(s-55)*.066; // speed rating -> yards per second
// pass rush. rate: how fast rushers beat their man, push: how hard they drive him back, qb: extra time the computer's quarterback holds the ball, tap: what one press of Tackle is worth against a block
const RUSH={rate:2.3,push:1.4,qb:.4,tap:.5};
class Agent{constructor(t,slot,p,x,y,bon){this.t=t;this.slot=slot;this.p=p;this.x=this.x0=x;this.y=this.y0=y;this.vx=this.vy=0;this.h=t?Math.PI:0;this.r=new Proxy(p.r,{get:(o,k)=>o[k]+bon});this.R={};for(const k of AT)this.R[k]=cl(p.r[k]+bon,30,110);this.top=TOP(this.R.spd);this.stun=0;this.cd=0;this.mcd=0;this.act=null;this.arms='';this.eng=null;this.free=0;this.delay=0;this.mv=null;this.mvT=0;this.down=0}
 set(n,T){this.act={n,t:0,T:T||.6}}}
class Play{
 constructor(o){Object.assign(this,{los:o.los,togo:o.togo,bx:o.bx||0,play:o.play,dplay:o.dplay,human:o.human,flip:!!o.flip,t:0,ph:'pre',res:null,ev:[],I:[{mx:0,my:0},{mx:0,my:0}],C:[null,null]});
  this.H=[this.human=='off'||!!o.both,this.human=='def'||!!o.both];this.hard=!!o.hard;this.inj=!!o.inj;this.arc=o.arc;this.tm=o.tm||[0,1];this.frz=0;this.fd=Math.min(100,o.los+o.togo);this.bonO=o.bonO||0;this.bonD=o.bonD||0;this.assist=o.assist||0;
  this.A=[];this.build(o.off,o.def);this.ball={x:this.bx,y:this.los,z:.15,st:'ground',spin:0};this.car=null;this.qb=this.S.QB;this.broken=0}
 // I and C hold both sides' inputs and controlled players; inp and ctl are the ones on this screen
 get me_(){return this.human=='def'?1:0}
 get inp(){return this.I[this.me_]}set inp(v){this.I[this.me_]=v}
 get ctl(){return this.C[this.me_]}set ctl(v){this.C[this.me_]=v}
 e(n,d){this.ev.push([n,d])}
 build(O,D){const f=FM[this.play.f],s=f.s,fl=this.flip?-1:1,bx=this.bx,L=this.los;this.S={};
  const wr=O.WR,te=O.TE,W={QB:O.QB[0],HB:O.HB[0],X:wr[0],Z:wr[1],H:wr[2],Y:te[0]};if(f.fb)W.H=O.HB[2]||O.HB[1];if(this.play.f=='heavy'){W.X=te[1];W.Z=wr[0]}
  this.rec=[];
  for(const k in s){let x=bx+s[k][0]*fl,y=L+s[k][1];if(Math.abs(s[k][0])>8)x=cl(x,-HW+3.2,HW-3.2);const a=new Agent(0,k,W[k],x,y,this.bonO);a.st=k=='QB'?(s.QB[1]<-3?'stqb':'stlb'):k=='HB'||k=='H'&&f.fb?'ready':Math.abs(s[k][0])<7?'st3':'st2';this.S[k]=a;this.A.push(a);if(k!='QB')this.rec.push(a)}
  const q=[];for(let i=0;i<5;i++){const a=new Agent(0,'O'+i,O.OL[i],bx+(i-2)*1.62,L-(i==2?.25:.65),this.bonO);a.st='st3';a.ol=i;this.S['O'+i]=a;this.A.push(a);q.push(a)}this.ol=q;
  // ---- defence
  const d=this.dplay,nk=!f.fb&&this.play.f!='heavy',DA=(k,p,x,y,st)=>{const a=new Agent(1,k,p,cl(x,-HW+1,HW-1),Math.min(y,108.5),this.bonD);a.st=st;this.A.push(a);return a};
  const te_=Math.abs(this.S.Y.x-bx)<7?fl:0;this.dl=[-5.6+(te_<0?-1.3:0),-1.7,1.9,5.6+(te_>0?1.3:0)].map((x,i)=>DA('D'+i,D.DL[i],bx+x,L+.95,'st3'));
  const lbn=nk?2:3,lx=lbn==2?[-3.4,3.4]:[-5.6,0,5.6];this.lb=lx.map((x,i)=>DA('L'+i,D.LB[i],bx+x+(d.b>i?(-x*.25):0),L+(d.b>i?2.2:d.run?3.2:4.4),'stlb'));
  const wide=this.rec.filter(r=>r.slot!='HB'||this.play.f=='empty').sort((a,b)=>Math.abs(b.x-bx)-Math.abs(a.x-bx));
  const lft=wide.filter(r=>r.x<bx),rgt=wide.filter(r=>r.x>=bx),c1=lft[0]||wide[1],c2=rgt[0]||wide[1],press=d.man?1.6:0;
  this.cb=[DA('C0',D.CB[0],c1.x*.97,L+(d.man?3.2:6.5),'stlb'),DA('C1',D.CB[1],c2.x*.97,L+(d.man?3.2:6.5),'stlb')];
  const rest=wide.filter(r=>r!=c1&&r!=c2);if(nk)this.cb.push(DA('C2',D.CB[2],rest[0].x*.97,L+4.6,'stlb'));
  const dz=d.deep,sp=dz.length==0?[[-7,8],[7,8]]:dz.length==1?[[dz[0][0],14],[te_*6||5,7.5]]:dz.length==3?[[0,14],[6*(te_||1),8]]:[[-10,13],[10,13]];
  this.sf=sp.map((z,i)=>DA('S'+i,D.S[i],bx*.6+z[0],L+(d.run?z[1]*.7:z[1]),'stlb'));
  // jobs
  const bl=(d.b||0);let blitz=[];if(d.nm=='All-out blitz')blitz=[...this.lb,this.sf[1]].slice(0,bl+ (lbn==3?1:0));else blitz=this.lb.slice(0,bl);
  this.dl.forEach(a=>a.job={k:'rush'});blitz.forEach(a=>a.job={k:'rush',bl:1});
  if(d.man){const deep=dz.length==2?[...this.sf]:dz.length==1?[this.sf[0]]:[];deep.forEach((a,i)=>a.job={k:'zone',x:bx*.5+dz[i][0],y:dz[i][1],deep:1});
   this.cb[0].job={k:'man',m:c1};this.cb[1].job={k:'man',m:c2};const lf=[...rest];if(nk){this.cb[2].job={k:'man',m:lf.shift()}}
   if(this.play.f!='empty')lf.push(this.S.HB);const pool=[...this.sf,...this.lb].filter(a=>!a.job);lf.sort((a,b)=>(b.slot=='Y')-(a.slot=='Y'));for(const r of lf){if(!pool.length)break;pool.sort((a,b)=>Math.abs(a.x-r.x)-Math.abs(b.x-r.x));pool.shift().job={k:'man',m:r}}
   pool.forEach(a=>a.job={k:'zone',x:bx,y:8,und:1})}
  else{const dp=dz.map(z=>[cl(bx*.45+z[0],-HW+4,HW-4),z[1]]),un=(d.und||[]).map(z=>[cl(bx*.7+z[0],-HW+3,HW-3),z[1]]);const as=(zs,pool,x)=>{for(const z of zs){if(!pool.length)return;pool.sort((a,b)=>Math.abs(a.x-z[0])-Math.abs(b.x-z[0]));pool.shift().job={k:'zone',x:z[0],y:z[1],...x}}};
   let dpool=dz.length==2?[...this.sf]:dz.length==3?[this.sf[0],this.cb[0],this.cb[1]]:[...this.sf,this.cb[0],this.cb[1]];as(dp,dpool,{deep:1});as(un,this.A.filter(a=>a.t==1&&!a.job),{und:1});this.A.forEach(a=>{if(a.t==1&&!a.job)a.job={k:'zone',x:a.x,y:7,und:1}})}
  this.D=this.A.filter(a=>a.t==1);this.O=this.A.filter(a=>a.t==0);this.D.forEach(a=>{a.delay=.10+(99-a.R.awr)*.008+rnd()*.12});
  // routes
  for(const a of this.rec){const k=this.play.r&&this.play.r[a.slot];if(!k||k=='block'||k=='pa'){a.rt=null;a.blk=k!='pa';a.pa=k=='pa';continue}const R=RT[k],sd=a.x-bx+(Math.abs(a.x-bx)<2.5?fl*3:0)>0?1:-1;let x=a.x,y=a.y;a.rt=R.p.map(w=>{const dx=w.length==3?(w[0]=='o'?sd:-sd)*w[1]:w[0]*sd;return[cl(a.x+dx,-HW+1.2,HW-1.2),Math.min(a.y+w[w.length-1],108)]});a.ri=0;a.stop=!!R.stop;a.rk=k;a.rdel=R.delay||0;a.scr=R.scr}
 }
 snap(){if(this.ph!='pre')return;this.ph='live';this.t=0;this.e('snap');const c=this.ol[2];this.ball={x:c.x,y:this.los,z:.3,st:'snap',spin:0,t:0};for(const a of this.A)a.st=null;const h=this.S.HB;this.hot=this.D.filter(d=>d.job.k=='rush').length>4;if(this.play.t=='pass'&&h.rk=='check'&&this.D.filter(d=>d.job.k=='rush').length>4){h.pb=1}}
 // ---- movement
 go(a,dx,dy,sp,dt,face){const B=a.bst||1;sp*=B;const l=hyp(dx,dy);let tx=0,ty=0;if(l>.01){tx=dx/l*sp;ty=dy/l*sp}const ac=(9.5+(a.R.agi-60)*.13)*dt*(a==this.car?1.05:1)*(B>1?1.35:1);let ex=tx-a.vx,ey=ty-a.vy;const e=hyp(ex,ey);if(e>ac){ex*=ac/e;ey*=ac/e}a.vx+=ex;a.vy+=ey;const v=hyp(a.vx,a.vy);let h=face??(v>.7?Math.atan2(a.vx,a.vy):a.h);let d=((h-a.h+Math.PI*3)%(Math.PI*2))-Math.PI;a.h+=cl(d,-11*dt,11*dt)}
 to(a,x,y,dt,sp,face){const dx=x-a.x,dy=y-a.y,l=hyp(dx,dy);this.go(a,dx,dy,Math.min(sp??a.top,l*4.5),dt,face)}
 near(a,L,f){let b=null,m=1e9;for(const o of L){if(f&&!f(o))continue;const d=hyp(o.x-a.x,o.y-a.y);if(d<m){m=d;b=o}}return[b,m]}
 pursue(a,c,dt,k=1){// run to where the carrier will be
  const s=a.top*k;let T=0;for(let i=0;i<4;i++){const px=c.x+c.vx*T,py=c.y+c.vy*T;T=Math.min(2.4,hyp(px-a.x,py-a.y)/s)}const sm=.55+.45*cl((a.R.awr-50)/45,0,1);T*=sm;const px=cl(c.x+c.vx*T,-HW,HW),py=c.y+c.vy*T;this.go(a,px-a.x,py-a.y,s,dt)}
 predict(r,T){// where a route runner will be T seconds from now
  if(!r.rt||r==this.car)return[r.x+r.vx*T,r.y+r.vy*T];let x=r.x,y=r.y,i=r.ri,left=r.top*.93*T-(r.rdel>this.t?(r.rdel-this.t)*5:0);while(left>0){if(i>=r.rt.length){if(r.stop)break;const n=r.rt.length,p=n>1?r.rt[n-2]:[r.x0,r.y0],q=r.rt[n-1],l=hyp(q[0]-p[0],q[1]-p[1])||1;x+=(q[0]-p[0])/l*left;y+=(q[1]-p[1])/l*left;break}const q=r.rt[i],l=hyp(q[0]-x,q[1]-y);if(l>left){x+=(q[0]-x)/l*left;y+=(q[1]-y)/l*left;break}x=q[0];y=q[1];left-=l+.45;i++}return[cl(x,-HW+.5,HW-.5),Math.min(y,109)]}
 lead(q,r,v){let T=.4,p;for(let i=0;i<6;i++){p=this.predict(r,T);T=Math.max(.32,hyp(p[0]-q.x,p[1]-q.y)/v)}return[p[0],p[1],T]}
 vel(q,d,lob){const v=20.5+(q.R.thp-70)*.23;return lob?Math.min(v*.78,9+d*.36):v*(d<8?.82:1)}
 open(r,T,p){let m=99;for(const d of this.D){if(d.eng||d.stun>0)continue;let k=T;if(d.job.k=='man'&&d.job.m!=r)k*=.35;else if(d.job.k=='zone')k*=.6;else if(d.job.k=='rush')k*=.1;const x=d.x+d.vx*k,y=d.y+d.vy*k,s=hyp(x-p[0],y-p[1])-T*.9*(d.job.m==r?.4:.9);if(s<m)m=s}
  // someone standing in the lane?
  const q=this.qb,L=hyp(p[0]-q.x,p[1]-q.y);for(const d of this.D){if(d.job.k=='rush')continue;const u=((d.x-q.x)*(p[0]-q.x)+(d.y-q.y)*(p[1]-q.y))/(L*L);if(u>.25&&u<.92){const e=Math.abs((d.x-q.x)*(p[1]-q.y)-(d.y-q.y)*(p[0]-q.x))/L;if(e<2&&L<24)m=Math.min(m,e+.1)}}return m}
 throwTo(r,lob){const q=this.qb;if(this.ph!='live'||this.car!=q||q.y>this.los+.3||this.thrown)return false;let[x,y]=this.lead(q,r,this.vel(q,15,lob)),d=hyp(x-q.x,y-q.y);let v=this.vel(q,d,lob);[x,y]=this.lead(q,r,v);d=hyp(x-q.x,y-q.y);let mx=44+(q.R.thp-70)*.7;const[_,pr]=this.near(q,this.D,a=>!a.eng&&a.stun<=0),mov=hyp(q.vx,q.vy);let sg=d*(.010+(99-q.R.tha)*.0010)*(pr<2.4?1.55:1)*(mov>3.5?1.35:1)*(1-this.assist*.35)+.12;if(d>mx){sg*=1.6;const k=mx/d;x=q.x+(x-q.x)*k;y=q.y+(y-q.y)*k;d=mx}
  x+=gs()*sg;y+=gs()*sg;const back=cl((y-r.y)*.04,0,.35);this.fly(q,x,y,d/v,r,cl((lob?1.95:1.36+back)+gs()*(.13+(99-q.R.tha)*.007+(pr<2.4?.12:0)),.55,2.5));r.tgt=1;this.thrown=true;this.target=r;this.air=y-this.los;q.set('throw',.62);q.act.t=.12;q.h=Math.atan2(x-q.x,y-q.y);this.e('throw',{lob});
  for(const a of this.D){a.see=this.t+.08+(99-a.R.awr)*.006+rnd()*.1}return true}
 fly(q,x,y,T,r,z){T=Math.max(.3,T);const z0=2.05,z1=r?z||1.45:0;this.ball={st:'air',x:q.x,y:q.y,z:z0,sx:q.x,sy:q.y,tx:x,ty:y,T,t:0,vz:(z1-z0)/T+G*T/2,r,z0,h:Math.atan2(x-q.x,y-q.y),spin:0,tip:new Set};this.car=null;q.arms=''}
 away(){const q=this.qb;if(this.car!=q)return;this.thrown=true;this.ta=1;this.fly(q,(q.x>0?1:-1)*(HW+5),q.y+16,1.1,null);q.set('throw',.62);q.act.t=.12;this.e('throw',{})}
 // ---- main step
 step(dt){for(const a of this.A){if(a.act){a.act.t+=dt;if(a.act.t>a.act.T&&!a.act.hold)a.act=null}if(a.stun>0){a.stun-=dt;if(a.stun<=0&&a.down){a.down=0;a.act={n:'getup',t:0,T:.75};a.stun=.45}}a.cd-=dt;a.mcd-=dt;a.free-=dt;if(a.mvT>0){a.mvT-=dt;if(a.mvT<=0)a.mv=null}}
  this.t+=dt;if(this.ph=='pre')return this.pre(dt);
  const b=this.ball;
  if(b.st=='snap'){b.t+=dt;const q=this.S.QB,T=hyp(q.x-this.bx,q.y-this.los)>3?.36:.1,k=Math.min(1,b.t/T),c=this.ol[2];b.x=c.x+(q.x-c.x)*k;b.y=this.los+(q.y-this.los)*k;b.z=.4+1*k+Math.sin(k*3.14)*.25;if(k>=1){this.car=q;b.st='held';q.arms='hold';if(this.play.sneak){q.arms='carry';this.mode='run'}}}
  if(b.st=='air')this.flight(dt);
  if(this.ph=='dead'){this.deadT+=dt;if(this.wh_&&this.grounded()){this.e('whistle',this.wh_.k);this.wh_=null;this.over=1}const lv=this.wh_&&this.wh_.k!='oob';if(this.tk)this.tk.sty?this.smash(dt):this.wrap(dt);for(const a of this.A){if(a.air){this.airStep(a,dt)}else if(this.tk&&a==this.tk.late&&!a.down){}else if(this.tk&&!a.down&&(a==this.tk.c||a==this.tk.d&&(!this.tk.sty||this.tk.t<.8)||a==this.tk.d2&&!this.tk.sty)){}else if(a.down){a.vx*=.86;a.vy*=.86}else if(a.eng){if(this.tk&&!this.tk.sty&&(!this.tk.dn||this.tk.t-this.tk.dn<.25)){a.vx*=.93;a.vy*=.93}else{const o=a.eng;if(o.eng==a)o.eng=null;a.eng=null;a.arms=''}}else if(lv&&!(a.stun>0)){// still playing: close in on the pile, or finish the run
    const c=this.tk?this.tk.c:this.ball,d=hyp(c.x-a.x,c.y-a.y),f=this.tk&&a.t!=c.t;if(f&&d>1.9)this.go(a,c.x-a.x,c.y-a.y,Math.min(a.top*.9,1.5+d*1.5),dt);else this.go(a,a.vx,a.vy,hyp(a.vx,a.vy)*.97,dt)}else{if(a.arms=='block'||a.arms=='reach'||a.arms=='reachc')a.arms='';this.go(a,0,0,0,dt,null)}this.move(a,dt)}this.sep(dt);this.hold();return}
  this.arcStep(dt);this.offence(dt);this.defence(dt);this.blocks(dt);
  for(const a of this.A)this.move(a,dt);this.sep(dt);this.hold();if(this.ph=='live')this.contact(dt);if(this.ph=='live')this.bounds();
  if(this.t>14&&this.ph=='live'&&!(this.car&&this.car.y>this.los+2)&&this.car==this.qb&&!this.H[0])this.away()}
 pre(dt){const m=this.motion;for(const a of this.A){a.vx=a.vy=0;a.h=a.t?Math.PI:0}
  // man defenders slide with their receiver when the offence flips
 }
 move(a,dt){a.x+=a.vx*dt;a.y+=a.vy*dt;a.y=cl(a.y,-12,112);a.x=cl(a.x,-HW-3,HW+3)}
 hold(){const c=this.car,b=this.ball;if(c&&b.st=='held'){b.x=c.x;b.y=c.y;b.z=1.1}}
 sep(dt){const A=this.A;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.down||b.down)continue;const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy),m=a.eng==b?.78:.72;if(d<m&&d>1e-4){const k=(m-d)/d*.5*Math.min(1,dt*14);const wa=a==this.car?.35:1,wb=b==this.car?.35:1;a.x-=dx*k*wa;a.y-=dy*k*wa;b.x+=dx*k*wb;b.y+=dy*k*wb}}}
 isH(a){return this.H[a.t]&&this.C[a.t]==a}
 // ---- offence
 offence(dt){const q=this.qb,P=this.play,c=this.car,run=P.t=='run',I=this.I[0];
  if(this.H[0])this.C[0]=c||(this.thrown&&this.target)||q;
  if(this.ret){this.retO(dt);return}
  // quarterback
  if(c==q&&!q.down){if(run&&!P.sneak){const hb=this.S.HB;if(P.toss){if(this.t>.55&&!this.handed)this.hand(hb,1)}else{q.arms='hold';const dx=hb.x-q.x,dy=hb.y-q.y;if(hyp(dx,dy)<1.35&&this.t>.3+(P.draw?.45:0)&&!this.handed)this.hand(hb);else if(P.f!='gun')this.to(q,this.bx+(this.hx()>0?.7:-.7),this.los-(P.pull?3.6:3.1),dt,4.5,Math.PI*(this.hx()>0?.7:1.3));else this.to(q,q.x0,q.y0,dt,3,this.S.HB.x<q.x?-1.2:1.2)}}
   else if(this.H[0]){const l=hyp(I.mx,I.my);if(l>.15&&(this.t>.5||P.sneak)){const sp=q.top*(q.y>this.los?1:.92)*Math.min(1,l);this.go(q,I.mx,I.my,sp,dt,q.y<this.los+.3&&I.my>-.2&&!P.sneak?(l>.8?undefined:0):undefined);q.scr=1}else if(P.sneak)this.go(q,0,1,q.top*.8,dt);else if(!q.scr)this.drop(dt);else this.go(q,0,0,0,dt,0);if(q.y>this.los+.3){this.mode='run';q.arms='carry'}this.moves(q,dt)}
   else if(this.mode=='run'){q.arms='carry';this.runAI(q,dt)}else this.qbAI(dt)}
  else if(c!=q&&!q.down){if(P.pa&&0);this.to(q,q.x,q.y-1,dt,2,0)}
  // ball carrier
  if(c&&c!=q){if(this.isH(c)){const l=hyp(I.mx,I.my);if(l>.12)this.go(c,I.mx,I.my,c.top*(this.kb(c))*Math.min(1,l*1.1),dt);else if(this.t-this.gotT<.45)this.runAI(c,dt);else this.go(c,0,1,c.top*.55,dt);this.moves(c,dt)}else this.runAI(c,dt)}
  // receivers
  const b=this.ball;for(const r of this.rec){if(r==c||r.down||r.stun>0)continue;if(b.st=='air'&&b.r==r){this.toBall(r,dt);continue}if(run||r.blk||this.mode=='run'||(c&&c!=q)){if(r==this.S.HB&&run&&!this.handed){this.mesh(r,dt);continue}this.lead_(r,dt);continue}
   if(r.pb){this.passBlock(r,dt);continue}
   if(r.pa){if(this.t<.9)this.to(r,this.bx+(this.flip?-2:2),this.los-2.6,dt,6);else this.passBlock(r,dt);continue}this.route(r,dt)}
  if(!run&&(this.asT=(this.asT||0)-dt)<=0){this.asT=.12;this.assign()}
  for(const o of this.ol){if(o.eng||o.stun>0||o.down)continue;if(run||(c&&c!=q)||this.mode=='run')this.runBlock(o,dt);else if(P.scr&&this.t>.75&&o.ol!=0&&o.ol!=4)this.lead_(o,dt);else this.passBlock(o,dt)}}
 hx(){return this.play.hole*(this.flip?-1:1)}
 kb(c){return(c.mv=='spin'?.86:c.mv=='juke'?.82:c.mv=='truck'?.96:1)*(c.slow>this.t?.62:1)*.985}
 drop(dt){const q=this.qb,gun=q.y0-this.los<-3,d=gun?this.los-(this.play.tag=='quick'?5.8:7.2):this.los-(this.play.tag=='quick'?4.5:7.4);if(this.play.pa&&this.t<.95)this.to(q,this.bx+(this.flip?-1:1),this.los-3.6,dt,5,this.flip?-2.2:2.2);else this.to(q,this.bx,d,dt,5.6,0)}
 hand(h,toss){this.handed=1;this.car=h;this.ball.st='held';h.arms='carry';this.qb.arms='';this.gotT=this.t;this.mode='run';this.e(toss?'toss':'hand');for(const a of this.D)a.see=this.t+(99-a.R.awr)*.007+rnd()*.1+(this.play.draw&&a.job.k!='rush'?.25:0)+(this.play.ctr?.2:0)}
 mesh(r,dt){const P=this.play,q=this.qb,s=this.hx()>0?1:-1;if(P.sneak){this.lead_(r,dt);return}if(P.toss)this.go(r,s,.05,r.top*.8,dt);else if(P.draw&&this.t<.6)this.to(r,r.x0,r.y0,dt,2,0);else this.to(r,q.x+s*.5,q.y+(P.f=='gun'?.3:-.3),dt,6.2)}
 route(r,dt){const q=this.qb;if(this.t<r.rdel){this.to(r,r.x0,r.y0+.6,dt,3,0);return}if(r.ri>=r.rt.length){if(r.stop){this.to(r,r.x,r.y,dt,1,Math.atan2(q.x-r.x,q.y-r.y));if(this.t>3.6){// scramble drill: find grass
     const[d]=this.near(r,this.D);if(d)this.go(r,(r.x-d.x)+(r.x>0?-.5:.5)*2,(r.y-d.y)*.4+.5,r.top*.7,dt)}}else{const n=r.rt.length,p=n>1?r.rt[n-2]:[r.x0,r.y0],w=r.rt[n-1];let dx=w[0]-p[0],dy=w[1]-p[1];if(Math.abs(r.x)>HW-2.2&&dx*r.x>0){dx=0;dy=Math.max(dy,1)}if(r.y>107){dy=0;dx=dx||-Math.sign(r.x)}this.go(r,dx,dy,r.top*.95,dt)}return}
  const w=r.rt[r.ri],d=hyp(w[0]-r.x,w[1]-r.y),last=r.ri==r.rt.length-1;if(d<(last&&r.stop?.5:.9)){r.ri++;r.brk=this.t;const c=.62+(r.R.rte-70)*.012;r.vx*=cl(c,.4,.95);r.vy*=cl(c,.4,.95)}this.go(r,w[0]-r.x,w[1]-r.y,r.top*(r.scr?.6:.96),dt)}
 toBall(r,dt){const b=this.ball,left=b.T-b.t,d=hyp(b.tx-r.x,b.ty-r.y);const sp=left>.05?Math.min(r.top*1.03,d/left*1.02):r.top;if(d>.35)this.go(r,b.tx-r.x,b.ty-r.y,sp,dt);else this.go(r,r.vx,r.vy,Math.max(1,hyp(r.vx,r.vy)*.97),dt);if(left<.42)r.arms=b.ty-r.y>-1&&hyp(r.vx,r.vy)>5?'reach':'reachc'}
 assign(){const q=this.qb,R=this.D.filter(d=>d.stun<=0&&!d.eng&&(d.job.k=='rush'||this.car==q&&d.y<this.los+1)).sort((a,b)=>Math.abs(b.x-this.bx)-Math.abs(a.x-this.bx)),L=[...this.ol,...this.rec.filter(r=>r.pa||r.blk||r.pb)].filter(o=>!o.eng&&o.stun<=0&&!o.down);for(const o of L)o.as=null;for(const d of R){let b=null,m=1e9;for(const o of L){if(o.as)continue;const s=Math.abs(o.x-d.x)*1.3+Math.abs(o.y-d.y)*.6+(o.ol==null?2:0);if(s<m){m=s;b=o}}if(b)b.as=d}}
 passBlock(o,dt){const q=this.qb;let best=o.as&&o.as.stun<=0&&!o.as.eng?o.as:null,m=best?-1:1e9;if(!best)for(const d of this.D){if(d.eng&&d.eng!=o&&!(o.ol!=null&&hyp(d.x-o.x,d.y-o.y)<1.3))continue;if(d.stun>0||(d.job.k!='rush'&&!(this.car==q&&d.y<this.los+1)))continue;const s=hyp(d.x-o.x,d.y-o.y)+hyp(d.x-q.x,d.y-q.y)*.35+(d.eng?3:0);if(s<m){m=s;best=d}}
  o.arms='block';if(!best||hyp(best.x-o.x,best.y-o.y)>6.5){this.to(o,o.x0,this.los-1.7,dt,3,0);return}const dx=q.x-best.x,dy=q.y-best.y,l=hyp(dx,dy)||1;this.to(o,best.x+dx/l*.95,best.y+dy/l*.95,dt,o.top*.88,Math.atan2(best.x-o.x,best.y-o.y))}
 runBlock(o,dt){const c=this.car||this.S.HB,hx=this.bx+this.hx(),P=this.play;let best=null,m=1e9;const pul=P.pull&&o.ol==(this.hx()>0?1:3)&&this.t<1.5,past=this.car&&this.car.y>this.los+3;for(const d of this.D){if(d.stun>0||d.down)continue;const D=hyp(d.x-o.x,d.y-o.y);let s=D+(d.eng?(d.job.k=='rush'?2.2:5):0)+(d.y-o.y<-.6?2.5:0)+(past?hyp(d.x-c.x,d.y-c.y)*.5:Math.abs(d.x-hx)*.22);if(pul)s=Math.abs(d.x-hx)*1.2+Math.abs(d.y-this.los)*.5+(d.eng?4:0);if(D>(pul?14:9))continue;if(s<m){m=s;best=d}}o.arms='block';if(!best){this.go(o,(c.x-o.x)*.3,2,o.top*.8,dt);return}const T=cl(hyp(best.x-o.x,best.y-o.y)/7,0,.7);if(pul&&this.t<.55){this.to(o,hx,this.los-1.6,dt);return}this.go(o,best.x+best.vx*T-o.x,best.y+best.vy*T-.1-o.y,o.top*1.02,dt)}
 lead_(r,dt){// everyone else on offence finds someone to block ahead of the ball
  if(r.eng)return;const c=this.car||this.ball;if(this.play.t=='run'&&!this.handed&&r.slot=='H'&&FM[this.play.f].fb){}const cx=c.x,cy=c.y;let b=null,m=1e9;for(const d of this.D){if(d.eng||d.stun>0)continue;const D=hyp(d.x-r.x,d.y-r.y),s=D+hyp(d.x-cx,d.y-cy)*.55+(d.y<cy-1?8:0);if(s<m&&D<16){m=s;b=d}}r.arms=b&&hyp(b.x-r.x,b.y-r.y)<2.5?'block':'';if(!b){this.go(r,0,1,r.top*.6,dt);return}const T=cl(hyp(b.x-r.x,b.y-r.y)/8,0,.6);const tx=b.x+b.vx*T+(cx-b.x)*.12,ty=b.y+b.vy*T+(cy-b.y)*.12;this.go(r,tx-r.x,ty-r.y,r.top*(hyp(b.x-r.x,b.y-r.y)>8?.85:.98),dt)}
 qbAI(dt){const q=this.qb,P=this.play,t=this.t;this.drop(dt);const[pd,pm]=this.near(q,this.D,a=>!a.eng&&a.stun<=0&&!a.down);const press=pm<2.6;
  // slide away from pressure
  if(pm<2.9-(99-q.R.awr)*.02&&t>1.1){const dx=q.x-pd.x,dy=q.y-pd.y;this.go(q,dx+(q.x>this.bx?-.4:.4)*(Math.abs(q.x-this.bx)>5?3:0),Math.max(dy,.2)*.8+.3,q.top*.72,dt,0)}
  this.think=(this.think||0)-dt;if(this.think>0)return;this.think=.1;const t0=({quick:.95,mid:1.65,deep:2.35,pa:2.1,screen:1.35,short:1.3}[P.tag]||1.6)*(this.hot?.68:1)+(this.hot?0:RUSH.qb),dly=(99-q.R.awr)*.006;if(t<t0+dly&&!(press&&t>.9&&rnd()<.25))return;if(press&&!this.hot&&rnd()<.25)return;
  let best=null,bs=-9;const al=cl((t-t0)/2.6,0,1),th=2.55-al*1.5-(press?.7:0)-(this.hot?.35:0);P.read.forEach((k,i)=>{const r=this.S[k];if(!r||!r.rt||(t<t0+i*.32&&!press))return;const[x,y,T]=this.lead(q,r,this.vel(q,15));if(Math.abs(x)>HW-.8||y>108.5||y<q.y+.2&&!r.scr)return;const D=hyp(x-q.x,y-q.y);if(D>46+(q.R.thp-75)*.5)return;let o=this.open(r,T,[x,y])+gs()*(99-q.R.awr)*.018;const s=Math.min(o,4)+cl((y-this.los)*.035,-.2,.9)+(this.los+this.togo<=y?.35:0)-(D>28?.5:0);if(o>th&&s>bs){bs=s;best=r}});
  if(best){const D=hyp(best.x-q.x,best.y-q.y);this.throwTo(best,D>20||best.scr);return}
  if(press||t>4){const sp=(q.R.spd-62)*.018;if(rnd()<.05+sp+(t>3.6?.1:0)){this.mode='run';for(const a of this.D)a.see=Math.min(a.see||9,this.t+.25);return}if(rnd()<(t>3?.3:.12)&&Math.abs(q.x-this.bx)>1.5||t>5.2)this.away()}}
 // ---- running with it
 runAI(c,dt){const dir=c.t?-1:1,P=this.play,goal=dir>0?100:0,F=c.t?this.O:this.D;const near=[];for(const d of F){if(d.stun>0||d.down)continue;const D=hyp(d.x-c.x,d.y-c.y);if(D<13)near.push([d,D])}
  let bias=0,hole=!c.t&&P.t=='run'&&c.y<this.los+.8;if(hole){const hx=this.bx+this.hx();bias=Math.atan2(hx-c.x,Math.max(1.2,this.los+1.2-c.y));if(P.wide&&c.y<this.los-1)bias=cl(bias,-1.35,1.35)}
  let ba=0,bs=-1e9;const sp=c.top;for(let i=-6;i<=6;i++){const a=(hole?bias*.75:0)+i*.21;if(Math.abs(a)>1.62)continue;const ux=Math.sin(a),uy=Math.cos(a)*dir;let s=Math.cos(a)*(hole?1.3:2.5)-(hole?Math.abs(a-bias)*.9:0)-Math.abs(a-(c.la||0))*.35;const ex=c.x+ux*4;if(Math.abs(ex)>HW-1)s-=(Math.abs(ex)-HW+1)*.9;for(const[d,D] of near){const T=cl(D/(sp*1.6),.12,.85),px=c.x+ux*sp*T,py=c.y+uy*sp*T;const k=d.eng?.12:.8*T,dx=d.x+d.vx*k,dy=d.y+d.vy*k;const m=hyp(px-dx,py-dy),R=d.eng?1.25:2.1;if(m<R)s-=(R-m)*(d.eng?.9:1.7)*(1.15-T*.6)}if(s>bs){bs=s;ba=a}}
  c.la=(c.la||0)+(ba-(c.la||0))*Math.min(1,dt*9);const patient=hole&&P.t=='run'&&c.y<this.los-2.5?.86:1;this.go(c,Math.sin(c.la),Math.cos(c.la)*dir,c.top*this.kb(c)*patient,dt);c.arms='carry';
  if(c.mcd<=0){const[d,D]=this.near(c,F,a=>!a.eng&&a.stun<=0&&!a.down);if(d&&D<1.9){c.mcd=.5;const k=(c.R.btk+c.R.agi-120)*.006;if(rnd()<.18+k){const st=c.R.str+c.R.btk>c.R.agi*2+4;this.mvDo(c,st?(rnd()<.6?'truck':'stiff'):(rnd()<.6?'juke':'spin'),d.x>c.x?-1:1)}}}}
 mvDo(c,m,s){if(c.mcd>0&&c.mv)return;c.mv=m;c.mvT={juke:.42,spin:.55,truck:.5,stiff:.6}[m];c.mcd=.95;c.mvs=s;if(m=='juke'){const v=hyp(c.vx,c.vy),dir=c.t?-1:1;c.vx+=s*(3.4+c.R.agi*.02);c.vy*=.82;c.set('juke',.45);c.act.m=s>0}else if(m=='spin'){c.set('spin',.55);c.act.m=s>0;c.vx+=s*1.6}else if(m=='truck'){c.set('truck',.5);c.act.over=1}else{c.set('stiff',.6);c.act.over=1;c.act.m=s>0}this.e('move',m)}
 moves(c,dt){const I=this.I[c.t];if(I.dive){I.dive=0;if(this.mode=='run'||c!=this.qb){c.diving=1;c.set('dive',.55);c.act.hold=1;const dir=c.t?-1:1,l=hyp(c.vx,c.vy)||1;c.vx=c.vx/l*c.top;c.vy=c.vy/l*c.top;this.diveT=this.t;return}}for(const m of['juke','spin','truck','stiff'])if(I[m]){I[m]=0;if(c.mcd<=0){const[d]=this.near(c,c.t?this.O:this.D,a=>!a.down&&a.stun<=0);const s=Math.abs(I.mx)>.35?Math.sign(I.mx):d&&d.x>c.x?-1:1;this.mvDo(c,m,s)}}}
 // ---- defence
 defence(dt){const c=this.car,q=this.qb,b=this.ball,I=this.I[1];
  if(this.H[1]&&!this.ret){if(!this.C[1]||this.C[1].t!=1)this.C[1]=this.lb[this.lb.length>2?1:0];if(I.sw){I.sw=0;const tx=c||{x:b.tx??b.x,y:b.ty??b.y};const L=this.D.filter(a=>a!=this.C[1]&&!a.down).sort((x,y)=>hyp(x.x-tx.x,x.y-tx.y)-hyp(y.x-tx.x,y.y-tx.y));this.C[1]=L[0];this.e('switch')}}
  if(this.ret){this.retD(dt);return}
  for(const a of this.D){if(a.down||a.stun>0||a.eng){if(this.isH(a)&&a.eng&&I.tackle){I.tackle=0;a.shed=(a.shed||0)+RUSH.tap}continue}
   if(this.isH(a)){this.userD(a,dt);continue}
   const run=this.mode=='run'&&c;if(run&&a.see==null)a.see=this.t+.12+rnd()*.15;const seen=this.t>(a.see??9);
   // the ball is in the air
   if(b.st=='air'){if(seen&&b.r){const d=hyp(b.tx-a.x,b.ty-a.y),left=b.T-b.t;if(a.job.m==b.r||d<left*a.top+3.2){const u=a.R.cov>78&&d<left*a.top*1.05;this.go(a,b.tx-a.x+(u?0:(a.x-b.tx)*.05),b.ty+(u?0:.7)-a.y,Math.min(a.top,Math.max(3,d/Math.max(left,.12))),dt);if(left<.35&&d<2.2)a.arms='reach'}else this.go(a,b.tx-a.x,b.ty+3-a.y,a.top*.85,dt)}else this.job(a,dt);continue}
   if(c&&c!=q||run){if(seen||hyp(c.x-a.x,c.y-a.y)<4){a.arms=hyp(c.x-a.x,c.y-a.y)<2.2?'wrap':'';// last line stays over the top
      if(a.job.deep&&c.y<a.y-6&&c.y<this.los+6)this.to(a,c.x*.7+a.x*.3,Math.max(c.y+8,a.y-3*dt*3),dt,a.top*.75,Math.PI);else this.pursue(a,c,dt)}else this.job(a,dt);continue}
   if(this.play.pa&&a.job.k!='rush'&&!a.job.deep&&a.slot[0]!='C'&&this.t>.3&&this.t<.55+(99-a.R.awr)*.022){this.go(a,(this.bx-a.x)*.2,-1,3.6,dt);continue}
   this.job(a,dt)}}
 job(a,dt){const J=a.job,q=this.qb,L=this.los;a.arms='';if(J.k=='rush'){a.arms='block';let ox=0;if(a.slot[0]=='D'&&(a.slot=='D0'||a.slot=='D3')&&a.y>q.y+2.5)ox=(a.x>this.bx?1:-1)*1.9;const c=this.car||q;this.go(a,c.x+ox-a.x,c.y-a.y,a.top*(J.bl?(this.t<.45?.45:.84):this.t<.25?.6:1),dt);return}
  if(J.k=='man'){const m=J.m;if(m==this.S.HB&&!m.rt&&this.t>1.2){this.to(a,this.bx+(q.x-this.bx)*.6,L+5,dt,4,Math.PI);return}
   // reads the receiver a beat late
   const lag=.13+(99-a.R.cov)*.0085;(m.hist=m.hist||[]);let hx=m.x-m.vx*lag,hy=m.y-m.vy*lag;const deepHelp=this.dplay.deep.length>0;const cush=this.t<1.2?cl(a.y-m.y,.2,3.5)*.8:.35;let tx=hx+m.vx*lag*.45+(m.x>this.bx?-.5:.5),ty=hy+m.vy*lag*.5+cush;const v=hyp(tx-a.x,ty-a.y);this.go(a,(tx-a.x)*3+m.vx*.9,(ty-a.y)*3+m.vy*.9,Math.min(a.top*.99,v*3.4+hyp(m.vx,m.vy)*.95),dt,this.t<.8?Math.PI:undefined);return}
  // zone: get to the spot, then lean toward whoever is in it
  let tx=J.x,ty=L+J.y;if(J.deep){let dm=0,rx=null;for(const r of this.rec){if(Math.abs(r.x-J.x)<(this.dplay.deep.length>2?10:15)&&r.y>dm){dm=r.y;rx=r}}if(rx&&dm>L+7){ty=Math.max(ty,dm+3+(rx.vy>4?1.5:0));tx=J.x+(rx.x-J.x)*.72}}
  else{let m=7.5,rx=null;for(const r of this.rec){if(!r.rt)continue;const d=hyp(r.x+r.vx*.25-J.x,(r.y-L-J.y)*.8);if(d<m&&r.y>L-1){m=d;rx=r}}if(rx){tx=J.x+(rx.x+rx.vx*.2-J.x)*.74;ty=L+J.y+(rx.y-L-J.y)*.66;}}
  this.to(a,tx,Math.min(ty,108),dt,a.top*(J.deep?.95:.85),this.t<1.6||hyp(tx-a.x,ty-a.y)<2?Math.PI:undefined)}
 userD(a,dt){const I=this.I[1],l=hyp(I.mx,I.my),c=this.car,b=this.ball;if(l>.12)this.go(a,I.mx,I.my,a.top*1.02*Math.min(1,l*1.1),dt);else if(this.t<.3||a.job.k=='rush'||b.st=='air')this.job(a,dt);else this.go(a,0,0,0,dt,c?Math.atan2(c.x-a.x,c.y-a.y):undefined);a.arms=c&&hyp(c.x-a.x,c.y-a.y)<2.4?'wrap':'';
  if(I.tackle){I.tackle=0;if(a.cd<=0){if(b.st=='air'){a.pick=this.t+.55;a.grab=0;a.arms='reach';a.set('leap',.6);a.cd=.8}else if(c&&c.t==0){const dx=c.x+c.vx*.18-a.x,dy=c.y+c.vy*.18-a.y,d=hyp(dx,dy);a.set('dive',.5);if(d<3.4){a.vx=dx/d*(a.top+2.4);a.vy=dy/d*(a.top+2.4)}else{const h=hyp(a.vx,a.vy)||1;a.vx*=(a.top+1)/h;a.vy*=(a.top+1)/h}a.diveT=this.t+.42;a.cd=.9}}}
  // Catch goes for the ball itself: a longer reach and a step toward where it comes down, but a miss leaves him out of the play for a moment
  if(I.grab){I.grab=0;if(b.st=='air'&&a.cd<=0){a.pick=this.t+.6;a.grab=1;a.arms='reachc';a.set('leap',.62);a.cd=1.1;const dx=b.tx-a.x,dy=b.ty-a.y,d=hyp(dx,dy),T=Math.max(.15,b.T-b.t);if(d<4.5&&d>.2){const v=Math.min(d/T,a.top+2);a.vx=dx/d*v;a.vy=dy/d*v}}}
  if(a.diveT&&this.t>a.diveT){a.diveT=0;this.floor(a,.9,'prone')}if(b.st=='air'&&a.pick>this.t)a.arms=a.grab?'reachc':'reach'}
 // ---- blocks: pairs lock up, the defender works free over time
 blocks(dt){const c=this.car,q=this.qb,run=this.mode=='run'||(c&&c!=q)||(this.play.t=='run');
  for(const o of this.O){if(o==c||o==q||o.stun>0||o.down||o.eng||this.ret)continue;if(this.play.t=="pass"&&!run&&o.rt&&!o.pb)continue;for(const d of this.D){if(d.stun>0||d.down||d.free>0||d.diveT||(d.eng&&d.eng2))continue;if(d.eng&&!(o.ol!=null))continue;if(!run&&d.eng&&o.as&&!o.as.eng&&o.as.stun<=0)continue;if(hyp(d.x-o.x,d.y-o.y)<(!run&&o.as==d?1.55:o.ol!=null||this.kind?1.15:.98)&&(o.ol!=null||rnd()<dt*(this.kind?RET.grab:9))){if(d.eng)d.eng2=o;else d.eng=o;o.eng=d;d.et=0;d.shed=0;if(this.t<1.5)this.e('hit',.25);break}}}
  for(const d of this.D){if(!d.eng)continue;const o=d.eng,o2=d.eng2;if(o.down||o.stun>0||hyp(o.x-d.x,o.y-d.y)>1.9){this.unlock(d);continue}d.et+=dt;d.arms='block';o.arms='block';const dbl=o2?.42:1;let rate,ux,uy,pw;
   if(run){const rb=o.ol!=null||o.slot=='Y'?o.R.rbk:(o.R.rbk*.7+o.R.str*.3);const D=c?hyp(c.x-d.x,c.y-d.y):9;rate=(this.kind?RET.shed[this.kind]:1)*(D<2.6?3.6:d.et>.45?.5:.14)*(d.slot[0]=='D'?1.1:2.4)*Math.exp((d.R.bsh-rb)/21)*dbl;const hx=this.bx+this.hx();ux=c&&this.handed?(d.x>=c.x?.62:-.62):(d.x>hx?.5:-.5);uy=.85;pw=cl(.35+(rb-d.R.bsh)*.035+(o2?.6:0),-.6,2.2);if(d.et<.15)pw=0}
   else{rate=(.062*RUSH.rate*d.et)*Math.exp((d.R.prs-o.R.pbk)/19)*dbl*(d.job.bl?1.2:1);const dx=q.x-d.x,dy=q.y-d.y,l=hyp(dx,dy)||1;ux=dx/l;uy=dy/l;pw=cl(.85+(d.R.prs-o.R.pbk)*.03-(o2?.6:0),-.1,2)*RUSH.push}
   if(rnd()<rate*dt||d.shed>1){d.free=1.1;o.stun=.75;d.sw=.5;d.sws=o.x>d.x?1:-1;o.wh=.6;if(o2)o2.eng=null;this.unlock(d);d.swim=this.t;if(rnd()<.3){this.floor(o,1.3,'prone')}continue}
   const f=Math.atan2(o.x-d.x,o.y-d.y);d.vx+=(ux*pw-d.vx)*Math.min(1,dt*7);d.vy+=(uy*pw-d.vy)*Math.min(1,dt*7);d.h=f;const gx=d.x+Math.sin(f)*.82,gy=d.y+Math.cos(f)*.82;let tx=ux,ty=uy;if(!run){const l=1;o.vx=d.vx+(d.x+ux*.82-o.x)*5;o.vy=d.vy+(d.y+uy*.82-o.y)*5}else{o.vx=d.vx+(gx-o.x)*5;o.vy=d.vy+(gy-o.y)*5}o.h=f+Math.PI;if(o2){o2.vx=d.vx+(d.x-ux*0+(o2.x>d.x?.7:-.7)-o2.x)*4;o2.vy=d.vy+(d.y-.55-o2.y)*4;o2.h=Math.atan2(d.x-o2.x,d.y-o2.y);o2.arms='block'}}}
 unlock(d){for(const o of[d.eng,d.eng2])if(o){o.eng=null;o.arms=''}d.eng=d.eng2=null;d.arms=''}
 floor(a,T,n='prone'){a.stun=T;a.down=1;if(a.eng){const o=a.eng;if(a.t==1)this.unlock(a);else{if(o.eng==a){o.eng=o.eng2||null;o.eng2=null}else if(o.eng2==a)o.eng2=null;a.eng=null}}a.act={n,t:0,T:99,hold:1};a.arms=''}
 // ---- the ball in flight
 flight(dt){const b=this.ball;b.t+=dt;const k=b.t/b.T;b.x=b.sx+(b.tx-b.sx)*k;b.y=b.sy+(b.ty-b.sy)*k;b.z=b.z0+b.vz*b.t-G*b.t*b.t/2;b.spin+=dt*40;
  if(this.ph=='dead'){if(b.z<.15){b.st='ground';b.z=.15}return}
  if(b.r&&b.t>.12)for(const d of this.D){if(d.down||d.stun>0||b.tip.has(d)||b.z>(d.pick>this.t?3.2:2.55))continue;const D=hyp(d.x-b.x,d.y-b.y);if(D<(d.job.k=='rush'?.55:.8)+(d.pick>this.t?.45:0)&&k<.9){b.tip.add(d);const s=d.job.k=='rush'?.06:.30+(d.R.cov-75)*.008+(d.pick>this.t?(d.grab?.08:.34):0);if(rnd()<s){if(rnd()<(d.job.k=='rush'?.06:d.pick>this.t?(d.grab?.7:.08):.15)){this.pickd(d);return}this.inc('swat',d);return}}}
  if(k>=.97&&b.r){const r=b.r,D=hyp(r.x-b.x,r.y-b.y),c=[];for(const d of this.D){if(d.down||d.stun>0)continue;const e=hyp(d.x-b.x,d.y-b.y);const R=1.75+(d.pick>this.t?.5:0);if(e<R)c.push([d,(R-e)/R])}
   let p=.955+(r.R.cth-80)*.0045-Math.max(0,D-.35)*.42-cl((hyp(b.tx-b.sx,b.ty-b.sy)-16)*.0105,0,.3),bd=null,bc=0;for(const[d,e] of c){p-=e*(.33+(d.R.cov-75)*.006+(d.pick>this.t?(d.grab?0:.5):0));if(e>bc){bc=e;bd=d}}p=cl(p,.03,.985);if(D>2)p=0;
   if(rnd()<p){this.caught(r,bc,D)}else if(bd&&rnd()<.03+bc*.10+(bd.R.cth-60)*.003+Math.max(0,D-.8)*.07+(bd.pick>this.t?(bd.grab?.42:-.06):0))this.pickd(bd);else this.inc(bd&&bc>.25?'swat':'drop',bd,D<1.2)}
  else if(b.z<.12&&!b.r)this.inc('away')}
 caught(r,bc,D=0){const b=this.ball;r.cz=b.z;this.car=r;b.st='held';if(D>.95&&r.y<99.5&&hyp(r.vx,r.vy)>3.5||b.z<.72&&hyp(r.vx,r.vy)>4&&r.y<99.5){r.diving=1;this.diveT=this.t-.12;r.set('dive',.55);r.act.hold=1;r.act.t=.12;const l=hyp(b.x-r.x,b.y-r.y)||1;r.vx+=(b.x-r.x)/l*2.2;r.vy+=(b.y-r.y)/l*2.2}this.comp=1;this.gotT=this.t;this.ctch=r.y;r.arms='carry';if(!r.diving){r.set('catch',.45);r.act.over=1}this.e('catch',{big:r.y-this.los>18,cont:bc>.45});r.vx*=.86;r.vy*=.86;for(const a of this.D)a.see=Math.min(a.see??9,this.t+.12);if(bc>.55&&rnd()<.55)r.cd=0;
  if(r.y>=100&&Math.abs(r.x)<HW)this.score()}
 pickd(d){const b=this.ball;b.st='held';this.car=d;this.ret=1;this.int=d;d.arms='carry';this.gotT=this.t;this.mode='run';this.e('int');for(const a of this.D){if(a.eng)this.unlock(a)}if(this.H[1])this.C[1]=d;if(this.H[0])this.C[0]=this.near(d,this.O)[0];if(d.y>100){this.end({k:'int',tb:1},d)}}
 retO(dt){const c=this.car;for(const a of this.O){if(a.down||a.stun>0)continue;if(this.isH(a)){const I=this.I[0];if(hyp(I.mx,I.my)>.12){this.go(a,I.mx,I.my,a.top,dt);continue}}a.arms=hyp(c.x-a.x,c.y-a.y)<2.2?'wrap':'';this.pursue(a,c,dt,.97)}}
 retD(dt){const c=this.car,I=this.I[1];for(const a of this.D){if(a.down||a.stun>0)continue;if(a==c){if(this.isH(a)&&hyp(I.mx,I.my)>.12){this.go(a,I.mx,I.my,a.top*this.kb(a),dt);this.moves(a,dt)}else this.runAI(a,dt);continue}const[o,D]=this.near(a,this.O,x=>!x.down&&x.stun<=0);if(o)this.go(a,o.x-a.x,o.y-a.y,a.top*.9,dt);if(D<1.1&&o.cd<=0&&rnd()<dt*2.2){o.stun=.7;o.cd=1.5}}}
 inc(why,d,cat){const b=this.ball;b.r=null;if(why!='away'){b.st='air';b.sx=b.x;b.sy=b.y;b.tx=b.x+gs()*3;b.ty=b.y+gs()*3+1;b.z0=Math.max(.3,b.z);b.T=.7;b.t=0;b.vz=2.5}if(d&&why=='swat')d.set('leap',.5);this.end({k:'inc',why,by:d},null)}
 // ---- tackling
 contact(dt){const c=this.car;if(!c||c.down)return;if(c.diving){if(this.t-this.diveT>.42){c.y+=0;this.floor(c,9,'prone');this.end({k:'dive'},c)}else if(this.goal(c))this.score();return}
  const F=c.t?this.O:this.D;for(const d of F){if(d.down||d.stun>0||d.cd>0&&!d.diveT)continue;const dv=!!d.diveT;const D=hyp(d.x-c.x,d.y-c.y),rng=d.diveT?1.35:c==this.qb&&this.mode!='run'?1.05:.98;if(D>rng)continue;if(d.eng&&(rnd()>dt*5))continue;d.cd=.5;
   const T=d.t?d.R.tak:Math.max(48,d.R.tak-15);let p=.90+(T-78)*.009-((c==this.qb?c.R.btk-8:c.R.btk)-76)*.009+(d.diveT?-.05:0)+(this.isH(d)&&d.diveT?.1:0);if(d.eng)p*=.55;if(c==this.qb&&this.mode!='run')p+=.08;if(c.slow>this.t)p+=.2;
   if(c.mv=='juke')p*=.36+(d.R.agi-c.R.agi)*.008;else if(c.mv=='spin')p*=.40+(d.R.agi-c.R.agi)*.008;else if(c.mv=='truck')p*=.58+(d.R.str-c.R.str)*.012;else if(c.mv=='stiff')p*=.55+(d.R.str-c.R.str)*.01;
   if(d.diveT)d.diveT=0;const sh=c.pw&&c.pw.k=='shield',gi=c.pw&&c.pw.k=='giant';p=this.arcTackle(p,c,d);
   if(rnd()<(sh?0:cl(p,.05,.97))){const v=hyp(c.vx,c.vy)+hyp(d.vx,d.vy);this.e('hit',cl(v/14,.4,1));const fp=cl(.35+(c.R.str-d.R.str)*.012+(c.mv=='truck'?.7:0)+rnd()*.5,.1,1.7)*(c.t?-1:1);const back=(d.y-c.y)*(c.t?-1:1)>.3&&hyp(d.vx,d.vy)>3;const y0=c.y;if(!back||c.y*1>99)c.y+=fp*.6;c.fy=fp;
     if(this.goal(c)){this.floor(c,9,'fallfwd');this.floor(d,9,'tackle');this.score();return}
     // who hit whom from where decides how they go down
     const cv=hyp(c.vx,c.vy),l=D||1,ox=(d.x-c.x)/l,oy=(d.y-c.y)/l,fr=cv>1?(c.vx*ox+c.vy*oy)/cv:back?1:Math.cos(c.h-Math.atan2(ox,oy)),ty=dv?'low':fr>.35?'front':fr<-.35?'back':'side',big=ty=='front'&&v>9.5&&rnd()<.55;
     const k1=ty=='front'?.12:ty=='back'?.62:.45,k2=ty=='front'?.55:.3;this.tk={c,d,ty,big,t:0,T:big?.12:{front:.34,back:.52,side:.4,low:.06}[ty],ox,oy,vx:c.vx*k1+d.vx*k2,vy:c.vy*k1+d.vy*k2+(back?0:fp*.5),back:ty=='front'&&(big||hyp(d.vx,d.vy)>2.5||rnd()<.6)};if(d.eng)this.unlock(d);d.act=null;d.sw=0;
     const[h2,D2]=this.near(c,F,a=>a!=d&&!a.down&&a.stun<=0&&!a.eng);if(h2&&D2<2.3)this.tk.d2=h2;this.tk.y0=y0;const sty=this.bigPick(c,d,ty,v,dv);if(sty){const l2=cv||1;Object.assign(this.tk,{sty,v,h:Math.atan2(-ox,-oy),cx:cv>1?c.vx/l2:0,cy:cv>1?c.vy/l2:(c.t?-1:1)});this.e('big',{c,sty})}const hu=this.injure(c,d,!!sty);
     const f=.011*Math.exp((78-c.R.car)/22)*(c.mv=='truck'||c.mv=='spin'?1.8:1)*(c==this.qb?1.5:1);const fum=!c.t&&rnd()<(d.pw&&d.pw.k=='giant'?.4:f);this.end({k:c==this.qb&&this.mode!='run'?'sack':'tackle',by:d,fum:fum&&rnd()<.5,fumR:fum,hurt:hu},c);c.y=this.tk.y0;return}
   // broken tackle
   this.broken++;this.e('miss',c.mv);d.vx*=.6;d.vy*=.6;if(c.mv=='truck'||c.mv=='stiff'||sh||gi){this.floor(d,1.6,'fallback');if(!sh&&!gi)c.slow=this.t+.25}else if(rnd()<.55)this.floor(d,1.4,'prone');else{d.stun=.85;d.set('dive',.3)}if(!c.mv&&!sh&&!gi)c.slow=this.t+.4}}
 // the tackle itself: wrap up, get dragged or driven, then go to the ground together
 wrap(dt){const k=this.tk,{c,d,d2}=k;k.t+=dt;const u=k.t/k.T;if(!k.dn){const s=1-.55*Math.min(1,u);c.vx=k.vx*s;c.vy=k.vy*s;c.arms='carry';const r=k.ty=='front'?.70:.62,x=c.x+k.ox*r,y=c.y+k.oy*r;d.vx=c.vx+(x-d.x)*11;d.vy=c.vy+(y-d.y)*11;d.h=Math.atan2(c.x-d.x,c.y-d.y);d.arms='wrap';if(d2){const l=hyp(d2.x-c.x,d2.y-c.y)||1,g=Math.min(4.5,Math.max(0,l-.75)*6);d2.vx=c.vx+(c.x-d2.x)/l*g;d2.vy=c.vy+(c.y-d2.y)/l*g;d2.h=Math.atan2(c.x-d2.x,c.y-d2.y);d2.arms='wrap'}
   if(u>=1){k.dn=k.t;const h=c.h;this.floor(c,9,k.back?'fallback':'fallfwd');this.floor(d,9,'tackle');if(d2&&rnd()<.65)k.pile=.16+rnd()*.15;if(k.back){c.h=Math.atan2(k.ox,k.oy)}else if(k.ty!='low'&&hyp(k.vx,k.vy)>1)c.h=h+cl(((Math.atan2(k.vx,k.vy)-h+Math.PI*3)%(Math.PI*2))-Math.PI,-.6,.6)}}
  else{const e=k.t-k.dn;for(const a of[c,d])if(a.hurt&&e>.55&&a.act&&a.act.n!='hurt')a.act={n:'hurt',t:0,T:99,hold:1};if(e<.7){const f=k.back?.95:.9,ax=k.back?k.ox:-Math.sin(c.h)*.8+k.ox*.35,ay=k.back?k.oy:-Math.cos(c.h)*.8+k.oy*.35,x=c.x+ax*f,y=c.y+ay*f;d.vx=c.vx+(x-d.x)*5;d.vy=c.vy+(y-d.y)*5}else{d.vx*=.8;d.vy*=.8}if(d2&&!d2.down&&k.pile&&e>k.pile){this.floor(d2,9,'tackle');d2.vx=(c.x-d2.x)*1.6;d2.vy=(c.y-d2.y)*1.6}if(d2&&!d2.down){d2.vx*=.85;d2.vy*=.85;d2.arms=''}}}
 // the whistle waits until the runner, or the loose ball, is on the ground
 grounded(){const w=this.wh_,k=this.tk,c=w.c;if(this.deadT>2)return true;if(w.k=='oob')return true;if(w.k=='inc')return this.ball.st=='ground';if(k)return k.sty?this.deadT>.1&&!k.hold&&c.down&&(!c.air||c.air.b>0):!!k.dn&&k.t-k.dn>(k.back?.5:.4);return true}
 goal(c){return c.t?c.y<=0:c.y>=100}
 bounds(){const c=this.car;if(!c)return;if(this.goal(c)&&(Math.abs(c.x)<HW)){this.score();return}if(Math.abs(c.x)>HW-.2)this.end({k:'oob'},c);else if(!c.t&&c.y<-9.6)this.end({k:'oob'},c)}
 score(){this.end({k:'td',td:1},this.car)}
 end(r,c){if(this.res)return;this.ph='dead';this.deadT=0;const L=this.los,P=this.play;let y=c?c.y:L;const R=this.res={...r,run:P.t=='run',pass:!!this.thrown,comp:!!this.comp,int:!!this.int,passer:this.thrown||r.k=='sack'?this.qb.p:null,target:this.target&&this.target.p,runner:null,by:r.by&&r.by.p,broken:this.broken,air:this.air||0,x:cl(c?c.x:this.bx,-3.1,3.1),cx:c?c.x:0};
  if(r.k=='inc'){R.yds=0;R.spot=L;R.x=this.bx}
  else if(this.int){R.turn=1;R.dt=!!r.td;R.td=0;R.spot=r.tb||y>=100?80:Math.max(1,y);R.iby=this.int.p;R.ret=this.int.y;R.yds=0}
  else{const e=this.comp&&!r.td?Math.min(y,99.4):y;R.spot=r.td?100:Math.min(99.4,e);R.yds=Math.round(R.spot-L);if(r.td)R.yds=Math.round(100-L);if(R.spot<=0){R.safety=1}if(this.comp)R.rec=c.p;else if(c){R.runner=c.p;if(c==this.qb&&r.k!='sack')R.scr=1}R.turn=r.fum?1:0;R.first=!R.turn&&R.spot>=this.fd-.01}
  if(r.td)this.e('td',{def:c.t});else this.wh_={k:r.k,c};if(c&&r.td&&!c.down)c.cel=1;for(const a of this.A)if(a!=c){if(a.eng&&a.t==1)this.unlock(a)}}
}
if(typeof module!='undefined')module.exports={};
