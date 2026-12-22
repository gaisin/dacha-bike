import { srgb, rng, lerp, noise } from './lib.js';
import { height, field, F } from './terrain.js';

const PITCH = 0.115, PROF = [[0, 0], [0.034, 0], [0.047, 0.013], [0.102, 0.013], [0.115, 0]], SHEET = PITCH * 10;

export function buildFence(out, f, fi) {
  const sheet = out('sheet'), steel = out('steel'), rust = out('rust'), strip = out('strip'), brick = out('brick_light'), old = out('wood_old'), pn = sheet.pn ??= [];
    const R = rng(fi * 97 + 5), base = srgb(f.c), inn = f.cin && srgb(f.cin), cp = f.cp && (q => [q.r, q.g, q.b])(srgb(f.cp)); let run = 0;
    for (let s = 0; s + 1 < f.p.length; s++) {
      const a = f.p[s], b = f.p[s + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], yb = f.base ?? 0;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, front = f.front ?? (field(F.road, mx + n[0], my + n[1]) < field(F.road, mx - n[0], my - n[1]) ? 1 : -1);
      const P = (t, o, y) => [a[0] + d[0] * t + n[0] * o * front, y, -(a[1] + d[1] * t + n[1] * o * front)], G = t => height(a[0] + d[0] * t, a[1] + d[1] * t);
      if (f.base) for (let t = 0; t < L; t += 2.5) {
        const e = Math.min(L, t + 2.5), w = 0.24, br = f.baseKind === 'brick', g = br ? brick : strip, c = br ? [0.42, 0.38, 0.33] : [0.42, 0.39, 0.34], y0 = G(t), y1 = G(e), j = 0.012 * (R() - 0.5), uv = [[run + t, 0], [run + e, 0], [run + e, yb + 0.2], [run + t, yb + 0.2]];
        for (const o of [-w / 2 + j, w / 2 + j]) g.quad(P(t, o, y0 - 0.2), P(e, o, y1 - 0.2), P(e, o, y1 + yb), P(t, o, y0 + yb), uv, c, norm(P, Math.sign(o)));
        g.quad(P(t, -w / 2, y0 + yb), P(e, -w / 2, y1 + yb), P(e, w / 2, y1 + yb), P(t, w / 2, y0 + yb), [[run + t, 0], [run + e, 0], [run + e, w], [run + t, w]], c, [0, 1, 0]);
      }
      if (f.kind === 'boards') { boards(f, P, G, L, R, old, base); run += L; continue; }
      if (f.kind === 'mesh') { mesh(P, G, L, f.h, out('chain'), steel, base); run += L; continue; }
      if (f.kind === 'forged') { forged(P, G, L, steel, base); run += L; continue; }
      const gate = f.kind === 'gate', wob = f.wob ?? 0.3, leaves = gate ? (f.plain ? 1 : f.wide ? 2 : 3) : 0, sheets = Math.max(1, Math.round(L / SHEET)), sw = L / sheets;
      for (let k = 0; k < sheets; k++) {
        const t0 = k * sw, g0 = G(t0), g1 = G(t0 + sw), tilt = (R() - 0.5) * 0.016 * wob, dh = (R() - 0.5) * 0.05 * wob + (R() < 0.06 * wob ? -0.09 : 0), off = (R() - 0.5) * 0.02 * wob, lean = (R() - 0.5) * 0.035 * wob, belly = (R() - 0.5) * 0.035 * wob, gap = gate ? 0.09 : f.base ? 0.004 : 0.02 + R() * 0.06 * wob, H = f.h + dh;
        const fade = (f.fade ?? 0) * (0.6 + 0.8 * noise(run * 0.3 + k * 0.37, fi)), odd = !gate && R() < 0.05 * wob ? 0.22 : 0, m = 0.93 + R() * 0.14, col = [base.r, base.g, base.b].map((v, i) => lerp(v, [0.22, 0.34, 0.26][i], fade * 0.6 + odd * 0.4) * m), skins = [[0, col]]; if (inn) skins.push([-0.006, [inn.r * m, inn.g * m, inn.b * m]]);
        const np = Math.round(sw / PITCH), sx = sw / (np * PITCH), hv = v => gap + (H - gap) * v;
        const pp = (x, z, v) => { const h = hv(v); return P(t0 + x + tilt * (h - 0.2), z + off + lean * (v - 0.3) + belly * Math.sin(v * 3.14) * Math.sin(x / sw * 3.14) + 0.012 * Math.sin(k * 2.4), lerp(g0, g1, x / sw) + yb + h + x * tilt); };
        for (const [dz, col] of skins) for (let p = 0; p < np; p++) for (let q = 0; q < 4; q++) {
          const [x0, z0] = PROF[q], [x1, z1] = PROF[q + 1], X0 = (p * PITCH + x0) * sx, X1 = (p * PITCH + x1) * sx + (inn && !dz && p === np - 1 && q === 3 && k < sheets - 1 ? 0.03 : 0); 
          for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) { const A = pp(X0, z0 + dz, v0), B = pp(X1, z1 + dz, v0), C = pp(X1, z1 + dz, v1), D = pp(X0, z0 + dz, v1), u = [[run + t0 + X0, hv(v0)], [run + t0 + X1, hv(v0)], [run + t0 + X1, hv(v1)], [run + t0 + X0, hv(v1)]]; while (pn.length < sheet.count * 2) pn.push(0, 0); front > 0 ? sheet.quad(B, A, D, C, [u[1], u[0], u[3], u[2]], col) : sheet.quad(A, B, C, D, u, col); for (let z = 0; z < 4; z++) pn.push(n[0] * front, -n[1] * front); }
        }
      }
      if (!gate) for (let t = 0; t < L - 0.1; t += 2.5) { const e = Math.min(L, t + 2.5), g = G(t); for (const y of [0.42, Math.min(1.55, f.h - 0.3)]) rust.beam(P(t, -0.045, g + yb + y), P(e, -0.045, G(e) + yb + y), 0.04, 0.04, cp ?? [0.12, 0.09, 0.07]); rust.beam(P(t, -0.08, g - 0.3), P(t, -0.08, g + yb + f.h - 0.06), 0.06, 0.06, cp ?? [0.11, 0.08, 0.065]); }
      else {
        const c = [base.r * 0.8, base.g * 0.8, base.b * 0.8], y0 = 0.07, y1 = f.h + 0.015, fr = (t, u, y, v) => steel.beam(P(t, 0.03, G(t) + y), P(u, 0.03, G(u) + v), 0.045, 0.045, c);
        for (let k = 0; k < leaves; k++) { const t0 = k * L / leaves + 0.012, t1 = (k + 1) * L / leaves - 0.012; fr(t0, t1, y1, y1); fr(t0, t1, y0, y0); fr(t0, t0, y0, y1); fr(t1, t1, y0, y1); }
        for (const t of [-0.06, L + 0.06]) { const g = G(t), i = t < 0 ? 0.05 : -0.05; steel.beam(P(t, 0, g - 0.3), P(t, 0, g + f.h + 0.08), 0.085, 0.085, c.map(v => v * 0.9)); for (const y of [0.4, f.h - 0.35]) steel.tube([P(t + i, 0.05, g + y), P(t + i, 0.05, g + y + 0.14)], 0.014, 6, [0.09, 0.09, 0.09]); }
        const h = L / leaves, g = G(h); steel.beam(P(h - 0.09, 0.06, g + 0.95), P(h - 0.09, 0.06, g + 1.1), 0.03, 0.05, [0.10, 0.10, 0.10]); steel.tube([P(h - 0.09, 0.06, g + 1.05), P(h - 0.09, 0.1, g + 1.05), P(h - 0.2, 0.1, g + 1.05)], 0.009, 6, [0.3, 0.3, 0.3]);
      }
      if (f.rails) for (const [y, o, c] of [[0.10, 0.22, [0.36, 0.35, 0.33]], [0.24, 0.16, [0.33, 0.32, 0.31]], [0.05, 0.34, [0.29, 0.27, 0.25]]]) for (let t = 0.2 + o; t < L - 0.6; t += 4) { const e = Math.min(L - 0.4, t + 3.9); old.beam(P(t, o, G(t) + y), P(e, o + 0.02, G(e) + y + 0.015), 0.035, 0.105, c); }
      const post = (t, o) => { const g = G(t); rust.beam(P(t, o, g - 0.3), P(t + 0.02, o + 0.03, g + f.h + 0.12), 0.07, 0.07, [0.10, 0.062, 0.045]); };
      if (f.post0) post(0, 0.05); if (f.post1) post(L, 0.05); if (f.old) for (let t = 1.2; t < L; t += 2.4) post(t, 0.045);
      run += L;
    }
}
const norm = (P, s) => { const a = P(0, 0, 0), b = P(0, 1, 0); return [(b[0] - a[0]) * s, 0, (b[2] - a[2]) * s]; };
function boards(f, P, G, L, R, g, base) {
  const a = P(0, 0, 0), b = P(1, 0, 0), dir = [b[0] - a[0], 0, b[2] - a[2]];
  for (let t = 0; t < L;) { const w = 0.09 + R() * 0.055, h = f.h + (R() - 0.5) * 0.12, y = G(t), m = 0.6 + R() * 0.7, c = [base.r * m, base.g * m * (0.96 + R() * 0.06), base.b * m], k = (R() - 0.5) * 0.03, o = 0.02 + (R() - 0.5) * 0.02; g.beam(P(t + w / 2, o, y + 0.06), P(t + w / 2 + k, o + (R() - 0.5) * 0.03, y + h), 0.02, w, c, dir); t += w + 0.012 + R() * 0.022; }
  for (let t = 0; t < L - 0.2; t += 2.5) { const e = Math.min(L, t + 2.5); for (const y of [0.45, f.h - 0.35]) g.beam(P(t, -0.04, G(t) + y), P(e, -0.04, G(e) + y), 0.045, 0.09, [0.09, 0.08, 0.07]); g.beam(P(t, -0.1, G(t) - 0.2), P(t, -0.1, G(t) + f.h), 0.1, 0.1, [0.1, 0.085, 0.07]); }
}
function mesh(P, G, L, h, g, steel, col) {
  const c = [col.r, col.g, col.b], k = Math.max(1, Math.round(L / 2.4)), w = L / k; for (let i = 0; i <= k; i++) steel.tube([P(i * w, 0, G(i * w) - 0.2), P(i * w, 0, G(i * w) + h + 0.12)], 0.028, 7, c);
  for (let i = 0; i < k; i++) { const a = i * w, b = a + w, m = a + w / 2; for (const [p, q, d0, d1] of [[a, m, 0, 0.04], [m, b, 0.04, 0]]) g.quad(P(p, 0.03, G(p) + 0.04), P(q, 0.03, G(q) + 0.04), P(q, 0.03, G(q) + h - d1), P(p, 0.03, G(p) + h - d0), [[p, 0], [q, 0], [q, h], [p, h]], [0.2, 0.15, 0.12]); steel.tube([P(a, 0.03, G(a) + h), P(m, 0.03, G(m) + h - 0.04), P(b, 0.03, G(b) + h)], 0.004, 4, [0.16, 0.1, 0.07]); }
}
function forged(P, G, L, g, col) {
  const c = [col.r, col.g, col.b], k = Math.max(1, Math.round(L / 1.9)), w = L / k; for (let i = 0; i <= k; i++) g.tube([P(i * w, 0, G(i * w) - 0.2), P(i * w, 0, G(i * w) + 1.5)], 0.03, 8, c);
  for (let i = 0; i < k; i++) { const t0 = i * w, y = G(t0), arc = q => P(t0 + w * q, 0, y + 0.95 + 0.28 * Math.sin(q * Math.PI)); g.tube([P(t0, 0, y + 0.18), P(t0 + w, 0, G(t0 + w) + 0.18)], 0.012, 6, c); g.tube([...Array(11).keys()].map(q => arc(q / 10)), 0.012, 6, c); for (let q = 1; q < 10; q++) g.tube([P(t0 + w / 2, 0, y + 0.18), arc(q / 10)], 0.007, 5, c); }
}
