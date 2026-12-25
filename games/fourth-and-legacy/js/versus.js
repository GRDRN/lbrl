'use strict';
// ---- Head to head. One phone (the host) runs the game; the other sends its thumbs and draws what the host reports.
const SITE='https://grdrn.github.io/lbrl/games/fourth-and-legacy/';
const ARMS=['','hold','carry','block','wrap','reach','reachc','armsup'],ACTS=['','throw','dive','juke','spin','truck','stiff','catch','leap','getup','prone','fallfwd','fallback','tackle','fly','hurt','liftd','flex','cloth','kick'],PWS=['','speed','shield','giant','freeze'],DO=['juke','spin','truck','dive','tackle','sw','grab','fair','kneel'];
const KW={punt:'is punting',xp:'is kicking the extra point',fg:'is trying a field goal',ko:'is kicking off'};
const wait_=t=>`<div class="pan mini wt"><i></i><b>${t}</b></div>`;
// ---- shared by both sides
const Vs={
 vs:1,
 nick(t){return t==this.me?this.o.names[0]:this.o.names[1]},
 // no freezing the other player: the menu opens over a live game
 pause(){if(this.ended||document.hidden)return;const o=$('#over');if(this.menu){this.menu=0;o.className='';o.innerHTML='';this.held&&this.hold(1);return}this.menu=1;o.className='on dim';const M='<div class="box"><h2>Menu</h2><button data-x="r" class="go">Back to the game</button><button data-x="s">'+(Snd.on?'Sound on':'Sound off')+'</button><button data-x="b">Box score</button><button data-x="h">Controls</button><button data-x="q">Leave the game</button></div>';o.innerHTML=M;
  o.onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.x;if(x=='r')this.pause();else if(x=='s'){Snd.on=!Snd.on;Snd.set();b.textContent=Snd.on?'Sound on':'Sound off';this.app.st.snd=Snd.on;this.app.saveSt()}else if(x=='b')o.innerHTML=`<div class="box wide"><h2>Box score</h2><div class="sc">${this.boxHtml()}</div><button data-x="r" class="go">Back to the game</button></div>`;else if(x=='h')o.innerHTML=`<div class="box wide"><h2>Controls</h2><div class="sc">${HELP}</div><button data-x="r" class="go">Back to the game</button></div>`;else if(x=='q'){if(!b.sure){b.sure=1;b.textContent='Tap again to leave';return}this.leave()}}},
 leave(){this.N.send({k:'bye'});this.quit()},
 quit(){clearTimeout(this.ht);const N=this.N;setTimeout(()=>N.close(),500);this.ended=1;this.close();Lobby.N=Lobby.M=null;this.app.home();this.app.tmpL=null},
 // the other phone went quiet
 hold(on){if(this.ended)return;this.held=on;const o=$('#over');clearTimeout(this.ht);if(!on){if(o.classList.contains('gone')){o.className='';o.innerHTML='';this.menu=0}return}this.menu=0;o.className='on dim gone';o.innerHTML=`<div class="box"><h2>Waiting for ${esc(this.o.names[1])}</h2><p>The connection dropped. The game picks up right here if it comes back.</p><button data-x="q">Leave the game</button></div>`;o.onclick=e=>{if(e.target.closest('button'))this.quit()}},
 gone(){if(this.ended){const b=document.querySelector('#over [data-x=re]');if(b){b.disabled=true;b.textContent=this.o.names[1]+' left'}return}this.ended=1;this.shut();this.acts([]);$('#icons').innerHTML='';const o=$('#over');o.className='on dim';o.innerHTML=`<div class="box"><h2>${esc(this.o.names[1])} left</h2><p>The score was ${this.G.sc[this.me]} to ${this.G.sc[1-this.me]}.</p><button class="go">Continue</button></div>`;o.onclick=e=>{if(e.target.closest('button'))this.quit()}},
 rematch(b){b.textContent='Waiting for '+this.o.names[1];b.disabled=true;Lobby.re(true)},
 waiting(t){const c=$('#call');c.className='on';c.onclick=null;c.innerHTML=wait_(esc(t))},
 timeoutFor(t){const G=this.G;if(!G.to[t])return;G.to[t]--;if(this.ro)G.clk+=this.ro;this.ro=0;this.bug();this.ban('Timeout',TEAMS[G.t[t]].name,'',900)}
};
class HostMatch extends Match{
 // ---- telling the other phone
 msg(m){this.N.send(m)}
 sync(){const G=this.G,o={};for(const k of['sc','q','clk','pos','dn','tg','los','bx','to','pat','try2','over','hurry','koR','kp','_fd','qs','po'])o[k]=G[k];const X=this.arc;o.X=[X.st,X.wind,X.hy,X.run,X.fire,X.hold];return o}
 phase(m){this.pid=(this.pid||0)+1;m.id=this.pid;m.g=this.sync();this.lastM=m;this.msg(m)}
 // sounds made while a result is being shown play on both phones
 both(f){const S=Snd,p=S.play,s=S.say,N=this.N;S.play=function(...a){N.send({k:'snd',f:'play',a});return p.apply(S,a)};S.say=function(...a){N.send({k:'snd',f:'say',a});return s.apply(S,a)};try{return f()}finally{S.play=p;S.say=s}}
 bug(){super.bug();if(this.pid)this.msg({k:'g',g:this.sync()})}
 ban(...a){super.ban(...a);if(this.pid||a[1])this.msg({k:'ban',a})}
 stage(){super.stage();this.phase({k:'stage'})}
 arcShow(L){super.arcShow(L);this.msg({k:'arc',L})}
 hurtShow(h){super.hurtShow(h);const q=p=>p&&{fn:p.fn,ln:p.ln,pos:p.pos};this.msg({k:'hurt',h:{t:h.t,nm:h.nm,wk:h.wk,p:q(h.p),sub:q(h.sub)}})}
 // ---- flow
 ko(o){this.msg({k:'go'});this.both(()=>super.ko(o))}
 next(){const G=this.G;this.hint('');if(G.over){this.final();return}if(G.pat!=null){this.patMenu();return}const p=G.period();this.bug();if(p=='final'){this.final();return}if(p){super_next_period(this,p);return}if(G.kp){this.kickoff_();return}G.pre();this.ask()}
 next2(){this.G.pre();this.bug();this.ask()}
 // both coaches call a play at the same time
 ask(){const G=this.G;this.pk={};this.phase({k:'call'});this.hands_=1;G.pos==this.me?this.callO():this.callD();this.clockOn(30,()=>{if(!this.pk.o)this.pk.o={p:G.call().id,fl:false};if(!this.pk.d)this.pk.d={d:G.dcall().id};this.tryGo()})}
 clockOn(s,f){this.lim=s;this.limF=f}
 callO(){const s=this.stage;this.stage=()=>super.stage();try{super.callO()}finally{delete this.stage}}
 callD(){this.stage=()=>super.stage();try{super.callD()}finally{delete this.stage}}
 pickO(p){this.pk.o={p:p.id,fl:!!this.fl};this.tryGo()}
 pickDf(d){this.pk.d={d:d.id};this.tryGo()}
 pickK(k){this.shut();this.lim=null;this.pk={};this.kicker(k)}
 tryGo(){const k=this.pk;if(k.o&&k.d){this.lim=null;this.shut();this.pk={};this.fl=!!k.o.fl;this.line(PLAYS[k.o.p],DPLAYS[k.d.d]);return}const mine=this.G.pos==this.me?k.o:k.d;if(mine)this.waiting(`${this.o.names[1]} is picking a play`)}
 kickoff_(){this.G.kp=0;this.shut();this.kicker('ko')}
 kicker(kind){if((kind=='ko'?1-this.G.pos:this.G.pos)==this.me)this.userKick(kind);else{this.kickPlay(kind);this.shut();super.ban(`${esc(this.o.names[1])} ${KW[kind]}`,'','',1500);this.rk=kind}this.clockOn(20,()=>{if(this.mt){$('#meter').className='';$('#meter').innerHTML='';this.mt=null}this.rk=null;if(this.P&&this.P.kick&&this.P.ph=='pre')super.boot(kind,(rnd()-.5)*.5,.8)})}
 kickPlay(kind){const P=super.kickPlay(kind);this.phase({k:'kick',kind});return P}
 // the ball is up: both phones turn to the return
 startRet(K,kind){super.startRet(K,kind);const P=this.P;P.I[1-P.me_]=this.rin;for(const k of DO)this.rin[k]=0;this.phase({k:'ret',kind,rt:P.A.indexOf(P.rt),let:P.let?1:0})}
 flagAt(x,y){super.flagAt(x,y);this.msg({k:'flag',x,y})}
 deadFoul(F){this.msg({k:'aft'});this.both(()=>super.deadFoul(F))}
 askFlag(){const q=this.fq,x=this.flagTx();if(q.b==this.me){this.phase({k:'wait',t:`${this.o.names[0]} is deciding on the penalty`});this.flagUI(x)}else{this.phase({k:'fq',x});this.waiting(`${this.o.names[1]} is deciding on the penalty`)}this.clockOn(12,()=>this.flagPick(q.good))}
 flagPick(v){if(this.fq)this.msg({k:'shut'});this.both(()=>super.flagPick(v))}
 boot(...a){if(this.P&&this.P.kick&&this.P.ph=='pre'){this.lim=null;super.boot(...a)}}
 patMenu(){const G=this.G;$('#ban').className='';if(G.pat==this.me){this.phase({k:'wait',t:`${this.o.names[0]} is choosing one or two`});super.patMenu()}else{G.pos=G.pat;this.phase({k:'pat'});this.waiting(`${this.o.names[1]} is choosing one or two`)}this.clockOn(20,()=>this.pat(1))}
 pat(one){if(this.G.pat==null)return;this.lim=null;this.shut();if(one)this.kicker('xp');else{this.G.go2();this.next2()}}
 userKick(k){this.lim=null;super.userKick(k);if(!this.lim)this.clockOn(20,()=>{const m=$('#meter');m.className='';m.innerHTML='';this.mt=null;if(this.P&&this.P.kick&&this.P.ph=='pre')this.boot(k,0,.8)})}
 line(p,d){super.line(p,d);const P=this.P,G=this.G;P.I[1-P.me_]=this.rin;for(const k of DO)this.rin[k]=0;P.C=[P.qb,P.lb[P.lb.length>2?1:0]];this.sn=1e9;this.phase({k:'line',p:p.id,d:d.id,fl:!!this.fl,cut:!this.cutD,hard:P.hard});this.clockOn(20,()=>{this.canSnap=true;this.snap()})}
 snap(){const P=this.P;if(!P||P.ph!='pre'||P.kick)return;this.lim=null;super.snap();if(P.ph!='pre')this.msg({k:'snap',id:this.pid})}
 pickD(){const P=this.P;if(P&&P.ph=='pre')this.cyc(P);else super.pickD()}
 cyc(P){const L=[...P.lb,...P.sf,...P.dl,...P.cb];P.C[1]=L[(L.indexOf(P.C[1])+1)%L.length]}
 events(P){if(P.ev.length){const A=P.A,s=d=>{if(d instanceof Agent)return{$:A.indexOf(d)};if(d&&typeof d=='object'){const o={};for(const k in d)o[k]=s(d[k]);return o}return d};this.msg({k:'ev',id:this.pid,l:P.ev.map(([n,d])=>[n,s(d)])})}super.events(P)}
 after(){this.snapOut(true);this.msg({k:'aft'});this.both(()=>super.after());const c=this.V.cine;this.msg({k:'exc',v:this.V.exc,c:c&&c.a?{i:this.P.A.indexOf(c.a),cel:c.a.celK,a0:c.a0,w:c.w,r:c.r,h:c.h}:0});}
 kickDone(){this.snapOut(true);const o=this.kk.o;this.msg({k:'sig',s:o.ok&&this.kk.kind!='punt'?1:0});this.both(()=>super.kickDone())}
 final(){if(this.ended)return;this.lim=null;this.both(()=>super.final());this.phase({k:'final',st:this.G.st,ts:this.G.ts})}
 // ---- what the other phone asks for
 heard(m){const G=this.G,P=this.P,op=1-this.me,off=G.pos==op,int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
  if(m.k=='in'){const c=v=>Number.isFinite(v)?cl(v,-1,1):0;this.rin.mx=c(m.x);this.rin.my=c(m.y);this.rin.turbo=m.t?1:0}
  else if(m.k=='act'){if(!P||P.kick||!DO.includes(m.a))return;if(m.a=='sw'&&P.ph=='pre'){if(!off)this.cyc(P)}else this.rin[m.a]=1}
  else if(m.k=='skip'){const f=this.skip;if(f){this.skip=null;f()}}
  else if(m.k=='pick'){if(!this.pk||P||G.pat!=null||!this.lim)return;if(off&&m.kick){if((m.kick=='punt'||m.kick=='fg'&&G.fgD()<66)&&G.dn==4&&!G.try2)this.pickK(m.kick)}else if(off&&int(m.p,PLAYS.length)){this.pk.o={p:m.p,fl:!!m.fl};this.tryGo()}else if(!off&&int(m.d,DPLAYS.length)){this.pk.d={d:m.d};this.tryGo()}}
  else if(m.k=='relook'){if(off&&P&&!P.kick&&P.ph=='pre'&&int(m.p,PLAYS.length)){this.fl=!!m.fl;const c=P.C[1],s=c&&c.slot;this.relook(PLAYS[m.p]);const a=this.P.D.find(a=>a.slot==s);if(a)this.P.C[1]=a}}
  else if(m.k=='snap'){if(off)this.snap()}
  else if(m.k=='thr'){if(off&&P&&P.S&&P.S[m.s]&&P.S[m.s].rt)P.throwTo(P.S[m.s],!!m.l)}
  else if(m.k=='away'){if(off&&P&&P.away)P.away()}
  else if(m.k=='pow'){if(P&&!P.kick)P.arcUse(off?0:1,P.C[off?0:1])}
  else if(m.k=='to'){if(!P&&this.pk)this.timeoutFor(op)}
  else if(m.k=='hur'){if(off)G.hurry=!!m.v}
  else if(m.k=='pat'){if(G.pat==op&&this.lim)this.pat(m.one)}
  else if(m.k=='fpk'){if(this.fq&&this.fq.b==op&&this.lim!=null)this.flagPick(!!m.v)}
  else if(m.k=='boot'){if(this.rk&&Number.isFinite(m.a)&&Number.isFinite(m.p)){const k=this.rk;this.rk=null;this.boot(k,cl(m.a,-1,1),cl(m.p,0,1))}}}
 // the whole field, squeezed into one list of whole numbers
 snapOut(sure){const P=this.P;if(!P)return;const A=P.A,ix=a=>a?A.indexOf(a):-1,r=(v,k)=>Math.round((v||0)*k),L=[];for(const a of A){const c=a.act;L.push(r(a.x,100),r(a.y,100),r(a.vx,20),r(a.vy,20),r(a.h,100),(a.down?1:0)|(a.tb?2:0)|(a.stun>0?4:0)|(c&&c.over?8:0)|(c&&c.hold?16:0)|(c&&c.m?32:0)|(a.diving?64:0)|(a.cel?128:0)|(a.sw>0?256:0)|(a.wh>0?512:0)|(a.up?1024:0)|(c&&c.end=='front'?2048:0)|(c&&c.wrap?4096:0)|(a.air&&!a.air.b?8192:0)|(a.sws>0?16384:0),Math.max(0,ARMS.indexOf(a.arms)),c?Math.max(0,ACTS.indexOf(c.n)):0,c?r(Math.min(c.t,90),100):0,c?r(Math.min(c.T,99),100):0,ix(a.eng),ix(a.eng2),a.pw?PWS.indexOf(a.pw.k):0,r(a.z,100),r(a.rx,100),r(a.cz,100))}
  const b=P.ball,k=P.tk,B=[b.x,b.y,b.z,b.sx,b.sy,b.tx,b.ty,b.T,b.t,b.vz,b.z0,b.z1,b.h].map(v=>r(v,1000));const m={k:'s',id:this.pid,n:this.sq=(this.sq||0)+1,L,B,bs:b.st,br:ix(b.r),bc:ix(b.ca),bm:b.tum?1:0,ph:P.ph,t:r(P.t,1000),dt:r(P.deadT,1000),c:ix(P.car),md:P.mode||'',th:P.thrown?1:0,tg:ix(P.target),rt:P.kick?0:P.ret?1:0,C:P.C?[ix(P.C[0]),ix(P.C[1])]:[-1,-1],fz:P.frz>0?1:0,ft:P.frT,sl:this.slow>0?1:0,l0:r(this.live0,100),rk:P.res&&P.res.k||'',X:[this.arc.st.map(Math.round),this.arc.wind],h:this.arc.hold};
  if(k)m.tk=[ix(k.c),ix(k.d),ix(k.d2),k.ty,r(k.T,1000),r(k.t,1000),r(k.dn,1000),k.sty||'',ix(k.late)];if(P.kick&&P.kk)m.ka=P.kk.arms||'';sure?this.msg(m):this.N.fast(m)}
 frame(dt){if(this.held&&!this.ended){this.V.frame(0,true);return}super.frame(dt);if(this.ended)return;if(this.lim!=null){this.lim-=dt;const s=Math.ceil(this.lim);if(s<=10&&s!=this.limS){this.limS=s;if(s>0&&(this.pk&&!this.P))this.msg({k:'lim',s}),this.tickS(s)}if(this.lim<=0){const f=this.limF;this.lim=null;f()}}
  this.oT=(this.oT||0)+dt;const P=this.P;if(P&&this.oT>=(P.ph=='pre'?.12:.03)){this.oT=0;this.snapOut()}}
 tickS(s){const e=$('#call .foot')||$('#call .wt');if(!e)return;let c=e.querySelector('.lim');if(!c){c=el('<em class="lim"></em>');e.append(c)}c.textContent=s}
 resume(full){if(full)this.msg(this.startM);this.msg({k:'go'});if(this.lastM)this.msg({...this.lastM,g:this.sync()});if(this.P&&this.P.ph!='pre'&&!this.P.kick)this.msg({k:'snap',id:this.pid})}
}
function super_next_period(M,p){const G=M.G,t={q:`${ORD[G.q]} quarter`,half:'Halftime',ot:'Overtime'}[p];if(p=='half')M.both(()=>Snd.say('half'));M.ban(t,`${TEAMS[G.t[1]].ab} ${G.sc[1]}, ${TEAMS[G.t[0]].ab} ${G.sc[0]}`,'',2100);M.stage();M.V.cut=1;M.wait(2,()=>M.next())}
Object.assign(HostMatch.prototype,Vs);
// ---- the guest: same screens and drawing, no rules of its own
class GuestMatch extends Match{
 msg(m){this.N.send(m)}
 intro(){super.intro();const f=this.skip,b=$('#over .go');if(b){b.onclick=()=>this.skip&&this.skip();this.skip=()=>{this.skip=null;b.textContent='Starting';this.msg({k:'skip'})}}}
 begun(){if(this.on_)return;this.on_=1;this.skip=null;const o=$('#over');if(!this.held){o.className='';o.innerHTML=''}$('#bug').style.opacity=1;this.V.hero=null;this.V.cut=1}
 take(g){const X=this.arc;for(const k in g)if(k!='X')this.G[k]=g[k];if(g.X)[X.st,X.wind,X.hy,X.run,X.fire,X.hold]=g.X;this.bug()}
 clear(){this.shut();this.acts([]);$('#icons').innerHTML='';this.icl=[];this.mode='';this.live0=0;const m=$('#meter');m.className='';m.innerHTML='';this.mt=null;this.hint('')}
 heard(m){const V=this.V,G=this.G;if(m.g)this.take(m.g);const k=m.k;
  if(k=='s'){this.snapIn(m);return}
  if(k=='go')this.begun();else if(k=='ban')super.ban(...m.a);
  else if(k=='stage'){this.pid=m.id;this.begun();this.clear();this.P=null;super.stage();V.cut=1}
  else if(k=='call'){this.pid=m.id;this.begun();this.clear();this.P=null;this.G.pre();G.pos==this.me?this.callO():this.callD()}
  else if(k=='wait'){this.pid=m.id;this.waiting(m.t)}
  else if(k=='pat'){this.pid=m.id;this.clear();const c=$('#call');c.innerHTML='<div class="pan mini"><div class="tabs"><b>After the touchdown</b></div><div class="two"><button data-x="k" class="go">Kick for 1</button><button data-x="2">Go for 2</button></div></div>';c.className='on';c.onclick=e=>{const b=e.target.closest('button');if(!b)return;this.shut();this.msg({k:'pat',one:b.dataset.x=='k'})}}
  else if(k=='line'){this.pid=m.id;this.begun();this.shut();this.app.st_=0;this.fl=m.fl;this.cutD=!m.cut;this.icl=[];$('#icons').innerHTML='';this.P=null;this.live0=0;this.mode='';super.line(PLAYS[m.p],DPLAYS[m.d]);if(this.cutD)V.cut=0;this.cutD=0;const P=this.P;P.C=[P.qb,P.lb[P.lb.length>2?1:0]];this.sn=1e9;this.sq=0;this.got=0}
  else if(k=='snap'){if(m.id==this.pid)this.begin()}
  else if(k=='kick'){this.pid=m.id;this.begun();this.clear();this.sq=0;this.got=0;if((m.kind=='ko'?1-G.pos:G.pos)==this.me)this.userKick(m.kind);else{this.kickPlay(m.kind);super.ban(`${esc(this.o.names[1])} ${KW[m.kind]}`,'','',1500)}}
  else if(k=='ret'){this.pid=m.id;this.begun();this.shut();let K=this.P;if(!K||!K.kick||K.kind!=m.kind)K=this.mkKick(m.kind,1-G.pos);if(K.ball.st!='air')Object.assign(K.ball,{st:'air',sx:0,sy:35,tx:0,ty:90,T:4,t:1,z0:0,vz:20});this.sq=0;this.got=0;super.startRet(K,m.kind);const P=this.P;P.rt=P.ball.r=P.A[m.rt];P.let=m.let;P.C[0]=P.rt}
  else if(k=='flag')this.flagAt(m.x,m.y);else if(k=='shut')this.shut();
  else if(k=='fq'){this.pid=m.id;this.flagUI(m.x)}
  else if(k=='ev'){const P=this.P;if(!P||m.id!=this.pid)return;const s=d=>d&&typeof d=='object'?'$'in d?P.A[d.$]:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,s(v)])):d;P.ev=m.l.map(([n,d])=>[n,s(d)]).filter(([n,d])=>!(d&&d.a===undefined&&(n=='thud'||n=='pow')));super.events(P)}
  else if(k=='aft'){this.acts([]);$('#icons').innerHTML='';this.icl=[];this.mode='';this.ovr=1}
  else if(k=='snd'){if(m.f=='play'||m.f=='say')Snd[m.f](...m.a)}
  else if(k=='exc'){V.exc=m.v;const P=this.P,a=m.c&&P&&P.A[m.c.i];if(a&&a.an&&a.an.p){a.cel=1;a.celK=m.c.cel;a.stun=0;V.cine={a,t:0,a0:m.c.a0,w:m.c.w,r:V.asp<.85?5:4.4,h:m.c.h};const[x,z]=W2(a.x,a.y);for(let i=0;i<4;i++)V.puff(x+(rnd()-.5)*8,6+rnd()*3,z+(rnd()-.5)*8,20,['#ffffff','#ffd34d'],2.5,1,3.4)}}
  else if(k=='sig'){for(const r of V.refs)r.sig=m.s?'armsup':null}
  else if(k=='arc')this.arcShow(m.L);else if(k=='hurt')this.hurtShow(m.h);
  else if(k=='lim')HostMatch.prototype.tickS.call(this,m.s);
  else if(k=='final'){this.clear();this.P=null;G.st=m.st;G.ts=m.ts;super.final()}}
 // ---- choices go to the host
 pickO(p){this.msg({k:'pick',p:p.id,fl:!!this.fl});this.waiting(`${this.o.names[1]} is picking a play`)}
 pickDf(d){this.msg({k:'pick',d:d.id});this.waiting(`${this.o.names[1]} is picking a play`)}
 pickK(k){this.msg({k:'pick',kick:k});this.waiting('Lining up')}
 timeout(){this.msg({k:'to'})}
 relook(p){this.msg({k:'relook',p:p.id,fl:!!this.fl})}
 snap(){this.msg({k:'snap'})}
 preFoul(){return null}
 flagSay(v){this.msg({k:'fpk',v:v?1:0})}
 begin(){const P=this.P;if(P&&P.ph=='pre'&&!P.kick){super.snap();P.ev=[]}}
 thr(a,l){const P=this.P;if(P.car!=P.qb||P.thrown)return false;this.msg({k:'thr',s:a.slot,l:l?1:0});return true}
 away(){this.msg({k:'away'})}
 pickD(){this.msg({k:'act',a:'sw'})}
 boot(kind,aim,pow){this.msg({k:'boot',a:aim,p:pow})}
 arcFireUp(){const P=this.P;if(P&&!P.kick&&P.ph=='live')this.msg({k:'pow'})}
 simEnd(){}
 // ---- drawing what the host reports
 snapIn(m){const P=this.P;if(!P||m.id!=this.pid||m.n<=this.sq||!Array.isArray(m.L)||m.L.length!=P.A.length*16)return;this.sq=m.n;const A=P.A,L=m.L,at=i=>i>=0?A[i]:null,now=performance.now();if(P.ph=='pre'&&m.ph!='pre'){if(P.kick){P.ph=m.ph;for(const a of A)a.st=a==P.hd?'st3':null}else this.begin()}
  P.ph=m.ph;P.t=m.t/1000;P.deadT=m.dt/1000;P.mode=m.md;P.thrown=!!m.th;P.target=at(m.tg);P.ret=m.rt;P.car=at(m.c);if(P.C)P.C=[at(m.C[0]),at(m.C[1])];P.frz=m.fz;P.frT=m.ft;this.gsl=m.sl;P.res=m.rk?{k:m.rk}:null;[this.arc.st,this.arc.wind]=m.X;this.arc.hold=m.h;if(P.ph=='live')this.live0=m.l0/100;
  const first=!this.got;this.got=now;
  A.forEach((a,i)=>{const o=i*16,f=L[o+5];a.nx=L[o]/100;a.ny=L[o+1]/100;a.vx=L[o+2]/20;a.vy=L[o+3]/20;a.nh=L[o+4]/100;if(first){a.x=a.nx;a.y=a.ny;a.h=a.nh}a.down=f&1;a.tb=f&2;a.stun=f&4?1:0;a.diving=f&64;a.cel=f&128?1:0;a.sw=f&256?Math.max(a.sw||0,a.sw>0?a.sw:.5):0;a.wh=f&512?(a.wh>0?a.wh:.6):0;a.up=f&1024?1:0;a.air=f&8192?{b:0}:null;a.sws=f&16384?1:-1;a.arms=ARMS[L[o+6]]||'';
   const n=ACTS[L[o+7]],t=L[o+8]/100;if(!n)a.act=null;else{let c=a.act;if(!c||c.n!=n||t<c.t-.2)c=a.act={n,t};else c.t+=cl(t-c.t,-.05,.05);if(Math.abs(t-c.t)>.3)c.t=t;c.T=L[o+9]/100||.5;c.over=!!(f&8);c.hold=!!(f&16);c.m=!!(f&32);c.end=f&2048?'front':'back';c.wrap=!!(f&4096)}
   a.eng=at(L[o+10]);a.eng2=at(L[o+11]);const w=PWS[L[o+12]];a.pw=w?{k:w,T:2}:null;a.nz=L[o+13]/100;const rx=L[o+14]/100;if(a.rx==null||Math.abs(rx-a.rx)>2.2)a.rx=rx;a.nrx=rx;a.cz=L[o+15]/100});
  if(P.kick&&P.kk)P.kk.arms=m.ka||'';const B=m.B.map(v=>v/1000),b=P.ball,was=b.st;b.st=m.bs;b.r=at(m.br);b.ca=at(m.bc);b.tum=!!m.bm;[b.nx,b.ny,b.nz,b.sx,b.sy,b.tx,b.ty,b.T]=B;b.vz=B[9];b.z0=B[10];b.z1=B[11];b.h=B[12];if(was!=b.st||Math.abs(b.t-B[8])>.25||b.t==null)b.t=B[8];else b.t+=(B[8]-b.t)*.3;if(was!=b.st){b.x=b.nx;b.y=b.ny;b.z=b.nz}
  if(m.tk){const k=P.tk||(P.tk={}),q=m.tk;k.c=at(q[0]);k.d=at(q[1]);k.d2=at(q[2]);k.ty=q[3];k.T=q[4]/1000;k.t=q[5]/1000;k.dn=q[6]/1000;k.sty=q[7];k.late=at(q[8])}else P.tk=null}
 // between reports everyone keeps moving the way they were going; your own man also answers your thumb early
 glide(dt){const P=this.P,A=P.A,live=P.ph=='live',age=(performance.now()-this.got)/1000,go=age<.35,s=this.gsl?.35:1,lag=cl(this.N.rtt/2+.015,0,.1),k=1-Math.exp(-dt*15),me=P.C&&P.C[P.me_],I=this.inp;P.t+=dt*s;if(P.ph=='dead')P.deadT+=dt*s;if(P.tk)P.tk.t+=dt*s;
  for(const a of A){if(a.nx==null)continue;if(a.act&&!a.act.hold||a.act&&a.act.t<3)a.act.t+=dt*s;if(go){a.nx+=a.vx*dt*s;a.ny+=a.vy*dt*s}let tx=a.nx+(live?a.vx*lag:0),ty=a.ny+(live?a.vy*lag:0);
   if(live&&go&&a==me&&!a.eng&&!a.down&&!(a.stun>0)){const l=hyp(I.mx,I.my);if(l>.12){const L2=cl(this.N.rtt+.03,0,.2),sp=a.top*Math.min(1,l*1.1);let ex=I.mx/l*sp-a.vx,ey=I.my/l*sp-a.vy;const e=hyp(ex,ey),m=Math.min(1,11*L2/(e||1));tx+=ex*m*L2*.6;ty+=ey*m*L2*.6}}
   const dx=tx-a.x,dy=ty-a.y;if(hyp(dx,dy)>3){a.x=tx;a.y=ty}else{a.x+=dx*k+(go?a.vx*dt*s*(1-k):0);a.y+=dy*k+(go?a.vy*dt*s*(1-k):0)}const d=((a.nh-a.h+Math.PI*5)%(Math.PI*2))-Math.PI;a.h+=d*(1-Math.exp(-dt*18));const z=1-Math.exp(-dt*28);a.z=(a.z||0)+((a.nz||0)-(a.z||0))*z;a.rx=(a.rx||0)+((a.nrx||0)-(a.rx||0))*z}
  const b=P.ball;if(b.st=='air'&&b.T>0){b.t+=dt*s;const u=Math.min(P.ph=='dead'?9:1,b.t/b.T);b.x=b.sx+(b.tx-b.sx)*u;b.y=b.sy+(b.ty-b.sy)*u;b.z=Math.max(.1,b.z0+b.vz*b.t-G*b.t*b.t/2);b.spin=(b.spin||0)+dt*40}else if(P.car&&b.st=='held'){b.x=P.car.x;b.y=P.car.y;b.z=1.1}else if(b.nx!=null){const q=1-Math.exp(-dt*25);b.x+=(b.nx-b.x)*q;b.y+=(b.ny-b.y)*q;b.z+=(b.nz-b.z)*q}}
 frame(dt){if(this.held&&!this.ended){this.V.frame(0,true);return}this.kbd();const P=this.P,I=this.inp;
  if(P&&!P.kick)for(const a of DO)if(I[a]){I[a]=0;if(P.ph=='live')this.msg({k:'act',a})}
  this.iT=(this.iT||0)+dt;const q=[I.mx,I.my].map(v=>Math.round(v*50)/50),t=I.turbo?1:0,key=q+'|'+t;if(P&&(key!=this.iK&&this.iT>.03||this.iT>.15)){this.iT=0;this.iK=key;this.N.fast({k:'in',x:q[0],y:q[1],t})}
  const sl=this.slow>0;if(sl)this.slow-=dt;if(P){if(this.got)this.glide(dt);if(P.ph=='live'&&!P.kick){this.live0+=dt;this.ctx(P)}}
  this.arcTick();this.V.frame(dt*(this.gsl&&P?.35:1));if(P&&!P.kick&&P.human=='off')this.icPos();if(P&&P.ph=='live')this.clock(dt);Snd.tick(dt,this.V.exc||.2)}
}
Object.assign(GuestMatch.prototype,Vs);GuestMatch.prototype.timeout=function(){this.msg({k:'to'})};
// ---- getting two people into one game
const Lobby={N:null,
 open(code){this.stop();const st=App.st;App.solid=0;const o=this.o=App.ui(`<div class="lob"><header><button data-x="b" class="bk">Back</button><h2>Play a friend</h2></header><div class="lb" id="lb"></div></div>`,'title');o.onclick=e=>{const b=e.target.closest('button');if(b)this.tap(b)};if(!Net.ok()){this.say(`<p>Two phones can only connect from the LBRL site. Open the game there and choose Play a friend.</p><p><a class="go" href="${SITE}" target="_blank" rel="noopener">Open it on the LBRL site</a></p>`);return}
  this.say(`<label class="fld">Your name<input id="lbn" maxlength="14" autocomplete="nickname" value="${esc(st.nick||'')}" placeholder="Name your friend will see"></label><div class="lj"><div><h3>Start a game</h3><p>You get a code and a link to send.</p><button class="go" data-x="host">Get a code</button></div><div><h3>Join a game</h3><p>Type the code your friend sent.</p><span class="cd"><input id="lbc" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCDE" aria-label="Game code" value="${esc(code||'')}"><button data-x="join" class="${code?'go':''}">Join</button></span></div></div><p class="note" id="lbs" role="status"></p>`)},
 say(h){const l=$('#lb');if(l)l.innerHTML=h},
 stat(t){const s=$('#lbs');if(s)s.textContent=t},
 stop(){if(this.N){this.N.close();this.N=null}this.M=null},
 name(){const i=$('#lbn'),n=String(i&&i.value||App.st.nick||'').replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,14);App.st.nick=n;App.saveSt();return n||'Player'},
 link(){return location.origin+location.pathname+'?join='+this.N.code},
 async tap(b){const x=b.dataset.x,S=this.S;
  if(x=='b'){if(this.N)this.N.send({k:'bye'});const N=this.N;this.N=null;setTimeout(()=>N&&N.close(),300);App.title();return}
  if(x=='host'||x=='join'){const n=this.name();if(x=='join'&&!Net.clean($('#lbc').value)){this.stat('The code is five letters and numbers.');return}this.begin(x,n,x=='join'&&Net.clean($('#lbc').value))}
  else if(x=='share'){const u=this.link(),t={title:'Fourth & Legacy',text:`Play me in Fourth & Legacy. Code ${this.N.code}`,url:u};if(navigator.share){try{await navigator.share(t);return}catch(e){if(e.name=='AbortError')return}}try{await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch(e){this.stat(u)}}
  else if(b.dataset.t!=null&&S){S.me={team:+b.dataset.t,slot:b.dataset.f!=null?+b.dataset.f:-1};S.rd=0;this.tell();this.setup()}
  else if(x=='opt'&&S){S.opt[b.dataset.o]=+b.dataset.v;App.st.vs=S.opt;App.saveSt();S.rd=S.ord=0;this.tell();this.setup()}
  else if(x=='rdy'&&S){if(S.op&&S.op.team==S.me.team)return;S.rd=S.rd?0:1;this.tell();this.setup();this.maybe()}},
 begin(role,name,code){const N=this.N=new Net;this.S={role,name,on:'',me:{team:App.L?App.L.me:ri(0,31),slot:App.L?Saves.m.cur:-1},op:null,rd:0,ord:0,opt:{ql:120,arc:1,hits:1,hurt:1,pen:1,...(App.st.vs||{})}};
  N.on={code:c=>this.say(`<div class="inv"><p>Send your friend this code or the link.</p><div class="code">${c}</div><button class="go" data-x="share">Send the link</button><p class="note" id="lbs" role="status">Waiting for your friend to join. Keep this page open.</p></div>`),
   fail:t=>{if(this.M){this.M.gone();return}this.N=null;App.toast(t);this.open(code||'')},open:()=>{N.send({k:'hi',name,in:!!this.M});if(this.M)return;if(role=='join'){this.tell();this.setup()}},
   quiet:q=>{if(this.M)this.M.hold(q);else this.stat(q?'The connection dropped. Trying to get it back.':'')},msg:m=>this.heard(m)};
  if(role=='host'){this.say('<div class="inv"><p id="lbs" role="status">Getting a code</p></div>');N.host()}else{this.say('<div class="inv"><p id="lbs" role="status">Connecting to your friend</p></div>');N.join(code)}},
 tell(){const S=this.S,N=this.N;if(!N)return;const m={k:'set',team:S.me.team,slot:S.me.slot>=0?1:0,rd:S.rd,ov:this.rate(S.me)};if(S.role=='host')m.opt=S.opt;if(S.rd)m.ros=this.roster(S.me);N.send(m)},
 // the club everyone gets, or your own franchise's current roster
 roster(c){if(c.slot<0)return null;try{const L=JSON.parse(Saves.raw(c.slot)),t=L.me;return{p:Object.values(L.P).filter(p=>p.team==t).map(p=>({fn:p.fn,ln:p.ln,pos:p.pos,age:p.age,r:p.r,num:p.num,tone:p.tone,dev:p.dev,id:p.id,inj:p.inj||0})),dc:L.T[t].dc}}catch(e){return null}},
 rate(c){try{return c.slot<0?0:League.load(JSON.parse(Saves.raw(c.slot))).rate(c.team).ovr}catch(e){return 0}},
 heard(m){const S=this.S,M=this.M;if(!S)return;
  if(m.k=='hi'){S.on=String(m.name||'').replace(/[<>&"]/g,'').slice(0,14)||'Your friend';if(S.on==S.name)S.on+=' 2';if(M){if(S.role=='host'&&!M.ended)M.resume(!m.in)}else{this.tell();this.setup()}}
  else if(m.k=='bye'){if(M)M.gone();else{App.toast(`${S.on||'Your friend'} left.`);this.open()}}
  else if(m.k=='hid'){if(M)M.hold(!!m.v)}
  else if(m.k=='set'){if(!(m.team>=0&&m.team<32))return;S.op={team:m.team|0,slot:m.slot,ov:m.ov|0};S.ord=m.rd?1:0;S.oros=m.ros||null;if(S.role=='join'&&m.opt){const o=m.opt;S.opt={ql:[90,120,180,300].includes(o.ql)?o.ql:120,arc:o.arc?1:0,hits:o.hits?1:0,hurt:o.hurt?1:0,pen:o.pen?1:0};}if(!M){this.setup();this.maybe()}}
  else if(m.k=='start'){if(S.role=='join')this.play(m)}
  else if(m.k=='re'){S.ore=1;this.re()}
  else if(M)M.heard(m)},
 setup(){const S=this.S;if(!S||this.M)return;const w=S.role=='host',fr=Saves.all().filter(Boolean),bt=(t,f)=>`<button data-t="${t}" ${f?`data-f="${f.i}"`:''} class="tb ${t==S.me.team&&(f?f.i:-1)==S.me.slot?'on':''}" style="--c:${TEAMS[t].c1}" aria-label="${f?esc(f.name)+', your franchise':TEAMS[t].city+' '+TEAMS[t].name}">${lg(t,46)}<span>${f?esc(f.name):TEAMS[t].name}</span></button>`;
  const og=$('#lb .tg'),sc=og?og.scrollTop:0,same=S.op&&S.op.team==S.me.team,side=(c,n,r,ov)=>`<div style="--c:${c?TEAMS[c.team].c1:'#222a37'}">${c?lg(c.team,54):''}<b>${esc(n)}</b><span>${c?TEAMS[c.team].name+(c.slot>0||c.slot===0||c===S.me&&c.slot>=0?' franchise':''):'Choosing'}</span><em class="${r?'ok':''}">${r?'Ready':'Picking'}</em></div>`;const op=S.op&&{team:S.op.team,slot:S.op.slot?1:-1};
  const sg=(o,l)=>`<span class="seg">${l.map(([v,n])=>`<button data-x="opt" data-o="${o}" data-v="${v}" class="${S.opt[o]==v?'on':''}" ${w?'':'disabled'}>${n}</button>`).join('')}</span>`;
  this.say(`<div class="ls"><div class="tg">${fr.length?`<h3>Your franchises</h3><div class="tl">${fr.map(f=>bt(f.me,f)).join('')}</div>`:''}<h3>Clubs</h3><div class="tl">${TEAMS.map(t=>bt(t.i)).join('')}</div></div><div class="lr_"><div class="vss">${side(S.me,S.name,S.rd)}${side(op,S.on||'Your friend',S.ord)}</div><label>Quarter length${sg('ql',[[90,'1.5m'],[120,'2m'],[180,'3m'],[300,'5m']])}</label><div class="tog">${[['arc','Boosts'],['hits','Big hits'],['hurt','Injuries'],['pen','Penalties']].map(([o,n])=>`<button data-x="opt" data-o="${o}" data-v="${S.opt[o]?0:1}" aria-pressed="${!!S.opt[o]}" ${w?'':'disabled'}>${n}<b>${S.opt[o]?'On':'Off'}</b></button>`).join('')}</div>${w?'':`<p class="note">${esc(S.on||'Your friend')} sets these.</p>`}<p class="note" id="lbs" role="status">${same?'You both have the same club. One of you pick another.':S.rd&&!S.ord?`Waiting for ${esc(S.on||'your friend')}`:''}</p><button class="go" data-x="rdy" ${same||!S.op?'disabled':''}>${S.rd?'Not ready':'Ready'}</button></div></div>`);const t=$('#lb .tg');if(t)t.scrollTop=sc},
 maybe(){const S=this.S;if(S.role!='host'||!S.rd||!S.ord||!S.op||S.op.team==S.me.team||this.M)return;this.start()},
 // the host builds both teams and sends them over, so both phones have the same 100 players
 start(){const S=this.S,hh=S.home=S.home==null?rnd()<.5:!S.home,L=League.make(0,S.opt.ql),put=(t,r,base)=>{if(!r||!Array.isArray(r.p))return;const ps=r.p.filter(p=>p&&POS[p.pos]&&p.r).slice(0,70),n={};for(const p of ps)n[p.pos]=(n[p.pos]||0)+1;for(const k in POS)if((n[k]||0)<Math.min(POS[k].st,3))return;for(const id in L.P)if(L.P[id].team==t)delete L.P[id];const mp={};ps.forEach((p,i)=>{const id=base+i;mp[p.id]=id;const q={r:{}};for(const a of AT)q.r[a]=cl(+p.r[a]||50,30,99);const str=v=>String(v||'').replace(/[<>&"]/g,'').slice(0,18);L.P[id]={id,fn:str(p.fn)||'A',ln:str(p.ln)||'Player',pos:p.pos,age:cl(p.age|0,20,45),r:q.r,num:cl(p.num|0,0,99),tone:cl(+p.tone||.5,0,1),dev:cl(p.dev|0,0,3),team:t,inj:p.inj>0?1:0,st:{gp:0},yrs:1,sal:10,xp:0,up:0,pot:70,exp:1}});const dc={};if(r.dc&&typeof r.dc=='object')for(const k in POS)if(Array.isArray(r.dc[k]))dc[k]=r.dc[k].map(i=>mp[i]).filter(Boolean);L.T[t].dc=dc};
  put(S.me.team,this.roster(S.me),100000);put(S.op.team,S.oros,200000);const h=hh?S.me.team:S.op.team,a=hh?S.op.team:S.me.team,slim=t=>Object.values(L.P).filter(p=>p.team==t).map(p=>({id:p.id,fn:p.fn,ln:p.ln,pos:p.pos,age:p.age,r:p.r,num:p.num,tone:p.tone,dev:p.dev,team:t,inj:p.inj,st:{gp:0}}));
  const m={k:'start',h,a,mood:pickR(['night','dusk','day']),opt:S.opt,ps:[slim(h),slim(a)],dc:[L.T[h].dc,L.T[a].dc],host:hh?0:1};this.N.send(m);this.play(m,L)},
 play(m,L){const S=this.S,w=S.role=='host',N=this.N;S.rd=S.ord=S.re=S.ore=0;if(!w){L=League.make(0,m.opt.ql);const t=[m.h,m.a];if(!t.every(x=>x>=0&&x<32))return;for(const id in L.P)if(t.includes(L.P[id].team))delete L.P[id];const cln=p=>{for(const k of['fn','ln'])p[k]=String(p[k]).replace(/[<>&"]/g,'');return p};m.ps.flat().forEach(p=>{if(POS[p.pos])L.P[p.id|0]=cln(p)});t.forEach((x,i)=>L.T[x].dc=m.dc[i]||{});S.opt=m.opt}
  L.diff=1;L.ql=m.opt.ql;const side=w?m.host:1-m.host;L.me=side?m.a:m.h;L.ph='season';if(this.M){this.M.ended=1;this.M.close()}else if(App.L!==App.tmpL||!App.tmpL)App.exL=App.L;App.L=App.tmpL=L;App.hide();document.querySelectorAll('#sheet').forEach(e=>e.remove());
  const o={ex:1,side,ql:m.opt.ql,mood:m.mood,names:[S.name,S.on||'Your friend'],setup:M=>{M.N=N;M.arc.on=!!m.opt.arc;M.G.live=true;M.bon=0;M.rin={mx:0,my:0};M.startM=m;M.opt=m.opt}};this.M=App.M=new(w?HostMatch:GuestMatch)(App,{h:m.h,a:m.a},o)},
 re(mine){const S=this.S;if(mine){S.re=1;this.N.send({k:'re'})}else if(this.M){const b=document.querySelector('#over [data-x=re]');if(b&&!S.re)b.textContent=`${S.on} wants a rematch`}if(S.role=='host'&&S.re&&S.ore)this.start()}
};
document.addEventListener('visibilitychange',()=>{if(Lobby.M&&Lobby.N)Lobby.N.send({k:'hid',v:document.hidden})});
Lobby.invite=function(){const q=new URLSearchParams(location.search).get('join');if(q){history.replaceState(null,'',location.pathname);Lobby.open(Net.clean(q))}};
