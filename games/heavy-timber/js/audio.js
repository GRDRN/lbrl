// Woods sound: ambience, positional deer noise and rifle reports that arrive when they should.
const N=['bleat','blow','bolt','fall','grunt','rattle','rifle','run','slug','steps','supp','thump','wind','woods'];
export class Sound{
 constructor(){this.b={};this.on=true;this.yaw=0;this.loops={}}
 async start(){if(this.c){this.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.c=new C();this.m=this.c.createGain();const k=this.c.createDynamicsCompressor();k.threshold.value=-10;this.m.connect(k).connect(this.c.destination);this.m.gain.value=this.on?.9:0;
  await Promise.all(N.map(async n=>{try{this.b[n]=await this.c.decodeAudioData(await(await fetch(`sfx/${n}.mp3`)).arrayBuffer())}catch{}}));
  for(const n of['woods','wind','steps','run'])if(this.b[n])this.loop(n)}
 loop(n){const s=this.c.createBufferSource(),g=this.c.createGain(),p=this.c.createStereoPanner(),f=this.c.createBiquadFilter();f.type='lowpass';f.frequency.value=9000;s.buffer=this.b[n];s.loop=true;g.gain.value=0;s.connect(f).connect(p).connect(g).connect(this.m);s.start(0,Math.random()*s.buffer.duration);this.loops[n]={g,p,f}}
 set(n,v,pan=0){const l=this.loops[n];if(!l)return;const t=this.c.currentTime;l.g.gain.setTargetAtTime(v,t,.12);l.p.pan.setTargetAtTime(pan,t,.1)}
 mute(v){this.on=!v;if(this.m)this.m.gain.setTargetAtTime(v?0:.9,this.c.currentTime,.05)}
 play(n,{gain=1,pan=0,delay=0,rate=1,lp=18000}={}){if(!this.b[n])return;const s=this.c.createBufferSource(),g=this.c.createGain(),p=this.c.createStereoPanner(),f=this.c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.buffer=this.b[n];s.playbackRate.value=rate;g.gain.value=gain;p.pan.value=Math.max(-1,Math.min(1,pan));s.connect(f).connect(p).connect(g).connect(this.m);s.start(this.c.currentTime+delay)}
 rel(d){const dx=d.x-this.x,dz=d.z-this.z,r=Math.hypot(dx,dz);return{r,pan:Math.sin(Math.atan2(dx,-dz)-this.yaw)*.85,delay:r/334}}
 at(n,d,ref,o={}){const q=this.rel(d);this.play(n,{pan:q.pan,delay:q.delay+(o.delay||0),gain:Math.min(1.1,ref/Math.max(4,q.r)),lp:Math.max(1200,14000-q.r*70),rate:o.rate||1})}
 blow(d){this.at('blow',d,55)}stomp(d){this.at('thump',d,9,{rate:.8})}
 ambient(mph,deer,snow){if(!this.c)return;this.set('woods',snow?.10:.30);this.set('wind',.05+mph*.022);let a=null,b=null,ar=1e9,br=1e9;for(const d of deer){const q=this.rel(d);if(d.v>4&&q.r<br){b=q;br=q.r}else if(d.v>.35&&!d.dead&&q.r<ar){a=q;ar=q.r}}this.set('steps',a?Math.min(.9,16/ar)*(snow?.4:1):0,a?a.pan:0);this.set('run',b?Math.min(1,34/br):0,b?b.pan:0)}
}
