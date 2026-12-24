const YD=.9144,FPS=.3048;
// ---- ballistics: G1 drag, gravity and wind, SI units
const G1=[[0,.2629],[.5,.2032],[.7,.2165],[.8,.2546],[.875,.3084],[.925,.3734],[.95,.4084],[.975,.4448],[1,.4805],[1.05,.5427],[1.1,.5883],[1.2,.6393],[1.3,.6589],[1.4,.6621],[1.5,.6573],[1.6,.6474],[1.8,.621],[2,.5934],[2.2,.5694],[2.5,.5397],[3,.5133],[3.5,.5018],[4,.5006],[5,.4988]];
function cd(m){for(let i=1;i<G1.length;i++)if(m<=G1[i][0]){const a=G1[i-1],b=G1[i];return a[1]+(b[1]-a[1])*(m-a[0])/(b[0]-a[0])}return .4988}
const RHO=1.27,SND=334;
export function step(s,w,bc,dt){ // s:{p,v} arrays, w: wind vector
 const rx=s.v[0]-w[0],ry=s.v[1]-w[1],rz=s.v[2]-w[2],v=Math.hypot(rx,ry,rz),k=RHO*Math.PI*cd(v/SND)/(8*bc*703.07)*v;
 const ax=-k*rx,ay=-k*ry-9.81,az=-k*rz;
 for(let i=0;i<3;i++){const a=[ax,ay,az][i];s.p[i]+=s.v[i]*dt+.5*a*dt*dt;s.v[i]+=a*dt}
}
export const SIGHT=.045;
const cache={};
function fly(v0,bc,ang,dist,cross=0){const s={p:[0,-SIGHT,0],v:[v0*Math.cos(ang),v0*Math.sin(ang),0]};let t=0;while(s.p[0]<dist&&t<3){const dt=Math.min(.002,(dist-s.p[0]+1e-4)/s.v[0]);step(s,[0,0,cross],bc,dt);t+=dt}return{y:s.p[1],z:s.p[2],v:Math.hypot(...s.v),t}}
export function zeroAngle(g,zeroYd){const k=g.v+'|'+g.bc.toFixed(3)+'|'+zeroYd;if(cache[k])return cache[k];let a=0;for(let i=0;i<8;i++)a-=fly(g.v*FPS,g.bc,a,zeroYd*YD).y/(zeroYd*YD);return cache[k]=a}
export function solve(g,zeroYd,yd,windMph=0){const r=fly(g.v*FPS,g.bc,zeroAngle(g,zeroYd),yd*YD,windMph*.44704);const f=r.v/FPS;return{drop:r.y/.0254,drift:r.z/.0254,fps:f,energy:g.gr*f*f/450240,t:r.t,moaDrop:Math.atan2(-r.y,yd*YD)*3437.75,moaDrift:Math.atan2(r.z,yd*YD)*3437.75}}
