'use strict';
// ---- Two browsers talking to each other. PeerJS's free public server introduces them; after that everything goes straight across.
// Messages: send() always arrives and in order, fast() is for things that are stale a moment later.
const PEER_ID='fourth-legacy-',CODE='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
class Net{
 constructor(){this.on={};this.rtt=.08;this.up=false;this.last=0;this.parts={};this.n=0;try{this.tok=sessionStorage.fltok||(sessionStorage.fltok=Net.rand(12))}catch(e){this.tok=Net.rand(12)}}
 static rand(n){const a=new Uint32Array(n);crypto.getRandomValues(a);return[...a].map(x=>CODE[x%CODE.length]).join('')}
 static clean(c){c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return c.length==5?c:''}
 // the private preview page isn't allowed to reach other machines
 static ok(){return typeof RTCPeerConnection!='undefined'&&!/claude/.test(location.hostname)}
 static lib(){return window.Peer?Promise.resolve():Net.lp||(Net.lp=new Promise((y,n)=>{const s=document.createElement('script');s.src='lib/peerjs.min.js';s.onload=y;s.onerror=()=>{Net.lp=null;n(Error('lib'))};document.head.append(s)}))}
 e(k,...a){if(!this.shut&&this.on[k])this.on[k](...a)}
 async peer(id){await Net.lib();if(this.shut)return null;return new Promise((y,n)=>{const p=new Peer(id,{debug:0,...window.__peer});let done=0;const T=setTimeout(()=>{if(!done){done=1;p.destroy();n(Error('server'))}},15000);p.on('open',()=>{if(!done){done=1;clearTimeout(T);y(p)}});p.on('error',e=>{if(!done){done=1;clearTimeout(T);p.destroy();n(e)}else this.err(e)});
  // the introduction server hangs up on idle browsers now and then; stay listed so a dropped friend can come back
  p.on('disconnected',()=>{if(!this.shut)setTimeout(()=>{if(!this.shut&&!p.destroyed&&p.disconnected)p.reconnect()},1500)})})}
 why(e){return{'browser-incompatible':'This browser cannot connect to another player.','peer-unavailable':'No one is waiting with that code. Check it and try again.','unavailable-id':'That code is taken. Try again.'}[e&&e.type]||'Could not reach the matchmaking server. Check your connection and try again.'}
 err(e){if(e.type=='peer-unavailable'){if(this.tries!=null&&this.was)return;this.e('fail',this.why(e));this.close()}}
 async host(kind='G'){this.role='host';for(let i=0;i<4;i++){const c=Net.rand(5);try{const p=await this.peer(PEER_ID+kind+c);if(!p||this.shut){p&&p.destroy();return}this.p=p;this.code=c;p.on('connection',x=>this.greet(x));this.beat();this.e('code',c);return}catch(e){if(e.type=='unavailable-id')continue;this.e('fail',this.why(e));return}}}
 greet(x){const t=x.metadata&&x.metadata.tok;x.on('open',()=>{if(this.shut||this.mate&&this.mate!=t){try{x.send({k:'_full'})}catch(e){}setTimeout(()=>x.close(),600);return}this.mate=t;this.wire(x)})}
 async join(code,kind='G'){this.role='join';this.to=PEER_ID+kind+Net.clean(code);try{const p=await this.peer();if(!p||this.shut){p&&p.destroy();return}this.p=p;this.beat();this.dial();this.jt=setTimeout(()=>{if(!this.was){this.e('fail','Found the code, but the two devices could not connect. Try with both on Wi-Fi.');this.close()}},25000)}catch(e){this.e('fail',this.why(e))}}
 dial(){if(this.shut||!this.p||this.p.destroyed)return;if(this.p.disconnected){try{this.p.reconnect()}catch(e){}return}for(const l of['c','f']){const x=this.p.connect(this.to,{label:l,reliable:l=='c',serialization:'json',metadata:{tok:this.tok}});if(x)x.on('open',()=>this.wire(x))}}
 wire(x){const f=x.label=='f',old=f?this.f:this.c;if(f)this.f=x;else this.c=x;if(old&&old!=x)try{old.close()}catch(e){}x.on('data',m=>this.got(m,x));x.on('close',()=>{if(this.c==x)this.drop()});x.on('error',()=>{});
  if(!f){this.last=performance.now();this.up=true;this.parts={};clearTimeout(this.jt);const back=!!this.was;this.was=1;this.tries=0;this.e('open',back)}}
 got(m,x){if(this.shut||x!=this.c&&x!=this.f||!m||typeof m!='object')return;this.last=performance.now();if(this.isq){this.isq=0;this.e('quiet',false)}
  if(m.k=='_p'){this.raw({k:'_q',t:m.t});return}if(m.k=='_q'){const r=(performance.now()-m.t)/1000;if(r>=0&&r<5)this.rtt+=(r-this.rtt)*.25;return}if(m.k=='_full'){this.e('fail','Someone is already in that game.');this.close();return}
  if(m.k=='_c'){const o=this.parts[m.i]||(this.parts[m.i]=[]);if(!(m.n<400))return;o[m.j]=m.s;if(o.filter(s=>s!=null).length==m.n){delete this.parts[m.i];let q;try{q=JSON.parse(o.join(''))}catch(e){return}this.e('msg',q)}return}this.e('msg',m)}
 raw(m){try{if(this.c&&this.c.open)this.c.send(m)}catch(e){}}
 send(m){const s=JSON.stringify(m);if(s.length<7000){this.raw(m);return}const n=Math.ceil(s.length/7000),i=++this.n;for(let j=0;j<n;j++)this.raw({k:'_c',i,j,n,s:s.slice(j*7000,j*7000+7000)})}
 fast(m){const f=this.f&&this.f.open?this.f:this.c;try{if(f&&f.open&&!(f.dataChannel&&f.dataChannel.bufferedAmount>60000))f.send(m)}catch(e){}}
 drop(){if(!this.up)return;this.up=false;if(!this.isq){this.isq=1;this.e('quiet',true)}}
 // once a second: say hello, notice silence, and if we are the one who joined, keep dialling back
 beat(){this.bt=setInterval(()=>{if(this.shut)return;if(this.up)this.raw({k:'_p',t:performance.now()});if(!this.was)return;const q=performance.now()-this.last;if(q>3500&&!this.isq){this.isq=1;this.e('quiet',true)}if(q>6500&&this.role=='join'&&(this.tries=(this.tries||0)+1)%4==1)this.dial()},1000)}
 close(){if(this.shut)return;this.shut=1;clearInterval(this.bt);clearTimeout(this.jt);const p=this.p;setTimeout(()=>{try{p&&p.destroy()}catch(e){}},400)}
}
