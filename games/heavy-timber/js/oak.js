// White oak ridge in real geometry: grown trees, saplings, brush, logs and loose leaves, lit and fogged like everything else.
import * as THREE from '../lib/three.min.js?v=2';
import {rnd,height,cover,fbm,creekX} from './world.js?v=3';
const D2=57.29578,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const TREE=['oakA','oakB','oakC','poleA','poleB','pineA','pineB','cedar'],RAD=[.44,.33,.56,.115,.075,.29,.21,.12],GREEN=new Set(['pineA','pineB','cedar']);
// The floor is kept open, like a real oak ridge in late fall: leaf litter, trunks, hardly any brush below head height.
// old trees a stand would be hung among: degrees from the middle of the view, metres out, which oak, size, turn
const OLD=[[-35,15,2,1,.6],[37,14,0,1.08,2.1],[31,47,2,.95,4],[-24,50,0,1.05,1],[-52,21,0,1,3],[58,23,1,1.05,5],[26,56,1,1.1,.3],[-27,40,1,1,2.2],[33,36,2,.9,1.4],[-27,63,5,1,.9],[25,68,5,1.05,2],[29,50,6,1,3.1],[-42,34,6,.95,4.4],[48,39,5,1,.2],[-37,74,6,1,1.7],[-22,58,7,.95,.4],[21,60,7,.8,2],[42,44,7,1,5],[-46,45,7,1.05,2.6],[-31,57,5,1,3.3]];
export class Ridge{
 constructor(W){this.W=W}
 async load(){
  const A='assets/',W=this.W,[j,far,evt,bark,barkN,fol,ft,fn,rt,rn,ln]=await Promise.all([fetch(A+'oak-mesh.json').then(r=>r.json()),fetch(A+'oakfar.json').then(r=>r.json()),W.tex(A+'ever.webp'),W.tex(A+'oakbark.webp',{rep:1}),W.tex(A+'oakbark-n.webp',{rep:1,linear:1}),W.tex(A+'foliage.webp'),W.tex(A+'oakfar.webp'),W.tex(A+'oakfar-n.webp',{linear:1}),W.tex(A+'oakrow.webp'),W.tex(A+'oakrow-n.webp',{linear:1}),W.tex(A+'leaves-n.webp',{rep:1,linear:1})]);
  this.far=far;W.uLeafN.value=ln;const b=Uint8Array.from(atob(j.b64),c=>c.charCodeAt(0)).buffer;this.parts={};
  for(const[n,ab]of Object.entries(j.parts))this.parts[n]=ab.map(h=>{if(!h)return null;const g=new THREE.BufferGeometry(),q=new Uint16Array(b.slice(h.o,h.o+h.n*8)),p=new Float32Array(h.n*3),e=h.s/65535;for(let i=0;i<h.n;i++)for(let k=0;k<3;k++)p[i*3+k]=h.lo[k]+q[i*4+k]*e;let o=h.o+h.n*8;
   g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b.slice(o,o+h.n*4)),4,true));o+=h.n*4;const u=new Int16Array(b.slice(o,o+h.n*4));g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(u,x=>x/2048),2));o+=h.n*4;
   g.setAttribute('aC',new THREE.BufferAttribute(new Uint8Array(b.slice(o,o+h.n*4)),4,true));o+=h.n*4;g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(o,o+h.t*12)),1));return g});
  const vh='attribute vec4 aC;varying vec4 vC;varying vec3 vWP;',
   sway='vC=aC;{vec4 w0=instanceMatrix*vec4(0.,0.,0.,1.);float w=min(length(uWind),2.5);transformed.xz+=min(aC.y,.08+.2*aC.y)*w*vec2(sin(uTime*.8+w0.x*.6+position.y*.3)*.5+sin(uTime*2.3+position.x*2.+w0.z)*.22,sin(uTime*.7+w0.z*.5+position.y*.3)*.4+sin(uTime*2.7+position.z*2.+w0.x)*.2)*.26;}vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
   fh='varying vec4 vC;varying vec3 vWP;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
  this.bark=W.atm(new THREE.MeshStandardMaterial({map:bark,normalMap:barkN,normalScale:new THREE.Vector2(1.5,1.5),roughness:.93}),{key:'obark',spec:'.35',vh,v:sway,fh,f:`vec3 al=texture2D(map,vMapUv).rgb;float br=dot(al,vec3(.33));al=mix(vec3(br),al,.75)*vec3(.80,.76,.73);al*=mix(.55,1.1,smoothstep(.12,.42,br));
    float ms=vC.z*smoothstep(.38,.68,vn(vWP.xz*3.1+vWP.y*2.)*.6+vn(vWP.xz*13.+vWP.y*9.)*.4+vC.z*.15);diffuseColor.rgb*=al;vec3 mossC=vec3(.085,.105,.022)*(.55+1.1*vn(vWP.xz*60.+vWP.y*47.));`,
   fn:`float up=(normal*mat3(viewMatrix)).y;diffuseColor.rgb=mix(diffuseColor.rgb,mossC,ms*smoothstep(-.1,.75,up));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.87),uSnow*smoothstep(.35,.75,up+vn(vWP.xz*9.)*.25));diffuseColor.rgb*=vC.x;`});
  const foliage=(fol,key,keep,thr)=>W.atm(new THREE.MeshStandardMaterial({map:fol,roughness:1,side:THREE.DoubleSide,alphaTest:.35,alphaToCoverage:true}),{key,spec:'0.',vh,v:sway,fh,f:`vec4 tx=texture2D(map,vMapUv);vec2 dx=dFdx(vMapUv)*2048.,dy=dFdy(vMapUv)*2048.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
    tx.a=min(1.,tx.a*(1.+lod*.2));diffuseColor.a*=tx.a;float gl=dot(tx.rgb,vec3(.33)),lf=smoothstep(.25,.6,(tx.r-tx.b)/max(tx.r,.01));diffuseColor.rgb*=mix(vec3(gl)*vec3(1.05,1.,.90),tx.rgb,KEEP)*mix(.30,.85,lf)*(.75+.5*h2(floor(vWP.xz*1.7)));`.replace('KEEP',keep),
   fn:`diffuseColor.rgb*=vC.x;float upL=abs((normal*mat3(viewMatrix)).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.87),uSnow*smoothstep(.45,.9,upL)*.4);`,
   // light coming through a dead leaf from behind
   fe:'{vec3 vd=normalize(vFV)*mat3(viewMatrix);float thru=pow(max(dot(vd,uSun),0.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(.03+THR*thru)*lf*vC.x*(1.-uSnow*.5);}'.replace('THR',thr)});
  this.leaf=foliage(fol,'oleaf','.50','.34');this.needle=foliage(evt,'oneed','.85','.16');this.needle.color.setRGB(1.75,1.85,1.6);this.pbark=this.bark.clone();this.pbark.onBeforeCompile=this.bark.onBeforeCompile;this.pbark.customProgramCacheKey=this.bark.customProgramCacheKey;this.pbark.color.setRGB(1.12,.84,.68);
  this.bark.userData.depth=this.depth(vh,sway);this.leaf.userData.depth=this.depth(vh,sway,fol);this.pbark.userData.depth=this.bark.userData.depth;this.needle.userData.depth=this.depth(vh,sway,evt);
  // the far ranks reuse the picture-forest shader with photographs of these same models
  const f=W.mForest;this.mFar=f.clone();this.mFar.uniforms={...f.uniforms,tT:{value:ft},tN:{value:fn},sT:{value:rt},sN:{value:rn}};
 }
 depth(vh,v,map){const u=this.W.u,m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:map||null,alphaTest:map?.4:0,side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform vec2 uWind;'+vh).replace('#include <begin_vertex>','#include <begin_vertex>\n'+v)};m.customProgramCacheKey=()=>'od'+!!map;return m}
 // fill the view around a new eye point
 build(x,z,yaw,arc,clear,eye,spot,shoot){
  const W=this.W,q=W.q,g=W.group,ya=yaw/D2,R=rnd(41),I={},near=[],F=[],far=this.far,phone=q.litter<3000,l0=phone?17:27,l1=phone?48:72;
  const put=(n,px,py,pz,s,a,tint=1,tx=0,tz=0,bare=0)=>(I[n]??=[]).push([px,py,pz,s,a,tint,tx,tz,bare]);
  const at=(deg,d)=>{const a=ya+deg/D2;return[x+Math.sin(a)*d,z-Math.cos(a)*d]},ang=(a,b)=>{const t=Math.atan2(a-x,-(b-z))-ya;return Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))*D2};
  const tree=(px,pz,k,s,a,hero)=>{const d=Math.hypot(px-x,pz-z),y=height(px,pz);if(d<390)near.push({x:px,z:pz,y:y-.1,k:0,s:RAD[k]*s/.34,a,t:.5});
   if(d<95){spot(px,pz,k===7?1.2*s:k<3||k>4?1.1*s:.4,.62);spot(px,pz,k<3||k>4?3*s:1,.2)}
   if(k===7&&d>120)return;if(d<l1||k===7)put(TREE[k]+(d<l0?'.0':'.1'),px,y,pz,s,a,.8+.4*(a*7%1),0,0,k<5&&a*13%1<.72);
   else{const f=far[k===4?'poleA':TREE[k]],h=f.h*s*(k===4?.76:1),fl=a*5%1>.5,[u,v,w,hh]=f.r;F.push({d,p:[px,y-.1,pz,h*f.asp],b:[h,.5,0,0],r:fl?[u+w,v,-w,hh]:f.r,c:[.8+.35*(a*3%1),.55,0,0]})}};
  if(!clear)for(const[deg,d,k,s,a]of OLD)tree(...at(deg,d),k,s,a,1);
  const c0=cover(x+45*Math.sin(ya),z-45*Math.cos(ya));
  for(const t of W.trees){const d=Math.hypot(t.x-x,t.z-z);if(d>395||d<6)continue;const a=ang(t.x,t.z);if(!clear&&a<15&&d<90)continue; // the view to the far slope is kept open
   if(a>arc+32&&d>40)continue;if(a<arc+8&&(clear?clear(t,d,a):shoot(t,d,t.x-x,t.z-z,c0)))continue;if(near.some(n=>Math.hypot(n.x-t.x,n.z-t.z)<(d<75?6.5:3.4)))continue;
   const k=t.k===5||t.k<4&&t.t<.2?(t.t>.45||t.t<.1?5:6):t.k===6?7:t.k===4?4:t.k===7?3+(t.t>.5):t.t>.86?2:t.t>.45?0:1;tree(t.x,t.z,k,k===7?.55+t.t*.6:t.s*(k>2?1:.98),t.a)}
  const ok=(c,px,pz)=>c.timber>.55&&c.field<.2&&Math.abs(px-creekX(pz))>4,free=(px,pz,r)=>!near.some(n=>Math.hypot(n.x-px,n.z-pz)<r);
  const scatter=(n,d0,d1,pw,wide,fn)=>{for(let i=0;i<n;i++){const d=d0+Math.pow(R(),pw)*(d1-d0),[px,pz]=at((R()*2-1)*(arc+wide),d);if(ok(cover(px,pz),px,pz))fn(px,height(px,pz),pz,d,i)}};
  const K=phone?.5:1;
  if(!clear){
   for(const[deg,d,n,s,a]of[[-24,31,'log0',1,.42],[17,27,'log1',1.1,-.6],[-34,28,'log0',.9,1.1]]){const[px,pz]=at(deg,d),c=Math.cos(a-ya),e=Math.sin(a-ya);const y0=height(px-c*2,pz+e*2),y1=height(px+c*2,pz-e*2);put(n,px,(y0+y1)/2-.07,pz,s,a-ya,1,0,Math.atan2(y1-y0,4));spot(px,pz,1.6,.5);spot(px-c*2,pz+e*2,1.2,.45);spot(px+c*2,pz-e*2,1.2,.45)}
   // seedling oaks keep their dead leaves all winter; they stand in loose groups and leave the lanes open
   scatter(420*K,30,85,.8,22,(px,y,pz,d,i)=>{const p=fbm(px*.075+5,pz*.075+2);const lane=Math.abs(Math.sin((Math.atan2(px-x,pz-z))*4.5))<.45;if(p<(lane?.66:.50)||!free(px,pz,.8))return;const n=R()<.38?0:R()<.55?1:R()<.6?2:3;put('sap'+n+(d<(phone?15:30)?'.0':'.1'),px,y,pz,(.75+R()*.6)*(lane?.7:1),R()*6.28,.75+R()*.5);spot(px,pz,.35,.3)});
   scatter(260*K,20,85,.8,22,(px,y,pz,d)=>{if(fbm(px*.06+15,pz*.06+4)<.49)return;put('bush'+(R()*2|0),px,y,pz,.4+R()*.5,R()*6.28,.7+R()*.5);spot(px,pz,.55,.35)});
  }
  // young cedars and pines coming up in loose bunches under the oaks
  if(!clear)scatter(200,36,130,.75,24,(px,y,pz,d)=>{const lane=Math.abs(Math.sin(Math.atan2(px-x,pz-z)*4.5))<.42;if(fbm(px*.045+31,pz*.045+7)<(d<85&&lane?.70:.52)||!free(px,pz,1.6))return;const s=.2+R()*R()*.65;put('cedar.'+(d<l0?0:1),px,y,pz,s,R()*6.28,.75+R()*.45);spot(px,pz,1.5*s,.6)});
  scatter(90*K,3,60,.9,22,(px,y,pz)=>{const n=R()<.22?0:R()<.45?1:2;put('limb'+n,px,y,pz,.7+R()*.5,R()*6.28,.7+R()*.5);spot(px,pz,.5,.16)});
  scatter(q.litter*1.5,2,clear?22:75,clear?1.2:1.12,16,(px,y,pz,d,i)=>{const e=.3,gx=(height(px+e,pz)-height(px-e,pz))/.6,gz=(height(px,pz+e)-height(px,pz-e))/.6;put('lit'+i%4,px,y,pz,(.7+R()*.45)*(1+d*.004),R()*6.28,.42+R()*.4,Math.atan(gz),-Math.atan(gx))});
  // leaves drift up against every trunk
  for(const t of near){const d=Math.hypot(t.x-x,t.z-z),r=.34*t.s;if(d>60)continue;for(let i=0,n=(r>.2?34:9)*K*(clear?.5:1);i<n;i++){const a=R()*6.28,e=r*(1.15+R()*R()*1.7),px=t.x+Math.sin(a)*e,pz=t.z+Math.cos(a)*e;put('lit'+(i&3),px,height(px,pz)+.05*Math.max(0,1.9-e/r)*(r>.2),pz,1+R()*.4,R()*6.28,.42+R()*.4,(R()-.5)*.7,(R()-.5)*.7)}}
  // brush and more of the same trees fading out behind
  const row=(px,pz,k,lt)=>{const d=Math.hypot(px-x,pz-z),r=[...far.row.r],w=5.2*k,win=.45+R()*.5,o=(1-win)*R();r[0]+=r[2]*o;r[2]*=win;if(R()<.5){r[0]+=r[2];r[2]*=-1}F.push({d,p:[px,height(px,pz)-.12,pz,w*win],b:[w/far.row.asp,.5,0,1],r,c:[.7+R()*.4,lt,0,1]})};
  scatter(phone?170:300,clear?14:95,190,.9,14,(px,y,pz,d)=>row(px,pz,(.5+R()*.5)*(d>85?1.3:.8),.5));
  for(let i=0;i<q.far;i++){const d=230+R()*200,[px,pz]=at((R()*2-1)*(arc+34),d),k=[0,1,2,5,6,5][R()*6|0],f=far[TREE[k]],h=f.h*(1+R()*.35),[u,v,w,hh]=f.r;F.push({d,p:[px,height(px,pz)*.5+W.focus.y*.5-2,pz,h*f.asp],b:[h,.5,0,0],r:R()<.5?[u+w,v,-w,hh]:f.r,c:[.85+R()*.2,.4,0,0]})}
  // hand each kind to the graphics chip in one go
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();let tris=0;
  for(const[n,All]of Object.entries(I))this.parts[n].forEach((geo,i)=>{if(!geo)return;const L=i?All.filter(l=>!l[8]):All;if(!L.length)return;const gr=GREEN.has(n.split('.')[0]),mat=i?gr?this.needle:this.leaf:gr?this.pbark:this.bark,m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach(([px,y,pz,s,a,t,tx,tz],j)=>{E.set(tx,0,tz,'XZY');Q.setFromEuler(E).multiply(new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP,a));if(n.startsWith('log')){E.set(0,a,tz,'YXZ');Q.setFromEuler(E)}M.compose(P.set(px,y,pz),Q,S.setScalar(s));m.setMatrixAt(j,M);m.setColorAt(j,C.setRGB(t,t*(.97+.06*(a%1)),t*(.92+.12*(a*3%1))))});
   m.castShadow=n[0]!=='l'||n.startsWith('log');m.receiveShadow=true;m.customDepthMaterial=mat.userData.depth;m.frustumCulled=false;g.add(m);tris+=geo.index.count/3*L.length});
  this.tris=tris;this.count=Object.fromEntries(Object.entries(I).map(([n,L])=>[n,[L.length,L.length*this.parts[n].reduce((a,g)=>a+(g?g.index.count/3:0),0)]]));W.near=near;return F}
}
