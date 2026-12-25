'use strict';
// ---- Sound: crowd bed that follows the action, hits, whistle, play-by-play calls, menu music.
const Snd={b:{},on:true,mus:true,ex:.25,
 async init(){if(this.c)return;try{const C=window.AudioContext||window.webkitAudioContext;this.c=new C;this.m=this.c.createGain();this.m.connect(this.c.destination);this.vo=this.c.createGain();this.vo.connect(this.m);this.c.resume();this.set();const L=n=>fetch('sfx/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((y,x)=>this.c.decodeAudioData(a,y,x))).then(b=>this.b[n]=b).catch(()=>{});
  L('menu').then(()=>this.want=='menu'&&this.menu(1));await Promise.all('crowd cheer groan hit1 hit2 hit3 line whistle catch kick throw spin run'.split(' ').map(L));if(this.want=='game')this.game(1);'td1 td2 td3 first int sack fum good nogood inc1 inc2 catch1 big1 big2 hit loss fourth third safety half win lose champ redz broke downs welcome hut two pick6 flag flag2 fair tb rtd'.split(' ').reduce((p,n)=>p.then(()=>L('v_'+n)),Promise.resolve())}catch(e){}},
 set(){if(this.m)this.m.gain.value=this.on?1:0;if(this.mg)this.mg.gain.value=this.mus?.22:0},
 play(n,g=1,r=1){const b=this.b[n];if(!b||!this.on||!this.c)return null;const s=this.c.createBufferSource(),k=this.c.createGain();s.buffer=b;s.playbackRate.value=r;k.gain.value=g;s.connect(k);k.connect(this.m);s.start();return s},
 say(n,d=0){const b=this.b['v_'+n];if(!b||!this.on)return;const t=this.c.currentTime;if(this.vu>t+d+.1)return;const s=this.c.createBufferSource();s.buffer=b;const k=this.c.createGain();k.gain.value=.95;s.connect(k);k.connect(this.m);s.start(t+d);this.vu=t+d+b.duration*.9},
 loop(n,g){const b=this.b[n];if(!b)return null;const s=this.c.createBufferSource(),k=this.c.createGain();s.buffer=b;s.loop=true;k.gain.value=g;s.connect(k);k.connect(this.m);s.start();return[s,k]},
 menu(v){this.want='menu';if(this.cr){this.cr[0].stop();this.cr=null}if(!this.c||this.mu||!this.b.menu)return;this.mu=this.loop('menu',1);this.mg=this.mu[1];this.set()},
 game(){this.want='game';if(this.mu){this.mu[0].stop();this.mu=this.mg=null}if(!this.c||this.cr||!this.b.crowd)return;this.cr=this.loop('crowd',.3)},
 tick(dt,ex){if(this.cr){const g=this.cr[1].gain;g.value+=((.2+ex*.45)-g.value)*Math.min(1,dt*2.5)}}
};
