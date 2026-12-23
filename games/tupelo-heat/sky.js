// Tupelo Heat: scene, sun, sky, haze, reflections and the time of day.
'use strict';
const scene = new T3.Scene(), camera = new T3.PerspectiveCamera(62, 1, .25, 14000);
const hemi = new T3.HemisphereLight(0xffffff, 0x55603a, .3), sun = new T3.DirectionalLight(0xffffff, 1.5), sun2 = new T3.DirectionalLight(0x000000, 1); scene.add(hemi, sun, sun.target, sun2, sun2.target);
const SH = { near: 50, far: 420, x: 1e9, z: 0, t: 0 };
for (const [l, r] of [[sun, SH.near], [sun2, SH.far]]) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 1500 }); }
sun.shadow.bias = -.00005; sun.shadow.normalBias = .04; sun2.shadow.bias = -.0003; sun2.shadow.normalBias = .45; sun2.shadow.autoUpdate = false; sun2.shadow.radius = .8;
scene.fog = new T3.Fog(0xffffff, 120, 4200);
const skyU = { top: { value: new T3.Color() }, hor: { value: new T3.Color() }, sunC: { value: new T3.Color() }, dir: { value: new T3.Vector3(0, 1, 0) }, night: { value: 0 }, t: { value: 0 }, disc: { value: 1 } };
const skyMat = u => new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, depthTest: false, uniforms: u,
  vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vD; uniform vec3 top,hor,sunC,dir; uniform float night,t,disc;
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
  float fb(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ s+=a*n(p); p=m*p; a*=.5; } return s; }
  void main(){ vec3 d=normalize(vD); float e=max(d.y,0.); vec3 c=mix(hor,top,pow(e,.5)); float s=max(dot(d,dir),0.);
    c+=sunC*(smoothstep(.99985,.99996,s)*26.*(1.-night)*disc+pow(s,700.)*1.6*(1.-night)*disc+pow(s,40.)*.22+pow(s,5.)*.13)*(1.-night*.75);
    vec2 p=d.xz/(d.y+.16)*1.15+t*.0025; float k=fb(p), k2=fb(p+dir.xz*.14); float cv=smoothstep(.47,.74,k)*smoothstep(.015,.16,d.y); float lit=clamp(.55+(k-k2)*3.2,0.,1.);
    vec3 cc=mix(hor*.62+top*.16, hor*.55+sunC*.62, lit)+sunC*pow(s,8.)*.5*(1.-cv*.6); c=mix(c,cc,cv*.86*(1.-night*.8));
    vec3 q=d*150.,i=floor(q); float r=h(i.xy+i.z*vec2(17.3,5.7)); c+=step(.991,r)*smoothstep(.34,.05,length(q-i-.5))*(.25+fract(r*7919.)*1.1)*night*smoothstep(.04,.3,d.y)*(1.-cv);
    if(d.y<0.) c=mix(c,hor*.32,smoothstep(0.,.03,-d.y)*(1.-disc));
    gl_FragColor=vec4(max(c,0.),1.);
    #include <encodings_fragment>
  }` });
const sky = new T3.Mesh(new T3.SphereGeometry(5000, 32, 20), skyMat(skyU)); sky.renderOrder = -60; sky.frustumCulled = false; scene.add(sky);
const envScene = new T3.Scene(); envScene.add(new T3.Mesh(new T3.SphereGeometry(50, 24, 16), skyMat(Object.assign({}, skyU, { disc: { value: 0 } }))));
//          hour  top       horizon   sun       sunI  env  hemiSky   night
const KEY = [[0, '#050a18', '#141c30', '#7f97c9', .34, .5, '#26304a', 1], [5.2, '#0a1228', '#2a2438', '#8f97c0', .3, .5, '#2a3352', .9], [6.5, '#27497c', '#e39468', '#ff9a5c', 1.2, .7, '#8c9cc0', .25], [8, '#2f66a8', '#c3d2da', '#ffe2bd', 2.3, .85, '#b9cbe0', 0], [12, '#2a62a8', '#b9cfdc', '#fff4e2', 2.7, .9, '#c4d6ea', 0], [16.5, '#2d64a6', '#c2d0d4', '#ffeccb', 2.5, .85, '#c0d0e2', 0], [18.4, '#31568c', '#e8b47e', '#ffb066', 2.1, .75, '#a9acc6', 0], [19.4, '#22305c', '#dd7040', '#ff7838', 1.0, .6, '#6d6c94', .4], [20.4, '#0a1228', '#33283f', '#8a93c4', .18, .5, '#2f3858', .9], [24, '#03060f', '#0a1120', '#7f97c9', .16, .5, '#26304a', 1]];
const ENV = { t: 17.6, night: 0 }, _a = new T3.Color(), _b = new T3.Color(); let pmrem = null, envStamp = -9, envRT = null;
function setTime(h, renderer) {
  h = (h % 24 + 24) % 24; ENV.t = h; let i = 0; while (KEY[i + 1][0] <= h) i++; const A = KEY[i], B = KEY[i + 1], t = (h - A[0]) / (B[0] - A[0]), mix = (k, o) => o.copy(_a.set(A[k]).convertSRGBToLinear()).lerp(_b.set(B[k]).convertSRGBToLinear(), t);
  mix(1, skyU.top.value); mix(2, skyU.hor.value); mix(3, skyU.sunC.value); sun.color.copy(skyU.sunC.value); sun.intensity = lerp(A[4], B[4], t); mix(6, hemi.color); hemi.groundColor.set(.1, .095, .07); 
  const n = ENV.night = lerp(A[7], B[7], t); hemi.intensity = .34 + n * 1.15; skyU.night.value = NIGHT.value = n; scene.fog.color.copy(skyU.hor.value).multiplyScalar(.82).lerp(skyU.top.value, .12);
  const day = h > 5.8 && h < 19.9, a = day ? (h - 5.8) / 14.1 * PI : 1.9; skyU.dir.value.set(Math.cos(a), Math.max(.07, Math.sin(a) * 1.15), .5).normalize();
  for (const m of facMats) m.emissiveIntensity = n * .9; MAT.pool2.opacity = n * .42; MAT.bulb.opacity = n * .9; MAT.pool2.visible = MAT.bulb.visible = n > .05; SIGNM.value = .08 + n * .9; MAT.lit.emissiveIntensity = .25 + n * 2.2;
  if (renderer && Math.abs(h - envStamp) > .75) { envStamp = h; if (!pmrem) pmrem = new T3.PMREMGenerator(renderer); const r = pmrem.fromScene(envScene, .03, 1, 100); scene.environment = r.texture; envRT?.dispose(); envRT = r; SH.t = 0; }
}
const SIGNM = { value: .1 };
function placeSun(x, y, z) {
  const snap = (l, r, x, z) => { const s = 2 * r / l.shadow.mapSize.x * 6; x = Math.round(x / s) * s; z = Math.round(z / s) * s; l.target.position.set(x, y, z); l.position.copy(skyU.dir.value).multiplyScalar(700).add(l.target.position); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
  snap(sun, SH.near, x, z); const now = performance.now(); if (hyp(x - SH.x, z - SH.z) > 45 || now - SH.t > 9000 || SH.dirty && now - SH.t > 700) { SH.x = x; SH.z = z; SH.t = now; SH.dirty = false; snap(sun2, SH.far, x, z); sun2.shadow.needsUpdate = true; }
  sky.position.copy(camera.position); scene.fog.near = 60; scene.fog.far = 5200;
}
