import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TREES, FENCES, HOUSES, BEDS_S, BUSHES, BORDER, FAR_ROADS, st, toSt, pl, toPl, inPlot } from './layout.js';
import { CHUNK } from './area.js';
import { yardPlants, yardBare } from './yard.js';
import { Geo, V, segDist, rng, clamp, lerp, smooth, noise, hash2, fbm, polyDist } from './lib.js';
import { BOX, F, NX, NY, STEP, field, midAt, height, inBox } from './terrain.js';
import { patch } from './gfx.js';
import { bakeBoughs, LEAFY, NEEDLE } from './bough.js';

const WIND = k => `{ vec3 ip_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float hh_=max(position.y,0.), g_=.6+.4*sin(uTime*.37+ip_.x*.05), w_=(sin(uTime*1.3+ip_.x*.6+ip_.z*.8)+.45*sin(uTime*3.7+ip_.x*2.1+position.x*5.+position.y*3.))*g_; transformed.x+=w_*hh_*hh_*${k}; transformed.z+=w_*.6*hh_*hh_*${k}; }`;
const TREEWIND = `{ vec3 ip_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float g_=.55+.45*sin(uTime*.31+ip_.x*.07); transformed.x+=sin(uTime*.9+ip_.x)*position.y*position.y*.00045*g_; transformed+=vec3(sin(uTime*2.6+position.y*5.+position.x*4.),sin(uTime*3.1+position.x*6.),sin(uTime*2.2+position.z*5.))*.011*g_*color.g; }`;

function leafMat(tex, ntex, { tree = 0, wind = 0.05, thin = 1, up = 0.35, rough = 0.62, cut = 0.45, gain = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, normalMap: ntex ?? null, alphaTest: cut, alphaToCoverage: true, side: THREE.DoubleSide, roughness: rough, vertexColors: !!tree, envMapIntensity: 0.85 });
  return patch(m, {
    defines: { LEAF: 1, SOFT_ENV: 1, LITK: tree ? '1.15' : '1.35' }, vert: 'varying float vHt; varying vec3 vLf;', begin: tree ? `vHt=1.; vLf=color; ${TREEWIND}` : `vHt=position.y; vLf=vec3(1.); ${WIND(wind)}`,
    frag: `varying float vHt; varying vec3 vLf; float leafAO, leafThin;`,
    color: tree ? `{ vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP))); diffuseColor.a*=smoothstep(.10,.42,abs(dot(fn_,normalize(cameraPosition-vWP)))); } /* ветвь, видная с ребра, гаснет: иначе она читается плоским мазком */ leafAO=vLf.r; leafThin=${thin.toFixed(2)}*smoothstep(.25,.9,vLf.r); diffuseColor.rgb=texture2D(map,vMapUv).rgb*vec3(.86+.28*vLf.g,.92+.14*vLf.g,.80+.2*vLf.b)*${gain.toFixed(2)};\n#ifdef USE_INSTANCING_COLOR\ndiffuseColor.rgb*=vColor/max(vLf,vec3(.001));\n#endif` : `leafAO=mix(.52,1.,smoothstep(.0,.42,vHt)); leafThin=${thin.toFixed(2)}*leafAO; diffuseColor.rgb*=mix(.7,1.,leafAO)*${gain.toFixed(2)};`,
    normal: up ? `normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),${up.toFixed(2)}));` : '',
  });
}

const KIND = {
  apple: { H: 5, R: 2.5, twig: 'apple', n: 16, sub: 7, card: 0.70, base: 0.13, el: 0.6, habit: 0.42, stems: [1, 2, 1], up: 0.10 }, cherry: { H: 6, R: 2.6, twig: 'apple', n: 18, sub: 7, card: 0.70, base: 0.14, el: 0.95, habit: 0.5, stems: [2, 3, 1], up: 0.16 },
  maple: { H: 7, R: 2.6, twig: 'birch', n: 18, sub: 7, card: 0.84, base: 0.17, el: 0.9, habit: 0.46, stems: [1, 1, 2], up: 0.13 }, birch: { H: 15, R: 3.4, twig: 'birch', n: 22, sub: 7, card: 1.5, base: 0.2, el: 0.95, habit: 0.4, stems: [1, 1, 1], up: 0.02 },
};

function bough(g, c, k, seg, light, cup = 0.10, sag = 0.16) {
  const s = c.s * k, D = c.d.clone().normalize(), S = D.clone().cross(c.up).normalize(), N = S.clone().cross(D), u0 = (c.c & 1) * 0.5, v0 = (c.c >> 1) * 0.5, e = 0.003, base = g.count, flip = N.dot(c.out) < 0 ? -1 : 1;
  for (let i = 0; i <= seg; i++) { const t = i / seg, q = c.p.clone().addScaledVector(D, s * t).addScaledVector(N, -sag * s * t * t); for (const o of [-1, 0, 1]) { const w = q.clone().addScaledVector(S, o * s / 2).addScaledVector(N, (o ? -cup : 0) * s), n = N.clone().addScaledVector(S, o * 0.45).addScaledVector(D, sag * 1.4 * t).multiplyScalar(flip).normalize().lerp(c.out, 0.5).normalize(); g.v([w.x, w.y, w.z], [n.x, n.y, n.z], [u0 + (o < 0 ? e : o ? 0.5 - e : 0.25), v0 + e + t * (0.5 - 2 * e)], [light(w), c.r, c.r2]); } }
  for (let i = 0; i < seg; i++) for (const o of [0, 1]) { const a = base + i * 3 + o; g.i.push(a, a + 1, a + 4, a, a + 4, a + 3); }
}
const LODS = [[1, 1, 3], [2, 1.28, 2], [5, 1.75, 1], [15, 2.7, 1], [36, 4, 1]];
const crown = (cards, light, cup, sag) => LODS.map(([step, k, seg]) => { const g = new Geo(); cards.forEach((c, i) => { if (i % step === 0) bough(g, c, k, seg, light, cup, sag); }); return g.build(); });
function buildTree(kind, seed, vi = 0) {
  const K = KIND[kind], R = rng(seed), wood = new Geo(), low = new Geo(), cards = [], C = V(0, K.H * 0.58, 0), ry = K.H * 0.43, sx = 0.86 + R() * 0.28, sz = 1.86 - sx;
  const env = p => { const x = (p.x - C.x) / sx, y = p.y - C.y, z = (p.z - C.z) / sz, a = Math.atan2(z, x); return Math.hypot(x / K.R, y / ry, z / K.R) / (0.98 - K.habit / 2 + K.habit * (0.65 * noise(a * 1.4 + seed * 7 + 9, y * 0.8 + 5) + 0.35 * noise(a * 4 + seed * 3, y * 2.4 + 1))); };
  const wc = [0.075, 0.062, 0.052], ns = K.stems[vi % K.stems.length], r0 = (0.018 * K.H + 0.02) / Math.pow(ns, 0.42);
  const limb = (p0, dir, len, rad, lvl) => {
    const pts = [p0.clone()], d = dir.clone(), N0 = lvl ? 4 : 6; let p = p0.clone(); for (let i = 0; i < N0; i++) { if (i > 1 && env(p) > 0.9) break; d.add(V((R() - 0.5) * 0.45, K.up + (R() - 0.5) * (lvl ? 0.3 : 0.12), (R() - 0.5) * 0.45)).normalize(); p = p.clone().addScaledVector(d, len / N0); pts.push(p); } const N = pts.length - 1;
    wood.tube(pts.map(q => [q.x, q.y, q.z]), t => rad * (1 - 0.8 * t), lvl ? 4 : 6, wc, 0.4); if (!lvl) low.tube(pts.filter((q, i) => !(i % 2) || i === N).map(q => [q.x, q.y, q.z]), t => rad * (1 - 0.8 * t), 3, wc, 0.4);
    if (!lvl) for (let k = 0; k < K.sub; k++) { const t = 0.22 + 0.75 * (k + R() * 0.6) / K.sub, x = t * N, i = Math.min(N - 1, x | 0), q = pts[i].clone().lerp(pts[i + 1], x - i), ax = pts[i + 1].clone().sub(pts[i]).normalize(), side = V(R() - 0.5, (R() - 0.35) * 0.9, R() - 0.5).normalize(), sd = ax.multiplyScalar(0.55).add(side).normalize(); limb(q, sd, len * (0.62 - 0.28 * t) * (0.7 + R() * 0.5), rad * 0.42, 1); }
    const n = lvl ? 6 : 5; for (let k = 0; k < n; k++) {
      const t = lvl ? 0.15 + 0.85 * (k + 1) / n : 0.4 + 0.6 * (k + 1) / n, x = Math.min(0.999, t) * N, i = x | 0, q = pts[i].clone().lerp(pts[i + 1], x - i), ax = pts[i + 1].clone().sub(pts[i]).normalize(), out = q.clone().sub(C).setY((q.y - C.y) * 0.8 + 0.3).normalize(), e = env(q); if (e > (R() < 0.12 ? 1.22 : 1.02)) continue;
      const tip = k === n - 1, dd = ax.multiplyScalar(tip ? 1.4 : 0.6).add(V((R() - 0.5) * 1.5, (R() - 0.36) * 1.1, (R() - 0.5) * 1.5)).addScaledVector(out, 0.55).normalize(); q.addScaledVector(dd, -K.card * 0.22);
      cards.push({ p: q, d: dd, s: K.card * (0.6 + R() * 0.7), up: V((R() - 0.5) * 1.8, 0.35 + R() * 0.7, (R() - 0.5) * 1.8).addScaledVector(out, 0.55).normalize(), out, r: R(), c: R() * 4 | 0, r2: R() });
    }
  };
  for (let s = 0, li = 0; s < ns; s++) {
    const sa = s / ns * 6.283 + seed, spread = ns > 1 ? 0.24 + R() * 0.16 : 0.05 + R() * 0.12, lx = Math.cos(sa) * spread, lz = Math.sin(sa) * spread, tr = [], HT = K.H * (s ? 0.56 + R() * 0.12 : 0.72); for (let i = 0; i <= 7; i++) { const t = i / 7; tr.push([lx * (0.12 + t * (1.4 - 0.5 * t) * K.H * 0.45) + Math.sin(t * 5 + seed) * 0.07, t * HT, lz * (0.12 + t * (1.4 - 0.5 * t) * K.H * 0.45) + Math.cos(t * 4 + seed) * 0.07]); }
    wood.tube(tr, t => r0 * (1.15 - t) * (t < 0.03 ? 1.35 : 1), 9, wc, 0.5); low.tube(tr.filter((q, i) => !(i % 2) || i === 7), t => r0 * (1.15 - t), 5, wc, 0.5); const trunkP = t => { const x = clamp(t, 0, 0.999) * 7, i = x | 0; return V(...tr[i]).lerp(V(...tr[i + 1]), x - i); }, n = Math.round(K.n / ns * (ns > 1 ? 1.12 : 1));
    for (let i = 0; i < n; i++, li++) { const t = K.base + (0.98 - K.base) * Math.pow(i / (n - 1), 0.85), a = li * 2.39996 + R() * 0.8, p = trunkP(t), el = lerp(0.3, K.el + 0.35, t) + (R() - 0.5) * 0.35, d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), yy = (p.y + 0.35 * K.R * Math.sin(el) - C.y) / ry, reach = K.R * Math.sqrt(Math.max(0.12, 1 - yy * yy)) * (0.75 + R() * 0.45) * (ns > 1 ? 0.8 : 1); limb(p, d, reach / Math.max(0.45, Math.cos(el)) * 0.86, r0 * (0.55 - 0.3 * t), 0); }
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, el = 0.5 + R() * 0.9; limb(trunkP(0.86 + 0.02 * i), V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), K.R * (0.35 + R() * 0.25), r0 * 0.2, 1); }
  }
  for (let i = cards.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const light = p => clamp(0.2 + 0.8 * Math.pow(clamp(env(p), 0, 1), 1.8), 0, 1) * lerp(0.66, 1, smooth(-0.8, 0.5, (p.y - C.y) / ry));
  return { wood: wood.build(), low: low.build(), leaves: crown(cards, light), H: K.H, R: K.R, n: cards.length };
}

function buildSpruce(seed) {
  const H = 9, RR = 2.7, R = rng(seed), wood = new Geo(), low = new Geo(), cards = [], wc = [0.062, 0.05, 0.042]; low.tube([[0, 0, 0], [0, H * 0.985, 0]], t => 0.15 * (1.02 - t), 5, wc, 0.5); wood.tube([[0, 0, 0], [0.03, H * 0.5, 0.02], [0, H * 0.985, 0]], t => 0.15 * (1.02 - t), 9, wc, 0.5);
  for (let y = 0.45, w = 0; y < H * 0.95; w++, y += lerp(0.3, 0.42, y / H) * (0.85 + 0.3 * R())) {
    const t = y / H, n = Math.round(lerp(9, 5, t)), len0 = RR * Math.pow(1 - t, 0.85) * (0.82 + 0.36 * noise(w * 0.7, seed)) + 0.16;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + w * 1.1 + R() * 0.55, len = len0 * (0.62 + R() * 0.62), el = lerp(-0.26, 0.95, Math.pow(t, 1.3)) + (R() - 0.5) * 0.14, pts = [], sd = V(-Math.sin(a), 0, Math.cos(a)); let p = V(0, y, 0), e = el; const N = 5; for (let k = 0; k <= N; k++) { pts.push(p.clone()); e += (k > 2 ? 0.2 : -0.07) + (R() - 0.5) * 0.1; p = p.clone().add(V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(len / N)); }
      wood.tube(pts.map(q => [q.x, q.y, q.z]), t => 0.017 * (1.1 - t) * (0.4 + len / RR), 4, wc, 0.3); const at = u => { const x = clamp(u, 0, 0.999) * N, j = x | 0; return [pts[j].clone().lerp(pts[j + 1], x - j), pts[j + 1].clone().sub(pts[j]).normalize()]; };
      const add = (u, side, s, dy) => { const [q, ax] = at(u), out = V(q.x, 0.5 + (R() - 0.5) * 0.3, q.z).normalize(), d = ax.multiplyScalar(side ? 0.8 : 1).addScaledVector(sd, side * (0.7 + R() * 0.35)).add(V(0, dy, 0)).normalize(); cards.push({ p: q, d, s, up: V((R() - 0.5) * 0.9, 1, (R() - 0.5) * 0.9).normalize(), out, r: R(), c: R() * 4 | 0, r2: R(), e: u }); };
      const m = Math.max(1, Math.round(len / 0.34)), k0 = clamp(len * 0.42, 0.34, 0.95); add(0.999 - Math.min(0.8, k0 * 0.75 / len), 0, k0 * 1.05, 0.02); for (let k = 0; k < m; k++) { const u = 0.14 + 0.72 * (k + R() * 0.5) / m, s = k0 * lerp(1, 0.62, u) * (0.85 + R() * 0.35); for (const q of [1, -1]) add(u, q, s, -0.05 - R() * 0.3); if (k % 2 === 0) add(u + 0.05, 0, s * 0.8, -0.7 - R() * 0.8); }
    }
  }
  for (let i = 0; i < 5; i++) cards.push({ p: V(0, H * (0.86 + i * 0.02), 0), d: V((R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5).normalize(), s: 0.75 - i * 0.05, up: V(Math.cos(i * 1.3), 0, Math.sin(i * 1.3)), out: V(Math.cos(i), 0.6, Math.sin(i)).normalize(), r: R(), c: i & 3, r2: R() });
  for (let i = cards.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const light = p => { const q = Math.hypot(p.x, p.z) / (RR * Math.pow(Math.max(0.02, 1 - p.y / H), 0.85) + 0.2); return 0.22 + 0.78 * Math.pow(clamp(q, 0, 1), 1.5); };
  return { wood: wood.build(), low: low.build(), leaves: crown(cards, light, 0.05, 0.10), H, R: RR, n: cards.length };
}

function buildThuja(seed) {
  const H = 4.6, RR = 0.95, R = rng(seed), wood = new Geo(), low = new Geo(), cards = [], rad = y => RR * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * Math.pow(y / H, 0.85))), 0.55) * (y > H * 0.97 ? 0.4 : 1), core = [...Array(9).keys()].map(i => [0, 0.1 + i / 8 * H * 0.94, 0]); for (const g of [wood, low]) { g.tube([[0, 0, 0], [0, 0.3, 0]], 0.09, 7, [0.1, 0.075, 0.06]); g.tube(core, t => Math.max(0.03, rad(0.1 + t * H * 0.94) * 0.72), 10, [0.012, 0.02, 0.008]); }
  for (let i = 0; i < 900; i++) { const y = 0.12 + (H - 0.35) * Math.pow(R(), 0.95), a = i * 2.39996, q = rad(y) * (0.66 + 0.3 * R()) * (0.9 + 0.2 * noise(a * 1.3, y * 1.6)), out = V(Math.cos(a), 0.25, Math.sin(a)).normalize(); cards.push({ p: V(Math.cos(a) * q, y, Math.sin(a) * q), d: V(Math.cos(a) * 0.45 + (R() - 0.5) * 0.4, 0.9, Math.sin(a) * 0.45 + (R() - 0.5) * 0.4), s: 0.42 + R() * 0.24, up: V(-Math.sin(a), 0.2, Math.cos(a)).addScaledVector(out, R() - 0.5).normalize(), out, r: R(), c: R() * 4 | 0, r2: R() }); }
  const light = p => 0.3 + 0.7 * clamp((Math.hypot(p.x, p.z) / rad(clamp(p.y, 0.1, H)) - 0.6) * 2.4, 0, 1);
  return { wood: wood.build(), low: low.build(), leaves: crown(cards, light, 0.05, 0.02), H, R: RR, n: cards.length };
}

const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
class Scatter {
  constructor(scene, cell, dist, thin = 1) { Object.assign(this, { scene, cell, dist, thin, vars: [], cells: new Map(), list: [] }); }
  variant(lods, parts) { this.vars.push({ lods, parts, meshes: null, n: 0 }); return this.vars.length - 1; }
  add(v, x, y, z, ry, s, sy, col, tilt = 0) {
    const k = `${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`; let c = this.cells.get(k); if (!c) this.cells.set(k, c = { x: 0, z: 0, n: 0, y: 0, l: [] }); (c.l[v] ??= { m: [], c: [] }); _m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, ry, tilt * 0.7, 'YXZ')), V(s, sy, s)); c.l[v].m.push(..._m.elements); c.l[v].c.push(...col); c.x += x; c.z += z; c.y += y; c.n++; this.vars[v].n++;
  }
  commit() {
    const l = [...this.cells.values()]; this.cells.clear(); for (const c of l) { c.x /= c.n; c.z /= c.n; c.y /= c.n; c.l.forEach(q => { q.m = new Float32Array(q.m); q.c = new Float32Array(q.c); }); this.list.push(c); } return l;
  }

  mesh(v, L, k) {
    const V0 = this.vars[v], n = Math.ceil(k * 1.4) + 32; V0.meshes ??= []; V0.meshes[L]?.forEach(I => { this.scene.remove(I); I.dispose(); });
    return V0.meshes[L] = V0.lods[L].map(([g, m]) => { const I = new THREE.InstancedMesh(g, m, n); I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); I.frustumCulled = false; I.renderOrder = 2; I.receiveShadow = true; I.count = 0; I.cap = n; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.instanceColor.setUsage(THREE.DynamicDrawUsage); this.scene.add(I); return I; });
  }

  casters(sh, lod, far, cells = this.list) {
    for (const c of cells) { const l = []; for (const [L, layer] of [[lod, 1], [far, 2]]) if (L !== undefined) c.l.forEach((q, v) => { const lods = this.vars[v].lods; for (const [g, m, cast = true] of lods[Math.min(L, lods.length - 1)]) if (cast) l.push(sh.instanced(g, m, q.m, q.c.length / 3, layer)); }); const b = sh.block(l); if (cells !== this.list) sh.touch(b); }
  }
  fill(cam) {
    _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); const seen = [], n = this.vars.map(v => v.lods.map(() => 0)), max = this.dist[this.dist.length - 1];
    for (const c of this.list) { const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z); if (d > max + this.cell) continue; _s.center.set(c.x, c.y + 1.5, c.z); _s.radius = this.cell * 0.75 + 4 + 0.16 * d; if (!_f.intersectsSphere(_s)) continue; let lod = this.dist.findIndex(q => d < q); if (lod < 0) lod = this.dist.length - 1; const frac = this.thin < 1 ? lerp(1, this.thin, smooth(this.dist[0], max, d)) : 1; seen.push([c, lod, frac]); c.l.forEach((l, v) => { n[v][Math.min(lod, this.vars[v].lods.length - 1)] += Math.ceil(l.c.length / 3 * frac); }); }
    const M = n.map((q, v) => q.map((k, L) => { const m = this.vars[v].meshes?.[L]; return !k ? m : m && m[0].cap >= k ? m : this.mesh(v, L, k); })), o = n.map(q => q.map(() => 0));
    for (const [c, lod, frac] of seen) c.l.forEach((l, v) => { const L = Math.min(lod, this.vars[v].lods.length - 1), k = Math.ceil(l.c.length / 3 * frac), from = o[v][L]; for (const I of M[v][L]) { I.instanceMatrix.array.set(l.m.subarray(0, k * 16), from * 16); I.instanceColor.array.set(l.c.subarray(0, k * 3), from * 3); } o[v][L] += k; });
    M.forEach((q, v) => q.forEach((p, L) => p?.forEach(I => { const k = n[v][L]; I.count = k; I.visible = k > 0; if (k) { I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, k * 16); I.instanceMatrix.needsUpdate = true; I.instanceColor.clearUpdateRanges(); I.instanceColor.addUpdateRange(0, k * 3); I.instanceColor.needsUpdate = true; } })));
  }
}

export async function createVeg(renderer, scene, load, meta, mats, queue, shadow) {
  const n = (s, k) => [...Array(k).keys()].map(i => `${s}_${i + 1}`), R = rng(4242), R2 = rng(777), RG = rng(9091), gl = new GLTFLoader(), names = [...n('grass', 4), ...n('grass_tall', 3), ...n('weed', 4), ...n('flower_white', 3), ...n('ground_leafy', 4), ...n('vine', 3), ...n('bush', 2)];
  const P = {}, mc = {}; await Promise.all(names.map(async n => { const g = await gl.loadAsync(`assets/veg/${n}.glb`), o = []; g.scene.traverse(m => { if (m.isMesh) o[+/LOD(\d)/.exec(m.name || m.parent.name)[1]] = m; }); const s = o[0].material, id = s.name; mc[id] ??= (s.map.anisotropy = 4, leafMat(s.map, s.normalMap, { wind: /grass/.test(id) ? 0.12 : 0.045, thin: 1, up: /grass/.test(id) ? 0.6 : 0.3, cut: 0.4, gain: /grass/.test(id) ? 1.75 : 1.4 })); P[n] = o.map(m => { const q = m.geometry; return [[q, mc[id]]]; }); }));
  const role = r => names.filter(n => n.startsWith(r)).sort();

  const open = new Uint8Array(NX * NY); { const q = []; for (let k = 0; k < NX * NY; k++) if (F.road[k] < 0 && F.fence[k] > 0.5) { open[k] = 1; q.push(k); } while (q.length) { const k = q.pop(), x = k % NX, y = (k / NX) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b, m = j * NX + i; if (i < 0 || j < 0 || i >= NX || j >= NY || open[m] || F.fence[m] < 0.36) continue; open[m] = 1; q.push(m); } } for (let k = 0; k < NX * NY; k++) if (!open[k] && F.fence[k] < 0.36) for (const d of [1, -1, NX, -NX]) if (open[k + d] === 1) { open[k] = 2; break; } }
  const isOpen = (e, n) => open[Math.round((n - BOX.n0) / STEP) * NX + Math.round((e - BOX.e0) / STEP)] > 0;
  const side = (e, n) => { let b = 9, s = 0; for (const f of FENCES) { const [d, sd] = polyDist(e, n, f.p); if (d < b) { b = d; s = sd; } } return [b, s]; };

  const grass = new Scatter(scene, 5, [5, 12, 40], 0.38), gv = role('grass').filter(n => !n.includes('tall')).map(n => grass.variant(P[n])), tv = role('grass_tall').map(n => grass.variant(P[n])), lv = role('ground_leafy').map(n => grass.variant(P[n]));
  const tint = (dry, r) => [lerp(0.92, 1.42, dry) * (0.8 + r * 0.4), lerp(1.0, 1.2, dry) * (0.82 + r * 0.36), lerp(0.75, 0.85, dry) * (0.8 + r * 0.35)];
  const sow = (e, n, R, wide, keep) => {
    const x = e + R() * 0.2, y = n + R() * 0.2, rd = field(F.road, x, y); if (rd > wide || rd < -2.6) return; const mid = midAt(x, y), fd = field(F.fence, x, y); if (fd < 0.1 || !isOpen(x, y)) return; if (keep < 1 && (R() > keep || (inPlot(x, y) && yardBare(...toPl(x, y))))) return;
    const N1 = noise(x * 0.55, y * 0.55), N2 = noise(x * 2.3 + 9, y * 2.3), dry = field(F.dry, x, y), north = y > 100; let p = 0;
    if (rd > -0.1) p = smooth(-0.15, 0.25, rd + (N2 - 0.5) * 0.6) * (0.65 + 0.35 * smooth(0.2, 0.55, N1)) * (north ? 0.62 : 1); if (mid < 0.15 && rd < 0) p = Math.max(p, smooth(0.15, -0.2, mid + (N2 - 0.5) * 0.5) * smooth(0.2, 0.5, noise(x * 0.4, y * 0.4) + 0.3)); if (field(F.loose, x, y) < 0) p *= 0.05; if (R() > p) return;
    const near = smooth(0.9, 0.15, fd), s = (0.85 + R() * 0.85) * (mid < 0.15 && rd < 0 ? 1.05 : 1 + near * 0.55), d = clamp(dry * 1.15 + (N1 - 0.55) * 0.5, 0, 1); grass.add(gv[R() * gv.length | 0], x, height(x, y) - 0.015, -y, R() * 6.28, s * 1.15, s * (0.9 + R() * 0.35), tint(d, R()), (R() - 0.5) * 0.24);
    if (R() < (near * 0.10 + dry * 0.085) * smooth(0.35, 0.7, N1 + 0.1) && rd > 0.25) grass.add(tv[R() * tv.length | 0], x, height(x, y) - 0.02, -y, R() * 6.28, 0.7 + R() * 0.4, 0.55 + R() * 0.5, tint(0.55 + R() * 0.4, R()), (R() - 0.5) * 0.25);
    if (R() < 0.022 + (dry > 0.4 && rd < 0.9 && x > 27 ? 0.32 : 0)) grass.add(lv[(R() * lv.length) | 0], x, height(x, y) - 0.01, -y, R() * 6.28, 0.8 + R() * 0.8, 0.8 + R() * 0.7, tint(0.05, R()), 0);
  };

  function* meadow(e0, n0, id) {
    const R = rng(4242 + id * 7), entry = e0 > -76 && n0 > -76, wild = !within(e0 + CHUNK / 2, n0 + CHUNK / 2, BORDER) && e0 < -200;
    for (let e = e0, k = 0; e < e0 + CHUNK - 0.01; e += 0.2, k++) { for (let n = n0; n < n0 + CHUNK - 0.01; n += 0.2) sow(e, n, R, wild ? 15 : entry ? 9 : 5, wild ? 0.85 - 0.75 * smooth(3, 15, field(F.road, e, n)) : entry ? 1 : 0.8); if (k % 5 === 0) yield; }
    const l = grass.commit(); yield; if (l.length) grass.casters(shadow, 2, undefined, l); pk.dirty(0);
  }
  for (let cy = 0; cy < BOX.h / CHUNK; cy++) for (let cx = 0; cx < BOX.w / CHUNK; cx++) { const e0 = BOX.e0 + cx * CHUNK, n0 = BOX.n0 + cy * CHUNK; let rd = 99; for (let j = 0; j <= CHUNK / STEP; j += 3) for (let i = 0; i <= CHUNK / STEP; i += 3) rd = Math.min(rd, F.road[(cy * CHUNK / STEP + j) * NX + cx * CHUNK / STEP + i]); if (rd < (e0 < -200 ? 13 : 6)) queue.add(e0 + CHUNK / 2, n0 + CHUNK / 2, 62, () => meadow(e0, n0, cy * 97 + cx)); }

  const weeds = new Scatter(scene, 6, [6, 18, 90], 0.6), wv = role('weed').map(n => weeds.variant(P[n])), fv = role('flower').map(n => weeds.variant(P[n])), bv = role('bush').map(n => weeds.variant(P[n])), vv = role('vine').map(n => weeds.variant(P[n]));
  const wt = r => { const k = 0.78 + r * 0.42; return [k * (0.95 + 0.25 * (r * 7 % 1)), k * 1.0, k * (0.72 + 0.25 * (r * 13 % 1))]; };
  for (const f of FENCES) for (let i = 0; i + 1 < f.p.length; i++) {
    const [a, b] = [f.p[i], f.p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], gate = f.kind === 'gate' || f.inner; if (gate) continue; const r0 = f.g ? RG : f.z ? R2 : R; rowOf(f, a, b, L, d, i, r0); }
  function rowOf(f, a, b, L, d, i, R) { let q = [-d[1], d[0]]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (field(F.road, m[0] + q[0], m[1] + q[1]) > field(F.road, m[0] - q[0], m[1] - q[1])) q = [-q[0], -q[1]];
    const K = { 'z-homefront': 0.25, 'z-s4': 0.25, 'z-w8b': 0.9, 'z-n3': 1.0, 'z-n2': 0.8, 'nw-street': 1.0, 'nw-street2': 0.9, 'nw-10': 0.55, 'nw-10b': 0.7, 'ne-street2': 1.15, 'ne-street1': 0.7, 'ne-street': 0.55, 'ne-cut': 1.3, 'ne-10': 0.45, 'se-10': 0.10, 'se-street': 0.12, 'sw-street': 1.0, 'sw-cut': 1.35, 'sw-10': 0.5, 'ne2-front': 0.30, 'ne2-street': 0.7, 'ne2-street2': 0.5, forged: 0.8 }[f.id] ?? (f.g ? 0.35 + 0.75 * hash2(f.p[0][0] * 7, f.p[0][1] * 7) : 0.5);
    for (let t = 0; t < L; t += 0.13) { const cl = noise(t * 0.45 + a[0], a[1] * 3 + i), p = Math.min(0.95, K * 1.05) * smooth(0.14, 0.5, cl + (K > 0.95 ? 0.22 : 0)); if (R() > p || (f.id === 'se-street' && t < 9)) continue;
      const o = 0.12 + Math.pow(R(), 1.5) * (0.5 + 0.55 * cl), e = a[0] + d[0] * t + q[0] * o, n = a[1] + d[1] * t + q[1] * o; if (!inBox(e, n) || field(F.road, e, n) < (o < 0.5 ? -0.9 : 0.05)) continue; const s = (0.72 + R() * 0.68) * (0.8 + 0.3 * cl) * (o < 0.55 ? 1.06 : 0.78), v = R() < 0.16 ? fv[R() * fv.length | 0] : wv[R() * wv.length | 0]; weeds.add(v, e, height(e, n) - 0.02, -n, R() * 6.28, s * 0.95, s * (0.85 + R() * 0.45), wt(R()), (R() - 0.5) * 0.3); }
  }

  for (let i = 0; i < 150; i++) { const e = 19.5 + R() * 6.2, n = 103.0 + R() * 8.5; if (Math.hypot(e - 26.5, n - 108) < 1.9 || (Math.abs(e - 20.9) < 1.15 && Math.abs(n - 108.3) < 1.1) || field(F.road, e, n) < 0.2 || R() > 0.3 + 0.7 * noise(e, n)) continue; const v = R() < 0.55 ? fv[R() * fv.length | 0] : wv[R() * wv.length | 0]; weeds.add(v, e, height(e, n) - 0.02, -n, R() * 6.28, 0.5 + R() * 0.4, 0.45 + R() * 0.4, wt(R() * 0.8 + 0.3), 0.1); }
  const bush = (k, p, s, sy, c) => weeds.add(bv[k % bv.length], p[0], height(...p) - 0.05, -p[1], p[0] * 3.1, s, sy, c); bush(0, [28.6, 115.4], 0.95, 0.8, [1, 1, 0.8]); bush(1, [30.6, 114.9], 0.75, 0.65, [1.05, 1, 0.8]); bush(1, st(6.4, -5.2), 0.62, 0.95, [1.1, 1, 0.65]); bush(0, [28.0, 92.6], 0.7, 1.0, [1.25, 0.9, 0.55]); bush(1, st(8.9, 2.7), 0.7, 0.75, [1.1, 1.1, 0.7]); bush(0, st(11.2, 2.6), 0.62, 0.65, [1.1, 1.1, 0.7]); bush(1, st(7.2, 4.4), 0.7, 0.7, [0.95, 1.0, 0.7]);
  bush(0, [14.6, 99.6], 1.0, 1.15, [0.9, 0.7, 0.6]); bush(1, [13.0, 100.8], 1.0, 1.1, [0.9, 0.75, 0.6]); bush(0, st(-3.2, 75), 0.9, 1.35, [0.9, 1, 0.8]); bush(1, st(-3.0, 71.5), 0.9, 1.25, [0.9, 1, 0.8]);
  const vine = (k, p, az, s, y = 0) => weeds.add(vv[k % vv.length], p[0], height(...p) + y, -p[1], -az * Math.PI / 180 + Math.PI, s, s, [1.05, 1.02, 0.75]); const cut = 13.9 + 180 + 40; vine(0, st(8.45, 3.28), 194, 0.95); vine(1, st(9.0, 3.16), 194, 1.0); vine(2, st(10.6, 3.18), 194, 1.0, 0.95); vine(2, st(8.2, 3.6), cut, 0.9); vine(1, st(5.3, 12.5), 284, 0.9); vine(2, st(5.2, 22), 284, 1); vine(0, [28.05, 91.5], 284, 1.0); vine(2, st(-2.72, 9), 104, 0.8);

  for (let i = 0; i < 620; i++) { const s = i < 260 ? st((R2() < 0.5 ? -1 : 1) * (5 + R2() * 14), -200 + R2() * 128) : st(-175 + R2() * 170, (R2() < 0.5 ? -199.5 - R2() * 12 : -188 + R2() * 14)); if (!inBox(...s) || isOpen(...s) || inPlot(...s, 0.6) || field(F.fence, ...s) < 0.5) continue; weeds.add(R2() < 0.5 ? bv[R2() * bv.length | 0] : wv[R2() * wv.length | 0], s[0], height(...s), -s[1], R2() * 6.28, 0.8 + R2() * 0.8, 0.8 + R2() * 0.8, wt(R2())); }
  for (let i = 0; i < 520; i++) { const [e, n] = st(-30 + R() * 66, -62 + R() * 156); if (!inBox(e, n) || isOpen(e, n) || field(F.fence, e, n) < 0.5) continue; weeds.add(R() < 0.5 ? bv[R() * bv.length | 0] : wv[R() * wv.length | 0], e, height(e, n), -n, R() * 6.28, 0.8 + R() * 0.8, 0.8 + R() * 0.8, wt(R())); }

  const taken = (e, n) => HOUSES.some(h => Math.hypot(e - h.c[0], n - h.c[1]) < Math.max(h.w, h.d) * 0.62) || BEDS_S.some(b => Math.hypot(e - b.c[0], n - b.c[1]) < Math.min(b.w, b.d) * 0.6);
  for (const [e, n, q] of BUSHES) weeds.add(bv[RG() * bv.length | 0], e, height(e, n) - 0.03, -n, RG() * 6.28, q, q * (0.9 + RG() * 0.4), wt(RG()));
  for (let i = 0; i < 2600; i++) { const e = -452 + RG() * 440, n = -315 + RG() * 440; if (isOpen(e, n) || !within(e, n, BORDER) || inPlot(e, n, 1) || field(F.fence, e, n) < 0.5 || field(F.road, e, n) < 1.5 || taken(e, n)) continue; weeds.add(RG() < 0.4 ? bv[RG() * bv.length | 0] : wv[RG() * wv.length | 0], e, height(e, n), -n, RG() * 6.28, 0.7 + RG() * 0.8, 0.7 + RG() * 0.8, wt(RG())); }

  for (let i = 0; i < 15000; i++) { const e = -478 + RG() * 590, n = -240 + RG() * 400, rd = field(F.road, e, n); if (rd < 2.5 || rd > 46 || within(e, n, BORDER) || !isOpen(e, n) || field(F.fence, e, n) < 0.8 || e > -60 && n < 100 || taken(e, n) || fbm(e * 0.05, n * 0.05) < 0.3 + RG() * 0.25) continue; weeds.add(wv[RG() * wv.length | 0], e, height(e, n) - 0.02, -n, RG() * 6.28, 0.7 + RG() * 0.7, 0.35 + RG() * 0.5, wt(RG())); }
  weeds.commit();

  const boughs = {}, TW = {}, BG = { apple: [0.045, 0.07, 0.022], birch: [0.06, 0.08, 0.025], spruce: [0.02, 0.035, 0.016], spruce_dry: [0.05, 0.035, 0.018] }; await Promise.all(Object.keys(BG).map(async (n, i) => { const [a, b] = await Promise.all([load(`veg/twig_${n}.webp`, true), load(`veg/twig_${n}_n.webp`, false)]), fir = /spruce/.test(n), q = bakeBoughs(renderer, a, b, { ...(fir ? NEEDLE : LEAFY), bg: BG[n] }, 40 + i * 100); a.dispose(); b.dispose(); boughs[n] = q; TW[n] = leafMat(q.map, q.normalMap, { tree: 1, up: 0, thin: fir ? 0.35 : 0.9, cut: 0.42, rough: fir ? 0.7 : 0.52, gain: /dry/.test(n) ? 1.25 : fir ? 1.7 : 1.22 }); }));
  const bark = await mats.std('barkc', 'bark_cherry', { mix: 0.9 }), trees = new Scatter(scene, 9, [13, 30, 75, 150, 420]), TV = {}; const reg = (k, t, m) => { (TV[k] ??= []).push({ v: trees.variant(t.leaves.map((g, i) => [[g, m], [i < 1 ? t.wood : t.low, bark]])), H: t.H, R: t.R }); };
  for (const k of ['apple', 'cherry', 'maple']) for (let i = 0; i < 3; i++) reg(k, buildTree(k, 11 + i * 17, i), TW[KIND[k].twig]); for (let i = 0; i < 2; i++) reg('birch', buildTree('birch', 5 + i * 13, i), TW.birch); reg('spruce', buildSpruce(3), TW.spruce); reg('spruceDry', buildSpruce(8), TW.spruce_dry);
  const HB = HOUSES.map(h => [h, h.az * Math.PI / 180]), busy = (e, n, pad) => (inBox(e, n) && (field(F.road, e, n) < pad || field(F.fence, e, n) < 0.7)) || inPlot(e, n, 1.5) || HB.some(([h, a]) => { const x = e - h.c[0], y = n - h.c[1]; return Math.abs(x * Math.cos(a) - y * Math.sin(a)) < h.w / 2 + 1.3 && Math.abs(x * Math.sin(a) + y * Math.cos(a)) < h.d / 2 + 1.3; });
  const plant = (k, p, h, r, i, c) => { const l = TV[k], t = l[i % l.length], y = height(...p); trees.add(t.v, p[0], y - 0.05, -p[1], (i * 2.399) % 6.283, r / t.R, h / t.H, c ?? [0.86 + R() * 0.22, 0.88 + R() * 0.2, 0.8 + R() * 0.25]); };
  reg('thuja', buildThuja(4), TW.spruce);
  TREES.filter(t => !t.z && !t.g).forEach((t, i) => plant(t.k === 'spruce' && t.dry ? 'spruceDry' : t.k, t.p, t.h, t.r, i, t.dry ? [1.02, 0.92, 0.95] : undefined));

  for (let i = 0; i < 1250; i++) { const a = R(), e = -170 + a * 610, edge = 246 - e * 0.33 + 30 * (fbm(e * 0.012, 3) - 0.5), n = Math.max(edge, 170) + Math.pow(R(), 1.6) * 60; plant(R() < 0.35 ? 'birch' : R() < 0.75 ? 'maple' : 'cherry', [e, n], 11 + R() * 8, 3.6 + R() * 2.2, i, [0.62 + R() * 0.25, 0.70 + R() * 0.25, 0.55 + R() * 0.25]); }

  const WOODS = [
    [[-700, 330], [-480, 330], [-474, 185], [-514, 133], [-530, 98], [-482, 101], [-458, 64], [-461, 22], [-477, -37], [-450, -40], [-445, -80], [-470, -92], [-504, -70], [-546, -122], [-621, -148], [-700, -200]],
    [[-450, 60], [-440, 90], [-398, 92], [-352, 82], [-347, 64], [-360, 46], [-373, 18], [-398, 5], [-424, 8], [-434, 26]], [[-412, 112], [-413, 146], [-380, 155], [-350, 146], [-352, 120], [-385, 110]],
    [[-344, -214], [-402, -207], [-456, -201], [-498, -222], [-567, -243], [-604, -307], [-636, -376], [-640, -520], [-250, -520], [-269, -467], [-301, -403], [-322, -323], [-344, -281]],
  ];
  for (const P of WOODS) {
    const step = 4.6, x = P.map(p => p[0]), y = P.map(p => p[1]); for (let e = Math.max(-660, Math.min(...x)); e < Math.max(...x); e += step) for (let n = Math.max(-500, Math.min(...y)); n < Math.min(320, Math.max(...y)); n += step) { const p = [e + RG() * step, n + RG() * step]; if (!within(...p, P) || (inBox(...p) && field(F.road, ...p) < 2.2)) continue; let edge = 99; for (let i = 0; i < P.length; i++) edge = Math.min(edge, segDist(...p, ...P[i], ...P[(i + 1) % P.length])[0]); if (RG() > (edge < 10 ? 1 : edge < 22 ? 0.45 : edge < 60 ? 0.1 : 0)) continue; const low = edge < 7 && RG() < 0.45; plant(low ? 'maple' : RG() < 0.4 ? 'birch' : 'maple', p, low ? 4 + RG() * 3 : 10 + RG() * 7, low ? 2.2 + RG() : 3.2 + RG() * 1.8, (RG() * 99) | 0, [0.6 + RG() * 0.25, 0.68 + RG() * 0.25, 0.55 + RG() * 0.2]); }
  }
  for (let i = 0; i < 130; i++) { const a = 2.9 + RG() * 0.8, d = 540 + RG() * 60; plant(RG() < 0.4 ? 'birch' : 'maple', [-190 + Math.cos(a) * d, -90 + Math.sin(a) * d], 12 + RG() * 7, 4 + RG() * 2, i, [0.6 + RG() * 0.25, 0.68 + RG() * 0.25, 0.55 + RG() * 0.2]); }

  for (let i = 0; i < 170; i++) { const w = i < 120, e = w ? -500 + RG() * 300 : -330 + RG() * 420, n = w ? 88 + RG() * 125 : 200 + RG() * 60, g = fbm(e * 0.02, n * 0.02); if (g < 0.5 || WOODS.some(P => within(e, n, P)) || within(e, n, BORDER) || busy(e, n, 3) || Math.abs(n - (138 - (e + 98) * 0.27)) < 9) continue; plant(RG() < 0.6 ? 'maple' : 'apple', [e, n], 2.6 + RG() * 4, 1.6 + RG() * 1.6, i, [0.7 + RG() * 0.25, 0.76 + RG() * 0.25, 0.6 + RG() * 0.25]); }
  for (const [e, n, h, r] of [[86, 119, 9, 4.6], [91, 124, 10, 5], [83, 126, 8, 4], [104, 122, 8, 4], [118, 116, 7, 3.4], [66, 158, 7, 4], [96, 160, 8, 3.6], [120, 150, 9, 4.5], [142, 106, 8, 4], [158, 96, 9, 4], [172, 104, 9, 4.4], [70, 104.5, 4.5, 2.2], [76, 100, 5, 2.4]]) plant('maple', [e, n], h, r, (e * 3) | 0);

  for (let i = 0; i < 900; i++) { const e = -270 + R() * 460, n = 60 - R() * 540; if (within(e, n, BORDER) || e > 168 || n < -345 + (-86 - e) * 0.26 && e < -285 || (toSt(e, n)[0] < 5 && n > -318 - (e + 86) * 0.26) || FAR_ROADS.some(r => polyDist(e, n, r.p)[0] < r.half + 1.8) || busy(e, n, 2.6) || (e < 95 && n > 20)) continue; plant(['apple', 'cherry', 'maple', 'apple'][i % 4], [e, n], 3.8 + R() * 3.6, 2 + R() * 1.2, i, [0.8 + R() * 0.25, 0.84 + R() * 0.22, 0.75 + R() * 0.25]); }
  for (const [i, t] of TREES.entries()) if (t.z || t.g) plant(t.k, t.p, t.h, t.r, i, t.k === 'thuja' ? [1.7, 1.8, 1.05] : [0.86 + R2() * 0.22, 0.88 + R2() * 0.2, 0.8 + R2() * 0.25]);
  trees.commit();

  const crops = new Scatter(scene, 3, [3, 14, 45], 0.8), cv = {}; for (const [n, u, v, s, sy, c] of yardPlants()) { cv[n] ??= crops.variant(P[n]); const p = pl(u, v); crops.add(cv[n], p[0], height(...p) + (u < -5.05 && u > -13.2 ? 0.03 : 0), -p[1], R2() * 6.28, s, sy, c, (R2() - 0.5) * 0.12); }
  for (const b of BEDS_S) { const a = b.az * Math.PI / 180, rows = Math.max(1, Math.round(b.w / 0.75)), kinds = Object.values(cv), v = kinds[Math.abs(Math.round(b.c[0] * 3 + b.c[1])) % kinds.length]; if (hash2(b.c[0] * 5, b.c[1] * 5) < 0.3) continue; for (let i = 0; i < rows; i++) for (let t = -b.d / 2 + 0.3; t < b.d / 2 - 0.2; t += 0.55) { const u = -b.w / 2 + (i + 0.5) * b.w / rows + (RG() - 0.5) * 0.12, e = b.c[0] + u * Math.cos(a) + t * Math.sin(a), n = b.c[1] - u * Math.sin(a) + t * Math.cos(a), s = 0.55 + RG() * 0.5; if (RG() < 0.12) continue; crops.add(v, e, height(e, n) + 0.13, -n, RG() * 6.28, s, s * (0.8 + RG() * 0.5), wt(RG())); } }
  crops.commit();
  pk = pack([grass, weeds, trees, crops]); return Object.assign(pk, { boughs });
}
const within = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
let pk = null;
function pack(all) {
  const at = all.map(() => [1e9, 1e9, 9]); let turn = 0;
  return { all, stats: () => all.map(s => s.vars.reduce((q, v) => q + v.n, 0)), dirty(i) { at[i] = [1e9, 1e9, 9]; }, casters(sh) { all.forEach((s, i) => i && s.casters(sh, i === 2 ? 0 : 1, i === 2 ? 2 : undefined)); },

    update(cam, force) { const d = cam.getWorldDirection(V(0, 0, 0)), yaw = Math.atan2(d.x, d.z), need = i => { const [x, z, y] = at[i], q = yaw - y; return Math.hypot(cam.position.x - x, cam.position.z - z) > 1.2 || Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > 0.1; }; for (let k = 0; k < all.length; k++) { const i = (turn + k) % all.length; if (!force && !need(i)) continue; at[i] = [cam.position.x, cam.position.z, yaw]; all[i].fill(cam); if (!force) { turn = i + 1; break; } } } };
}
