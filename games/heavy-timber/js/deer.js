// The whitetail: skinned photo-coat body, fur, antlers grown and scored the Boone and Crockett way, gaits and anatomy.
import * as THREE from '../lib/three.min.js';
import {rnd,mesh} from './world.js';
const V3=THREE.Vector3,IN=.0254,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;

let base,rig,W,matBody,geos={},shellTex;
export async function loadDeer(world,tick){
 W=world;const [b,j,t]=await Promise.all([mesh('deer'),fetch('assets/deer.json').then(r=>r.json()),world.tex('assets/deer.webp')]);
 const [n,ni]=new Uint32Array(b,0,2);let o=12;const take=(A,k)=>{const a=new A(b.slice(o,o+k*A.BYTES_PER_ELEMENT));o+=k*A.BYTES_PER_ELEMENT;return a};
 base={n,p:take(Float32Array,n*3),u:take(Float32Array,n*2),i:take(Uint32Array,ni),nn:take(Int8Array,n*4),si:take(Uint8Array,n*4),sw:take(Uint8Array,n*4),a:take(Uint8Array,n*4)};rig=j;
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),im=x.createImageData(256,256),R=rnd(5),g=new Float32Array(65536);for(let i=0;i<65536;i++)g[i]=R();
 for(let i=0;i<65536;i++){const y=i>>8,k=i&255,v=g[i]*.7+g[((y+1&255)<<8)+k]*.3;im.data.set([v*255,g[i]*255,0,255],i*4)}x.putImageData(im,0,0);shellTex=new THREE.CanvasTexture(c);shellTex.wrapS=shellTex.wrapT=THREE.RepeatWrapping;
 t.anisotropy=8;matBody=t;tick()}

function geometry(kind){
 if(geos[kind])return geos[kind];const k={fawn:[.80,.94,1],doe:[.80,.97,1],young:[.90,.95,0],mature:[1.10,1.03,0],heavy:[1.26,1.11,0]}[kind],p=base.p.slice();
 for(let i=0;i<base.n;i++){let x=p[i*3],y=p[i*3+1],z=p[i*3+2];
  // neck swells in the rut; does stay slim
  const s=clamp((x-.28)/.34),cx=x,cy=lerp(.80,1.06,s),w=ss(.24,.40,x)*(1-ss(.52,.64,x))*(y>.55?1:0);if(base.a[i*4+2]<60){y=lerp(y,cy+(y-cy)*k[0],w);z*=lerp(1,k[0],w);
   const trunk=(1-ss(.28,.40,x))*ss(.46,.60,y);z*=lerp(1,k[1],trunk);if(y<.74)y-=(k[1]-1)*trunk*.55*ss(.46,.62,y)*(1-Math.abs(x+.1)*.6);
   if(k[2]&&x>.58&&x<.72){const lim=1.178+.03*Math.abs(z)/.08*0;if(y>lim&&Math.abs(z)<.062)y=lim+(y-lim)*.15}}
  p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z}
 const g=new THREE.BufferGeometry(),B=(a,n,norm)=>new THREE.BufferAttribute(a,n,norm);
 g.setAttribute('position',B(p,3));g.setAttribute('uv',B(base.u,2));g.setAttribute('normal',B(base.nn,4,true));g.setAttribute('skinIndex',B(base.si,4));g.setAttribute('skinWeight',B(base.sw,4,true));g.setAttribute('aAux',B(base.a,4,true));g.setIndex(B(base.i,1));
 g.boundingSphere=new THREE.Sphere(new V3(0,.7,0),1.6);return geos[kind]=g}

function coat(o,shell=-1){
 const m=new THREE.MeshStandardMaterial({map:matBody,roughness:.86,envMapIntensity:.9});if(shell<0){m.bumpMap=matBody;m.bumpScale=1.6}
 W.atm(m,{key:shell<0?'coat2':'fur2',uniforms:{uW:{value:o.wounds},uTone:{value:o.tone},uSh:{value:shell},uNoise:{value:shellTex},uWet:{value:0}},
  vh:'attribute vec4 aAux;varying vec4 vA;varying vec3 vM;uniform float uSh;',
  v:'vA=aAux;vM=position;if(uSh>=0.){transformed+=normalize(normal.xyz)*uSh*.0125*aAux.x;transformed.x-=uSh*uSh*.006*aAux.x;transformed.y-=uSh*uSh*.004*aAux.x;}',
  fh:'varying vec4 vA;varying vec3 vM;uniform vec4 uW[2];uniform vec3 uTone;uniform float uSh;uniform sampler2D uNoise;float gW=0.;',
  f:`#include <map_fragment>
   diffuseColor.rgb*=mix(vec3(1.),uTone,step(vA.z,.1));
   if(uSh>=0.){float n=texture2D(uNoise,vMapUv*7.).r;float len=.25+.75*texture2D(uNoise,vMapUv*2.3).g;if(vA.x<.12||n*len<uSh*.62+.10)discard;diffuseColor.rgb*=.80+.34*uSh;}
   for(int i=0;i<2;i++)if(uW[i].w>0.){vec3 q=vM-uW[i].xyz;q.y=q.y>0.?q.y*1.3:q.y*.45;float d=length(q)+.012*(texture2D(uNoise,vM.xy*1.7+vM.z).r-.5);gW=max(gW,1.-smoothstep(uW[i].w*.55,uW[i].w,d));}
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.004,.003),gW*.9);`,
  fr:'roughnessFactor=mix(mix(roughnessFactor,.16,vA.y),.22,gW);',
  fe:'{float ao=vA.w;diffuseColor.rgb*=mix(1.,ao*ao,.55);float fr=pow(1.-abs(dot(normalize(vFV),normal)),3.);float bk=pow(max(dot(normalize(vFV)*mat3(viewMatrix),uSun),0.),4.);totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*(bk*fr*1.3)+vec3(.10,.11,.13)*fr);}'});
 return m}

// ---------- antlers. spec (inches): spread, L/R beams, tines [G1..], circumferences, abnormal points
export function growAntlers(b){ // b: buck record {seed, age, gene(0..1.6)}
 const R=rnd(b.seed),a=b.age,g=b.gene,L=!!b.legend;
 const mat=[0,.12,.40,.62,.82,.95,1,.98,.92,.84][Math.min(9,a)],q=mat*(.74+.34*g);
 const pts=L?6:a<=1?(R()<.55?1:2):a===2?3+(R()<.4?1:0):4+(R()<.32+g*.25?1:0)+(R()<g*.16?1:0);
 const beam=L?30.6:7+18.2*q+R()*2.2,sp=L?26.4:Math.min(beam+1,5+13.6*q*(.88+R()*.26));
 const T=[0,3+3.2*q,2+8.6*q,1+8.2*q,.5+6.2*q,4.0*q,2.6*q],vary=.88+R()*.24;
 const side=()=>{const jit=()=>L?1+(R()-.5)*.05:.91+R()*.18;return{beam:beam*(L?1+(R()-.5)*.02:.97+R()*.06),t:T.slice(1,pts).map((v,i)=>L?[8.2,14.4,13.6,11.4,7.4,3.3][i]*jit():Math.max(1,v*vary*jit())),c:[1,.86,.9,.8].map((k,i)=>(L?[6.4,5.6,5.7,5.1][i]:(1.7+3.2*q)*k*(1.04))*(.98+R()*.04))}};
 const s={spread:sp,l:side(),r:side(),ab:[]};
 if(!L&&a>=4&&R()<.16+.05*(a-4))for(let i=0;i<1+R()*3;i++)s.ab.push({side:R()<.5?'l':'r',len:1.2+R()*4.5,at:.12+R()*.7,dir:R()<.3?-1:1});
 return s}
export function score(s){
 const sum=a=>a.reduce((x,y)=>x+y,0),credit=Math.min(s.spread,Math.max(s.l.beam,s.r.beam)),c4=x=>x.c.slice(0,4),n=Math.max(s.l.t.length,s.r.t.length);
 const gross=credit+s.l.beam+s.r.beam+sum(s.l.t)+sum(s.r.t)+sum(c4(s.l))+sum(c4(s.r));let d=Math.abs(s.l.beam-s.r.beam);for(let i=0;i<n;i++)d+=Math.abs((s.l.t[i]||0)-(s.r.t[i]||0));for(let i=0;i<4;i++)d+=Math.abs(s.l.c[i]-s.r.c[i]);
 const ab=sum(s.ab.map(x=>x.len)),r=x=>Math.round(x*8)/8;const points=s.l.t.length+s.r.t.length+2+s.ab.length;
 return{gross:r(gross),diff:r(d),ab:r(ab),net:r(gross-d-ab),nt:r(gross-d+ab),points,credit:r(credit)}}
const beamPath=(L,sp,sg)=>{const k=L*IN,h=sp*IN*.5-.02,pt=[[0,0,0],[-.13,.15,.24],[-.21,.31,.62],[-.10,.46,.93],[.12,.53,1.0],[.34,.55,.86],[.48,.58,.60]].map(([x,y,z],i)=>new V3(x*k*1.02,y*k*1.02,sg*(i?.012+z*h:0)));let c=new THREE.CatmullRomCurve3(pt,false,'centripetal');const f=k/c.getLength();pt.forEach(p=>{p.x*=f;p.y*=f});c=new THREE.CatmullRomCurve3(pt,false,'centripetal');return c};
function tube(curve,rad,segs,rn,out,tone,seed){const fr=curve.computeFrenetFrames(segs),b=out.p.length/3,R=rnd(seed),ph=R()*6;
 for(let i=0;i<=segs;i++){const t=i/segs,c=curve.getPointAt(t),r0=rad(t);for(let j=0;j<rn;j++){const a=j/rn*6.28318,gro=1+.07*Math.sin(a*5+ph+t*3)*(1-t)+.05*(R()-.5),r=r0*gro,n=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));out.p.push(c.x+n.x*r,c.y+n.y*r,c.z+n.z*r);out.n.push(n.x,n.y,n.z);
   const v=clamp(tone(t))*(.86+.28*R()),d=[.125,.082,.052],e=[.66,.585,.47];out.c.push(...d.map((x,q)=>lerp(x,e[q],v)))}}
 for(let i=0;i<segs;i++)for(let j=0;j<rn;j++){const a=b+i*rn+j,k=b+i*rn+(j+1)%rn;out.i.push(a,k,a+rn,k,k+rn,a+rn)}}
let mAnt;
export function antlerMesh(s){
 const o={p:[],n:[],c:[],i:[]};let sd=3;
 for(const[side,sg]of[['l',-1],['r',1]]){const A=s[side],c=beamPath(A.beam,s.spread,sg),r1=A.c[0]*IN/6.283*1.15,r4=A.c[3]*IN/6.283*1.15;
  tube(c,t=>t<.03?r1*(1.5-t*14):lerp(r1,r4,ss(0,.6,t))*(1-ss(.60,1.02,t)*.86),44,10,o,t=>.10+.75*t*t+.2*t,sd++);
  const n=A.t.length,at=[.085,...[.36,.54,.69,.81,.90].slice(0,n-1)];
  A.t.forEach((len,i)=>{const t=at[i],b=c.getPointAt(t),L=len*IN,d=i?new V3(.10+.06*i,1,sg*(.10-.10*i)):new V3(.42,1,-sg*.10);d.normalize();const q=c.getTangentAt(t),e=b.clone().addScaledVector(d,L*.98),m=b.clone().addScaledVector(d,L*.45).add(new V3(i?-.10*L:.07*L,0,sg*.05*L));
   const tr=Math.min(lerp(r1,r4,t)*.72,.006+L*.05);tube(new THREE.CatmullRomCurve3([b,m,e]),u=>tr*(1.12-ss(.05,1,u)*1.0)*(u>.97?.4:1),12,8,o,u=>.18+.95*u+.1*t,sd++)});
  for(const a of s.ab)if(a.side===side){const b=c.getPointAt(a.at),L=a.len*IN,d=new V3(-.2,a.dir,sg*.55).normalize();tube(new THREE.CatmullRomCurve3([b,b.clone().addScaledVector(d,L*.5),b.clone().addScaledVector(d,L).add(new V3(.12*L,.1*L,0))]),u=>.0075*(1.1-u*.95),8,7,o,u=>.2+.8*u,sd++)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setIndex(o.i);g.computeVertexNormals();
 mAnt??=W.atm(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52}),{key:'ant',vh:'varying vec3 vM;',v:'vM=position;',fh:'varying vec3 vM;',f:'#include <map_fragment>\n float sg=sin(vM.x*900.+sin(vM.y*300.)*2.)*sin(vM.z*760.+vM.y*210.);diffuseColor.rgb*=.90+.16*sg;'});
 return new THREE.Mesh(g,mAnt)}

// ---------- anatomy in rest-pose model space: organ, bone, centre, radii (ellipsoid) or segment + radius
export const ORG=[
 ['heart','chest',[.185,.635,0],[.075,.062,.05]],['lungL','chest',[.10,.745,-.055],[.175,.115,.07]],['lungR','chest',[.10,.745,.055],[.175,.115,.07]],['liver','spine',[-.09,.72,0],[.055,.11,.105]],['paunch','spine',[-.28,.72,0],[.16,.14,.14]],
 ['spine','spine',[-.50,.915,0],[.24,.905,0],.026],['neckbone','neck1',[.26,.885,0],[.46,.975,0],.028],['neckbone','neck2',[.46,.975,0],[.60,1.10,0],.026],['brain','head',[.645,1.145,0],[.05,.038,.036]],
 ['shoulder','fAL',[.31,.79,-.10],[.20,.60,-.10],.035],['shoulder','fAR',[.31,.79,.10],[.20,.60,.10],.035],['leg','fBL',[.2,.6,-.09],[.24,.33,-.09],.03],['leg','fBR',[.2,.6,.09],[.24,.33,.09],.03],['leg','fCL',[.24,.33,-.09],[.26,.05,-.09],.02],['leg','fCR',[.24,.33,.09],[.26,.05,.09],.02],
 ['leg','rBL',[-.43,.6,-.1],[-.64,.4,-.09],.045],['leg','rBR',[-.43,.6,.1],[-.64,.4,.09],.045],['leg','rCL',[-.64,.4,-.09],[-.65,.07,-.08],.022],['leg','rCR',[-.64,.4,.09],[-.65,.07,.08],.022],
 ['ham','hips',[-.52,.76,0],[.17,.20,.17]],['jaw','head',[.60,1.09,0],[.84,1.03,0],.05],['neck','neck1',[.27,.80,0],[.46,.88,0],.095],['neck','neck2',[.46,.88,0],[.60,1.02,0],.075],
 ['body','chest',[.10,.76,0],[.27,.235,.175]],['body','spine',[-.22,.76,0],[.30,.215,.175]]];

export class Deer{
 constructor(rec){ // rec: {sex, age, weight, seed, gene, ant, legend}
  this.rec=rec;const R=rnd(rec.seed+11),buck=rec.sex==='buck';
  this.scale=(rec.legend?1.235:rec.age<1?.70+R()*.05:Math.pow(rec.weight/(buck?195:165),.26)*(buck?1:.93));
  this.kind=rec.legend?'heavy':rec.age<1?'fawn':!buck?'doe':rec.age<=2?'young':rec.age>=6&&rec.weight>240?'heavy':'mature';
  this.wounds=[new THREE.Vector4(0,0,0,0),new THREE.Vector4(0,0,0,0)];const d=.9+R()*.2;this.tone=rec.legend?new V3(.80,.74,.70):new V3(d*(1+R()*.06),d,d*(.96+R()*.05));
  this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);this.body.scale.setScalar(this.scale);
  this.B={};const bones=rig.names.map((n,i)=>{const b=new THREE.Bone();b.name=n;b.rotation.order='YZX';const h=rig.heads[i],p=rig.par[i];b.position.fromArray(p<0?h:h.map((v,k)=>v-rig.heads[p][k]));b.r0=b.position.clone();this.B[n]=b;return b});
  rig.par.forEach((p,i)=>p<0?this.body.add(bones[i]):bones[p].add(bones[i]));this.body.updateMatrixWorld(true);
  const inv=rig.heads.map(h=>new THREE.Matrix4().makeTranslation(-h[0],-h[1],-h[2]));this.skel=new THREE.Skeleton(bones,inv);this.inv={};rig.names.forEach((n,i)=>this.inv[n]=inv[i]);
  this.geo=geometry(this.kind);const mk=s=>{const m=new THREE.SkinnedMesh(this.geo,coat(this,s));m.bind(this.skel,new THREE.Matrix4());m.frustumCulled=false;this.body.add(m);return m};
  this.mesh=mk(-1);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mk=mk;this.shells=null;
  if(rec.ant){const a=this.ant=antlerMesh(rec.ant);a.position.set(.648-.62,1.190-1.09,0);a.scale.setScalar(1/this.scale);const s=new THREE.Group();s.add(a);for(const c of[a])c.castShadow=true;
   // seat each side on its own pedicle
   const p=a.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+Math.sign(p.getZ(i)||1)*.036*this.scale*(1-ss(0,.25,p.getY(i))*.6));this.B.head.add(s)}
  Object.assign(this,{x:0,z:0,y:0,h:0,v:0,ph:R()*6,t:R()*50,graze:0,browse:0,alert:0,lookY:0,lookP:0,flag:0,dead:0,side:1,limp:0,hunch:0,bed:0,earT:0,ear:[0,0],w:[0,0,0],R,pitch:0,roll:0,lift:0,kick:0,rub:0});
 }
 dispose(){this.root.removeFromParent();this.mesh.material.dispose();this.shells?.forEach(s=>s.material.dispose());this.ant?.geometry.dispose();this.skel.dispose()}
 fur(n){if(!n){this.shells?.forEach(s=>s.visible=false);return}if(!this.shells){this.shells=[];for(let i=0;i<n;i++){const s=this.mk((i+1)/n);s.receiveShadow=true;this.shells.push(s)}}this.shells.forEach(s=>s.visible=true)}
 pos(b,o=[0,0,0]){return new V3(...o).applyMatrix4(this.B[b].matrixWorld)}
 at(model,bone){return new V3(...model).applyMatrix4(this.inv[bone]).applyMatrix4(this.B[bone].matrixWorld)}
 get vital(){return this.at([.12,.70,0],'chest')}
 // two-bone reach in the body plane; foot target is in rest-pose coordinates of the body
 leg(front,s,tx,ty,curl,cp,px,py){
  const f=front?'f':'r',A=this.B[f+'A'+s],Bn=this.B[f+'B'+s],C=this.B[f+'C'+s],D=this.B[f+'D'+s],J=front?{a:[.31,.79],b:[.20,.60],c:[.24,.33],d:[.26,.08]}:{a:[-.52,.81],b:[-.43,.60],c:[-.64,.40],d:[-.65,.07]};
  // joint a in the moved body frame
  const c=Math.cos(cp),n=Math.sin(cp);const dx=tx-px,dy=ty-py,lx=dx*c+dy*n,ly=-dx*n+dy*c; // target in body frame relative to body pivot
  const T=[lx+(front?0:-.5),ly+(front?.86:.88)],off=T[0]-J.d[0],up=T[1]-J.d[1];
  const ra=clamp(front?off*.55+up*.55:off*.75-up*.2,-1.1,1.1),R2=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
  const e=R2([J.b[0]-J.a[0],J.b[1]-J.a[1]],ra),E=[J.a[0]+e[0],J.a[1]+e[1]],u=[J.c[0]-J.b[0],J.c[1]-J.b[1]],w=[J.d[0]-J.c[0],J.d[1]-J.c[1]],l1=Math.hypot(...u),l2=Math.hypot(...w);
  const gx=T[0]-E[0],gy=T[1]-E[1],d=clamp(Math.hypot(gx,gy),.06,(l1+l2)*.9995),ang=Math.atan2(gy,gx),k=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),sg=front?1:-1;
  const a1=ang+sg*k,r1=a1-Math.atan2(u[1],u[0]),kx=E[0]+Math.cos(a1)*l1,ky=E[1]+Math.sin(a1)*l1,a2=Math.atan2(T[1]-ky,T[0]-kx)-Math.atan2(w[1],w[0]),W2=x=>Math.atan2(Math.sin(x),Math.cos(x));
  A.rotation.z=ra;Bn.rotation.z=W2(r1-ra);C.rotation.z=W2(a2-r1);D.rotation.z=W2(-cp-a2)*(1-Math.min(1,curl*1.6))-curl*1.5}
 pose(dt){
  const B=this.B,t=this.t+=dt,v=this.v/this.scale;
  // gait weights
  const wt=[1-ss(1.9,2.7,v),ss(1.9,2.7,v)*(1-ss(4.6,6,v)),ss(4.6,6,v)],mv=ss(.02,.35,v);for(let i=0;i<3;i++)this.w[i]+=(wt[i]-this.w[i])*Math.min(1,dt*7);const[ww,tw,bw]=this.w,sm=ww+tw+bw||1;
  const G=[[.36+.22*clamp(v/1.4),.66],[.62,.46],[.95,.24]],L=(G[0][0]*ww+G[1][0]*tw+G[2][0]*bw)/sm,du=(G[0][1]*ww+G[1][1]*tw+G[2][1]*bw)/sm;
  const T=L/(du*Math.max(v,.05));if(v>.03)this.ph+=dt/T;const ph=this.ph,fr=x=>x-Math.floor(x);
  const off={FL:[.0,.0,.52],FR:[.5,.5,.60],RL:[.75,.5,.03],RR:[.25,0,.0]},pick=bw>.5?2:tw>.5?1:0;this.stand??={FL:.07-this.R()*.03,FR:-.06+this.R()*.03,RL:-.10+this.R()*.05,RR:.10-this.R()*.04};this.off??={FL:0,FR:.5,RL:.75,RR:.25};for(const k in off){let d=off[k][pick]-this.off[k];d-=Math.round(d);this.off[k]+=d*Math.min(1,dt*6)}
  const D=this.dead,bed=this.bed,al=1-D,air=bw/sm*mv,bph=fr(ph);
  // body heave
  let y=0,pit=0;const arc=Math.sin((bph-.08)*6.2832);y+=air*(.10+.16*arc);pit+=air*.20*Math.sin((bph-.33)*6.2832);
  y+=mv*(1-air)*(Math.abs(Math.sin(ph*6.2832))*.012-.018);y-=.045*this.graze+.02*this.hunch+bed*.50;pit-=.075*this.graze;pit+=this.hunch*-.06;
  y-=.16*Math.sin(clamp(D*1.6)*3.14)*(D<.62?1:0);pit-=.35*Math.sin(clamp(D*1.5)*3.14);
  const kick=this.kick>0?(this.kick-=dt,Math.sin(clamp(this.kick/.45)*3.14)):0;pit-=kick*.28;y+=kick*.05;
  const br=Math.sin(t*(1.4+v))*.0035;
  const H=B.hips;H.position.set(-.5,.88+y,0);H.rotation.z=pit;
  const flex=air*.30*Math.sin((bph+.05)*6.2832)+this.hunch*.16;B.spine.rotation.z=-flex*.5;B.chest.rotation.z=-flex*.5+br;B.spine.scale.set(1,1+br*2,1+br*3);
  // chest frame, for the forelegs
  const a1=pit,a2=a1+B.spine.rotation.z,cp=a2+B.chest.rotation.z,hx=-.5+.25*Math.cos(a1),hy=.88+y+.25*Math.sin(a1),cx=hx+.25*Math.cos(a2)+.02*Math.sin(a2),cy=hy+.25*Math.sin(a2)-.02*Math.cos(a2);
  // legs
  for(const[k,f,s]of[['FL',1,'L'],['FR',1,'R'],['RL',0,'L'],['RR',0,'R']]){
   const p=fr(ph+this.off[k]),nx=f?.26:-.65,ny=f?.08:.07;let fx,fy=0,curl=0;const S=L*mv*(this.limp===k?.45:1);
   if(p<du)fx=S*(.5-p/du);else{const q=(p-du)/(1-du),e=q*q*(3-2*q);fx=S*(e-.5);const lift=(f?.13:.11)*(1+air*1.3)*mv;fy=Math.sin(q*3.14)*lift+(this.limp===k?.06:0);curl=Math.sin(Math.min(1,q*1.25)*3.14)*mv*.75}
   let tx=nx+fx+this.stand[k]*(1-mv)*(1-bed)*al+(f?this.graze*.05*(k==='FL'?1.6:-1):0),ty=ny+fy+(D>0?0:0);
   if(kick&&!f){tx-=kick*.42;ty+=kick*.34;curl=kick*.7}
   if(this.stomp>0&&k==='FL'){const q=Math.sin(clamp(this.stomp/.5)*3.14);ty+=q*.16;curl=q*.6;tx+=q*.05}
   if(bed){const bx=f?.30:-.30,by=f?.055:.05;tx=lerp(tx,bx,bed);ty=lerp(ty,by,bed);curl=lerp(curl,f?.9:.2,bed)}
   if(D){const dx=f?.36:-.80;tx=lerp(tx,dx+(s==='L'?.06:-.05),ss(.3,1,D));ty=lerp(ty,(f?.10:.11)+.04*(s==='L'),D);curl=lerp(curl,.25,D)}
   f?this.leg(1,s,tx,ty,curl,cp,cx,cy):this.leg(0,s,tx,ty,curl,pit,-.5,.88+y);
   const A=B[(f?'fA':'rA')+s];A.rotation.x=D>.3?(s==='L'?1:-1)*-.10*ss(.4,1,D)*(this.side>0?1:1):0}
  // neck and head: absolute angles from the rest carriage
  const gz=this.graze,bz=this.browse,wa=1-ss(.5,1,this.alert),bob=ww/sm*mv*Math.sin(ph*12.566)*.035;
  let n1=lerp(-.20*mv*wa*ww,.26,this.alert),n2=lerp(-.22*mv*wa*ww,.20,this.alert),hd=lerp(.18*mv*wa*ww,-.40,this.alert)+this.lookP;
  n1+=bob;hd-=bob*.8;n1+=(tw*.10+bw*.05)/sm;const nib=gz*Math.sin(t*3.1)*.04;
  n1=lerp(n1,-1.10,gz);n2=lerp(n2,-.38,gz);hd=lerp(hd,.42+nib,gz);n1=lerp(n1,-.52,bz);n2=lerp(n2,-.30,bz);hd=lerp(hd,.30,bz);
  if(this.lip){n1=lerp(n1,.12,this.lip);n2=lerp(n2,.10,this.lip);hd=lerp(hd,.55,this.lip)}
  if(bed){n1=lerp(n1,.10,bed);n2=lerp(n2,.24,bed);hd=lerp(hd,-.30,bed)}
  if(D){const q=ss(.2,1,D);n1=lerp(n1,-.30,q);n2=lerp(n2,-.10,q);hd=lerp(hd,.16,q)}
  const ly=this.lookY*al;B.neck1.rotation.set(0,ly*.32,n1-cp*.6*al);B.neck2.rotation.set(0,ly*.33,n2);B.head.rotation.set(ly*.12,ly*.42,hd-cp*.4*al);
  // ears swivel on their own, tail flicks or flags
  if((this.earT-=dt)<0){this.earT=.5+this.R()*2.6;this.earG=[(this.R()-.4)*.9*(1-this.alert),(this.R()-.4)*.9*(1-this.alert)]}
  for(const[i,s,g]of[[0,'L',1],[1,'R',-1]]){this.ear[i]+=((this.earG?.[i]||0)-this.ear[i])*Math.min(1,dt*9);B['ear'+s].rotation.set(g*D*.3,g*(this.ear[i]+this.pin*.9||0),-(this.pin||0)*.5)}
  const fl=this.flag,wag=fl*Math.sin(t*13)*.35+(1-fl)*(Math.sin(t*.9)>.93?Math.sin(t*22)*.35:0)*al;B.tail1.rotation.set(0,wag,-2.35*fl);B.tail2.rotation.set(0,wag*.7,-.35*fl);
  // whole animal
  const r=this.root;r.position.set(this.x,this.y,this.z);r.rotation.set(0,Math.PI/2-this.h,0);const fallen=ss(.25,.92,D);
  this.body.rotation.set(fallen*1.50*this.side+this.roll,0,this.pitch*(1-fallen*.5),'ZXY');this.body.position.set(0,fallen*.165*this.scale,fallen*.45*this.side*-1*0);this.root.updateMatrixWorld(true)}
 // every organ a straight line passes, in order, with depth travelled (metres)
 trace(a,b){
  if(this._c===undefined)this._c=new V3();const c=this._c.copy(this.vital),ab=b.clone().sub(a),q=clamp(c.clone().sub(a).dot(ab)/ab.lengthSq());if(a.clone().addScaledVector(ab,q).distanceTo(c)>1.7*this.scale)return[];
  const hits=[],M=new THREE.Matrix4(),cache={};
  for(const[o,bone,p,r,rad]of ORG){const L=cache[bone]??=(()=>{M.multiplyMatrices(this.B[bone].matrixWorld,this.inv[bone]).invert();return[a.clone().applyMatrix4(M),b.clone().applyMatrix4(M)]})(),A=L[0],d=L[1].clone().sub(A),len=d.length();
   if(rad){ // segment vs segment
    const u=new V3(...r).sub(new V3(...p)),w=new V3().subVectors(A,new V3(...p)),dd=d.dot(d),uu=u.dot(u),du=d.dot(u),dw=d.dot(w),uw=u.dot(w),den=dd*uu-du*du;let s=clamp(den>1e-9?(du*uw-uu*dw)/den:0),t=clamp((du*s+uw)/uu);s=clamp((du*t-dw)/dd);
    const P=A.clone().addScaledVector(d,s),Q=new V3(...p).addScaledVector(u,t),e=P.distanceTo(Q);if(e<rad&&s>0&&s<1){const h=Math.sqrt(rad*rad-e*e)/len;hits.push({o,t:s-h,t1:s+h,p:A.clone().addScaledVector(d,s-h),q:A.clone().addScaledVector(d,s+h),bone})}}
   else{const f=(v)=>new V3((v.x-p[0])/r[0],(v.y-p[1])/r[1],(v.z-p[2])/r[2]),s=f(A),e=new V3(d.x/r[0],d.y/r[1],d.z/r[2]),aa=e.dot(e),bb=s.dot(e),cc=s.dot(s)-1,D=bb*bb-aa*cc;if(D>0){const sq=Math.sqrt(D),t0=(-bb-sq)/aa,t1=(-bb+sq)/aa;if(t0>0&&t0<1)hits.push({o,t:t0,t1,p:A.clone().addScaledVector(d,t0),q:A.clone().addScaledVector(d,Math.min(1,t1)),bone})}}}
  return hits.sort((x,y)=>x.t-y.t)}
}
// flat side silhouette for the shot report
export function silhouette(ctx,w,h,color){const s=w/1.95;ctx.fillStyle=color;ctx.beginPath();const X=i=>w*.44+base.p[i*3]*s,Y=i=>h*.985-base.p[i*3+1]*s;for(let k=0;k<base.i.length;k+=3){const a=base.i[k],b=base.i[k+1],c=base.i[k+2];if((X(b)-X(a))*(Y(c)-Y(a))-(Y(b)-Y(a))*(X(c)-X(a))<0)continue;ctx.moveTo(X(a),Y(a));ctx.lineTo(X(b),Y(b));ctx.lineTo(X(c),Y(c))}ctx.fill('nonzero');return{X:x=>w*.44+x*s,Y:y=>h*.985-y*s,s}}
