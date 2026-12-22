import * as THREE from 'three';
import { V, rng, lerp } from './lib.js';

const CELL = 1024, SS = 2;
const quad = new THREE.PlaneGeometry(2, 2), cam = new THREE.OrthographicCamera(-0.5, 0.5, 1, 0, -2, 2);
const raw = (vs, fs, uniforms, more = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'precision highp float; ' + vs, fragmentShader: 'precision highp float; precision highp sampler2D; ' + fs, ...more });

function skeleton(seed, o) {
  const R = rng(seed), twigs = [], sticks = [], axis = [], bend = (R() - 0.5) * 0.16;
  for (let i = 0; i <= 8; i++) { const t = i / 8; axis.push(V(bend * Math.sin(t * 3) + (R() - 0.5) * 0.012, t * o.h, 0.05 * Math.sin(t * 4 + seed))); }
  sticks.push([axis, 0.0085]); const at = (l, t) => { const x = Math.min(0.999, t) * (l.length - 1), i = x | 0; return l[i].clone().lerp(l[i + 1], x - i); };
  const twig = (p, a, s) => { const tl = (R() - 0.5) * 2 * o.tilt; twigs.push({ p, d: V(-Math.sin(a) * Math.cos(tl), Math.cos(a) * Math.cos(tl), Math.sin(tl)), roll: (R() - 0.5) * 2 * o.roll, s, c: R() * 4 | 0, k: 0.8 + R() * 0.4, y: R() }); };
  if (o.frond) {
    for (let i = 0; i < o.side; i++) { const t = o.t0 + (0.97 - o.t0) * (i + R() * 0.6) / o.side, sgn = i % 2 ? 1 : -1; twig(at(axis, t), sgn * lerp(o.a0, o.a1, t) * (0.85 + R() * 0.3), o.twig * lerp(1, 0.42, Math.pow(t, 1.2)) * (0.72 + R() * 0.5)); }
    twig(at(axis, 0.93), 0, o.twig * 0.55); return { twigs, sticks };
  }
  for (let i = 0; i < o.side; i++) {
    const t = o.t0 + (0.94 - o.t0) * (i + R() * 0.5) / o.side, sgn = i % 2 ? 1 : -1, a = sgn * lerp(o.a0, o.a1, t) * (0.85 + R() * 0.3), L = o.len * (1 - 0.72 * Math.pow(t, 1.4)) * Math.min(1, o.low + t * 2) * (0.8 + R() * 0.4), p0 = at(axis, t), l = [p0]; let b = a;
    for (let k = 1; k <= 4; k++) { b -= sgn * 0.09; l.push(l[k - 1].clone().add(V(-Math.sin(b), Math.cos(b), (R() - 0.5) * 0.35).multiplyScalar(L / 4))); }
    sticks.push([l, 0.0045]); const n = Math.max(1, Math.round(L / o.step)); for (let k = 0; k < n; k++) { const u = (k + 0.6 + R() * 0.3) / n; twig(at(l, u), b + (k === n - 1 ? 0 : (k % 2 ? 1 : -1) * (0.45 + R() * 0.5)), o.twig * (0.75 + R() * 0.5)); }
  }
  for (let i = 0; i < o.top; i++) { const t = 0.35 + 0.65 * (i + 1) / o.top; twig(at(axis, t), i === o.top - 1 ? 0 : (i % 2 ? 1 : -1) * (0.3 + R() * 0.5), o.twig * (0.8 + R() * 0.4)); }
  return { twigs, sticks };
}
function geometry({ twigs, sticks }) {
  const pos = [], uv = [], T = [], B = [], K = [], idx = [], push = (p, u, v, t, b, k) => { pos.push(p.x, p.y, p.z); uv.push(u, v); T.push(t.x, t.y, t.z); B.push(b.x, b.y, b.z); K.push(...k); };
  for (const w of twigs) { const b = w.d, t = V(b.y, -b.x, 0).normalize(), n = t.clone().cross(b); t.multiplyScalar(Math.cos(w.roll)).addScaledVector(n, Math.sin(w.roll)); const u0 = (w.c & 1) * 0.5, v0 = (w.c >> 1) * 0.5, i = pos.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) push(w.p.clone().addScaledVector(b, y * w.s).addScaledVector(t, (x - 0.5) * w.s), u0 + 0.004 + x * 0.492, v0 + 0.004 + y * 0.492, t, b, [w.k, w.y, 0]); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  for (const [l, r] of sticks) { const i0 = pos.length / 3; l.forEach((p, i) => { const b = l[Math.min(l.length - 1, i + 1)].clone().sub(l[Math.max(0, i - 1)]).normalize(), t = V(b.y, -b.x, 0).normalize(), q = r * (1 - 0.7 * i / (l.length - 1)); push(p.clone().addScaledVector(t, -q), -1, i, t, b, [1, 0, 1]); push(p.clone().addScaledVector(t, q), 1, i, t, b, [1, 0, 1]); if (i) { const a = i0 + i * 2; idx.push(a - 2, a - 1, a + 1, a - 2, a + 1, a); } }); }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['uv', uv, 2], ['T', T, 3], ['B', B, 3], ['K', K, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(idx); return g;
}
export const LEAFY = { h: 0.74, t0: 0.12, low: 0.55, side: 9, a0: 1.1, a1: 0.6, len: 0.40, step: 0.12, twig: 0.235, top: 6, tilt: 0.8, roll: 1.0 };
export const NEEDLE = { frond: 1, h: 0.80, t0: 0.03, side: 19, a0: 1.05, a1: 0.8, twig: 0.42, tilt: 0.22, roll: 0.5 };

export function bakeBoughs(renderer, tex, ntex, o, seed) {
  const H = CELL * SS, hi = new THREE.WebGLRenderTarget(H, H, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const fin = new THREE.WebGLRenderTarget(CELL * 2, CELL * 2, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); fin.textures[0].colorSpace = THREE.SRGBColorSpace; fin.scissorTest = true;
  const draw = raw('in vec3 position,T,B,K; in vec2 uv; uniform mat4 projectionMatrix,viewMatrix; out vec2 u; out vec3 t,b,k; out float z; void main(){ u=uv; t=T; b=B; k=K; z=position.z; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    `in vec2 u; in vec3 t,b,k; in float z; layout(location=0) out vec4 c; layout(location=1) out vec4 n; uniform sampler2D m,nm;
    void main(){ vec3 N=normalize(cross(t,b)); if(k.z>.5){ c=vec4(.075,.052,.04,1.); n=vec4(normalize(t*u.x+vec3(0.,0.,sqrt(max(.05,1.-u.x*u.x)))),z); return; }
      vec4 q=texture(m,u); if(q.a<.5) discard; vec3 d=texture(nm,u).xyz*2.-1.; d=normalize(t*d.x+b*d.y+N*d.z); if(d.z<0.) d=-d; c=vec4(q.rgb*k.x*mix(vec3(.94,1.,1.06),vec3(1.10,1.,.82),k.y),1.); n=vec4(d,z); }`,
    { m: { value: tex }, nm: { value: ntex } }, { side: THREE.DoubleSide });

  const down = raw('in vec3 position; in vec2 uv; out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    `in vec2 u; layout(location=0) out vec4 c; layout(location=1) out vec4 n; uniform sampler2D a,b; uniform vec3 bg;
    void main(){ ivec2 p=ivec2(gl_FragCoord.xy)%${CELL}*2; vec4 s=vec4(0.); vec3 N=vec3(0.); float z=0.; for(int i=0;i<4;i++){ ivec2 q=p+ivec2(i&1,i>>1); vec4 x=texelFetch(a,q,0), y=texelFetch(b,q,0); s+=vec4(x.rgb*x.a,x.a); N+=y.xyz*x.a; z+=y.a*x.a; }
      if(s.a<.5){ c=vec4(bg,0.); n=vec4(.5,.5,1.,1.); return; } z/=s.a; float o=0.; for(int i=0;i<40;i++){ float t=float(i)*2.39996, r=.085*sqrt((float(i)+.5)/40.); vec2 q=u+vec2(cos(t),sin(t))*r; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; float h=texture(b,q).a*step(.5,texture(a,q).a)-step(texture(a,q).a,.5)*9.; o+=clamp((h-z-.012)/.10,0.,1.); }
      float ao=mix(.38,1.,pow(clamp(1.-o/40.*1.7,0.,1.),1.2)); c=vec4(s.rgb/s.a*ao,s.a*.25); n=vec4(normalize(N)*.5+.5,ao); }`,
    { a: { value: hi.textures[0] }, b: { value: hi.textures[1] }, bg: { value: V(...(o.bg ?? [0.05, 0.075, 0.02])) } }, { depthTest: false, depthWrite: false });
  const s1 = new THREE.Scene(), s2 = new THREE.Scene(), m2 = new THREE.Mesh(quad, down); m2.frustumCulled = false; s2.add(m2); const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 0);
  for (let c = 0; c < 4; c++) { const g = geometry(skeleton(seed + c * 31, o)), m = new THREE.Mesh(g, draw); m.frustumCulled = false; s1.clear(); s1.add(m); renderer.setRenderTarget(hi); renderer.clear(); renderer.render(s1, cam); const x = (c & 1) * CELL, y = (c >> 1) * CELL; fin.viewport.set(x, y, CELL, CELL); fin.scissor.set(x, y, CELL, CELL); renderer.setRenderTarget(fin); renderer.render(s2, cam); g.dispose(); }
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); hi.dispose(); draw.dispose(); down.dispose(); return { map: fin.textures[0], normalMap: fin.textures[1], rt: fin };
}
