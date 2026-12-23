'use strict';
// Skinned, instanced football players. One draw call for everyone; every pose comes from anims.json (motion capture + hand-set poses).
const YD=.9144,MAXP=64;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
class Players{
 constructor(R,data,anims,tex){
  this.par=data.par;this.off=data.off;this.bind=[];data.par.forEach((p,i)=>{const o=data.off[i];this.bind.push(p<0?[...o]:o.map((v,k)=>v+this.bind[p][k]))});
  this.clips={};for(const k in anims){const c=anims[k];this.clips[k]={n:c.n,loop:c.loop,y:c.y,d:c.d,q:Float32Array.from(b64(c.q,Int16Array),v=>v/32000)}}
  this.bones=new Float32Array(18*3*4*MAXP);
  this.bt=new THREE.DataTexture(this.bones,54,MAXP,THREE.RGBAFormat,THREE.FloatType);this.bt.needsUpdate=true;
  this.n=0;this.iA=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*4),4);this.iB=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*4),4);
  this.iA.setUsage(THREE.DynamicDrawUsage);this.iB.setUsage(THREE.DynamicDrawUsage);
  this.numCv=this.numberAtlas();this.nameCv=document.createElement('canvas');this.nameCv.width=512;this.nameCv.height=1024;
  const T=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};this.nameTx=T(this.nameCv);
  this.U={bt:{value:this.bt},cols:{value:Array.from({length:24},()=>new THREE.Color(.5,.5,.5))},logoIx:{value:new Float32Array(3)},tNum:{value:T(this.numCv)},tName:{value:this.nameTx},tLogo:{value:tex.logos},tFold:{value:this.foldTex()}};
  const mk=(d,m,cast)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(b64(d.p,Int16Array),v=>v/20000),3));g.setAttribute('normal',new THREE.BufferAttribute(b64(d.nr,Int8Array),3,true));g.setAttribute('aK',new THREE.BufferAttribute(b64(d.k,Uint8Array),2,true));g.setAttribute('sI',new THREE.BufferAttribute(b64(d.si,Uint8Array),4));g.setAttribute('sW',new THREE.BufferAttribute(b64(d.sw,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));g.setAttribute('iA',this.iA);g.setAttribute('iB',this.iB);g.instanceCount=0;
   const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.castShadow=cast;return o};
  this.mat=this.material();this.group=new THREE.Group();this.mesh=mk(data.hi,this.mat,false);this.group.add(this.mesh);this.mesh.receiveShadow=true;
  // the low mesh throws the shadows
  this.sh=mk(data.lo,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,fog:false}),true);const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>this.patchV(s,true);this.sh.customDepthMaterial=dm;this.sh.material.onBeforeCompile=s=>{s.vertexShader='void main(){gl_Position=vec4(2.,2.,2.,1.);}'};this.group.add(this.sh);
  this.tq=new Float32Array(72);this.G=new Float32Array(72);this.X=new Float32Array(54);
 }
 numberAtlas(){const c=document.createElement('canvas');c.width=1280;c.height=160;const g=c.getContext('2d');g.font='700 176px "Saira Extra Condensed","Arial Narrow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='miter';g.miterLimit=3;for(let i=0;i<10;i++){g.save();g.translate(i*128+64,86);g.scale(1.28,.92);g.strokeStyle='#0f0';g.lineWidth=20;g.strokeText(i,0,0);g.fillStyle='#ff0';g.fillText(i,0,0);g.restore()}return c}
 setNames(list){const g=this.nameCv.getContext('2d');g.clearRect(0,0,512,1024);g.font='700 38px "Saira Condensed","Arial Narrow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';list.forEach((s,i)=>{if(s)g.fillText(s.toUpperCase(),128+256*(i%2),16+32*(i>>1)|0,238)});g.setTransform(1,0,0,1,0,0);this.nameTx.needsUpdate=true}
 foldTex(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N),T=6.28318/N;const w=[[1,2,.9],[3,1,.6],[-2,3,.7],[5,2,.35],[-4,5,.3],[7,-3,.22],[2,8,.2]],H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0;const wx=x+14*Math.sin(y*T*2)+6*Math.sin(y*T*5+1),wy=y+14*Math.sin(x*T*2+2);for(const [a,b,k] of w)h+=k*(1-Math.abs(Math.sin((wx*a+wy*b)*T)));H[y*N+x]=h/3.3}for(let y=0;y<N;y++)for(let x=0;x<N;x++){const h=(a,b)=>H[((b+N)%N)*N+(a+N)%N],m=((x^y)&1)?.012:-.012;d.data.set([128+255*Math.max(-.5,Math.min(.49,(h(x-2,y)-h(x+2,y))*2.2+m)),128+255*Math.max(-.5,Math.min(.49,(h(x,y-2)-h(x,y+2))*2.2)),0,255],(y*N+x)*4)}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
 patchV(s,depth){s.uniforms.bt=this.U.bt;
  s.vertexShader=`attribute vec2 aK;attribute vec4 sI;attribute vec4 sW;attribute vec4 iA;attribute vec4 iB;uniform sampler2D bt;varying vec3 vR;varying vec3 vRn;varying vec2 vK;varying vec4 vA;varying vec4 vB;
  mat4 bM(float i){int x=int(i+.5)*3,y=int(iA.x+.5);vec4 a=texelFetch(bt,ivec2(x,y),0),b=texelFetch(bt,ivec2(x+1,y),0),c=texelFetch(bt,ivec2(x+2,y),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
  `+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`float kd=aK.x*255./20.;mat4 sk=bM(sI.x)*sW.x+bM(sI.y)*sW.y+bM(sI.z)*sW.z+bM(sI.w)*sW.w;vR=position;vRn=normal;vK=vec2(kd,aK.y);vA=iA;vB=iB;vec3 objectNormal=mat3(sk)*normal;`)
  .replace('#include <begin_vertex>',`${depth?'float kd=aK.x*255./20.;mat4 sk=bM(sI.x)*sW.x+bM(sI.y)*sW.y+bM(sI.z)*sW.z+bM(sI.w)*sW.w;vR=position;':''}vec3 rp=position;if(kd<6.5&&kd!=3.)rp+=normal*iB.y*(kd<1.5?1.:.55);vec3 transformed=(sk*vec4(rp,1.)).xyz;`)}
 material(){const m=new THREE.MeshStandardMaterial({roughness:.75,metalness:0});m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.U);this.patchV(s,false);
  s.fragmentShader=`uniform vec3 cols[24];uniform float logoIx[3];uniform sampler2D tNum;uniform sampler2D tName;uniform sampler2D tLogo;uniform sampler2D tFold;varying vec3 vR;varying vec3 vRn;varying vec2 vK;varying vec4 vA;varying vec4 vB;float gRough;float gBump;
  vec2 dig(float n,float d,vec2 uv){float t=floor(n/10.),o=mod(n,10.);float two=step(9.5,n);vec2 r=vec2(0.),gx=dFdx(uv)*vec2(.176,1.),gy=dFdy(uv)*vec2(.176,1.);float x=uv.x;if(two>.5){float k=x<.5?t:o;float lx=fract(x*2.);if(x>0.&&x<1.&&uv.y>0.&&uv.y<1.)r=textureGrad(tNum,vec2((k+mix(.06,.94,lx))/10.,uv.y),gx,gy).rg;}else{float lx=(x-.25)*2.;if(lx>0.&&lx<1.&&uv.y>0.&&uv.y<1.)r=textureGrad(tNum,vec2((o+mix(.06,.94,lx))/10.,uv.y),gx,gy).rg;}return r;}
  vec3 C(int i){int t=int(vA.y+.5)*8+i;return cols[t];}
  float bnd(float x,float a,float b){float w=fwidth(x)*.7+1e-5;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
  `+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`{int k=int(vK.x+.5);float ax=abs(vR.x);vec3 c=vec3(.5);gRough=.8;gBump=1.;float tone=vA.w;vec3 skn=mix(vec3(.74,.47,.33),vec3(.17,.085,.05),tone);float num=floor(vA.z+.5);
   float lt=dot(vec3(ax,vR.y,vR.z)-vec3(.095,-.07,.01),vec3(.34202,-.93969,0.));bool ref=vA.y>1.5;
   if(k==0){c=C(1);
     if(ref){c=mix(vec3(.93),vec3(.03),step(.5,fract(ax*13.+.25)));}
     else{
     float sl=ax+.0;c=mix(c,C(3),bnd(sl,.318,.365));c=mix(c,C(2),bnd(sl,.331,.352));
     bool fr=vRn.z>0.;vec2 uv=fr?vec2(vR.x/.27+.5,(vR.y-.135)/.215):vec2(-vR.x/.31+.5,(vR.y-.085)/.255);
     if(ax<.17){vec2 d=dig(num,0.,vec2(uv.x,uv.y));c=mix(c,C(3),smoothstep(.35,.65,d.g));c=mix(c,C(2),smoothstep(.4,.6,d.r));}
     if(!fr&&ax<.15&&vR.y>.35){vec2 nu=vec2(-vR.x/.30+.5,(vR.y-.353)/.05);if(nu.y>.12&&nu.y<.95){float id=floor(vB.x+.5);vec2 q=vec2((mod(id,2.)+nu.x)*.5,1.-(floor(id/2.)+1.-nu.y)/32.);c=mix(c,C(2),texture2D(tName,q).a);}}
     if(vRn.y>.55&&ax>.13&&ax<.31){vec2 su=vec2(vR.z*sign(-vR.x)/.13+.5,.0);su.y=(.30-ax)/.12;su.x=vR.x>0.?(.05-vR.z)/.11+.0:(vR.z+.07)/.11;vec2 d=dig(num,0.,su);c=mix(c,C(2),smoothstep(.4,.6,d.r));}
     if(length(vec2(vR.x,vR.z-.02))<.098&&vR.y>.445)c=C(3);}
     gRough=.62;}
   else if(k==1){c=ref?vec3(.93):C(4);float sd=vRn.x*sign(vR.x);float st=atan(vR.z+.0,max(ax-.02-.36*max(lt,0.),.001));if(!ref&&sd>.2){float w=vR.z-.004+.012;c=mix(c,C(5),bnd(w,-.026,.028));c=mix(c,C(3),bnd(w,-.010,.012));}
     if(!ref&&vR.y>=-.015&&ax<.22)c=C(1);if(vR.y>-.058&&vR.y<-.015&&ax<.2){c=vec3(.03);if(ax<.022&&vRn.z>.3)c=vec3(.75);gRough=.4;}else gRough=.5;gBump=.8;}
   else if(k==2){c=ref?vec3(.03):C(6);if(!ref)c=mix(c,C(3),bnd(lt,.56,.60));c=mix(c,vec3(.93),step(.77,lt)*float(!ref));gRough=.85;gBump=.5;}
   else if(k==3){c=ref?vec3(.04):vec3(.92);if(vR.y<-.978)c=vec3(.12);else if(!ref&&vRn.z<.2&&vR.y>-.965)c=mix(c,C(1),bnd(vR.z,-.02,.03));gRough=.45;gBump=.15;}
   else if(k==4){c=skn;float sl=vB.z;if(sl>.5&&ax>.38){c=sl>1.5?C(3):vec3(.04);gRough=.55;}else{c=mix(c,sl>-.5?vec3(.93):c,bnd(ax,.715,.75));gRough=.5;gBump=.12;}}
   else if(k==5){c=vB.w>.5?(vB.w>1.5?C(1):vec3(.93)):skn;if(vB.w>.5&&vRn.y<-.2)c*=.55;gRough=.6;gBump=.2;}
   else if(k==6){c=skn;gRough=.55;gBump=.1;}
   else if(k==7){vec3 q=vR-vec3(0.,.662,.014);if(ref){c=vec3(.04);gRough=.8;}else{c=C(0);c=mix(c,C(7),bnd(ax,-1.,.013)*step(0.,q.y));c=mix(c,C(3),bnd(ax,.013,.019)*step(0.,q.y));
     if(abs(vRn.x)>.35){vec2 lu=vec2((q.z*(1.)+.085)/.17,(q.y+.055)/.17);float ix=floor(logoIx[int(vA.y+.5)]+.5);if(ix>-.5&&lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.){vec2 cell=vec2(mod(ix,8.),floor(ix/8.));vec4 L=texture2D(tLogo,vec2((cell.x+lu.x)/8.,1.-(cell.y+1.-lu.y)/4.));c=mix(c,L.rgb,L.a);}}
     gRough=.16;}gBump=0.;if(dot(q,vRn)<0.){c=vec3(.03);gRough=.9;}}
   else if(k==8){c=skn;vec3 q=vR-vec3(0.,.662,.014);if(q.y>.0&&q.y<.018&&ax>.018&&ax<.055)c*=.22;if(abs(q.y+.008)<.006&&ax>.015&&ax<.052&&vB.z>.2)c*=.2;if(q.y>.045)c*=.3;gRough=.5;gBump=0.;}
   else{c=ref?vec3(.03):C(7);gRough=.3;gBump=0.;}
   c*=c;diffuseColor.rgb=c*mix(.35,1.,vK.y);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
  .replace('#include <normal_fragment_maps>',`if(gBump>.01){vec2 fu=vec2(vR.x*1.6+vR.z*1.3,vR.y*1.5);vec2 dh=(texture2D(tFold,fu).rg-.5)*1.5*gBump;vec3 T=normalize(cross(vec3(.02,1.,.01),normal)+1e-4);normal=normalize(normal+T*dh.x+cross(normal,T)*dh.y);}`)
  .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vK.y;reflectedLight.indirectSpecular*=vK.y*vK.y;')};return m}
 // colours: [helmet,jersey,number,trim,pants,pantStripe,sock,mask] as sRGB hex
 setTeam(t,cols,logo){cols.forEach((h,i)=>{const c=new THREE.Color();c.set(h);const v=c.convertLinearToSRGB();this.U.cols.value[t*8+i].copy(v)});this.U.logoIx.value[t]=logo}
 begin(){this.n=0}
 // ---- pose maths (quaternions as xyzw in flat arrays)
 sample(c,t,out){let f=c.loop?((t%1)+1)%1*c.n:Math.max(0,Math.min(1,t))*(c.n-1);let a=Math.floor(f),b=a+1;f-=a;if(c.loop){a%=c.n;b%=c.n}else b=Math.min(b,c.n-1);const q=c.q,A=a*72,B=b*72;for(let i=0;i<72;i+=4){let s=q[A+i]*q[B+i]+q[A+i+1]*q[B+i+1]+q[A+i+2]*q[B+i+2]+q[A+i+3]*q[B+i+3]<0?-1:1,l=0;for(let k=0;k<4;k++){const v=q[A+i+k]*(1-f)+s*f*q[B+i+k];out[i+k]=v;l+=v*v}l=1/Math.sqrt(l);for(let k=0;k<4;k++)out[i+k]*=l}return c.y[a]*(1-f)+c.y[b]*f}
 mix(a,b,w,i0=0,i1=18){for(let i=i0*4;i<i1*4;i+=4){const s=a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2]+a[i+3]*b[i+3]<0?-1:1;let l=0;for(let k=0;k<4;k++){const v=a[i+k]*(1-w)+s*w*b[i+k];a[i+k]=v;l+=v*v}l=1/Math.sqrt(l);for(let k=0;k<4;k++)a[i+k]*=l}}
 static mul(o,oi,a,ai,b,bi){const ax=a[ai],ay=a[ai+1],az=a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];o[oi]=aw*bx+ax*bw+ay*bz-az*by;o[oi+1]=aw*by-ax*bz+ay*bw+az*bx;o[oi+2]=aw*bz+ax*by-ay*bx+az*bw;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
 static rot(q,i,v){const x=q[i],y=q[i+1],z=q[i+2],w=q[i+3],a=v[0],b=v[1],c=v[2],tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return[a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]}
 // p: {q (local quats, Float32Array 72), px,py,pz, h heading, roll, scale, bulk, team, num, tone, name, slv, glv}
 push(p){const n=this.n++;if(n>=MAXP)return;const G=this.G,X=this.X,q=p.q,B=this.bones,sc=p.scale||1,par=this.par;const hy=p.h/2,hr=(p.roll||0)/2,hp=(p.pitch||0)/2;
  const Y=[0,Math.sin(hy),0,Math.cos(hy)],Z=[0,0,Math.sin(hr),Math.cos(hr)],PX=[Math.sin(hp),0,0,Math.cos(hp)],T=[0,0,0,0],T2=[0,0,0,0];Players.mul(T,0,Y,0,Z,0);Players.mul(T2,0,T,0,PX,0);
  let o=n*216;for(let i=0;i<18;i++){const a=par[i];if(a<0){Players.mul(G,0,T2,0,q,0);const r=Players.rot(T2,0,[0,p.py*sc,0]);X[0]=p.px+r[0];X[1]=r[1]+(p.lift||0);X[2]=p.pz+r[2]}else{Players.mul(G,i*4,G,a*4,q,i*4);const v=Players.rot(G,a*4,this.off[i]);for(let k=0;k<3;k++)X[i*3+k]=X[a*3+k]+v[k]*sc}
   const x=G[i*4],y=G[i*4+1],z=G[i*4+2],w=G[i*4+3],b=this.bind[i];const m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
   for(let r=0;r<3;r++){const m0=m[r*3]*sc,m1=m[r*3+1]*sc,m2=m[r*3+2]*sc;B[o++]=m0;B[o++]=m1;B[o++]=m2;B[o++]=X[i*3+r]-(m0*b[0]+m1*b[1]+m2*b[2])}}
  const l=Players.rot(G,28,[.09,-.03,.03]),r=Players.rot(G,44,[-.09,-.03,.03]);p.hl=[X[21]+l[0]*sc,X[22]+l[1]*sc,X[23]+l[2]*sc];p.hr=[X[33]+r[0]*sc,X[34]+r[1]*sc,X[35]+r[2]*sc];p.head=[X[9],X[10],X[11]];p.hipP=[X[0],X[1],X[2]];p.gq=[G[40],G[41],G[42],G[43]];
  this.iA.array.set([n,p.team,p.num,p.tone],n*4);this.iB.array.set([p.name||0,p.bulk||0,p.slv||0,p.glv||0],n*4)}
 end(){this.mesh.geometry.instanceCount=this.sh.geometry.instanceCount=Math.min(this.n,MAXP);this.bt.needsUpdate=true;this.iA.needsUpdate=this.iB.needsUpdate=true}
}
