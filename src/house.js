import { srgb, rng, lerp } from './lib.js';
import { height } from './terrain.js';

export const WALL = { wood_brown: { c: '#a45c1e' }, brick_light: { c: '#bba98d' }, blue_boards: { c: '#6d9ccb', batten: 0.14 }, wood_old: { c: '#7d776c' }, siding: { row: 0.2 }, timber: { c: '#a2622b', row: 0.18, timber: 1 }, plaster: {}, green_sheet: { c: '#1f8a4c', mat: 'sheet' } };

const PLANK = [[0, 45], [46, 88], [89, 130], [131, 167], [168, 211], [212, 255], [256, 299]].map(([a, b]) => [(a + 5) / 300, (b - 5) / 300]);
export function course(g, P, l0, r0, l1, r1, a0, a1, i, row, c, foot = true, head = true) {
  const q = i * 7919 % 7, [u0, u1] = PLANK[q], off = i * 0.377 % 1 + (i * 13 % 5), T = 0.013, H = 0.011, b = foot ? H : 0, t = head ? H : 0, U = y => u0 + (u1 - u0) * Math.min(1, Math.max(0, (y - i * row) / row)), d = c.map(v => v * 0.42), L = y => l0 + (l1 - l0) * (y - a0) / (a1 - a0), R = y => r0 + (r1 - r0) * (y - a0) / (a1 - a0);
  const strip = (y0, y1, o0, o1, col) => g.quad(P(L(y0), y0, o0), P(R(y0), y0, o0), P(R(y1), y1, o1), P(L(y1), y1, o1), [[U(y0), L(y0) + off], [U(y0), R(y0) + off], [U(y1), R(y1) + off], [U(y1), L(y1) + off]], col);
  if (a1 - a0 > b + t + 0.002) { if (b) strip(a0, a0 + b, 0, T, d); strip(a0 + b, a1 - t, T, T, c); if (t) strip(a1 - t, a1, T, 0, d); } else strip(a0, a1, T, T, c);
}
export const rgb = h => { const c = srgb(h); return [c.r, c.g, c.b]; }; export const mul = (c, k) => c.map(v => v * k);

export function buildHouse(out, h, hi) {
    if (h.skip) return;
    const R = rng(hi * 31 + 9), a = h.az * Math.PI / 180, U = [Math.cos(a), Math.sin(a)], D = [Math.sin(a), -Math.cos(a)], y0 = height(h.c[0], h.c[1]) + 0.05;
    const W = (u, y, v) => [h.c[0] + U[0] * u + D[0] * v, y0 + y, -h.c[1] + U[1] * u + D[1] * v];
    const spec = WALL[h.wall], col = rgb(h.wc ?? spec.c), wallName = spec.mat ?? h.wall, wall = out(wallName), trim = out('trim'), tcol = rgb(h.trim ?? '#cccccc'), hw = h.w / 2, hd = h.d / 2, rise = h.ridge - h.eave, mans = h.roof === 'mansard';
    const gy = u => { if (h.shed) return lerp(h.eave, h.ridge, (u + hw) / h.w); if (h.roof === 'hip') return h.eave; const k = 1 - Math.abs(u) / hw; return h.eave + rise * (mans ? (k < 0.32 ? 0.72 * k / 0.32 : 0.72 + 0.28 * (k - 0.32) / 0.68) : k); };

    const faces = [
      { P: (s, y, o) => W(hw - s, y, hd + o), L: h.w, dir: h.az, gable: 1, u: s => hw - s }, { P: (s, y, o) => W(-hw + s, y, -hd - o), L: h.w, dir: h.az + 180, gable: 1, u: s => -hw + s },
      { P: (s, y, o) => W(hw + o, y, -hd + s), L: h.d, dir: h.az + 90, top: gy(hw) }, { P: (s, y, o) => W(-hw - o, y, hd - s), L: h.d, dir: h.az + 270, top: gy(-hw) }];
    for (const f of faces) {
      const wins = h.win.filter(w => Math.abs(((f.dir - { N: 0, E: 90, S: 180, W: 270 }[w.f] + 900) % 360) - 180) < 45).map(w => ({ ...w, x0: w.u - w.w / 2, x1: w.u + w.w / 2, y0: w.y, y1: w.y + w.h })), top = f.gable ? (h.roof === 'hip' ? h.eave : h.ridge) : f.top;
      const low = h.base ?? 0, br = new Set([low, top]); if (f.gable && h.eave < top) br.add(h.eave); if (f.gable && mans) br.add(h.eave + rise * 0.72); for (const w of wins) { br.add(w.y0); br.add(w.y1); } if (spec.row) for (let y = low; y < top; y += spec.row) br.add(+y.toFixed(3));
      const ys = [...br].filter(y => y >= low && y <= top).sort((p, q) => p - q);
      const edge = y => { if (!f.gable || y <= h.eave + 1e-4) return [0, f.L]; if (h.shed) { const k = (y - h.eave) / rise * f.L; return f.u(0) < 0 ? [k, f.L] : [0, f.L - k]; } let k = (y - h.eave) / rise; if (mans) k = k < 0.72 ? k / 0.72 * 0.32 : 0.32 + (k - 0.72) / 0.28 * 0.68; return [hw * k, f.L - hw * k]; };
      for (let i = 0; i + 1 < ys.length; i++) {
        const a0 = ys[i], a1 = ys[i + 1]; if (a1 - a0 < 0.002) continue; const [l0, r0] = edge(a0 + 1e-5), [l1, r1] = edge(a1 - 1e-5), cut = wins.filter(w => w.y0 < a1 - 0.001 && w.y1 > a0 + 0.001).sort((p, q) => p.x0 - q.x0); let L0 = l0, L1 = l1;
        const gab = h.gable && f.gable && a0 >= h.eave - 0.01, g = gab ? out(h.gable) : wall, lap = spec.row && !gab ? 0.018 : 0, c = mul(gab ? [0.33, 0.24, 0.15] : col, spec.row ? 0.97 + R() * 0.05 : 1);
        const west = h.wallW && Math.abs((f.dir % 360) - 284.5) < 45, tw = spec.timber && out(west ? h.wallW : wallName), ci = spec.timber ? Math.floor((a0 - low) / spec.row + 0.02) : 0, on = y => Math.abs((y - low) / spec.row - Math.round((y - low) / spec.row)) < 0.02;
        const put = (x0, x1, X0, X1) => { if (Math.max(x1 - x0, X1 - X0) < 0.001) return; if (tw) { course(tw, (s, y, o) => f.P(s, y + low, o), x0, x1, X0, X1, a0 - low, a1 - low, ci, spec.row, mul(c, 0.9 + 0.2 * (ci * 0.618 % 1)), on(a0), on(a1)); return; } g.quad(f.P(x0, a0, lap), f.P(x1, a0, lap), f.P(X1, a1, 0), f.P(X0, a1, 0), [[x0, a0], [x1, a0], [X1, a1], [X0, a1]], c); if (lap) g.quad(f.P(x0, a0, 0), f.P(x1, a0, 0), f.P(x1, a0, lap), f.P(x0, a0, lap), undefined, mul(c, 0.35)); };
        for (const w of cut) { put(L0, w.x0, L1, w.x0); L0 = L1 = w.x1; } put(L0, r0, L1, r1);
      }
      const o0 = f.P(0, 0, 0), o1 = f.P(0, 0, 1), nrm = [o1[0] - o0[0], 0, o1[2] - o0[2]];
      if (spec.batten) for (let s = 0.05; s < f.L; s += spec.batten) wall.beam(f.P(s, 0.3, 0.012), f.P(s, h.eave, 0.012), 0.045, 0.024, mul(col, 0.85 + R() * 0.3), nrm);
      for (const w of wins) opening(out, f, w, trim, nrm);
      if (h.wall !== 'brick_light' && h.wall !== 'green_sheet' && h.wall !== 'timber') for (const s of [0.05, f.L - 0.05]) trim.beam(f.P(s, 0, 0.012), f.P(s, f.gable ? h.eave : f.top, 0.012), 0.11, 0.03, tcol, nrm);
      if (h.quoin) { const q = out(h.quoin), c = [0.085, 0.055, 0.045], t = 0.4; for (const e of [0, 1]) for (let y = 0.3; y < h.eave - 0.5; y += 0.78) { const x = e ? f.L - 0.62 : 0, X = x + 0.62; q.quad(f.P(x, y, 0.014), f.P(X, y, 0.014), f.P(X, y + t, 0.014), f.P(x, y + t, 0.014), [[x, y], [X, y], [X, y + t], [x, y + t]], c); q.quad(f.P(x, y + t, 0.014), f.P(X, y + t, 0.014), f.P(X, y + t, 0), f.P(x, y + t, 0), undefined, c); } }
      if (h.meter === f.dir) { const s = f.L - 0.95; trim.beam(f.P(s, 2.75, 0.1), f.P(s, 3.3, 0.1), 0.42, 0.18, [0.55, 0.55, 0.5], nrm); trim.beam(f.P(s, 2.6, 0.19), f.P(s, 2.62, 0.19), 0.1, 0.02, [0.6, 0.25, 0.05], nrm); out('steel').tube([f.P(s, 3.3, 0.05), f.P(s - 0.05, 4.2, 0.05), f.P(s - 0.3, 5.4, 0.05)], 0.018, 6, [0.03, 0.03, 0.03]); }
    }
    if (h.logs) { const g = out('logs'), c = [0.13, 0.095, 0.07]; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let y = 0.3; y < h.eave - 0.1; y += 0.24) { g.tube([W(i * (hw - 0.1), y, j * (hd - 0.1)), W(i * (hw + 0.27), y, j * (hd - 0.1))], 0.115, 9, c); g.tube([W(i * (hw - 0.1), y + 0.12, j * (hd - 0.1)), W(i * (hw - 0.1), y + 0.12, j * (hd + 0.27))], 0.115, 9, c); } }
    if (h.roofless) return;
    roof(h, W, out, tcol, R);
    if (h.gutter) { const g = out('steel'), o = h.over ?? 0.4, y = h.eave - o * rise / hw - 0.06; for (const q of [1, -1]) { const u = q * (hw + o + 0.07), k = q * (hw + 0.07); g.tube([W(u, y, hd + o), W(u, y - 0.03, -hd - o)], 0.062, 10, tcol); for (const e of [1, -1]) { const v = e * (hd - 0.12); g.tube([W(u, y - 0.03, v), W(u, y - 0.16, v), W(k, y - 0.5, v), W(k, 0.3, v), W(k + q * 0.12, 0.2, v)], 0.045, 10, tcol); } } }
    if (h.chimney) { const { u, v, h: ch } = h.chimney, y = gy(u), k = mul(rgb(h.rc), 0.7); trim.beam(W(u, y - 0.4, v), W(u, y + ch, v), 0.5, 0.5, k); trim.beam(W(u, y + ch, v), W(u, y + ch + 0.07, v), 0.7, 0.7, k); trim.beam(W(u, y + ch + 0.22, v), W(u, y + ch + 0.26, v), 0.78, 0.78, k); for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) trim.beam(W(u + i * 0.25, y + ch, v + j * 0.25), W(u + i * 0.25, y + ch + 0.24, v + j * 0.25), 0.03, 0.03, k); }
    if (h.porch) { const o = h.porch; roof({ ...h, eave: o.eave, ridge: o.ridge, w: o.w, d: o.d, over: 0.3 }, (u, y, v) => W(u + o.u, y, v + hd + o.d / 2), out, tcol, R); for (const u of [-o.w / 2 + 0.1, o.w / 2 - 0.1]) trim.beam(W(u + o.u, 0, hd + o.d - 0.15), W(u + o.u, o.eave, hd + o.d - 0.15), 0.14, 0.14, tcol); }
}
export function opening(out, f, w, trim, n) {
  const D = 0.13, q = f.P, { x0, x1, y0, y1 } = w, tc = rgb(w.trim ?? '#e8e8e4'), rv = [0.55, 0.54, 0.5], fr = [0.78, 0.79, 0.77], F = 0.06, o = -D + 0.035;
  trim.quad(q(x0, y0, 0), q(x1, y0, 0), q(x1, y0, -D), q(x0, y0, -D), undefined, rv); trim.quad(q(x0, y1, -D), q(x1, y1, -D), q(x1, y1, 0), q(x0, y1, 0), undefined, mul(rv, 0.6)); trim.quad(q(x0, y0, 0), q(x0, y0, -D), q(x0, y1, -D), q(x0, y1, 0), undefined, rv); trim.quad(q(x1, y0, -D), q(x1, y0, 0), q(x1, y1, 0), q(x1, y1, -D), undefined, rv);
  const bar = (ax, ay, bx, by, s = F) => trim.beam(q(ax, ay, o), q(bx, by, o), s, 0.05, fr, n), m = w.n ?? (w.w > 0.85 ? 2 : 1); bar(x0 + F / 2, y0, x0 + F / 2, y1); bar(x1 - F / 2, y0, x1 - F / 2, y1); bar(x0, y0 + F / 2, x1, y0 + F / 2); bar(x0, y1 - F / 2, x1, y1 - F / 2); for (let i = 1; i < m; i++) bar(lerp(x0, x1, i / m), y0, lerp(x0, x1, i / m), y1, 0.085); if (w.h > 1.95) bar(x0, lerp(y0, y1, 0.72), x1, lerp(y0, y1, 0.72));
  out('glass').quad(q(x0, y0, -D + 0.02), q(x1, y0, -D + 0.02), q(x1, y1, -D + 0.02), q(x0, y1, -D + 0.02)); const c = 0.12 * w.w; for (const [a, b] of [[x0 + F, x0 + F + c], [x1 - F - c, x1 - F]]) out('curtain').quad(q(a, y0 + F, -D + 0.022), q(b, y0 + F, -D + 0.022), q(b, y1 - F, -D + 0.022), q(a, y1 - F, -D + 0.022));
  const T = 0.1, tr = (ax, ay, bx, by) => trim.beam(q(ax, ay, 0.02), q(bx, by, 0.02), T, 0.045, tc, n); tr(x0 - T / 2, y0 - T, x0 - T / 2, y1 + T); tr(x1 + T / 2, y0 - T, x1 + T / 2, y1 + T); tr(x0, y1 + T / 2, x1, y1 + T / 2); tr(x0, y0 - T / 2, x1, y0 - T / 2);
  trim.quad(q(x0 - 0.03, y0 - 0.02, 0.11), q(x1 + 0.03, y0 - 0.02, 0.11), q(x1 + 0.03, y0 + 0.012, -D + 0.05), q(x0 - 0.03, y0 + 0.012, -D + 0.05), undefined, [0.7, 0.7, 0.68]);
}
export function roof(h, W, out, tcol, R) {
  const hw = h.w / 2, hd = h.d / 2, rise = h.ridge - h.eave, o = h.over ?? 0.4, rc = rgb(h.rc), slate = h.roof === 'slate', flat = h.roof === 'flat', g = out(slate ? 'slate' : 'tile'), tr = out('trim'), per = slate ? 0.15 : 0.183, amp = flat ? 0 : slate ? 0.022 : 0.019, step = slate ? 1.6 : h.z && !h.detail ? 1.4 : 0.35,  dS = flat || !h.detail ? 0 : slate ? 0.007 : 0.02, L = 2 * (hd + o);

  const slope = (pt, len, run, inset = 0) => {
    const rows = Math.max(1, Math.ceil(run / step)), cols = flat ? 1 : Math.ceil(len / per) * (h.detail ? 4 : 2), wv = s => amp * (0.5 + 0.5 * Math.cos(s / per * 2 * Math.PI));
    for (let r = 0; r < rows; r++) { const t0 = r * step, t1 = Math.min(run, t0 + step), i0 = inset * t0 / run, i1 = inset * t1 / run, c = mul(rc, 0.94 + R() * 0.1), cl = (s, i) => Math.min(len - i, Math.max(i, s));
      for (let k = 0; k < cols; k++) { const s0 = len * k / cols, s1 = len * (k + 1) / cols; if ((s1 <= i0 || s0 >= len - i0)) continue; const A = pt(cl(s0, i0), t0, wv(s0) + dS), B = pt(cl(s1, i0), t0, wv(s1) + dS), C = pt(cl(s1, i1), t1, wv(s1)), E = pt(cl(s0, i1), t1, wv(s0)); g.quad(A, B, C, E, [[s0, t0], [s1, t0], [s1, t1], [s0, t1]], c); if (dS && h.detail) g.quad(pt(cl(s0, i0), t0, wv(s0) - 0.004), pt(cl(s1, i0), t0, wv(s1) - 0.004), B, A, undefined, mul(c, 0.6)); } }
    tr.quad(pt(0, 0, -0.07), pt(inset, run, -0.07), pt(len - inset, run, -0.07), pt(len, 0, -0.07), [[0, 0], [0, run], [len, run], [len, 0]], h.soffit ?? mul(tcol, 0.75));
  };

  const side = (q, u0, a0, u1, a1, inset = 0) => { const S = Math.hypot(u0 - u1, a1 - a0), cs = (u0 - u1) / S, sn = (a1 - a0) / S; slope((s, t, z) => W(q * (u0 - t * cs + z * sn), a0 + t * sn + z * cs + 0.06, q * (-hd - o + s)), L, S, inset); };
  if (h.shed) { const S = Math.hypot(h.w, rise), cs = h.w / S, sn = rise / S, run = S + 2 * o; slope((s, t, z) => W(-hw - o * cs + t * cs - z * sn, h.eave - o * sn + t * sn + z * cs + 0.09, hd + o - s), L, run); for (const e of [1, -1]) tr.beam(W(-hw - o, h.eave, e * (hd + o)), W(hw + o, h.ridge + 0.03, e * (hd + o)), 0.03, 0.17, tcol); tr.beam(W(hw + o, h.ridge + 0.03, hd + o), W(hw + o, h.ridge + 0.03, -hd - o), 0.03, 0.17, tcol); tr.beam(W(-hw - o, h.eave, hd + o), W(-hw - o, h.eave, -hd - o), 0.03, 0.17, tcol); return; }
  const drop = o * rise / hw;
  if (h.roof === 'hip') {
    const u0 = hw + o, a0 = h.eave - drop, S = Math.hypot(u0, h.ridge - a0), cs = u0 / S, sn = (h.ridge - a0) / S; for (const q of [1, -1]) { side(q, u0, a0, 0, h.ridge, u0); slope((s, t, z) => W(q * (u0 - s), a0 + t * sn + z * cs + 0.06, q * (hd + o - t * cs + z * sn)), 2 * u0, S, u0); }
    for (const q of [1, -1]) { tr.beam(W(q * u0, a0 - 0.05, hd + o), W(q * u0, a0 - 0.05, -hd - o), 0.03, 0.17, tcol); tr.beam(W(u0, a0 - 0.05, q * (hd + o)), W(-u0, a0 - 0.05, q * (hd + o)), 0.03, 0.17, tcol); } g.tube([W(0, h.ridge + 0.08, hd - hw), W(0, h.ridge + 0.08, hw - hd)], 0.09, 10, mul(rc, 0.9)); return;
  }
  const prof = h.roof === 'mansard' ? [[hw + o * 0.4, h.eave - 0.25], [hw * 0.68, h.eave + rise * 0.72], [0, h.ridge]] : [[hw + o, h.eave - drop], [0, h.ridge]];
  for (const q of [1, -1]) for (let i = 0; i + 1 < prof.length; i++) { const [u0, a0] = prof[i], [u1, a1] = prof[i + 1]; side(q, u0, a0, u1, a1); for (const e of [1, -1]) tr.beam(W(q * u0, a0 - 0.05, e * (hd + o)), W(q * u1, a1 - 0.05, e * (hd + o)), 0.03, 0.17, tcol); if (!i) tr.beam(W(q * u0, a0 - 0.05, hd + o), W(q * u0, a0 - 0.05, -hd - o), 0.03, 0.15, tcol); }
  g.tube([W(0, h.ridge + 0.07, hd + o + 0.02), W(0, h.ridge + 0.07, -hd - o - 0.02)], 0.085, 10, mul(rc, 0.9));
}
