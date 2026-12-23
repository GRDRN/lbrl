// Tupelo Heat: turns the survey data into 3D. Buildings with measured roofs, streets draped on the terrain, measured trees, street furniture, the far view.
'use strict';
const glowOf = (k, c) => tex(canv(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 24; i++) { const r = i / 24, a = (Math.exp(-Math.pow(r, c) * k) - Math.exp(-k)) / (1 - Math.exp(-k)); q.addColorStop(r, `rgba(255,255,255,${a.toFixed(4)})`); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), false), glowT = glowOf(4.2, 2), bulbT = glowOf(9, .8);
MAT.pool2 = new T3.MeshBasicMaterial({ map: glowT, color: 0xffb765, transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
MAT.bulb = new T3.PointsMaterial({ map: bulbT, color: 0xffd9a0, size: 4.2, transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false });
MAT.wire = new T3.LineBasicMaterial({ color: 0x0c0b0a, transparent: true, opacity: .6 });
const _m = new T3.Matrix4(), _q = new T3.Quaternion(), _s = new T3.Vector3(), _v = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0), _c = new T3.Color(), pick2 = (R, a) => a[R() * a.length | 0];

// ---------------------------------------------------------------- draping: cut flat shapes along the terrain triangles so they lie exactly on the ground
function clipHalf(P, a, b, c) {          // keep a*x + b*z <= c ; each point is [x, z, ...attributes]
  const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c; if (d <= 1e-6) o.push(p); if ((d < -1e-6 && e > 1e-6) || (d > 1e-6 && e < -1e-6)) { const t = d / (d - e); o.push(p.map((v, k) => v + (q[k] - v) * t)); } } return o;
}
function drape(P, emit) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const i0 = Math.floor((x0 - X0) / TS + 1e-6), i1 = Math.ceil((x1 - X0) / TS - 1e-6), j0 = Math.floor((z0 - Z0) / TS + 1e-6), j1 = Math.ceil((z1 - Z0) / TS - 1e-6);
  for (let j = j0; j < Math.max(j1, j0 + 1); j++) {
    const zz = Z0 + j * TS; let R = j1 - j0 > 1 ? clipHalf(clipHalf(P, 0, 1, zz + TS), 0, -1, -zz) : P; if (R.length < 3) continue;
    for (let i = i0; i < Math.max(i1, i0 + 1); i++) {
      const xx = X0 + i * TS; let C = i1 - i0 > 1 ? clipHalf(clipHalf(R, 1, 0, xx + TS), -1, 0, -xx) : R; if (C.length < 3) continue;
      const s = xx + zz + TS, A = clipHalf(C, 1, 1, s), B = clipHalf(C, -1, -1, -s); if (A.length > 2) emit(A); if (B.length > 2) emit(B);
    }
  }
}
const upNormal = (x, z, o) => { const d = 6, a = terra(x - d, z) - terra(x + d, z), b = terra(x, z - d) - terra(x, z + d), l = hyp(a, 2 * d, b); o[0] = a / l; o[1] = 2 * d / l; o[2] = b / l; return o; }, _n = [0, 1, 0];
const putFlat = (gb, us, c) => A => { const b = gb.p.length / 3; let ar = 0; for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length]; ar += p[0] * q[1] - q[0] * p[1]; upNormal(p[0], p[1], _n); gb.v(p[0], terra(p[0], p[1]), p[1], ..._n, p[0] * us, p[1] * us, c); } for (let i = 2; i < A.length; i++) ar > 0 ? gb.t(b, b + i, b + i - 1) : gb.t(b, b + i - 1, b + i); };
function drapePoly(gb, p, us, c = WHITE) { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push(new T3.Vector2(p[i], p[i + 1])); const f = putFlat(gb, us, c); for (const t of T3.ShapeUtils.triangulateShape(pts, [])) drape(t.map(i => [pts[i].x, pts[i].y]), f); }
function polyAt(gb, p, y, us, c = WHITE, dn) {   // level polygon (roofs, water)
  const pts = []; for (let i = 0; i < p.length; i += 2) pts.push(new T3.Vector2(p[i], p[i + 1])); const b = gb.p.length / 3; for (const q of pts) gb.v(q.x, y, q.y, 0, dn ? -1 : 1, 0, q.x * us, q.y * us, c);
  for (const [i, j, k] of T3.ShapeUtils.triangulateShape(pts, [])) { const A = pts[i], B = pts[j], C = pts[k]; (((B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y)) > 0) !== !!dn ? gb.t(b + i, b + j, b + k) : gb.t(b + i, b + k, b + j); }
}
// Offset both sides of a polyline and hand each cross-section to fn(k, leftX, leftZ, rightX, rightZ, distance)
function ribbon(p, w, fn, w2 = w) {
  const n = p.length / 2; let s = 0;
  for (let i = 0; i < n; i++) {
    let ax = 0, az = 0, bx = 0, bz = 0;
    if (i) { const l = hyp(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]) || 1; ax = (p[i * 2] - p[i * 2 - 2]) / l; az = (p[i * 2 + 1] - p[i * 2 - 1]) / l; s += l; }
    if (i < n - 1) { const l = hyp(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]) || 1; bx = (p[i * 2 + 2] - p[i * 2]) / l; bz = (p[i * 2 + 3] - p[i * 2 + 1]) / l; }
    if (!i) { ax = bx; az = bz; } if (i === n - 1) { bx = ax; bz = az; }
    let tx = ax + bx, tz = az + bz, l = hyp(tx, tz); if (l < .3) { tx = ax; tz = az; l = 1; } tx /= l; tz /= l;
    const m = 1 / Math.max(.6, tx * ax + tz * az); fn(i, p[i * 2] + tz * m * w, p[i * 2 + 1] - tx * m * w, p[i * 2] - tz * m * w2, p[i * 2 + 1] + tx * m * w2, s);
  }
}

// ---------------------------------------------------------------- buildings
const RO = new Uint32Array(BN + 1), PO = new Uint32Array(BN + 1), PVO = []; { let v = 0; for (let i = 0; i < BN; i++) { RO[i + 1] = RO[i] + D.rcn[i]; PO[i + 1] = PO[i] + D.pn[i]; } for (let k = 0; k < D.ppk.length; k++) { PVO.push(v); v += D.ppk[k] * 2; } }
const SPIRE = new Map(); for (let k = 0; k < D.sp.length; k += 4) SPIRE.set(D.sp[k], [X0 + D.sp[k + 1] / 4, Z0 + D.sp[k + 2] / 4, D.sp[k + 3] / 10]);
const roofCol = i => [0, 1, 2].map(k => (D.bc[i * 3 + k] / 255) ** 2);
const longest = i => { let b = 0, bl = 0; const a = BO[i], n = BO[i + 1] - a; for (let k = 0; k < n; k++) { const j = (k + 1) % n, l = hyp(VV[(a + j) * 2] - VV[(a + k) * 2], VV[(a + j) * 2 + 1] - VV[(a + k) * 2 + 1]); if (l > bl) { bl = l; b = k; } } return b; };
function wallMid(i, k) { const a = BO[i], n = BO[i + 1] - a, j = (k + 1) % n, x0 = VV[(a + k) * 2], z0 = VV[(a + k) * 2 + 1], x1 = VV[(a + j) * 2], z1 = VV[(a + j) * 2 + 1], l = hyp(x1 - x0, z1 - z0) || 1; return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, x0, z0, x1, z1, nx: (z1 - z0) / l, nz: -(x1 - x0) / l, l }; }
const _front = new Map();
function frontOf(i) {                    // the wall that faces the street
  if (_front.has(i)) return _front.get(i); let b = longest(i), bs = -1e9; const n = BO[i + 1] - BO[i], M = wallMid(i, b).l;
  const cx = (BB[i * 4] + BB[i * 4 + 2]) / 2, cz = (BB[i * 4 + 1] + BB[i * 4 + 3]) / 2, r = nearEdge(cx, cz, 5, 2) || nearEdge(cx, cz, 6, 2); if (r) for (let k = 0; k < n; k++) { const m = wallMid(i, k); if (m.l < Math.min(4.5, M)) continue; const dx = r.x - m.x, dz = r.z - m.z, d = hyp(dx, dz) || 1, v = (dx * m.nx + dz * m.nz) / d * 14 + Math.min(m.l, 16) * .5 - d * .3; if (v > bs) { bs = v; b = k; } }
  _front.set(i, b); return b;
}
// One wall from yb to yt. Texture floors are counted from the building's ground level.
function wall(G, mn, x0, z0, x1, z1, yb, yt, ref, c, off = 0, H = yt - ref) {
  const l = hyp(x1 - x0, z1 - z0); if (l < .05 || yt - yb < .05) return; const [bw, fh] = TILE[mn], nx = (z1 - z0) / l, nz = -(x1 - x0) / l, bays = Math.round(l / bw);
  if (mn.endsWith('F') && bays > 4) { const f = 4 / bays, mx = lerp(x0, x1, f), mz = lerp(z0, z1, f); wall(G, mn, x0, z0, mx, mz, yb, yt, ref, c, 0, H); return wall(G, mn.slice(0, -1), mx, mz, x1, z1, yb, yt, ref, c, 0, H); }
  if (mn.endsWith('F')) off = bays <= 1 ? .25 : 0; const g = G[mn], u1 = l < bw * .62 ? .02 : Math.max(1, bays) / 4, fl = Math.max(1, Math.round(H / fh)), k = fl / 2 / Math.max(H, 1), v0 = (yb - ref) * k, v1 = (yt - ref) * k;
  const A = g.v(x0, yb, z0, nx, 0, nz, off, v0, c), B = g.v(x1, yb, z1, nx, 0, nz, off + u1, v0, c), C = g.v(x1, yt, z1, nx, 0, nz, off + u1, v1, c), E = g.v(x0, yt, z0, nx, 0, nz, off, v1, c); g.t(A, C, B); g.t(A, E, C);
}
const ringArea = p => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };
function parapet(gb, p, y, h, c, t = .3) {      // coping and inner face, so flat roofs read as real roofs from above
  const n = p.length / 2; for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = hyp(dx, dz); if (l < .6) continue; const nx = -dz / l * t, nz = dx / l * t, x0 = p[a], z0 = p[a + 1], x1 = p[b], z1 = p[b + 1]; gb.quad([x0, y + h, z0], [x0 + nx, y + h, z0 + nz], [x1 + nx, y + h, z1 + nz], [x1, y + h, z1], c); gb.quad([x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], [x1 + nx, y + h, z1 + nz], [x0 + nx, y + h, z0 + nz], c); }
}
function hipRoof(G, i, wm, wc, rc, seam, ref) {
  const c = Math.cos(D.ba[i] / 1e4), s = Math.sin(D.ba[i] / 1e4), a = BO[i] * 2, mx = VV[a] - X0, mz = VV[a + 1] - Z0, ou = mx * c + mz * s, ov = -mx * s + mz * c, W = (u, y, v) => [u * c - v * s + X0, y, u * s + v * c + Z0], gr = seam ? G.seam : G.roof, us = seam ? .55 : .29, trimC = [.78, .76, .72]; let top = 0, mid = null;
  for (let k = RO[i]; k < RO[i + 1]; k++) {
    const u0 = ou + D.rcv[k * 4] / 10, v0 = ov + D.rcv[k * 4 + 1] / 10, u1 = ou + D.rcv[k * 4 + 2] / 10, v1 = ov + D.rcv[k * 4 + 3] / 10, t = D.rct[k], e = ref + D.rce[k] / 10, sl = D.rcs[k] / 100, o = seam ? .25 : .45, hint = [0, 1, 0];
    const F = (P, up) => { const [pa, pb] = P, L = hyp(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]) || 1, d = [(pb[0] - pa[0]) / L, (pb[1] - pa[1]) / L, (pb[2] - pa[2]) / L]; gr.face(P, P.map(q => { const x = q[0] - pa[0], y = q[1] - pa[1], z = q[2] - pa[2], al = x * d[0] + y * d[1] + z * d[2]; return [al * us, Math.sqrt(Math.max(0, x * x + y * y + z * z - al * al)) * us]; }), rc, 0, 1, 0); };
    const fas = (p, q) => { const dx = q[0] - p[0], dz = q[2] - p[2], cx = (p[0] + q[0]) / 2, cz = (p[2] + q[2]) / 2, m = W((u0 + u1) / 2, 0, (v0 + v1) / 2), hx = cx - m[0], hz = cz - m[2]; G.trim.face([[p[0], p[1] - .2, p[2]], [q[0], q[1] - .2, q[2]], q, p], [[0, 0], [1, 0], [1, 1], [0, 1]], trimC, dz * Math.sign(dz * hx - dx * hz), 0, -dx * Math.sign(dz * hx - dx * hz)); };
    const gab = P => { const m = W((u0 + u1) / 2, 0, (v0 + v1) / 2), x = P[0][0] + P[1][0] - 2 * m[0], z = P[0][2] + P[1][2] - 2 * m[2]; const gb = wm === 'ranch' ? G.brickp : wm === 'siding' ? G.sidep : G[wm === 'metal' ? 'metalp' : 'brickp']; gb.face(P, P.map(q => [((q[0] - m[0]) * -z + (q[2] - m[2]) * x) / hyp(x, z) * .07, (q[1] - ref) * .18]), wc, x, 0, z); };
    const su = u1 - u0, sv = v1 - v0, dy = sl * o; let yt = e;
    if (t === 0 || (t < 4 && sl <= .01)) { polyAt(gr, [W(u0, 0, v0), W(u1, 0, v0), W(u1, 0, v1), W(u0, 0, v1)].flatMap(q => [q[0], q[2]]), e + .02 + k % 7 * .01, .1, rc); }
    else if (t === 1 || t === 2) {        // gable
      const h = (t === 1 ? sv : su) / 2 * sl; yt = e + h; const f = t === 1 ? (a, y, b) => W(a, y, b) : (a, y, b) => W(b, y, a), a0 = t === 1 ? u0 : v0, a1 = t === 1 ? u1 : v1, b0 = t === 1 ? v0 : u0, b1 = t === 1 ? v1 : u1, m = (b0 + b1) / 2, A = f(a0 - o, e - dy, b0 - o), B = f(a1 + o, e - dy, b0 - o), C = f(a1 + o, yt, m), E = f(a0 - o, yt, m), A2 = f(a0 - o, e - dy, b1 + o), B2 = f(a1 + o, e - dy, b1 + o);
      F([A, B, C, E]); F([A2, B2, C, E]); fas(A, B); fas(A2, B2); fas(A, E); fas(A2, E); fas(B, C); fas(B2, C); gab([f(a0, e - .05, b0), f(a0, e - .05, b1), f(a0, yt - .06, m)]); gab([f(a1, e - .05, b0), f(a1, e - .05, b1), f(a1, yt - .06, m)]);
      G.dark.face([A, B, C, E].map(q => [q[0], q[1] - .1, q[2]]), [[0, 0], [1, 0], [1, 1], [0, 1]], trimC, 0, -1, 0); G.dark.face([A2, B2, C, E].map(q => [q[0], q[1] - .1, q[2]]), [[0, 0], [1, 0], [1, 1], [0, 1]], trimC, 0, -1, 0);
    } else if (t === 3) {                 // hip
      const long = su >= sv, w = Math.min(su, sv) / 2, h = w * sl; yt = e + h; const f = long ? (a, y, b) => W(a, y, b) : (a, y, b) => W(b, y, a), a0 = long ? u0 : v0, a1 = long ? u1 : v1, b0 = long ? v0 : u0, b1 = long ? v1 : u1, m = (b0 + b1) / 2, A = f(a0 - o, e - dy, b0 - o), B = f(a1 + o, e - dy, b0 - o), C = f(a1 + o, e - dy, b1 + o), E = f(a0 - o, e - dy, b1 + o), r0 = f(a0 + w, yt, m), r1 = f(Math.max(a0 + w, a1 - w), yt, m);
      F([A, B, r1, r0]); F([E, C, r1, r0]); F([A, E, r0]); F([B, C, r1]); fas(A, B); fas(B, C); fas(C, E); fas(E, A);
    } else {                              // single slope
      const L = t === 4 ? su : sv, h1 = e + sl * L, f = t === 4 ? (a, y, b) => W(a, y, b) : (a, y, b) => W(b, y, a), a0 = t === 4 ? u0 : v0, a1 = t === 4 ? u1 : v1, b0 = t === 4 ? v0 : u0, b1 = t === 4 ? v1 : u1, A = f(a0 - .2, e - sl * .2, b0 - .2), B = f(a0 - .2, e - sl * .2, b1 + .2), C = f(a1 + .2, h1 + sl * .2, b1 + .2), E = f(a1 + .2, h1 + sl * .2, b0 - .2); yt = Math.max(e, h1);
      F([A, B, C, E]); fas(A, B); fas(B, C); fas(C, E); fas(E, A); const lo = Math.min(e, h1); for (const b of [b0, b1]) gab([f(a0, lo - .05, b), f(a1, lo - .05, b), sl > 0 ? f(a1, h1, b) : f(a0, e, b)]); const hi = sl > 0 ? a1 : a0; gab([f(hi, lo - .05, b0), f(hi, lo - .05, b1), f(hi, yt, b1), f(hi, yt, b0)]);
    }
    const lo = t > 3 ? Math.min(e, e + sl * (t === 4 ? su : sv)) : e; k === RO[i] && (mid = W((u0 + u1) / 2, yt, (v0 + v1) / 2), mid.hw = Math.min(su, sv) / 2); top = Math.max(top, yt);
    const em = ref + EMIN(i); if (lo > em + .15) { const Q = [W(u0, 0, v0), W(u1, 0, v0), W(u1, 0, v1), W(u0, 0, v1)], q = Q.flatMap(p => [p[0], p[2]]), cw = ringArea(q) > 0; for (let j = 0; j < 4; j++) { const p = Q[j], r = Q[(j + 1) % 4]; cw ? wall(G, wm, p[0], p[2], r[0], r[2], em, lo, ref, wc) : wall(G, wm, r[0], r[2], p[0], p[2], em, lo, ref, wc); } }
  }
  return { top, mid };
}
const EMIN = i => { let m = 1e9; for (let k = RO[i]; k < RO[i + 1]; k++) { const t = D.rct[k], L = t === 4 ? (D.rcv[k * 4 + 2] - D.rcv[k * 4]) / 10 : (D.rcv[k * 4 + 3] - D.rcv[k * 4 + 1]) / 10; m = Math.min(m, D.rce[k] / 10 + (t > 3 ? Math.min(0, D.rcs[k] / 100 * L) : 0)); } return Math.max(1.8, m); };
const CUSTOM = {}, FRONTS = {}, SKIP = new Set();       // hand-made buildings and shop fronts, filled in by downtown.js
const signName = i => D.bnm[i] ? META.bnames[D.bnm[i]] : '';

function buildBuildings(list, G, SG, PR) {
  for (const i of list) {
    const k = D.bk[i], a = BO[i], n = BO[i + 1] - a, R = seeded(i * 7919 + 13), ref = BG(i), pv = VV.subarray(a * 2, (a + n) * 2), t = D.bt[i], rc = roofCol(i), sg = D.bs[i], nm = signName(i); let y0 = 1e9; for (let q = 0; q < n; q++) y0 = Math.min(y0, terra(pv[q * 2], pv[q * 2 + 1])); y0 = Math.min(y0, ref) - .4;
    if (CUSTOM[i] && CUSTOM[i](G, SG, i, ref, y0) !== false) continue;
    const area = Math.abs(ringArea(pv));
    if (k === 8) {                       // open canopy on posts
      const h = ref + Math.max(3.6, t === 2 ? D.pph[PO[i] * 2 + 1] / 5 : D.bh[i] / 4), c1 = lin(pick2(R, ['#b3342a', '#23563c', '#1f4a63', '#e2ddd2'])); polyAt(G.flat, pv, h, .1, lin('#d8d4cc')); polyAt(G.trim, pv, h - .7, .1, lin('#eeeae0'), true);
      for (let q = 0; q < n; q++) { const j = (q + 1) % n, ax = pv[q * 2], az = pv[q * 2 + 1], bx = pv[j * 2], bz = pv[j * 2 + 1]; G.trim.quad([bx, h - .7, bz], [ax, h - .7, az], [ax, h, az], [bx, h, bz], c1); }
      const m = wallMid(i, longest(i)), w = area / m.l, tx = -m.nz, tz = m.nx, np = Math.max(2, Math.round(m.l / 8)); for (let q = 0; q < np; q++) for (const s of w > 9 ? [.25, .75] : [.5]) { const f = (q + .5) / np - .5, x = m.x + tx * f * m.l - m.nx * w * s, z = m.z + tz * f * m.l - m.nz * w * s, y = terra(x, z); G.trim.box(x, (y + h) / 2 - .3, z, .3, h - y, .3, lin('#cfcac0')); if (area > 60 && area < 900) { PR.pump.push([x + tx * 1.1, y, z + tz * 1.1, Math.atan2(-m.nz, m.nx), 1]); } }
      if (nm) SG.add(nm, m.x + m.nx * .12, h - .35, m.z + m.nz * .12, m.nx, m.nz, Math.min(6, m.l * .6), .62, i); continue;
    }
    const house = (k === 0 || k === 1) && !STYLE[i], seam = !house && (k === 4 || k === 2 || k === 3 || rc[0] + rc[1] + rc[2] > 1), wm = STYLE[i] ? STYLE[i][0] : house ? (k === 0 && R() < .62 ? 'ranch' : 'siding') : k === 10 ? (R() < .75 ? 'ranch' : 'siding') : k === 3 ? 'stucco' : k === 4 ? 'metal' : k === 6 ? (R() < .3 && D.bh[i] > 48 ? 'glass' : 'office') : k === 2 && R() < .3 ? 'stucco' : k === 5 ? 'brickp' : 'brick';
    const ST = STYLE[i], wc = ST ? cc(ST[1]) : pick2(R, wm === 'siding' ? PAL.siding : wm === 'stucco' ? PAL.stucco : wm === 'metal' ? PAL.metal : wm === 'office' || wm === 'glass' ? PAL.office : PAL.brick), fw = k === 1 || k === 4 ? -1 : (sg && k !== 0 ? D.be[i] : frontOf(i)), plain = area < 26 || k === 1;
    const base = (top, par) => { for (let q = 0; q < n; q++) { const j = (q + 1) % n, ax = pv[q * 2], az = pv[q * 2 + 1], bx = pv[j * 2], bz = pv[j * 2 + 1]; if (FRONTS[i] && FRONTS[i].has(q)) continue; let m = plain ? (wm === 'ranch' ? 'brickp' : 'metalp') : q === fw && (wm === 'ranch' || wm === 'siding') ? wm + 'F' : wm; const shop = q === fw && k === 2 && !FRONTS[i];
      if (shop && top - ref > 4.4) { const y = ref + 3.7; wall(G, 'front', ax, az, bx, bz, y0, y, ref, wc.map(v => v * .5 + .4)); wall(G, wm === 'brick' && top - ref > 6 ? 'brick' : wm === 'stucco' ? wm : 'brickp', ax, az, bx, bz, y, top + par, ref, wc); } else if (shop) wall(G, 'front', ax, az, bx, bz, y0, top + par, ref, wc.map(v => v * .5 + .4)); else wall(G, m === 'metal' && q !== longest(i) ? 'metalp' : m, ax, az, bx, bz, y0, top + par, ref, wc, (R() * 4 | 0) / 4); } };
    let top;
    if (t === 1) {
      const e = ref + EMIN(i); base(e, 0); polyAt(seam ? G.seam : G.roof, pv, e - .06, .2, rc); const r = hipRoof(G, i, wm, wc, rc, seam, ref); top = r.top;
      if (k === 0 && R() < .5 && r.mid) { const x = r.mid[0] + 1.2, z = r.mid[2] + .5; G.brickp.box(x, r.top - .3, z, .75, 2, .75, lin('#a9604a'), D.ba[i] / -1e4, .12); }
      if (k === 0 && area > 85) { const m = wallMid(i, fw), h = ref + EMIN(i), pw = Math.min(m.l * .5, 5.5), pd = 1.9, tx = -m.nz, tz = m.nx, P = (s, y, o) => [m.x + tx * pw / 2 * s + m.nx * o, y, m.z + tz * pw / 2 * s + m.nz * o], gx = terra(m.x + m.nx * 2, m.z + m.nz * 2); if (R() < .55) { const w = [.8, .79, .76]; (seam ? G.seam : G.roof).face([P(1.08, h - .45, pd + .3), P(-1.08, h - .45, pd + .3), P(-1.08, h - .02, 0), P(1.08, h - .02, 0)], [[0, 0], [1.5, 0], [1.5, .6], [0, .6]], rc, 0, 1, 0); G.trim.face([P(1.08, h - .65, pd + .3), P(-1.08, h - .65, pd + .3), P(-1.08, h - .45, pd + .3), P(1.08, h - .45, pd + .3)], [[0, 0], [1, 0], [1, 1], [0, 1]], w, m.nx, 0, m.nz); for (const s of [-.95, 0, .95]) if (s || pw > 4) { const q = P(s, 0, pd); G.trim.box(q[0], (gx + h - .5) / 2, q[2], .16, h - .5 - gx, .16, w); } const q = P(0, 0, pd / 2); G.trim.box(q[0], ref + .02, q[2], pd * Math.abs(m.nx) + pw * 1.06 * Math.abs(m.nz), .3, pd * Math.abs(m.nz) + pw * 1.06 * Math.abs(m.nx), [.42, .4, .37]); } if (R() < .8) PR.mail.push(i); }
      const sp = SPIRE.get(i); if (k === 5) { const w = lin('#efece4'); if (sp && sp[2] > 8) { const [x, z, h] = sp, b = Math.max(r.top - 1, ref + h * .45), s = clamp(h * .11, 1.6, 3.4), y = ref + h; G.trim.box(x, (b + y - h * .3) / 2, z, s, y - h * .3 - b, s, w); G.trim.box(x, y - h * .3, z, s * 1.18, .25, s * 1.18, w); G.dome.turn(x, y - h * .3, z, [[s * .52, 0], [s * .3, h * .1], [.05, h * .3]], 8, lin('#8d959a')); } else if (r.mid) { const x = r.mid[0], z = r.mid[2]; } }
    } else {
      const p0 = PO[i], h0 = ref + D.pph[p0 * 2 + 1] / 5, par = area > 90 ? .7 : .3, pc = wc.map(v => v * .75 + .1); base(h0, par); polyAt(G.flat, pv, h0, .08, rc); if (area > 90) parapet(G.trim, pv, h0, par, pc); top = h0;
      for (let p = p0 + 1; p < PO[i + 1]; p++) {
        const lo = ref + D.pph[p * 2] / 5 - .1, hi = ref + D.pph[p * 2 + 1] / 5, m = D.ppk[p], q = new Float32Array(m * 2); for (let v = 0; v < m * 2; v++) q[v] = D.ppv[PVO[p] + v] / 4 + pv[v % 2]; const roofish = hi - lo < 2.2;
        for (let v = 0; v < m; v++) { const j = (v + 1) % m; wall(G, roofish ? (wm === 'metal' ? 'metalp' : wm === 'brick' ? 'brickp' : wm) : wm, q[v * 2], q[v * 2 + 1], q[j * 2], q[j * 2 + 1], lo, hi + .5, ref, wc, (R() * 4 | 0) / 4); } polyAt(G.flat, q, hi, .08, rc); parapet(G.trim, q, hi, .5, pc); top = Math.max(top, hi);
      }
      if (area > 120) { const N = Math.min(14, 1 + area / 260 | 0); for (let q = 0; q < N; q++) { const x = lerp(BB[i * 4] + 2, BB[i * 4 + 2] - 2, R()), z = lerp(BB[i * 4 + 1] + 2, BB[i * 4 + 3] - 2, R()); if (inBld(i, x, z)) { const y = roofAt(i, x, z), s = 1.2 + R() * 1.3; G.trim.box(x, y + .55, z, s * 1.3, 1.1, s, [.5, .52, .53], D.ba[i] / -1e4); G.trim.box(x, y + 1.13, z, s * .8, .08, s * .8, [.12, .12, .13], D.ba[i] / -1e4); } } }
    }
    if (area > 22) for (let q = 0; q < n; q++) { const j = (q + 1) % n, ax = pv[q * 2], az = pv[q * 2 + 1], bx = pv[j * 2], bz = pv[j * 2 + 1], l = hyp(bx - ax, bz - az); if (l < 1.2) continue; const nx = (bz - az) / l * 1.5, nz = -(bx - ax) / l * 1.5, st = Math.ceil(l / 9); for (let e = 0; e < st; e++) { const a = e / st, b = (e + 1) / st, x0 = lerp(ax, bx, a), z0 = lerp(az, bz, a), x1 = lerp(ax, bx, b), z1 = lerp(az, bz, b); G.ao.face([[x0, terra(x0, z0), z0], [x1, terra(x1, z1), z1], [x1 + nx, terra(x1 + nx, z1 + nz), z1 + nz], [x0 + nx, terra(x0 + nx, z0 + nz), z0 + nz]], [[.5, 1], [.5, 1], [.5, 0], [.5, 0]], WHITE, 0, 1, 0); } }
    if (FRONTS[i]) { shopFronts(G, SG, i, ref); continue; }
    if ((k === 2 || k === 3) && fw >= 0) {
      const m = wallMid(i, fw), tx = -m.nz, tz = m.nx, hh = (t === 1 ? ref + EMIN(i) : ref + D.pph[PO[i] * 2 + 1] / 5);
      if (k === 3 && m.l > 22) {          // big store entrance: raised block, glass doors, canopy
        const w = clamp(m.l * .22, 9, 22), d = 1.6, h = hh + 1.9, cx = m.x + m.nx * d / 2, cz = m.z + m.nz * d / 2, rot = Math.atan2(-tz, tx), ec = lin(pick2(R, ['#d8cdb8', '#b9654c', '#c9b79c', '#8f9ba0'])); G.stuccoP.box(cx, (y0 + h) / 2, cz, w, h - y0, d + .3, ec, rot, .2); const P = (s, y, o) => [m.x + tx * s + m.nx * o, y, m.z + tz * s + m.nz * o]; G.gloss.face([P(-w * .34, ref, d + .2), P(w * .34, ref, d + .2), P(w * .34, ref + 3, d + .2), P(-w * .34, ref + 3, d + .2)], [[0, 0], [1, 0], [1, 1], [0, 1]], [.03, .045, .055], m.nx, 0, m.nz); for (const s of [-.34, -.17, 0, .17, .34]) { const q = P(w * s, ref + 1.5, d + .24); G.trim.box(q[0], q[1], q[2], .12, 3, .12, [.6, .62, .63]); } const q = P(0, ref + 3.3, d + 1); G.trim.box(q[0], q[1], q[2], w * .8, .3, 2, [.7, .69, .66], rot);
        if (nm) SG.add(nm, ...P(0, (ref + 3.5 + h) / 2 + .1, d + .4), m.nx, m.nz, Math.min(w * .92, 14), clamp((h - ref - 3.8) * .62, .8, 1.9), i);
      } else {
        if (nm) SG.add(nm, m.x + m.nx * .22, Math.max(ref + 3.45, Math.min(hh - .1, ref + (hh - ref > 4.6 ? 4.15 : 3.5))), m.z + m.nz * .22, m.nx, m.nz, clamp(m.l * .62, 2.6, 9), clamp(m.l * .075, .55, 1.05), i);
        if (R() < .6) { const c = lin(pick2(R, ['#7c2620', '#28493f', '#c79a3a', '#33495f', '#3a3a3c'])), w = m.l * .46, P = (s, y, o) => [m.x + tx * w * s + m.nx * o, y, m.z + tz * w * s + m.nz * o], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; G.trim.face([P(1, ref + 2.55, 1.6), P(-1, ref + 2.55, 1.6), P(-1, ref + 3.15, .1), P(1, ref + 3.15, .1)], U, c, 0, 1, 0); G.trim.face([P(1, ref + 2.3, 1.6), P(-1, ref + 2.3, 1.6), P(-1, ref + 2.55, 1.6), P(1, ref + 2.55, 1.6)], U, c, m.nx, 0, m.nz); G.dark.face([P(1, ref + 2.54, 1.6), P(-1, ref + 2.54, 1.6), P(-1, ref + 3.1, .1), P(1, ref + 3.1, .1)], U, c, 0, -1, 0); }
      }
    } else if (nm && k !== 0 && fw >= 0) { const m = wallMid(i, fw), hh = t === 1 ? ref + EMIN(i) : ref + D.pph[PO[i] * 2 + 1] / 5; SG.add(nm, m.x + m.nx * .15, Math.max(ref + 3, Math.min(hh - .7, ref + 5)), m.z + m.nz * .15, m.nx, m.nz, clamp(m.l * .4, 3, 10), clamp(m.l * .05, .6, 1.2), i); }
  }
}
function roofAt(i, x, z) { let y = BG(i) + D.pph[PO[i] * 2 + 1] / 5; const a = BO[i] * 2; for (let p = PO[i] + 1; p < PO[i + 1]; p++) { const m = D.ppk[p], q = []; for (let v = 0; v < m * 2; v++) q.push(D.ppv[PVO[p] + v] / 4 + VV[a + v % 2]); if (inPoly(q, x, z)) y = Math.max(y, BG(i) + D.pph[p * 2 + 1] / 5); } return y; }

// ---------------------------------------------------------------- signs: one painted sheet per chunk
class Signs {
  constructor() { this.r = []; }
  add(t, x, y, z, nx, nz, w, h, sty = 0, both = 0) { this.r.push([t, x, y, z, nx, nz, w, h, sty, both]); }
  mesh() {
    const n = this.r.length; if (!n) return null; const C = 512, Rw = 64, rows = Math.ceil(n / 2), H = Math.max(64, T3.MathUtils.ceilPowerOfTwo(rows * Rw)), gb = new GB();
    const cv = canv(1024, H, g => this.r.forEach((s, i) => { const x = i % 2 * C, y = (i >> 1) * Rw, asp = Math.min(1, s[6] / s[7] * Rw / C), w = C * asp; s.u = [x / 1024, (x + w) / 1024, 1 - (y + Rw) / H, 1 - y / H]; if (s[8] === -1) { lum(g, x, y, w, Rw, '#0f5a34'); g.strokeStyle = '#eef4ee'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, w - 6, Rw - 6); g.fillStyle = '#fff'; g.font = '700 46px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0], x + w / 2, y + 34, w - 18); } else if (typeof s[8] === 'object') { const o = s[8]; if (o.bg) lum(g, x, y, w, Rw, o.bg); g.fillStyle = o.fg; g.font = `${o.w || 400} ${Rw * (o.k || .66)}px ${o.f || '"Alfa Slab One",Rockwell,serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0], x + w / 2, y + Rw * .54, w - 16); } else signRow(g, s[0], x, y, w, Rw, s[8], s[8] % 3 === 0); }));
    for (const s of this.r) { const [, x, y, z, nx, nz, w, h, , both] = s, tx = nz, tz = -nx, [u0, u1, v0, v1] = s.u; for (const f of both ? [1, -1] : [1]) { const o = f > 0 ? 0 : -.02, P = (a, b) => [x + tx * w / 2 * a * f + nx * o, y + h / 2 * b, z + tz * w / 2 * a * f + nz * o]; gb.face([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WHITE, nx * f, 0, nz * f); } }
    const t = tex(cv, false), m = std({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .6 }); m.onBeforeCompile = s => { s.uniforms.sgn = SIGNM; s.fragmentShader = 'uniform float sgn;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=sgn;'); };
    const o = new T3.Mesh(gb.geo(), m); o.userData.own = 1; o.receiveShadow = true; return o;
  }
}

// ---------------------------------------------------------------- streets
const DT = (x, z) => x > -640 && x < 470 && z > -430 && z < 300;      // downtown: full sidewalks
function buildRoads(list, G) {
  const type = e => e.c === 6 || e.c === 7 ? 0 : e.ow ? (e.link ? 0 : 3) : e.c <= 3 ? 2 : e.c === 4 ? 1 : 0;
  for (const e of list) {
    const ty = type(e), zeb = e.urb && e.c <= 4 ? 1 : 0, mid = edgeAt(e, e.len / 2, 0, {}), dt = DT(mid.x, mid.z) && e.c <= 5;
    if (e.up) { buildDeck(e, G, ty); continue; }
    const side = dt ? 4.4 : e.urb ? .42 : 0; if (side) { let P = null; const f = putFlat(G.walk, .25, dt ? [.55, .54, .51] : [.42, .41, .385]); ribbon(e.p, e.w + side, (k, lx, lz, rx, rz) => { if (P) drape([[P[0], P[1]], [P[2], P[3]], [rx, rz], [lx, lz]], f); P = [lx, lz, rx, rz]; }); }
    let P = null; const g = G.road; ribbon(e.p, e.w, (k, lx, lz, rx, rz, s) => {
      if (P) drape([[P[0], P[1], -e.w, P[4]], [P[2], P[3], e.w, P[4]], [rx, rz, e.w, s], [lx, lz, -e.w, s]], A => { const b = g.p.length / 3; let ar = 0; for (let i = 0; i < A.length; i++) { const [x, z, u, s] = A[i], q = A[(i + 1) % A.length]; ar += x * q[1] - q[0] * z; upNormal(x, z, _n); g.v(x, terra(x, z), z, ..._n, x * .13, z * .13, WHITE); g.x.aR.push(u, e.w, NJ[e.a] ? s - NW[e.a] * .8 : 999, NJ[e.b] ? e.len - s - NW[e.b] * .8 : 999); g.x.aT.push(s, ty, zeb); } for (let i = 2; i < A.length; i++) ar > 0 ? g.t(b, b + i, b + i - 1) : g.t(b, b + i - 1, b + i); });
      P = [lx, lz, rx, rz, s];
    });
  }
}
function buildDeck(e, G, ty) {            // real bridges: slab, barrier rails and piers
  const n = Math.max(2, Math.ceil(e.len / 9)), pts = [], q = {}; for (let i = 0; i <= n; i++) { edgeAt(e, i * e.len / n, 0, q); pts.push(q.x, q.z); } const g = G.deck, b = g.p.length / 3, c = [.42, .41, .38]; let P = null;
  ribbon(pts, e.w, (k, lx, lz, rx, rz, s) => {
    const h = dH(e, s) + .06; for (const [x, z, u] of [[lx, lz, -e.w], [rx, rz, e.w]]) { g.v(x, h, z, 0, 1, 0, x * .13, z * .13, WHITE); g.x.aR.push(u, e.w, 999, 999); g.x.aT.push(s, ty, 0); }
    if (k) { const o = b + k * 2; g.t(o - 2, o - 1, o); g.t(o, o - 1, o + 1); const [px, pz, qx, qz, ph] = P, d = .95; G.trim.quad([px, ph - d, pz], [lx, h - d, lz], [lx, h, lz], [px, ph, pz], c); G.trim.quad([rx, h - d, rz], [qx, ph - d, qz], [qx, ph, qz], [rx, h, rz], c); G.trim.quad([px, ph - d, pz], [qx, ph - d, qz], [rx, h - d, rz], [lx, h - d, lz], c);
      for (const [x0, z0, x1, z1] of [[px, pz, lx, lz], [qx, qz, rx, rz]]) { G.trim.quad([x0, ph, z0], [x1, h, z1], [x1, h + .82, z1], [x0, ph + .82, z0], c); G.trim.quad([x1, h, z1], [x0, ph, z0], [x0, ph + .82, z0], [x1, h + .82, z1], c); }
      if (k % 2 === 0 && k < n) { const gy = terra((lx + rx) / 2, (lz + rz) / 2); if (h - gy > 3) { for (const f of [.2, .8]) { const x = lerp(lx, rx, f), z = lerp(lz, rz, f); G.trim.box(x, (gy + h) / 2 - 1.2, z, .9, h - gy, .9, c); } G.trim.box((lx + rx) / 2, h - 1.4, (lz + rz) / 2, e.w * 2, .9, 1, c, Math.atan2(-(rz - lz), rx - lx)); } } }
    P = [lx, lz, rx, rz, h];
  });
}
const nodeChunk = new Map(), edgeChunk = new Map();
for (const e of EDGES) { const m = edgeAt(e, e.len / 2), c = ck(m.x, m.z); if (!edgeChunk.has(c)) edgeChunk.set(c, []); edgeChunk.get(c).push(e); }
for (let i = 0; i < NN; i++) { const c = ck(NX[i], NZ[i]); if (!nodeChunk.has(c)) nodeChunk.set(c, []); nodeChunk.get(c).push(i); }
function buildNodes(list, G, SG, PR) {
  for (const n of list) {
    const a = ADJ[n].filter(e => e.c <= 5); if (a.length < 2) continue; let r = 0, urb = 0, up = 0; for (const e of a) { r = Math.max(r, e.w); urb += e.urb; up += e.up; }
    if (a.length === 2) { const d = a.map(e => { const q = edgeAt(e, e.a === n ? 0 : e.len), s = e.a === n ? 1 : -1; return [q.dx * s, q.dz * s]; }); if (d[0][0] * d[1][0] + d[0][1] * d[1][1] < -.985) continue; }
    if (up) continue; const S = 14, ring = r => [...Array(S)].map((_, k) => [NX[n] + Math.cos(k / S * 2 * PI) * r, NZ[n] + Math.sin(k / S * 2 * PI) * r]), dt = DT(NX[n], NZ[n]);
    if (urb && a.length > 2) drape(ring(r + (dt ? 3.4 : .9)), putFlat(G.walk, .25, dt ? [.55, .54, .51] : [.42, .41, .385])); const g = G.road; drape(ring(r * 1.02), A => { const b = g.p.length / 3; let ar = 0; for (let i = 0; i < A.length; i++) { const [x, z] = A[i], q = A[(i + 1) % A.length]; ar += x * q[1] - q[0] * z; upNormal(x, z, _n); g.v(x, terra(x, z), z, ..._n, x * .13, z * .13, WHITE); g.x.aR.push(0, 99, 0, 0); g.x.aT.push(0, 0, 0); } for (let i = 2; i < A.length; i++) ar > 0 ? g.t(b, b + i, b + i - 1) : g.t(b, b + i - 1, b + i); });
    // street name blades with the real names
    if (a.length > 2) { const N = [...new Map(a.filter(e => e.name && !e.link).map(e => [e.name, e])).values()].slice(0, 2); if (N.length > 1 && a.some(e => e.c === 5 || e.c === 4 || e.urb)) { const d0 = edgeAt(N[0], N[0].a === n ? 0 : N[0].len, 0, {}), d1 = edgeAt(N[1], N[1].a === n ? 0 : N[1].len, 0, {}), s0 = N[0].a === n ? 1 : -1, s1 = N[1].a === n ? 1 : -1, bx = d0.dx * s0 + d1.dx * s1, bz = d0.dz * s0 + d1.dz * s1, l = hyp(bx, bz); if (l > .4) { const o = r * 1.45 + 1.6, x = NX[n] + bx / l * o, z = NZ[n] + bz / l * o; if (!blocked(x, z, .5)) { const y = terra(x, z); PR.post.push([x, y, z, 0, 1]); N.forEach((e, k) => { const d = k ? d1 : d0; SG.add(e.name.replace('North ', 'N ').replace('South ', 'S ').replace('East ', 'E ').replace('West ', 'W ').replace(' Street', ' St').replace(' Avenue', ' Ave').replace(' Drive', ' Dr').replace(' Road', ' Rd').replace(' Boulevard', ' Blvd'), x, y + 2.72 + k * .24, z, -d.dz, d.dx, 1.15, .22, -1, 1); }); } } } }
  }
}

// ---------------------------------------------------------------- trees: every one stands where the laser scan saw it, at its measured height and width
function leafTex(pine) {                 // a spray of leaf clusters, each lit from above, with sky showing between them
  return tex(canv(1024, 1024, (g, w, h) => {
    const C = []; for (let i = 0; i < (pine ? 120 : 105); i++) { const a = rnd(2 * PI), r = Math.sqrt(rnd()) * 425; C.push([512 + Math.cos(a) * r, 512 + Math.sin(a) * r * .92, rnd(34, 74) * (1.12 - r / 900), rnd(-5, 7)]); } C.sort((a, b) => b[1] - a[1] + rnd(-160, 160));
    g.lineCap = 'round'; for (const c of C) { g.strokeStyle = 'hsl(32,18%,13%)'; g.lineWidth = rnd(2, 6); g.beginPath(); g.moveTo(512, 560); g.quadraticCurveTo(lerp(512, c[0], .5) + rnd(-50, 50), lerp(560, c[1], .5), c[0], c[1]); g.stroke(); }
    for (const [cx, cy, cr, sh] of C) for (let i = 0; i < cr * (pine ? 1.5 : 2.5); i++) { const a = rnd(2 * PI), q = Math.pow(rnd(), .62) * cr * 1.15, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * .8, up = (cy - y) / cr, l = clamp(16 + up * 9 + sh + (1 - y / h) * 8 + rnd(-4, 6), 5, 44); g.save(); g.translate(x, y); g.rotate(rnd(2 * PI)); if (pine) { g.fillStyle = `hsl(${rnd(88, 122)},${rnd(18, 28)}%,${l * .7}%)`; for (let k = -4; k < 5; k++) { g.save(); g.rotate(k * .2); g.fillRect(0, -1.4, rnd(24, 38), 2.8); g.restore(); } } else { g.fillStyle = `hsl(${rnd(72, 98)},${rnd(22, 37)}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, rnd(8, 14), rnd(4.5, 7.5), 0, 0, 7); g.fill(); } g.restore(); }
  }), false);
}
function treeGeo(pine) {                 // unit tree: height 1, crown radius 1 (scaled per tree)
  const p = [], n = [], u = [], ix = [], R = seeded(pine ? 5 : 12), AS = pine ? .2 : .36, y0 = pine ? .42 : .24, cy = (1 + y0) / 2, ry = (1 - y0) / 2;
  const card = (x, y, z, s, a, tl) => { const b = p.length / 3, c = Math.cos(a), d = Math.sin(a), t = Math.sin(tl), ct = Math.cos(tl); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + c * i * s - d * t * j * s, Y = y + ct * j * s * AS, Z = z + d * i * s + c * t * j * s; p.push(X, Y, Z); const nx = X, ny = (Y - cy) / ry * .8 + .55, nz = Z, l = hyp(nx, ny, nz) || 1; n.push(nx / l, ny / l, nz / l); u.push((i + 1) / 2, (j + 1) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const N = pine ? 16 : 24; for (let k = 0; k < N; k++) { const f = (k + .5) / N, a = k * 2.4, yy = y0 + .1 + f * (1 - y0 - .2), prof = pine ? (f < .2 ? .7 : 1 - f * .72) : Math.sqrt(Math.max(0, 1 - ((yy - cy) / ry) ** 2)), o = prof * (pine ? .4 : .62) * (k % 3 ? 1 : .35); card(Math.cos(a) * o, yy, Math.sin(a) * o, (pine ? .47 : .5) * (.62 + prof * .4) * (.85 + R() * .35), a + PI / 2 + R() * .8, (R() - .5) * .8); }
  const b = p.length / 3, h = pine ? .9 : .55, r = pine ? .055 : .07; for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI; for (const [yy, rr] of [[0, r * 1.4], [h, r * .5]]) { p.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); n.push(Math.cos(a), .2, Math.sin(a)); u.push(-1, -1); } } for (let k = 0; k < 5; k++) { const a = b + k * 2, c = b + (k + 1) % 5 * 2; ix.push(a, a + 1, c, c, a + 1, c + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
function farTree(pine) { const p = [], n = [], u = [], ix = [], y0 = pine ? .32 : .1; for (let k = 0; k < 2; k++) { const c = Math.cos(k * PI / 2 + .4), s = Math.sin(k * PI / 2 + .4), b = p.length / 3, w = pine ? .8 : 1.02; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(c * i * w, y0 + j * (1.02 - y0), s * i * w); n.push(c * i * .55, .75, s * i * .55); u.push((i + 1) / 2, j); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
const treePatch = m => { m.onBeforeCompile = s => { s.uniforms.wt = WT; s.vertexShader = 'uniform float wt; varying float vCr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCr=position.y;\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17; transformed.xz+=vec2(sin(wt*1.3+ph+position.y*3.),cos(wt*1.1+ph))*position.y*position.y*.028;\n#endif'); s.fragmentShader = 'varying float vCr;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if(vUv.x<-.5) diffuseColor.rgb=vec3(.075,.055,.042); else { vec4 k=mapTexelToLinear(texture2D(map,vUv)); k.rgb*=mix(.42,1.25,smoothstep(.2,1.,vCr)); diffuseColor*=k; }').replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; };
const TREE = [0, 1].map(k => { const t = leafTex(k); const d = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map: t, alphaTest: .45 }); d.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vUv.x>-.5) diffuseColor*=texture2D(map,vUv);'); }; return { g: treeGeo(k), f: farTree(k), m: treePatch(std({ map: t, side: T3.DoubleSide, alphaTest: .45, roughness: .85, envMapIntensity: .55 })), d }; });

// ---------------------------------------------------------------- street furniture
const propGeo = f => { const g = new GB(); f(g); return g.geo(); };
const PROP = {
  pole: propGeo(g => { const c = lin('#5d4a3a'); g.turn(0, -.3, 0, [[.17, 0], [.12, 9.6]], 7, c); g.box(0, 8.6, 0, 2.4, .13, .11, c); for (const x of [-1.05, -.35, 1.05]) g.turn(x, 8.66, 0, [[.05, 0], [.07, .1], [.03, .2]], 6, lin('#c9cdd0')); g.turn(.3, 7.1, 0, [[.01, 0], [.2, 0], [.2, .75], [.01, .78]], 8, lin('#8f979b')); }),
  lamp: propGeo(g => { const c = lin('#74797c'); g.turn(0, 0, 0, [[.16, 0], [.16, .3], [.09, .4], [.06, 7.9]], 7, c); g.box(1.05, 7.85, 0, 2.1, .08, .08, c); g.box(2.1, 7.8, 0, .75, .12, .3, c); g.box(2.1, 7.73, 0, .5, .03, .22, lin('#efe6cc')); }),
  dlamp: propGeo(g => { const c = lin('#1d2422'); g.turn(0, 0, 0, [[.2, 0], [.2, .22], [.12, .5], [.07, .7], [.055, 3.2], [.12, 3.3]], 8, c); g.turn(0, 3.3, 0, [[.12, 0], [.2, .12], [.22, .3], [.14, .52], [.02, .6]], 10, lin('#f3ead0')); }),
  post: propGeo(g => g.box(0, 1.5, 0, .07, 3.1, .07, lin('#8d9396'))),
  mail: propGeo(g => { g.box(0, .5, 0, .1, 1.05, .1, lin('#6b5644')); g.box(0, 1.12, 0, .2, .24, .5, lin('#23272a')); }),
  pump: propGeo(g => { g.box(0, .1, 0, 2.6, .2, 1.1, lin('#b9b5ab')); for (const x of [-.7, .7]) { g.box(x, .95, 0, .62, 1.6, .5, lin('#e8e5dd')); g.box(x, 1.5, 0, .5, .4, .54, lin('#1a1d20')); g.box(x, 1.85, 0, .64, .22, .52, lin('#a8322a')); } })
};
const quadG = new T3.PlaneGeometry(1, 1).rotateX(-PI / 2);
function inst(g, m, list, grp, opt = {}) { if (!list.length) return null; const o = new T3.InstancedMesh(g, m, list.length); list.forEach((t, i) => { o.setMatrixAt(i, _m.compose(_v.set(t[0], t[1], t[2]), _q.setFromAxisAngle(UP, t[3]), _s.set(t[4], t[5] || t[4], t[4]))); if (t[6]) o.setColorAt(i, t[6]); }); o.frustumCulled = false; Object.assign(o, opt); grp.add(o); return o; }
function blocked(x, z, r) { for (const i of bGrid.at(x, z)) if (x > BB[i * 4] - r && x < BB[i * 4 + 2] + r && z > BB[i * 4 + 1] - r && z < BB[i * 4 + 3] + r) return true; for (const [e, k] of eGrid.at(x, z)) if (segProj(e, k, x, z).d < e.w + r * .3 + .2) return true; return false; }

// ---------------------------------------------------------------- ground: terrain mesh coloured by the survey picture, with close-up grass and paving
const TILES = new Map(), blankC = canv(4, 4, g => lum(g, 0, 0, 4, 4, '#5a6140')), blank = tex(blankC, false);
const LOADQ = []; let loading = 0;       // photo sheets open one after another on phones, all at once elsewhere
function nextSheet() { if (loading && LITE) return; const j = LOADQ.shift(); if (!j) return; loading = 1; const im = new Image(), end = () => { loading = 0; im.onload = im.onerror = null; nextSheet(); }; im.onload = () => { try { if (!j.t.gone) j.f(im); } finally { im.src = 'data:,'; end(); } }; im.onerror = end; im.src = j.src; } let GREENC = null;
const TM = 1200, TP = 40, TF = TM + 2 * TP;   // sheet spacing, overlap and full size in metres
function tile(tx, tz) {                  // one aerial photo sheet; loads in the background
  const k = tx + '_' + tz; let t = TILES.get(k); if (t) { t.used = performance.now(); return t; }
  const m = std({ map: blank, roughness: .96, envMapIntensity: .8 }); m.onBeforeCompile = s => {
    s.uniforms.gr = { value: TEX.grass }; s.uniforms.asp = { value: TEX.asphalt }; s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP; uniform sampler2D gr,asp;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 o=mapTexelToLinear(texture2D(map,vUv)).rgb, oc=mapTexelToLinear(texture2D(map,vUv,3.)).rgb; float gn=smoothstep(.13,.42,(oc.g*2.-oc.r-oc.b)/max(.02,oc.g)); float lo=dot(o,vec3(.3,.59,.11)), lc=dot(oc,vec3(.3,.59,.11)); o*=clamp(1.+(lo-lc)/max(lc,.02)*.7,.5,1.8); vec2 w=vWP.xz;
      vec3 a=sRGBToLinear(texture2D(gr,w*.31)).rgb, a2=sRGBToLinear(texture2D(gr,w*.043+.3)).rgb; vec3 p=sRGBToLinear(texture2D(asp,w*.24)).rgb, p2=sRGBToLinear(texture2D(asp,w*.05)).rgb; float nr=exp(-fogDepth*.012); float L=dot(o,vec3(.3,.59,.11)); vec3 pv=mix(vec3(L),o,.35)*.6; o=mix(pv,o*.95,gn);
      vec3 dg=mix(vec3(1.),mix(vec3(1.),a/.2,.85),nr)*mix(vec3(1.),a2/.2,.42), dp=mix(vec3(1.),mix(vec3(1.),p/.216,.6),nr)*mix(vec3(1.),p2/.216,.3); diffuseColor.rgb*=o*mix(dp,dg,gn);`); };
  m.customProgramCacheKey = () => 'ground'; const pu = { pm: { value: blank }, pw: { value: 0 }, org: { value: new T3.Vector2(X0 + tx * TM - TP, Z0 + tz * TM - TP) } }; t = { m, used: performance.now(), k, pu, R: { roof: roofMat('roof', pu, 2.1), seam: roofMat('seam', pu, 1.75), flat: roofMat('flat', pu, 1.75) } }; TILES.set(k, t);
  LOADQ.push({ t, src: `g/${tx}_${tz}.webp`, f: im => { const S = Q_.tex || 2048, c = canv(S, S, g => { g.fillStyle = '#5a6140'; g.fillRect(0, 0, S, S); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S); }); t.tex = tex(c, false); t.tex.anisotropy = 8; m.map = t.tex; pu.pm.value = t.tex; pu.pw.value = 1; const dc = canv(500, 500, g => g.drawImage(im, 0, 0, 500, 500)), d = dc.getContext('2d').getImageData(0, 0, 500, 500).data; drop(dc); t.gn = new Uint8Array(250000); for (let i = 0; i < 250000; i++) t.gn[i] = (d[i * 4 + 1] * 2 - d[i * 4] - d[i * 4 + 2]) > 5 ? 1 : 0; } }); nextSheet(); return t;
}
function isGreen(x, z) { const a = (x - X0) / TM, b = (z - Z0) / TM, t = TILES.get((a | 0) + '_' + (b | 0)), f = v => ((v % 1) * TM + TP) / TF * 500 | 0; return t?.gn ? t.gn[f(b) * 500 + f(a)] : 1; }
function roofMat(k, pu, gain) {           // the real roof, seen from the survey plane, over the close-up shingle or metal texture
  const m = MAT[k].clone(); m.onBeforeCompile = s => { Object.assign(s.uniforms, pu); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP; uniform sampler2D pm; uniform float pw; uniform vec2 org;\n' + s.fragmentShader.replace('#include <color_fragment>', `vec2 q=(vWP.xz-org)/${TF}.; float up=abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y), on=pw*step(.0,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*smoothstep(.45,.6,up); diffuseColor.rgb*=mix(vColor,min(sRGBToLinear(texture2D(pm,vec2(q.x,1.-q.y))).rgb*${gain.toFixed(2)},vec3(1.3)),on);`); };
  m.customProgramCacheKey = () => 'roof' + gain; return m;
}
function groundGeo(cx, cz) {
  const N = CH / TS, i0 = cx * N, j0 = cz * N, n = N + 1, p = new Float32Array(n * n * 3), nn = new Float32Array(n * n * 3), u = new Float32Array(n * n * 2), ix = new Uint16Array(N * N * 6), H = (i, j) => TY[clamp(j, 0, TH_ - 1) * TW + clamp(i, 0, TW - 1)]; let q = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, a = H(i0 + i - 1, j0 + j) - H(i0 + i + 1, j0 + j), b = H(i0 + i, j0 + j - 1) - H(i0 + i, j0 + j + 1), l = hyp(a, 2 * TS, b); p[k * 3] = X0 + (i0 + i) * TS; p[k * 3 + 1] = H(i0 + i, j0 + j); p[k * 3 + 2] = Z0 + (j0 + j) * TS; nn[k * 3] = a / l; nn[k * 3 + 1] = 2 * TS / l; nn[k * 3 + 2] = b / l; u[k * 2] = ((cx % 3 + i / N) * CH + TP) / TF; u[k * 2 + 1] = 1 - ((cz % 3 + j / N) * CH + TP) / TF; if (i < N && j < N) { ix[q++] = k; ix[q++] = k + n; ix[q++] = k + 1; ix[q++] = k + 1; ix[q++] = k + n; ix[q++] = k + n + 1; } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(nn, 3)); g.setAttribute('uv', new T3.BufferAttribute(u, 2)); g.setIndex(new T3.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}

// ---------------------------------------------------------------- chunks
const TCW = CKW, TCO = new Uint32Array(D.tcn.length + 1), CCO = new Uint32Array(D.ccn.length + 1); for (let i = 0; i < D.tcn.length; i++) { TCO[i + 1] = TCO[i] + D.tcn[i]; CCO[i + 1] = CCO[i] + D.ccn[i]; }
const GBK = [...Object.keys(FAC), 'roof', 'seam', 'flat', 'trim', 'gloss', 'dome', 'lit', 'dark', 'sidep', 'stuccoP', 'apron', 'walk', 'water', 'creek', 'pool', 'rail', 'steel']; MAT.steel = flat({ color: 0xa9adb0, roughness: .3, metalness: .8 });
GBK.push('ao'); MAT.ao = new T3.MeshBasicMaterial({ color: 0x0a0a0c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, alphaMap: tex(canv(4, 64, g => { const k = g.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, 'rgb(150,150,150)'); k.addColorStop(.4, 'rgb(46,46,46)'); k.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 4, 64); }), false, false) }); MAT.dark = MAT.trim; MAT.sidep = std({ vertexColors: true, map: tex(canv(64, 128, (g, w, h) => { lum(g, 0, 0, w, h, '#f0eee9'); for (let y = 0; y < h; y += 8) lum(g, 0, y, w, 2, 'rgba(40,40,52,.32)'); })), roughness: .8 }); MAT.stuccoP = std({ vertexColors: true, map: tex(canv(256, 256, (g, w, h) => { lum(g, 0, 0, w, h, '#eae5da'); blotch(g, w, h, 20, 20, 90, ['150,140,120', '255,252,244'], .1); noise(g, w, h, 14000, .1); })), roughness: .95 });
const HOOKS = [];                        // extra builders run once per chunk (landmarks)
function buildChunk(cx, cz) {
  const key = cx + cz * 100, G = {}; for (const k of GBK) G[k] = new GB(); G.road = new GB(1); G.deck = new GB(1); const SG = new Signs(), PR = { pump: [], mail: [], post: [] };
  const grp = new T3.Group(), x0 = X0 + cx * CH, z0 = Z0 + cz * CH, es = edgeChunk.get(key) || [], R = seeded(key * 31 + 7);
  buildBuildings(bChunk.get(key) || [], G, SG, PR); buildRoads(es, G); buildNodes(nodeChunk.get(key) || [], G, SG, PR); for (const h of HOOKS) h(key, G, SG, PR);
  const here = p => ck(clamp(p[0], X0, X0 + META.w - 1), clamp(p[1], Z0, Z0 + META.h - 1)) === key;
  WATER.forEach(p => { if (here(p)) polyAt(G.water, p, p.lv, .1); }); for (const p of POOLS) if (here(p)) drapePoly(G.pool, p, .1);
  const strip = (p, g, w, us) => { for (let i = 0; i < p.length - 2; i += 2) { const mx = (p[i] + p[i + 2]) / 2, mz = (p[i + 1] + p[i + 3]) / 2; if (ck(mx, mz) !== key) continue; let P = null; ribbon([p[i], p[i + 1], p[i + 2], p[i + 3]], w, (k, lx, lz, rx, rz, s) => { if (P) drape([[P[0], P[1], 0, P[4]], [P[2], P[3], 1, P[4]], [rx, rz, 1, s], [lx, lz, 0, s]], A => { const b = g.p.length / 3; let ar = 0; for (let j = 0; j < A.length; j++) { const [x, z, u, v] = A[j], q = A[(j + 1) % A.length]; ar += x * q[1] - q[0] * z; upNormal(x, z, _n); g.v(x, terra(x, z), z, ..._n, u, v * us, WHITE); } for (let j = 2; j < A.length; j++) ar > 0 ? g.t(b, b + j, b + j - 1) : g.t(b, b + j - 1, b + j); }); P = [lx, lz, rx, rz, s]; }); } };
  for (const p of STREAM) strip(p, G.creek, 2.2, .1); for (const p of RAIL) { strip(p, G.rail, 2, .25); for (const o of [-.72, .72]) { const a = []; ribbon(p, o + .04, (k, lx, lz) => a.push(lx, lz), o); strip(a, G.steel, .05, .25); } }
  const ORD = { apron: 1, creek: 3, pool: 3, walk: 4, rail: 5, road: 6, steel: 8, ao: 9 }, tl = tile(cx / 3 | 0, cz / 3 | 0), gm = new T3.Mesh(groundGeo(cx, cz), tl.m); gm.receiveShadow = true; gm.renderOrder = -50; gm.matrixAutoUpdate = false; gm.userData.ground = 1; grp.add(gm);
  for (const k in G) { const g = G[k].geo(); if (!g) continue; const m = new T3.Mesh(g, tl.R[k] || MAT[k]); m.renderOrder = ORD[k] ? ORD[k] - 45 : k === 'water' ? -30 : 0; m.receiveShadow = true; m.castShadow = !ORD[k] && k !== 'water' && k !== 'lit'; m.matrixAutoUpdate = false; grp.add(m); }
  const sm = SG.mesh(); if (sm) grp.add(sm);
  // lamps, power poles and wires
  const poles = [], lamps = [], dl = [], glow = [], pools = [], wires = [], q = {};
  for (const e of es) {
    if (e.c < 2 || e.c > 5 || e.link || e.len < 24 || e.up) continue; edgeAt(e, e.len / 2, 0, q); const dt = DT(q.x, q.z);
    if (e.urb || e.c === 2) { const st = dt ? 24 : 46, n = Math.floor(e.len / st); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; edgeAt(e, (i + .5) * e.len / n, sd * (e.w + (dt ? .7 : 1.3)), q); if (blocked(q.x, q.z, .3) && !dt) continue; if (dt) { let bad = false; for (const [e2, k2] of eGrid.at(q.x, q.z)) if (e2 !== e && segProj(e2, k2, q.x, q.z).d < e2.w + .6) bad = true; if (bad) continue; dl.push([q.x, q.y, q.z, 0, 1]); glow.push(q.x, q.y + 3.55, q.z); pools.push([q.x, q.y + .05, q.z, 0, 10]); continue; } const ang = Math.atan2(-(-q.dx * sd), q.dz * sd); lamps.push([q.x, q.y, q.z, ang, 1]); const lx = q.x + Math.cos(ang) * 2.1, lz = q.z - Math.sin(ang) * 2.1; glow.push(lx, q.y + 7.6, lz); pools.push([lx, terra(lx, lz) + .05, lz, 0, 17]); } }
    if (!dt && (!e.urb || e.c >= 4)) { let pr = null; const n = Math.max(1, Math.round(e.len / 46)); for (let i = 0; i <= n; i++) { edgeAt(e, clamp(i * e.len / n, 3, e.len - 3), -(e.w + 3.4), q); const bad = blocked(q.x, q.z, .6), c = { x: q.x, y: q.y, z: q.z, a: Math.atan2(q.dx, q.dz) }; if (!bad) { poles.push([q.x, q.y, q.z, c.a, 1]); if (pr) for (const o of [-1, -.35, 1]) { const f = P => [P.x + Math.cos(P.a) * o, P.y + 8.85, P.z - Math.sin(P.a) * o], A = f(pr), B = f(c); let L = A; for (let s = 1; s <= 6; s++) { const t = s / 6, N = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 4.4 * t * (1 - t), lerp(A[2], B[2], t)]; wires.push(...L, ...N); L = N; } } } pr = bad ? null : c; } }
  }
  for (const i of PR.mail) { const m = wallMid(i, frontOf(i)), e = nearEdge(m.x, m.z, 5, 1); if (e && e.d < 45) { const d = hyp(m.x - e.x, m.z - e.z) || 1, x = e.x + (m.x - e.x) / d * (e.e.w + .9), z = e.z + (m.z - e.z) / d * (e.e.w + .9); if (!blocked(x, z, .2)) mailB.push([x, terra(x, z), z, Math.atan2(m.x - e.x, m.z - e.z), 1]); } }
  inst(PROP.mail, MAT.trim, mailB.splice(0), grp, { castShadow: true }); inst(PROP.pole, MAT.trim, poles, grp, { castShadow: true }); inst(PROP.lamp, MAT.trim, lamps, grp, { castShadow: true }); inst(PROP.dlamp, MAT.trim, dl, grp, { castShadow: true }); inst(PROP.post, MAT.trim, PR.post, grp); inst(PROP.pump, MAT.trim, PR.pump, grp, { castShadow: true }); inst(quadG, MAT.pool2, pools, grp, { renderOrder: -20 });
  if (glow.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(glow, 3)); grp.add(new T3.Points(g, MAT.bulb)); }
  if (wires.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(wires, 3)); grp.add(new T3.LineSegments(g, MAT.wire)); }
  // trees from the scan
  const tr = [[], []], trunks = [], ci = cx + cz * TCW; let tz = 0; for (let k = TCO[ci]; k < TCO[ci + 1]; k++) { tz += D.tz[k]; if ((k * .61803) % 1 > Q_.trees) continue; const x = x0 + D.tx[k] * 2 + R() * 1.4, z = z0 + tz + R() * .8, h = D.thh[k] / 4, cr = 1.2 + (D.tcr[k] >> 1) * .35, ev = D.tcr[k] & 1; if (SKIPT.some(s => hyp(s[0] - x, s[1] - z) < s[2])) continue; const pine = ev && h > 7 ? 1 : 0, y = terra(x, z); tr[pine].push([x, y - .1, z, R() * 6.3, cr * (pine ? 1.1 : 1.16), h * 1.03, new T3.Color().setHSL(ev ? .26 : .19 + R() * .08, .08 + R() * .22, .62 + R() * .3)]); trunks.push(x, z); }
  const lod = [[], []]; tr.forEach((l, k) => { const o = inst(TREE[k].g, TREE[k].m, l, grp, { castShadow: true, receiveShadow: false }); if (!o) return; o.customDepthMaterial = TREE[k].d; lod[0].push(o); const f = new T3.InstancedMesh(TREE[k].f, TREE[k].m, 1); f.instanceMatrix = o.instanceMatrix; f.instanceColor = o.instanceColor; f.count = o.count; f.frustumCulled = false; f.visible = false; f.customDepthMaterial = TREE[k].d; f.castShadow = true; grp.add(f); lod[1].push(f); });
  // cars where cars were parked when the laser flew over
  const cars = []; for (let k = CCO[ci]; k < CCO[ci + 1]; k++) { const x = X0 + D.cx[k] / 4, z = Z0 + D.cz[k] / 4, a = D.ca[k] / 255 * PI, h = D.cs[k] / 20; if (inLane(x, z)) { R(); R(); R(); continue; } cars.push({ x, z, y: terra(x, z), h: Math.atan2(Math.cos(a), Math.sin(a)) + (R() < .5 ? PI : 0), ty: h > 1.72 ? pick2(R, ['pickup', 'pickup', 'suv', 'van']) : h > 1.55 ? pick2(R, ['suv', 'pickup', 'hatch']) : pick2(R, ['sedan', 'sedan', 'hatch', 'muscle', 'sport']), c: R() * 97 | 0 }); }
  if (cars.length && window.parkedMesh) parkedMesh(cars, grp);
  bays(cars, grp);
  let yl = 1e9, yh = -1e9; for (const [x, z] of [[0, 0], [CH, 0], [0, CH], [CH, CH], [CH / 2, CH / 2]]) { const y = terra(x0 + x, z0 + z); yl = Math.min(yl, y); yh = Math.max(yh, y); }
  grp.userData = { cx, cz, trunks, cars, lod, sph: new T3.Sphere(new T3.Vector3(x0 + CH / 2, (yl + yh) / 2, z0 + CH / 2), 330) }; if (LITE) grp.traverse(o => { const g = o.geometry; if (!g || o.isInstancedMesh) return; for (const a of [g.index, ...Object.values(g.attributes)]) if (a) a.onUpload(function () { this.array = null; }); }); return grp;
}
const inLane = (x, z) => { for (const [e, k] of eGrid.at(x, z)) if (!e.up && segProj(e, k, x, z).d < (e.c > 5 ? 2.2 : e.w + .7 - (DT(x, z) ? 1.9 : 0))) return true; return false; };   // seen moving in traffic, so not parked
const mailB = [], SKIPT = [];
MAT.bay = std({ color: 0xb9b7ae, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
function bays(cars, grp) {                // painted bays wherever the scan found cars standing side by side
  const M = [], seen = new Map(), E = new T3.Euler(), near = (x, z) => { const a = Math.round(x / 2), b = Math.round(z / 2); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of seen.get((a + i) + ',' + (b + j)) || []) if (hyp(p[0] - x, p[1] - z) < 1.7) return true; const k = a + ',' + b; seen.get(k)?.push([x, z]) || seen.set(k, [[x, z]]); return false; };
  for (const c of cars) {
    const sx = Math.cos(c.h), sz = -Math.sin(c.h), fx = Math.sin(c.h), fz = Math.cos(c.h); if (!cars.some(o => { if (o === c || Math.abs(Math.sin(o.h - c.h)) > .25) return false; const dx = o.x - c.x, dz = o.z - c.z, a = Math.abs(dx * sx + dz * sz), b = Math.abs(dx * fx + dz * fz); return a > 2 && a < 9 && b < 1.6; })) continue;
    for (const q of [-4.14, -1.38, 1.38, 4.14]) { const x = c.x + sx * q, z = c.z + sz * q; if (blocked(x, z, 2) || !terra) continue; if (near(x, z)) continue; const y0 = terra(x - fx * 2.5, z - fz * 2.5), y1 = terra(x + fx * 2.5, z + fz * 2.5); if (Math.abs(y0 - y1) > .8) continue; M.push(new T3.Matrix4().compose(new T3.Vector3(x, (y0 + y1) / 2 + .03, z), new T3.Quaternion().setFromEuler(E.set(Math.atan2(y0 - y1, 5), c.h, 0, 'YXZ')), new T3.Vector3(.11, 1, 5.1))); }
  }
  if (!M.length) return; const o = new T3.InstancedMesh(quadG, MAT.bay, M.length); M.forEach((m, i) => o.setMatrixAt(i, m)); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = -25; grp.add(o);
}
const chunks = new Map();
function streamChunks(x, z, budget = 1) {
  const R = Q_.view, a = Math.floor((x - R - X0) / CH), b = Math.floor((x + R - X0) / CH), c = Math.floor((z - R - Z0) / CH), d = Math.floor((z + R - Z0) / CH), want = []; if (scene.visibleHold) return 0;
  for (let j = Math.max(0, c); j <= Math.min(d, Math.ceil(META.h / CH) - 1); j++) for (let i = Math.max(0, a); i <= Math.min(b, CKW - 1); i++) { const D2 = hyp(X0 + (i + .5) * CH - x, Z0 + (j + .5) * CH - z); if (D2 < R + 60) want.push([D2, i, j]); }
  want.sort((p, q) => p[0] - q[0]); const keep = new Set(want.map(w => w[1] + w[2] * 100)); let left = 0;
  for (const [, i, j] of want) if (!chunks.has(i + j * 100)) { if (budget-- > 0) { const g = buildChunk(i, j); chunks.set(i + j * 100, g); scene.add(g); setMask(i, j, 1); SH.dirty = true; } else left++; }
  for (const [k, g] of chunks) if (!keep.has(k)) { const cx = g.userData.cx, cz = g.userData.cz; if (hyp(X0 + (cx + .5) * CH - x, Z0 + (cz + .5) * CH - z) < R + 160) continue; scene.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); chunks.delete(k); setMask(cx, cz, 0); }
  if (TILES.size > (LITE ? 4 : 9)) { const now = performance.now(), use = new Set([...chunks.values()].map(g => (g.userData.cx / 3 | 0) + '_' + (g.userData.cz / 3 | 0))); for (const [k, t] of TILES) if (!use.has(k) && now - t.used > (LITE ? 4000 : 20000)) { t.gone = 1; t.tex?.dispose(); t.m.dispose(); for (const q in t.R) t.R[q].dispose(); TILES.delete(k); } }
  return left;
}
const _fr = new T3.Frustum();
function cullChunks(x, z) { _fr.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const g of chunks.values()) { const s = g.userData.sph, d = hyp(s.center.x - x, s.center.z - z); g.visible = _fr.intersectsSphere(s) || d < 290 || (sun2.shadow.needsUpdate && d < SH.far + 280); const nr = d < (Q_.lod || 360); for (const o of g.userData.lod[0]) o.visible = nr; for (const o of g.userData.lod[1]) o.visible = !nr; } }
function trunkHit(x, z, r) { const g = chunks.get(ck(x, z)); if (!g) return null; const t = g.userData.trunks; for (let i = 0; i < t.length; i += 2) if (Math.abs(t[i] - x) < r && Math.abs(t[i + 1] - z) < r && hyp(t[i] - x, t[i + 1] - z) < r) return [t[i], t[i + 1]]; return null; }

// ---------------------------------------------------------------- the far view: the whole county as one light mesh, hidden where detailed chunks stand
const MKW = CKW, MKH = Math.ceil(META.h / CH), mkD = new Uint8Array(MKW * MKH * 4), mkT = new T3.DataTexture(mkD, MKW, MKH, T3.RGBAFormat); mkT.magFilter = mkT.minFilter = T3.NearestFilter;
function setMask(i, j, v) { mkD[(j * MKW + i) * 4] = v ? 255 : 0; mkT.needsUpdate = true; }
const farPatch = (m, key) => { m.onBeforeCompile = s => { s.uniforms.mk = { value: mkT }; s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = 'varying vec3 vWP; uniform sampler2D mk;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `if(texture2D(mk,(vWP.xz-vec2(${X0.toFixed(2)},${Z0.toFixed(2)}))/vec2(${(MKW * CH).toFixed(1)},${(MKH * CH).toFixed(1)})).r>.5) discard;`); }; m.customProgramCacheKey = () => key; return m; };
let MAPIMG = null;
{
  const st = 5, nx = Math.ceil((TW - 1) / st) + 1, nz = Math.ceil((TH_ - 1) / st) + 1, cn = new Float32Array(nx * nz), ch = new Float32Array(nx * nz), g = new T3.PlaneGeometry(1, 1, nx - 1, nz - 1), p = g.attributes.position, u = g.attributes.uv;
  for (let ci = 0; ci < D.tcn.length; ci++) { let tz = 0; const cx = ci % TCW, cz = ci / TCW | 0; for (let k = TCO[ci]; k < TCO[ci + 1]; k++) { tz += D.tz[k]; const i = Math.min(nx - 1, Math.round((cx * CH + D.tx[k] * 2) / (st * TS))), j = Math.min(nz - 1, Math.round((cz * CH + tz) / (st * TS))), q = j * nx + i, r = 1.2 + (D.tcr[k] >> 1) * .35; cn[q] += r * r * 3.4; ch[q] = Math.max(ch[q], D.thh[k] / 4); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, a = Math.min(TW - 1, i * st), b = Math.min(TH_ - 1, j * st), cv2 = Math.min(1, cn[k] / 1100); p.setXYZ(k, X0 + a * TS, TY[b * TW + a] - .5 + (cv2 > .4 ? ch[k] * .72 * cv2 : 0), Z0 + b * TS); u.setXY(k, a * TS / 16000, 1 - b * TS / 14000); }
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], ux = p.getX(b) - p.getX(a), uz = p.getZ(b) - p.getZ(a), wx = p.getX(c) - p.getX(a), wz = p.getZ(c) - p.getZ(a); if (uz * wx - ux * wz < 0) { ix[i + 1] = c; ix[i + 2] = b; } } g.computeVertexNormals();
  const m = farPatch(std({ map: blank, roughness: .97 }), 'far'), farG = new T3.Mesh(g, m); farG.frustumCulled = false; farG.renderOrder = -52; scene.add(farG); const im = new Image(); im.onload = () => { const S = IOS ? 1024 : 2048; m.map = tex(canv(S, S, c => c.drawImage(im, 0, 0, S, S)), false); MAPIMG = im; }; im.src = 'g/all.webp';
  // larger buildings as plain blocks for the skyline
  const f = new GB(); for (let i = 0; i < BN; i++) { const w = BB[i * 4 + 2] - BB[i * 4], d = BB[i * 4 + 3] - BB[i * 4 + 1], h = D.bh[i] / 4; if (w * d < 420 && h < 9 || h < 3) continue; const a = BO[i], n = BO[i + 1] - a, y = BG(i), rc = roofCol(i), wc = pick2(seeded(i), PAL.brick).map(v => v * .8); if (n > 40) continue; const T = y + h * .92; for (let q = 0; q < n; q++) { const j = (q + 1) % n, ax = VV[(a + q) * 2], az = VV[(a + q) * 2 + 1], bx = VV[(a + j) * 2], bz = VV[(a + j) * 2 + 1]; if (hyp(bx - ax, bz - az) < 3) continue; f.quad([ax, y - 1, az], [ax, T, az], [bx, T, bz], [bx, y - 1, bz], wc); } polyAt(f, VV.subarray(a * 2, (a + n) * 2), T, .1, rc); }
  const fb = new T3.Mesh(f.geo(), farPatch(std({ vertexColors: true, roughness: .9 }), 'farb')); fb.frustumCulled = false; scene.add(fb);
}

// ---------------------------------------------------------------- signals, water towers, pylons, masts
const SIGA = [], SIGNAL = []; {
  const P = polys([D.ts.length / 2], D.ts)[0] || [];
  for (let i = 0; i < P.length; i += 2) { const q = nearEdge(P[i], P[i + 1], 5); if (!q) continue; const n = hyp(NX[q.e.a] - P[i], NZ[q.e.a] - P[i + 1]) < hyp(NX[q.e.b] - P[i], NZ[q.e.b] - P[i + 1]) ? q.e.a : q.e.b; if (SIGNAL.some(s => hyp(s.x - NX[n], s.z - NZ[n]) < 24) || ADJ[n].length < 3) continue; const e = ADJ[n].slice().sort((a, b) => a.c - b.c)[0], d = edgeAt(e, e.a === n ? 0 : e.len); SIGNAL.push({ n, x: NX[n], z: NZ[n], y: NH[n], a: Math.atan2(d.dx, d.dz), w: NW[n], o: SIGNAL.length * 3.7 }); }
}
const nodeSig = new Map(SIGNAL.map(s => [s.n, s]));
const sigState = (s, main, t) => { const p = (t + s.o) % 24; return main ? (p < 11 ? 2 : p < 13 ? 1 : 0) : (p > 14 && p < 21.5 ? 2 : p >= 21.5 && p < 23.5 ? 1 : 0); };
// Each crossing gets two steel mast arms, each holding a head for every approach.
const sigBox = new T3.InstancedMesh(propGeo(g => { const y = lin('#c08a1c'); g.box(0, 0, 0, .36, 1.1, .3, y); for (const o of [.35, 0, -.35]) for (const s of [1, -1]) g.box(0, o + .16, s * .24, .3, .04, .2, lin('#1b1b1b')); g.box(0, .7, 0, .05, .4, .05, lin('#222')); }), MAT.trim, SIGNAL.length * 2 || 1);
const sigArm = new T3.InstancedMesh(propGeo(g => { const c = lin('#7b8184'); g.turn(0, 0, 0, [[.2, 0], [.2, .3], [.12, .35], [.09, 6.9]], 8, c); g.box(-.5, 6.6, 0, 1, .16, .16, c); }), MAT.trim, SIGNAL.length * 2 || 1);
const sigLamp = new T3.InstancedMesh(new T3.CircleGeometry(.13, 12), new T3.MeshBasicMaterial({ toneMapped: false }), (SIGNAL.length || 1) * 4); sigBox.frustumCulled = sigLamp.frustumCulled = sigArm.frustumCulled = false; const SIGH = [];
SIGNAL.forEach((s, i) => { for (let m = 0; m < 2; m++) { const a = s.a + m * PI / 2, o = m ? 1.5 : -1.5, x = s.x + Math.sin(a + PI / 2) * o * .6 - Math.sin(a) * 1.5, z = s.z + Math.cos(a + PI / 2) * o * .6 - Math.cos(a) * 1.5; SIGH.push([x, s.y + 5.6, z, a]); sigBox.setMatrixAt(i * 2 + m, _m.compose(_v.set(x, s.y + 5.6, z), _q.setFromAxisAngle(UP, a), _s.set(1, 1, 1))); const px = s.x + Math.sin(a + PI / 4) * (s.w * 1.42 + 1.6) * (m ? -1 : 1), pz = s.z + Math.cos(a + PI / 4) * (s.w * 1.42 + 1.6) * (m ? -1 : 1), dx = x - px, dz = z - pz, L = hyp(dx, dz); sigArm.setMatrixAt(i * 2 + m, _m.compose(_v.set(px, s.y, pz), _q.setFromAxisAngle(UP, Math.atan2(dz, -dx)), _s.set(1, 1, 1))); SIGA.push([px, s.y + 6.6, pz, x, z, L]); } s.last = [-1, -1]; });
const sigBar = new T3.InstancedMesh(new T3.BoxGeometry(1, .13, .13), MAT.trimP = std({ color: 0x3a3f42, roughness: .6 }), SIGA.length || 1); sigBar.frustumCulled = false; SIGA.forEach(([px, y, pz, x, z, L], i) => sigBar.setMatrixAt(i, _m.compose(_v.set((px + x) / 2, y, (pz + z) / 2), _q.setFromAxisAngle(UP, Math.atan2(-(z - pz), x - px)), _s.set(L, 1, 1)))); scene.add(sigBox, sigLamp, sigArm, sigBar);
const SIGC = ['#ff2a12', '#ffa510', '#1cff66'];
function tickSignals(t) { let ch = false; SIGNAL.forEach((s, i) => { for (let m = 0; m < 2; m++) { const st = sigState(s, m === 0, t); if (s.last[m] === st) continue; s.last[m] = st; ch = true; const [x, y, z, a0] = SIGH[i * 2 + m]; for (let f = 0; f < 2; f++) { const a = a0 + f * PI, k = i * 4 + m * 2 + f; sigLamp.setMatrixAt(k, _m.compose(_v.set(x + Math.sin(a) * .16, y + .35 - (st === 0 ? 0 : st === 1 ? .35 : .7), z + Math.cos(a) * .16), _q.setFromAxisAngle(UP, a), _s.set(1, 1, 1))); sigLamp.setColorAt(k, _c.set(SIGC[st]).convertSRGBToLinear().multiplyScalar(3)); } } }); if (ch) { sigLamp.instanceMatrix.needsUpdate = true; sigLamp.instanceColor.needsUpdate = true; } }
{
  const tower = propGeo(g => { const w = lin('#e6e9e6'); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; g.turn(Math.cos(a) * 5.6, 0, Math.sin(a) * 5.6, [[.32, 0], [.28, 28]], 8, w); } g.turn(0, 0, 0, [[.9, 0], [.9, 28]], 12, w); g.turn(0, 24.5, 0, [[.3, 0], [3.4, 1], [6.2, 3], [7.5, 6], [7.5, 9], [6.4, 11.6], [3.6, 13.6], [.1, 14.4]], 26, w); g.turn(0, 28.5, 0, [[7.6, 0], [8.2, .05], [8.2, .2], [7.6, .25]], 26, w); });
  const pyl = propGeo(g => { const c = lin('#8b9296'); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0; k < 6; k++) { const r = 3.2 * (1 - k / 6.5); g.box(x * r, k * 4.5 + 2.3, z * r, .22, 4.8, .22, c); } for (const y of [17, 21.5, 26]) g.box(0, y, 0, 11, .3, .3, c); for (const y of [5, 11]) { g.box(0, y, 0, 5, .16, .16, c); g.box(0, y, 0, .16, .16, 5, c); } });
  const mast = propGeo(g => { for (let k = 0; k < 9; k++) g.box(0, k * 5 + 2.5, 0, .7, 5, .7, lin(k % 2 ? '#e9e6e0' : '#c2412e')); g.box(0, 42, 0, 3, 1.8, .3, lin('#dcdcdc')); g.box(0, 42, 0, .3, 1.8, 3, lin('#dcdcdc')); });
  const at = a => { const r = []; for (let i = 0; i < a.length; i += 2) { const x = WX(a[i]), z = WZ(a[i + 1]); r.push([x, terra(x, z), z, i, 1]); } return r; };
  inst(tower, MAT.trim, at(D.wt), scene, { castShadow: true }); inst(pyl, MAT.trim, at(D.pt), scene); inst(mast, MAT.trim, at(D.mt), scene);
}
