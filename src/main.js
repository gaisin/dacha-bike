import * as THREE from 'three';
import { PANO, ROADS, st, toSt, pl, toPl, inPlot } from './layout.js';
import { Geo, V, clamp, lerp, polyDist } from './lib.js';
import { G, SUN_DIR, installChunks, makeNoise, buildVis, buildSun, patch, RiderShadow, Post } from './gfx.js';
import { SunShadow } from './shadow.js';
import { height, field, F } from './terrain.js';
import { createGround } from './ground.js';
import { createMats, NOISE } from './mats.js';
import { Queue, Chunks } from './stream.js';
import { buildProps, bollardMat } from './props.js';
import { buildYard, yardMats } from './yard.js';
import { createSky } from './sky.js';
import { createVeg } from './veg.js';
import { Ride, buildBike, robot, hit, ENTRY } from './bike.js';
import { Sound } from './audio.js';

const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), T0 = performance.now(), log = [];
const step = (n, s) => { log.push([n, Math.round(performance.now() - T0)]); if ($('bar')) { $('bar').style.width = `${s * 100}%`; $('msg').textContent = n; } return new Promise(r => setTimeout(r)); };
const fail = e => { console.error(e); $('msg').textContent = 'Не получилось загрузить: ' + (e?.message ?? e); };
addEventListener('error', e => fail(e.error ?? e.message)); addEventListener('unhandledrejection', e => fail(e.reason));

installChunks(); makeNoise();
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance', stencil: false }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false; renderer.autoClear = false;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 1, 10); const cam = new THREE.PerspectiveCamera(66, 1, 0.12, 2200);
const TL = new THREE.TextureLoader().setPath('assets/'), load = async (p, color) => { const t = await TL.loadAsync(p); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
const TEX = ['bark', 'bark_cherry', 'brick_dark', 'brick_light', 'concrete_pole', 'concrete_strip', 'dirt', 'grass_dry', 'grass_ground', 'gravel_loose', 'gravel_road', 'gravel_road2', 'logs', 'metal_painted', 'metal_rust', 'plaster', 'roof_slate', 'wood_brown', 'wood_old', 'wood_painted_blue'], SIZE = { gravel_road: 1.7, dirt: 2 };

const FAR = { petal: 60, soil: 90, slab: 120, concreteOld: 120, tilepath: 90, chain: 110, strip: 130, glass: 170, rust: 130 }, small = [];
const post = new Post(renderer), shadow = new SunShadow(renderer), rider = new RiderShadow(), ride = new Ride(), bikeG = new THREE.Group(), queue = new Queue(); let chunks, bike, veg, sky, sound, ground, comp, free = null, dpr = Math.min(devicePixelRatio || 1, +(Q.get('dpr') ?? 1.25)), ready = false;

function flush(geos, M) {
  for (const [name, g] of Object.entries(geos)) {
    if (!g.count) continue; const mat = M[name]; if (!mat) throw new Error('нет материала ' + name); const full = g.build(), cells = new Map(), I = g.i, p = g.p;
    for (let k = 0; k < I.length; k += 3) { const x = (p[I[k] * 3] + p[I[k + 1] * 3] + p[I[k + 2] * 3]) / 3, z = (p[I[k] * 3 + 2] + p[I[k + 1] * 3 + 2] + p[I[k + 2] * 3 + 2]) / 3, c = `${Math.floor(x / 24)},${Math.floor(z / 24)}`; let l = cells.get(c); if (!l) cells.set(c, l = []); l.push(I[k], I[k + 1], I[k + 2]); }
    for (const l of cells.values()) { const q = new THREE.BufferGeometry(); for (const a in full.attributes) q.setAttribute(a, full.attributes[a]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1)); const b = new THREE.Box3(), v = V(0, 0, 0); for (const i of l) b.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; m.userData.lod = FAR[name]; if (FAR[name]) small.push(m); m.castShadow = name !== 'chain'; m.name = name; scene.add(m); }
  }
}
function casters() {
  for (const c of chunks.map.values()) if (c.far && c.key !== 'yard') shadow.block([shadow.proxy(c.far.shape)]); const yard = chunks.map.get('yard').near; for (const m of yard.children) m.castShadow = m.name !== 'chain';
  scene.updateMatrixWorld(true); const cells = new Map(), v = V(0, 0, 0); scene.traverse(o => { if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return; for (let p = o; p; p = p.parent) if (p === bikeG) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); const k = `${Math.floor(v.x / 24)},${Math.floor(v.z / 24)}`; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(shadow.proxy(o)); }); for (const l of cells.values()) shadow.block(l);
}
function computer() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.054), new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.55 })), scr = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.0437), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.25 })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0064; g.add(body, scr); g.position.set(0, 0.034, -0.03); g.rotation.x = 0.42; g.traverse(o => { o.receiveShadow = true; }); let last = '';
  return { g, set(v, name, m) { const s = `${v}|${name}|${m}`; if (s === last) return; last = s; x.fillStyle = '#b9c2b0'; x.fillRect(0, 0, 256, 200); x.fillStyle = '#161a14'; x.textAlign = 'center'; x.font = 'bold 104px "Helvetica Neue", Arial'; x.fillText(v, 118, 104); x.font = '22px Arial'; x.fillText('км/ч', 218, 100); x.fillRect(12, 124, 232, 2); x.font = 'bold 26px Arial'; x.fillText(name, 128, 155); x.font = '22px Arial'; x.fillText(m, 128, 184); t.needsUpdate = true; } };
}
async function init() {
  await step('Материалы', 0.05); const meta = {}; await Promise.all(TEX.map(async n => { const j = await fetch(`assets/tex/${n}/meta.json`).then(r => r.json()); meta[n] = { size: SIZE[n] ?? (Array.isArray(j.size_m) ? j.size_m[0] : j.size_m) ?? 2, avg: j.avg_srgb ?? j.avg, files: Array.isArray(j.maps) ? j.maps.map(m => (m.name ?? m).replace(/\.\w+$/, '')) : Object.keys(j.maps ?? {}) }; }));
  const M = await createMats(load, meta); await Promise.all([bollardMat(M), yardMats(M)]);
  await step('Небо и свет', 0.2); sky = await createSky(renderer, scene, load); buildVis(renderer); const sun = buildSun(scene); G.uSunCol.value.setRGB(1.0, 0.79, 0.53).multiplyScalar(0.5); sun.color.setRGB(1.0, 0.80, 0.56); sun.intensity = 5.6;
  await step('Дорога', 0.35); ground = await createGround(renderer, load, meta, queue); scene.add(ground);
  await step('Заборы и дома', 0.5); const geos = {}, out = n => geos[n] ??= new Geo(); buildProps(out, scene); flush(geos, M);

  const farMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), { frag: NOISE, color: 'diffuseColor.rgb*=.86+.28*fb(vec2(vWP.x+vWP.z,vWP.y)*1.6);' });
  M.poly = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, side: THREE.DoubleSide });
  chunks = new Chunks(scene, M, farMat, FAR); chunks.collect(); chunks.far(); const yard = chunks.map.get('yard'); for (const _ of chunks.build(yard, buildYard)); chunks.jobs(queue);
  await step('Деревья и трава', 0.65); if (!Q.has('noveg')) veg = await createVeg(renderer, scene, load, meta, M, queue, shadow);
  await step('Велосипед', 0.85); const nt = await load('tex/metal_rust/normal.jpg', false); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; bike = buildBike({ normal: nt }); comp = computer(); bike.userData.fork.add(comp.g); bikeG.add(bike); scene.add(bikeG); sound = new Sound(); await sound.load().catch(e => console.warn('звук', e.message));
  await step('Тени', 0.92); casters(); veg?.casters(shadow); place(0); queue.update(cam.position, 0, true); shadow.drawFar(); size(); chunks.update(cam.position, 0, true); veg?.update(cam, true);
  await step('Готово', 1); ready = true; $('go').hidden = false; $('load').classList.add('ok'); requestAnimationFrame(frame);
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false); post.size(Math.round(w * dpr), Math.round(h * dpr)); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', () => ready && size());

const K = {}, look = { x: 0, y: 0, t: 0 }; let started = false, paused = false;
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; K[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (!started || e.repeat) return; if (e.code === 'KeyR') ride.reset(); if (e.code === 'KeyP') ride.auto ? ride.auto = null : ride.autopilot(); if (e.code === 'KeyY') ride.toYard(); if (e.code === 'KeyT') ride.tour(); if (e.code === 'KeyM') sound?.mute(); if (e.code === 'KeyF') document.documentElement.requestFullscreen?.(); if (e.code === 'KeyH') $('hud').hidden = !$('hud').hidden; if (e.code === 'Space') sound?.bell(); });
addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
$('go').onclick = () => { started = true; $('load').hidden = true; $('hud').hidden = false; sound?.start(); $('c').requestPointerLock?.()?.catch?.(() => {}); };
$('c').onclick = () => { if (started && !document.pointerLockElement) $('c').requestPointerLock?.()?.catch?.(() => {}); };
let drag = false; addEventListener('mousedown', () => { drag = true; }); addEventListener('mouseup', () => { drag = false; });
addEventListener('mousemove', e => { if (!started || !(document.pointerLockElement || drag)) return; look.x = clamp(look.x - e.movementX * 0.0022, -2.5, 2.5); look.y = clamp(look.y - e.movementY * 0.0022, -1.0, 0.8); look.t = 0; });
addEventListener('touchstart', e => { K.touch = e.touches; }, { passive: true });

let bob = 0, sh = 0; const EY = 0.50, EZ = 0.70;
function place(dt) {
  const r = ride, s = -Math.sin(r.yaw), c = Math.cos(r.yaw), rough = Math.min(1, Math.abs(r.v) / 5); bob += r.v * dt;
  const jit = (Math.sin(bob * 9.1) * 0.4 + Math.sin(bob * 23.7 + 1) * 0.35 + Math.sin(bob * 41.3) * 0.25) * 0.0032 * rough * (1 + r.off * 1.6);
  bikeG.position.set(r.e + s * 0.44, r.y + 1.061 + jit * 0.6, -(r.n + c * 0.44)); bikeG.rotation.set(r.pitch, r.yaw, r.roll, 'YXZ'); const u = bike.userData; u.fork.rotation.set(0, r.st * 0.20, 0); u.wheel.rotation.x -= r.v * dt / 0.356;
  if (free) { bikeG.visible = !!free.bike; cam.position.copy(free.p); cam.rotation.set(free.pitch, free.yaw, 0, 'YXZ'); cam.fov = free.fov; cam.updateProjectionMatrix(); }
  else {
    bikeG.visible = true; bikeG.updateMatrixWorld(); cam.position.set(0, EY + jit * 1.2, EZ).applyMatrix4(bikeG.matrixWorld); look.t += dt; if (look.t > 2.5 && Math.abs(r.v) > 1.2) { look.x *= Math.exp(-dt * 1.6); look.y *= Math.exp(-dt * 1.2); }
    sh += (r.st * 0.10 - sh) * Math.min(1, dt * 3); cam.rotation.set(-0.21 + look.y + r.pitch * 0.5 + jit * 0.5, r.yaw + look.x + sh, r.roll * 0.45 + Math.sin(bob * 1.05) * 0.0022 * rough, 'YXZ'); const f = innerWidth / innerHeight > 1.3 ? 62 + Math.min(6, Math.abs(r.v) * 0.6) : 75; if (Math.abs(cam.fov - f) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  cam.updateMatrixWorld();
}
let named = '', namedAt = [1e9, 1e9];
const street = () => { if (inPlot(ride.e, ride.n)) return 'Двор'; if (Math.hypot(ride.e - namedAt[0], ride.n - namedAt[1]) > 1.5) { namedAt = [ride.e, ride.n]; let b = 1e9, best = ''; for (const r of ROADS) { const d = polyDist(ride.e, ride.n, r.p)[0] - (r.name === named ? 0.8 : 0); if (d < b) { b = d; best = r.name; } } named = best; } return named.replace('улица ', ''); };

let last = 0, acc = 0, fps = 0, ft = [], quality = 0, lodT = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000 || 0.016); if (last) { ft.push(t - last); if (ft.length > 240) ft.shift(); } last = t; if (window.__hold) return;
  G.uTime.value += dt; if (!free) { const inp = started ? { gas: (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), turn: (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0), fast: K.ShiftLeft || K.ShiftRight } : { gas: 0, turn: 0 }; acc += dt; while (acc > 1 / 120) { ride.step(1 / 120, inp); acc -= 1 / 120; } }
  draw(dt); if (started && !free) { const k = (Math.abs(ride.v) * 3.6).toFixed(0); comp.set(k, street(), `${(ride.dist / 1000).toFixed(2)} км`); if ($('spd').textContent !== k) $('spd').textContent = k; $('str').textContent = street(); sound?.update(dt, ride, G.uTime.value); }

  if (started && !Q.has('dpr') && ft.length === 240 && ++quality > 240) { quality = 0; const m = ft.reduce((a, b) => a + b) / 240; if (m > 18.2 && dpr > 1) { dpr = Math.max(1, dpr - 0.15); size(); ft = []; } }
}
function draw(dt, force) {
  place(dt); renderer.info.reset(); queue.update(cam.position, dt, force); chunks.update(cam.position, dt, force); shadow.update(cam.position, force); veg?.update(cam, force); if (force || (lodT -= dt) < 0) { lodT = 0.25; for (const o of small) o.visible = o.geometry.boundingSphere.center.distanceTo(cam.position) < o.userData.lod + o.geometry.boundingSphere.radius; ground.traverse(o => { if (o.userData.lod) { o.visible = o.boundingSphere.center.distanceTo(cam.position) < o.userData.lod + o.boundingSphere.radius; } }); }
  const u = bike.userData; rider.on = bikeG.visible; if (bikeG.visible) { u.rider.visible = true; rider.render(renderer, bikeG, bikeG.position.clone().setY(bikeG.position.y - 0.45)); u.rider.visible = false; } else rider.render(renderer, bikeG, V(0, -50, 0)); post.render(scene, cam);
}

const D = Math.PI / 180;
window.__app = {
  G, scene, cam, renderer, post, shadow, queue, get chunks() { return chunks; }, ride, log, robot, hit, pl, toPl, THREE, V, look, get sky() { return sky; }, get veg() { return veg; }, get fps() { const a = [...ft].sort((x, y) => x - y); return a.length ? { avg: +(1000 * a.length / a.reduce((x, y) => x + y)).toFixed(1), p95ms: +a[Math.floor(a.length * 0.95)].toFixed(1), dpr, calls: renderer.info.render.calls, tris: renderer.info.render.triangles } : null; }, get ready() { return ready; }, set dpr(v) { dpr = v; size(); }, resetFps() { ft = []; },
  pano(where, az) { const P = PANO[where]; free = { p: V(P.p[0], height(...P.p) + P.h, -P.p[1]), pitch: (-4 - P.tilt) * D, yaw: -az * D, fov: 60 }; draw(0.016, true); },
  at(e, n, h, az, pitch, fov = 50, bk) { free = { p: V(e, height(e, n) + h, -n), pitch: pitch * D, yaw: -az * D, fov, bike: bk }; draw(0.016, true); }, back() { free = null; }, yard(u, v, h, az, pitch, fov, bk) { const p = pl(u, v); this.at(p[0], p[1], h, az, pitch, fov, bk); }, put(u, v, yaw) { const p = pl(u, v); Object.assign(ride, { e: p[0], n: p[1], yaw: -yaw * D, v: 0, st: 0, auto: null, y: height(...p) }); }, draw, start() { $('go').click(); }, entry() { Object.assign(ride, ENTRY, { v: 0, st: 0, auto: null, y: height(ENTRY.e, ENTRY.n) }); }, st, toSt,
  gpu() { const gl = renderer.getContext(), b = new Uint8Array(4), a = performance.now(); for (let i = 0; i < 20; i++) { draw(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } return +((performance.now() - a) / 20).toFixed(1); },
};
init().catch(fail);
