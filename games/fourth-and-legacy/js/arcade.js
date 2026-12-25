'use strict';
// ---- Arcade layer: turbo and stamina, power-ups on the field, and the "on fire" streak.
// Its state belongs to the match and is indexed by game team (0 home, 1 away); Play asks for a step every tick.
const POW={
 speed:{nm:'Speed burst',c:'#ffd21f',T:4,d:'M13 2L5 14h6l-2 8 9-13h-6z'},
 shield:{nm:'Shield',nd:'Block breaker',c:'#4aa8ff',T:12,d:'M12 2l8 3v6c0 5-3.5 9-8 11-4.500-2-8-6-8-11V5z'},
 giant:{nm:'Giant',c:'#ff6a3a',T:6,d:'M12 2l8.500 9.500H15V16H9v-4.500H3.500zM9 18h6v3.500H9z'},
 freeze:{nm:'Freeze',c:'#8cf0ff',T:3.2,d:'M11 2h2v5l3-2 1 1.500-4 3V11l1.500-.5 3.500-3 1.500 1.300L17 11h5v2h-5l2.500 2.200-1.500 1.300-3.500-3L13 13v1.500l4 3-1 1.500-3-2v5h-2v-5l-3 2-1-1.500 4-3V13l-1.500.5-3.500 3-1.500-1.300L7 13H2v-2h5L4.500 8.800 6 7.500l3.500 3 1.500.5V9.500l-4-3L8 5l3 2z'}};
const ARC={turbo:1.17,cpu:[1.04,1.08,1.12,1.15],gain:.3,streak:4,drain:30,regen:8,rest:28,wake:28,fire:5};
class Arcade{
 // hy: the bar toward the next power-up, run: good plays in a row, hold: power-ups earned and not used yet (two at most)
 constructor(on,lv){this.on=on;this.lv=lv;this.st=[100,100];this.wind=[0,0];this.hy=[0,0];this.run=[0,0];this.fire=[0,0];this.hold=[[],[]]}
 rest(){for(const t of[0,1]){this.st[t]=Math.min(100,this.st[t]+ARC.rest);if(this.st[t]>ARC.wake)this.wind[t]=0}}
 // credit for a finished play: [points, what it was, the power-up it leads to]
 credit(R,e){const y=R.yds||0,O=[],D=[],lost=R.int||R.turn||e=='to';
  if(R.int)D.push([100,'Interception','freeze']);else if(lost)D.push([80,'Fumble recovery','giant']);
  else{if(R.comp)O.push([12,'Completed pass','speed']);if(y>=20)O.push([40,R.comp?'Deep catch':'Breakaway run','speed']);else if(y>=10)O.push([24,R.comp?'Big catch':'Long run',R.comp?'speed':'shield']);if(e=='td')O.push([40,'Touchdown','giant']);if(R.first)O.push([8,'First down','shield']);if(R.broken)O.push([8*Math.min(3,R.broken),'Broken tackle','shield']);
   if(R.k=='sack')D.push([42,'Sack','giant']);else if(y<0)D.push([36,'Tackle for loss','giant']);else if(R.why=='swat')D.push([32,'Pass break up','freeze']);else if(R.k!='inc'&&y<=2&&e!='td'&&!R.first)D.push([12,'Run stopped','shield']);if(e=='downs')D.push([45,'Fourth down stop','freeze'])}return[O,D]}
 // returns what was earned: {t, why, k} for a power-up, {t, fire:1} for a team that just caught fire
 score(R,e,o){const c=this.credit(R,e),out=[],y=R.yds||0,lost=R.int||R.turn||e=='to';const good=lost||e=='downs'||R.k=='inc'||y<=2&&!R.first&&e!='td'?1:R.first||e=='td'||y>=4?0:-1;
  for(const s of[0,1]){const t=s?1-o:o;if(good==s&&(s==0||c[1].length))this.run[t]++;else if(good==1-s)this.run[t]=0;
   if(this.fire[t]>0){this.fire[t]=s==0&&lost?0:this.fire[t]-1}
   else if(this.run[t]>=ARC.streak){this.run[t]=0;this.fire[t]=ARC.fire;this.st[t]=100;this.wind[t]=0;out.push({t,fire:1})}
   const p=c[s].reduce((a,x)=>a+x[0],0)*(1+.15*this.run[t])*ARC.gain;this.hy[t]=R.int&&s?Math.max(100,this.hy[t]+p):this.hy[t]+p;
   if(this.hy[t]>=100&&c[s].length){if(this.hold[t].length<2){const b=c[s].reduce((a,x)=>x[0]>a[0]?x:a);this.hold[t].push(b[2]);this.hy[t]=Math.max(0,Math.min(60,this.hy[t]-100));out.push({t,why:b[1],k:b[2]})}else this.hy[t]=100}}
  return out}
}
Object.assign(Play.prototype,{
 arcFire(t){return this.arc&&this.arc.on&&this.arc.fire[this.tm[t]]>0},
 arcStep(dt){const X=this.arc;if(!X||!X.on)return;const c=this.car,run=c&&(c!=this.qb||this.mode=='run');
  if(this.frz>0)this.frz-=dt;for(const a of this.A){a.bst=1;a.tb=0;const p=a.pw;if(p){p.T-=dt;if(p.T<=0)a.pw=null;else if(p.k=='speed')a.bst=1.22;else if(p.k=='giant')a.bst=1.05}if(this.frz>0&&a.t==this.frT)a.bst*=.58}
  for(const t of[0,1]){const T=this.tm[t],fire=X.fire[T]>0;let a=null;
   if(this.H[t]){const h=this.C[t];if(this.I[t].turbo&&h&&h.t==t)a=h}
   else if(run){const ok=X.st[T]>(this['cp'+t]?0:40);if(c.t==t){const[,m]=this.near(c,c.t?this.O:this.D,d=>!d.down&&d.stun<=0&&!d.eng);if(ok&&m<6)a=c}else{const[d,m]=this.near(c,c.t?this.O:this.D,d=>!d.down&&d.stun<=0&&!d.eng);if(ok&&m>1.6&&m<9)a=d}this['cp'+t]=!!a}
   const go=a&&!a.down&&a.stun<=0&&!a.eng&&hyp(a.vx,a.vy)>1.5&&!X.wind[T];
   if(go){a.bst*=this.H[t]?ARC.turbo:ARC.cpu[X.lv??1];a.tb=1;if(!fire){X.st[T]=Math.max(0,X.st[T]-ARC.drain*dt);if(X.st[T]<=0){X.wind[T]=1;if(this.H[t])this.e('wind',T)}}}
   else{X.st[T]=Math.min(100,X.st[T]+ARC.regen*dt);if(X.st[T]>ARC.wake)X.wind[T]=0}}
  for(const t of[0,1]){const T=this.tm[t],to=this.H[t]?this.C[t]:c&&c.t==t?c:null;
   // a boost follows the ball on a throw, or you when you switch defenders
   if(to&&!to.pw){const a=this.A.find(a=>a.pw&&a.t==t&&a!=to);if(a){to.pw=a.pw;a.pw=null}}
   // the computer spends its own when a tackler closes in, or to run down a big gain
   if(!this.H[t]&&run&&X.hold[T].length&&rnd()<dt*1.5){if(c.t==t){if(this.near(c,c.t?this.O:this.D,d=>!d.down&&d.stun<=0&&!d.eng)[1]<4.5)this.arcUse(t,c)}else if(!c.t&&c.y>this.los+6){const[d,m]=this.near(c,this.D,d=>!d.down&&d.stun<=0&&!d.eng);if(d&&m<8)this.arcUse(t,d)}}}},
 arcUse(t,a){const h=this.arc.hold[this.tm[t]];if(this.ph!='live'||!a||a.down||a.pw||!h.length)return false;this.arcTake(a,h.shift());return true},
 arcTake(a,k){const X=this.arc,T=this.tm[a.t];if(k=='freeze'){this.frz=POW.freeze.T;this.frT=1-a.t}else{a.pw={k,T:POW[k].T};if(k=='speed'){X.st[T]=100;X.wind[T]=0}if(k=='shield'&&a!=this.car){a.free=POW.shield.T;if(a.eng)this.unlock(a)}}this.e('pow',{k,a})},
 // chance that a tackle sticks, after boosts
 arcTackle(p,c,d){if(!this.arc||!this.arc.on)return p;if(c.pw&&c.pw.k=='shield'){c.pw=null;this.e('shield',c);return 0}if(d.pw&&d.pw.k=='giant')return .97;if(c.pw&&c.pw.k=='giant')p*=.14;if(this.arcFire(c.t))p*=.78;if(this.arcFire(d.t))p*=1.12;if(c.tb)p*=.94;return p}
});
// ---- how it looks on the field
Object.assign(View.prototype,{
 arcBuild(){const g=document.createElement('canvas');g.width=g.height=64;const x=g.getContext('2d'),G=x.createRadialGradient(32,32,2,32,32,32);G.addColorStop(0,'rgba(255,255,255,.85)');G.addColorStop(.4,'rgba(255,255,255,.35)');G.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=G;x.fillRect(0,0,64,64);const gt=new THREE.CanvasTexture(g);
  this.aura=[0,1].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));s.visible=false;s.renderOrder=6;this.S.add(s);return s})},
 arcFrame(g,dt){if(!this.aura)this.arcBuild();const live=g&&!this.hero&&!g.kick;
  let n=0;if(live&&g.arc&&g.arc.on&&g.ph!='pre')for(const a of g.A){const f=g.arcFire(a.t)&&(a==g.car||a==g.ctl),col=a.pw?POW[a.pw.k].c:f?'#ff8a1c':g.frz>0&&a.t==g.frT?'ice':a.tb?'#ffffff':null;if(!col)continue;const[x,z]=W2(a.x,a.y),mv=hyp(a.vx,a.vy)>1.5;
    if(col=='ice'){if(dt&&rnd()<dt*5)this.puff(x,rnd()*1.7,z,1,['#8cf0ff','#ffffff'],.5,.4,.5);continue}
    if(dt&&mv&&rnd()<dt*45)this.puff(x-(rnd()-.5)*.4,f?.2+rnd()*1.1:.12+rnd()*.5,z-(rnd()-.5)*.4,f?2:1,f?['#ffb020','#ff5a1c','#ffe27a']:a.pw?[col,'#ffffff']:['#ffffff','#cfe6ff'],.7,f?2.6:.9,f?.42:.32);
    if((a.pw||f)&&n<2){const s=this.aura[n++],r=(a.pw&&a.pw.k=='giant'?3.6:2.8)*(1+.06*Math.sin(this.t*14));s.visible=true;s.material.color.set(col);s.material.opacity=a.pw&&a.pw.T<1.2?.25+.25*Math.sin(this.t*22):.5;s.scale.set(r*.8,r,1);s.position.set(x,1.05,z)}}
  for(;n<2;n++)this.aura[n].visible=false}
});
// ---- buttons and meters
const ico=(k,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="${POW[k].d}" fill="currentColor"/></svg>`;
Object.assign(Match.prototype,{
 arcHud(){const b=this.tb=el(`<button id="tb" aria-label="Turbo. Hold to sprint"><span>${ico('speed',24)}<b>Turbo</b></span></button>`);this.el.append(b);this.pwE=el('<div id="pwr" role="status"></div>');this.el.append(this.pwE);const u=this.pu_=el('<button id="pu"></button>');u.onpointerdown=e=>{e.preventDefault();e.stopPropagation();this.arcFireUp()};u.onclick=e=>{if(e.detail===0)this.arcFireUp()};this.el.append(u);
  // hold to sprint, or tap once to lock it on
  let t0=0,was=0,over=null;const dn=e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(x){}was=this.inp.turbo;t0=performance.now();this.inp.turbo=1},up=()=>{if(!t0)return;const tap=performance.now()-t0<220;t0=0;this.inp.turbo=tap&&!was?1:0;over=null},
   // slide the same thumb onto a move or the power-up and it fires, with turbo still held
   mv=e=>{if(!t0)return;const x=document.elementFromPoint(e.clientX,e.clientY),h=x&&x.closest('.ab,#pu');if(h&&h!=over&&this.el.contains(h))h.onpointerdown({preventDefault(){},stopPropagation(){}});if(h)t0=1;over=h};b.onpointerdown=dn;b.onpointermove=mv;b.onpointerup=up;b.onpointercancel=up;b.oncontextmenu=e=>e.preventDefault();b.onclick=e=>{if(e.detail===0)this.inp.turbo=this.inp.turbo?0:1};
  this.el.querySelectorAll('.tm').forEach(e=>e.append(el('<i class="hy"><b></b></i>'),el('<i class="rn"></i>')))},
 arcTick(){const X=this.arc,P=this.P,me=this.me,on=X.on&&P&&!P.kick&&(P.ph=='live'||P.ph=='pre'&&P.human=='def')&&!!P.human;if(this.keys.ShiftLeft&&on)this.inp.turbo=1;else if(this.shK)this.inp.turbo=0;this.shK=!!this.keys.ShiftLeft;if(!on&&this.inp.turbo&&(!P||P.ph!='live'))this.inp.turbo=0;
  if(on!=this.tbOn){this.tbOn=on;this.tb.classList.toggle('on',on);this.el.classList.toggle('tbo',on)}
  const H=X.on&&P&&!P.kick&&(P.ph=='live'||P.ph=='pre')&&P.human?X.hold[me]:[],hk=H.join();if(hk!=this.puK){this.puK=hk;const u=this.pu_;u.className=H.length?'on':'';if(H.length){u.style.setProperty('--c',POW[H[0]].c);u.innerHTML=ico(H[0],30)+`<b>${POW[H[0]].nm.split(' ')[0]}</b>`+(H.length>1?'<i>2</i>':'');u.setAttribute('aria-label','Use '+POW[H[0]].nm)}}
  if(on){const s=Math.round(X.st[me]),f=X.fire[me]>0,c=(f?'fire ':'')+(X.wind[me]?'out ':'')+(this.inp.turbo?'dn ':'');if(s!=this.tbS){this.tbS=s;this.tb.style.setProperty('--p',(f?100:s)+'%')}if(c!=this.tbC){this.tbC=c;this.tb.className='on '+c}}
  const h=X.on+'|'+X.hy.map(Math.round)+'|'+X.fire+'|'+X.run;if(h!=this.hyK){this.hyK=h;this.el.querySelectorAll('.tm').forEach((e,i)=>{const t=i?0:1,f=X.fire[t];e.classList.toggle('fire',X.on&&f>0);const y=e.querySelector('.hy');y.style.display=X.on?'':'none';e.querySelector('.rn').textContent=X.on&&(f||X.run[t]>1)?(f?'On fire':'Streak '+X.run[t]):'';y.firstChild.style.width=X.hy[t]+'%'})}},
 arcSay(k,t){const e=this.pwE;e.style.setProperty('--c',POW[k].c);e.innerHTML=ico(k,26)+`<b>${t}</b>`;e.className='on';clearTimeout(this.pwt);this.pwt=setTimeout(()=>e.className='',1300)},
 arcEvent(n,d){const P=this.P,V=this.V;if(n=='pow'){const p=POW[d.k],mine=P.ctl==d.a||this.P.tm[d.a.t]==this.me,[x,z]=W2(d.a.x,d.a.y);this.arcSay(d.k,(mine?'':TEAMS[this.G.t[P.tm[d.a.t]]].ab+': ')+(d.a.t&&!P.ret&&p.nd||p.nm));V.puff(x,1.1,z,20,[p.c,'#ffffff'],5,3,.6);Snd.tone(mine?[520,780,1040]:[420,320])}
  else if(n=='shield'){this.arcSay('shield','Tackle blocked');const[x,z]=W2(d.x,d.y);V.puff(x,1.2,z,24,['#4aa8ff','#ffffff'],7,3,.6);Snd.tone([300,900]);V.shk=Math.max(V.shk,.2)}
  else if(n=='wind'){if(d==this.me)Snd.tone([240,160],.12)}},
 // spend the first power-up you hold on the player you control
 arcFireUp(){const P=this.P;if(!this.paused&&P&&!P.kick&&P.human)P.arcUse(P.human=='off'?0:1,P.ctl)},
 arcAfter(R,e,o){const X=this.arc;X.rest();if(!X.on||e=='two'||e=='notwo')return;this.arcShow(X.score(R,e,o))},
 arcShow(L){const f=L.find(x=>x.fire),mine=L.find(x=>x.k&&x.t==this.me);if(!f&&!mine)return;
  const say=(html,c,big)=>{if(this.ended||!this.el.isConnected)return;const E=this.pwE;E.style.setProperty('--c',c);E.innerHTML=html;E.className='on'+(big?' big':'');clearTimeout(this.pwt);this.pwt=setTimeout(()=>E.className='',2100)};
  if(mine)setTimeout(()=>{say(ico(mine.k,26)+`<b>${mine.why}: ${POW[mine.k].nm} earned</b>`,POW[mine.k].c);Snd.tone([520,780])},250);
  if(f)setTimeout(()=>{say(ico('speed',26)+`<b>${TEAMS[this.G.t[f.t]].name} on fire</b>`,'#ff8a1c',1);Snd.tone(f.t==this.me?[392,523,659,784]:[392,330,262],.16);if(f.t==0)Snd.play('cheer',.6)},mine?1500:250)}
});
Snd.tone=function(f,g=.2){if(!this.c||!this.on)return;const t=this.c.currentTime;f.forEach((h,i)=>{const o=this.c.createOscillator(),k=this.c.createGain(),s=t+i*.075;o.type='triangle';o.frequency.value=h;k.gain.setValueAtTime(0,s);k.gain.linearRampToValueAtTime(g,s+.012);k.gain.exponentialRampToValueAtTime(.001,s+.2);o.connect(k);k.connect(this.m);o.start(s);o.stop(s+.22)})};
