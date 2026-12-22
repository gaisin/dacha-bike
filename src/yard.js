import * as THREE from 'three';
import { HOUSES, PLOT, DECKS, pl } from './layout.js';
import { rng, lerp, noise, fbm, clamp } from './lib.js';
import { height } from './terrain.js';
import { patch } from './gfx.js';
import { roof, course, rgb, mul } from './house.js';

const A = PLOT.az * Math.PI / 180, EU = [Math.cos(A), 0, Math.sin(A)], EV = [Math.sin(A), 0, -Math.cos(A)];
const BROWN = rgb('#35231d'), WOOD = rgb('#a2622b'), PALE = rgb('#a9713a'), CREAM = rgb('#d3cc9f'), HONEY = rgb('#b9853f'), ROOF = rgb('#33262a'), BOARD = [0.30, 0.235, 0.16];
const EAVE = 4.9, RIDGE = 7.8, HW = 3.45, V0 = -3.05, V1 = 4.55, BASE = 0.7, ROW = 0.18, OVER = 0.7, RF = 5.95, RB = -3.65;
const DORM = { v: -0.5, half: 1.95, top: 7.25, low: 4.35, u: -4.25 };
let Y = 0;
const P = (u, y, v) => { const [e, n] = pl(u, v); return [e, Y + y, -n]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], neg = a => a.map(x => -x);

function face(g, a, b, c, d, dir, uv, col) {
  const x = sub(b, a), y = sub(d, a), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const t = uv ?? [[0, 0], [Math.hypot(...x), 0], [Math.hypot(...x), Math.hypot(...y)], [0, Math.hypot(...y)]];
  dot(n, dir) >= 0 ? g.quad(a, b, c, d, t, col) : g.quad(b, a, d, c, [t[1], t[0], t[3], t[2]], col);
}
const alongU = (g, u0, u1, y, v, wv, hy, c) => g.beam(P(u0, y, v), P(u1, y, v), wv, hy, c);
const alongV = (g, u, y, v0, v1, wu, hy, c) => g.beam(P(u, y, v0), P(u, y, v1), wu, hy, c);
const post = (g, u, v, y0, y1, w, c, d = w) => g.beam(P(u, y0, v), P(u, y1, v), w, d, c, EV);

function corrugated(g, F, L, y0, y1, dir, col, pitch = 0.115, amp = 0.013) {
  const n = Math.max(1, Math.round(L / pitch)), k = L / n, pr = [[0, 0], [0.3, 0], [0.42, amp], [0.88, amp], [1, 0]];
  for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) { const a = (i + pr[q][0]) * k, b = (i + pr[q + 1][0]) * k, top = typeof y1 === 'function' ? y1 : () => y1; face(g, F(a, y0, pr[q][1]), F(b, y0, pr[q + 1][1]), F(b, top(b), pr[q + 1][1]), F(a, top(a), pr[q][1]), dir, null, mul(col, q === 1 || q === 3 ? 0.8 : 1)); }
}

function rail(out, a, b, y0, y1, { cap = true, flip = false } = {}) {
  const g = out('timber'), L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [EU[0] * -T[1] + EV[0] * T[0], 0, EU[2] * -T[1] + EV[2] * T[0]], Q = (s, y) => P(a[0] + T[0] * s, y, a[1] + T[1] * s), bar = (s0, h0, s1, h1, w = 0.062, d = 0.038, c = PALE) => g.beam(Q(s0, h0), Q(s1, h1), w, d, c, nrm);
  if (cap) out('trim').beam(Q(-0.04, y1), Q(L + 0.04, y1), 0.13, 0.055, BROWN);
  const x0 = 0.1, x1 = L - 0.1, b0 = y0 + 0.13, b1 = y1 - 0.12, W = x1 - x0, H = b1 - b0; bar(0.05, b0, L - 0.05, b0, 0.06); bar(0.05, b1, L - 0.05, b1, 0.06); bar(x0, b0, x0, b1, 0.05); bar(x1, b0, x1, b1, 0.05);
  const X = t => flip ? x1 - t : x0 + t, seg = (p, q) => bar(X(p[0]), b0 + p[1], X(q[0]), b0 + q[1]), m = H / W, sh = W * 0.13;
  for (const s of [-1, 1]) { seg([Math.max(0, s * sh), Math.max(0, -s * sh * m)], [Math.min(W, W + s * sh), Math.min(H, H - s * sh * m)]); for (const c of [0.3, 0.62]) {
    const cx = W / 2 + s * W * c, x = (cx + s * sh) / 2 + W * 0.25, y = m * (x - s * sh); let ex = s > 0 ? W : 0, ey = y - m * (ex - x); if (ey < 0) { ex = x + y / m; ey = 0; } if (ey > H) { ex = x - (H - y) / m; ey = H; } if (x > 0 && x < W && y > 0 && y < H) seg([x, y], [ex, ey]); } }
}

function sash(out, F, pts, dir, { trim = BROWN, bars = [], sill = true } = {}) {
  const G = out('glass'), t = out('trim'), white = [0.78, 0.79, 0.77], c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]);
  for (let i = 1; i + 1 < pts.length; i++) { const [a, b, d] = [pts[0], pts[i], pts[i + 1]].map(p => F(p[0], p[1], 0.022)), x = sub(b, a), y = sub(d, a), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; dot(n, dir) > 0 ? G.tri(a, b, d, [[0, 0], [1, 0], [0, 1]]) : G.tri(a, d, b, [[0, 0], [1, 0], [0, 1]]); }
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let n = [d[1], -d[0]]; if ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] < 0) n = neg(n); const at = (r, e, o, k) => F(r[0] + n[0] * k + d[0] * e, r[1] + n[1] * k + d[1] * e, o);
    t.beam(at(p, 0, 0.04, -0.035), at(q, 0, 0.04, -0.035), 0.07, 0.05, white, dir); t.beam(at(p, -0.1, 0.045, 0.06), at(q, 0.1, 0.045, 0.06), 0.13, 0.065, trim, dir); if (sill && Math.abs(d[1]) < 0.1 && n[1] < 0) t.beam(at(p, -0.12, 0.08, 0.13), at(q, 0.12, 0.08, 0.13), 0.035, 0.14, trim, dir); });
  for (const [a, b] of bars) t.beam(F(a[0], a[1], 0.04), F(b[0], b[1], 0.04), 0.09, 0.05, white, dir);
}

export function buildYard(out) {
  const h = HOUSES.find(q => q.id === 'home'); Y = height(...h.c) + 0.05;
  house(out); garage(out); bath(out); paving(out); garden(out); gate(out);
}

function house(out) {
  const tm = out('timber'), tr = out('trim'), N = (s, y, o) => P(HW - s, y, V1 + o), S = (s, y, o) => P(-HW + s, y, V0 - o), Wf = (s, y, o) => P(-HW - o, y, V1 - s), E = (s, y, o) => P(HW + o, y, V0 + s), LD = V1 - V0, dN = EV, dS = neg(EV), dW = neg(EU), dE = EU;

  for (const [F, L, d] of [[N, 2 * HW, dN], [S, 2 * HW, dS], [Wf, LD, dW], [E, LD, dE]]) { corrugated(tr, (s, y, o) => F(s, y, o - 0.03), L, -0.15, BASE - 0.02, d, BROWN); face(tr, F(-0.08, BASE + 0.03, 0), F(L + 0.08, BASE + 0.03, 0), F(L + 0.08, BASE - 0.02, 0.1), F(-0.08, BASE - 0.02, 0.1), [d[0], 1, d[2]], null, BROWN); face(tr, F(-0.08, BASE - 0.02, 0.1), F(L + 0.08, BASE - 0.02, 0.1), F(L + 0.08, BASE - 0.05, 0.1), F(-0.08, BASE - 0.05, 0.1), d, null, BROWN); }

  const outlets = (F, s, i0, i1, depth, d, g = tm) => { for (let i = i0; i < i1; i++) { const D = depth(i), y = BASE + (i + 0.5) * ROW, k = 0.85 + 0.3 * (i * 0.618 % 1); g.beam(F(s, y, -0.02), F(s, y, D), 0.165, ROW - 0.008, mul(WOOD, k)); tr.beam(F(s, y, D), F(s, y, D + 0.006), 0.168, ROW - 0.006, mul(BROWN, 0.85 + 0.3 * (i * 0.37 % 1))); } };
  const top = Math.floor((EAVE - BASE) / ROW), step = i => i < 11 ? 0.32 : i === 11 ? 0.58 : i === 12 ? 0.86 : i < 15 ? 1.16 : i < 21 ? 0.3 : i === 21 ? 0.75 : 1.2;
  for (const s of [0.09, 2 * HW - 0.09]) { outlets(N, s, 0, top, step, dN); outlets(S, s, 0, top, i => i > 20 ? 0.5 : 0.28, dS); }
  outlets(N, 3.15, 0, 15, step, dN); outlets(N, 3.45, 17, 34, i => i > 31 ? 1.2 : 0.26, dN); outlets(S, 3.45, 0, 35, i => i > 32 ? 0.55 : 0.26, dS);
  const wt = out('timberW'); for (const s of [0.09, 2.05, 3.3, LD - 0.09]) outlets(Wf, s, 0, top, i => i > 21 ? 0.42 : 0.28, dW, wt); for (const s of [0.09, 3.3, LD - 0.09]) outlets(E, s, 0, top, () => 0.28, dE);
  mainRoof(out); dormer(out, Wf, dW);

  const pipe = (pts, r = 0.05) => tr.tube(pts.map(p => P(...p)), r, 9, BROWN), gu = HW + OVER + 0.07, gy = EAVE - OVER * (RIDGE - EAVE) / HW - 0.05;
  for (const [u, v0, v1] of [[-gu, DORM.v + DORM.half + 0.05, RF], [-gu, RB, DORM.v - DORM.half - 0.05], [gu, RB, RF]]) pipe([[u, gy, v0], [u, gy + 0.03, v1]], 0.062);
  for (const [q, v] of [[-1, 1.52], [-1, -2.6], [1, 4.2], [1, -2.75]]) pipe([[q * gu, gy, v], [q * gu, gy - 0.14, v], [q * (HW + 0.12), gy - 0.62, v], [q * (HW + 0.12), 0.35, v], [q * (HW + 0.26), 0.2, v]], 0.043);

  sash(out, N, [[2.35, 3.56], [3.15, 3.56], [3.15, 5.65], [2.35, 5.65]], dN, { bars: [[[2.38, 4.3], [3.12, 4.3]]], sill: false }); sash(out, N, [[0.95, 4.2], [1.95, 4.2], [1.95, 5.75], [0.95, 4.98]], dN); sash(out, N, [[3.85, 4.2], [5.65, 4.2], [5.65, 5.2], [3.85, 6.15]], dN, { bars: [[[4.75, 4.2], [4.75, 5.65]]] });
  sash(out, S, [[1.0, 4.35], [2.6, 4.35], [2.6, 6.1], [1.0, 4.95]], dS, { bars: [[[1.8, 4.35], [1.8, 5.5]], [[1.05, 4.95], [2.55, 4.95]]] }); sash(out, S, [[4.1, 4.35], [5.7, 4.35], [5.7, 4.85], [4.1, 6.2]], dS, { bars: [[[4.9, 4.35], [4.9, 5.5]]] });
  const dc = V1 - DORM.v; sash(out, Wf, [[dc - 0.6, 4.45], [dc + 0.6, 4.45], [dc + 0.6, 5.75], [dc - 0.6, 5.75]], dW, { bars: [[[dc, 4.45], [dc, 5.75]]] });

  { const x = 4.7, c = rgb('#25292e'), bx = (s0, s1, y0, y1, o, d, col) => tr.beam(N((s0 + s1) / 2, y0, o), N((s0 + s1) / 2, y1, o), s1 - s0, d, col, EV); bx(x - 0.55, x + 0.55, 0.7, 2.86, 0.03, 0.06, mul(c, 0.7)); bx(x - 0.49, x + 0.49, 0.74, 2.8, 0.055, 0.05, c); bx(x + 0.12, x + 0.32, 0.95, 2.72, 0.075, 0.02, [0.5, 0.5, 0.48]); for (let i = 0; i < 15; i++) bx(x + 0.13 + (i % 2) * 0.05, x + 0.26 + (i % 2) * 0.05, 1.05 + i * 0.11, 1.085 + i * 0.11, 0.083, 0.012, [0.02, 0.02, 0.022]); tr.tube([N(x + 0.41, 1.72, 0.06), N(x + 0.41, 1.72, 0.13), N(x + 0.31, 1.72, 0.13)], 0.011, 7, [0.5, 0.5, 0.5]); }
  { const s = 5.75, bl = [0.012, 0.012, 0.014]; tr.beam(N(s, 2.5, 0.02), N(s, 2.68, 0.02), 0.07, 0.03, bl, EV); tr.tube([N(s, 2.62, 0.03), N(s, 2.72, 0.12), N(s, 2.66, 0.18)], 0.009, 6, bl); tr.tube([N(s, 2.4, 0.18), N(s, 2.42, 0.18), N(s, 2.6, 0.18), N(s, 2.62, 0.18), N(s, 2.68, 0.18)], t => [0.03, 0.045, 0.062, 0.075, 0.012][Math.round(t * 4)], 6, bl); }

  const B = V1 + 1.3, ub = HW + 0.1, fl = 3.4; for (let i = 0; i < 9; i++) alongU(tm, -ub, ub, fl + 0.03, V1 + 0.07 + i * 0.146, 0.142, 0.045, mul(WOOD, 0.75 + 0.3 * (i * 0.618 % 1))); for (const v of [V1 + 0.45, V1 + 0.9]) alongU(tm, -ub, ub, fl - 0.05, v, 0.1, 0.1, mul(WOOD, 0.8)); alongU(tm, -ub - 0.02, ub + 0.02, fl - 0.02, B, 0.06, 0.2, PALE); for (const q of [-1, 1]) alongV(tm, q * ub, fl - 0.02, V1, B, 0.06, 0.2, PALE);
  const us = [-ub, -ub / 2, 0, ub / 2, ub]; us.forEach((u, i) => post(tr, u, B - 0.03, fl, i === 2 ? RIDGE - 0.35 : i % 4 ? 4.52 : 4.78, 0.12, BROWN)); for (let i = 0; i < 4; i++) rail(out, [us[i], B - 0.03], [us[i + 1], B - 0.03], fl + 0.05, 4.52, { flip: i % 2 === 1 }); for (const q of [-1, 1]) rail(out, [q * ub, V1 + 0.02], [q * ub, B - 0.03], fl + 0.05, 4.52);

  const pv = 5.8, st = (u0, u1, y) => { for (let i = 0; i < 8; i++) alongU(tm, u0, u1, y - 0.02, V1 + 0.08 + i * 0.155, 0.15, 0.04, mul(PALE, 0.7 + 0.35 * (i * 0.618 % 1))); }; st(-1.75, 1.4, 0.68); alongU(tr, -1.75, 1.4, 0.58, pv, 0.05, 0.16, BROWN); alongV(tr, 1.4, 0.58, V1, pv, 0.05, 0.16, BROWN);
  for (let i = 0; i < 3; i++) { const u = -1.75 - i * 0.31, y = 0.68 - (i + 1) * 0.17; st(u - 0.33, u, y); alongV(tm, u - 0.02, y + 0.075, V1, pv, 0.025, 0.13, mul(WOOD, 0.8)); } for (const v of [V1 + 0.06, pv - 0.02]) tr.beam(P(-1.72, 0.52, v), P(-2.74, 0.0, v), 0.05, 0.22, BROWN);
  for (const u of [1.4, -0.15, -1.75]) post(tr, u, pv, 0.05, 1.72, 0.11, BROWN); post(tr, -2.72, pv, 0, 1.12, 0.11, BROWN); rail(out, [1.4, pv], [-0.15, pv], 0.68, 1.72); rail(out, [-0.15, pv], [-1.75, pv], 0.68, 1.72, { flip: true }); tr.beam(P(-1.7, 1.72, pv), P(-2.86, 1.06, pv), 0.13, 0.055, BROWN); tm.beam(P(-1.8, 0.82, pv), P(-2.7, 0.3, pv), 0.035, 0.06, PALE); tm.beam(P(-1.8, 1.55, pv), P(-2.7, 1.02, pv), 0.035, 0.06, PALE); tm.beam(P(-1.8, 0.86, pv), P(-2.68, 1.0, pv), 0.035, 0.05, PALE); tm.beam(P(-1.82, 1.5, pv), P(-2.25, 0.6, pv), 0.035, 0.05, PALE);
  terrace(out);
}
function mainRoof(out) {
  const g = out('tile'), tr = out('trim'), u0 = HW + OVER, a0 = EAVE - OVER * (RIDGE - EAVE) / HW, S = Math.hypot(u0, RIDGE - a0), cs = u0 / S, sn = (RIDGE - a0) / S, tw = OVER / cs, d0 = DORM.v - DORM.half, d1 = DORM.v + DORM.half, R = rng(5);
  const plane = (q, va, vb, t0) => {
    const pt = (s, t, z) => P(q * (u0 - t * cs + z * sn), a0 + t * sn + z * cs + 0.06, q > 0 ? va + s : vb - s), L = vb - va, per = 0.183, cols = Math.ceil(L / per) * 4, wv = s => 0.0095 * (1 + Math.cos(s / per * 2 * Math.PI)), up = [q * EU[0] * sn, cs, q * EU[2] * sn];
    for (let t = t0; t < S - 0.01; t += 0.35) { const t1 = Math.min(S, t + 0.35), c = mul(ROOF, 0.94 + R() * 0.1); for (let k = 0; k < cols; k++) { const s0 = L * k / cols, s1 = L * (k + 1) / cols, a = pt(s0, t, wv(s0) + 0.02), b = pt(s1, t, wv(s1) + 0.02); g.quad(a, b, pt(s1, t1, wv(s1)), pt(s0, t1, wv(s0)), [[s0, t], [s1, t], [s1, t1], [s0, t1]], c); g.quad(pt(s0, t, wv(s0) - 0.004), pt(s1, t, wv(s1) - 0.004), b, a, undefined, mul(c, 0.6)); } }
    face(tr, pt(0, t0, -0.07), pt(L, t0, -0.07), pt(L, S, -0.07), pt(0, S, -0.07), neg(up), null, mul(CREAM, 0.9));
    const rib = (s, ta, tb) => tr.beam(pt(s, ta, -0.078), pt(s, tb, -0.078), 0.035, 0.016, mul(CREAM, 0.72)); for (let s = 0.05; s < L; s += 0.1) { const v = q > 0 ? va + s : vb - s; if (v > V1 || v < V0) rib(s, t0, S - 0.03); else if (t0 === 0) rib(s, 0, tw); }
    if (t0 === 0) { tr.beam(pt(0, -0.01, -0.03), pt(L, -0.01, -0.03), 0.03, 0.15, mul(CREAM, 0.95)); }
  };
  plane(1, RB, RF, 0); plane(-1, d1, RF, 0); plane(-1, d0, d1, tw); plane(-1, RB, d0, 0); g.tube([P(0, RIDGE + 0.09, RF + 0.03), P(0, RIDGE + 0.09, RB - 0.03)], 0.085, 10, mul(ROOF, 0.9));

  for (const [v, o] of [[RF, 1], [RB, -1]]) for (const q of [-1, 1]) { const e = (t, dy) => P(q * (u0 - t * cs), a0 + t * sn + dy, v + o * 0.02), d = o > 0 ? EV : neg(EV), n = 46; for (let i = 0; i < n; i++) { const t0 = S * i / n, t1 = S * (i + 1) / n; face(tr, e(t0, -0.19), e(t1, -0.19), e(t1, 0.02), e(t0, 0.02), d, null, mul(CREAM, i % 2 ? 1 : 0.8)); } tr.beam(e(-0.02, 0.06), e(S, 0.06), 0.05, 0.09, BROWN); tr.beam(P(q * (u0 - 0.02), a0 - 0.1, v), P(q * 0.02, RIDGE - 0.1, v), 0.03, 0.2, mul(CREAM, 0.85)); }
  const pg = out('timber'); for (const v of [[V1, RF - 0.12], [V0, RB + 0.1]]) alongV(pg, 0, RIDGE - 0.28, ...v, 0.17, 0.24, mul(BROWN, 1.6));
}
function dormer(out, Wf, dW) {
  const g = out('tile'), tr = out('trim'), D = DORM, main = u => RIDGE + 0.06 - Math.abs(u) * (RIDGE - EAVE) / HW, k = D.half / (D.top - D.low), end = -(RIDGE + 0.06 - D.top) * HW / (RIDGE - EAVE), n = Math.ceil((end - D.u) / 0.183) * 4;
  for (const q of [-1, 1]) { const Q = (u, y, z) => P(u, y + z * 0.55, D.v + q * ((D.top - y) * k + z * 0.83)), wv = u => 0.0095 * (1 + Math.cos(u / 0.183 * 2 * Math.PI)), up = [EV[0] * q, 0.7, EV[2] * q], lo = u => Math.max(D.low, main(u) - 0.02);
    for (let i = 0; i < n; i++) { const a = lerp(D.u, end, i / n), b = lerp(D.u, end, (i + 1) / n), ya = lo(a), yb = lo(b), rows = 10, dy = (D.top - D.low) / rows; for (let j = 0; j < rows; j++) { const y0 = D.low + j * dy, y1 = y0 + dy, a0 = Math.max(y0, ya), b0 = Math.max(y0, yb); if (a0 >= y1 && b0 >= y1) continue; const c = mul(ROOF, 0.95 + 0.1 * noise(j * 3.1, q)), z = (u, y) => wv(u) + 0.02 * (y1 - y) / dy, A0 = Math.min(a0, y1), B0 = Math.min(b0, y1); face(g, Q(a, A0, z(a, A0)), Q(b, B0, z(b, B0)), Q(b, y1, wv(b)), Q(a, y1, wv(a)), up, null, c); if (j && a0 === y0 && b0 === y0) face(g, Q(a, y0, wv(a) - 0.004), Q(b, y0, wv(b) - 0.004), Q(b, y0, wv(b) + 0.02), Q(a, y0, wv(a) + 0.02), [up[0], -0.7, up[2]], null, mul(c, 0.6)); } }
    face(tr, Q(D.u, D.low, -0.07), Q(-HW, D.low, -0.07), Q(-HW, D.top, -0.07), Q(D.u, D.top, -0.07), neg(up), null, mul(CREAM, 0.9)); for (let y = D.low; y < D.top - 0.1; y += 0.1) tr.beam(Q(D.u, y, -0.08), Q(-HW, y, -0.08), 0.035, 0.016, mul(CREAM, 0.72));
    const e = (y, dy, o) => P(D.u - o, y + dy, D.v + q * (D.top - y) * k); for (let i = 0; i < 34; i++) { const a = lerp(D.low - 0.03, D.top, i / 34), b = lerp(D.low - 0.03, D.top, (i + 1) / 34); face(tr, e(a, -0.24, 0.02), e(b, -0.24, 0.02), e(b, 0.03, 0.02), e(a, 0.03, 0.02), neg(EU), null, mul(CREAM, i % 2 ? 1 : 0.8)); } tr.beam(e(D.low - 0.05, 0.07, 0), e(D.top, 0.07, 0), 0.05, 0.09, BROWN); }
  g.tube([P(D.u - 0.03, D.top + 0.04, D.v), P(end, D.top + 0.04, D.v)], 0.08, 10, mul(ROOF, 0.9));

  const wall = out('timberW'), c = V1 - D.v, half = y => Math.max(0.01, (D.top - 0.12 - y) * k), i0 = Math.floor((EAVE - BASE) / ROW); for (let i = i0; BASE + i * ROW < D.top - 0.15; i++) { const y0 = Math.max(EAVE, BASE + i * ROW), y1 = Math.min(D.top - 0.13, BASE + (i + 1) * ROW); if (y1 - y0 < 0.01) continue; course(wall, (s, y, o) => Wf(s, y + BASE, o), c - half(y0), c + half(y0), c - half(y1), c + half(y1), y0 - BASE, y1 - BASE, i, ROW, mul(WOOD, 0.9 + 0.2 * (i * 0.618 % 1)), y0 > EAVE, true); }
}
function terrace(out) {
  const tm = out('timber'), tr = out('trim'), v1 = V0, v0 = -5.85, u0 = -2.4, u1 = HW, fl = 0.7, ev = 2.95, rg = 4.05, vc = (v0 + v1) / 2, col = [u0, u0 + 1.46, u0 + 2.92, u0 + 4.38, u1];
  for (let i = 0; i < 19; i++) alongU(tm, u0, u1, fl - 0.02, v0 + 0.07 + i * 0.148, 0.143, 0.04, mul(PALE, 0.62 + 0.35 * (i * 0.618 % 1))); alongU(tr, u0, u1, fl - 0.14, v0, 0.06, 0.22, BROWN); for (const u of [u0, u1]) alongV(tr, u, fl - 0.14, v0, v1, 0.06, 0.22, BROWN); for (const u of col) post(tr, u, v0 + 0.1, -0.1, fl - 0.2, 0.09, mul(BROWN, 0.8));

  col.forEach(u => post(tr, u, v0 + 0.06, fl - 0.2, ev + (rg - ev) * (1 - Math.min(1, Math.abs(u) / (HW + 0.1))) - 0.06, 0.13, BROWN)); alongU(tr, -HW - 0.1, u1 + 0.1, ev - 0.08, v0 + 0.06, 0.12, 0.14, BROWN); for (const u of [-HW, u1]) alongV(tr, u, ev - 0.08, v0, v1, 0.12, 0.14, BROWN); post(tr, -HW, v0 + 0.06, 0, ev, 0.13, BROWN);
  for (let i = 0; i + 1 < col.length; i++) rail(out, [col[i], v0 + 0.06], [col[i + 1], v0 + 0.06], fl, 1.72, { flip: i % 2 === 1 }); rail(out, [u0, v0 + 0.06], [u0, v0 + 1.15], fl, 1.72); post(tr, u0, v0 + 1.15, fl, 1.76, 0.11, BROWN); rail(out, [u1, v0 + 0.06], [u1, vc], fl, 1.72); rail(out, [u1, vc], [u1, v1], fl, 1.72, { flip: true });
  roof({ w: 2 * HW + 0.1, d: 2.8, eave: ev, ridge: rg, over: 0.35, rc: '#33262a', roof: 'tile', detail: 1, soffit: HONEY }, (u, y, v) => P(u, y, v + vc - 0.02), out, BROWN, rng(8));
  const k = (rg - ev) / (HW + 0.05); for (let v = v0 - 0.15; v < v1; v += 0.55) for (const q of [-1, 1]) tm.beam(P(q * (HW + 0.35), ev - 0.35 * k - 0.09, v), P(0, rg - 0.09, v), 0.05, 0.13, HONEY); alongV(tm, 0, rg - 0.18, v0 - 0.2, v1, 0.1, 0.15, HONEY);
  for (let i = 0; i < 3; i++) { const u = u0 - 0.02 - i * 0.3, y = fl - (i + 1) * 0.175; for (let j = 0; j < 8; j++) alongU(tm, u - 0.32, u, y, v1 - 0.12 - j * 0.17, 0.165, 0.04, mul(rgb('#7c4326'), 0.75 + 0.35 * (j * 0.618 % 1))); alongV(tm, u, y + 0.09, v1 - 1.4, v1, 0.025, 0.14, rgb('#5e3220')); } for (const v of [v1 - 1.42, v1 - 0.03]) tr.beam(P(u0, fl - 0.14, v), P(u0 - 0.98, 0.04, v), 0.04, 0.2, BROWN);
}

function garage(out) {
  const tr = out('trim'), F = (s, y, o) => P(-5.8 + o, y, 5.9 + s), bx = (s0, s1, y0, y1, o, d, c) => tr.beam(F((s0 + s1) / 2, y0, o), F((s0 + s1) / 2, y1, o), d, s1 - s0, c, EV), dark = rgb('#3a2a24');
  bx(1.72, 4.78, 0, 2.46, 0.02, 0.06, BROWN); for (let i = 0; i < 9; i++) bx(1.88, 4.62, 0.02 + i * 0.253, 0.274 + i * 0.253, 0.045 + (i % 2) * 0.004, 0.03, mul(dark, i % 2 ? 1 : 0.92));
  bx(0.45, 1.42, 0, 2.16, 0.02, 0.06, BROWN); bx(0.53, 1.34, 0.06, 2.08, 0.05, 0.03, rgb('#472c25')); tr.tube([F(1.22, 1.05, 0.06), F(1.22, 1.05, 0.11), F(1.1, 1.05, 0.11)], 0.01, 6, [0.4, 0.4, 0.4]);
  bx(5.22, 5.84, 1.4, 2.1, 0.03, 0.05, BROWN); bx(5.29, 5.77, 1.47, 2.03, 0.08, 0.13, [0.56, 0.58, 0.6]); bx(5.42, 5.6, 1.82, 1.92, 0.148, 0.008, [0.04, 0.045, 0.05]); tr.tube([F(5.0, 3.1, 0.06), F(5.05, 2.6, 0.05), F(5.2, 1.9, 0.06), F(5.4, 1.42, 0.1), F(5.55, 1.46, 0.1)], 0.02, 7, [0.38, 0.4, 0.42]);
  for (const [u, v] of [[-5.8, 5.9], [-5.8, 12.5], [-11.6, 5.9], [-11.6, 12.5]]) post(tr, u, v, 0, u > -8 ? 3.2 : 2.5, 0.12, BROWN); post(tr, -8.75, 5.885, 0, 2.83, 0.06, BROWN, 0.03);

  corrugated(tr, (s, y, o) => P(-5.42 + o, y, 5.55 + s), 7.3, 3.06, 3.36, EU, BROWN); const sl = s => 2.42 + 0.122 * s; for (const [v, d] of [[5.55, neg(EV)], [12.85, EV]]) { const n = 60, q = d === EV ? 1 : -1; for (let i = 0; i < n; i++) { const a = 6.55 * i / n, b = 6.55 * (i + 1) / n; face(tr, P(-11.97 + a, sl(a) - 0.02, v + q * 0.02), P(-11.97 + b, sl(b) - 0.02, v + q * 0.02), P(-11.97 + b, sl(b) + 0.25, v + q * 0.02), P(-11.97 + a, sl(a) + 0.25, v + q * 0.02), d, null, mul(BROWN, i % 2 ? 1.15 : 0.8)); } }
  out('strip').box(...P(-5.55, 0.1, 11.3), 0.22, 0.18, 0.42, [0.32, 0.27, 0.22], -A);

  const w = HOUSES.find(q => q.id === 'homew'), D = (s, y, o) => P(-9.6 + 0.675 + o, y, -15.4 + s); for (let i = 0; i < 5; i++) out('wood_brown').beam(D(-0.3 + i * 0.15, 0.12, 0.03), D(-0.3 + i * 0.15, 1.85, 0.03), 0.03, 0.142, mul(HONEY, 0.7 + 0.25 * (i * 0.618 % 1)), EV); tr.beam(D(0.24, 1.0, 0.06), D(0.24, 1.14, 0.06), 0.02, 0.03, [0.1, 0.1, 0.1], EV); post(out('strip'), -9.6, -15.4, -0.1, 0.12, 1.4, [0.2, 0.19, 0.17]); return w;
}

function bath(out) {
  const bd = out('wood_brown'), tm = out('timber'), tr = out('trim'), u0 = -6.8, um = -4.6, u1 = -0.8, vf = -12.5, vm = -14.1, vb = -16.7, ev = 2.4, rg = 4.5, vc = (vf + vb) / 2, honey = rgb('#c89545');
  const planks = (p, q, y0, y1, d) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 0.11); for (let i = 0; i < n; i++) { const F = (t, y, o) => { const s = (i + t) / n, [a, b] = [lerp(p[0], q[0], s), lerp(p[1], q[1], s)], w = P(a, y, b); return [w[0] + d[0] * o, w[1], w[2] + d[2] * o]; }, top = t => typeof y1 === 'function' ? y1((i + t) / n) : y1, k = 0.82 + 0.3 * (i * 0.618 % 1), x = (i * 3 % 7) / 7 + 0.02, uv = (a, b) => [[x + a * 0.11, y0], [x + b * 0.11, y0], [x + b * 0.11, top(b)], [x + a * 0.11, top(a)]]; face(bd, F(0.05, y0, 0.012), F(0.95, y0, 0.012), F(0.95, top(0.95), 0.012), F(0.05, top(0.05), 0.012), d, uv(0.05, 0.95), mul(honey, k)); face(bd, F(0, y0, 0), F(1, y0, 0), F(1, top(1), 0), F(0, top(0), 0), d, uv(0, 1), mul(honey, 0.25)); } };
  planks([um, vf], [u0, vf], 0.12, ev, EV); planks([um, vf], [um, vm], 0.12, ev, EU); const gab = s => ev + (rg - ev) * (1 - Math.abs(s * 2 - 1)); planks([u0, vf], [u0, vb], 0.12, gab, neg(EU)); planks([u1, vm], [u1, vb], 0.12, ev, EU); planks([u0, vb], [u1, vb], 0.12, ev, neg(EV)); planks([u1, vf], [u1, vb], ev, gab, EU);
  for (let i = 0; i < 10; i++) tm.tube([P(um, 0.38 + i * 0.215, vm - 0.04), P(u1 + 0.12, 0.38 + i * 0.215, vm - 0.04)], 0.118, 14, mul(rgb('#c48a3e'), 0.85 + 0.25 * (i * 0.618 % 1)));
  for (let i = 0; i < 11; i++) alongU(tm, um, u1, 0.23, vf - 0.07 - i * 0.148, 0.143, 0.04, mul(rgb('#7d5636'), 0.7 + 0.4 * (i * 0.618 % 1))); alongU(tm, um - 0.02, u1 + 0.06, 0.14, vf + 0.02, 0.05, 0.2, HONEY); alongV(tm, u1 + 0.04, 0.14, vm, vf, 0.05, 0.2, HONEY);
  for (const u of [u1 - 0.02, -2.55]) post(tm, u, vf - 0.06, 0.2, ev, 0.13, HONEY); alongU(tm, u0, u1, ev - 0.06, vf - 0.06, 0.12, 0.13, HONEY); face(tm, P(um, ev, vf), P(u1, ev, vf), P(u1, ev, vm), P(um, ev, vm), [0, -1, 0], null, mul(HONEY, 0.7));
  sash(out, (s, y, o) => P(um - s, y, vf + 0.012 + o), [[0.85, 1.15], [1.55, 1.15], [1.55, 1.85], [0.85, 1.85]], EV, { trim: [0.74, 0.75, 0.73] });
  roof({ w: vf - vb, d: u1 - u0, eave: ev, ridge: rg, over: 0.35, rc: '#33262a', roof: 'tile', detail: 1, soffit: mul(HONEY, 0.8) }, (a, y, b) => P((u0 + u1) / 2 + b, y, vc - a), out, BROWN, rng(9));
  tr.tube([P(u0 - 0.3, ev - 0.36, vf + 0.42), P(u1 + 0.3, ev - 0.4, vf + 0.42)], 0.055, 9, BROWN); tr.tube([P(u1 + 0.2, ev - 0.4, vf + 0.42), P(u1 + 0.2, ev - 0.6, vf + 0.3), P(u1 + 0.12, ev - 0.9, vf + 0.04), P(u1 + 0.12, 0.45, vf + 0.04), P(u1 + 0.2, 0.3, vf + 0.2)], 0.04, 9, BROWN);
  const ch = [-5.6, vc - 0.6]; tr.tube([P(ch[0], 3.6, ch[1]), P(ch[0], 5.2, ch[1])], 0.1, 12, [0.4, 0.41, 0.42]); tr.tube([P(ch[0], 5.24, ch[1]), P(ch[0], 5.4, ch[1])], t => 0.2 * (1 - t) + 0.01, 12, [0.36, 0.37, 0.38]);
}

function paving(out) {
  const y0 = height(...PLOT.c) - Y;
  const slab = (g, [u0, u1, v0, v1, h], c, nu = 1, nv = 1) => { const y = y0 + h; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = lerp(u0, u1, i / nu), b = lerp(u0, u1, (i + 1) / nu), p = lerp(v0, v1, j / nv), q = lerp(v0, v1, (j + 1) / nv); g.quad(P(a, y, p), P(b, y, p), P(b, y, q), P(a, y, q), [[a, p], [b, p], [b, q], [a, q]], c, [0, 1, 0]); } for (const [a, b, d] of [[[u0, v0], [u1, v0], neg(EV)], [[u1, v0], [u1, v1], EU], [[u1, v1], [u0, v1], EV], [[u0, v1], [u0, v0], neg(EU)]]) face(g, P(a[0], y - 0.16, a[1]), P(b[0], y - 0.16, b[1]), P(b[0], y, b[1]), P(a[0], y, a[1]), d, null, mul(c, 0.3)); };
  slab(out('slab'), DECKS[0], [0.60, 0.51, 0.41]); slab(out('concreteOld'), DECKS[1], [0.45, 0.355, 0.27]); slab(out('slab'), DECKS[3], [0.42, 0.355, 0.28]);
  const t = out('tilepath'), [, , v0, v1, h] = DECKS[2], y = y0 + h; t.quad(P(-4.96, y, v0), P(-4.06, y, v0), P(-4.06, y, v1), P(-4.96, y, v1), [[0, v0 / 1.2], [0.75, v0 / 1.2], [0.75, v1 / 1.2], [0, v1 / 1.2]], [1, 1, 1], [0, 1, 0]);
  out('soil').quad(P(-4.06, y - 0.015, v0), P(-3.44, y - 0.015, v0), P(-3.44, y - 0.015, v1), P(-4.06, y - 0.015, v1), [[0, v0], [0.6, v0], [0.6, v1], [0, v1]], [0.09, 0.09, 0.055], [0, 1, 0]);
  const s = out('strip'), R = rng(12); for (let v = v0, i = 0; v < v1 - 0.05; v += 0.2, i++) for (const [u, o] of [[-3.945, 0], [-3.74, 0.1], [-3.54, 0.03]]) alongV(s, u, y - 0.05 + (R() - 0.5) * 0.006, v + o + 0.006, Math.min(v1, v + o + 0.194), 0.194, 0.1, mul([0.43, 0.42, 0.39], 0.85 + R() * 0.25));
  for (let v = v0; v < v1 - 0.3; v += 1) alongV(s, -5.02, y - 0.02, v + 0.006, Math.min(v1, v + 0.994), 0.075, 0.13, mul([0.42, 0.40, 0.36], 0.85 + R() * 0.25)); alongU(s, -3.42, -2.2, y - 0.03, -10.17, 0.07, 0.12, [0.38, 0.36, 0.33]);

  for (const [u, v, a, w] of [[1.6, 11.7, 0.5, 0.5], [2.4, 11.95, 1.1, 0.42], [3.3, 11.6, 0.2, 0.36], [1.0, 12.0, 2, 0.3]]) s.box(...P(u, y0 + 0.05, v), w, 0.07, w * 1.5, [0.33, 0.30, 0.27], a);
}

export const BEDS = [[-9.7, -8.5, -3.6, 0.3], [-9.7, -8.5, 0.9, 3.7], [-9.6, -7.7, -9.4, -5.2], [-12.4, -10.9, -9.8, -6.4], [-10.1, -8.7, -13.6, -11.0], [-7.4, -5.7, -8.6, -5.6]];
const POTATO = [-8.2, -5.75, -4.4, 4.0];
function garden(out) {
  const g = out('soil'), old = out('wood_old'), y0 = height(...PLOT.c) - Y, N = 0.25, hs = (u, v) => y0 + 0.035 + 0.07 * (fbm(u * 1.9, v * 1.9, 3) - 0.4) + 0.05 * noise(u * 6, v * 6) - 0.07 * (1 - clamp(Math.min(u + 13.15, (-4.9 - u) * 3, v + 17.15, 5.5 - v) / 0.3, 0, 1));
  const cell = (u, v, f) => { const q = [[u, v], [u + N, v], [u + N, v + N], [u, v + N]], p = q.map(([a, b]) => P(a, f(a, b), b)), n = q.map(([a, b]) => { const e = 0.08, x = (f(a - e, b) - f(a + e, b)) / (2 * e), z = (f(a, b - e) - f(a, b + e)) / (2 * e), l = Math.hypot(x, 1, z); return [(EU[0] * x + EV[0] * z) / l, 1 / l, (EU[2] * x + EV[2] * z) / l]; }), k = g.count, c = mul([0.040, 0.031, 0.024], 0.75 + 0.6 * noise(u * 2.1, v * 2.1)); p.forEach((w, i) => g.v(w, n[i], q[i], c)); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let u = -13; u < -5.1; u += N) for (let v = -17.1; v < 5.4; v += N) cell(u, v, hs);
  for (const [a, b, c, d] of BEDS) { const hb = (u, v) => y0 + 0.17 + 0.05 * (noise(u * 5, v * 5) - 0.5); for (let u = a; u < b - 0.01; u += N) for (let v = c; v < d - 0.01; v += N) if (u + N <= b + 0.13 && v + N <= d + 0.13) cell(u, v, hb); for (const v of [c, d]) alongU(old, a - 0.03, b + 0.03, y0 + 0.12, v, 0.032, 0.24, BOARD); for (const u of [a, b]) alongV(old, u, y0 + 0.12, c, d, 0.032, 0.24, mul(BOARD, 0.85)); }
  const R = rng(33); for (const [u, v, s] of marigolds()) bloom(out, u, v, 0.30 * s, 0.18 * s, 30, R, () => R() < 0.72 ? mul([0.80, 0.20, 0.012], 0.7 + R() * 0.5) : [0.62, 0.05, 0.01], 0.016); for (const [u, v] of PEONY) bloom(out, u, v, 0.62, 0.42, 16, R, () => mul([0.62, 0.045, 0.16], 0.7 + R() * 0.6), 0.055); for (const [u, v] of [[-7.7, -12.8], [-8.0, -13.3]]) bloom(out, u, v, 0.85, 0.45, 90, R, () => mul([0.42, 0.24, 0.45], 0.7 + R() * 0.5), 0.017);
  { const c = [-5.3, 7.0], st = out('steel'), pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832; pts.push(P(c[0] + Math.cos(a) * 0.31, y0 + 0.13, c[1] + Math.sin(a) * 0.31)); } st.tube(pts, 0.1, 10, [0.022, 0.021, 0.02]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; g.tri(P(...[c[0], y0 + 0.17, c[1]]), P(c[0] + Math.cos(a) * 0.29, y0 + 0.13, c[1] + Math.sin(a) * 0.29), P(c[0] + Math.cos(b) * 0.29, y0 + 0.13, c[1] + Math.sin(b) * 0.29), [[0, 0], [0.3, 0], [0.3, 0.3]], [0.04, 0.03, 0.024]); } }
  { const ru = out('rust'), c = [-7.7, -10.9], p = [0, 0.02, 0.33, 0.345, 0.36, 0.66, 0.675, 0.69, 0.98, 1].map(k => P(c[0], y0 + k * 0.95, c[1])), r = [0.96, 1, 1, 1.03, 1, 1, 1.03, 1, 1, 0.96]; ru.tube(p, t => 0.31 * r[Math.round(t * 9)], 20, [0.13, 0.06, 0.035]); ru.tube([p[9], P(c[0], y0 + 0.9, c[1])], t => t ? 0.001 : 0.29, 20, [0.05, 0.03, 0.02]); }

  for (const v of [-4.6, -1.8, 1.0, 3.6]) old.beam(P(-10.2, y0, v), P(-10.2, y0 + 0.95, v), 0.035, 0.035, BOARD, EV); alongV(old, -10.2, y0 + 0.96, -4.7, 3.7, 0.045, 0.025, mul(BOARD, 1.2));
}
const PEONY = [[6.0, 4.2], [6.05, 3.2], [6.0, 2.2], [6.05, 1.3], [6.0, 0.4]];
function marigolds() { const R = rng(21), l = []; for (let v = -9.4; v < 4.8; v += 0.42) l.push([-5.38 - R() * 0.12, v + R() * 0.12, 0.8 + R() * 0.35]); for (let u = -11.2; u < -5.7; u += 0.4) l.push([u, 4.45 + R() * 0.25, 0.85 + R() * 0.4]); for (let u = -10.6; u < -7; u += 0.55) l.push([u, 5.1 + R() * 0.15, 0.8 + R() * 0.4]); return l; }

function bloom(out, u, v, H, r, n, R, color, s) {
  const g = out('petal'); for (let i = 0; i < n; i++) { const a = i * 2.39996 + R(), q = Math.sqrt((i + 0.5) / n), d = [Math.cos(a) * q, Math.sin(a) * q], y = height(...PLOT.c) - Y + H * (0.62 + 0.42 * Math.sqrt(1 - q * q * 0.9)) + (R() - 0.5) * 0.05, c = color(), k = s * (0.8 + R() * 0.5), C = P(u + d[0] * r, y, v + d[1] * r), ax = [EU[0] * d[0] + EV[0] * d[1], 0, EU[2] * d[0] + EV[2] * d[1]], up = [ax[0] * 0.5, 0.86, ax[2] * 0.5];
    for (const [rad, hh, m] of [[1, 0, 0.8], [0.62, 0.45, 1.15]]) { const m0 = R() * 6, o = [C[0] + up[0] * k * (hh + 0.25), C[1] + up[1] * k * (hh + 0.25), C[2] + up[2] * k * (hh + 0.25)]; for (let j = 0; j < 7; j++) { const p = [j, j + 1].map(x => { const b = m0 + x / 7 * 6.2832, z = k * rad * (0.9 + 0.2 * (x % 2)); return [C[0] + Math.cos(b) * z + up[0] * k * hh, C[1] + up[1] * k * hh - (Math.cos(b) * up[0] + Math.sin(b) * up[2]) * z * 0.6, C[2] + Math.sin(b) * z + up[2] * k * hh]; }); g.tri(o, p[1], p[0], [[0, 0], [1, 0], [0, 1]], mul(c, m)); } } }
}

export function yardPlants() {
  const R = rng(61), l = [], add = (n, u, v, s, sy, c) => l.push([n, u, v, s * (0.85 + R() * 0.3), sy * (0.85 + R() * 0.3), c]), j = k => (R() - 0.5) * k;
  for (let u = POTATO[0]; u < POTATO[1]; u += 0.31) for (let v = POTATO[2]; v < POTATO[3]; v += 0.31) add(R() < 0.5 ? 'weed_1' : 'weed_4', u + j(0.2), v + j(0.2), 0.92, 0.48, [0.80, 1.08, 0.68]);
  for (const [u, v, s] of marigolds()) add('weed_2', u, v, 0.42 * s, 0.3 * s, [0.55, 0.85, 0.5]); for (const [u, v] of PEONY) { add('bush_2', u, v, 0.45, 0.38, [0.62, 0.95, 0.55]); } for (const [u, v] of [[-7.7, -12.8], [-8, -13.3]]) add('weed_2', u, v, 0.8, 0.75, [0.7, 0.9, 0.7]);
  const bed = (b, n, st, s, sy, c) => { for (let u = b[0] + 0.2; u < b[1]; u += st) for (let v = b[2] + 0.2; v < b[3]; v += st) add(n[R() * n.length | 0], u + j(0.12), v + j(0.12), s, sy, c); };
  bed(BEDS[0], ['grass_tall_1', 'grass_tall_2'], 0.3, 0.7, 0.55, [1.35, 1.15, 0.7]); bed(BEDS[1], ['ground_leafy_1', 'ground_leafy_2'], 0.28, 1.2, 1.4, [0.8, 1.1, 0.72]); bed(BEDS[2], ['weed_1', 'weed_4'], 0.42, 0.62, 0.62, [1.0, 1.3, 0.55]); bed(BEDS[3], ['ground_leafy_1', 'ground_leafy_2'], 0.3, 1.2, 1.4, [0.85, 1.12, 0.7]); bed(BEDS[5], ['weed_2'], 0.42, 0.5, 0.42, [0.8, 1.1, 0.6]);
  for (let i = 0; i < 110; i++) add(R() < 0.6 ? 'weed_3' : 'flower_white_1', -10.5 - R() * 0.7, -4.8 + R() * 8.6, 0.6, 0.75, [0.62, 0.82, 0.4]);
  for (let i = 0; i < 60; i++) add('weed_2', -13.0 + R() * 0.5, -16.8 + R() * 21, 0.6, 0.6, [0.85, 1, 0.7]); for (let i = 0; i < 260; i++) add(['ground_leafy_3', 'ground_leafy_4', 'ground_leafy_1'][R() * 3 | 0], -13 + R() * 7.6, -17 + R() * 22, 0.7, 0.7, [0.9, 1.1, 0.7]);
  for (let i = 0; i < 9; i++) add('ground_leafy_2', -6.5 + j(0.7), -12.05 + j(0.25), 0.9, 1.1, [0.85, 1.2, 0.8]); for (let i = 0; i < 7; i++) add('weed_4', -5.3 + j(0.4), 7.0 + j(0.4), 0.36, 0.3, [0.6, 0.95, 0.6]);
  for (let v = 6.3; v < 11.2; v += 0.16) if (noise(v * 1.7, 4) > 0.35) add(R() < 0.6 ? 'ground_leafy_3' : 'grass_2', 0.13 + j(0.05), v, 0.75, 0.7, [0.95, 1.15, 0.75]); for (let u = 0.3; u < 5.4; u += 0.2) if (noise(u * 1.9, 8) > 0.3) add(['ground_leafy_4', 'grass_1', 'ground_leafy_3'][R() * 3 | 0], u, 11.27 + j(0.1), 0.8, 0.8, [0.95, 1.15, 0.75]);
  for (let v = -12; v < 5.4; v += 0.3) if (R() < 0.5) add('ground_leafy_4', -4.05 + j(0.03), v, 0.4, 0.45, [0.9, 1.15, 0.8]);
  return l;
}

export const yardBare = (u, v) => u < -5.0 || (v > 5.7 && u < 5.2) || (u < -3.4 && v > -12.5) || (Math.abs(u) < HW + 0.1 && v > -5.9) || (u < -0.6 && v < -12.2) || (u < -2.1 && v < -10.1);

function gate(out) {
  const st = out('steel'), tr = out('trim'), inn = rgb('#a3b8c4'), ext = rgb('#12694a'), fr = rgb('#1f4630'), dark = rgb('#22282a'), v = 12.33, a = -0.95, b = 3.85, y0 = 0.1, y1 = 1.74, F = (s, y, o) => P(a + s, y, v - o);
  corrugated(tr, F, b - a, y0, y1, neg(EV), inn); corrugated(tr, (s, y, o) => P(b - s, y, v + 0.006 + o), b - a, y0, y1, EV, ext);
  for (const y of [y0 + 0.14, y1 - 0.2]) alongU(st, a, b, y, v - 0.034, 0.04, 0.05, fr); for (const u of [a + 0.03, b - 0.03]) post(st, u, v - 0.034, y0, y1, 0.045, dark); post(st, (a + b) / 2, v - 0.05, y0, y1 - 0.12, 0.07, fr); st.beam(P((a + b) / 2 - 0.9, y0 + 0.14, v - 0.09), P(a + 0.03, y1 - 0.02, v - 0.09), 0.02, 0.02, dark);
  for (const [u, h] of [[-5.62, 1.95], [-0.93, 1.72]]) post(st, u, 12.42, -0.2, h, 0.09, fr); alongU(st, -5.6, b, y0 - 0.06, v - 0.02, 0.07, 0.05, mul(dark, 0.9));
}

export async function yardMats(M) {
  const nail = 'float nb=1.-smoothstep(.012,.03,abs(fract(u.y)-.522)); vec3 s2=texture2D(sC,u+vec2(0.,.13)).rgb; diffuseColor.rgb*=mix(vec3(1.),s2/max(s,vec3(.004)),nb);', dirx = `vec2 wq=vec2(dot(vWP.xz,vec2(${EV[0].toFixed(4)},${EV[2].toFixed(4)})),vWP.y);`;
  await Promise.all([
    M.std('timber', 'wood_brown', { rough: 0.72, mix: 0.75, nrm: 0.8, extra: `${nail} diffuseColor.rgb*=.82+.34*fb(vec2(vF.y*.7,vF.x*5.)); diffuseColor.rgb*=mix(.78,1.,smoothstep(.1,1.2,vWP.y));` }),

    M.std('timberW', 'wood_brown', { rough: 0.8, mix: 0.75, nrm: 0.8, extra: `${nail} ${dirx} float pe=fb(vec2(wq.x*1.1,wq.y*11.))*.55+fb(vec2(wq.x*.45+7.,wq.y*.9))*.5+fb(vec2(wq.x*7.,wq.y*40.))*.18; pe=smoothstep(.56,.63,pe+.05*smoothstep(-172.,-168.,-vWP.z)); diffuseColor.rgb*=.80+.34*fb(vec2(vF.y*.7,vF.x*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.325,.21)*(.7+.6*fb(vec2(wq.x*3.,wq.y*60.))),pe*.78);` }),
    M.std('soil', 'dirt', { rough: 1, mix: 0.6, nrm: 1.3, extra: 'diffuseColor.rgb*=.7+.6*fb(vF*9.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.075,.02),smoothstep(.6,.74,fb(vF*2.3+4.))*.6);' }),
    M.std('slab', 'concrete_strip', { rough: 0.95, mix: 0.55, extra: 'float br=mix(.5,fb(vec2(vF.x*1.6,vF.y*34.)),clamp(1.4-fwidth(vF.y)*60.,0.,1.)); diffuseColor.rgb*=.91+.18*br; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085),smoothstep(.6,.8,fb(vF*.9+3.))*.35); diffuseColor.rgb*=.84+.3*fb(vF*.7);' }),
    M.std('concreteOld', 'concrete_strip', { rough: 1, mix: 0.9, extra: 'float gr=vn(vF*70.); diffuseColor.rgb*=.78+.4*gr; diffuseColor.rgb*=.74+.5*fb(vF*.8+11.); float ck=abs(vF.x*.8+vF.y*.33+4.9+(fb(vF*.9+31.)-.5)*1.6+(fb(vF*6.)-.5)*.12), c2=abs(vF.y-9.4+(fb(vF*.8+3.)-.5)*2.2+(fb(vF*7.+5.)-.5)*.1); ck=min(ck,c2+step(-2.2,vF.x))*.5; diffuseColor.rgb*=mix(.42,1.,smoothstep(.0,.005,ck)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.085,.035),smoothstep(.02,.0,ck)*smoothstep(.5,.6,fb(vF*1.3))*.6);' }),
  ]);
  const [col, nor] = tileTextures(); M.tilepath = patch(new THREE.MeshStandardMaterial({ map: col, normalMap: nor, roughness: 0.93 }), { frag: 'uniform sampler2D uNoise; float fbt(vec2 p){ return texture2D(uNoise,p/64.).g; }', color: 'diffuseColor.rgb*=.78+.42*fbt(vWP.xz*1.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.09),smoothstep(.55,.75,fbt(vWP.xz*3.1+9.))*.35);' });
  M.petal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  { const c = document.createElement('canvas'), n = 128; c.width = c.height = n; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 9; for (const o of [-n, 0, n]) for (const q of [1, -1]) { x.beginPath(); x.moveTo(o, q > 0 ? 0 : n); x.lineTo(o + n, q > 0 ? n : 0); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.062, 1 / 0.062); t.anisotropy = 8; M.chain = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.7 }); }
}

function tileTextures() {
  const N = 1024, T = N / 4, R = rng(17), mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; }, [cc, x] = mk(), [hc, z] = mk(); x.fillStyle = '#3d4229'; x.fillRect(0, 0, N, N); z.fillStyle = '#404040'; z.fillRect(0, 0, N, N);
  const flower = (g, cx, cy, s) => { g.save(); g.translate(cx, cy); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * s * 0.10, -s * 0.18, s * 0.055, s * 0.075, 0, 0, 7); g.fill(); g.save(); g.rotate(q * 0.42); g.beginPath(); g.ellipse(0, -s * 0.27, s * 0.045, s * 0.10, 0, 0, 7); g.fill(); g.restore(); } g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -s * 0.17); g.quadraticCurveTo(s * 0.10, -s * 0.30, 0, -s * 0.44); g.quadraticCurveTo(-s * 0.10, -s * 0.30, 0, -s * 0.17); g.fill(); g.restore(); } g.restore(); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const p = 5, a = i * T + p, b = j * T + p, w = T - 2 * p, red = (i + j) % 2, k = 0.86 + R() * 0.22, base = red ? [176, 104, 98] : [168, 163, 150], c = f => `rgb(${base.map(v => Math.round(v * k * f)).join()})`; x.fillStyle = c(1); x.fillRect(a, b, w, w); z.fillStyle = '#c0c0c0'; z.fillRect(a, b, w, w); z.strokeStyle = '#8a8a8a'; z.lineWidth = 4; z.strokeRect(a + 13, b + 13, w - 26, w - 26); x.strokeStyle = c(0.86); x.lineWidth = 3; x.strokeRect(a + 13, b + 13, w - 26, w - 26); x.fillStyle = c(0.68); flower(x, a + w / 2, b + w / 2, w); z.fillStyle = '#f0f0f0'; flower(z, a + w / 2, b + w / 2, w); for (let q = 0; q < 500; q++) { x.fillStyle = `rgba(${R() < 0.5 ? '40,38,30' : '235,228,215'},${R() * 0.16})`; const s = 1 + R() * R() * 9; x.fillRect(a + R() * (w - s), b + R() * (w - s), s, s * (0.5 + R())); } }
  const h = z.getImageData(0, 0, N, N).data, im = z.createImageData(N, N), H = (u, v) => h[(((v + N) % N) * N + (u + N) % N) * 4]; for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const dx = (H(u - 1, v) - H(u + 1, v)) / 90, dy = (H(u, v + 1) - H(u, v - 1)) / 90, l = Math.hypot(dx, dy, 1), k = (v * N + u) * 4; im.data[k] = 127.5 + 127.5 * dx / l; im.data[k + 1] = 127.5 + 127.5 * dy / l; im.data[k + 2] = 127.5 + 127.5 / l; im.data[k + 3] = 255; } z.putImageData(im, 0, 0);
  return [cc, hc].map((c, i) => { const t = new THREE.CanvasTexture(c); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
}
