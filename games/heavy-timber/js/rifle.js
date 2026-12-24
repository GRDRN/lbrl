// The rifle in your hands: stock lofted from cross sections, metal turned on a lathe, scope with rings, dials and glass.
// Bore runs along z at y = 0 with the muzzle toward -z. Metres throughout.
import * as THREE from '../lib/three.min.js?v=2';
import {rnd} from './world.js?v=2';
const N=256,wrap=(t,x,y)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8;t.needsUpdate=true;return t};
// normal map from a height function
const bumps=(f,x,y,k=1)=>{const h=new Float32Array(N*N),d=new Uint8Array(N*N*4),q=rnd(5);for(let i=0;i<N*N;i++)h[i]=f(i%N,i/N|0,q)*k;
 for(let v=0;v<N;v++)for(let u=0;u<N;u++){const a=h[v*N+(u+1)%N]-h[v*N+(u+N-1)%N],b=h[(v+1)%N*N+u]-h[(v+N-1)%N*N+u],l=Math.hypot(a,b,1),i=(v*N+u)*4;d[i]=127.5-a/l*127;d[i+1]=127.5-b/l*127;d[i+2]=127.5+127/l;d[i+3]=255}
 const t=new THREE.DataTexture(d,N,N);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;return wrap(t,x,y)};
// painted map: lettering, smudges
const paint=(w,h,f,srgb)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const smudge=()=>paint(512,512,(x,w,h)=>{const q=rnd(9);x.fillStyle='#8c8c8c';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){const r=8+q()*60,a=q()*w,b=q()*h,g=x.createRadialGradient(a,b,0,a,b,r),v=q()<.5?60:215;g.addColorStop(0,`rgba(${v},${v},${v},.13)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(a-r,b-r,2*r,2*r)}
 for(let i=0;i<900;i++){const v=q()<.5?70:200;x.strokeStyle=`rgba(${v},${v},${v},${.05+q()*.16})`;x.lineWidth=.5+q()*.6;const a=q()*w,b=q()*h,l=6+q()*60;x.beginPath();x.moveTo(a,b);x.lineTo(a+(q()-.5)*l*.3,b+l);x.stroke()}});
const pebble=(x,y,q)=>{const k=6.2832/N;return Math.sin(x*k*16+Math.sin(y*k*8)*2)*Math.sin(y*k*16+Math.sin(x*k*8)*2)*.6+q()*.5};
let TX;const tex=()=>TX??={smudge:wrap(smudge(),2,2),blast:bumps((x,y,q)=>q()*.13,5,5),pebble:bumps(pebble,9,26,1),pores:bumps((x,y,q)=>q()<.03?-1.2*q():0,3,3,.5),
 // cut checkering: rows of little diamonds
 check:bumps((x,y)=>{const a=(x+y)%16/16,b=(x-y+N)%16/16;return 5*(Math.min(a,1-a)+Math.min(b,1-b))},7,12,1),
 // straight knurl for dials, fluting for the focus ring
 knurl:bumps(x=>Math.abs(Math.sin(x*Math.PI/16))*4,6,1)};

const smooth=(L,m)=>{ // sections joined by a gentle curve
 const out=[];for(let i=0;i<L.length-1;i++){const a=L[Math.max(0,i-1)],b=L[i],c=L[i+1],d=L[Math.min(L.length-1,i+2)],n=Math.max(1,Math.ceil(Math.abs(c[0]-b[0])/m));for(let k=0;k<n;k++){const t=k/n,h=c[0]-b[0];out.push(b.map((v,j)=>{if(!j)return v+h*t;const m0=(c[j]-a[j])/(c[0]-a[0]||1)*h*.8,m1=(d[j]-v)/(d[0]-b[0]||1)*h*.8;return(2*t**3-3*t*t+1)*v+(t**3-2*t*t+t)*m0+(3*t*t-2*t**3)*c[j]+(t**3-t*t)*m1}))}}out.push(L.at(-1));return out};
// skin over cross sections [z, top, bottom, half width, squareness]; a0..a1 cuts a panel out of it, lift raises it off the surface
function loft(L,{n=40,a0=-Math.PI/2,a1=Math.PI*1.5,lift=0,step=.012,caps=true,x=0}={}){
 const S=smooth(L,step),P=[],U=[],I=[],row=n+1,full=a1-a0>6.2;
 for(const[z,t,b,w,p]of S)for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,c=Math.cos(a),s=Math.sin(a),e=2/p;P.push(x+Math.sign(c)*Math.abs(c)**e*(w+lift),(t+b)/2+Math.sign(s)*Math.abs(s)**e*((t-b)/2+lift),z);U.push(z*2.4,i/n*.42)}
 for(let j=0;j<S.length-1;j++)for(let i=0;i<n;i++){const a=j*row+i,b=a+row;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();if(caps&&full)for(const e of[0,S.length-1]){const o=P.length/3,[z,t,b]=S[e];P.push(x,(t+b)/2,z);U.push(0,0);for(let i=0;i<=n;i++){const k=(e*row+i)*3;P.push(P[k],P[k+1],P[k+2]);U.push(P[k]*4,P[k+1]*4)}for(let i=0;i<n;i++)e?I.push(o,o+1+i,o+2+i):I.push(o,o+2+i,o+1+i)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 if(full){const q=g.attributes.normal;for(let j=0;j<S.length;j++){const a=j*row,b=a+n,x=q.getX(a)+q.getX(b),y=q.getY(a)+q.getY(b),z=q.getZ(a)+q.getZ(b),l=Math.hypot(x,y,z)||1;q.setXYZ(a,x/l,y/l,z/l);q.setXYZ(b,x/l,y/l,z/l)}}
 return g}
// lathe work along z from [z, r] corners; every corner gets a small rubbed-bright chamfer
function turn(L,n=40,ch=.0005){
 const Q=[],bright=[];L.forEach(([z,r],i)=>{const a=L[i-1],b=L[i+1];if(!a||!b){Q.push([z,r]);bright.push(0);return}const u=[z-a[0],r-a[1]],w=[b[0]-z,b[1]-r],lu=Math.hypot(...u),lw=Math.hypot(...w),dot=(u[0]*w[0]+u[1]*w[1])/(lu*lw);if(dot>.93){Q.push([z,r]);bright.push(0);return}const c=Math.min(ch,lu*.3,lw*.3),out=u[0]*w[1]-u[1]*w[0]<0?1:0;Q.push([z-u[0]/lu*c,r-u[1]/lu*c],[z+w[0]/lw*c,r+w[1]/lw*c]);bright.push(out*2,out*2)});
 const P=[],U=[],C=[],I=[];let v=0;for(let j=0;j<Q.length-1;j++){const[z0,r0]=Q[j],[z1,r1]=Q[j+1],b=bright[j]&&bright[j+1]&&Math.hypot(z1-z0,r1-r0)<ch*2?1.9:1;for(let i=0;i<=n;i++){const a=i/n*6.28319,s=Math.sin(a),c=Math.cos(a);P.push(s*r0,c*r0,z0,s*r1,c*r1,z1);U.push(i/n,z0*8,i/n,z1*8);for(let k=0;k<6;k++)C.push(b)}for(let i=0;i<n;i++){const a=v+i*2;I.push(a,a+1,a+2,a+2,a+1,a+3)}v+=2*(n+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 const q=g.attributes.normal;for(let j=0;j<Q.length-1;j++)for(const k of[0,1]){const a=(j*2*(n+1)+k)*3,b=a+n*6;for(let e=0;e<3;e++)q.array[b+e]=q.array[a+e]}return g}
const col=(g,v=1)=>{g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(v),3));return g};

export function buildRifle(root,gun,scope,up,walnut){
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});root.clear();
 const T=tex(),lk=gun.look,kind=lk.stock,act=gun.action,wood=kind==='wood',M=(o)=>new THREE.MeshStandardMaterial({vertexColors:true,...o});
 const steel=M({color:0x4a4a4b,metalness:.72,roughness:.55,roughnessMap:T.smudge,normalMap:T.blast,normalScale:new THREE.Vector2(.4,.4),envMapIntensity:2.0}),
  anod=M({color:0x2c2c2d,metalness:.45,roughness:.72,roughnessMap:T.smudge,normalMap:T.blast,envMapIntensity:2.4}),
  knurl=M({color:0x313131,metalness:.5,roughness:.5,normalMap:T.knurl,envMapIntensity:2.4}),
  bright=M({color:0xaab0b4,metalness:.95,roughness:.5,roughnessMap:T.smudge,envMapIntensity:1.7}),
  rubber=M({color:0x191a1b,roughness:.82,envMapIntensity:1.5}),dark=M({color:0x050505,roughness:.9,envMapIntensity:.4}),
  stockC=wood?{map:walnut,color:0xe0b48e,roughness:.38,normalMap:T.pores,envMapIntensity:1.7}:{color:kind==='chassis'?0x6b6654:0x474c42,roughness:.74,normalMap:T.pebble,envMapIntensity:1.6},
  stock=M(stockC),grip=M({...stockC,normalMap:T.check,normalScale:new THREE.Vector2(1.1,1.1),color:wood?0xb08a6e:0x3d4138,roughness:.6});
 const add=(g,m,x=0,y=0,z=0)=>{if(!g.attributes.color)col(g);const k=new THREE.Mesh(g,m);k.position.set(x,y,z);k.frustumCulled=false;k.receiveShadow=true;root.add(k);return k},box=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z),
  screw=(x,y,z,dir,r=.0024)=>{const k=add(turn([[0,.0002],[0,r*.52],[.0004,r*.56],[.0016,r*.56],[.0016,r],[-.0012,r]].map(([a,b])=>[a*-1,b]).reverse(),16,.0002),knurl,x,y,z);k.lookAt(k.position.x+dir[0],k.position.y+dir[1],k.position.z+dir[2]);return k};
 const L=lk.barrel,fat=lk.fat?1.3:1,tip=-.18-L;
 // ---- barrel with a recessed crown, tapering from a stiff shank
 add(turn([[tip+.004,.0036*fat],[tip+.004,.0062*fat],[tip,.0072*fat],[tip,.0086*fat],[tip+.30,.0094*fat],[-.33,.0112*fat],[-.245,.0148],[-.18,.0152]],36),steel);
 if(up.can)add(turn([[tip-.15,.004],[tip-.15,.0165],[tip-.147,.019],[tip+.012,.019],[tip+.016,.0165],[tip+.03,.0165],[tip+.03,.009]],36,.0008),anod);
 // ---- stock
 const lever=act==='Lever',pump=act==='Pump',hump=lever||pump;
 const butt=[[.045,-.004,-.052,.0195,2.3],[.085,-.015,-.062,.0172,2.1],[.125,-.022,-.084,.0182,2.1],[.165,-.017,-.080,.0190,2.2],[.22,-.007,-.090,.0205,2.3],[.39,-.013,-.135,.0215,2.4]];
 const fore=kind==='chassis'?[[-.50,-.004,-.046,.0205,5],[-.49,0,-.050,.0225,6],[-.22,.001,-.054,.0235,6],[-.10,.001,-.060,.0240,5],[.0,0,-.058,.0230,4]]:[[-.475,-.007,-.028,.0125,2.1],[-.468,-.003,-.035,.0168,2.2],[-.44,-.001,-.040,.0190,2.4],[-.30,.001,-.046,.0207,2.5],[-.20,.002,-.054,.0226,2.8],[-.10,.002,-.060,.0236,3],[0,.001,-.058,.0230,2.7]];
 if(!hump){const S=[...fore,...butt];add(loft(S),stock);
  add(loft([[-.4745,.0004,-.010,.0125*fat,2.2],[-.25,.0022,-.010,.0165,2.2],[-.20,.0028,-.010,.0178,2.4]],{step:.03}),dark); // shadow gap where the barrel floats
  if(kind==='chassis'){for(let i=0;i<5;i++)for(const s of[-1,1])add(loft([[0,-.019,-.027,.0022,2],[.004,-.017,-.029,.0022,2],[.028,-.017,-.029,.0022,2],[.032,-.019,-.027,.0022,2]],{n:12,x:s*.0226}),dark,0,0,-.47+i*.046)}
  else for(const s of[0,1]){const A=s?[.62,1.30]:[-.30,.38];add(loft(S.filter(q=>q[0]>=-.44&&q[0]<=-.2),{n:14,a0:A[0]*Math.PI,a1:A[1]*Math.PI,lift:.0004}),grip);const B=smooth(S,.01).filter(q=>q[0]>.075&&q[0]<.15);add(loft(B,{n:14,a0:(s?.72:-.22)*Math.PI,a1:(s?1.22:.28)*Math.PI,lift:.0004}),grip)}
  add(turn([[-.006,.0035],[-.003,.0052],[.003,.0052],[.006,.0035]],16),steel,0,-.043,-.40)}
 else{add(loft([[.03,.004,-.044,.0135,2.6],...butt.slice(1)]),stock);const f=pump?[[-.52,-.012,-.040,.0185,2.4],[-.51,-.010,-.044,.0205,2.6],[-.35,-.010,-.046,.0210,2.6],[-.34,-.012,-.042,.0190,2.4]]:[[-.44,-.003,-.034,.0155,2.4],[-.43,-.001,-.037,.0175,2.5],[-.30,0,-.042,.0195,2.6],[-.19,.002,-.044,.0185,2.8]];add(loft(f),stock);
  if(pump)for(let i=0;i<11;i++)add(loft([[0,-.0095,-.0465,.0212,2.6],[.002,-.0088,-.0474,.0220,2.6],[.006,-.0088,-.0474,.0220,2.6],[.008,-.0095,-.0465,.0212,2.6]],{n:32}),grip,0,0,-.50+i*.0135);
  // magazine tube, cap and band under the barrel
  const e=pump?-.56:tip+.03;add(turn([[e-.012,.003],[e-.012,.0085],[e,.0105],[e+.004,.0105],[e+.004,.0092],[-.18,.0092]],28),steel,0,-.0245*(pump?1:.86));if(lever)for(const z of[tip+.075,-.445])add(loft([[z,.0125,-.034,.0128,2.2],[z+.012,.0125,-.034,.0128,2.2]],{step:.01}),steel);
  // slab-sided receiver, hammer, ejection port and lever
  add(loft([[-.19,.016,-.050,.0165,5],[-.186,.018,-.052,.0180,6],[.0,.018,-.052,.0180,6],[.03,.008,-.050,.0150,5],[.046,-.004,-.046,.0120,4]],{step:.02}),steel);
  for(const[y,z]of[[-.035,-.16],[-.035,-.03],[-.012,-.01]])for(const s of[-1,1])screw(s*.0184,y,z,[s,0,0],.0032);
  if(lever){const h=add(loft([[0,.012,-.012,.004,3],[.006,.014,-.010,.004,3],[.014,.010,-.002,.0045,3]],{n:16}),steel,0,.016,.032);h.rotation.x=-.5;add(new THREE.TorusGeometry(.030,.0038,10,28,Math.PI*1.25),steel,0,-.080,.055).rotation.set(0,Math.PI/2,.4)}}
 // ---- bolt action: round receiver, bolt body in the port, shroud, swept handle and safety
 if(!hump){const R=[[-.205,.0158,-.018,.0160,2],[-.195,.0168,-.020,.0170,2.1],[-.02,.0168,-.020,.0170,2.1],[.018,.0150,-.020,.0160,2.1],[.040,.006,-.018,.0125,2.2],[.062,-.002,-.018,.0070,2.2]];add(loft(R,{step:.01}),steel);
  add(loft([[-.150,.0168,-.020,.0170,2.1],[-.065,.0168,-.020,.0170,2.1]],{n:14,a0:.06*Math.PI,a1:.40*Math.PI,lift:.0003,step:.05}),dark);add(turn([[-.146,.0085],[-.146,.0118],[-.069,.0118],[-.069,.0085]],28),bright,.0062,.0046,0);
  add(turn([[.012,.0118],[.050,.0122],[.066,.0105],[.074,.0075],[.074,.004],[.079,.0036],[.080,.0004]],28,.0008),anod,0,.0045,0);
  const c=new THREE.CatmullRomCurve3([[.010,.004,.020],[.024,.001,.022],[.038,-.010,.027],[.047,-.024,.033]].map(p=>new THREE.Vector3(...p)));add(new THREE.TubeGeometry(c,18,.0042,12),steel);const k=add(turn([[-.004,.0042],[.001,.0060],[.007,.0098],[.013,.0104],[.018,.0086],[.0208,.0045],[.0214,.0003]],24),knurl,.047,-.024,.033);k.lookAt(k.position.clone().add(new THREE.Vector3(.009,-.014,.006)));
  const s=add(loft([[0,.002,-.002,.0025,3],[.010,.003,-.002,.0035,3],[.016,.0045,-.001,.0035,3]],{n:14}),steel,.0135,.004,.046);s.rotation.x=.25}
 if(!lever){const y=hump?.018:.0168; // rail with cross slots
  add(loft([[-.185,y+.0045,y-.004,.0078,6],[.0,y+.0045,y-.004,.0078,6]],{step:.2}),anod);for(let i=0;i<17;i++)box(.0212,.0036,.0052,anod,0,y+.0062,-.180+i*.0108)}
 // ---- sights or glass
 root.lens=null;
 if(scope.id==='iron'){const f=box(.0024,.013,.007,steel,0,.0165,tip+.03);box(.010,.004,.03,steel,0,.0098,tip+.03);add(new THREE.SphereGeometry(.0017,12,8),M({color:0xe8e2cf,roughness:.4}),0,.0232,tip+.034);const b=lk.lever?-.27:-.23;for(const s of[-1,1])box(.0062,.007,.003,steel,s*.0048,.0215,b);box(.016,.004,.003,steel,0,.0165,b);box(.012,.004,.045,steel,0,.0138,b-.02);return}
 const big=scope.max>10,o=scope.id==='s525'?.0325:big?.0300:.0250,ty=lever?.047:.0475,z0=-.080,t=.0150,S=new THREE.Group();S.position.set(0,ty,z0);root.add(S);const on=(g,m,x=0,y=0,z=0)=>{const k=add(g,m,x,y,z);S.add(k);return k};
 on(turn([[-.172,o*.80],[-.166,o*.86],[-.180,o*.90],[-.180,o],[-.150,o],[-.1495,o*.975],[-.1465,o*.975],[-.146,o],[-.118,o*.985],[-.108,o*.93],[-.076,t+.0006],[-.070,t],[-.024,t],[-.022,t+.0040],[-.017,t+.0050],[.017,t+.0050],[.022,t+.0040],[.024,t],[.056,t],[.058,.0196],[.060,.0204]],56),anod);
 on(turn([[.060,.0190],[.060,.0212],[.0625,.0218],[.078,.0218],[.080,.0212],[.080,.0190]],56),knurl); // power ring
 on(turn([[.080,.0196],[.082,.0203],[.092,.0206],[.093,.0196],[.095,.0196],[.096,.0212],[.116,.0216],[.117,.0206],[.119,.0206],[.120,.0216]],56),anod);
 on(turn([[.119,.0212],[.120,.0222],[.130,.0222],[.1325,.0214],[.1325,.0186],[.126,.0176],[.118,.0172]],56,.0009),rubber);
 const fin=on(loft([[.063,.0062,-.004,.0022,3],[.066,.0078,-.004,.0026,3],[.075,.0078,-.004,.0026,3],[.078,.0062,-.004,.0022,3]],{n:16}),knurl);fin.position.set(-.0168,.0168,0);fin.rotation.z=Math.PI/4;
 // white numbers on the power ring and index marks
 const label=(w,h,f)=>new THREE.MeshStandardMaterial({map:paint(w,h,f,1),transparent:true,roughness:.6,envMapIntensity:1.2,polygonOffset:true,polygonOffsetFactor:-2}),band=(r,z,len,m)=>{const g=new THREE.CylinderGeometry(r,r,len,64,1,true);g.rotateX(Math.PI/2);const k=on(g,m,0,0,z);return k};
 const nums=[];for(let i=0;i<6;i++)nums.push(Math.round(scope.min+(scope.max-scope.min)*i/5));
 band(.02115,.0868,.008,label(2048,64,(x,w,h)=>{x.fillStyle='#e9e9e4';x.textAlign='center';x.textBaseline='middle';x.font='600 46px "Barlow Condensed",sans-serif';nums.forEach((n,i)=>x.fillText(n,w*(.36+i*.055),h/2));x.fillRect(w*.5-3,h*.02,6,h*.12)}));
 // dials: windage on the right, elevation on top, side focus on the big scope
 const dial=(r,h,x,y,rz,top)=>{const d=new THREE.Group();d.position.set(x,y,0);d.rotation.set(-Math.PI/2,0,0);const w=new THREE.Group();w.rotation.z=rz;w.position.set(0,0,0);w.add(d);S.add(w);const put=(g,m)=>{if(!g.attributes.color)col(g);const k=new THREE.Mesh(g,m);k.frustumCulled=false;d.add(k);return k};
  put(turn([[-.004,r*.86],[.003,r*.86],[.003,r*.98],[.0065,r*.98]],40),anod);put(turn([[.0066,r*.9],[.0066,r],[h-.004,r]],48),knurl);put(turn([[h-.004,r*.97],[h-.001,r*.97],[h,r*.92],[h,.0002]],48,.0004),anod);
  const face=new THREE.CircleGeometry(r*.9,40),k=put(face,label(256,256,(x,w)=>{x.strokeStyle=x.fillStyle='#deded8';x.translate(w/2,w/2);for(let i=0;i<60;i++){x.save();x.rotate(i*6/57.2958);x.lineWidth=i%5?2:4;x.beginPath();x.moveTo(0,-118);x.lineTo(0,i%5?-108:-98);x.stroke();x.restore()}x.font='600 40px "Barlow Condensed",sans-serif';x.textAlign='center';x.fillText(top,0,14);x.lineWidth=5;x.beginPath();x.arc(0,0,66,-2.5,-.7);x.stroke();x.beginPath();x.moveTo(62,-58);x.lineTo(40,-54);x.lineTo(56,-34);x.fill()}));k.position.z=h+.0003};
 const dr=scope.turret?.0150:.0118,dh=scope.turret?.026:.0165;dial(dr,dh,0,t+.0045,0,'UP');dial(dr*.95,dh*.85,0,t+.0045,-Math.PI/2,'R');if(big)dial(.0135,.014,0,t+.0045,Math.PI/2,'FOCUS');
 // eyepiece glass: a bright exit pupil in a dark well, with a coated sheen over it
 const glass=paint(256,256,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);const g=x.createRadialGradient(w/2-10,w/2-8,0,w/2-10,w/2-8,w*.27);g.addColorStop(0,'#cfd6d8');g.addColorStop(.80,'#b4bcc0');g.addColorStop(.93,'#39424a');g.addColorStop(1,'#07090b');x.fillStyle=g;x.beginPath();x.arc(w/2-10,w/2-8,w*.27,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;x.beginPath();x.moveTo(w*.2,w/2-8);x.lineTo(w*.74,w/2-8);x.moveTo(w/2-10,w*.2);x.lineTo(w/2-10,w*.74);x.stroke();const r=x.createRadialGradient(w/2,w/2,w*.36,w/2,w/2,w*.5);r.addColorStop(0,'rgba(40,24,70,0)');r.addColorStop(.6,'rgba(70,50,120,.5)');r.addColorStop(1,'rgba(20,40,40,.2)');x.fillStyle=r;x.fillRect(0,0,w,w)},1);
 const lens=on(new THREE.SphereGeometry(.05,32,8,0,6.2832,0,.352),new THREE.MeshStandardMaterial({color:0x06080a,emissive:0xffffff,emissiveMap:glass,emissiveIntensity:1,roughness:.06,metalness:.1,envMapIntensity:1.6}));{const g=lens.geometry,p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/.0346,.5-p.getZ(i)/.0346);g.rotateX(Math.PI/2);lens.position.z=.0735}root.lens=lens;
 // ---- rings: two halves with a split line and four cap screws each
 const base=hump&&!lever?.0265:lever?.017:.0253;for(const z of[-.045,.038]){on(turn([[z-.0095,t],[z-.0095,t+.0038],[z+.0095,t+.0038],[z+.0095,t]],44),anod);for(const s of[-1,1]){on(new THREE.BoxGeometry(.0052,.0095,.019),anod,s*(t+.0040),0,z);on(new THREE.BoxGeometry(.0056,.0007,.0194),dark,s*(t+.0040),0,z);for(const e of[-.0052,.0052]){const k=screw(s*(t+.0042),.0050,z+e,[0,1,0],.0021);S.add(k)}}
  const h=ty-base-t*.8;on(loft([[z-.0095,-t*.8,-t*.8-h,.0110,5],[z+.0095,-t*.8,-t*.8-h,.0110,5]],{step:.05,n:24}),anod);const k=screw(-.0114,-t*.8-h*.75,z,[-1,0,0],.0036);S.add(k)}
}
