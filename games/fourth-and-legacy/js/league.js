'use strict';
// ---- Franchise: players, contracts, schedule, standings, draft, free agency, trades, and the quick simulator.
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pickR=a=>a[Math.floor(Math.random()*a.length)],nrm=()=>(rnd()+rnd()+rnd()+rnd()+rnd()+rnd()-3)*1.42,sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const DEV=['Steady','Rising','Star','Elite'],CAP0=2300,WEEKS=17,ROUNDS=5,RMAX=46; // money in $0.1M
const ovr=p=>{const w=POS[p.pos].w;let s=0;for(const k in w)s+=w[k]*p.r[k];return Math.round(s)};
const money=v=>'$'+(v>=1000?(v/10).toFixed(0):(v/10).toFixed(1))+'M';
const market=(o,pos,age)=>{const P=POS[pos];const x=Math.max(0,o-61);return Math.round((8+x*x*.25*P.val)*(age>P.end?.62:age>P.end-2?.85:1))};
const STZ=()=>({gp:0});
const UP={QB:[['Cannon arm',{thp:2}],['Precision',{tha:2}],['Field general',{awr:2,tha:1}],['Scrambler',{spd:2,agi:2}]],HB:[['Home run speed',{spd:2,agi:1}],['Power back',{btk:2,str:1}],['Sure hands',{car:2,cth:2}],['Elusive',{agi:2,btk:1}]],WR:[['Deep threat',{spd:2}],['Route technician',{rte:2,agi:1}],['Sticky hands',{cth:2}]],TE:[['Red zone target',{cth:2}],['Extra lineman',{rbk:2,str:1}],['Seam stretcher',{spd:1,rte:2}]],OL:[['Pass protector',{pbk:2}],['Road grader',{rbk:2}],['Anchor',{str:2,awr:2}]],DL:[['Edge rusher',{prs:2,spd:1}],['Run stuffer',{bsh:2,str:1}],['Wrecker',{prs:1,bsh:1,tak:1}]],LB:[['Enforcer',{tak:2,bsh:1}],['Coverage backer',{cov:2,spd:1}],['Blitzer',{prs:3,spd:1}]],CB:[['Lockdown',{cov:2}],['Track speed',{spd:2,agi:1}],['Ball hawk',{cth:3,awr:2}]],S:[['Center fielder',{cov:2,spd:1}],['Box safety',{tak:2,str:1}],['Ball hawk',{cth:3,awr:2}]],K:[['Big leg',{kpw:2}],['Ice in the veins',{kac:2}]],P:[['Big leg',{kpw:2}],['Coffin corner',{kac:2}]]};
class League{
 static make(me,ql=120){const L=new League;Object.assign(L,{v:1,yr:2027,wk:0,ph:'season',me,ql,diff:1,nid:1,cap:CAP0,P:{},T:[],news:[],hist:[],cash:300,fac:{stadium:1,training:1,medical:1,scouting:1},sec:60,tut:0});
  TEAMS.forEach((t,i)=>{const b=nrm()*2.6;L.T.push({i,w:0,l:0,d:0,pf:0,pa:0,dw:0,dl:0,cw:0,cl:0,dc:{},stk:0,b});for(const pos in POS)for(let k=0;k<POS[pos].n;k++){const st=k<POS[pos].st;const o=cl(Math.round((st?77.5-k*.6:67-(k-POS[pos].st)*1.6)+b+nrm()*(st?6.2:3.8)),52,97);L.gen(pos,o,i)}});
  L.T.forEach(t=>L.fitCap(t.i));for(let i=0;i<70;i++){const pos=pickR(PO);L.gen(pos,ri(56,71),-1)}
  L.picks=[];for(let y=0;y<2;y++)L.addPicks(L.yr+y);L.schedule();L.goals();L.note(`Welcome to ${TEAMS[me].city}. The season opener is this week.`);return L}
 static load(o){return Object.assign(new League,o)}
 addPicks(y){for(let r=1;r<=ROUNDS;r++)for(let t=0;t<32;t++)this.picks.push({y,r,o:t,t})}
 gen(pos,o,team,rookie){const D=POS[pos],r={};for(const a of AT)r[a]=ri(38,52);for(const a in D.b)r[a]=cl(D.b[a]+Math.round(nrm()*5),35,97);for(const a in D.w)r[a]=cl(Math.round(o+nrm()*5),40,99);
  // body type: speed belongs to the position as much as to the player
  const base={QB:68,HB:88,WR:90,TE:79,OL:55,DL:66,LB:80,CB:91,S:87,K:62,P:62}[pos];r.spd=cl(Math.round(base+(o-76)*.28+nrm()*3.4),48,99);if(pos=='DL')r.spd=cl(r.spd+(rnd()<.5?8:-3),50,88);for(let i=0;i<12;i++){const p={pos,r},d=o-ovr(p);if(!d)break;const ks=Object.keys(D.w).filter(k=>k!='spd'),k=pickR(ks);r[k]=cl(r[k]+Math.sign(d)*Math.min(4,Math.ceil(Math.abs(d)/D.w[k]/3)),40,99)}
  const age=rookie?ri(21,23):cl(Math.round(24.5+Math.abs(nrm())*3.4+(['QB','K','P'].includes(pos)?rnd()*6:0)),22,38),dev=rnd()<.05?3:rnd()<.16?2:rnd()<.42?1:0;const p={id:this.nid++,fn:pickR(FIRST),ln:pickR(LAST),pos,age,r,dev,xp:0,team,yrs:0,sal:0,inj:0,st:STZ(),car:null,col:pickR(COLLEGES),tone:Math.round(cl(.62+nrm()*.35,0,1)*20)/20,num:0,exp:rookie?0:age-22,up:0};
  p.pot=cl(Math.round(ovr(p)+Math.max(0,(D.pk-age))*(.8+dev*.9)+dev*1.2+rnd()*2),0,99);if(team>=0){this.contract(p,ri(1,4));this.number(p,team)}this.P[p.id]=p;return p}
 contract(p,y){p.yrs=y;p.sal=Math.round(market(ovr(p),p.pos,p.age)*(.8+rnd()*.25))}
 number(p,t){const used=new Set(this.roster(t).filter(q=>q!=p).map(q=>q.num)),R=POS[p.pos].nums;if(p.num&&!used.has(p.num))return;for(let k=0;k<60;k++){const i=ri(0,R.length/2-1)*2,n=ri(R[i],R[i+1]);if(!used.has(n)){p.num=n;return}}for(let n=1;n<100;n++)if(!used.has(n)){p.num=n;return}}
 all(){return Object.values(this.P)}
 roster(t){if(this._rc&&this._rc.t===t&&this._rc.n==this._rv)return this._rc.r;return this.all().filter(p=>p.team===t)}
 used(t){return sum(this.roster(t),p=>p.sal)}
 room(t){return this.cap-this.used(t)}
 fitCap(t){let g=0;while(this.used(t)>this.cap*.97&&g++<60){const r=this.roster(t).sort((a,b)=>b.sal-a.sal)[ri(0,9)];r.sal=Math.max(8,Math.round(r.sal*.86))}}
 depth(t,pos){const L=this.roster(t).filter(p=>p.pos==pos),dc=this.T[t].dc[pos]||[];return L.sort((a,b)=>(a.inj>0)-(b.inj>0)||((dc.indexOf(a.id)+1)||99)-((dc.indexOf(b.id)+1)||99)||ovr(b)-ovr(a))}
 lineup(t){const R={};const r=this.roster(t),dc=this.T[t].dc;for(const pos in POS){const d=dc[pos]||[];const L=r.filter(p=>p.pos==pos).sort((a,b)=>(a.inj>0)-(b.inj>0)||((d.indexOf(a.id)+1)||99)-((d.indexOf(b.id)+1)||99)||ovr(b)-ovr(a));R[pos]=L}
  // never short: borrow from a similar position
  const alt={HB:'WR',TE:'WR',WR:'TE',LB:'S',S:'CB',CB:'S',DL:'LB',OL:'DL',QB:'WR',K:'P',P:'K'};for(const pos in POS)while(R[pos].length<Math.max(POS[pos].st,{WR:3,CB:3,HB:2,TE:2}[pos]||0))R[pos].push(R[alt[pos]].slice(-1)[0]||r[0]);return R}
 rate(t){const L=this.lineup(t),a=(p,n)=>sum(L[p].slice(0,n),ovr)/n;const off=a('QB',1)*.3+a('WR',3)*.2+a('HB',1)*.12+a('TE',1)*.08+a('OL',5)*.3,def=a('DL',4)*.32+a('LB',3)*.24+a('CB',3)*.24+a('S',2)*.2;const X=v=>78.5+(v-78.5)*1.6;return{off:cl(Math.round(X(off)),50,99),def:cl(Math.round(X(def)),50,99),ovr:cl(Math.round(X(off*.52+def*.48)),50,99),q:{po:a('QB',1)*.45+a('WR',3)*.24+a('TE',1)*.06+a('OL',5)*.25,ro:a('HB',1)*.4+a('OL',5)*.5+a('TE',1)*.1,pd:a('DL',4)*.32+a('CB',3)*.36+a('S',2)*.2+a('LB',3)*.12,rd:a('DL',4)*.5+a('LB',3)*.38+a('S',2)*.12}}}
 note(s){this.news.unshift({y:this.yr,w:this.wk,s});this.news.length=Math.min(this.news.length,40)}
 // ---- schedule: six division games, then rotating division pairs: 17 weeks, everyone plays every week
 schedule(){const W=[],dv=d=>[0,1,2,3].map(i=>d*4+i),rr=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];const add=(prs,k)=>prs.flatMap(([a,b])=>dv(a).map((t,i)=>{const o=dv(b)[(i+k)%4];return(i+k+a)%2?[t,o]:[o,t]}));
  const y=this.yr%3,In=rr[y].concat(rr[y].map(p=>p.map(x=>x+4))),x=this.yr%4,Out=[0,1,2,3].map(i=>[i,4+(i+x)%4]),I2=rr[(y+1)%3].concat(rr[(y+1)%3].map(p=>p.map(q=>q+4))),I3=rr[(y+2)%3].concat(rr[(y+2)%3].map(p=>p.map(q=>q+4))),O2=[0,1,2,3].map(i=>[i,4+(i+x+1)%4]);
  for(let k=0;k<4;k++){W.push(add(In,k));W.push(add(Out,k))}const s=ri(0,3);W.push(add(I2,s),add(I3,s),add(O2,s));
  for(let i=W.length-1;i>0;i--){const j=ri(0,i);[W[i],W[j]]=[W[j],W[i]]}
  const div=[];for(let h=0;h<2;h++)for(const r of rr)div.push([0,1,2,3,4,5,6,7].flatMap(d=>r.map(([a,b])=>h?[d*4+b,d*4+a]:[d*4+a,d*4+b])));const at=[1,4,8,12,14,16];div.forEach((w,i)=>W.splice(at[i],0,w));
  this.sch=W.slice(0,WEEKS).map(w=>w.map(([h,a])=>({h,a,s:null})))}
 game(t=this.me,w=this.wk){const W=this.ph=='playoffs'?this.po&&this.po.g:this.sch[w];return W&&W.find(g=>g.h==t||g.a==t)}
 // ---- standings
 pct(t){const n=t.w+t.l+t.d;return n?(t.w+t.d/2)/n:0}
 cmp(a,b){return this.pct(b)-this.pct(a)||b.dw-a.dw||a.dl-b.dl||b.cw-a.cw||(b.pf-b.pa)-(a.pf-a.pa)||a.i-b.i}
 div(d){return this.T.filter(t=>t.i>>2==d).sort((a,b)=>this.cmp(a,b))}
 seeds(c){const w=[0,1,2,3].map(d=>this.div(c*4+d)[0]).sort((a,b)=>this.cmp(a,b)),r=this.T.filter(t=>t.i>>4==c&&!w.includes(t)).sort((a,b)=>this.cmp(a,b));return[...w,...r.slice(0,3)].map(t=>t.i)}
 record(t,s,o){const T=this.T[t],U=this.T[o];T.pf+=s[0];T.pa+=s[1];const k=s[0]>s[1]?'w':s[0]<s[1]?'l':'d';T[k]++;T.stk=k=='w'?Math.max(1,T.stk+1):k=='l'?Math.min(-1,T.stk-1):0;if(k!='d'){if(t>>2==o>>2)T['d'+k]++;if(t>>4==o>>4)T['c'+k]++}}
 // ---- finishing a game
 finish(g,G){g.s=[...G.sc];if(this.ph=='season'){this.record(g.h,[G.sc[0],G.sc[1]],g.a);this.record(g.a,[G.sc[1],G.sc[0]],g.h)}
  for(const id in G.st){const p=this.P[id];if(!p)continue;const s=G.st[id];if(this.ph=='season'){for(const k in s)p.st[k]=(p.st[k]||0)+s[k];p.st.gp++}this.xp(p,60+this.pts(p,s)*9)}
  for(const t of[g.h,g.a]){const L=this.lineup(t);for(const pos in POS)L[pos].slice(0,POS[pos].st+1).forEach(p=>{if(!G.st[p.id]){this.xp(p,55);if(this.ph=='season')p.st.gp++}if(!G.live&&rnd()<.022*(t==this.me?1-this.fac.medical*.12:1)&&!p.inj&&pos!='K'&&pos!='P'){p.inj=ri(1,rnd()<.2?10:4);if(t==this.me)this.note(`${p.fn} ${p.ln} (${p.pos}) is hurt and will miss ${p.inj} week${p.inj>1?'s':''}.`)}})}
  // knocks picked up on the field: one more week than they miss, because the calendar turns right after
  for(const x of G.inj||[])if(x.wk&&this.P[x.p.id]){const p=this.P[x.p.id];p.inj=x.wk+1;if(x.t==(g.h==this.me?0:1))this.note(`${p.fn} ${p.ln} (${p.pos}) has a ${x.nm.toLowerCase()} and will miss ${x.wk} week${x.wk>1?'s':''}.`)}
  // keep the box score of the user's games
  if(g.h==this.me||g.a==this.me){g.box=this.box(G);const m=g.h==this.me?0:1,win=G.sc[m]>G.sc[1-m];const inc=(m==0?28:12)+this.fac.stadium*(m==0?9:2)+(win?18:0);this.cash+=inc;g.inc=inc;this.sec=cl(this.sec+(win?4:-3)*(this.ph=='playoffs'?2:1),0,100)}}
 pts(p,s){return(s.py||0)*.04+(s.ptd||0)*4-(s.pint||0)*2+((s.ry||0)+(s.rcy||0))*.1+((s.rtd||0)+(s.rctd||0))*6+(s.rc||0)*.4+(s.tk||0)*.9+(s.sck||0)*5+(s.int||0)*6+(s.fgm||0)*3+(s.dtd||0)*6}
 box(G){return Object.entries(G.st).map(([id,s])=>({id:+id,t:this.P[id]?.team,s,v:this.pts(this.P[id]||{},s)})).sort((a,b)=>b.v-a.v).slice(0,40)}
 need(p){return 700+Math.max(0,ovr(p)-68)*62+(p.age>POS[p.pos].pk?300:0)}
 xp(p,n){if(ovr(p)>=99)return;p.xp+=Math.round(n*[1,1.25,1.6,2][p.dev]*(p.team==this.me?1+(this.fac.training-1)*.12:.62));while(p.xp>=this.need(p)){p.xp-=this.need(p);if(p.team==this.me&&!this.auto)p.up++;else this.boost(p,pickR(UP[p.pos])[1])}}
 boost(p,b){for(const k in b)p.r[k]=cl(p.r[k]+b[k],0,99)}
 // ---- one week
 simWeek(){const W=this.sch[this.wk];for(const g of W)if(!g.s)this.quick(g)}
 quick(g){const G=new Game(this,g.h,g.a,{ql:270,po:this.ph=='playoffs'});G.simAll();this.finish(g,G);return G}
 advance(){// everyone else plays, then the calendar moves
  if(this.ph=='season'){this.simWeek();const mv=this.sch[this.wk].map(g=>{const d=Math.abs(g.s[0]-g.s[1]);return[g,d]}).sort((a,b)=>a[1]-b[1])[0][0];this.note(`${TEAMS[mv.s[0]>mv.s[1]?mv.h:mv.a].name} edge the ${TEAMS[mv.s[0]>mv.s[1]?mv.a:mv.h].name} ${Math.max(...mv.s)}-${Math.min(...mv.s)}.`);this.heal();this.cpuWeek();this.wk++;if(this.wk>=WEEKS)this.startPO()}
  else if(this.ph=='playoffs'){for(const g of this.po.g)if(!g.s)this.quick(g);this.heal();this.nextPO()}this.trained=0;this.offers=null}
 heal(){for(const p of this.all())if(p.inj>0)p.inj--}
 cpuWeek(){// computer teams patch holes from the street
  const fa=this.all().filter(p=>p.team==-1);for(const T of this.T){if(T.i==this.me)continue;const L=this.roster(T.i);for(const pos in POS){const ok=L.filter(p=>p.pos==pos&&!p.inj).length;if(ok<POS[pos].st+(pos=='WR'||pos=='OL'?1:0)&&L.length<RMAX){const c=fa.filter(p=>p.pos==pos&&p.team==-1).sort((a,b)=>ovr(b)-ovr(a))[0]||this.gen(pos,ri(55,62),-1);this.sign(c,T.i,1,Math.min(c.ask||8,10))}}}}
 sign(p,t,y,s){p.team=t;p.yrs=y;p.sal=s;p.ask=0;p.num=0;this.number(p,t)}
 release(p){const pen=Math.round(p.sal*.25*Math.max(0,p.yrs-1));if(p.team==this.me)this.cash=Math.max(0,this.cash-pen);p.team=-1;p.yrs=0;p.ask=Math.round(market(ovr(p),p.pos,p.age)*.7);return pen}
 // ---- playoffs
 startPO(){this.ph='playoffs';const s=[this.seeds(0),this.seeds(1)];this.po={s,rd:0,g:[],log:[],alive:[[...s[0]],[...s[1]]]};this.pair();const inn=s.flat().includes(this.me);this.goalCheck('reg');this.note(inn?'You are in the playoffs.':'The regular season is over. You missed the playoffs.')}
 pair(){const P=this.po;P.g=[];if(P.rd==3){P.g=[{h:P.alive[0][0],a:P.alive[1][0],s:null}];return}for(const c of[0,1]){let A=[...P.alive[c]].sort((a,b)=>P.s[c].indexOf(a)-P.s[c].indexOf(b));if(P.rd==0)A=A.slice(1);while(A.length>1)P.g.push({h:A.shift(),a:A.pop(),s:null})}}
 nextPO(){const P=this.po;for(const g of P.g){const l=g.s[0]>g.s[1]?g.a:g.h;if(P.rd<3){const c=l>>4;P.alive[c]=P.alive[c].filter(t=>t!=l)}}P.log.push(P.g);if(P.rd==3){const g=P.g[0];this.champ=g.s[0]>g.s[1]?g.h:g.a;this.endSeason();return}P.rd++;this.pair()}
 inPO(){return this.ph=='playoffs'&&this.po.g.some(g=>(g.h==this.me||g.a==this.me))}
 bye(){return this.ph=='playoffs'&&this.po.rd==0&&this.po.s.some(s=>s[0]==this.me)}
 // ---- season goals
 goals(){const o=this.T.map(t=>[t.i,this.rate(t.i).ovr]).sort((a,b)=>b[1]-a[1]).findIndex(x=>x[0]==this.me);const G=[];G.push(o<8?{k:'win',n:11,t:'Win 11 games',r:120}:o<20?{k:'win',n:8,t:'Win 8 games',r:100}:{k:'win',n:5,t:'Win 5 games',r:90});G.push(o<8?{k:'conf',t:'Reach the title game',r:200}:o<20?{k:'po',t:'Make the playoffs',r:150}:{k:'pf',n:17,t:'Average 17 points a game',r:90});G.push(pickR([{k:'dw',n:3,t:'Win 3 division games',r:80},{k:'rush',n:this.ql<150?550:800,t:`Have a ${this.ql<150?550:800}-yard rusher`,r:80},{k:'sck',n:this.ql<150?18:28,t:`Record ${this.ql<150?18:28} team sacks`,r:80}]));this.gl=G}
 prog(g){const T=this.T[this.me],r=()=>this.roster(this.me);return{win:()=>T.w,dw:()=>T.dw,pf:()=>T.w+T.l+T.d?+(T.pf/(T.w+T.l+T.d)).toFixed(1):0,rush:()=>Math.max(0,...r().map(p=>p.st.ry||0)),sck:()=>sum(r(),p=>p.st.sck||0),po:()=>0,conf:()=>0}[g.k]()}
 goalCheck(){for(const g of this.gl)if(!g.done){let ok=false;if(g.k=='po')ok=!!this.po&&this.po.s.flat().includes(this.me);else if(g.k=='conf')ok=!!this.po&&this.po.rd==3&&this.po.g[0]&&[this.po.g[0].h,this.po.g[0].a].includes(this.me);else ok=this.prog(g)>=g.n;if(ok){g.done=1;this.cash+=g.r;this.sec=cl(this.sec+10,0,100);this.note(`Goal met: ${g.t}. The owner adds ${money(g.r)}.`)}}}
 // ---- after the final
 endSeason(){this.goalCheck();const A=this.all().filter(p=>p.team>=0),top=f=>A.reduce((b,p)=>f(p)>f(b)?p:b,A[0]);const off=p=>['QB','HB','WR','TE'].includes(p.pos)?this.pts(p,p.st)*(p.pos=='QB'?1.12:.9)+this.T[p.team].w*2:0,de=p=>['DL','LB','CB','S'].includes(p.pos)?this.pts(p,p.st):0;const mv=top(off),dp=top(de),ro=top(p=>p.exp==0?off(p)+de(p)*.8:0);
  const f=this.po.g[0];this.aw={y:this.yr,champ:this.champ,ru:f.h==this.champ?f.a:f.h,sc:Math.max(...f.s)+'-'+Math.min(...f.s),mvp:this.mini(mv),dpoy:this.mini(dp),roy:this.mini(ro),me:[this.T[this.me].w,this.T[this.me].l,this.T[this.me].d]};this.hist.unshift(this.aw);if(this.champ==this.me){this.cash+=400;this.sec=100}else{const w=this.T[this.me].w;this.sec=cl(this.sec+(w>=9?6:w<5?-14:0)-this.gl.filter(g=>!g.done).length*4,0,100)}
  this.note(`${TEAMS[this.champ].city} ${TEAMS[this.champ].name} win the championship.`);this.ph='awards';this.order=[...this.T].sort((a,b)=>(a.i==this.champ)-(b.i==this.champ)||this.pct(a)-this.pct(b)||(a.pf-a.pa)-(b.pf-b.pa)).map(t=>t.i)}
 mini(p){return{id:p.id,n:p.fn[0]+'. '+p.ln,full:p.fn+' '+p.ln,pos:p.pos,t:p.team,num:p.num,st:{...p.st},tone:p.tone}}
 toResign(){// contracts tick down; expiring players need a decision
  this.ph='resign';for(const p of this.all())if(p.team>=0){p.yrs--;if(p.yrs<=0){p.ask=Math.round(market(ovr(p),p.pos,p.age+1)*(1.02+rnd()*.16));if(p.team!=this.me){if(rnd()<(ovr(p)>74?.62:.5)&&p.age<POS[p.pos].end){this.contract(p,ri(2,4))}else{p.team=-1;p.yrs=0}}}}
  if(this.sec<=5)this.fired=1}
 expiring(){return this.roster(this.me).filter(p=>p.yrs<=0)}
 toFA(){for(const p of this.expiring()){p.team=-1;p.yrs=0}for(const p of this.all())if(p.team==-1){if(p.age>POS[p.pos].end+2||ovr(p)<58&&p.age>25){delete this.P[p.id];continue}p.ask=Math.round(market(ovr(p),p.pos,p.age+1)*(.95+rnd()*.2))}this.ph='fa';this.fad=1}
 faDay(){// computer teams bid by need and room; prices fall each day
  const fa=this.all().filter(p=>p.team==-1).sort((a,b)=>ovr(b)*POS[b.pos].val-ovr(a)*POS[a.pos].val);const n=[0,34,40,60][this.fad]||60;let s=0;for(const p of fa){if(s>=n)break;const c=this.T.filter(t=>t.i!=this.me&&this.room(t.i)>p.ask&&this.roster(t.i).length<RMAX-4).map(t=>{const d=this.depth(t.i,p.pos),st=d[POS[p.pos].st-1];return[t.i,(st?ovr(p)-ovr(st):20)+(POS[p.pos].n-d.length)*4+rnd()*5]}).sort((a,b)=>b[1]-a[1])[0];if(c&&c[1]>1){this.sign(p,c[0],ri(1,4),p.ask);if(ovr(p)>80)this.note(`${p.fn} ${p.ln} (${p.pos}, ${ovr(p)}) signs with ${TEAMS[c[0]].city}.`);s++}}
  for(const p of this.all())if(p.team==-1)p.ask=Math.max(8,Math.round(p.ask*.8));this.fad++;if(this.fad>3)this.startDraft()}
 offer(p,s,y){// 0..1 chance the player says yes
  const fair=p.ask*(1+(y-2)*(p.age<27?-.02:.03));return cl((s/fair-.78)/.24,0,1)}
 // ---- draft
 startDraft(){this.ph='draft';const C=[];const cnt={QB:12,HB:17,WR:30,TE:12,OL:34,DL:32,LB:24,CB:22,S:16,K:3,P:3};for(const pos in cnt)for(let i=0;i<cnt[pos];i++){const o=cl(Math.round(76-Math.pow(i/cnt[pos],.7)*19+nrm()*3.4),50,84);const p=this.gen(pos,o,-2,true);const true_=o*.45+p.pot*.55,k=(rnd()-.5)*9;p.sc={v:0,g:Math.round(cl(true_+k,50,95)),err:7,f:[(5.36-(p.r.spd-55)*.0238+(rnd()-.5)*.06).toFixed(2)]};C.push(p)}
  C.sort((a,b)=>this.bv(b)-this.bv(a));C.forEach((p,i)=>p.sc.rk=i+1);const y=this.yr;this.dr={i:0,pts:8+this.fac.scouting*6,ord:[],log:[]};for(let r=1;r<=ROUNDS;r++)for(const t of this.order){const k=this.picks.find(q=>q.y==y&&q.r==r&&q.o==t);this.dr.ord.push({r,o:t,t:k?k.t:t})}}
 bv(p){return p.sc.g*(.55+.45*Math.min(1.25,POS[p.pos].val+.25))}
 pool(){return this.all().filter(p=>p.team==-2).sort((a,b)=>a.sc.rk-b.sc.rk)}
 scout(p){if(this.dr.pts<1||p.sc.v>=3)return false;this.dr.pts--;p.sc.v++;const t=ovr(p)*.45+p.pot*.55;p.sc.g=Math.round(p.sc.g+(t-p.sc.g)*[0,.55,.75,1][p.sc.v]);p.sc.err=[7,4,2,0][p.sc.v];return true}
 draftPick(p){const D=this.dr,k=D.ord[D.i];p.team=k.t;p.exp=0;p.yrs=4;p.sal=Math.round(cl(95-D.i*1.1,8,95));this.number(p,k.t);D.log.push({n:D.i+1,r:k.r,t:k.t,id:p.id,nm:p.fn+' '+p.ln,pos:p.pos,o:ovr(p)});D.i++;return D.i>=D.ord.length}
 cpuPick(){const D=this.dr,k=D.ord[D.i],P=this.pool().slice(0,26);const r=this.roster(k.t);const s=P.map(p=>{const d=r.filter(q=>q.pos==p.pos).sort((a,b)=>ovr(b)-ovr(a)),st=d[POS[p.pos].st-1];return[p,this.bv(p)+cl((76-(st?ovr(st):55))*.5,-6,9)+(d.length<POS[p.pos].n?3:-2)+(p.pos=='QB'&&d[0]&&ovr(d[0])>80?-20:0)+(p.pos=='K'||p.pos=='P'?-12:0)+rnd()*4]}).sort((a,b)=>b[1]-a[1]);return this.draftPick(s[0][0])}
 endDraft(){for(const p of this.all())if(p.team==-2){p.team=-1;p.ask=8}for(const p of this.all())delete p.sc;this.picks=this.picks.filter(k=>k.y!=this.yr);this.newYear()}
 // ---- roll over
 newYear(){this.yr++;this.addPicks(this.yr+1);this.cap=Math.round(this.cap*1.03);const up=[],dn=[];
  for(const p of this.all()){const o=ovr(p),D=POS[p.pos];if(p.st.gp){const c=p.car=p.car||{y:0};c.y++;for(const k in p.st)c[k]=(c[k]||0)+p.st[k]}p.st=STZ();p.inj=0;if(p.exp||p.age>23)p.age++;p.exp++;let n=0;if(p.age<=D.pk)n=Math.round(cl((p.pot-o)*(.16+rnd()*.28),0,6)-(rnd()<.2?1:0));else if(p.age>D.end)n=-ri(1,4);else if(p.age>D.pk+2)n=-ri(0,2)+(p.dev>1?1:0);const ks=Object.keys(D.w);for(let i=0;i<Math.abs(n)*4;i++){const k=pickR(ks);p.r[k]=cl(p.r[k]+Math.sign(n)*(rnd()<.8?1:2),35,99)}if(n<0)p.r.spd=cl(p.r.spd-1,40,99);p.pot=Math.max(p.pot-(p.age>D.pk?2:0),ovr(p));if(p.team==this.me){const d=ovr(p)-o;if(d>=2)up.push([p,d]);if(d<=-2)dn.push([p,d])}
   if(p.team==-1&&(p.age>D.end+3||ovr(p)<56&&p.age>24)||p.age>42||(p.age>D.end+4&&rnd()<.5))delete this.P[p.id]}
  for(const T of this.T){Object.assign(T,{w:0,l:0,d:0,pf:0,pa:0,dw:0,dl:0,cw:0,cl:0,stk:0});if(T.i!=this.me){this.trim(T.i);this.fill(T.i)}else{for(const pos in T.dc)T.dc[pos]=[]}}
  const fa=this.all().filter(p=>p.team==-1).sort((a,b)=>ovr(b)-ovr(a));fa.slice(110).forEach(p=>delete this.P[p.id]);let nf=Math.min(110,fa.length);while(nf++<70)this.gen(pickR(PO),ri(55,69),-1);
  this.wk=0;this.ph='season';this.po=null;this.fired=0;this.ups={up:up.sort((a,b)=>b[1]-a[1]).slice(0,6).map(([p,d])=>[p.id,d]),dn:dn.sort((a,b)=>a[1]-b[1]).slice(0,6).map(([p,d])=>[p.id,d])};this.schedule();this.goals();this.note(`The ${this.yr} season begins.`)}
 trim(t){const T=()=>this.roster(t);for(const pos in POS){const d=this.depth(t,pos);while(d.length>POS[pos].n+1){const p=d.pop();p.team=-1;p.yrs=0;p.ask=8}}let g=0;while(this.used(t)>this.cap&&g++<40){const p=T().filter(q=>q.sal>20).sort((a,b)=>(b.sal/market(ovr(b),b.pos,b.age))-(a.sal/market(ovr(a),a.pos,a.age)))[0];if(!p)break;if(g<20)p.sal=Math.round(p.sal*.8);else{p.team=-1;p.yrs=0;p.ask=Math.round(p.sal*.7)}}}
 fill(t){const fa=this.all().filter(p=>p.team==-1);for(const pos in POS){let n=this.roster(t).filter(p=>p.pos==pos).length;while(n<POS[pos].n){const c=fa.filter(p=>p.pos==pos&&p.team==-1).sort((a,b)=>ovr(b)-ovr(a))[0]||this.gen(pos,ri(55,64),-1);this.sign(c,t,ri(1,2),8);n++}}}
 short(){const L=this.roster(this.me);return Object.keys(POS).filter(pos=>L.filter(p=>p.pos==pos&&!p.inj).length<POS[pos].st)}
 // ---- trades
 tv(p){const o=ovr(p),D=POS[p.pos],a=p.age<=D.pk-2?1.25:p.age<=D.pk+1?1:p.age<=D.end?.68:.3;const x=Math.max(0,(o*.65+p.pot*.35)-60);const c=1-cl((p.sal-market(o,p.pos,p.age))/200,-.25,.4);return Math.round(Math.pow(x,2.05)*.55*D.val*a*c*(p.inj>4?.7:1))}
 pv(k){const pos=this.pct(this.T[k.o]);return Math.round([0,330,165,85,45,22][k.r]*(k.y>this.yr?.8:1)*(1.25-pos*.5))}
 tradeEval(t,give,get){// what team t thinks: >0 means they like it
  const v=x=>x.pos?this.tv(x):this.pv(x);let g=sum(give,x=>{let k=v(x);if(x.pos){const d=this.depth(t,x.pos),s=d[POS[x.pos].st-1];if(s&&ovr(x)>ovr(s))k*=1.12;else k*=.85}return k}),w=sum(get,v);if(give.length>get.length+1)g*=.9;return{g,w,r:w?g/w:2}}
 trade(t,give,get){for(const x of give){if(x.pos){x.team=t;x.num=0;this.number(x,t)}else x.t=t}for(const x of get){if(x.pos){x.team=this.me;x.num=0;this.number(x,this.me)}else x.t=this.me}const n=x=>x.pos?`${x.fn[0]}. ${x.ln}`:`a round ${x.r} pick`;this.note(`Trade: you send ${give.map(n).join(', ')||'nothing'} to ${TEAMS[t].city} for ${get.map(n).join(', ')}.`);if(this.roster(t).length>RMAX)this.trim(t);this.fill(t)}
 // ---- facilities
 facCost(k){return[0,150,300,520,800][this.fac[k]]||0}
 leaders(k,n=5){return this.all().filter(p=>p.st[k]>0).sort((a,b)=>b.st[k]-a.st[k]).slice(0,n)}
}
// ---- One football game: score, clock, downs, box score. Both the playable match and the simulator drive it.
class Game{
 constructor(L,h,a,o={}){Object.assign(this,{L,t:[h,a],sc:[0,0],q:1,ql:o.ql||120,po:o.po,clk:o.ql||120,pos:rnd()<.5?0:1,dn:1,tg:10,los:27,bx:0,st:{},to:[3,3],log:[],over:false,qs:[[0,0]],dr:{n:0,y:0},ts:[{y:0,ry:0,py:0,fd:0,to:0,p:0,tp:0,sk:0,t3:0,m3:0},{y:0,ry:0,py:0,fd:0,to:0,p:0,tp:0,sk:0,t3:0,m3:0}],tdlog:[]});this.first=this.pos;this.lu=[L.lineup(h),L.lineup(a)];this.rt=[L.rate(h).q,L.rate(a).q];this.kickoff(1-this.pos,true)}
 s(p){return p?this.st[p.id]||(this.st[p.id]={}):{}}
 ad(p,k,n=1){if(!p||!n)return;const s=this.s(p);s[k]=(s[k]||0)+n}
 pts(t,n){this.sc[t]+=n;const q=this.qs;while(q.length<this.q)q.push([0,0]);q[this.q-1][t]+=n;if(this.q>4)this.sud(t)}
 sud(){if(this.sc[0]!=this.sc[1]&&(this.otp>0))this.over=true}
 tick(s){this.clk-=s;}
 // quarter ends are handled between plays
 period(){if(this.clk>0||this.over)return null;if(this.q==4&&this.sc[0]!=this.sc[1]||this.q>4&&(!this.po||this.sc[0]!=this.sc[1])){this.over=true;return'final'}this.q++;this.clk=this.q>4?this.ql*.8:this.ql;while(this.qs.length<this.q)this.qs.push([0,0]);if(this.q==3){this.to=[3,3];this.pos=1-this.first;this.kickoff(1-this.pos,true);this.newDrive();return'half'}if(this.q>4){this.otp=0;this.to=[2,2];this.pos=rnd()<.5?0:1;this.kickoff(1-this.pos,true);this.newDrive();return'ot'}return'q'}
 newDrive(){this.dn=1;this.tg=Math.min(10,100-this.los);this.dr={n:0,y:0,s:this.los}}
 kickoff(by,set){const r=rnd();let y=r<.5?30:Math.round(24+rnd()*9+(rnd()<.06?25+rnd()*30:0));this.pos=1-by;this.los=Math.min(y,92);this.bx=0;this.koR=y;this.kp=1;if(!set)this.otp=(this.otp||0)+1;this.newDrive()}
 turnover(y){this.pos=1-this.pos;this.los=cl(100-y,1,99);this.bx=0;if(this.q>4){this.otp=(this.otp||0)+1;this.sud()}this.newDrive()}
 // result of a scrimmage play -> what happens next: 'td','dtd','safety','to','downs','fd',''
 apply(R,dur=5){const o=this.pos,d=1-o,T=this.ts[o],s=this;const two=this.try2;const sec=dur+(R.k=='inc'||R.k=='oob'||R.turn||R.td||this.stopC?0:this.hurry?2:5);if(!two)this.tick(sec);this.stopC=0;
  if(two){this.try2=0;if(R.td&&!R.turn)this.pts(o,2);const good=R.td&&!R.turn;this.kickoff(o);return good?'two':'notwo'}
  T.p++;this.dr.n++;if(this.dn==3)T.t3++;
  if(R.passer){if(R.k=='sack'){this.ad(R.by,'sck');this.ad(R.passer,'skd');T.sk++}else{this.ad(R.passer,'pa');if(R.target)this.ad(R.target,'tg');if(R.comp){this.ad(R.passer,'pc');this.ad(R.passer,'py',R.yds);this.ad(R.rec,'rc');this.ad(R.rec,'rcy',R.yds);T.py+=R.yds;if(R.td){this.ad(R.passer,'ptd');this.ad(R.rec,'rctd')}}if(R.int){this.ad(R.passer,'pint');this.ad(R.iby,'int');if(R.dt)this.ad(R.iby,'dtd')}}}
  else if(R.runner){this.ad(R.runner,'ra');this.ad(R.runner,'ry',R.yds);T.ry+=R.yds;if(R.td)this.ad(R.runner,'rtd')}
  if(R.by&&R.k!='inc')this.ad(R.by,'tk');if(R.turn&&!R.int){this.ad(R.by,'ff');this.ad(R.runner||R.rec||R.passer,'fum')}
  if(!R.turn){T.y+=R.yds;this.dr.y+=R.yds}else T.to++;this.bx=R.x||0;
  if(R.td){if(this.dn==3)T.m3++;this.pts(o,6);this.tdlog.push({q:this.q,t:o,p:R.rec||R.runner,y:R.yds,k:R.rec?'pass':'run',by:R.passer});this.pat=o;return'td'}
  if(R.dt){this.pts(d,6);this.tdlog.push({q:this.q,t:d,p:R.iby,y:0,k:'int'});this.pat=d;return'dtd'}
  if(R.safety){this.pts(d,2);this.kickoff(o);return'safety'}
  if(R.turn){this.turnover(R.spot);return'to'}
  this.los=cl(R.spot,.6,99.4);if(R.first||this.los>=this.los0()){if(this.dn==3)T.m3++;T.fd++;this.dn=1;this.tg=Math.min(10,100-this.los);return'fd'}
  this.tg=this.los0()-this.los;if(++this.dn>4){this.turnover(this.los);return'downs'}return''}
 los0(){return this._fd??100}
 pre(){this._fd=Math.min(100,this.los+this.tg)}
 fgD(){return Math.round(100-this.los+17)}
 fgP(k,d){return cl(1.02-Math.pow(Math.max(0,d-22)/ (38+(k.r.kpw-75)*.35),2.4)*(1.05-(k.r.kac-75)*.018),.01,.995)}
 fg(ok,d=this.fgD()){const o=this.pos,k=this.lu[o].K[0];this.tick(4);this.ad(k,'fga');if(ok){this.ad(k,'fgm');this.s(k).lng=0;this.pts(o,3);this.tdlog.push({q:this.q,t:o,p:k,y:d,k:'fg'});if(!this.over)this.kickoff(o)}else this.turnover(Math.min(this.los-7,80))}
 xp(ok){const o=this.pat;this.ad(this.lu[o].K[0],'xpa');if(ok){this.ad(this.lu[o].K[0],'xpm');this.pts(o,1)}this.pat=null;if(!this.over)this.kickoff(o)}
 go2(){const o=this.pat;this.pat=null;this.pos=o;this.los=98;this.tg=2;this.dn=1;this.bx=0;this.try2=1;this.pre()}
 punt(gross,ret){this.tick(5);let y=this.los+gross;if(y>=100){this.turnover(80);return'tb'}this.turnover(Math.max(1,y-ret));return y-ret}
 onside(by){if(rnd()<.14){this.pos=by;this.los=48;this.newDrive();return true}this.pos=1-by;this.los=52;this.newDrive();return false}
 // ---- computer coaching
 decide(){// 'go','fg','punt'
  if(this.dn<4)return'go';const o=this.pos,df=this.sc[o]-this.sc[1-o],late=this.q>=4&&this.clk<this.ql*.3,d=this.fgD(),k=this.lu[o].K[0],p=this.fgP(k,d);if(late&&df<0){if(df>=-3&&p>.4)return'fg';if(df<-3||p<.25)return'go'}if(this.tg<=1.2&&this.los>45&&rnd()<.55)return'go';if(this.los>62&&this.los<68&&this.tg<=3&&rnd()<.5)return'go';if(p>.55)return'fg';return'punt'}
 call(){// play call for the side with the ball
  const o=this.pos,df=this.sc[o]-this.sc[1-o],late=this.q>=4&&this.clk<this.ql*.35,q=this.rt[o],e=this.rt[1-o];const w={run:42,short:0,quick:15,mid:19,deep:8,pa:9,screen:7};let edge=(q.ro-e.rd)-(q.po-e.pd);w.run*=1+cl(edge*.03,-.4,.5);if(this.tg<=2&&this.dn>=2){w.short=40;w.run+=10;w.deep=3}if(this.los>94){w.short=45;w.deep=0;w.quick=22;w.pa=6;w.screen=2}if(this.dn==3&&this.tg>6||this.dn==2&&this.tg>11){w.run=8;w.mid=38;w.deep=18;w.quick=12}if(late&&df<0){w.run*=.3;w.short*=.5;w.mid+=12;w.deep+=9}if(late&&df>0){w.run*=2.2;w.deep=2}if(this.try2)w.run=12;let r=rnd()*sum(Object.values(w),x=>x),tag='run';for(const k in w){r-=w[k];if(r<0){tag=k;break}}const c=PLAYS.filter(p=>p.tag==tag&&!(p.sneak&&this.tg>1.2));return pickR(c)}
 dcall(){const lng=this.dn>=3&&this.tg>6,sh=this.tg<=2&&this.dn>1||this.los>95;const w=sh?[1,2,0,3,0,2,1,1,6]:lng?[4,4,5,2,4,2,2,.6,0]:[4,5,2,4,2,1.4,1.4,.3,2.2];let r=rnd()*sum(w,x=>x);for(let i=0;i<9;i++){r-=w[i];if(r<0)return DPLAYS[i]}return DPLAYS[1]}
 // ---- quick play: same statistics as the field game, no field
 qplay(P=this.call(),D=this.dcall()){const o=this.pos,O=this.lu[o],F=this.lu[1-o],q=this.rt[o],e=this.rt[1-o],L=this.los,R={k:'tackle',yds:0,x:cl(nrm()*2,-3,3)};const room=100-L;const bigD=D.tag=='run',bz=D.tag=='blitz';const tk=()=>{const r=rnd();return r<.18?pickR(F.DL.slice(0,4)):r<.62?pickR(F.LB.slice(0,3)):r<.8?pickR(F.CB.slice(0,3)):pickR(F.S.slice(0,2))};
  if(P.t=='run'){const hb=P.sneak?O.QB[0]:rnd()<.76?O.HB[0]:O.HB[1]||O.HB[0];const m=3.9+(q.ro-e.rd)*.13-(bigD?1.5:0)+(D.tag=='deep'||D.tag=='zone'?.4:0);let y=m*.55+nrm()*2.5+(rnd()<.36?-Math.log(1-rnd())*(3.9+(hb.r.spd-85)*.1):0);if(P.sneak)y=rnd()*2.4;R.yds=Math.round(cl(y,-5,room));R.runner=hb;R.run=true;R.by=tk();if(rnd()<.009){R.turn=1}}
  else{const deep=P.tag=='deep'||P.tag=='pa',qk=P.tag=='quick'||P.tag=='screen'||P.tag=='short';const sk=(qk?.03:deep?.09:.062)*(bz?1.7:1)*Math.exp((e.pd-q.po)*.03);R.passer=O.QB[0];if(rnd()<sk){R.k='sack';R.yds=-ri(4,9);R.by=pickR([...F.DL.slice(0,4),...F.DL.slice(0,4),...F.LB.slice(0,3)]);if(rnd()<.05)R.turn=1}
   else{R.pass=true;const r=rnd();R.target=r<.27?O.WR[0]:r<.48?O.WR[1]:r<.63?O.WR[2]:r<.82?O.TE[0]:r<.96?O.HB[0]:O.HB[1]||O.HB[0];const cp=(qk?.74:deep?.47:.64)+(q.po-e.pd)*.011+.012+(bz?-.02:0),ip=(deep?.03:.0165)*Math.exp((e.pd-q.po)*.04);if(rnd()<ip){R.int=1;R.turn=1;R.iby=pickR([...F.CB.slice(0,3),...F.S.slice(0,2),...F.S.slice(0,2),...F.LB.slice(0,2)]);R.spot=cl(L+(deep?22:9)-rnd()*14,3,99);if(rnd()<.09)R.dt=1;R.k='int'}
    else if(rnd()<cp){R.comp=1;R.rec=R.target;let y=(qk?3.6:deep?16:8)+nrm()*(deep?6:3.2)+(rnd()<.35?-Math.log(1-rnd())*5.2:0);if(P.tag=='screen')y=nrm()*3.4+4+(rnd()<.2?rnd()*14:0);R.yds=Math.round(cl(y,-4,room));R.by=tk();if(rnd()<.006)R.turn=1}else{R.k='inc';R.why='drop'}}}
  if(!R.turn||!R.int){R.spot=L+R.yds;if(R.spot>=99.6&&!R.turn){R.td=1;R.spot=100;R.by=null}else if(R.spot<=0&&!R.turn)R.safety=1;R.spot=cl(R.spot,.5,100);R.first=!R.turn&&R.spot>=this.los0()-.01;if(R.k=='tackle'&&rnd()<.13)R.k='oob'}return R}
 auto(){this.kp=0;// one computer decision, returns the event
  const o=this.pos,df=this.sc[o]-this.sc[1-o];this.pre();this.hurry=(this.q==2||this.q>=4&&df<0)&&this.clk<this.ql*.35;const d=this.decide();if(d=='fg'){const k=this.lu[o].K[0],D=this.fgD(),ok=rnd()<this.fgP(k,D);this.fg(ok,D);return{e:ok?'fg':'nofg',D}}if(d=='punt'){const p=this.lu[o].P[0];const g=Math.round(38+(p.r.kpw-70)*.35+nrm()*5);this.punt(g,Math.max(0,Math.round(nrm()*5+5)));return{e:'punt'}}const R=this.qplay(),e=this.apply(R);if(e=='td'||e=='dtd')this.autoPat();return{e,R}}
 want2(o){const d=this.sc[o]-this.sc[1-o];return this.q>=4&&[-2,-5,-10,1,5].includes(d)}
 autoPat(){const o=this.pat;if(this.want2(o)){this.go2();const R=this.qplay();return this.apply(R)}const ok=rnd()<.945;this.xp(ok);return ok?'xp':'noxp'}
 simDrive(max=99){// until the ball changes hands or the half ends
  const o=this.pos,ev=[];let p;while(!this.over&&this.pos==o&&max-->0){const e=this.auto();ev.push(e);p=this.period();if(p||['td','dtd','fg','nofg','punt','to','downs','safety'].includes(e.e))break}return{ev,p}}
 simAll(){let g=0;while(!this.over&&g++<600){this.auto();this.period()}}
}
