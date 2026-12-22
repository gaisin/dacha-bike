import * as THREE from 'three';
import { patch, pass } from './gfx.js';
import { BOX, NX, F, STEP, NY, height, field, inBox } from './terrain.js';
import { CHUNK as CH } from './area.js';
import { Geo, lerp, V, rng, noise } from './lib.js';
import { FAR_ROADS, pl } from './layout.js';

const LAYERS = ['gravel_road', 'gravel_road2', 'gravel_loose', 'dirt', 'grass_ground', 'grass_dry'];

const TARGET = { gravel_road: [158, 140, 130], gravel_road2: [154, 136, 125], gravel_loose: [140, 128, 119], dirt: [140, 121, 104], grass_ground: [92, 98, 56], grass_dry: [158, 140, 92] };

export async function createGround(renderer, load, meta, queue) {
  const N = 2048, mk = () => { const t = new THREE.WebGLArrayRenderTarget(N, N, LAYERS.length, { depthBuffer: false }); Object.assign(t.texture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4, generateMipmaps: false }); return t; }, A = mk(), B = mk();
  const mix = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, mode: { value: 0 } }, vertexShader: 'in vec3 position; in vec2 uv; out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 u; out vec4 o; uniform sampler2D a,b,c; uniform float mode; void main(){ o=mode<.5?vec4(texture(a,u).rgb,texture(b,u).r):vec4(texture(a,u).rg,texture(b,u).r,texture(c,u).r); }' });
  const black = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); black.needsUpdate = white.needsUpdate = true;
  const scale = [], tint = [];
  await Promise.all(LAYERS.map(async (n, i) => {
    const m = meta[n], [c, no, ro, ao, di] = await Promise.all(['color', 'normal', 'rough', 'ao', 'disp'].map(k => m.files.includes(k) ? load(`tex/${n}/${k}.jpg`, false) : null)); scale[i] = 1 / m.size; tint[i] = TARGET[n].map((v, k) => Math.pow(v / 255, 2.2) / Math.pow(Math.max(20, m.avg[k]) / 255, 2.2));
    mix.uniforms.a.value = c; mix.uniforms.b.value = di ?? black; mix.uniforms.mode.value = 0; const put = (rt) => { quadTo(renderer, mix, rt, i); }; put(A); Object.assign(mix.uniforms, { a: { value: no }, b: { value: ro ?? white }, c: { value: ao ?? white } }); mix.uniforms.mode.value = 1; put(B); [c, no, ro, ao, di].forEach(t => t?.dispose());
  }));
  const gl = renderer.getContext(); for (const t of [A, B]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t.texture).__webglTexture); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT); const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } renderer.resetState();
  const ft = (a, b, c, d) => { const o = new Uint16Array(NX * NY * 4), h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < NX * NY; i++) { o[i * 4] = h(a[i]); o[i * 4 + 1] = h(b[i]); o[i * 4 + 2] = h(c[i]); o[i * 4 + 3] = h(d[i]); } const t = new THREE.DataTexture(o, NX, NY, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const uniforms = { tA: { value: A.texture }, tB: { value: B.texture }, m1: { value: ft(F.road, F.lat, F.mid, F.loose) }, m2: { value: ft(F.fence, F.dry, F.along, F.coarse) }, sc: { value: scale }, tn: { value: tint.map(t => V(...t)) } };
  const mat = far => patch(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 1.2 }), {
    uniforms, defines: far ? { FAR_: 1, SOFT_ENV: 1, LITK: '1.6' } : { SOFT_ENV: 1, LITK: '1.6' },
    frag: `precision highp sampler2DArray; uniform sampler2DArray tA,tB; uniform sampler2D m1,m2; uniform float sc[6]; uniform vec3 tn[6];
    uniform sampler2D uNoise;
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(uNoise,(i+f+.5)/512.).r; }
    float fb(vec2 p){ return texture2D(uNoise,p/64.).g; }
    vec2 gX,gY;
    struct Smp{ vec3 c; float h; vec2 n; float r; float ao; };
    Smp one(int i, vec2 p, float a){ float s=sin(a),c=cos(a); mat2 R=mat2(c,s,-s,c); vec2 u=R*p*sc[i]; vec2 X=R*gX*sc[i], Y=R*gY*sc[i]; vec4 A=textureGrad(tA,vec3(u,float(i)),X,Y), B=textureGrad(tB,vec3(u,float(i)),X,Y); vec2 n=(B.xy*2.-1.)*R; return Smp(pow(A.rgb,vec3(2.2))*tn[i],A.a,n,B.z,B.w); }
    // два повёрнутых отсчёта, смешанных по шуму: повтор плитки не читается
    Smp lay(int i, vec2 p){ float k=smoothstep(.42,.58,vn(p*.43+float(i)*5.)+(vn(p*3.1)-.5)*.22); Smp a=one(i,p,.3+float(i)), b; if(k<.01) return a; b=one(i,p*1.13+vec2(3.7,9.1),2.2+float(i)*1.7); if(k>.99) return b; return Smp(mix(a.c,b.c,k),mix(a.h,b.h,k),mix(a.n,b.n,k),mix(a.r,b.r,k),mix(a.ao,b.ao,k)); }
    void put(inout Smp o, inout float H, Smp s, float w){ float a=clamp((w*1.5-.5+(s.h-o.h)*.55+.0)*2.2+.5*step(.999,w)*2.,0.,1.)*step(.004,w); o=Smp(mix(o.c,s.c,a),mix(o.h,s.h,a),mix(o.n,s.n,a),mix(o.r,s.r,a),mix(o.ao,s.ao,a)); }
    vec2 gN; float gR, gAO;`,
    color: `
    vec2 P=vWP.xz; gX=dFdx(P); gY=dFdy(P); float n1=fb(P*.31), n2=fb(P*1.7+20.), n3=fb(P*5.3); Smp o=Smp(vec3(.3),.5,vec2(0.),1.,1.); float H=0.;
    #ifdef FAR_
      o=lay(5,P); float gw=smoothstep(.45,.62,n1)*.8; if(gw>.01) put(o,H,lay(4,P),gw); o.c*=.8+.45*fb(P*.05);
    #else
      vec2 uv=vec2((P.x-(${BOX.e0}.))/${BOX.w}.,(-P.y-(${BOX.n0}.))/${BOX.h}.); vec4 a=texture2D(m1,uv), b=texture2D(m2,uv); float wob=(n2-.5)*.9+(n3-.5)*.45, rd=a.x+wob, lat=abs(a.y);
      float roadW=smoothstep(.12,-.3,rd); if(roadW<.999){ o=lay(4,P); float dw=clamp(b.y*1.25-.15+(n1-.5)*1.3,0.,1.); if(dw>.004) put(o,H,lay(5,P),dw); float dirtW=smoothstep(.3,-.05,rd)*.45+smoothstep(.60,.78,n1)*.35; if(dirtW>.004) put(o,H,lay(3,P),clamp(dirtW,0.,1.)); }
      if(roadW>.003){ Smp g=lay(0,P); float k2=smoothstep(.4,.62,fb(P*.22+50.)); if(k2>.01){ Smp g2=lay(1,P); g=Smp(mix(g.c,g2.c,k2),mix(g.h,g2.h,k2),mix(g.n,g2.n,k2),mix(g.r,g2.r,k2),mix(g.ao,g2.ao,k2)); }
        float tw=1.-smoothstep(1.2,3.,a.z), cross=smoothstep(4.,9.,length(P))*smoothstep(5.,13.,length(P-vec2(26.,-102.))), al=b.z, wl=lat+(fb(vec2(al*.16,a.y>0.?3.:17.))-.5)*.55; // колея гуляет
        float t1=exp(-pow((wl-mix(.85,.95,tw))/.30,2.)), t2=exp(-pow((wl-1.55)/.22,2.))*smoothstep(.45,.65,fb(vec2(al*.07,41.)))*(1.-tw); float tr=clamp((t1*(.55+.75*vn(vec2(al*.11,3.)))+t2*.7)*mix(.35,1.,cross),0.,1.);
        float n4=fb(P*.55+31.), cs=smoothstep(.05,.85,b.w+(n2-.5)*.7+(n3-.5)*.5)*(1.-tr*.85);
        // накатанный след: мелкая светлая пыль, камень утоплен; местами в ней отпечаток протектора
        if(tr>.02){ Smp d=lay(3,P); float du=tr*smoothstep(.30,.62,n2*.5+n4*.5+tr*.25); vec3 sand=d.c*vec3(1.33,1.29,1.22); g.c=mix(g.c,sand,du*.72); g.n=mix(g.n*1.2,d.n*.8,du*.8); g.h=mix(g.h,.5,du*.7);
          float pr=du*smoothstep(.52,.68,fb(vec2(al*.12+60.,a.y>0.?5.:12.)))*(1.-smoothstep(.012,.05,max(length(gX),length(gY)))); if(pr>.02){ float x=(wl-.88)/.11, q=al*17.+abs(x)*1.6, w=abs(fract(q)-.5)*2., e=smoothstep(1.3,1.05,abs(x)); vec2 dl=normalize(vec2(dFdx(al),dFdy(al))+1e-6); g.c*=1.-pr*e*.24*smoothstep(.5,.75,w); g.n+=pr*e*.55*sign(fract(q)-.5)*smoothstep(.35,.6,w)*smoothstep(1.,.8,w)*vec2(.5,.85); } }
        else g.n*=1.25;
        g.c*=mix(1.,.55+.86*g.h,.85*(1.-tr*.6)); /* камни светлее, щели темнее */
        g.c*=.86+.30*fb(vec2(lat*1.6,al*.21)+9.); g.c=mix(g.c,g.c*vec3(1.10,1.02,.92),smoothstep(.4,.7,n1)*.8); // тёплые и холодные участки
        float damp=smoothstep(.60,.74,fb(P*.38+77.)+(n3-.5)*.16)*(1.-tr*.6); g.c*=1.-.30*damp; // сырые тёмные пятна
        put(o,H,g,roadW); if(cs>.02) { Smp k=lay(2,P*1.0); k.c*=vec3(1.04,1.0,.97)*(.60+.8*k.h); k.n*=1.5; put(o,H,k,cs*.92*roadW); }
        float mz=a.z<2.5?max(lat-.36,5.2-length(P)):a.z; float md=smoothstep(.22,-.2,mz+wob*.55)*smoothstep(.25,.5,vn(vec2(b.z*.35,1.))+.25); if(md>.003) put(o,H,lay(4,P),md); }
      float lo=smoothstep(.3,-.35,a.w+wob)+smoothstep(.5,0.,abs(rd+.18))*smoothstep(.5,.72,n1)*.8; if(lo>.003) put(o,H,lay(2,P),clamp(lo,0.,1.));
      o.c*=mix(1.,.72,smoothstep(.55,.0,b.x)*step(-.2,a.x)); // влажнее и темнее под забором
      o.c*=.86+.3*n1;
    #endif
    diffuseColor.rgb=o.c; gN=o.n; gR=clamp(o.r*.35+.65,0.,1.); gAO=o.ao;`,
    rough: 'roughnessFactor=gR;',
    normal: `{ vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(wn+vec3(gN.x,0.,-gN.y)*.8); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); diffuseColor.rgb*=mix(.62,1.,gAO); material_.x=0.; }`.replace('material_.x=0.;', ''),
  });
  const grp = new THREE.Group(), near = mat(false), farM = mat(true);

  const S = 4, nearCell = (e, n) => inBox(e, n) && field(F.road, e + 0.5, n + 0.5) < 1.7, normal = (e, n, q) => { const dx = (height(e + q, n) - height(e - q, n)) / (2 * q), dn = (height(e, n + q) - height(e, n - q)) / (2 * q), l = Math.hypot(dx, 1, dn); return [-dx / l, 1 / l, dn / l]; };
  const mesh = (pos, nor, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, near); m.receiveShadow = true; m.renderOrder = 1; m.matrixAutoUpdate = false; grp.add(m); return m; };

  const BIG = 8, bigs = new Map(), coarse = (e0, n0, key) => { let B = bigs.get(key); if (!B) bigs.set(key, B = { pos: [], nor: [], idx: [] }); const N = 6, d = CH / N, { pos, nor, idx } = B, v0 = pos.length / 3, from = idx.length; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const e = e0 + i * d, n = n0 + j * d; pos.push(e, height(e, n), -n); nor.push(...normal(e, n, 0.5)); } const w = N + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = v0 + j * w + i; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    const ring = []; for (let i = 0; i < N; i++) ring.push(i); for (let j = 0; j < N; j++) ring.push(j * w + N); for (let i = N; i > 0; i--) ring.push(N * w + i); for (let j = N; j > 0; j--) ring.push(j * w); ring.forEach((r, i) => { ring[i] = r + v0; }); const k0 = pos.length / 3; for (const r of ring) { pos.push(pos[r * 3], pos[r * 3 + 1] - 0.35, pos[r * 3 + 2]); nor.push(nor[r * 3], nor[r * 3 + 1], nor[r * 3 + 2]); } ring.forEach((r, i) => { const q = (i + 1) % ring.length; idx.push(r, k0 + i, ring[q], ring[q], k0 + i, k0 + q); }); return () => { const I = B.mesh.geometry.index; const n = N * N * 6 + ring.length * 6; I.array.fill(0, from, from + n); I.addUpdateRange(from, n); I.needsUpdate = true; }; };
  const fine = function* (e0, n0, was) {
    const pos = [], idx = [], nor = [], map = new Map();
    const vert = (e, n, h) => { const k = Math.round(e * 16) * 100003 + Math.round(n * 16); let v = map.get(k); if (v === undefined) { v = pos.length / 3; map.set(k, v); pos.push(e, h ?? height(e, n), -n); nor.push(...normal(e, n, 0.07)); } return v; };
    for (let j = 0; j < CH; j++) { for (let i = 0; i < CH; i++) {
      const e = e0 + i, n = n0 + j; if (!nearCell(e, n)) { const a = vert(e, n), b = vert(e + 1, n), c = vert(e + 1, n + 1), d = vert(e, n + 1); idx.push(a, b, c, a, c, d); continue; }

      const co = { l: !nearCell(e - 1, n), r: !nearCell(e + 1, n), b: !nearCell(e, n - 1), t: !nearCell(e, n + 1) }, hh = (u, v) => { const x = e + u / S, y = n + v / S; if (u === 0 && co.l) return lerp(height(e, n), height(e, n + 1), v / S); if (u === S && co.r) return lerp(height(e + 1, n), height(e + 1, n + 1), v / S); if (v === 0 && co.b) return lerp(height(e, n), height(e + 1, n), u / S); if (v === S && co.t) return lerp(height(e, n + 1), height(e + 1, n + 1), u / S); return height(x, y); };
      const q = []; for (let v = 0; v <= S; v++) for (let u = 0; u <= S; u++) q.push(vert(e + u / S, n + v / S, hh(u, v))); for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const w = S + 1, a = q[v * w + u], b = q[v * w + u + 1], c = q[v * w + w + 1 + u], d = q[v * w + w + u]; idx.push(a, b, c, a, c, d); }
    } yield; }
    mesh(pos, nor, idx); was();
  };
  const stones = pebbles(grp);
  for (let cy = 0; cy < BOX.h / CH; cy++) for (let cx = 0; cx < BOX.w / CH; cx++) {
    const e0 = BOX.e0 + cx * CH, n0 = BOX.n0 + cy * CH, was = coarse(e0, n0, `${cx / BIG | 0},${cy / BIG | 0}`); let rd = 99; for (let j = 0; j <= CH / STEP; j += 3) for (let i = 0; i <= CH / STEP; i += 3) rd = Math.min(rd, F.road[(cy * CH / STEP + j) * NX + cx * CH / STEP + i]);
    if (rd < 6) queue.add(e0 + CH / 2, n0 + CH / 2, 80, () => fine(e0, n0, was)); if (rd < 0.8) queue.add(e0 + CH / 2, n0 + CH / 2, 42, () => stones(e0, n0, cy * 97 + cx));
  }
  for (const B of bigs.values()) B.mesh = mesh(B.pos, B.nor, B.idx);
  {
    const pos = [], idx = [], nor = [], xs = [], ys = []; for (let v = -1500; v < BOX.e0; v += v < -300 ? 100 : 26) xs.push(v); for (let v = BOX.e0; v < BOX.e0 + BOX.w; v += 6) xs.push(v); for (let v = BOX.e0 + BOX.w; v < 1500; v += v > 300 ? 100 : 26) xs.push(v); for (let v = -1500; v < BOX.n0; v += v < -300 ? 100 : 26) ys.push(v); for (let v = BOX.n0; v < BOX.n0 + BOX.h; v += 6) ys.push(v); for (let v = BOX.n0 + BOX.h; v < 1500; v += v > 400 ? 100 : 12) ys.push(v);
    for (const n of ys) for (const e of xs) { pos.push(e, height(e, n), -n); const q = 4, dx = (height(e + q, n) - height(e - q, n)) / (2 * q), dn = (height(e, n + q) - height(e, n - q)) / (2 * q), l = Math.hypot(dx, 1, dn); nor.push(-dx / l, 1 / l, dn / l); }
    const w = xs.length; for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < w; i++) { if (xs[i] >= BOX.e0 && xs[i + 1] <= BOX.e0 + BOX.w && ys[j] >= BOX.n0 && ys[j + 1] <= BOX.n0 + BOX.h) continue; const a = j * w + i; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, farM); m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 1; grp.add(m);
  }
  {
    const g = new Geo(), dust = [0.30, 0.25, 0.185], mid = [0.2, 0.18, 0.125], side = [0.115, 0.115, 0.06];
    for (const r of FAR_ROADS) for (let i = 0; i + 1 < r.p.length; i++) {
      const [a, b] = [r.p[i], r.p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], K = Math.max(1, Math.round(l / 4)), P = (k, q, y) => { const e = a[0] + d[0] * k - d[1] * q, n = a[1] + d[1] * k + d[0] * q; return [e, height(e, n) + y, -n]; }, w = r.half, S = [[-w - 0.7, side, 0.02], [-w, dust, 0.07], [-0.35, dust, 0.09], [0, mid, 0.1], [0.35, dust, 0.09], [w, dust, 0.07], [w + 0.7, side, 0.02]];
      for (let k = 0; k < K; k++) { const k0 = -1 + (l + 2) * k / K, k1 = -1 + (l + 2) * (k + 1) / K; for (let j = 0; j + 1 < S.length; j++) { const [q0, c0, y0] = S[j], [q1, c1, y1] = S[j + 1]; g.quad(P(k0, q1, y1), P(k0, q0, y0), P(k1, q0, y0), P(k1, q1, y1), undefined, c0.map((v, i) => (v + c1[i]) / 2 * (0.92 + 0.16 * ((k * 0.618) % 1)))); } }
    }
    const m = new THREE.Mesh(g.build(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), { defines: { SOFT_ENV: 1, LITK: '1.6' } })); m.receiveShadow = true; m.renderOrder = 1; grp.add(m);
    for (const [e, n, a, b, t] of [[200, -70, 17, 23, 0.1], [-100, 219, 10, 9, 0]]) { const w = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(a, 1, b).rotateY(t), new THREE.MeshStandardMaterial({ color: 0x0f1a17, roughness: 0.08 })); w.position.set(e, height(e, n) + 0.12, -n); grp.add(w); }
  }
  return grp;
}
function quadTo(r, mat, rt, layer) { const s = quadTo.s ??= (() => { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); m.frustumCulled = false; s.add(m); return s; })(); s.children[0].material = mat; r.setRenderTarget(rt, layer); r.render(s, quadTo.c ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(null); }

function pebbles(grp) {
  const R = rng(77), shapes = [0, 1, 2, 3].map(k => { const g = new THREE.IcosahedronGeometry(1, k > 2 ? 0 : 1), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!m.has(key)) m.set(key, 0.68 + R() * 0.5); const s = m.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * (0.52 + k * 0.1), p.getZ(i) * s * (0.8 + k * 0.12)); } g.computeVertexNormals(); return g; });
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.95 }), { defines: { SOFT_ENV: 1 }, frag: 'float hh(vec3 p){ return fract(sin(dot(floor(p*160.),vec3(12.9,78.2,37.7)))*43758.5); }', color: 'diffuseColor.rgb*=.82+.3*hh(vWP);' }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), C = new THREE.Color(), gate = pl(2.6, 11.85);
  return function* (e0, n0, id) {
    const R = rng(7001 + id * 13), cells = [[], [], [], []], put = (e, n, ls, i) => { const s = ls < 0.1 ? 0.012 + R() ** 2 * 0.03 : 0.006 + R() ** 3 * 0.03; cells[s < 0.016 ? 3 : i % 3].push([e, height(e, n) + s * 0.12, -n, s, R()]); };
    for (let i = 0; i < CH * CH * 10; i++) { const e = e0 + R() * CH, n = n0 + R() * CH, rd = field(F.road, e, n), ls = field(F.loose, e, n); if (rd > 0.7 && ls > 0.2) continue; if (R() < Math.max(Math.exp(-Math.pow((rd + 0.15) / 0.4, 2)) * noise(e * 0.5, n * 0.5) * 1.12, ls < 0.2 ? 0.95 : 0, rd < -0.3 ? 0.13 : 0)) put(e, n, ls, i); if (i % 400 === 0) yield; }
    if (gate[0] >= e0 && gate[0] < e0 + CH && gate[1] >= n0 && gate[1] < n0 + CH) for (let i = 0; i < 2600; i++) { const [e, n] = pl(0.3 + R() * 4.6, 11.25 + R() * 1.2); put(e, n, 0, i); }

    const S2 = STEP * STEP, i0 = Math.round((e0 - BOX.e0) / STEP), j0 = Math.round((n0 - BOX.n0) / STEP); for (let j = j0; j < Math.min(NY - 1, j0 + CH / STEP); j++) { for (let i = i0; i < Math.min(NX - 1, i0 + CH / STEP); i++) { const c = F.coarse[j * NX + i]; if (c < 0.12) continue; for (let k = c * c * 34 * S2 + R(); k >= 1; k--) { const e = BOX.e0 + (i + R()) * STEP, n = BOX.n0 + (j + R()) * STEP, s = 0.009 + 0.022 * R() ** 2.2 + (R() < 0.03 ? 0.014 : 0); cells[3].push([e, height(e, n) + s * 0.1, -n, s, R(), 1]); } } if (j % 6 === 0) yield; }
    for (const [k, l] of cells.entries()) { if (!l.length) continue; const m = new THREE.InstancedMesh(shapes[k], mat, l.length); l.forEach(([x, y, z, s, r, gray], i) => { M.compose(V(x, y, z), q.setFromEuler(eu.set((r * 9 % 1 - 0.5) * 0.8, r * 40, (r * 17 % 1 - 0.5) * 0.8)), V(s, s, s)); m.setMatrixAt(i, M); const g = 0.30 + (r * 31 % 1) * 0.3; gray ? C.setRGB(g * 0.97, g * 0.93, g * 0.90) : C.setRGB(g * 1.04, g * 0.97, g * 0.88); m.setColorAt(i, C); }); m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = 17; m.renderOrder = 1; grp.add(m); yield; }
  };
}
