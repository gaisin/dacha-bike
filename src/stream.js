import * as THREE from 'three';
import { FENCES, HOUSES, GREENHOUSES, BEDS_S } from './layout.js';
import { BOX } from './area.js';
import { Geo } from './lib.js';
import { buildFence } from './fence.js';
import { buildHouse } from './house.js';
import { farFence, farHouse, greenhouse, bed } from './far.js';

const SIZE = 30, NEAR = 58, HYST = 6, AHEAD = 40;

const drop = function () { this.array = null; }, lean = g => { g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) a?.onUpload(drop); return g; };

export class Queue {
  constructor() { this.jobs = []; this.t = 0; this.cur = null; this.spent = 0; }
  add(e, n, r, run) { this.jobs.push({ e, n, r, run, d: 0 }); }
  dist(p) { for (const j of this.jobs) j.d = Math.hypot(j.e - p.x, j.n + p.z) - j.r; this.jobs.sort((a, b) => b.d - a.d); }
  update(p, dt, force, budget = 2.5) {
    const t0 = performance.now(); if (force || (this.t -= dt) < 0) { this.t = 0.4; this.dist(p); }
    while (force || performance.now() - t0 < budget) { if (!this.cur) { const j = this.jobs.at(-1); if (!j || j.d > 0) break; this.jobs.pop(); this.cur = j.run(); } if (this.cur.next().done) this.cur = null; }
    this.spent = performance.now() - t0;
  }
}

export class Chunks {
  constructor(scene, M, farMat, lods) { Object.assign(this, { scene, M, farMat, lods, map: new Map(), t: 0 }); }

  collect() {
    const at = (key, e, n, r, what, x, i) => { let c = this.map.get(key); if (!c) this.map.set(key, c = { key, e0: 1e9, e1: -1e9, n0: 1e9, n1: -1e9, items: [], far: null, near: null }); c.e0 = Math.min(c.e0, e - r); c.e1 = Math.max(c.e1, e + r); c.n0 = Math.min(c.n0, n - r); c.n1 = Math.max(c.n1, n + r); c.items.push([what, x, i]); }, cell = (e, n) => `${Math.floor((e - BOX.e0) / SIZE)},${Math.floor((n - BOX.n0) / SIZE)}`;
    HOUSES.forEach((h, i) => at(/^home/.test(h.id) ? 'yard' : cell(...h.c), ...h.c, Math.hypot(h.w, h.d) / 2, 'house', h, i));
    FENCES.forEach((f, i) => { const x = f.p.map(p => p[0]), y = f.p.map(p => p[1]), e = (Math.min(...x) + Math.max(...x)) / 2, n = (Math.min(...y) + Math.max(...y)) / 2, r = Math.hypot(Math.max(...x) - e, Math.max(...y) - n); at(/^y-|homefront/.test(f.id) ? 'yard' : f.g ? cell(e, n) : 'f' + f.id, e, n, r, 'fence', f, i); });
    GREENHOUSES.forEach((g, i) => at(cell(...g.c), ...g.c, g.d / 2, 'green', g, i)); BEDS_S.forEach((g, i) => at(cell(...g.c), ...g.c, g.d / 2, 'bed', g, i));
    for (const c of this.map.values()) { c.e = (c.e0 + c.e1) / 2; c.n = (c.n0 + c.n1) / 2; c.r = Math.hypot(c.e1 - c.e, c.n1 - c.n); }
  }

  far() {
    const big = new Map(); for (const c of this.map.values()) { const k = `${Math.floor(c.e / 150)},${Math.floor(c.n / 150)}`; let b = big.get(k); if (!b) big.set(k, b = { g: new Geo(), list: [] }); const g = b.g, from = g.i.length; for (const [w, x] of c.items) w === 'house' ? farHouse(g, x) : w === 'fence' ? farFence(g, x) : w === 'green' ? greenhouse(g, x) : bed(g, x, 1); if (g.i.length > from) b.list.push([c, from, g.i.length - from]); }
    for (const { g, list } of big.values()) {
      if (!g.count) continue; const geo = g.build(), m = new THREE.Mesh(geo, this.farMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'far'; this.scene.add(m);
      for (const [c, from, n] of list) { const idx = geo.index.array.slice(from, from + n), cut = new THREE.BufferGeometry(); for (const a in geo.attributes) cut.setAttribute(a, geo.attributes[a]); cut.setIndex(new THREE.BufferAttribute(idx, 1)); const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of idx) box.expandByPoint(v.fromArray(g.p, i * 3)); cut.boundingBox = box; cut.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); c.far = { shape: new THREE.Mesh(cut, this.farMat), on: true, set(on) { if (on === this.on) return; this.on = on; const I = geo.index; on ? I.array.set(idx, from) : I.array.fill(0, from, from + n); I.addUpdateRange(from, n); I.needsUpdate = true; } }; }
    }
  }
  *build(c, more) {
    const geos = {}, out = n => geos[n] ??= new Geo(); for (const [w, x, i] of c.items) { w === 'house' ? buildHouse(out, x, i) : w === 'fence' ? buildFence(out, x, i) : w === 'green' ? greenhouse(out('poly'), x, 1) : bed(out('soil'), x); yield; } if (more) { more(out); yield; }
    const G = new THREE.Group(); G.matrixAutoUpdate = false; for (const [name, g] of Object.entries(geos)) { if (!g.count) continue; const mat = this.M[name]; if (!mat) throw new Error('нет материала ' + name); const m = new THREE.Mesh(lean(g.build()), mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = name; m.userData.lod = this.lods[name]; G.add(m); yield; }
    G.visible = false; this.scene.add(G); c.near = G; this.t = 0;
  }
  jobs(queue) { for (const c of this.map.values()) if (!c.near) queue.add(c.e, c.n, c.r + NEAR + AHEAD, () => this.build(c)); }
  update(p, dt, force) {
    if (!force && (this.t -= dt) > 0) return; this.t = 0.2;
    for (const c of this.map.values()) { const dx = Math.max(c.e0 - p.x, 0, p.x - c.e1), dn = Math.max(c.n0 + p.z, 0, -p.z - c.n1), d = Math.hypot(dx, dn), on = !!c.near && d < NEAR + (c.near.visible ? HYST : 0); if (c.near) { c.near.visible = on; if (on) for (const m of c.near.children) m.visible = !m.userData.lod || d < m.userData.lod; } c.far?.set(!on); }
  }
}
