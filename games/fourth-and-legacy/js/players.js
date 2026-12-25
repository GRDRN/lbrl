'use strict';
// Skinned, instanced football players in three builds (slim, athletic, heavy). One draw per build; every pose comes from moves.json (motion capture + hand-set poses).
const YD=.9144,MAXP=64;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
class Players{
 constructor(R,data,anims,tex,o={}){this.toon=!!o.toon;
  this.par=data.par;this.off=data.off;this.bind=[];data.par.forEach((p,i)=>{const o=data.off[i];this.bind.push(p<0?[...o]:o.map((v,k)=>v+this.bind[p][k]))});
  this.clips={};for(const k in anims){const c=anims[k];this.clips[k]={n:c.n,loop:c.loop,y:c.y,d:c.d,q:Float32Array.from(b64(c.q,Int16Array),v=>v/32000)}}
  this.bones=new Float32Array(20*3*4*MAXP);
  this.bt=new THREE.DataTexture(this.bones,60,MAXP,THREE.RGBAFormat,THREE.FloatType);this.bt.needsUpdate=true;
  this.n=0;const ia=()=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*4),4);a.setUsage(THREE.DynamicDrawUsage);return a};this.bd=data.b.map(()=>({n:0,iA:ia(),iB:ia(),m:[]}));
  this.numCv=this.numberAtlas();this.nameCv=document.createElement('canvas');this.nameCv.width=512;this.nameCv.height=1088;
  const T=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};this.nameTx=T(this.nameCv);
  this.U={bt:{value:this.bt},cols:{value:Array.from({length:24},()=>new THREE.Color(.5,.5,.5))},logoIx:{value:new Float32Array(3)},yk:{value:new Float32Array(3)},tNum:{value:T(this.numCv)},tName:{value:this.nameTx},tLogo:{value:tex.logos},tFold:{value:this.foldTex()}};
  const mk=(d,m,cast,B)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(b64(d.p,Int16Array),v=>v/20000),3));g.setAttribute('normal',new THREE.BufferAttribute(b64(d.nr,Int8Array),3,true));g.setAttribute('aK',new THREE.BufferAttribute(b64(d.k,Uint8Array),2,true));g.setAttribute('sI',new THREE.BufferAttribute(b64(d.si,Uint8Array),4));g.setAttribute('sW',new THREE.BufferAttribute(b64(d.sw,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));g.setAttribute('iA',B.iA);g.setAttribute('iB',B.iB);g.instanceCount=0;
   const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.castShadow=cast;B.m.push(o);this.group.add(o);return o};
  this.mat=this.material();this.group=new THREE.Group();const lo=!!o.low;
  // the low mesh throws the shadows
  const sm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,fog:false}),dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>this.patchV(s,1);sm.onBeforeCompile=s=>{s.vertexShader='void main(){gl_Position=vec4(2.,2.,2.,1.);}'};
  // ink: the same body pushed out along its normals, drawn inside out
  const ink=this.toon&&!o.noink&&new THREE.MeshBasicMaterial({color:0x0a0b10,side:THREE.BackSide});if(ink)ink.onBeforeCompile=s=>this.patchV(s,2);
  data.b.forEach((d,i)=>{const B=this.bd[i],v=(g,l)=>{const m=mk(g,this.mat,false,B);m.lod=l;m.receiveShadow=true;if(ink)mk(g,ink,false,B).lod=l};if(lo)v(d.lo);else{v(d.hi,1);v(d.mid,0);if(!o.flat)mk(d.lo,sm,true,B).customDepthMaterial=dm}});this.near=true;
  this.tq=new Float32Array(72);this.G=new Float32Array(72);this.X=new Float32Array(54);
 }
 // block numbers with cut corners, drawn as strokes: a wide pass for the outline, a narrow one for the face
 numberAtlas(){const c=document.createElement('canvas');c.width=1280;c.height=160;const g=c.getContext('2d'),L=33,R=95,T=29,B=131,M=80,k=13;const D=[[[L+k,T,R-k,T,R,T+k,R,B-k,R-k,B,L+k,B,L,B-k,L,T+k,0]],[[44,T+8,56,T,68,T,68,B],[42,B,94,B]],[[L,T+k+12,L,T+k,L+k,T,R-k,T,R,T+k,R,M-10,L+2,B-22,L+2,B,R+8,B]],[[L,T+k+10,L,T+k,L+k,T,R-k,T,R,T+k,R,M-k,R-k,M,R,M+k,R,B-k,R-k,B,L+k,B,L,B-k,L,B-k-10],[56,M,R-k+2,M]],[[80,B+14,80,T,72,T,L-4,102,R+12,102]],[[R+8,T,L,T,L,M-6,R-k,M-6,R,M-6+k,R,B-k,R-k,B,L+k,B,L,B-k,L,B-k-8]],[[R,T+k+10,R,T+k,R-k,T,L+k,T,L,T+k,L,B-k,L+k,B,R-k,B,R,B-k,R,M+k-5,R-k,M-5,L,M-5]],[[L-13,T,R,T,R,T+20,60,B+14]],[[L+k,T,R-k,T,R,T+k,R,M-k+2,R-k,M,R,M+k-2,R,B-k,R-k,B,L+k,B,L,B-k,L,M+k-2,L+k,M,L,M-k+2,L,T+k,0],[L+k,M,R-k,M]],[[L,B-k-14,L,B-k,L+k,B,R-k,B,R,B-k,R,T+k,R-k,T,L+k,T,L,T+k,L,M-k+5,L+k,M+5,R,M+5]]];
  g.lineJoin='miter';g.miterLimit=6;for(const[w,col]of[[41,'#0f0'],[25,'#ff0']]){g.strokeStyle=col;g.lineWidth=w;g.lineCap=w>30?'square':'butt';for(let i=0;i<10;i++){g.save();g.beginPath();g.rect(i*128,0,128,160);g.clip();g.translate(i*128,0);for(const p of D[i]){g.beginPath();for(let j=0;j+1<p.length;j+=2)j?g.lineTo(p[j],p[j+1]):g.moveTo(p[j],p[j+1]);if(p.length%2)g.closePath();g.lineCap=w>30?'square':'butt';if(w>30)g.lineWidth=p.length%2?w:w-0;g.stroke()}g.restore()}}return c}
 setNames(list){const g=this.nameCv.getContext('2d');g.clearRect(0,0,512,1024);g.font='700 38px "Saira Condensed","Arial Narrow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';list.forEach((s,i)=>{if(s)g.fillText(s.toUpperCase(),128+256*(i%2),16+32*(i>>1)|0,238)});g.setTransform(1,0,0,1,0,0);this.nameTx.needsUpdate=true}
 foldTex(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N),T=6.28318/N;const w=[[1,2,.9],[3,1,.6],[-2,3,.7],[5,2,.35],[-4,5,.3],[7,-3,.22],[2,8,.2]],H=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0;const wx=x+14*Math.sin(y*T*2)+6*Math.sin(y*T*5+1),wy=y+14*Math.sin(x*T*2+2);for(const [a,b,k] of w)h+=k*(1-Math.abs(Math.sin((wx*a+wy*b)*T)));H[y*N+x]=h/3.3}for(let y=0;y<N;y++)for(let x=0;x<N;x++){const h=(a,b)=>H[((b+N)%N)*N+(a+N)%N],m=((x^y)&1)?.012:-.012;d.data.set([128+255*Math.max(-.5,Math.min(.49,(h(x-2,y)-h(x+2,y))*2.2+m)),128+255*Math.max(-.5,Math.min(.49,(h(x,y-2)-h(x,y+2))*2.2)),0,255],(y*N+x)*4)}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
 patchV(s,depth){s.uniforms.bt=this.U.bt;
  s.vertexShader=`attribute vec2 aK;attribute vec4 sI;attribute vec4 sW;attribute vec4 iA;attribute vec4 iB;uniform sampler2D bt;varying vec3 vR;varying vec3 vRn;varying vec2 vK;varying vec4 vA;varying vec4 vB;
  mat4 bM(float i){int x=int(i+.5)*3,y=int(iA.x+.5);vec4 a=texelFetch(bt,ivec2(x,y),0),b=texelFetch(bt,ivec2(x+1,y),0),c=texelFetch(bt,ivec2(x+2,y),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
  `+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`float kd=floor(aK.x*255./20.+.5);vec4 wt=sW/dot(sW,vec4(1.));mat4 sk=bM(sI.x)*wt.x+bM(sI.y)*wt.y+bM(sI.z)*wt.z+bM(sI.w)*wt.w;vR=position;vRn=normal;vK=vec2(kd,aK.y);vA=iA;vB=iB;vec3 objectNormal=mat3(sk)*normal;`)
  .replace('#include <begin_vertex>',`${depth?'float kd=floor(aK.x*255./20.+.5);vec4 wt=sW/dot(sW,vec4(1.));mat4 sk=bM(sI.x)*wt.x+bM(sI.y)*wt.y+bM(sI.z)*wt.z+bM(sI.w)*wt.w;vR=position;':''}vec3 transformed=(sk*vec4(position,1.)).xyz;${depth==2?'if(kd<9.5||kd>10.5){vec3 wn=normalize(mat3(sk)*normal);float dd=length((modelViewMatrix*vec4(transformed,1.)).xyz);transformed+=wn*min(.0010+dd*.00045,.012)*(kd==9.?.55:kd==8.||kd==5.||kd==11.?.6:1.);}':''}`)}
 material(){const m=new THREE.MeshStandardMaterial({roughness:.75,metalness:0});m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.U);this.patchV(s,false);
  s.fragmentShader=`uniform vec3 cols[24];uniform float logoIx[3];uniform float yk[3];uniform sampler2D tNum;uniform sampler2D tName;uniform sampler2D tLogo;uniform sampler2D tFold;varying vec3 vR;varying vec3 vRn;varying vec2 vK;varying vec4 vA;varying vec4 vB;float gPx;float gRough;float gBump;
  vec2 dig(float n,float d,vec2 uv){float t=floor(n/10.),o=mod(n,10.);float two=step(9.5,n);vec2 r=vec2(0.);float lod=max(0.,log2(gPx*d*160.));float x=uv.x;if(two>.5){float k=x<.5?t:o;float lx=fract(x*2.);if(x>0.&&x<1.&&uv.y>0.&&uv.y<1.)r=textureLod(tNum,vec2((k+mix(.06,.94,lx))/10.,uv.y),lod).rg;}else{float lx=(x-.25)*2.;if(lx>0.&&lx<1.&&uv.y>0.&&uv.y<1.)r=textureLod(tNum,vec2((o+mix(.06,.94,lx))/10.,uv.y),lod).rg;}return r;}
  vec3 C(int i){int t=int(vA.y+.5)*8+i;return cols[t];}
  float bnd(float x,float a,float b){float w=gPx*.55+1e-5;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
  `+s.fragmentShader;
  if(this.toon)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',Players.TOON);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`{gPx=max(length(dFdx(vR)),length(dFdy(vR)));int k=int(vK.x+.5);float ax=abs(vR.x);vec3 c=vec3(.5);gRough=.8;gBump=1.;float tone=vA.w;vec3 skn=mix(vec3(.74,.47,.33),vec3(.17,.085,.05),tone);float num=floor(vA.z+.5);
   float lt=dot(vec3(ax,vR.y,vR.z)-vec3(.095,-.07,.01),vec3(.34202,-.93969,0.));bool ref=vA.y>1.5;
   vec3 lp=vec3(ax,vR.y,vR.z)-vec3(.095,-.07,.01);float lo=dot(lp,vec3(.93969,.34202,0.)),sx=sign(vR.x),shade=1.;
   if(k==0){c=C(1);float cutd=vR.y<.2?-1.:dot(vec2(ax-.318,vR.y-.50),vec2(.94,-.3412));
     if(ref){c=mix(vec3(.93),vec3(.03),step(.5,fract(ax*13.+.25)));}
     else{bool fr=vRn.z>0.;float yo=yk[int(vA.y+.5)];
     float yoke=smoothstep(.0,.012,vR.y-.480-(.30-ax)*.30)*smoothstep(.150,.156,ax)*yo;c=mix(c,C(3),yoke);
     if(vRn.y>.45&&ax>.17&&ax<.345){vec2 u=vec2(-(vR.z+.022)*sx/.150+.5,(.330-ax)/.120);vec2 d=dig(num,8.,u);vec3 nc=C(2);if(yo>.5&&dot(nc-C(3),nc-C(3))<.08)nc=C(1);c=mix(c,nc,smoothstep(.4,.6,d.r)*(yo>.5?yoke:1.));}
     c=mix(c,C(2),smoothstep(-.017,-.014,cutd)*yo);shade*=1.-.2*bnd(cutd,-.014,-.010);
     vec2 uv=fr?vec2(vR.x/.345+.5,(vR.y-.092)/.256):vec2(-vR.x/.345+.5,(vR.y-.074)/.262);
     if(ax<.20){vec2 d=dig(num,3.85,uv);c=mix(c,C(3),smoothstep(.35,.65,d.g));c=mix(c,C(2),smoothstep(.4,.6,d.r));}
     if(!fr&&ax<.15&&vR.y>.33){vec2 nu=vec2(-vR.x/.30+.5,(vR.y-.350)/.05);if(nu.y>.12&&nu.y<.95){float id=floor(vB.x+.5);vec2 q=vec2((mod(id,2.)+nu.x)*.5,1.-(floor(id/2.)+1.-nu.y)/34.);c=mix(c,C(2),textureLod(tName,q,max(0.,log2(gPx*950.))).a);}}
     if(fr&&ax<.10){vec2 nu=vec2(vR.x/.25+.5,(vR.y-.356)/.042);if(nu.y>.05&&nu.y<.97){vec2 q=vec2((vA.y+nu.x)*.5,1.-(32.+1.-nu.y)/34.);c=mix(c,C(2),textureLod(tName,q,max(0.,log2(gPx*950.))).a);}}
     if(fr&&mod(num,7.)<.5){vec2 q=vec2(vR.x+.140,vR.y-.425);if(max(abs(q.x),abs(q.y))<.029){c=vec3(.05,.06,.10);float rr=length(q);if(abs(rr-.0145)<.004&&!(q.x>.005&&abs(q.y)<.008))c=vec3(.95,.75,.2);}}
     {float cr=length(vec2(vR.x/.112,(vR.y-.535)/(fr?.062:.035)));if(cr<1.02&&vR.y>.40){c=mix(c,C(2),smoothstep(1.02,1.,cr)*yo);shade*=1.-.25*bnd(cr,.98,1.04);}}
     shade*=1.-.09*smoothstep(.16,.03,vR.y)*smoothstep(.1,1.,sin(vR.x*46.+vR.z*31.+sin(vR.y*34.)*1.4));shade*=1.-.18*bnd(vR.y,.036,.039);shade*=1.-.10*smoothstep(.10,.0,abs(cutd+.06))*smoothstep(.2,1.,sin(vR.y*60.+ax*38.));}
     gRough=.62;}
   else if(k==1){c=ref?vec3(.93):C(4);float sd=vRn.x*sx;float st=vR.z+.004;if(!ref&&sd>.25&&lo>.03&&yk[int(vA.y+.5)]>.5){c=mix(c,C(5),bnd(st,-.017,.017));}
     if(!ref&&vR.y>=.014&&ax<.26)c=C(4);if(vR.y>-.020&&vR.y<.010){if(ref)c=vec3(.03);else{shade*=.86+.14*step(.25,fract(ax*26.+.1));if(ax<.024&&vRn.z>.3)c=mix(c,vec3(.12),step(.45,abs(fract(vR.y*70.)-.5)*2.));}}
     else if(!ref){shade*=1.-.22*bnd(vR.y,-.0255,-.020);{float w1=sin(lt*92.+lo*34.+sin(lo*41.+vR.z*23.)*1.6),w2=sin(lt*61.-lo*52.+sin(vR.z*37.)*1.4+1.7);float zone=smoothstep(.12,.0,abs(lt-.02))+smoothstep(.09,.0,abs(lt-.36))+smoothstep(.05,.0,abs(lt-.455))*.8+.25;shade*=1.-.045*zone*(smoothstep(.35,1.,w1)+smoothstep(.45,1.,w2));}
      if(vRn.z>.1&&ax<.045&&vR.y>-.10){float l=abs(fract((vR.y+.02)*52.)-.5);if(ax<.014&&abs(abs(vR.x)-.014*l*2.)<.0032)c*=.55;shade*=1.-.25*bnd(ax,.017,.021);}
      if(vRn.z>-.1){float pw=.060,ph=.088,u=lo-.004,v=lt-.160;float e=length(max(abs(vec2(u,v))-vec2(pw-.034,ph-.034),0.))-.034;shade*=1.-.12*(1.-smoothstep(.0,.016,abs(e)));if(e<-.004){float w=fract(v/.038+.5);shade*=1.-.17*smoothstep(.26,.0,abs(w-.5))*smoothstep(-.004,-.016,e);}
       float kn=length(vec2(u*1.15,(lt-.415)*.92))-.058;shade*=1.-.07*(1.-smoothstep(.0,.014,abs(kn)));}
      shade*=1.-.22*bnd(lt,.463,.467);}
     gRough=.5;gBump=.55;}
   else if(k==2){c=ref?vec3(.03):C(6);if(!ref){c=mix(c,vec3(.93),smoothstep(.815,.818,lt));shade*=1.-.25*bnd(lt,.812,.818);if(lt>.82)shade*=.90+.10*step(.3,fract(lt*46.));}gRough=.85;gBump=.35;}
   else if(k==3){bool blk=ref||mod(num,5.)<.5;c=blk?vec3(.05):vec3(.93);vec3 ac=blk?vec3(.30):mix(C(0),vec3(.12),.5);float hy=vR.y+.911;
     if(vR.y<-.978){c=blk?vec3(.85):vec3(.42);}
     else if(!ref){if(vRn.z>-.2){float lace=abs(fract(vR.z*44.+vR.y*30.)-.5);if(vRn.y>.35&&vR.z>.02&&vR.z<.120&&abs(ax-.404)<.021)c=mix(vec3(.62),vec3(.97),step(.22,lace))*(blk?.5:1.);}
      float sw=vRn.x*sx;if(abs(sw)>.45){float a=vR.z*.9+hy*1.4;c=mix(c,ac,bnd(a,.000,.013)*step(-.965,vR.y));c=mix(c,ac,bnd(a,.034,.043)*step(-.965,vR.y));}
      shade*=1.-.35*bnd(vR.y,-.968,-.962);if(vR.z>.140)shade*=.88;}
     gRough=.42;gBump=.1;}
   else if(k==4){c=skn;float sl=floor(vB.z+.5);bool one=vR.x>0.;if(ref)sl=0.;
     if(sl>.5&&sl<1.5){float sm=smoothstep(.402,.405,ax);c=mix(c,vec3(.055),sm);shade*=1.-.3*bnd(ax,.398,.405);gRough=mix(.42,.6,sm);}
     else if(sl>1.5){vec3 sc=C(5);if(dot(sc,vec3(.33))>.8||dot(sc-C(4),sc-C(4))<.02)sc=C(2);if(dot(sc,vec3(.33))>.8)sc=C(1);float sm=smoothstep(.402,.405,ax);c=mix(c,sc,sm);shade*=1.-.3*bnd(ax,.398,.405);gRough=mix(.42,.6,sm);
      if(!one){float w=9.;for(int n=0;n<3;n++){float cx=.462+float(n)*.092;w=min(w,abs(ax-cx));}
       if(w<.024){c=vec3(.075);gRough=.45;shade*=mix(1.55,.8,smoothstep(.0,.024,w))*(1.-.5*bnd(w,.0165,.019));if(abs(vRn.z-.75)<.10&&w<.013)c=vec3(.34);}
       else if(w<.031)shade*=.62;
       if(abs(vRn.y)>.86&&bnd(ax,.445,.665)>.5){c=vec3(.11);shade*=1.15;}}}
     else{gRough=.42;if(!ref){float wb=bnd(ax,.655,.700);if(one)c=mix(c,vec3(.93),wb);}}
     gBump=.1;}
   else if(k==5){c=vB.w>.5?(vB.w>1.5?C(1):vec3(.93)):skn;if(vB.w>.5){vec3 ln=vB.w>1.5?vec3(.95):vec3(.10);c=mix(c,ln,.85*max(bnd(ax,.762,.770),bnd(ax+vR.z*.45,.812,.818)*step(.0,vRn.y)));if(vRn.y<-.2)c*=vB.w>1.5?.5:.72;}gRough=.55;gBump=.1;}
   else if(k==6){c=skn;gRough=.55;gBump=.1;}
   else if(k==7){vec3 q=vR-vec3(0.,.642,.014);if(ref){c=vec3(.04);gRough=.8;}else{c=C(0);float tp=max(0.,(q.z+.16)/.32);float hw=mix(.016,.009,tp);c=mix(c,C(3),bnd(ax,-1.,hw)*step(-.02,q.y)*step(q.z,.118));if(q.z>.10&&q.y>.064&&q.y<.092&&ax<.040){c=vec3(.94);if(abs(q.y-.078)<.0045&&fract(vR.x*95.)>.35&&ax<.027)c=C(0);}
     if(abs(vRn.x)>.35){vec2 lu=vec2((q.z*(1.)+.085)/.17,(q.y+.055)/.17);float ix=floor(logoIx[int(vA.y+.5)]+.5);if(ix>-.5&&lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.){vec2 cell=vec2(mod(ix,8.),floor(ix/8.));vec4 L=textureLod(tLogo,vec2((cell.x+lu.x)/8.,1.-(cell.y+1.-lu.y)/4.),max(0.,log2(gPx*1100.)));c=mix(c,L.rgb,L.a);}}
     gRough=.16;}gBump=0.;if(dot(q,vRn)<0.){c=vec3(.03);gRough=.9;}}
   else if(k==8){c=skn*1.12;vec3 q=vR-vec3(0.,.642,.014);gRough=.5;gBump=0.;
     // eyes, brows and lips are painted on
     vec2 e=vec2(ax-.036,q.y-.007);float w=e.x*e.x/.00025+e.y*e.y/.000027;if(w<1.&&q.z>.05){c=vec3(.78);float ir=length(e+vec2(.003,.0));if(ir<.0088)c=mix(vec3(.30,.17,.08),vec3(.02),step(ir,.0046));gRough=.2;}
     if(q.z>.05&&w<1.75&&w>=1.&&e.y>-.002)c=vec3(.03);
     float br=q.y-.0275-(ax-.02)*.16;if(q.z>.05&&ax>.013&&ax<.062&&abs(br)<.0052-(ax-.02)*.05)c=mix(c*.18,vec3(.02),.5);
     if(q.z>.08&&ax<.023-abs(q.y+.067)*.6&&abs(q.y+.067)<.0125)c=mix(c,vec3(.45,.14,.12),.38);if(q.z>.08&&ax<.021&&abs(q.y+.0675)<.0016)c*=.3;
     if(vB.z>.2&&ax>.014&&ax<.056&&abs(q.y+.020)<.0058&&q.z>.05)c=vec3(.03);
     shade*=mix(1.,.62,smoothstep(-.03,.045,q.y))*mix(.75,1.,smoothstep(.075,.055,ax));if(q.y>.05)c*=.3;}
   else if(k==10){c=ref?vec3(.03):mix(vec3(.05,.06,.09),C(7),.12);gRough=.05;gBump=0.;if(vB.y<.5)discard;}
   else if(k==11){c=ref?vec3(.04):vec3(.93);gRough=.5;gBump=0.;}
   else{c=ref?vec3(.03):C(7);gRough=.3;gBump=0.;}
   c*=c;shade*=shade;diffuseColor.rgb=c*shade*${this.toon?'1.':'mix(k==1?.62:.35,1.,vK.y)'};}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
  .replace('#include <normal_fragment_maps>',`if(gBump>.01){vec2 fu=vec2(vR.x*1.6+vR.z*1.3,vR.y*1.5);vec2 dh=(texture2D(tFold,fu).rg-.5)*${this.toon?'.3':'.8'}*gBump*(vK.x>.5&&vK.x<1.5?.45:1.);vec3 T=normalize(cross(vec3(.02,1.,.01),normal)+1e-4);normal=normalize(normal+T*dh.x+cross(normal,T)*dh.y);}`)
  .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vK.y;reflectedLight.indirectSpecular*=vK.y*vK.y;')};return m}
 // the club name across the chest sits in the two spare rows of the name sheet
 setClub(t,n){const g=this.nameCv.getContext('2d');g.clearRect(256*t,1024,256,32);g.font='700 34px "Saira Condensed","Arial Narrow",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(n.toUpperCase(),128+256*t,1041,246);this.nameTx.needsUpdate=true}
 // which of the three builds a position gets
 static build(pos){return pos=='OL'||pos=='DL'?2:['QB','HB','TE','LB'].includes(pos)?1:0}
 static TOON=`{vec3 V=normalize(vViewPosition);float ndv=max(dot(normal,V),0.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float L=dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.002);float ao=mix(.30,1.,vK.y);
  float hemi=.5+.5*dot(normal,up);vec3 base=diffuseColor.rgb;float key=1.-exp(-L*1.55);
  vec3 lit=base*(mix(vec3(.30,.31,.38),vec3(.52,.54,.60),hemi)*ao+vec3(.62,.60,.56)*key*mix(.6,1.,ao));
  float edge=1.-ndv;lit*=1.-.42*smoothstep(.45,1.,edge);lit+=(base*.30+.02)*smoothstep(.62,.95,edge)*hemi*ao*(.25+key);
  vec3 H=normalize((viewMatrix*vec4(.35,1.,.45,0.)).xyz);float sp=max(dot(reflect(-V,normal),H),0.);float gl=1.-gRough;lit+=ao*(gl*gl*.55*pow(sp,mix(8.,60.,gl*gl))+(gRough<.3?.16*smoothstep(.55,1.,sp):0.));
  outgoingLight=lit;}
  #include <opaque_fragment>`;
 // colours: [helmet,jersey,number,trim,pants,pantStripe,sock,mask] as sRGB hex
 setTeam(t,cols,logo){cols.forEach((h,i)=>{const c=new THREE.Color();c.set(h);const v=c.convertLinearToSRGB();this.U.cols.value[t*8+i].copy(v)});this.U.logoIx.value[t]=logo;this.U.yk.value[t]=logo<0||logo%3==0?0:1}
 begin(){this.n=0;for(const B of this.bd)B.n=0}
 // ---- pose maths (quaternions as xyzw in flat arrays)
 sample(c,t,out){let f=c.loop?((t%1)+1)%1*c.n:Math.max(0,Math.min(1,t))*(c.n-1);let a=Math.floor(f),b=a+1;f-=a;if(c.loop){a%=c.n;b%=c.n}else b=Math.min(b,c.n-1);const q=c.q,A=a*72,B=b*72;for(let i=0;i<72;i+=4){let s=q[A+i]*q[B+i]+q[A+i+1]*q[B+i+1]+q[A+i+2]*q[B+i+2]+q[A+i+3]*q[B+i+3]<0?-1:1,l=0;for(let k=0;k<4;k++){const v=q[A+i+k]*(1-f)+s*f*q[B+i+k];out[i+k]=v;l+=v*v}l=1/Math.sqrt(l);for(let k=0;k<4;k++)out[i+k]*=l}return c.y[a]*(1-f)+c.y[b]*f}
 mix(a,b,w,i0=0,i1=18){for(let i=i0*4;i<i1*4;i+=4){const s=a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2]+a[i+3]*b[i+3]<0?-1:1;let l=0;for(let k=0;k<4;k++){const v=a[i+k]*(1-w)+s*w*b[i+k];a[i+k]=v;l+=v*v}l=1/Math.sqrt(l);for(let k=0;k<4;k++)a[i+k]*=l}}
 static mul(o,oi,a,ai,b,bi){const ax=a[ai],ay=a[ai+1],az=a[ai+2],aw=a[ai+3],bx=b[bi],by=b[bi+1],bz=b[bi+2],bw=b[bi+3];o[oi]=aw*bx+ax*bw+ay*bz-az*by;o[oi+1]=aw*by-ax*bz+ay*bw+az*bx;o[oi+2]=aw*bz+ax*by-ay*bx+az*bw;o[oi+3]=aw*bw-ax*bx-ay*by-az*bz}
 static rot(q,i,v){const x=q[i],y=q[i+1],z=q[i+2],w=q[i+3],a=v[0],b=v[1],c=v[2],tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return[a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]}
 // rotation that takes the resting arm axis (sg,0,0) to d and the resting +z to f
 static aim(sg,d,f){const k=f[0]*d[0]+f[1]*d[1]+f[2]*d[2];let a=f[0]-d[0]*k,b=f[1]-d[1]*k,c=f[2]-d[2]*k,l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;const x=d[0]*sg,y=d[1]*sg,z=d[2]*sg;return Players.bq(x,y,z,b*z-c*y,c*x-a*z,a*y-b*x,a,b,c)}
 static bq(a,b,c,d,e,f,g,h,i){const t=a+e+i;let s,q;if(t>0){s=Math.sqrt(t+1)*2;q=[(f-h)/s,(g-c)/s,(b-d)/s,s/4]}else if(a>e&&a>i){s=Math.sqrt(1+a-e-i)*2;q=[s/4,(b+d)/s,(g+c)/s,(f-h)/s]}else if(e>i){s=Math.sqrt(1+e-a-i)*2;q=[(b+d)/s,s/4,(f+h)/s,(g-c)/s]}else{s=Math.sqrt(1+i-a-e)*2;q=[(g+c)/s,(f+h)/s,s/4,(b-d)/s]}return q}
 static bl(G,o,q,w){const s=G[o]*q[0]+G[o+1]*q[1]+G[o+2]*q[2]+G[o+3]*q[3]<0?-1:1;let l=0;for(let k=0;k<4;k++){const v=G[o+k]*(1-w)+s*w*q[k];G[o+k]=v;l+=v*v}l=1/Math.sqrt(l);for(let k=0;k<4;k++)G[o+k]*=l}
 // smallest turn that brings the arm's axis onto d, so sleeves and skin don't wring
 swing(o,sg,d,w){const G=this.G,a=Players.rot(G,o,[sg,0,0]);let x=a[1]*d[2]-a[2]*d[1],y=a[2]*d[0]-a[0]*d[2],z=a[0]*d[1]-a[1]*d[0],c=1+a[0]*d[0]+a[1]*d[1]+a[2]*d[2];if(c<.02){x=0;y=1;z=0;c=.02}const l=1/Math.hypot(x,y,z,c),q=[x*l,y*l,z*l,c*l],r=[0,0,0,0];Players.mul(r,0,q,0,G,o);Players.bl(G,o,r,w)}
 // reach a point: K={t palm target, w weight, el elbow direction, f fingers, n palm normal}, all in world space
 reach(i,K,sc){const G=this.G,X=this.X,sg=i<8?1:-1,j=i<8?i-5:i-9,x=X[i*3],y=X[i*3+1],z=X[i*3+2];
  if(j==0){const f=K.f,T=K.T=[K.t[0]-f[0]*.085*sc,K.t[1]-f[1]*.085*sc,K.t[2]-f[2]*.085*sc];let a=T[0]-x,b=T[1]-y,c=T[2]-z;const D=Math.hypot(a,b,c)||1e-3,l1=.3*sc,l2=.265*sc,L=Math.max(.12,Math.min(D,(l1+l2)*.992));a/=D;b/=D;c/=D;const e=K.el,k=e[0]*a+e[1]*b+e[2]*c;let p=e[0]-a*k,q=e[1]-b*k,r=e[2]-c*k;const m=Math.hypot(p,q,r)||1;p/=m;q/=m;r/=m;const co=(l1*l1+L*L-l2*l2)/(2*l1*L),s=Math.sqrt(Math.max(0,1-co*co));this.swing(i*4,sg,[a*co+p*s,b*co+q*s,c*co+r*s],K.w);
   const n=K.n,h=f[0]*n[0]+f[1]*n[1]+f[2]*n[2];let u=f[0]*h-n[0],v=f[1]*h-n[1],o=f[2]*h-n[2];const l=Math.hypot(u,v,o)||1;u/=l;v/=l;o/=l;const x0=f[0]*sg,y0=f[1]*sg,z0=f[2]*sg;K.hq=Players.bq(x0,y0,z0,u,v,o,y0*o-z0*v,z0*u-x0*o,x0*v-y0*u)}
  else if(j==1){let a=K.T[0]-x,b=K.T[1]-y,c=K.T[2]-z;const D=Math.hypot(a,b,c)||1e-3,d=[a/D,b/D,c/D];this.swing(i*4,sg,d,K.w);
   // share the hand's roll with the forearm
   const g=[G[i*4],G[i*4+1],G[i*4+2],G[i*4+3]],r=[0,0,0,0];Players.mul(r,0,K.hq,0,[-g[0],-g[1],-g[2],g[3]],0);let t=2*Math.atan2(r[0]*d[0]+r[1]*d[1]+r[2]*d[2],r[3]);if(t>Math.PI)t-=2*Math.PI;if(t<-Math.PI)t+=2*Math.PI;t=Math.max(-1.7,Math.min(1.7,t*.6));const s=Math.sin(t/2),e=[0,0,0,0];Players.mul(e,0,[d[0]*s,d[1]*s,d[2]*s,Math.cos(t/2)],0,g,0);Players.bl(G,i*4,e,K.w)}
  else if(j==2)Players.bl(G,i*4,K.hq,K.w)}
 // bend and twist the trunk: hips, waist and chest share it, the legs stay put
 lean(p,i,q,o){const t=(p.tw||0)*[.12,.17,.21][i],b=(p.bn||0)*[.21,.15,.14][i],c=[0,0,0,0];const s=(p.sl||0)*[.12,.19,.19][i];Players.mul(c,0,[0,Math.sin(t),0,Math.cos(t)],0,[Math.sin(b),0,0,Math.cos(b)],0);if(s){const d=[0,0,0,0];Players.mul(d,0,[0,0,Math.sin(s),Math.cos(s)],0,c,0);for(let k=0;k<4;k++)c[k]=d[k]}Players.mul(this.Ln||(this.Ln=[0,0,0,0]),0,c,0,q,o)}
 // turn the head (and a little of the neck) toward a point
 gaze(L,w){const G=this.G,X=this.X,d=[L[0]-X[9],L[1]-X[10],L[2]-X[11]],g=[-G[8],-G[9],-G[10],G[11]],v=Players.rot(g,0,d),l=Math.hypot(...v)||1,ya=Math.max(-1.2,Math.min(1.2,Math.atan2(v[0],v[2]))),pi=Math.max(-.7,Math.min(.55,Math.asin(v[1]/l)));const a=[0,Math.sin(ya/2),0,Math.cos(ya/2)],b=[-Math.sin(pi/2),0,0,Math.cos(pi/2)],c=[0,0,0,0],e=[0,0,0,0];Players.mul(c,0,a,0,b,0);Players.mul(e,0,G,8,c,0);Players.bl(G,12,e,w)}
 // p: {q (local quats, Float32Array 72), px,py,pz, h heading, roll, scale, bulk, team, num, tone, name, slv, glv}
 push(p){const n=this.n++;if(n>=MAXP)return;const G=this.G,X=this.X,q=p.q,B=this.bones,sc=p.scale||1,par=this.par;const hy=p.h/2,hr=(p.roll||0)/2,hp=(p.pitch||0)/2;
  const Y=[0,Math.sin(hy),0,Math.cos(hy)],Z=[0,0,Math.sin(hr),Math.cos(hr)],PX=[Math.sin(hp),0,0,Math.cos(hp)],T=[0,0,0,0],T2=[0,0,0,0];Players.mul(T,0,Y,0,Z,0);Players.mul(T2,0,T,0,PX,0);
  const T3=T2.slice();if(p.fx){const a=p.fx/2;Players.mul(T3,0,T2,0,[Math.sin(a),0,0,Math.cos(a)],0)}
  let o=n*240;for(let i=0;i<18;i++){const a=par[i];if(a<0){Players.mul(G,0,T3,0,q,0);this.h0=null;if(p.tw||p.bn||p.sl){this.h0=[G[0],G[1],G[2],G[3]];this.lean(p,0,q,0);Players.mul(G,0,T3,0,this.Ln,0)}const r=Players.rot(T2,0,[0,p.py*sc,0]);X[0]=p.px+r[0];X[1]=r[1]+(p.lift||0);X[2]=p.pz+r[2]}else{const P0=(i==12||i==15)&&this.h0?this.h0:null;Players.mul(G,i*4,P0||G,P0?0:a*4,q,i*4);if(i<3&&(p.tw||p.bn||p.sl)){this.lean(p,i,q,i*4);Players.mul(G,i*4,G,a*4,this.Ln,0)}const v=Players.rot(G,a*4,this.off[i]);for(let k=0;k<3;k++)X[i*3+k]=X[a*3+k]+v[k]*sc;if(i==3){if(p.look&&p.lw>.01)this.gaze(p.look,p.lw)}else if(i<12&&i!=4&&i!=8){const K=i<8?p.ikL:p.ikR;if(K&&K.w>.01)this.reach(i,K,sc)}}
   const x=G[i*4],y=G[i*4+1],z=G[i*4+2],w=G[i*4+3],b=this.bind[i];const m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
   for(let r=0;r<3;r++){const m0=m[r*3]*sc,m1=m[r*3+1]*sc,m2=m[r*3+2]*sc;B[o++]=m0;B[o++]=m1;B[o++]=m2;B[o++]=X[i*3+r]-(m0*b[0]+m1*b[1]+m2*b[2])}}
  this.pads(o,sc);
  const l=Players.rot(G,28,[.09,-.03,.03]),r=Players.rot(G,44,[-.09,-.03,.03]);p.hl=[X[21]+l[0]*sc,X[22]+l[1]*sc,X[23]+l[2]*sc];p.hr=[X[33]+r[0]*sc,X[34]+r[1]*sc,X[35]+r[2]*sc];{const c=Players.rot(G,8,[0,.17,.17]);p.ch=[X[6]+c[0]*sc,X[7]+c[1]*sc,X[8]+c[2]*sc]}p.sh=[X[6],X[7]+.17*sc,X[8]];p.head=[X[9],X[10],X[11]];p.hipP=[X[0],X[1],X[2]];p.gq=[G[40],G[41],G[42],G[43]];
  const Q=this.bd[p.bd??1],m=Q.n++;Q.iA.array.set([n,p.team,p.num,p.tone],m*4);Q.iB.array.set([p.name||0,p.vis?1:0,p.slv||0,p.glv||0],m*4)}
 // shoulder pads: they sit on the chest, dip a little when the arm hangs and ride up when it lifts
 pads(o,sc){const G=this.G,X=this.X,B=this.bones,c=[-G[8],-G[9],-G[10],G[11]];for(let s=0;s<2;s++){const i=s?9:5,sg=s?-1:1,a=Players.rot(c,0,Players.rot(G,i*4,[sg,0,0])),w=.10+.45*Math.max(0,Math.min(1,(a[1]+.25)/1.1));
   let x=sg*(1-w)+a[0]*w,y=a[1]*w,z=a[2]*w*1.2;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
   // shortest turn from the resting axis (sg,0,0) to (x,y,z), then into the chest's frame
   const k=1/Math.hypot(1+sg*x,z,y),q=[0,-sg*z*k,sg*y*k,(1+sg*x)*k],e=[0,0,0,0];Players.mul(e,0,G,8,q,0);
   const[f,g,h,v]=e,b=this.bind[i],b2=this.bind[2],p=Players.rot(G,8,[b[0]-b2[0],b[1]-b2[1],b[2]-b2[2]]),m=[1-2*(g*g+h*h),2*(f*g-h*v),2*(f*h+g*v),2*(f*g+h*v),1-2*(f*f+h*h),2*(g*h-f*v),2*(f*h-g*v),2*(g*h+f*v),1-2*(f*f+g*g)];
   for(let r=0;r<3;r++){const m0=m[r*3]*sc,m1=m[r*3+1]*sc,m2=m[r*3+2]*sc;B[o++]=m0;B[o++]=m1;B[o++]=m2;B[o++]=X[6+r]+p[r]*sc-(m0*b[0]+m1*b[1]+m2*b[2])}}}
 end(){for(const B of this.bd){for(const m of B.m){m.geometry.instanceCount=B.n;m.visible=B.n>0&&(m.lod==null||m.lod==(this.near?1:0))}B.iA.needsUpdate=B.iB.needsUpdate=true}this.bt.needsUpdate=true}
}
