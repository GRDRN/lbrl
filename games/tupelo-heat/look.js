// Tupelo Heat: how things look. Shadow and haze shaders, painted textures, materials and the mesh builder.
'use strict';
// Two nested shadow maps (sharp near you, coarse far away) and sun-tinted haze, patched into three.js once for every material.
{
  const C = T3.ShaderChunk, a = C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS');
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalDirectLightIrradiance( directionalLights[ 0 ], geometry, directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if ( receiveShadow ) {
    vec2 sc = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ); float sk = smoothstep( .43, .49, max( sc.x, sc.y ) ), sh = 1.;
    DirectionalLightShadow s0 = directionalLightShadows[ 0 ], s1 = directionalLightShadows[ 1 ];
    if ( sk < 1. ) sh = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
    if ( sk > 0. ) sh = mix( sh, getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] ), sk );
    directLight.color *= sh;
  }
  #endif
  RE_Direct( directLight, geometry, material, reflectedLight );
#endif
` + C.lights_fragment_begin.slice(b);
  C.fog_fragment = `
#ifdef USE_FOG
  float fogFactor = 1. - exp( - max( 0., fogDepth - fogNear ) / fogFar ); vec3 fogC = fogColor;
  #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
    fogC += directionalLights[ 0 ].color * .07 * pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0. ), 7. );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
#endif`;
}

// ---------------------------------------------------------------- textures, all painted here
const canv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const half = c => { const h = canv(c.width >> 1, c.height >> 1, g => g.drawImage(c, 0, 0, c.width >> 1, c.height >> 1)); drop(c); return h; };
const tex = (c, rep = true, srgb = true) => { const t = new T3.CanvasTexture(c); if (LITE) t.onUpdate = () => { if (t.image !== blankC) drop(t.image); }; if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; if (srgb) t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t; };
const lum = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const noise = (g, w, h, n, a, dark = 0, light = 255, s = 2) => { for (let i = 0; i < n; i++) { const v = Math.random() < .5 ? dark : light; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * s + 1, Math.random() * s + 1); } };
const blotch = (g, w, h, n, r0, r1, cols, a) => { for (let i = 0; i < n; i++) { const x = rnd(w), y = rnd(h), r = rnd(r0, r1), c = pick(cols); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue; const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } } };
// Surface bumps: a painted height map (grey) turned into a normal map.
function normalOf(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (i, j) => s[(((j + h) % h) * w + (i + w) % w) * 4], dx = (f(x - 1, y) - f(x + 1, y)) / 255 * k, dy = (f(x, y + 1) - f(x, y - 1)) / 255 * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4; o[i] = (dx * l * .5 + .5) * 255; o[i + 1] = (dy * l * .5 + .5) * 255; o[i + 2] = (l * .5 + .5) * 255; o[i + 3] = 255; }
  const n = canv(w, h, g => g.putImageData(new ImageData(o, w, h), 0, 0)); return tex(LITE && w > 600 ? half(n) : n, true, false);
}
const TEX = {};
TEX.grass = tex(canv(512, 512, (g, w, h) => {      // close-up grass, averages to mid grey so it can tint the aerial colour
  lum(g, 0, 0, w, h, '#7d8072'); blotch(g, w, h, 80, 20, 80, ['60,66,44', '150,146,120', '96,104,70'], .3);
  for (let i = 0; i < 26000; i++) { g.strokeStyle = `hsla(${rnd(55, 95)},${rnd(10, 26)}%,${rnd(24, 74)}%,.55)`; const x = rnd(w), y = rnd(h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-3, 3), y - rnd(2, 8)); g.stroke(); }
}));
const aspC = canv(512, 512, (g, w, h) => {
  lum(g, 0, 0, w, h, '#808080'); blotch(g, w, h, 40, 40, 130, ['60,60,60', '165,163,158'], .16); noise(g, w, h, 60000, .3, 20, 235, 1.6);
  g.lineWidth = 1.3; for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(16,16,18,.42)'; g.beginPath(); let x = rnd(w), y = rnd(h), a = rnd(6.3); g.moveTo(x, y); for (let k = 0; k < 26; k++) { a += rnd(-.6, .6); g.lineTo(x += Math.cos(a) * 11, y += Math.sin(a) * 11); } g.stroke(); }
});
TEX.asphalt = tex(aspC); TEX.asphaltN = normalOf(aspC, 1.1);
TEX.conc = tex(canv(512, 512, (g, w, h) => { lum(g, 0, 0, w, h, '#b9b6ae'); blotch(g, w, h, 60, 30, 110, ['120,116,108', '214,210,200'], .2); noise(g, w, h, 30000, .13); for (let i = 0; i < 4; i++) { lum(g, 0, i * 128, w, 3, 'rgba(50,48,44,.5)'); lum(g, i * 128, 0, 3, h, 'rgba(50,48,44,.5)'); } }));

// ---------------------------------------------------------------- facades: colour, bumps, shine and lit windows for a tile of 4 bays by 2 floors
const std = o => new T3.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
const NIGHT = { value: 0 };
const facMats = [];
function facade(paint, o = {}) {
  const W = 1024, H = 512, [c, d, r, e] = ['#888', '#808080', '#e0e0e0', '#000'].map(f => canv(W, H, g => lum(g, 0, 0, W, H, f))), g = c.getContext('2d'), b = d.getContext('2d'), s = r.getContext('2d'), l = e.getContext('2d');
  const win = (x, y, w, h, q = {}) => {
    const fr = q.f || '#efece4', t = q.t ?? 7, bars = q.b ?? 1, rows = q.r ?? 1;
    lum(g, x - t, y - t, w + 2 * t, h + 2 * t, fr); lum(b, x - t, y - t, w + 2 * t, h + 2 * t, '#a8a8a8'); lum(s, x - t, y - t, w + 2 * t, h + 2 * t, '#9a9a9a');
    const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, '#3a4a55'); k.addColorStop(.5, '#1d2830'); k.addColorStop(1, '#10171c'); g.fillStyle = k; g.fillRect(x, y, w, h); lum(b, x, y, w, h, '#5a5a5a'); lum(s, x, y, w, h, '#161616');
    if (q.c ?? Math.random() < .6) { const cl = pick(['#d8d2c4', '#c9c2b2', '#e4dfd2', '#b9b4a8']); g.globalAlpha = .62; const m = Math.random(); if (m < .5) lum(g, x, y, w, h * rnd(.25, .6), cl); else { lum(g, x, y, w * .22, h, cl); lum(g, x + w * .78, y, w * .22, h, cl); } g.globalAlpha = 1; }
    if (Math.random() < (q.l ?? .42)) { const col = pick(['#ffc877', '#ffd9a0', '#ffb45c', '#d6e2ff']); const k2 = l.createLinearGradient(0, y, 0, y + h); k2.addColorStop(0, col); k2.addColorStop(1, '#3a2a18'); l.fillStyle = k2; l.fillRect(x, y, w, h); }
    for (let i = 1; i <= bars; i++) { const bx = x + w * i / (bars + 1) - 2.5; lum(g, bx, y, 5, h, fr); lum(b, bx, y, 5, h, '#8a8a8a'); lum(l, bx, y, 5, h, '#000'); lum(s, bx, y, 5, h, '#aaa'); }
    for (let i = 1; i <= rows; i++) { const by = y + h * i / (rows + 1) - 2; lum(g, x, by, w, 4, fr); lum(b, x, by, w, 4, '#8a8a8a'); lum(l, x, by, w, 4, '#000'); }
    lum(g, x, y, w, 6, 'rgba(0,0,0,.45)');
  };
  paint({ g, b, s, l, W, H, win }); blotch(g, W, H, 26, 60, 200, ['30,26,20', '255,250,238'], .07); noise(g, W, H, 14000, .07);
  const s2 = LITE ? half : c => c, nm = normalOf(d, o.k || 2.4); if (LITE) drop(d);
  const m = std({ map: tex(c), normalMap: nm, roughnessMap: tex(s2(r), true, false), roughness: 1, emissiveMap: tex(s2(e)), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, envMapIntensity: 1 });
  m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix( .55, 1., smoothstep( -.02, .22, vUv.y ) );'); };   // grounded: darker where wall meets earth
  facMats.push(m); return m;
}
// Real brick proportions: 20 cm by 7 cm on a 256 px bay
const brickW = ({ g, b, s, W, H }, base, cols, bw = 14, bh = 5.33) => { lum(g, 0, 0, W, H, base); lum(b, 0, 0, W, H, '#6a6a6a'); lum(s, 0, 0, W, H, '#eee'); const n = Math.round(H / bh), m = Math.round(W / bw), y1 = H / n, x1 = W / m; for (let j = 0; j < n; j++) for (let i = -1; i < m; i++) { const x = i * x1 + (j % 2) * x1 / 2; g.fillStyle = pick(cols); g.globalAlpha = rnd(.65, 1); g.fillRect(x, j * y1, x1 - 1.4, y1 - 1.2); g.globalAlpha = 1; } b.fillStyle = '#9c9c9c'; for (let j = 0; j < n; j++) for (let i = -1; i < m; i++) b.fillRect(i * x1 + (j % 2) * x1 / 2, j * y1, x1 - 1.6, y1 - 1.4); };
const BR = ['#c4b0a4', '#b59d90', '#d2c0b4', '#a88f82', '#bda79b'];      // near-neutral: the wall's own colour comes from its tint
const sills = (f, x, y, w) => { lum(f.g, x - 10, y, w + 20, 11, '#d9d3c6'); lum(f.b, x - 10, y, w + 20, 11, '#d0d0d0'); };
const shutter = (f, x, y, w, h, c) => { lum(f.g, x, y, w, h, c); lum(f.b, x, y, w, h, '#b4b4b4'); for (let i = y + 6; i < y + h - 4; i += 6) { lum(f.g, x + 3, i, w - 6, 2, 'rgba(0,0,0,.35)'); lum(f.b, x + 3, i, w - 6, 2, '#707070'); } };
const door = (f, x, y, w, h, c) => { lum(f.g, x - 9, y - 9, w + 18, h + 9, '#f2efe8'); lum(f.b, x - 9, y - 9, w + 18, h + 9, '#bbb'); lum(f.g, x, y, w, h, c); lum(f.b, x, y, w, h, '#707070'); for (const [a, b] of [[.12, .08], [.55, .08], [.12, .55], [.55, .55]]) { lum(f.g, x + w * a, y + h * b, w * .33, h * .37, 'rgba(0,0,0,.18)'); lum(f.b, x + w * a, y + h * b, w * .33, h * .37, '#8c8c8c'); } lum(f.g, x + w * .86, y + h * .5, 6, 6, '#e8c46a'); };
const siding = f => { const { g, b, s, W, H } = f; lum(g, 0, 0, W, H, '#f0eee9'); lum(s, 0, 0, W, H, '#b8b8b8'); for (let y = 0; y < H; y += 12) { const k = b.createLinearGradient(0, y, 0, y + 12); k.addColorStop(0, '#6c6c6c'); k.addColorStop(1, '#a4a4a4'); b.fillStyle = k; b.fillRect(0, y, W, 12); lum(g, 0, y, W, 2, 'rgba(40,40,52,.32)'); } lum(g, 0, H - 26, W, 26, '#9c958a'); };
const homeWin = (f, dr) => { const sh = pick(['#39434a', '#2f3b33', '#4a2d26', '#5a6268']); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = i * 256, y = r * 256; if (r && dr && i === 1) door(f, x + 86, y + 62, 82, 170, pick(['#7a2a20', '#2c473d', '#33445a', '#4a3324'])); else if (dr || i % 2 === 0 || !r) { f.win(x + 82, y + 66, 92, 112, { b: 0, r: 1 }); shutter(f, x + 42, y + 60, 30, 124, sh); shutter(f, x + 184, y + 60, 30, 124, sh); sills(f, x + 82, y + 186, 92); } } };
const FAC = {
  siding: () => facade(f => { siding(f); homeWin(f, 0); }), sidingF: () => facade(f => { siding(f); homeWin(f, 1); }),
  ranch: () => facade(f => { brickW(f, '#a79f97', BR); homeWin(f, 0); }), ranchF: () => facade(f => { brickW(f, '#a79f97', BR); homeWin(f, 1); }),
  brick: () => facade(f => { brickW(f, '#a79f97', BR); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) if (!(r && i % 2)) { f.win(i * 256 + 84, r * 256 + 58, 88, 130, { f: '#d6cfc0' }); sills(f, i * 256 + 84, r * 256 + 196, 88); lum(f.g, i * 256 + 74, r * 256 + 38, 108, 14, '#b7a698'); } }),
  brickp: () => facade(f => brickW(f, '#a79f97', BR)),
  stone: () => facade(f => { const { g, b, W, H } = f; lum(g, 0, 0, W, H, '#dcd5c5'); lum(b, 0, 0, W, H, '#909090'); const n = 12; for (let j = 0; j < n; j++) { lum(g, 0, j * H / n, W, 3, 'rgba(84,74,58,.5)'); lum(b, 0, j * H / n, W, 4, '#3c3c3c'); for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * W / 12; lum(g, x, j * H / n, 3, H / n, 'rgba(84,74,58,.45)'); lum(b, x, j * H / n, 4, H / n, '#3c3c3c'); g.fillStyle = `rgba(110,96,70,${rnd(.14)})`; g.fillRect(x, j * H / n, W / 12, H / n); } } }),
  stucco: () => facade(f => { const { g, b, W, H } = f; lum(g, 0, 0, W, H, '#eae5da'); noise(b, W, H, 60000, .3, 60, 200, 2); for (let x = 0; x < W; x += 256) { lum(g, x, 0, 4, H, 'rgba(70,64,56,.4)'); lum(b, x, 0, 5, H, '#404040'); } lum(g, 0, H * .62, W, 5, 'rgba(70,64,56,.4)'); lum(b, 0, H * .62, W, 6, '#404040'); lum(g, 0, H - 70, W, 70, 'rgba(90,80,70,.25)'); }),
  metal: () => facade(f => { const { g, b, s, W, H, win } = f; lum(g, 0, 0, W, H, '#e2e5e7'); lum(s, 0, 0, W, H, '#7c7c7c'); for (let x = 0; x < W; x += 21.33) { lum(g, x, 0, 4, H, 'rgba(50,60,70,.25)'); lum(b, x, 0, 6, H, '#d6d6d6'); lum(b, x + 6, 0, 3, H, '#505050'); } for (const i of [0, 2]) { const x = i * 256 + 44; lum(g, x, 300, 168, 212, '#8d959b'); lum(b, x, 300, 168, 212, '#6c6c6c'); for (let y = 312; y < 512; y += 24) { lum(g, x, y, 168, 3, 'rgba(30,35,40,.55)'); lum(b, x, y, 168, 5, '#3c3c3c'); } } win(256 + 60, 90, 140, 46, { f: '#a9b0b5', b: 3, r: 0, c: false }); }),
  metalp: () => facade(f => { const { g, b, s, W, H } = f; lum(g, 0, 0, W, H, '#e2e5e7'); lum(s, 0, 0, W, H, '#7c7c7c'); for (let x = 0; x < W; x += 21.33) { lum(g, x, 0, 4, H, 'rgba(50,60,70,.25)'); lum(b, x, 0, 6, H, '#d6d6d6'); lum(b, x + 6, 0, 3, H, '#505050'); } }),
  office: () => facade(f => { const { g, b, W, H, win } = f; lum(g, 0, 0, W, H, '#d6d0c4'); lum(b, 0, 0, W, H, '#a0a0a0'); for (let r = 0; r < 2; r++) { lum(g, 0, r * 256 + 214, W, 5, 'rgba(60,54,46,.5)'); lum(b, 0, r * 256 + 214, W, 6, '#404040'); for (let i = 0; i < 4; i++) win(i * 256 + 18, r * 256 + 54, 220, 146, { f: '#6d6a64', t: 5, b: 2, r: 0, l: .55 }); } }),
  glass: () => facade(f => { const { g, b, s, l, W, H } = f; lum(g, 0, 0, W, H, '#20303a'); lum(s, 0, 0, W, H, '#0e0e0e'); for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${pick(['70,96,110', '40,60,72', '96,120,130'])},${rnd(.1, .5)})`; g.fillRect(i * 64, r * 256, 64, 256); if (Math.random() < .5) lum(l, i * 64 + 4, r * 256 + 60, 56, 150, pick(['#ffdca0', '#dfe8ff', '#ffcf8a'])); } for (let r = 0; r < 2; r++) { lum(g, 0, r * 256 + 214, W, 42, '#33424b'); lum(l, 0, r * 256 + 208, W, 48, '#000'); lum(g, 0, r * 256 + 210, W, 5, '#98a2a6'); } for (let i = 0; i < 16; i++) { lum(g, i * 64, 0, 5, H, '#98a2a6'); lum(b, i * 64, 0, 5, H, '#d0d0d0'); lum(s, i * 64, 0, 5, H, '#707070'); } }),
  front: () => facade(f => { const { g, b, l, W, H, win } = f; lum(g, 0, 0, W, H, '#cfc7ba'); lum(g, 0, 236, W, 32, '#a89f90'); lum(b, 0, 236, W, 32, '#c8c8c8'); for (let i = 0; i < 4; i++) { win(i * 256 + 14, 296, 228, 184, { f: '#33302c', t: 8, b: i % 2 ? 1 : 2, r: 0, c: false, l: 1 }); } lum(g, 0, 492, W, 20, '#5d564d'); lum(g, 300, 292, 84, 214, '#24211f'); lum(g, 310, 302, 64, 194, '#33505c'); lum(l, 310, 302, 64, 194, '#caa56a'); })
};
const TILE = { siding: [3.6, 2.8], ranch: [3.6, 2.8], brick: [3.8, 3.5], brickp: [3.6, 2.8], stone: [3.2, 3.4], stucco: [5, 5], metal: [6, 5], metalp: [6, 5], office: [3.4, 3.5], glass: [6, 3.7], front: [3.8, 3.6] }; TILE.sidingF = TILE.siding; TILE.ranchF = TILE.ranch;
const MAT = {}; for (const k in FAC) MAT[k] = FAC[k]();

// ---------------------------------------------------------------- roofs, trim, signs, ground layers
{
  const sh = canv(512, 512, (g, w, h) => { lum(g, 0, 0, w, h, '#a8a5a0'); for (let y = 0; y < h; y += 20) for (let x = -(y / 20 % 3) * 17; x < w; x += 34 + (x * 7 % 9)) { const v = rnd(110, 215) | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x, y, 33, 18); lum(g, x, y + 16, 34, 4, 'rgba(0,0,0,.5)'); } noise(g, w, h, 30000, .22); });
  MAT.roof = std({ vertexColors: true, map: tex(sh), normalMap: normalOf(sh, 1.6), roughness: .95 });
  const se = canv(256, 256, (g, w, h) => { lum(g, 0, 0, w, h, '#c4c4c4'); for (let x = 0; x < w; x += 64) { lum(g, x, 0, 5, h, '#fff'); lum(g, x + 5, 0, 4, h, '#6e6e6e'); } blotch(g, w, h, 20, 20, 80, ['120,110,100', '240,240,240'], .12); });
  MAT.seam = std({ vertexColors: true, map: tex(se), normalMap: normalOf(se, 1.5), roughness: .42, metalness: .35 });
  MAT.flat = std({ vertexColors: true, map: tex(canv(512, 512, (g, w, h) => { lum(g, 0, 0, w, h, '#c2c0bb'); blotch(g, w, h, 50, 30, 140, ['110,104,96', '236,232,224', '80,76,70'], .2); noise(g, w, h, 20000, .15); for (let y = 0; y < h; y += 128) lum(g, 0, y, w, 3, 'rgba(60,58,54,.4)'); })), roughness: .9 });
}
MAT.trim = std({ vertexColors: true, roughness: .75 });
MAT.gloss = std({ vertexColors: true, roughness: .12, metalness: .1, envMapIntensity: 1.3 });       // shop glass
MAT.dome = std({ vertexColors: true, roughness: .38, metalness: .55 });
MAT.lit = std({ vertexColors: true, roughness: .5, emissive: 0xffffff, emissiveIntensity: .25 }); MAT.lit.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor;'); };
const SPAL = [['#b3261e', '#fff3d6'], ['#f4ead2', '#7a1f16'], ['#1f4a63', '#ffe9b8'], ['#f2b632', '#2a1a10'], ['#23563c', '#fff6dc'], ['#262230', '#ffb14a'], ['#ece9e2', '#1e3350'], ['#5a2333', '#ffe6cf']];
const signRow = (g, t, x, y, w, h, i, sf) => { const [a, b] = SPAL[i % SPAL.length]; lum(g, x, y, w, h, a); g.strokeStyle = b; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = b; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${sf ? '700' : '400'} ${h * .62}px ${sf ? '"Barlow Condensed","Arial Narrow",sans-serif' : '"Alfa Slab One",Rockwell,serif'}`; g.fillText(t, x + w / 2, y + h * .54, w - 26); };

const flat = o => std(Object.assign({ depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, roughness: .95 }, o));
MAT.apron = flat({ map: TEX.asphalt, color: 0x4a4946 }); MAT.walk = flat({ map: TEX.conc, vertexColors: true });
MAT.water = std({ color: 0x0d1c1c, roughness: .07, metalness: 0, envMapIntensity: 1.25 });
MAT.creek = flat({ color: 0x1a241d, roughness: .12 }); MAT.pool = flat({ color: 0x2a9fc0, roughness: .06 });
MAT.rail = flat({ map: tex(canv(128, 128, (g, w, h) => { lum(g, 0, 0, w, h, '#77706a'); noise(g, w, h, 3000, .4); for (let y = 6; y < h; y += 32) lum(g, 18, y, 92, 13, '#4b3a2d'); for (const x of [34, 88]) { lum(g, x, 0, 6, h, '#6d5a4c'); lum(g, x + 2, 0, 2.5, h, '#d9dade'); } })), roughness: .8 });
const WT = { value: 0 };
MAT.water.onBeforeCompile = s => { s.uniforms.wt = WT; s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWP; uniform float wt;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 q=vWP.xz; vec2 dn=vec2(sin(q.x*1.3+wt*1.1)+sin(q.x*.7+q.y*1.9-wt*.8)+sin(q.y*3.1+q.x*2.3+wt*1.7)*.6, sin(q.y*1.1-wt)+sin(q.y*.8-q.x*1.7+wt*.9)+sin(q.x*3.7-q.y*1.9-wt*1.5)*.6)*.016; normal=normalize((viewMatrix*vec4(dn.x,1.,dn.y,0.)).xyz);'); };
// Road markings are drawn in the shader from distance across, distance along and distance to each junction.
function roadMat(deck) {
  const m = std({ map: TEX.asphalt, normalMap: TEX.asphaltN, roughness: .92 }); if (!deck) Object.assign(m, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aR; attribute vec3 aT; varying vec4 vR; varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR; vT=aT;');
    s.fragmentShader = `varying vec4 vR; varying vec3 vT;
      float ln(float d,float w){ float a=fwidth(d)+.001; return (1.-smoothstep(w,w+a,abs(d)))*min(1.,2.*w/a+.15); }
      float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y); }\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 tx=mix(mapTexelToLinear(texture2D(map,vUv)).rgb, mapTexelToLinear(texture2D(map,vUv*.19)).rgb, .4)/.216; float u=vR.x, hw=vR.y, j=min(vR.z,vR.w), ty=floor(vT.y+.5), v=vT.x;
      float base = ty<.5 ? .072 : (ty>2.5&&ty<3.5 ? .165 : .092); vec3 warm=vec3(1.02,1.,.965);
      vec3 c=mix(vec3(1.),tx,.62)*base*warm; c*=1.-.2*step(.5,ty)*smoothstep(.6,0.,abs(abs(abs(u)-hw*.5)-.8)); c*=.86+.28*ns(vec2(u*.5,v*.07)); float pt=smoothstep(.62,.9,ns(vec2(u*.35+7.,v*.11)))*step(.5,ty); c*=1.-.2*pt;
      c=mix(c,c*.62,smoothstep(hw-.55,hw,abs(u)));
      float wear=.62+.38*ns(vUv*22.); float open=smoothstep(.2,.6,j); vec3 yel=vec3(.62,.36,.045)*wear, wh=vec3(.62)*wear;
      float dash=smoothstep(.0,.03,fract(v/12.)-.02)*(1.-smoothstep(.27,.3,fract(v/12.)));
      if(ty>.5&&ty<2.5){ c=mix(c,yel,open*max(ln(u-.16,.06),ln(u+.16,.06))*.9); }
      if(ty>1.5&&ty<2.5){ c=mix(c,wh,open*ln(abs(u)-hw*.5,.06)*dash); c=mix(c,wh,open*ln(abs(u)-hw+.3,.05)*.8); }
      if(ty>2.5&&ty<3.5){ c=mix(c,wh,open*ln(u,.07)*dash); c=mix(c,yel,open*ln(u+hw-.35,.07)); c=mix(c,wh,open*ln(u-hw+.35,.07)); }
      if(vT.z>.5&&ty>.5){ float z=step(1.2,j)*step(j,3.8); float st=smoothstep(.0,.06,abs(fract(u/1.1)-.5)-.24); c=mix(c,wh*.95,z*st*step(abs(u),hw-.4)); c=mix(c,wh,step(4.5,j)*step(j,4.95)*step(abs(u),hw-.4)*.9); }
      diffuseColor.rgb*=c;`);
  };
  m.customProgramCacheKey = () => 'road' + deck; return m;
}
MAT.road = roadMat(0); MAT.deck = roadMat(1);

// ---------------------------------------------------------------- geometry builder
class GB {
  constructor(extra) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.x = extra ? { aR: [], aT: [] } : null; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }
  t(a, b, c) { this.i.push(a, b, c); }
  tri(a, b, c, col, us = .25) {         // three points, faces outwards by winding
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const f = q => Math.abs(ny) > .3 ? [(Math.abs(nx) > Math.abs(nz) ? q[2] : q[0]) * us, (Math.abs(nx) > Math.abs(nz) ? q[0] : q[2]) * us] : [(q[0] + q[2]) * us, q[1] * us];
    const k = [a, b, c].map(q => this.v(...q, nx, ny, nz, ...f(q), col)); this.t(...k);
  }
  quad(a, b, c, d, col, us) { this.tri(a, b, c, col, us); this.tri(a, c, d, col, us); }
  // A flat face of 3 or 4 points with its own texture coordinates, turned to face the hint direction.
  face(P, U, col, hx, hy, hz) {
    const [a, b, c] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = hyp(nx, ny, nz); if (l < 1e-6) return; const s = nx * hx + ny * hy + nz * hz < 0 ? -1 : 1; nx *= s / l; ny *= s / l; nz *= s / l;
    const k = P.map((q, i) => this.v(q[0], q[1], q[2], nx, ny, nz, U[i][0], U[i][1], col)); for (let i = 2; i < k.length; i++) s > 0 ? this.t(k[0], k[i - 1], k[i]) : this.t(k[0], k[i], k[i - 1]);
  }
  box(cx, cy, cz, sx, sy, sz, col, rot = 0, us) {
    const co = Math.cos(rot), si = Math.sin(rot), P = (x, y, z) => [cx + x * co + z * si, cy + y, cz - x * si + z * co], a = sx / 2, b = sy / 2, c = sz / 2;
    this.quad(P(-a, -b, c), P(a, -b, c), P(a, b, c), P(-a, b, c), col, us); this.quad(P(a, -b, -c), P(-a, -b, -c), P(-a, b, -c), P(a, b, -c), col, us);
    this.quad(P(a, -b, c), P(a, -b, -c), P(a, b, -c), P(a, b, c), col, us); this.quad(P(-a, -b, -c), P(-a, -b, c), P(-a, b, c), P(-a, b, -c), col, us); this.quad(P(-a, b, c), P(a, b, c), P(a, b, -c), P(-a, b, -c), col, us);
  }
  // Turned shape: [radius, height] profile around a vertical axis (columns, domes, tanks)
  turn(cx, cy, cz, pr, seg, col, smooth = true) {
    for (let j = 0; j < pr.length - 1; j++) { const [r0, y0] = pr[j], [r1, y1] = pr[j + 1], sl = hyp(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / sl, nr = (y1 - y0) / sl, b = this.p.length / 3; for (let k = 0; k <= seg; k++) { const a = k / seg * 2 * PI, c = Math.cos(a), s = Math.sin(a); this.v(cx + c * r0, cy + y0, cz + s * r0, c * nr, ny, s * nr, k / seg * 4, y0 * .25, col); this.v(cx + c * r1, cy + y1, cz + s * r1, c * nr, ny, s * nr, k / seg * 4, y1 * .25, col); if (k) { const o = b + k * 2; this.t(o - 2, o - 1, o); this.t(o, o - 1, o + 1); } } }
  }
  geo() {
    if (!this.i.length) return null;
    const g = new T3.BufferGeometry(), F = a => new T3.Float32BufferAttribute(a, 3);
    g.setAttribute('position', F(this.p)); g.setAttribute('normal', F(this.n)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', F(this.c));
    if (this.x) { g.setAttribute('aR', new T3.Float32BufferAttribute(this.x.aR, 4)); g.setAttribute('aT', new T3.Float32BufferAttribute(this.x.aT, 3)); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const WHITE = [1, 1, 1], _lc = {}, lin = h => { if (_lc[h]) return _lc[h]; const c = new T3.Color(h).convertSRGBToLinear(); return _lc[h] = [c.r, c.g, c.b]; };
const PAL = {
  siding: ['#f4f1ea', '#f2efe8', '#e8dcc4', '#c9d3cf', '#b8c4cc', '#d8c7ae', '#a9b59b', '#e6e2da', '#cdb99a', '#8d9aa0'].map(lin),
  brick: ['#a87866', '#976656', '#bf9f8b', '#855548', '#b3937f', '#7b4f45', '#cbb7a2', '#97715f'].map(lin), stucco: ['#e9dfca', '#d9c8a8', '#c9b9a0', '#dcd6c8', '#bfa88c'].map(lin),
  metal: ['#cfd6d9', '#b9c6c4', '#d8d2c0', '#9fb0ba', '#c2b7a2'].map(lin), office: ['#d6cbb8', '#c9b8a2', '#bfc3c4', '#b58a72'].map(lin)
};
