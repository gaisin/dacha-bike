import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s / n; }
export function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t, (dx * (py - ay) - dy * (px - ax)) > 0 ? 1 : -1]; }
export function polyDist(px, py, p) { let best = 1e9, side = 1, s = 0, acc = 0; for (let i = 0; i + 1 < p.length; i++) { const [d, t, sd] = segDist(px, py, ...p[i], ...p[i + 1]), L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); if (d < best) { best = d; side = sd; s = acc + t * L; } acc += L; } return [best, side, s]; }
export const srgb = hex => new THREE.Color(hex);

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(p, n, u, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u[0], u[1]); this.c.push(c[0], c[1], c[2]); return this.count - 1; }

  quad(a, b, c, d, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], col = [1, 1, 1], nn = null) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = nn;
    if (!n) { n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); }
    const k = this.count; this.v(a, n, uv[0], col); this.v(b, n, uv[1], col); this.v(c, n, uv[2], col); this.v(d, n, uv[3], col); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, uv, col = [1, 1, 1]) { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); const k = this.count; this.v(a, n, uv[0], col); this.v(b, n, uv[1], col); this.v(c, n, uv[2], col); this.i.push(k, k + 1, k + 2); }

  beam(a, b, w, h, col = [1, 1, 1], up = [0, 1, 0]) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); d.normalize(); let U = V(...up); if (Math.abs(d.dot(U)) > 0.98) U = V(1, 0, 0);
    const R = d.clone().cross(U).normalize(), T = R.clone().cross(d).normalize(), P = (q, r, t) => { const v = q.clone().addScaledVector(R, r * w / 2).addScaledVector(T, t * h / 2); return [v.x, v.y, v.z]; };
    const sides = [[1, -1, 1, 1, h], [1, 1, -1, 1, w], [-1, 1, -1, -1, h], [-1, -1, 1, -1, w]], o = (a[0] * 1.7 + a[1] * 2.3 + a[2]) % 1;
    for (const [r0, t0, r1, t1, s] of sides) this.quad(P(A, r0, t0), P(B, r0, t0), P(B, r1, t1), P(A, r1, t1), [[o, 0], [o, L], [o + s, L], [o + s, 0]], col);
    this.quad(P(A, -1, -1), P(A, 1, -1), P(A, 1, 1), P(A, -1, 1), [[0, 0], [w, 0], [w, h], [0, h]], col); this.quad(P(B, 1, -1), P(B, -1, -1), P(B, -1, 1), P(B, 1, 1), [[0, 0], [w, 0], [w, h], [0, h]], col);
  }
  box(cx, cy, cz, w, h, d, col, yaw = 0) { const s = Math.sin(yaw), c = Math.cos(yaw); this.beam([cx - s * d / 2, cy, cz - c * d / 2], [cx + s * d / 2, cy, cz + c * d / 2], w, h, col); }
  tube(pts, r, seg = 8, col = [1, 1, 1], uvS = 1) {
    const base = this.count; let L = 0;
    for (let i = 0; i < pts.length; i++) {
      const q = V(...pts[i]), a = V(...pts[Math.max(0, i - 1)]), b = V(...pts[Math.min(pts.length - 1, i + 1)]), d = b.sub(a).normalize(), up = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), R = d.clone().cross(up).normalize(), T = R.clone().cross(d), rr = typeof r === 'function' ? r(i / (pts.length - 1)) : r; if (i) L += q.distanceTo(V(...pts[i - 1]));
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, n = R.clone().multiplyScalar(Math.cos(a)).addScaledVector(T, Math.sin(a)); this.v([q.x + n.x * rr, q.y + n.y * rr, q.z + n.z * rr], [n.x, n.y, n.z], [k / seg * uvS, L], col); }
    }
    const w = seg + 1; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < seg; k++) { const a = base + i * w + k; this.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  }
  add(g) { const b = this.count; for (const k of ['p', 'n', 'u', 'c']) for (const x of g[k]) this[k].push(x); for (const x of g.i) this.i.push(x + b); }
  build(extra = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : this.i);
    if (this.pn) { while (this.pn.length < this.count * 2) this.pn.push(0, 0); g.setAttribute('pn', new THREE.Float32BufferAttribute(this.pn, 2)); } for (const k in extra) g.setAttribute(k, extra[k]); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
