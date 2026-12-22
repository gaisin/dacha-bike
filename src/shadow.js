import * as THREE from 'three';
import { BOX } from './area.js';
import { G, SUN_DIR, pass } from './gfx.js';
import { V, clamp } from './lib.js';

const D0 = 650, NEAR = 20, FAR = 1000, NX = 12, NY = 5, PX = 512, TW = 14.88, TH = 10.75, FP = 1024, FX = 8, FY = 3;
const mod = (a, n) => ((a % n) + n) % n;

export class SunShadow {
  constructor(r) {
    this.r = r; this.S = new THREE.Scene(); this.S.matrixWorldAutoUpdate = false; this.blocks = []; this.mats = new Map();
    const c = this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR); c.position.copy(SUN_DIR).multiplyScalar(D0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); this.R = V(0, 0, 0).setFromMatrixColumn(c.matrixWorld, 0); this.U = V(0, 0, 0).setFromMatrixColumn(c.matrixWorld, 1);
    const depth = n => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(n, n, THREE.FloatType) }); return t; }, map = (w, h, wrap) => new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RedFormat, internalFormat: 'R32F', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: wrap, wrapT: wrap, depthBuffer: false, generateMipmaps: false });
    this.tn = depth(PX); this.tf = depth(FP); this.near = map(NX * PX, NY * PX, THREE.RepeatWrapping); this.far = map(FX * FP, FY * FP, THREE.ClampToEdgeWrapping); this.keys = Array(NX * NY).fill(''); this.dirty = new Set();
    this.copy = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { d: { value: null } }, vertexShader: 'in vec3 position; in vec2 uv; out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 u; out vec4 o; uniform sampler2D d; void main(){ o=vec4(texture(d,u).r,0.,0.,1.); }' });
    const l = []; for (const e of [BOX.e0, BOX.e0 + BOX.w]) for (const n of [BOX.n0, BOX.n0 + BOX.h]) for (const y of [-1, 16]) l.push(this.ls(V(e, y, -n))); const x = l.map(q => q[0]), y = l.map(q => q[1]); this.fr = [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)];
    Object.assign(G, { uShN: { value: this.near.texture }, uShF: { value: this.far.texture }, uShR: { value: this.R }, uShU: { value: this.U }, uShW: { value: new THREE.Vector4(1, 1, 0, 0) }, uShB: { value: new THREE.Vector4(...this.fr) } });
  }
  ls(p) { return [p.dot(this.R), p.dot(this.U)]; }

  depthMat(m) { const side = m.side === THREE.DoubleSide ? THREE.DoubleSide : m.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide, leaf = m.alphaTest > 0 && m.map, key = leaf ? m.map.uuid + m.alphaTest : 's' + side; let d = this.mats.get(key); if (!d) this.mats.set(key, d = new THREE.MeshBasicMaterial({ side, colorWrite: false, fog: false, ...(leaf ? { map: m.map, alphaTest: m.alphaTest } : {}) })); return d; }
  proxy(mesh, layer = 0) { const m = mesh.isInstancedMesh ? mesh : new THREE.Mesh(mesh.geometry, this.depthMat(mesh.material)); if (!mesh.isInstancedMesh) { m.matrixAutoUpdate = false; m.matrix.copy(mesh.matrixWorld); m.matrixWorld.copy(mesh.matrixWorld); } m.layers.set(layer); return m; }
  instanced(geo, mat, m16, n, layer) { const I = new THREE.InstancedMesh(geo, this.depthMat(mat), n); I.instanceMatrix = new THREE.InstancedBufferAttribute(m16, 16); I.count = n; I.matrixAutoUpdate = false; I.layers.set(layer); return I; }
  block(meshes) {
    if (!meshes.length) return null; const g = new THREE.Group(), q = [1e9, 1e9, -1e9, -1e9], s = new THREE.Sphere(); g.matrixAutoUpdate = false; for (const m of meshes) { g.add(m); if (m.isInstancedMesh) { m.computeBoundingSphere(); s.copy(m.boundingSphere); } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); s.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); } const [x, y] = this.ls(s.center); q[0] = Math.min(q[0], x - s.radius); q[1] = Math.min(q[1], y - s.radius); q[2] = Math.max(q[2], x + s.radius); q[3] = Math.max(q[3], y + s.radius); }
    const b = { g, q }; this.S.add(g); this.blocks.push(b); return b;
  }
  touch(b) { if (!b) return; const { q } = b; for (let j = Math.floor(q[1] / TH); j <= Math.floor(q[3] / TH); j++) for (let i = Math.floor(q[0] / TW); i <= Math.floor(q[2] / TW); i++) if (this.keys[mod(j, NY) * NX + mod(i, NX)] === `${i},${j}`) this.dirty.add(`${i},${j}`); }
  tile(x, y, w, h, rt, to, px, py, n, layer) {
    const { r, cam: c } = this; Object.assign(c, { left: x, right: x + w, bottom: y, top: y + h }); c.updateProjectionMatrix(); c.layers.set(0); c.layers.enable(layer); for (const b of this.blocks) b.g.visible = b.q[0] < x + w && b.q[2] > x && b.q[1] < y + h && b.q[3] > y;
    r.setRenderTarget(rt); r.clear(); r.render(this.S, c); this.copy.uniforms.d.value = rt.depthTexture; to.viewport.set(px, py, n, n); to.scissor.set(px, py, n, n); to.scissorTest = true; pass(r, this.copy, to); r.setRenderTarget(null);
  }
  drawFar() { const [x, y, w, h] = this.fr; for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) this.tile(x + w * i / FX, y + h * j / FY, w / FX, h / FY, this.tf, this.far, i * FP, j * FP, FP, 2); this.tf.dispose(); }
  update(pos, all) {
    const [x, y] = this.ls(pos), u = x / TW, v = (y + 2) / TH + 0.5; if (!(Math.abs(u - this.ci) < 0.65)) this.ci = Math.round(u); if (!(Math.abs(v - this.cj) < 0.65)) this.cj = Math.round(v);
    const i0 = this.ci - NX / 2, j0 = this.cj - (NY + 1) / 2, need = [], key = (i, j) => this.keys[mod(j, NY) * NX + mod(i, NX)] === `${i},${j}`;
    for (let j = j0; j < j0 + NY; j++) for (let i = i0; i < i0 + NX; i++) { const k = `${i},${j}`, old = this.dirty.has(k); if (!key(i, j) || old) need.push([Math.hypot((i + 0.5) * TW - x, ((j + 0.5) * TH - y) * 2) + (old ? 30 : 0), i, j]); }
    need.sort((a, b) => a[0] - b[0]); for (const [, i, j] of all ? need : need.slice(0, 1)) { this.tile(i * TW, j * TH, TW, TH, this.tn, this.near, mod(i, NX) * PX, mod(j, NY) * PX, PX, 1); this.keys[mod(j, NY) * NX + mod(i, NX)] = `${i},${j}`; this.dirty.delete(`${i},${j}`); }

    let a = i0, b = i0 + NX - 1, c = j0, d = j0 + NY - 1; const col = i => { for (let j = c; j <= d; j++) if (!key(i, j)) return false; return true; }, row = j => { for (let i = a; i <= b; i++) if (!key(i, j)) return false; return true; };
    for (let g = 0; g < NX + NY; g++) { if (a > b || c > d) break; const L = col(a), Q = col(b), T = row(c), B = row(d); if (L && Q && T && B) break; if (!L && Q) a++; else if (!Q && L) b--; else if (!T) c++; else if (!B) d--; else { a++; b--; } }
    if (a > b || c > d) G.uShW.value.set(1, 1, 0, 0); else G.uShW.value.set(a * TW + 0.35, c * TH + 0.35, (b + 1) * TW - 0.35, (d + 1) * TH - 0.35); this.left = need.length - (all ? need.length : Math.min(1, need.length));
  }
}
export const SHADOW_GLSL = `
  uniform sampler2D uShN,uShF; uniform vec3 uShR,uShU; uniform vec4 uShW,uShB;
  float ign_(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  // мягкая тень: полутень шире там, где преграда дальше. Все радиусы в метрах
  float sunShadow(vec3 N){
    vec3 w=vWP+N*.022; vec2 l=vec2(dot(w,uShR),dot(w,uShU)); float s=1., z=(${(D0 - NEAR).toFixed(1)}-dot(w,uSunDir)-.084)/${(FAR - NEAR).toFixed(1)}; vec2 qp=mod(floor(gl_FragCoord.xy),2.); float qi=qp.x+qp.y*2., a=ign_(floor(gl_FragCoord.xy*.5))*6.2832; // квадрат 2x2 делит между собой один круг из 32 проб, ниже они усредняются
    bool nr=l.x>uShW.x&&l.y>uShW.y&&l.x<uShW.z&&l.y<uShW.w; vec2 sc=nr?vec2(1./${(NX * TW).toFixed(3)},1./${(NY * TH).toFixed(3)}):1./uShB.zw, o=nr?l*sc:(l-uShB.xy)*sc;
    if(nr||(o.x>0.&&o.y>0.&&o.x<1.&&o.y<1.)){ float bz=0., bn=0., mn=nr?.034:.075;
      for(int i=0;i<5;i++){ float n=float(i)*4.+qi, r=i<1?0.:sqrt((n+.5)/20.)*.27, /* первая проба в центре: иначе узкую тень поиск пропускает и в ней светятся точки */ t=a+n*2.39996; vec2 u=o+vec2(cos(t),sin(t))*r*sc; float d=nr?textureLod(uShN,u,0.).r:textureLod(uShF,u,0.).r; if(d<z){ bz+=d; bn+=1.; } }
      if(bn>0.){ float pen=clamp((z-bz/bn)*${((FAR - NEAR) * 0.0095).toFixed(3)},mn,.31); s=0.; for(int i=0;i<8;i++){ float n=float(i)*4.+qi, r=sqrt((n+.5)/32.)*pen, t=a+n*2.39996; vec2 u=o+vec2(cos(t),sin(t))*r*sc; s+=step(z,nr?textureLod(uShN,u,0.).r:textureLod(uShF,u,0.).r); } s/=8.; } }
    vec4 q=uDynM*vec4(vWP,1.); vec3 e=q.xyz/q.w*.5+.5; if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.&&e.z<1.&&e.z>0.){ float k=0.; for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.)*2.6/1024., t=a+float(i)*2.39996; k+=step(e.z-.004,unpackRGBAToDepth(texture2D(uDyn,e.xy+vec2(cos(t),sin(t))*r))); } s=min(s,k/8.); }
    s-=(qp.x-.5)*dFdx(s); s-=(qp.y-.5)*dFdy(s); return clamp(s,0.,1.);
  }`;
