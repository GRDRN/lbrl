// Tupelo Heat: the map as data. Terrain, streets, footprints and the questions the game asks of them.
'use strict';
const T3 = THREE, META = TUPELO.meta, CH = 400;
const D = {};
for (const k in META.idx) { const [t, o, n] = META.idx[k]; D[k] = new ({ uint8: Uint8Array, uint16: Uint16Array, int16: Int16Array, int8: Int8Array })[t](TUPELO.buf, o, n); }
const X0 = META.x0, Z0 = META.y0, Q = META.q, WX = v => v * Q + X0, WZ = v => v * Q + Z0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot, PI = Math.PI, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const angd = (a, b) => { let d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Phones: Safari closes a page that holds too much memory, so touch devices drop each picture and mesh from memory once the graphics chip has its copy.
const LITE = matchMedia('(pointer:coarse)').matches, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const drop = c => { if (c) c.width = c.height = 0; };
const Q_ = { view: 760, trees: 1, shadows: true, bloom: true };   // quality, set by play.js

// ---------------------------------------------------------------- spatial grids (40 m cells)
const GC = 40, GW = Math.ceil(META.w / GC) + 1, GH = Math.ceil(META.h / GC) + 1;
const cell = (x, z) => clamp((x - X0) / GC | 0, 0, GW - 1) + clamp((z - Z0) / GC | 0, 0, GH - 1) * GW;
class Grid {
  constructor() { this.c = new Array(GW * GH); }
  add(x0, z0, x1, z1, v) {
    const a = clamp((x0 - X0) / GC | 0, 0, GW - 1), b = clamp((x1 - X0) / GC | 0, 0, GW - 1), c = clamp((z0 - Z0) / GC | 0, 0, GH - 1), d = clamp((z1 - Z0) / GC | 0, 0, GH - 1);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) (this.c[i + j * GW] ||= []).push(v);
  }
  at(x, z) { return this.c[cell(x, z)] || EMPTY; }
}
const EMPTY = [];

// ---------------------------------------------------------------- terrain: measured ground heights every 8 m
const TS = META.st, TW = META.gx, TH_ = META.gy, TY = new Float32Array(TW * TH_);
for (let j = 0, i = 0, up = null, row = null; j < TH_; j++) {   // undo the packing: zigzag, then differences along both axes
  row = new Int32Array(TW); for (let x = 0; x < TW; x++, i++) { const z = D.tlo[i] | D.thi[i] << 8, v = z & 1 ? -(z + 1) / 2 : z / 2; row[x] = v + (j && x ? up[x] : 0); }
  TY[j * TW] = (j ? TY[(j - 1) * TW] : META.h00) + row[0]; for (let x = 1; x < TW; x++) TY[j * TW + x] = TY[j * TW + x - 1] + row[x]; up = row;
}
for (let i = 0; i < TY.length; i++) TY[i] *= META.hq;
function terra(x, z) {                   // height of the drawn ground (two triangles per cell)
  const u = clamp((x - X0) / TS, 0, TW - 1.001), v = clamp((z - Z0) / TS, 0, TH_ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * TW + i;
  return a + b < 1 ? TY[k] + (TY[k + 1] - TY[k]) * a + (TY[k + TW] - TY[k]) * b : TY[k + TW + 1] + (TY[k + TW] - TY[k + TW + 1]) * (1 - a) + (TY[k + 1] - TY[k + TW + 1]) * (1 - b);
}

// ---------------------------------------------------------------- roads
const HWID = [5.6, 6.4, 6.6, 5.6, 4.4, 3.7, 2.6, 1.8], SPD = [29, 22, 18, 16, 13, 11, 6, 5];
const NN = D.nx.length, NX = new Float32Array(NN), NZ = new Float32Array(NN), NH = new Float32Array(NN), NW = new Float32Array(NN), NJ = new Uint8Array(NN), ADJ = [];
for (let i = 0; i < NN; i++) { NX[i] = WX(D.nx[i]); NZ[i] = WZ(D.ny[i]); NH[i] = D.nh[i] * META.hq; ADJ.push([]); }
const EDGES = [], eGrid = new Grid(), rGrid = new Grid();
{
  let o = 0;
  for (let i = 0; i < D.ea.length; i++) {
    const a = D.ea[i], b = D.eb[i], n = D.ek[i], p = new Float32Array((n + 2) * 2), c = D.ec[i], f = D.ef[i];
    let x = D.nx[a], z = D.ny[a]; p[0] = NX[a]; p[1] = NZ[a];
    for (let k = 1; k <= n; k++) { x += D.ev[o++]; z += D.ev[o++]; p[k * 2] = WX(x); p[k * 2 + 1] = WZ(z); }
    p[n * 2 + 2] = NX[b]; p[n * 2 + 3] = NZ[b];
    const cum = new Float32Array(n + 2);
    for (let k = 1; k < n + 2; k++) cum[k] = cum[k - 1] + hyp(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]);
    const e = { i, a, b, c, ow: f & 1, link: f >> 1 & 1, br: f >> 2 & 1, urb: f >> 3 & 1, under: f >> 4 & 1, name: META.names[D.en[i]], p, cum, len: cum[n + 1] || .01, w: f & 2 ? 3.4 : HWID[c], up: !!(f >> 2 & 1) };
    EDGES.push(e); ADJ[a].push(e); if (b !== a) ADJ[b].push(e);
    for (let k = 0; k < n + 1; k++) {
      const m = e.w + 1, ax = p[k * 2], az = p[k * 2 + 1], bx = p[k * 2 + 2], bz = p[k * 2 + 3], v = [e, k];
      eGrid.add(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, v);
      if (e.up) rGrid.add(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, v);
    }
  }
  for (let i = 0; i < NN; i++) {
    let k = 0, w = 0; for (const e of ADJ[i]) { if (e.c <= 5) k++; w = Math.max(w, e.w); }
    NW[i] = w; NJ[i] = k >= 3 ? 1 : 0;
  }
}
const _o = {}, dH = (e, s) => NH[e.a] + (NH[e.b] - NH[e.a]) * clamp(s / e.len, 0, 1);   // bridge deck height
const eH = (e, s) => { if (e.up) return dH(e, s); edgeAt(e, s, 0, _o, 1); return terra(_o.x, _o.z); };
const other = (e, n) => e.a === n ? e.b : e.a;
function segProj(e, k, x, z) {           // closest point of one road segment
  const p = e.p, ax = p[k * 2], az = p[k * 2 + 1], dx = p[k * 2 + 2] - ax, dz = p[k * 2 + 3] - az, l2 = dx * dx + dz * dz || 1e-6;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), px = ax + dx * t, pz = az + dz * t;
  return { e, x: px, z: pz, d: hyp(x - px, z - pz), s: e.cum[k] + t * Math.sqrt(l2) };
}
function nearEdge(x, z, maxC = 6, rad = 1, ok) {
  let best = null, ci = (x - X0) / GC | 0, cj = (z - Z0) / GC | 0;
  for (let r = 0; r <= rad; r++) {
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= GW || j >= GH) continue;
      for (const [e, k] of eGrid.c[i + j * GW] || EMPTY) if (e.c <= maxC && (!ok || ok(e))) { const q = segProj(e, k, x, z); if (!best || q.d < best.d) best = q; }
    }
    if (best && best.d < r * GC) break;
  }
  return best;
}
function projEdge(e, x, z) { let b = null; for (let k = 0; k < e.cum.length - 1; k++) { const q = segProj(e, k, x, z); if (!b || q.d < b.d) b = q; } return b; }
function edgeAt(e, s, off = 0, out = {}, flat = 0) {   // point at distance s, offset to the right of travel a->b
  s = clamp(s, 0, e.len); let k = 0; while (k < e.cum.length - 2 && e.cum[k + 1] < s) k++;
  const p = e.p, dx = p[k * 2 + 2] - p[k * 2], dz = p[k * 2 + 3] - p[k * 2 + 1], l = hyp(dx, dz) || 1, t = (s - e.cum[k]) / l;
  out.dx = dx / l; out.dz = dz / l; out.x = p[k * 2] + dx * t - out.dz * off; out.z = p[k * 2 + 1] + dz * t + out.dx * off; if (!flat) out.y = e.up ? dH(e, s) : terra(out.x, out.z); return out;
}
// Surface height at a point, given the height you are already at: the ground, or a bridge deck you are on.
const GR = { h: 0, wall: false, deck: false };
function ground(x, z, y) {
  let h = terra(x, z); GR.wall = GR.deck = false;
  for (const [e, k] of rGrid.at(x, z)) { const q = segProj(e, k, x, z); if (q.d > e.w + .7) continue; const d = dH(e, q.s); if (d <= y + 1.3 && d > h - .6) { h = Math.max(h, d); GR.deck = true; } }
  return GR.h = h;
}
function onRoad(x, z) { for (const [e, k] of eGrid.at(x, z)) if (segProj(e, k, x, z).d < e.w + 1) return true; for (const p of pkGrid.at(x, z)) if (inPoly(p, x, z)) return true; return false; }

// Distance-to-target over the street graph. Used by the police and by the GPS line.
class Field {
  constructor() { this.d = new Float32Array(NN).fill(1e9); this.touched = []; }
  run(src, max = 1e9, oneway = 1) {
    for (const i of this.touched) this.d[i] = 1e9; this.touched.length = 0;
    const d = this.d, H = [], push = (v, n) => { let i = H.length; H.push([v, n]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= v) break; H[i] = H[p]; i = p; } H[i] = [v, n]; };
    const pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
    for (const [n, v0] of src) { const v = Math.fround(v0); if (v < d[n]) { if (d[n] === 1e9) this.touched.push(n); d[n] = v; push(v, n); } }
    while (H.length) {
      const [v, n] = pop(); if (v > d[n] || v > max) continue;
      for (const e of ADJ[n]) {
        const m = other(e, n), w = Math.fround(v + e.len * (e.c > 5 ? 2.2 : e.c < 3 ? .75 : 1) * (e.ow && e.a !== m ? oneway : 1));   // fround: d[] is 32-bit
        if (w < d[m]) { if (d[m] === 1e9) this.touched.push(m); d[m] = w; push(w, m); }
      }
    }
    return this;
  }
  next(n, not) { let b = null, bv = 1e9; for (const e of ADJ[n]) { const m = other(e, n), v = this.d[m] + e.len; if (e !== not && v < bv) { bv = v; b = e; } } return bv < 1e8 ? b : null; }
}

// ---------------------------------------------------------------- buildings
const BN = D.bx.length, BO = new Uint32Array(BN + 1), BV = [], BB = new Float32Array(BN * 4), bGrid = new Grid();
const KIND = { house: 0, shed: 1, shop: 2, bigbox: 3, metal: 4, church: 5, office: 6, school: 7, canopy: 8, apart: 10 };
const bChunk = new Map(), CKW = Math.ceil(META.w / CH), ck = (x, z) => ((x - X0) / CH | 0) + ((z - Z0) / CH | 0) * 100;
{
  let v = 0, o = 0; const tot = D.bv.length / 2 + BN, a = new Float32Array(tot * 2);
  for (let i = 0; i < BN; i++) {
    let x = D.bx[i], z = D.by[i], n = D.bn[i], x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; BO[i] = o;
    for (let k = 0; k < n; k++) {
      if (k) { x += D.bv[v++]; z += D.bv[v++]; }
      const wx = WX(x), wz = WZ(z); a[o * 2] = wx; a[o * 2 + 1] = wz; o++;
      x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
    }
    BB.set([x0, z0, x1, z1], i * 4); bGrid.add(x0 - 3, z0 - 3, x1 + 3, z1 + 3, i);
    const c = ck((x0 + x1) / 2, (z0 + z1) / 2); if (!bChunk.has(c)) bChunk.set(c, []); bChunk.get(c).push(i);
  }
  BO[BN] = o; BV.push(a);
}
const VV = BV[0], BG = i => D.bg[i] * META.hq, bH = i => BG(i) + D.bh[i] / 4;   // building ground level and top, absolute
function inBld(i, x, z) {
  if (x < BB[i * 4] || x > BB[i * 4 + 2] || z < BB[i * 4 + 1] || z > BB[i * 4 + 3]) return false;
  let r = false; for (let a = BO[i], b = BO[i + 1] - 1; a < BO[i + 1]; b = a++) { const az = VV[a * 2 + 1], bz = VV[b * 2 + 1]; if ((az > z) !== (bz > z) && x < (VV[b * 2] - VV[a * 2]) * (z - az) / (bz - az) + VV[a * 2]) r = !r; }
  return r;
}
const HIT = { nx: 0, nz: 0, hit: false };
function pushOut(p, r) {                 // keep a circle {x,y,z} out of every building
  HIT.hit = false; const py = p.y ?? terra(p.x, p.z) + .5;
  for (const i of bGrid.at(p.x, p.z)) {
    if (D.bk[i] === 8 || py > bH(i) || py < BG(i) - 6 || p.x < BB[i * 4] - r || p.x > BB[i * 4 + 2] + r || p.z < BB[i * 4 + 1] - r || p.z > BB[i * 4 + 3] + r) continue;
    let bd = 1e9, bx = 0, bz = 0, ex = 0, ez = 0;
    for (let a = BO[i], b = BO[i + 1] - 1; a < BO[i + 1]; b = a++) {
      const ax = VV[b * 2], az = VV[b * 2 + 1], dx = VV[a * 2] - ax, dz = VV[a * 2 + 1] - az, l2 = dx * dx + dz * dz || 1e-6, t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / l2, 0, 1), qx = ax + dx * t, qz = az + dz * t, d = hyp(p.x - qx, p.z - qz);
      if (d < bd) { bd = d; bx = qx; bz = qz; ex = dz; ez = -dx; }
    }
    const ins = inBld(i, p.x, p.z);
    if (!ins && bd >= r) continue;
    let nx, nz;
    if (ins || bd < 1e-3) { const l = hyp(ex, ez) || 1; nx = ex / l; nz = ez / l; } else { nx = (p.x - bx) / bd; nz = (p.z - bz) / bd; }
    p.x = bx + nx * r; p.z = bz + nz * r; HIT.hit = true; HIT.nx = nx; HIT.nz = nz;
  }
  return HIT.hit;
}
function rayBld(ax, ay, az, bx, by, bz, hill = true) {  // first building hit, as a 0..1 fraction (1 = clear)
  const L = hyp(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 16)); let best = 1; const seen = new Set();
  for (let s = 0; s <= n; s++) {
    const t = s / n; if (t > best + 1 / n) break;
    for (const i of bGrid.at(lerp(ax, bx, t), lerp(az, bz, t))) {
      if (seen.has(i) || D.bk[i] === 8) continue; seen.add(i);
      const h = bH(i); if (Math.min(ay, by) > h) continue;
      for (let a = BO[i], b = BO[i + 1] - 1; a < BO[i + 1]; b = a++) {
        const cx = VV[b * 2], cz = VV[b * 2 + 1], ex = VV[a * 2] - cx, ez = VV[a * 2 + 1] - cz, rx = bx - ax, rz = bz - az, den = rx * ez - rz * ex; if (Math.abs(den) < 1e-9) continue;
        const u = ((cx - ax) * ez - (cz - az) * ex) / den, w = ((cx - ax) * rz - (cz - az) * rx) / den;
        if (u > 0 && u < best && w >= 0 && w <= 1 && lerp(ay, by, u) < h) best = u;
      }
    }
  }
  if (hill) { const m = Math.ceil(L / 7); let py = ay - terra(ax, az); for (let s = 1; s <= m; s++) { const t = Math.min(best, s / m), d = lerp(ay, by, t) - terra(lerp(ax, bx, t), lerp(az, bz, t)); if (d < 0 && py > 0) { best = lerp((s - 1) / m, t, py / (py - d)); break; } if (t >= best) break; py = d; } }
  return best;
}

// ---------------------------------------------------------------- polygons: water, parking, parks
const polys = (n, v) => { const r = []; let o = 0; for (const k of n) { const p = new Float32Array(k * 2); for (let i = 0; i < k; i++) { p[i * 2] = WX(v[o++]); p[i * 2 + 1] = WZ(v[o++]); } r.push(p); } return r; };
const WATER = polys(D.wn, D.wv), POOLS = polys(D.pln, D.plv), PARK = polys(D.pkn, D.pkv), GREEN = polys(D.grn, D.grv), STREAM = polys(D.sn, D.sv), RAIL = polys(D.rn, D.rv), RUNWAY = polys(D.rwn, D.rwv), CITY = polys(D.cn, D.cv);
function inPoly(p, x, z) { let r = false; for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > z) !== (p[b + 1] > z) && x < (p[b] - p[a]) * (z - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) r = !r; return r; }
const pbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const wGrid = new Grid(), pkGrid = new Grid();
for (const p of WATER) wGrid.add(...pbox(p), p); for (const p of PARK) pkGrid.add(...pbox(p), p);
WATER.forEach((p, i) => p.lv = D.wl[i] * META.hq);
const waterAt = (x, z) => { for (const p of wGrid.at(x, z)) if (inPoly(p, x, z)) return p.lv; return -9; }, inWater = (x, z) => waterAt(x, z) > terra(x, z);
const inCity = (x, z) => CITY.some(p => inPoly(p, x, z));

