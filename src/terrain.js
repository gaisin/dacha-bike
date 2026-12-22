import { ROADS, PADS, FENCES, JUNCTIONS, inPlot } from './layout.js';
import { BOX } from './area.js';
import { clamp, lerp, smooth, noise, fbm, polyDist } from './lib.js';
export { BOX };
export const STEP = 0.5, NX = BOX.w / STEP + 1, NY = BOX.h / STEP + 1;
export const F = { road: new Float32Array(NX * NY), lat: new Float32Array(NX * NY), mid: new Float32Array(NX * NY), loose: new Float32Array(NX * NY), fence: new Float32Array(NX * NY), dry: new Float32Array(NX * NY), along: new Float32Array(NX * NY), mound: new Float32Array(NX * NY), coarse: new Float32Array(NX * NY) };
const FR = FENCES.find(f => f.id === 'ne2-front').p, FS = [...FENCES.find(f => f.id === 'ne2-street').p];

for (const r of [...ROADS, ...FENCES]) { const x = r.p.map(p => p[0]), y = r.p.map(p => p[1]); r.bb = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; }
let cell = '', kept = new Map();
function near(e, n, list, pad) { const c = `${e >> 3},${n >> 3}`; if (c !== cell) { cell = c; kept = new Map(); } let l = kept.get(list); if (!l) { const x = (e >> 3) * 8, y = (n >> 3) * 8; kept.set(list, l = list.filter(({ bb: b }) => b[0] - pad < x + 8 && b[1] + pad > x && b[2] - pad < y + 8 && b[3] + pad > y)); } return l; }
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const e = BOX.e0 + i * STEP, n = BOX.n0 + j * STEP, k = j * NX + i; let rd = 50, lat = 9, mid = 9, along = 0;
  for (const r of near(e, n, ROADS, 54)) { const [d, side, s] = polyDist(e, n, r.p), q = d - r.half; if (q < rd) { rd = q; lat = d * side; along = s; } if (r.twin && !JUNCTIONS.some(c => Math.hypot(e - c[0], n - c[1]) < 5)) mid = Math.min(mid, Math.max(d - 0.42, 5.2 - Math.hypot(e, n))); }
  let ls = 9; for (const p of PADS) { if (Math.abs(e - p.c[0]) > 24 || Math.abs(n - p.c[1]) > 24 || (p.box && Math.hypot(e - p.c[0], n - p.c[1]) > 16)) continue; const a = p.az * Math.PI / 180, x = e - p.c[0], y = n - p.c[1], u = (x * Math.sin(a) + y * Math.cos(a)) / p.r[1], v = (x * Math.cos(a) - y * Math.sin(a)) / p.r[0], q = p.box ? Math.max((Math.abs(u) - 1) * p.r[1], (Math.abs(v) - 1) * p.r[0]) : (Math.hypot(u, v) - 1) * Math.min(...p.r); if (p.k === 'road') rd = Math.min(rd, q); else if (p.k === 'grass') rd = Math.max(rd, Math.min(3, -q)); else ls = Math.min(ls, q); }
  let fd = 9; for (const f of near(e, n, FENCES, 9)) { const [d] = polyDist(e, n, f.p); fd = Math.min(fd, d); }
  F.road[k] = rd; F.lat[k] = lat; F.mid[k] = mid; F.loose[k] = ls; F.fence[k] = fd; F.along[k] = along;
  F.dry[k] = clamp(smooth(94, 104, n - Math.max(0, -(e - 24)) * 0.1) * 0.75 + smooth(118, 126, n + e * 0.12) * 0.5, 0, 1);
  const m = 0.45 * (1 - smooth(0.6, 7.5, polyDist(e, n, FR)[0])) * smooth(25.5, 31, e) * smooth(86, 93, n), m2 = 0.16 * (1 - smooth(0.3, 2.2, polyDist(e, n, FS)[0])); F.mound[k] = Math.max(m, m2);

  if (rd < 1) { const al = Math.abs(lat), g = x => Math.exp(-x * x), run = smooth(0.42, 0.7, noise(along * 0.09, 3.3 + (lat > 0 ? 9 : 0))); F.coarse[k] = clamp((g((rd + 0.45) / 0.42) * run * 1.1 + g(lat / 0.42) * smooth(0.45, 0.75, noise(along * 0.13, 21)) * 0.55 + smooth(0.62, 0.8, noise(e * 0.33 + 5, n * 0.33 + 5)) * 0.8) * (1 - 0.8 * g((al - 0.9) / 0.3)) * (inPlot(e, n) ? 0.3 : 1), 0, 1); }
}
export function field(a, e, n) { const u = clamp((e - BOX.e0) / STEP, 0, NX - 1.001), v = clamp((n - BOX.n0) / STEP, 0, NY - 1.001), i = u | 0, j = v | 0, x = u - i, y = v - j, k = j * NX + i; return lerp(lerp(a[k], a[k + 1], x), lerp(a[k + NX], a[k + NX + 1], x), y); }

export const midAt = (e, n) => { const m = field(F.mid, e, n); return m < 2.5 ? Math.max(Math.abs(field(F.lat, e, n)) - 0.36, 5.2 - Math.hypot(e, n)) : m; };
const far = (e, n) => { const d = n - 122 + e * 0.13; return (d > 0 ? 0.027 * d * smooth(0, 30, d) : 0) + (fbm(e * 0.012, n * 0.012, 3) - 0.5) * smooth(20, 120, Math.max(d, -240 - n)) * 5; };
export const inBox = (e, n) => e > BOX.e0 + 1 && e < BOX.e0 + BOX.w - 1 && n > BOX.n0 + 1 && n < BOX.n0 + BOX.h - 1;
export function height(e, n) {
  let h = far(e, n); if (!inBox(e, n)) return h + 0.05;
  if (n < -150 && inPlot(e, n)) return h + 0.05 + (fbm(e * 1.3, n * 1.3, 2) - 0.5) * 0.03;
  const rd = field(F.road, e, n), lat = field(F.lat, e, n), mid = midAt(e, n), big = fbm(e * 0.16, n * 0.16, 3) - 0.5, sm = fbm(e * 1.1 + 40, n * 1.1, 3) - 0.5;
  const inside = 1 - smooth(-0.5, 0.35, rd), wear = (0.55 + 0.9 * noise(e * 0.13 + 7, n * 0.13)) * smooth(4.5, 10, Math.hypot(e, n)) * (1 - 0.75 * smooth(14, 6, Math.hypot(e - 26, n - 102))), tr = Math.abs(lat), twin = mid < 3 && rd < 1;
  const g = x => Math.exp(-x * x);
  h += inside * (big * 0.035 + sm * 0.009 - (twin ? 0.065 : 0.045) * wear * g((tr - (twin ? 0.95 : 0.85)) / (twin ? 0.42 : 0.34)) + (twin ? 0.05 * (1 - smooth(-0.1, 0.35, mid)) : 0.02 * g(lat / 0.5)));
  h += inside * 0.022 * field(F.coarse, e, n) * (0.4 + noise(e * 3.1, n * 3.1)); const pit = noise(e * 0.9 + 3, n * 0.55 + 11); h -= inside * 0.012 * smooth(0.75, 1, pit);
  h += (1 - inside) * (0.05 + big * 0.16 + sm * 0.07 + 0.07 * g((rd - 0.55) / 0.5)) * smooth(0.0, 0.6, rd + 0.4);
  const ls = field(F.loose, e, n); h += 0.05 * (1 - smooth(-0.6, 0.3, ls)) * (0.5 + noise(e * 2.1, n * 2.1));
  return h + field(F.mound, e, n);
}
