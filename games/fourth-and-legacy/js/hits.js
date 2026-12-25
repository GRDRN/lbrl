'use strict';
// ---- Big hits and injuries. A tackle that lands hard enough hands the runner over to one of these instead of the ordinary wrap-up.
// a.air is a body in flight: a.z is how far its hips are above lying height (metres), a.rx how far it still has to turn to land flat.
const HURT=[['Ankle sprain',1,3],['Knee sprain',1,4],['Bruised ribs',1,2],['Pulled hamstring',1,3],['Shoulder sprain',2,5],['Broken hand',3,6],['Broken collarbone',5,9]];
const UPZ=.83,GZ=11.5,Q90=Math.PI/2;
Object.assign(Play.prototype,{
 // decide whether this tackle is a big one, and which
 bigPick(c,d,ty,v,dv){if(!this.hard)return null;let p=.05+(v-6.5)*.055+(d.pw&&d.pw.k=='giant'?.55:0)+(this.arcFire(d.t)?.25:0)+(this.isH(d)?.14:0)+(d.tb?.12:0);const sack=c==this.qb&&this.mode!='run';if(sack)p+=.18;if(rnd()>cl(p,.05,.9))return null;
  if(dv||ty=='low')return rnd()<.65?'flip':pickR(['launch','slam']);if(ty=='back')return rnd()<.65?'suplex':'cloth';if(ty=='side')return pickR(['cloth','launch','suplex','cloth']);return v>9?pickR(['launch','launch','slam','cloth','flip']):pickR(['slam','slam','suplex','launch'])},
 hurl(a,rx,vz,end,yw=0,z0=UPZ){a.eng&&this.floor(a,9);a.down=1;a.stun=9;a.arms='';a.act={n:'fly',t:0,T:99,hold:1,end};const T=(vz+Math.sqrt(vz*vz+2*GZ*z0))/GZ;a.air={t:0,T,rx,z0,vz,yw,b:0};a.z=z0;a.rx=rx},
 airStep(a,dt){const f=a.air;f.t+=dt;if(f.s)return;const u=Math.min(1,f.t/f.T);a.z=Math.max(0,f.z0+f.vz*f.t-GZ*f.t*f.t/2);a.rx=f.rx*(1-u*(1.15-.15*u));a.h+=f.yw*dt;if(u>=1){a.rx=0;a.z=0;this.land(a,Math.abs(f.vz-GZ*f.T))}},
 land(a,p){const f=a.air;if(f&&!f.b&&p>3.5){this.e('thud',{a,p});a.air={t:0,T:2*1.25/GZ,rx:0,z0:0,vz:1.25,yw:f.yw*.3,b:1};a.vx*=.6;a.vy*=.6}else{a.air=null;a.z=0;a.rx=0;a.act={n:a.act&&a.act.end=='front'?'prone':'fallback',t:9,T:99,hold:1};if(a.hurt)a.act={n:'hurt',t:0,T:99,hold:1}}},
 // called every step while a big hit plays out
 smash(dt){const k=this.tk,{c,d}=k,t=k.t+=dt,fx=Math.sin(k.h),fy=Math.cos(k.h),s=k.sty;
  if(!k.go){k.go=1;this.unlock(d);if(c.eng)c.eng=null;c.arms='';d.arms='';d.diveT=0;d.sw=0;d.act=null;
   if(s=='launch'){const w=3.4+k.v*.22;this.hurl(c,rnd()<.45?Q90+Math.PI*2:Q90,2.5+k.v*.12,'back',(rnd()<.5?-1:1)*(1+rnd()*5));c.vx=fx*w;c.vy=fy*w;c.h=Math.atan2(-fx,-fy);d.set('truck',.5);d.act.over=1;d.vx=fx*2.6;d.vy=fy*2.6}
   else if(s=='flip'){const l=hyp(c.vx,c.vy)||1,w=Math.max(3,l*.62);this.hurl(c,-Math.PI*1.5,4.0+rnd()*.7,'back',(rnd()-.5)*2.4);c.vx=k.cx*w;c.vy=k.cy*w;c.h=Math.atan2(k.cx,k.cy);this.floor(d,9,'tackle');d.act.t=.1}
   else if(s=='cloth'){this.hurl(c,Q90,2.4+rnd()*.7,'back',(rnd()-.5)*1.6);c.vx=k.cx*1.7+fx*.6;c.vy=k.cy*1.7+fy*.6;c.h=Math.atan2(k.cx,k.cy);d.act={n:'cloth',t:0,T:.62,over:1,m:rnd()<.5};d.vx=fx*3.6;d.vy=fy*3.6}
   else{c.down=1;c.stun=9;c.act={n:'fly',t:0,T:99,hold:1,end:s=='suplex'?'front':'back'};c.air={t:0,s:1,yw:0};c.z=UPZ;c.rx=s=='suplex'?Math.PI*1.5:Q90;c.h=s=='suplex'?k.h:Math.atan2(-fx,-fy);k.hold=1;if(s=='slam')d.act={n:'liftd',t:0,T:1.15};d.h=k.h}}
  // carried throws: the runner rides the tackler's arms until he is let go
  if(k.hold){d.vx*=.8;d.vy*=.8;c.vx=d.vx;c.vy=d.vy;const E=x=>{x=cl(x,0,1);return x*x*(3-2*x)};let f,z,rx;
   if(s=='slam'){const u=E((t-.08)/.42),w=cl((t-.62)/.17,0,1);f=.62-.36*u+.75*w;z=UPZ+.62*u;z=w?z*(1-w*w):z;rx=Q90*(1-u);if(w>=1)k.hold=0}
   else{const u=cl((t-.10)/.62,0,1),q=u*u*(1.6-.6*u);f=.42*Math.cos(q*3.14)-.62*q;z=UPZ*(1-q)+.95*Math.sin(q*3.14);rx=Math.PI*1.5*(1-q);if(t>.16&&!k.arch){k.arch=1;d.down=1;d.stun=9;d.act={n:'fly',t:0,T:99,hold:1,end:'back',wrap:1};d.air={t:0,s:1,yw:0};d.z=UPZ;d.rx=Q90}if(k.arch){const e=E((t-.16)/.56);d.rx=Q90*(1-e);d.z=UPZ*(1-e*e)}if(u>=1)k.hold=0}
   c.x+=(d.x+fx*f-c.x)*Math.min(1,dt*22);c.y+=(d.y+fy*f-c.y)*Math.min(1,dt*22);c.z=Math.max(0,z);c.rx=rx;
   if(!k.hold){c.air.b=0;c.air.yw=0;this.land(c,7.5);c.vx=fx*(s=='slam'?1.2:-1.4);c.vy=fy*(s=='slam'?1.2:-1.4);if(k.arch){d.air.b=1;this.land(d,0)}else d.act={n:'liftd',t:.80,T:1.15}}}
  if(!k.fx&&t>1.15&&!d.down){k.fx=1;if(rnd()<.7)d.act={n:'flex',t:0,T:1.6}}
  // sometimes a teammate can't help himself
  if(this.deadT>.9&&!k.lt){k.lt=1;if(rnd()<.24&&!c.air&&!this.res.td){const F=d.t?this.D:this.O,[m,D]=this.near(c,F,a=>a!=d&&!a.down&&!a.act&&a!=this.qb);if(m&&D<6.5)k.late=m}}
  const m=k.late;if(m&&!m.air&&!m.down){const x=c.x-m.x,y=c.y-m.y,l=hyp(x,y);if(l<1.9){this.hurl(m,-Q90,2.9,'front',0);const T=m.air.T;m.vx=x/T*.86;m.vy=y/T*.86;m.h=Math.atan2(x,y);k.lh=1}else{const q=Math.min(m.top,3+this.deadT*3);m.vx+=(x/l*q-m.vx)*Math.min(1,dt*9);m.vy+=(y/l*q-m.vy)*Math.min(1,dt*9);m.h=Math.atan2(x,y)}}
  if(k.lh&&m&&(!m.air||m.air.b)&&!c.air){k.lh=0;c.act.end=k.sty=='suplex'?'front':'back';c.air={t:0,T:2*1.7/GZ,rx:0,z0:0,vz:1.7,yw:0,b:1}}},
 // who, if anyone, is hurt on this tackle
 injure(c,d,big){if(!this.inj)return null;const p=(big?.045:.009)*(d.pw&&d.pw.k=='giant'?1.5:1);if(rnd()>p)return null;const a=rnd()<.84?c:d;if(a.p.pos=='K'||a.p.pos=='P')return null;a.hurt=1;const H=pickR(HURT),sm=rnd()<.55;return{a,p:a.p,t:this.tm[a.t],nm:sm?'Shaken up':H[0],wk:sm?0:ri(H[1],H[2])}}
});
// ---- substitutions. A hurt starter goes to the end of his line; the shaken-up ones come back a few plays later.
const NEED={QB:2,HB:3,WR:5,TE:3,OL:6,DL:5,LB:5,CB:4,S:3};
Object.assign(Game.prototype,{
 hurt(h){const L=this.lu[h.t],l=L[h.p.pos],i=l.indexOf(h.p);this.inj=this.inj||[];if(i<0||this.inj.some(x=>x.p==h.p))return false;const fit=l.filter(p=>p!=h.p&&!p.inj&&!this.inj.some(x=>x.p==p&&!x.bk));if(fit.length<Math.min(NEED[h.p.pos]||1,l.length)-1||!fit.length)return false;
  l.splice(i,1);l.push(h.p);this.inj.push({p:h.p,t:h.t,i,wk:h.wk,nm:h.nm,bk:0,n:h.wk?1e9:ri(7,14)});h.sub=l[Math.min(i,l.length-2)];return true},
 // one more play has gone by; returns whoever is fit again
 mend(){const o=[];for(const x of this.inj||[])if(!x.bk&&--x.n<=0){x.bk=1;const l=this.lu[x.t][x.p.pos],k=l.indexOf(x.p);if(k>=0){l.splice(k,1);l.splice(Math.min(x.i,l.length),0,x.p)}o.push(x)}this.inj=(this.inj||[]).filter(x=>!x.bk);return o}
});
// ---- how it looks
Object.assign(View.prototype,{
 // body in the air (or lying hurt): start from the lying pose, so it lands exactly where the lying pose is
 hitPose(a,o,dt){const P=this.pl,C=P.clips,q=P.tq,ac=a.act,n=ac.n,z=P.X2||(P.X2=new Float32Array(72));let y;
  if(n=='fly'){const f=ac.end=='front';y=P.sample(C[f?'prone':'fallback'],1,q);if(o.fa!=ac){o.fa=ac;const h=-(a.rx||0)/2,r=[Math.sin(h),0,0,Math.cos(h)],t=[0,0,0,0];Players.mul(t,0,r,0,o.q,0);for(let i=0;i<4;i++)o.q[i]=t[i];o.y-=a.z||0;o.fp=rnd()}
   o.fp+=dt*2.1;const w=a.air&&!a.air.b?1:0;o.fw=(o.fw??1)+(w-(o.fw??1))*Math.min(1,dt*9);P.sample(C[ac.wrap?'wrap':'flail'],o.fp,z);P.mix(q,z,o.fw*(ac.wrap?1:.92),ac.wrap?4:1,ac.wrap?12:18)}
  else if(n=='hurt'){y=P.sample(C.fallback,1,q);o.fp=(o.fp||0)+dt*.55;P.sample(C.hurt,o.fp,z);P.mix(q,z,Math.min(1,ac.t*1.6),1,18)}
  else if(n=='liftd')y=P.sample(C.liftd,ac.t/ac.T,q);else y=P.sample(C.flex,ac.t*.9,q);return y},
 thud(d){const[x,z]=W2(d.a.x,d.a.y),k=cl(d.p/8,.5,1.3);this.shk=Math.max(this.shk,.22*k);this.puff(x,.15,z,26*k|0,[0x2f5a22,0x436d2c,0x6b5a3a,0x8a7a52],4.2*k,2.2,.8)}
});
// ---- the match side: sound, slow motion, and the injury report
Object.assign(Match.prototype,{
 hitEvent(n,d){const V=this.V;if(n=='thud'){V.thud(d);Snd.play(pickR(['hit1','hit2','hit3']),cl(.45+d.p*.06,.4,1),.72+rnd()*.12);V.exc=Math.max(V.exc||0,.8)}
  else if(n=='big'){this.slow=.5;V.shk=Math.max(V.shk,.3);Snd.play('hit2',1,.8);if(rnd()<.7)Snd.say('hit',.35);V.big={a:d.c,t:0}}},
 // after a play: take the hurt man out, bring in his backup
 hurtShow(h){const nm=`${h.p.fn[0]}. ${h.p.ln}`,T=TEAMS[this.G.t[h.t]];setTimeout(()=>{if(this.ended||!this.el.isConnected)return;this.hint('');const E=this.pwE;clearTimeout(this.pwt);E.style.setProperty('--c','#ff7d6e');E.innerHTML=`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/></svg><b>${T.ab} ${h.p.pos} ${esc(nm)}: ${h.wk?`${h.nm}, out for the game`:'shaken up, back soon'}${h.sub?`. ${esc(h.sub.ln)} in`:''}</b>`;E.className='on hurt';this.pwt=setTimeout(()=>E.className='',3000)},900)}
});
