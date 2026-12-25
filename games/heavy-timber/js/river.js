// A clear mountain river in full daylight: shallow blue water over cobbles, boulders, spruce slopes, snow peaks up the valley.
// The stand looks straight up the river. u runs up the valley from the stand, v to the right of it.
import * as THREE from '../lib/three.min.js?v=2';
import {rnd,fbm,noise,height,cover} from './world.js?v=3';
export const land={river:false};
const X0=-168,Z0=-22,YAW=284/57.29578,FX=Math.sin(YAW),FZ=-Math.cos(YAW),RX=Math.cos(YAW),RZ=Math.sin(YAW);
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const toUV=(x,z)=>[(x-X0)*FX+(z-Z0)*FZ,(x-X0)*RX+(z-Z0)*RZ],toXZ=(u,v)=>[X0+u*FX+v*RX,Z0+u*FZ+v*RZ];
const mid=u=>1.5+8*Math.sin(u*.026-.2)+44*ss(270,430,u),half=u=>13.5+3*Math.sin(u*.055+1.2)+2*ss(20,60,u)+9*ss(90,300,u);
// distance past the water's edge; negative out in the river
const edge=(u,v)=>Math.abs(v-mid(u))-half(u)+(noise(u*.23+50,v*.23+50)-.5)*3.2;
const bar=(u,v)=>1-ss(.55,1,Math.hypot((u-1)/7.4,(v-.5)/6.2)+(noise(u*.4,v*.4)-.5)*.35); // the gravel bar you sit on
export const wade=.26; // metres of water in mid river
export function riverHeight(x,z){const[u,v]=toUV(x,z),e=edge(u,v),b=bar(u,v);
 let h=e<0?-wade*ss(0,4.5,-e)-.10*noise(u*.5,v*.5)*ss(0,2,-e):.55*ss(0,3.5,e)+.9*ss(3,12,e)+.15*Math.max(0,e-6)*ss(6,16,e)+20*ss(26,120,e);
 h+=ss(2,24,e)*((fbm(u*.035+9,v*.035)-.45)*7+(fbm(u*.13,v*.13)-.5)*1.5)+(noise(u*.9,v*.9)-.5)*.10;return Math.max(h,b*(.42+.12*noise(u*.8,v*.8))+(1-b)*-9)}
export function riverCover(x,z){const[u,v]=toUV(x,z),e=edge(u,v),creek=1-ss(-1,1,e),timber=ss(12,20,e+(fbm(u*.05+3,v*.05)-.5)*26);return{field:0,lane:0,creek,meadow:(1-creek)*(1-timber),timber:timber*(1-creek)}}
export const gravel=(x,z)=>{const[u,v]=toUV(x,z);return 1-ss(1.5,7,edge(u,v)+(noise(u*.5+9,v*.5)-.5)*6)};
export const wet=(x,z)=>{const[u,v]=toUV(x,z);return edge(u,v)<0&&riverHeight(x,z)<-.05};

export const floats=(x,z,y)=>land.river&&wet(x,z)?Math.max(y,-.10):y;

// pull a point into the open river, clear of the boulders along its edge
export const toRiver=(x,z)=>{const[u,v]=toUV(x,z),c=mid(u),h=half(u)*.72;return toXZ(u,c+Math.min(h,Math.max(-h,v-c)))};

// nearest open bank, to lay out a deer that fell in the water
export const ashore=(x,z)=>{if(!land.river)return[x,z];let[u,v]=toUV(x,z);const s=Math.sign(v-mid(u))||1;for(let i=0;i<40&&edge(u,v)<8;i++)v+=s;return toXZ(u,v)};

// a boulder: a ball with flats knocked off it, softened by a little noise
function boulder(seed,detail){const R=rnd(seed),g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,cuts=[];for(let i=0;i<15;i++){const a=R()*6.283,y=R()*1.7-.7,s=Math.sqrt(Math.max(0,1-y*y));cuts.push([Math.cos(a)*s,y,Math.sin(a)*s,.52+R()*.36])}
 const n3=(x,y,z,k)=>noise(x*k+seed*7+z*k*.7,y*k+z*k*.9)-.5;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(let r=0;r<2;r++)for(const[a,b,c,d]of cuts){const o=x*a+y*b+z*c-d;if(o>0){x-=a*o*.93;y-=b*o*.93;z-=c*o*.93}}const l=Math.hypot(x,y,z),m=1+n3(x,y,z,1.7)*.20+n3(x,y,z,4.5)*.07+n3(x,y,z,11)*.028;p.setXYZ(i,x*m*1.25,y*m*.85,z*m*1.05)}
 // weld for smooth light over the worn parts
 const key=new Map(),idx=[],P=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e3)).join();let j=key.get(k);if(j===undefined){j=P.length/3;key.set(k,j);P.push(p.getX(i),p.getY(i),p.getZ(i))}idx.push(j)}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setIndex(idx);o.computeVertexNormals();return o}

export class River{
 constructor(W){this.W=W}
 async load(){const A='assets/',W=this.W,o={rep:1},n={rep:1,linear:1},[rock,rockN,cob,cobN,rip,sky]=await Promise.all([W.tex(A+'rock.webp',o),W.tex(A+'rock-n.webp',n),W.tex(A+'cobble.webp',o),W.tex(A+'cobble-n.webp',n),W.tex(A+'ripple-n.webp',n),W.tex(A+'skyriver.webp',{mir:1})]);
  W.T.skyriver=sky;W.uCob.value=cob;W.uCobN.value=cobN;this.geo=[1,2,3,4,5].map(s=>[boulder(s,W.q.litter<3000?9:14),boulder(s,4)]);
  // stone wrapped from three sides, dark and shiny where the river keeps it wet
  this.mRock=W.atm(new THREE.MeshStandardMaterial({map:rock,roughness:.92,color:0xffffff}),{key:'rock',uniforms:{uRN:{value:rockN},uRiv:W.uRiv},vh:'varying vec3 vWP,vWN;varying vec2 vS;',v:'{mat3 im=mat3(instanceMatrix);vWN=normalize(im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));vec4 w=instanceMatrix*vec4(transformed,1.);vWP=w.xyz;vS=vec2(length(im[0]),position.y);}',
   fh:'varying vec3 vWP,vWN;varying vec2 vS;uniform sampler2D uRN;uniform float uRiv;float rw;vec3 rb;',
   f:`{rb=pow(abs(normalize(vWN)),vec3(5.));rb/=rb.x+rb.y+rb.z;float k=.42;vec3 q=vWP*k;vec3 a=texture2D(map,q.zy).rgb*rb.x+texture2D(map,q.xz).rgb*rb.y+texture2D(map,q.xy).rgb*rb.z;
     vec3 q2=vWP*1.7;a*=.55+1.15*(texture2D(map,q2.zy).g*rb.x+texture2D(map,q2.xz).g*rb.y+texture2D(map,q2.xy).g*rb.z)/.40*.72;
     float line=.13+.10*sin(vWP.x*2.3+vWP.z*1.7);rw=uRiv*smoothstep(line+.10,line-.04,vWP.y);a*=mix(vec3(1.),vec3(.40,.38,.34),rw);a*=.62+.38*smoothstep(-.55,.35,vS.y);diffuseColor.rgb*=a;}`,
   fn:`{vec3 q=vWP*.42;vec2 a=(texture2D(uRN,q.zy).xy*2.-1.)*rb.x,b=(texture2D(uRN,q.xz).xy*2.-1.)*rb.y,c=(texture2D(uRN,q.xy).xy*2.-1.)*rb.z;vec3 wn=normalize(vWN+vec3(b.x+c.x,a.y+c.y,a.x+b.y)*.95);normal=normalize(mat3(viewMatrix)*wn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.87),uSnow*smoothstep(.35,.7,wn.y)*(1.-rw));}`,fr:'roughnessFactor=mix(roughnessFactor,.22,rw);'});
  // river: clear at the edges, blue-green where it deepens, broken by riffles and white round the stones
  this.mWater=W.atm(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.07,metalness:0,transparent:true,envMapIntensity:1.25}),{key:'river',uniforms:{uRip:{value:rip}},vh:'attribute vec4 aW;varying vec4 vW;varying vec3 vWP;',v:'vW=aW;vWP=position;',
   fh:'varying vec4 vW;varying vec3 vWP;uniform sampler2D uRip;float foam;float hw(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vw(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hw(i),hw(i+vec2(1,0)),f.x),mix(hw(i+vec2(0,1)),hw(i+vec2(1,1)),f.x),f.y);}',
   f:`{vec2 p=vW.xy;float t=uTime,dp=vW.z;if(dp<-.03)discard;float n=vw(vec2(p.x*.55+t*.55,p.y*1.5))*.55+vw(vec2(p.x*1.7+t*1.0,p.y*4.2))*.3+vw(vec2(p.x*5.+t*1.6,p.y*11.))*.15;
     float rif=smoothstep(.5,.85,vw(vec2(p.x*.07,p.y*.11+4.)));float fine=vw(vec2(p.x*3.+t*1.3,p.y*7.))*.6+vw(vec2(p.x*9.+t*2.2,p.y*19.))*.4;foam=smoothstep(.70,.92,n+rif*.10)*.55*smoothstep(.35,.7,fine);foam=max(foam,vW.w*smoothstep(.46,.70,n*.35+fine*.65+vW.w*.10)*.8);foam=max(foam,smoothstep(.09,.0,dp)*smoothstep(.55,.8,fine)*.5);foam*=smoothstep(-.03,.04,dp);
     float deep=1.-exp(-max(dp,0.)*6.5);vec3 c=mix(vec3(.10,.125,.10),vec3(.050,.118,.140),deep);c*=.85+.3*n;diffuseColor.rgb=mix(c,vec3(.80,.86,.88),foam);diffuseColor.a=mix(mix(.10,.80,deep),.95,foam);
     vec3 V=normalize(vFV)*mat3(viewMatrix);diffuseColor.a=mix(diffuseColor.a,1.,pow(1.-min(1.,abs(V.y)),4.)*.75)*smoothstep(-.03,.03,dp);}`,
   fn:`{vec2 p=vW.xy;float t=uTime,d=length(vFV);vec2 a=texture2D(uRip,vec2(p.x*.11+t*.055,p.y*.20)).xy*2.-1.,b=texture2D(uRip,vec2(p.x*.31+t*.17,p.y*.47+.3)).xy*2.-1.,c=texture2D(uRip,vec2(p.x*.035+t*.02,p.y*.06)).xy*2.-1.;vec2 s=(a*.55+b*.45*smoothstep(60.,8.,d)+c*.7)*.30*mix(1.,.45,smoothstep(20.,140.,d))*(1.+foam);
     vec3 wn=normalize(vec3(FX*s.x+RX*s.y,1.,FZ*s.x+RZ*s.y));normal=normalize(mat3(viewMatrix)*wn);}`.replace('FX',FX.toFixed(4)).replace('RX',RX.toFixed(4)).replace('FZ',FZ.toFixed(4)).replace('RZ',RZ.toFixed(4)),fr:'roughnessFactor=mix(.07,.7,foam);'});
  // drops thrown up by hooves and bullets
  const N=this.N=260;this.dp=new Float32Array(N*3).fill(-99);this.dv=new Float32Array(N*4);this.di=0;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.dp,3));g.setAttribute('aL',new THREE.BufferAttribute(this.dl=new Float32Array(N),1));
  this.drops=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uPx:W.flakes?.material.uniforms.uPx||{value:400},L:{value:1}},vertexShader:'attribute float aL;uniform float uPx;varying float a;void main(){vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((.03+.05*fract(aL*7.))*uPx*projectionMatrix[1][1]/-m.z,1.5,40.);a=smoothstep(0.,.3,aL);}',fragmentShader:'varying float a;uniform float L;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.72,.80,.84)*L,a*.75*smoothstep(.5,.1,r));}'}));this.drops.frustumCulled=false;this.drops.renderOrder=3;this.drops.visible=false;W.scene.add(this.drops);
  this.plan()}
 // where every stone and tree stands, once
 plan(){const R=rnd(21),S=this.stones=[],T=this.trees=[],add=(u,v,s,k,sink=.34,sq=1)=>{const[x,z]=toXZ(u,v);S.push({u,v,x,z,s,k,a:R()*6.28,t:R(),y:riverHeight(x,z)+s*(.62-sink)*sq*.85,sq})};
  // stones at your feet, then the banks, the riffles and the outcrops
  for(const[u,v,s,q]of[[6.0,-5.6,1.25,.62],[7.6,-3.2,.85,.6],[5.8,6.2,1.2,.7],[8.6,4.8,.8,.55],[3.6,-7.4,1.0,.8],[4.2,8.4,1.1,.8],[9.4,-6.8,.75,.7],[7.6,1.2,.42,.7],[6.2,3.0,.36,.8],[6.8,-.4,.33,.8]])add(u,v,s,S.length,.36,q);
  for(let i=0;i<70;i++){const u=2.5+R()*6,v=(R()*2-1)*7;add(u,v,.08+R()*R()*.26,i,.3)}
  for(let i=0;i<760;i++){const u=-14+Math.pow(R(),1.25)*380,sd=R()<.5?-1:1,e=-2.6+Math.pow(R(),1.7)*9,s=.16+Math.pow(R(),3.2)*1.75;add(u,mid(u)+sd*(half(u)+e),s*(1+u*.0035),i,.36,.7+R()*.35)}
  for(let i=0;i<30;i++){const u=24+R()*190,v=mid(u)+(R()*2-1)*half(u)*.8;add(u,v,.35+R()*R()*.8,i,.42,.7)}
  for(let i=0;i<150;i++){const u=-20+R()*370,sd=R()<.5?-1:1,e=9+R()*62;add(u,mid(u)+sd*(half(u)+e),.6+R()*R()*2.6,i,.55,.8)}
  for(let i=0;i<6000;i++){const u=-70+R()*500,sd=R()<.5?-1:1,e=8+R()*135,v=mid(u)+sd*(half(u)+e),[x,z]=toXZ(u,v),c=riverCover(x,z);if(c.timber<.35||R()>.30+.5*c.timber)continue;if(T.some(t=>Math.abs(t.x-x)<2.4&&Math.abs(t.z-z)<2.4))continue;
   const young=R()<.22||c.timber<.6&&R()<.5;T.push({x,z,y:riverHeight(x,z),k:R()<.60?5:6,s:young?.22+R()*.3:.72+R()*.62,t:R(),a:R()*6.28})}
  for(let i=0;i<460;i++){const a=(R()*2-1)*1.5,r=300+R()*190,u=Math.cos(a)*r,v=Math.sin(a)*r+mid(120);if(u>0){const[x,z]=toXZ(u,v);if(edge(u,v)>6)T.push({x,z,y:riverHeight(x,z)-1,k:5,s:1+R()*.7,t:R(),a:0})}}}
 build(x,z,ya,arc,clear,eye,spot,F,AT){
  const W=this.W,g=W.group,q=W.q,near=[],ang=(a,b)=>{const t=Math.atan2(a-x,-(b-z))-ya;return Math.abs(Math.atan2(Math.sin(t),Math.cos(t)))*57.3},phone=q.litter<3000,R=rnd(5);
  // stones, near ones in fine detail
  const B=new Map();for(const s of this.stones){const d=Math.hypot(s.x-x,s.z-z);if(ang(s.x,s.z)>arc+30&&d>14||clear&&d<7||d<2)continue;if(phone&&s.s<.3&&d>45)continue;const k=s.k%5+(d>(phone?26:55)?5:0);(B.get(k)||B.set(k,[]).get(k)).push(s);spot(s.x,s.z,s.s*1.7,.55);if(s.s>.42)near.push({x:s.x,z:s.z,y:s.y,k:3,s:s.s,r:s.s*1.1,top:s.y+s.s*.8*s.sq})}
  this.lay(g,B);
  // the water sheet follows the river, fine close by
  const P=[],A=[],I=[],us=[];for(let u=-40;u<430;u+=u<60?.55:u<130?1.4:4)us.push(u);const nv=56;us.forEach((u,j)=>{for(let i=0;i<=nv;i++){const v=mid(u)+(i/nv*2-1)*(half(u)+4),[px,pz]=toXZ(u,v);P.push(px,0,pz);A.push(u,v,-riverHeight(px,pz),0);if(j&&i){const a=j*(nv+1)+i,b=a-nv-1;I.push(b-1,a-1,b,b,a-1,a)}}});
  for(const s of this.stones){if(s.s<.3||s.y-s.s*.7>0||s.y+s.s*.8*s.sq<.05)continue;const j0=us.findIndex(u=>u>=s.u-2.5);if(j0<0)continue;for(let j=j0;j<us.length&&us[j]<s.u+1.8;j++)for(let i=0;i<=nv;i++){const o=(j*(nv+1)+i)*4,du=A[o]-s.u,dv=A[o+1]-s.v,r=Math.hypot(du<0?du*.5:du,dv)/(s.s*1.15);if(r<1.4)A[o+3]=Math.max(A[o+3],1-ss(.9,1.4,r))}} // white water trails downstream, towards you
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('aW',new THREE.Float32BufferAttribute(A,4));wg.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));wg.setIndex(I);this.mWater.side=THREE.DoubleSide;const wm=new THREE.Mesh(wg,this.mWater);wm.receiveShadow=true;wm.renderOrder=1;wm.frustumCulled=false;wm.userData.own=1;g.add(wm);
  // spruce: photographs again, the bare lower trunk sunk out of sight
  for(const t of this.trees){const d=Math.hypot(t.x-x,t.z-z),a=ang(t.x,t.z);if(d<9||a>arc+28&&d>30||clear&&d<20&&a<arc+8)continue;if(d<390)near.push({x:t.x,z:t.z,y:t.y,k:5,s:t.s,r:.35});const pine=t.k===5,A=AT.trees[pine?'pine':'cedar'],h=(pine?21:15.5)*t.s*(.9+t.t*.2),fl=t.a*7%1>.5,[u,v,w,hh]=A.r,sink=pine?.17*h:.03*h;if(d<130)spot(t.x,t.z,2.6*t.s,.55);
   const c=(pine?.74:.52)+.30*(t.t*5%1);F.push({d,p:[t.x,t.y-sink,t.z,h*A.asp*(pine?.92:.72)],b:[h,A.foot,0,0],r:fl?[u+w,v,-w,hh]:A.r,c:[c,1,0,0]})}
  // bank grass and low brush, thickest on the terrace above the stones
  this.grass(x,z,ya,arc,F,AT,.62,(px,pz,p)=>{const[u,v]=toUV(px,pz);return edge(u,v)>1.2&&bar(u,v)<.1&&gravel(px,pz)<.35+p*.5});
  W.near=near;this.drops.visible=true}
 // hand a set of stones, sorted by shape and detail, to the graphics chip
 lay(g,B){const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),C=new THREE.Color();
  for(const[k,L]of B){const m=new THREE.InstancedMesh(this.geo[k%5][k>4?1:0],this.mRock,L.length);L.forEach((s,i)=>{Q.setFromEuler(E.set((s.t-.5)*.5,s.a,(s.t*7%1-.5)*.5));M.compose(new THREE.Vector3(s.x,s.y,s.z),Q,new THREE.Vector3(s.s,s.s*s.sq,s.s));m.setMatrixAt(i,M);const c=.72+.5*(s.t*3%1);m.setColorAt(i,C.setRGB(c,c*(.96+.05*s.t),c*(.90+.12*s.t)))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m)}}
 // grey boulders lying about a stand on dry land: groups of a big one and its broken pieces
 boulders(x,z,ya,arc,n,d0,d1,F,spot,near,ok=()=>true){const R=rnd(31),B=new Map(),ph=this.W.q.litter<3000;for(let i=0;i<n;i++){const a=ya+(R()*2-1)*(arc+20)/57.3,d=d0+Math.pow(R(),.8)*(d1-d0),cx=x+Math.sin(a)*d,cz=z-Math.cos(a)*d,big=.45+R()*R()*1.5;if(!ok(cx,cz,d))continue;
   for(let j=0,m=2+R()*5|0;j<m;j++){const s=j?big*(.14+R()*.4):big,o=j?big*(1+R()*1.3):0,b=R()*6.28,X=cx+Math.sin(b)*o,Z=cz+Math.cos(b)*o,sq=.62+R()*.35,q={x:X,z:Z,s,a:R()*6.28,t:R(),sq,y:height(X,Z)+s*.22*sq},k=(i*3+j)%5+(d>(ph?26:55)?5:0);(B.get(k)||B.set(k,[]).get(k)).push(q);spot(X,Z,s*1.7,.5);if(s>.42)near.push({x:X,z:Z,y:q.y,k:3,s,r:s*1.1,top:q.y+s*.8*sq})}}this.lay(this.W.group,B)}
 // green and straw-coloured bunch grass, in drifts
 grass(x,z,ya,arc,F,AT,amount,ok,d0=5,far=150,tall=1){const R=rnd(6),n=this.W.q.grass*amount;
  const strip=(kind,full,px,pz,k,win,tint)=>{const A=AT.strips[kind],d=Math.hypot(px-x,pz-z),[u,v,w,hh]=A.r,Wd=full*k*win,h=full*k/A.asp,o=(1-win)*R(),rx=(z-pz)/d,rz=-(x-px)/d,e=Wd*.36,y0=height(px-rx*e,pz-rz*e),y1=height(px+rx*e,pz+rz*e),r=[u+w*o,v,w*win,hh];if(R()<.5){r[0]+=r[2];r[2]*=-1}F.push({d,p:[px,Math.min((y0+y1)/2,height(px,pz)+.1)-.05,pz,Wd],b:[h,.5,(y1-y0)/.72,1],r,c:[tint,1,-1,1]})};
  for(let i=0;i<n;i++){const d=d0+Math.pow(R(),1.2)*far,a=ya+(R()*2-1)*(arc+26)/57.3,px=x+Math.sin(a)*d,pz=z-Math.cos(a)*d,p=fbm(px*.08+9,pz*.08);if(p<.36||!ok(px,pz,R()))continue;
   if(R()<(p-.34)*2.2)strip('hayS',2.3,px,pz,(.7+R()*.8)*(1+d*.004)*tall,.4+R()*.5,.95+R()*.35);else strip('grassS',4.4,px,pz,(.26+R()*.30)*(1+d*.003)*tall,.35+R()*.5,.95+R()*.35)}}
 splash(x,y,z,k=1){for(let i=0,n=3+k*9;i<n;i++){const j=this.di++%this.N,a=Math.random()*6.28,r=(.3+Math.random())*k;this.dp.set([x+Math.cos(a)*.08,y+.02,z+Math.sin(a)*.08],j*3);this.dv.set([Math.cos(a)*r*.9,(.8+Math.random()*1.9)*Math.sqrt(k),Math.sin(a)*r*.9],j*4);this.dl[j]=.35+Math.random()*.45}}
 step(dt){if(!this.drops.visible)return;const p=this.dp,v=this.dv;for(let i=0;i<this.N;i++){if(this.dl[i]<=0)continue;this.dl[i]-=dt;v[i*4+1]-=6*dt;for(let k=0;k<3;k++)p[i*3+k]+=v[i*4+k]*dt;if(p[i*3+1]<-.02||this.dl[i]<=0){this.dl[i]=0;p[i*3+1]=-99}}const a=this.drops.geometry.attributes;a.position.needsUpdate=a.aL.needsUpdate=true}
}
