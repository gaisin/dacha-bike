import { srgb, lerp } from './lib.js';
import { height } from './terrain.js';
import { WALL, rgb, mul } from './house.js';

const IN = 0.14, TONE = { brick_light: 0.8, wood_brown: 0.92, plaster: 0.94, siding: 0.96, blue_boards: 0.95, wood_old: 1, timber: 0.9, green_sheet: 0.95 }, DUST = [0.2, 0.17, 0.13], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

export function farFence(g, f) {
  if (f.kind === 'mesh' || f.kind === 'forged') return;
  const c0 = srgb(f.c), k = f.kind === 'boards' ? 0.8 : 0.95, c = [c0.r * k, c0.g * k, c0.b * k], low = mix(c, DUST, 0.35), yb = f.base ?? 0;
  for (let s = 0; s + 1 < f.p.length; s++) {
    const [a, b] = [f.p[s], f.p[s + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.4)), P = (t, y) => { const e = lerp(a[0], b[0], t), q = lerp(a[1], b[1], t); return [e, height(e, q) + y, -q]; };
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, w = 0.92 + 0.16 * ((i * 0.618 + a[0]) % 1 + 1) % 1; g.quad(P(t0, -0.02), P(t1, -0.02), P(t1, 0.45), P(t0, 0.45), undefined, yb ? [0.36, 0.33, 0.29] : low); g.quad(P(t0, 0.45), P(t1, 0.45), P(t1, f.h + yb), P(t0, f.h + yb), undefined, mul(c, w)); }
  }
}
export function farHouse(g, h) {
  const a = h.az * Math.PI / 180, U = [Math.cos(a), Math.sin(a)], D = [Math.sin(a), -Math.cos(a)], y0 = height(h.c[0], h.c[1]) + 0.05, W = (u, y, v) => [h.c[0] + U[0] * u + D[0] * v, y0 + y, -h.c[1] + U[1] * u + D[1] * v];
  const spec = WALL[h.wall] ?? {}, wc = mul(rgb(h.wc ?? spec.c ?? '#c9c4b9'), TONE[h.wall] ?? 1), hw = h.w / 2, hd = h.d / 2, x = hw - IN, z = hd - IN, o = h.over ?? 0.4, rise = h.ridge - h.eave, rc = mul(rgb(h.rc), 0.97), gab = h.gable ? [0.33, 0.24, 0.15] : wc, R1 = h.eave + rise * 0.72;
  const wall = (p, q, y1, y2 = y1) => g.quad(W(p[0], -0.3, p[1]), W(q[0], -0.3, q[1]), W(q[0], y2, q[1]), W(p[0], y1, p[1]), undefined, wc), yS = u => lerp(h.eave, h.ridge, (u + hw) / h.w);
  if (h.shed) { wall([x, z], [x, -z], yS(x)); wall([-x, -z], [-x, z], yS(-x)); wall([-x, z], [x, z], yS(-x), yS(x)); wall([x, -z], [-x, -z], yS(x), yS(-x)); }
  else { wall([x, z], [x, -z], h.eave); wall([-x, -z], [-x, z], h.eave); wall([-x, z], [x, z], h.eave); wall([x, -z], [-x, -z], h.eave); }
  const quad = (p, q, r, s, c = rc) => g.quad(W(...p), W(...q), W(...r), W(...s), undefined, c), E = 0.05;
  if (h.shed) { const s = rise / h.w; quad([-hw - o, h.eave - o * s + E, hd + o], [hw + o, h.ridge + o * s + E, hd + o], [hw + o, h.ridge + o * s + E, -hd - o], [-hw - o, h.eave - o * s + E, -hd - o]); }
  else if (h.roof === 'hip') { const u = hw + o, e = h.eave - o * rise / hw + E, k = Math.max(0, hd + o - u), r = h.ridge + E; for (const q of [1, -1]) { quad([q * u, e, -q * (hd + o)], [q * u, e, q * (hd + o)], [0, r, q * k], [0, r, -q * k]); g.tri(W(-q * u, e, q * (hd + o)), W(q * u, e, q * (hd + o)), W(0, r, q * k), [[0, 0], [1, 0], [0.5, 1]], mul(rc, 0.97)); } }
  else {
    const pr = h.roof === 'mansard' ? [[hw + o * 0.4, h.eave - 0.25], [hw * 0.68, R1], [0, h.ridge]] : [[hw + o, h.eave - o * rise / hw], [0, h.ridge]], v = hd + o;
    for (const q of [1, -1]) for (let i = 0; i + 1 < pr.length; i++) quad([q * pr[i][0], pr[i][1] + E, -q * v], [q * pr[i][0], pr[i][1] + E, q * v], [q * pr[i + 1][0], pr[i + 1][1] + E, q * v], [q * pr[i + 1][0], pr[i + 1][1] + E, -q * v]);
    for (const q of [1, -1]) { if (h.roof === 'mansard') { g.quad(W(-q * x, h.eave, q * z), W(q * x, h.eave, q * z), W(q * x * 0.68, R1, q * z), W(-q * x * 0.68, R1, q * z), undefined, gab); g.tri(W(-q * x * 0.68, R1, q * z), W(q * x * 0.68, R1, q * z), W(0, h.ridge - 0.05, q * z), [[0, 0], [1, 0], [0.5, 1]], gab); } else g.tri(W(-q * x, h.eave, q * z), W(q * x, h.eave, q * z), W(0, h.ridge - 0.05, q * z), [[0, 0], [1, 0], [0.5, 1]], gab); }
  }

  const faces = [{ P: (s, y, q) => W(hw - s, y, z + q), dir: h.az }, { P: (s, y, q) => W(-hw + s, y, -z - q), dir: h.az + 180 }, { P: (s, y, q) => W(x + q, y, -hd + s), dir: h.az + 90 }, { P: (s, y, q) => W(-x - q, y, hd - s), dir: h.az + 270 }];
  for (const f of faces) for (const w of h.win ?? []) { if (Math.abs(((f.dir - { N: 0, E: 90, S: 180, W: 270 }[w.f] + 900) % 360) - 180) >= 45) continue; const q = (d, k, c) => g.quad(f.P(w.u - w.w / 2 - d, w.y - d, k), f.P(w.u + w.w / 2 + d, w.y - d, k), f.P(w.u + w.w / 2 + d, w.y + w.h + d, k), f.P(w.u - w.w / 2 - d, w.y + w.h + d, k), undefined, c); q(0.1, 0.03, rgb(w.trim ?? '#e8e8e4')); q(-0.05, 0.06, [0.05, 0.06, 0.07]); }
  if (h.chimney) { const { u, v, h: ch } = h.chimney, y = h.eave + rise * (1 - Math.abs(u) / hw); g.beam(W(u, y - 0.4, v), W(u, y + ch, v), 0.5, 0.5, mul(rc, 0.7)); }
  if (h.porch) { const q = h.porch; for (const s of [1, -1]) quad([q.u + s * (q.w / 2 + 0.3), q.eave, hd + (s > 0 ? 0 : q.d + 0.3)], [q.u + s * (q.w / 2 + 0.3), q.eave, hd + (s > 0 ? q.d + 0.3 : 0)], [q.u, q.ridge, hd + (s > 0 ? q.d + 0.3 : 0)], [q.u, q.ridge, hd + (s > 0 ? 0 : q.d + 0.3)]); }
}

export function greenhouse(g, t, ribs) {
  const a = t.az * Math.PI / 180, U = [Math.cos(a), Math.sin(a)], D = [Math.sin(a), -Math.cos(a)], y0 = height(...t.c), W = (u, y, v) => [t.c[0] + U[0] * u + D[0] * v, y0 + y, -t.c[1] + U[1] * u + D[1] * v], hw = t.w / 2, hd = t.d / 2, H = Math.min(2.2, 1.2 + t.w * 0.35), arc = t.k === 'arc', n = arc ? (ribs ? 12 : 6) : 4, c = [0.50, 0.55, 0.54], fr = [0.2, 0.21, 0.21];
  const pt = arc ? k => { const q = Math.PI * k / n; return [-Math.cos(q) * hw, Math.sin(q) ** 0.8 * H]; } : k => [[-hw, 0], [-hw, 1.5], [0, H + 0.2], [hw, 1.5], [hw, 0]][k];
  for (let k = 0; k < n; k++) { const [u0, h0] = pt(k), [u1, h1] = pt(k + 1); g.quad(W(u0, h0, hd), W(u0, h0, -hd), W(u1, h1, -hd), W(u1, h1, hd), undefined, mul(c, 0.94 + 0.1 * (k % 2))); for (const q of [1, -1]) g.tri(W(-q * u0, h0, q * hd), W(-q * u1, h1, q * hd), W(0, 0, q * hd), [[0, 0], [1, 0], [0, 1]], mul(c, 0.9)); if (ribs) for (let i = 0; i <= Math.round(t.d / 1); i++) { const v = hd - t.d * i / Math.round(t.d / 1); g.beam(W(u0 * 1.01, h0 + 0.01, v), W(u1 * 1.01, h1 + 0.01, v), 0.03, 0.03, fr); } }
  if (ribs) for (const q of [1, -1]) { const e = q * (hd + 0.015); for (const u of [-0.42, 0.42]) g.beam(W(u, 0, e), W(u, 1.8, e), 0.04, 0.04, fr); g.beam(W(-0.42, 1.8, e), W(0.42, 1.8, e), 0.04, 0.04, fr); }
}

export function bed(g, b, flat) {
  const a = b.az * Math.PI / 180, U = [Math.cos(a), Math.sin(a)], D = [Math.sin(a), -Math.cos(a)], P = (u, y, v) => { const e = b.c[0] + U[0] * u + D[0] * v, z = -b.c[1] + U[1] * u + D[1] * v; return [e, height(e, -z) + y, z]; }, n = flat ? 1 : Math.max(1, Math.round(b.w / 0.75)), w = b.w / n, m = Math.max(1, Math.round(b.d / (flat ? 8 : 2)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v0 = -b.d / 2 + b.d * j / m, v1 = -b.d / 2 + b.d * (j + 1) / m, u = -b.w / 2 + w * i, pr = flat ? [[0, 0.04], [w, 0.04]] : [[0, 0.02], [w * 0.28, 0.16], [w * 0.72, 0.16], [w, 0.02]]; for (let k = 0; k + 1 < pr.length; k++) { const c = [0.045, 0.035, 0.027].map(q => q * (0.8 + 0.5 * ((i * 0.37 + j * 0.61) % 1))); g.quad(P(u + pr[k][0], pr[k][1], v1), P(u + pr[k + 1][0], pr[k + 1][1], v1), P(u + pr[k + 1][0], pr[k + 1][1], v0), P(u + pr[k][0], pr[k][1], v0), [[u, v1], [u + w / 3, v1], [u + w / 3, v0], [u, v0]], c); } }
}
