'use strict';
// ---- Penalties: who fouled, what it costs, and the choice to take it or leave it.
// side o = offence, d = defence. tack: added to the end of the play. first: automatic first down. spot: marked where it happened.
const FOUL={fs:['False start','o',5],os:['Offside','d',5],hold:['Holding','o',10],opi:['Offensive pass interference','o',10],dpi:['Pass interference','d',0,{spot:1,first:1}],hands:['Illegal use of hands','d',5,{first:1}],face:['Facemask','d',15,{tack:1,first:1}],rough:['Roughing the passer','d',15,{tack:1,first:1}],late:['Late hit','d',15,{tack:1,first:1}]};
const mkF=k=>{const[nm,side,yd,x]=FOUL[k];return{k,nm,side,yd,...x}};
Object.assign(Game.prototype,{
 pen(t,n){const T=this.ts[t];T.pn=(T.pn||0)+1;T.pnY=(T.pnY||0)+Math.round(n)},
 // where the ball and the chains would be if the foul were taken
 marked(F){const L=this.los,l0=this.los0();let los,n;if(F.side=='d'){if(F.spot!=null){los=cl(F.spotY,L+1,99);n=los-L}else{n=Math.min(F.yd,(100-L)/2);los=L+n}const f=F.first||los>=l0-.01;return{los,n,dn:f?1:this.dn,tg:f?Math.min(10,100-los):l0-los}}
  n=Math.min(F.yd,L/2);los=L-n;return{los,n,dn:this.dn,tg:l0-los}},
 // where they would be if it were not
 stands(R){if(R.td)return{td:1};if(R.turn)return{to:1,los:R.dt?0:R.spot};if(R.safety)return{sf:1};const los=cl(R.spot,.6,99.4);if(R.first||los>=this.los0())return{los,dn:1,tg:Math.min(10,100-los)};return this.dn>3?{to:1,los}:{los,dn:this.dn+1,tg:this.los0()-los}},
 take(F){const m=this.marked(F),o=this.pos;this.pen(F.side=='o'?o:1-o,m.n);this.los=m.los;this.dn=m.dn;this.tg=m.tg;this.bx=0;return m},
 tackOn(F){const o=this.pos,n=Math.min(F.yd,(100-this.los)/2);this.pen(1-o,n);this.los+=n;this.dn=1;this.tg=Math.min(10,100-this.los);return n}
});
// rough points a situation is worth to the side with the ball
const worth=s=>s.td?7:s.sf?-3:s.to?-((100-s.los)-15)*.055-.4:(s.los-15)*.055+1-[0,0,.5,1.4,3][s.dn]-s.tg*.05*s.dn;
const sit=s=>s.td?'Touchdown':s.sf?'Safety':s.to?'Turnover':`${ORD[s.dn]} & ${s.los+s.tg>=99.5?'Goal':Math.max(1,Math.round(s.tg))}, ${ytx(s.los)}`;
Object.assign(Match.prototype,{
 flagAt(x,y){this.V.flag(x,y)},
 preFoul(){const G=this.G;if(!this.pens()||G.try2)return null;const r=rnd();return r<.007?mkF('fs'):r<.015?mkF('os'):null},
 // before the ball is even snapped: five yards, same down
 deadFoul(F){const G=this.G,o=G.pos,P=this.P,t=F.side=='o'?o:1-o;this.canSnap=false;this.sn=1e9;this.lim=null;this.acts([]);$('#icons').innerHTML='';this.icl=[];this.hint('');this.V.clearRoutes();const A=G.take(F);this.flagAt((rnd()-.5)*6,P.los+(t==o?-1.5:1.5));Snd.play('whistle',.5);Snd.say(pickR(['flag','flag2']),.15);this.ban('Flag: '+F.nm.toLowerCase(),`${TEAMS[G.t[t]].name}, 5 yards. ${sit(A)}`,'fl',2100);this.bug();const go=()=>{this.skip=null;this.tm=null;this.P=null;this.V.cut=1;$('#ban').className='';this.next()};this.wait(2.1,go)},
 // was there a foul on the play that just ended?
 playFoul(P,R){if(!this.pens()||this.G.try2||P.kind)return null;const q=[];const add=(k,p)=>{if(rnd()<p)q.push(mkF(k))},end=!R.turn&&!R.td&&!R.safety;
  if(P.tk&&P.tk.late&&end)add('late',.22);if(R.pass&&R.why!='away'&&!R.int&&R.air>4&&R.k=='inc')add('dpi',R.why=='swat'?.07:.03);
  if(R.run||R.scr)add('hold',.02);else if(R.pass)add('hold',.021);if(R.pass)add('hands',.006);if(R.comp&&R.yds>8)add('opi',.012);if(R.pass&&end)add('rough',.008);if(R.by&&R.k=='tackle'&&end)add('face',.009);
  if(!q.length)return null;const F=q[0];if(F.spot)F.spotY=cl(P.ball.ty||P.los+R.air,P.los+1,99);return F},
 // the flag is down: work out both outcomes and ask whoever was wronged
 flagged(F){const P=this.P,R=P.res,G=this.G,o=G.pos,t=F.side=='o'?o:1-o,b=1-t,c=P.car||P.ball;this.flagAt(cl((F.spot?P.ball.tx||0:F.side=='o'&&F.k=='hold'?(rnd()-.5)*8:c.x)+1.2,-25,25),F.spot?F.spotY:F.k=='hold'?P.los+rnd()*2:Math.min(c.y,99));Snd.play('whistle',.4);Snd.say(pickR(['flag','flag2']),.2);this.acts([]);$('#icons').innerHTML='';this.icl=[];
  if(F.tack){this.tack=F;this.nof=1;this.after();return}
  const A=G.marked(F),D=G.stands(R),s=b==o?1:-1,good=(worth(A)-worth(D))*s>0;this.fq={F,A,D,b,good};this.ban('Flag: '+F.nm.toLowerCase(),TEAMS[G.t[t]].name,'fl',1500);this.wait(1.3,()=>this.askFlag())},
 askFlag(){const{F,A,D,b,good}=this.fq;if(b!=this.me){this.flagPick(good);return}this.flagUI(this.flagTx())},
 flagTx(){const{F,A,D,b}=this.fq;return{t:`${F.nm}, ${TEAMS[this.G.t[1-b]].name}`,a:sit(A),d:sit(D),b}},
 flagUI(x){$('#ban').className='';const c=$('#call');c.innerHTML=`<div class="pan mini"><div class="tabs"><b>${x.t}</b></div><div class="two"><button data-x="1" class="go">Accept<small>${x.a}</small></button><button data-x="0">Decline<small>${x.d}</small></button></div></div>`;c.className='on';c.onclick=e=>{const b=e.target.closest('button');if(!b)return;this.shut();this.flagSay(b.dataset.x=='1')}},
 flagSay(v){this.flagPick(v)},
 flagPick(v){const q=this.fq;if(!q)return;this.fq=null;this.lim=null;this.shut();const G=this.G,{F,b}=q;if(!v){this.nof=1;this.flagNo=1;this.after();return}
  G.tick(Math.min(this.live0||4,8));const m=G.take(F);this.arc.rest();this.ban(`${F.nm}, ${Math.round(m.n)} yards`,sit(m),'fl',1900);this.bug();const go=()=>{this.skip=null;this.tm=null;this.done=0;this.P=null;this.V.cine=null;this.V.cut=1;$('#ban').className='';this.next()};this.wait(1.8,go);setTimeout(()=>{if(this.done)this.skip=go},350)}
});
// ---- the flag itself: thrown in from the side, flutters down, stays where it lies
Object.assign(View.prototype,{
 flag(x,y){let f=this.flg;if(!f){const g=new THREE.PlaneGeometry(.62,.46,5,3);f=this.flg=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd21a,side:2}));this.S.add(f);f.b=g.attributes.position.array.slice()}const[a,b]=W2(x,y),s=a>0?1:-1;Object.assign(f,{t0:0,to:[a,b],fr:[a+s*7,b-3]});f.visible=true},
 flagStep(dt){const f=this.flg;if(!f||!f.visible)return;f.t0+=dt;const u=Math.min(1,f.t0/.85),p=f.geometry.attributes.position,k=1-u;for(let i=0;i<p.count;i++)p.array[i*3+2]=Math.sin(f.b[i*3]*9+f.t0*22*k+i)*(.05+.09*k);p.needsUpdate=true;f.position.set(f.fr[0]+(f.to[0]-f.fr[0])*u,Math.max(.09,1.5+u*3.6-u*u*5.05),f.fr[1]+(f.to[1]-f.fr[1])*u);f.rotation.set(-Math.PI/2+k*4,k*5,f.to[0])}
});
