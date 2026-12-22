import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { SUN } from './layout.js';
import { G, pass } from './gfx.js';

function fitSH(renderer, tex) {
  const W = 64, H = 32, h = tex.image.height, mip = Math.log2(h) - 2, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { e: { value: tex } }, vertexShader: 'in vec3 position; in vec2 uv; out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; precision highp sampler2D;
    #define texture2D texture
    #define ENVMAP_TYPE_CUBE_UV
    #define CUBEUV_TEXEL_WIDTH ${1 / (3 * Math.max(2 ** mip, 7 * 16))}
    #define CUBEUV_TEXEL_HEIGHT ${1 / h}
    #define CUBEUV_MAX_MIP ${mip.toFixed(1)}
    ${THREE.ShaderChunk.cube_uv_reflection_fragment}
    in vec2 u; out vec4 o; uniform sampler2D e; void main(){ float a=u.x*6.2831853, t=(u.y-.5)*3.14159265; o=textureCubeUV(e,vec3(cos(t)*cos(a),sin(t),cos(t)*sin(a)),1.); }` });
  const px = new Float32Array(W * H * 4); pass(renderer, m, rt); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); rt.dispose(); m.dispose();
  const N = 9, A = Array.from({ length: N }, () => new Float64Array(N + 3)), P = []; let avg = 0, sw = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = (i + 0.5) / W * 2 * Math.PI, t = ((j + 0.5) / H - 0.5) * Math.PI, w = Math.cos(t), x = w * Math.cos(a), y = Math.sin(t), z = w * Math.sin(a), b = [1, x, y, z, x * y, y * z, x * z, x * x - z * z, y * y], c = px.subarray((j * W + i) * 4, (j * W + i) * 4 + 3); P.push([b, c, w]); avg += w * (c[0] + c[1] + c[2]) / 3; sw += w; for (let r = 0; r < N; r++) { for (let q = 0; q < N; q++) A[r][q] += w * b[r] * b[q]; for (let q = 0; q < 3; q++) A[r][N + q] += w * b[r] * c[q]; } }
  for (let i = 0; i < N; i++) { let p = i; for (let r = i; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < N; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let q = i; q < N + 3; q++) A[r][q] -= k * A[i][q]; } }
  G.uSH.value.forEach((v, i) => v.set(A[i][N] / A[i][i], A[i][N + 1] / A[i][i], A[i][N + 2] / A[i][i])); if (G.uSH.value.some(v => !Number.isFinite(v.x + v.y + v.z)) || !(avg > 0)) throw new Error('рассеянный свет неба не посчитался');
  avg /= sw; let e2 = 0, mx = 0; for (const [b, c, w] of P) for (let q = 0; q < 3; q++) { let s = 0; G.uSH.value.forEach((v, i) => { s += v.getComponent(q) * b[i]; }); const e = Math.abs(s - c[q]) / avg; e2 += w * e * e / 3; mx = Math.max(mx, e); }
  return { avg: +avg.toFixed(4), rms: +Math.sqrt(e2 / sw).toFixed(4), max: +mx.toFixed(4) };
}

export async function createSky(renderer, scene, load, S = { a: { u: 0.6, el: 9.14 } }) {
  const [hdr, A, B] = await Promise.all([new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync('assets/hdri/sky_a_2k.hdr'), load('hdri/sky_a_top.jpg', true), load('hdri/clouds_top.jpg', true)]);
  for (const t of [A, B]) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  hdr.wrapS = THREE.RepeatWrapping; hdr.minFilter = hdr.magFilter = THREE.LinearFilter; hdr.generateMipmaps = false;

  const d = hdr.image.data, w = hdr.image.width, h = hdr.image.height, f = THREE.DataUtils.fromHalfFloat; let s = [0, 0, 0], k = 0; const flip = hdr.flipY ? 1 : 0;
  for (let y = 0; y < h / 2; y += 8) { const c = Math.sin(Math.PI * (h / 2 - y) / h - Math.PI / 2 + Math.PI / 2), cs = Math.cos(Math.PI * (h / 2 - y) / h); for (let x = 0; x < w; x += 8) { const i = (y * w + x) * 4, L = Math.max(f(d[i]), f(d[i + 1]), f(d[i + 2])); if (L > 40) continue; const q = c * cs; for (let j = 0; j < 3; j++) s[j] += Math.min(f(d[i + j]), 4) * q; k += q; } }
  s = s.map(v => v / k); const lum = s[0] * 0.21 + s[1] * 0.72 + s[2] * 0.07, U = { t: { value: hdr }, k: { value: 0.33 / lum }, cap: { value: 1.6 }, sA: { value: new THREE.Vector2(S.a.u, S.a.el) } };
  const MAP = `const float PI=3.14159265; vec2 sk(vec3 d, vec2 s){ float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.))*180./PI; float r=s.y/${SUN.el.toFixed(2)}; el=el<${SUN.el.toFixed(2)}?el*r:mix(el*r+0.,el,smoothstep(${SUN.el.toFixed(2)},60.,el)); return vec2(s.x+(az-(${(SUN.az * Math.PI / 180 - 2 * Math.PI).toFixed(5)}))/(2.*PI), .5+max(el,.35)/180.); }`;
  const rt = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter }); rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  const env = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'in vec3 position; in vec2 uv; out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; uniform float k,cap; uniform vec2 sA; ${MAP}
    void main(){ float a=(u.x-.5)*6.2831853, e=(u.y-.5)*PI; vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)); vec3 c=min(texture(t,sk(d,sA)).rgb*k,vec3(cap)); c*=vec3(1.07,1.,.90); vec3 g=vec3(.125,.112,.085); o=vec4(mix(g,c,smoothstep(-.02,.03,d.y)),1.); }` });
  const q = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), env); m.frustumCulled = false; q.add(m); renderer.setRenderTarget(rt); renderer.render(q, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(null);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(rt.texture).texture; pm.dispose(); hdr.dispose(); const sh = fitSH(renderer, scene.environment); G.uSH.value.forEach(v => { v.x *= 1.17; v.y *= 1.01; v.z *= 0.84; }); 
  const V_ = { tA: { value: A }, tB: { value: B }, sA: U.sA, sB: { value: new THREE.Vector2(340 / 1500, 105) }, gain: { value: 0.62 }, cloud: { value: 0.7 }, uSunDir: G.uSunDir, uSunCol: G.uSunCol, uHaze: G.uHaze };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: V_, vertexShader: 'in vec3 position; uniform mat4 projectionMatrix,modelViewMatrix; out vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: `precision highp float; in vec3 d; out vec4 o; uniform sampler2D tA,tB; uniform vec2 sA,sB; uniform float gain,cloud; uniform vec3 uSunDir,uSunCol,uHaze; ${MAP}
    void main(){ vec3 D=normalize(d); vec2 a=sk(D,sA); a.y=(a.y-.5)*2.; float eD=asin(clamp(D.y,-1.,1.))*180./PI; vec2 b=vec2(sB.x+(atan(D.x,-D.z)*180./PI-sB.y)/360.,min(eD*1.35+1.5,44.)/90.); vec3 c=textureLod(tA,a,0.).rgb; vec3 q=textureLod(tB,b,0.).rgb; 
      float s=max(dot(D,uSunDir),0.), cl=smoothstep(.50,.92,q.r/max(q.b,.001))*smoothstep(.12,.4,q.r)*smoothstep(1.,7.,eD)*(1.-smoothstep(24.,31.,eD))*cloud; float lq=dot(q,vec3(.3,.5,.2)); c*=gain*vec3(1.16,.96,1.02); c=mix(c,mix(vec3(.62,.62,.68),vec3(1.12,.98,.84),smoothstep(.2,.85,lq))*(.72+.9*pow(s,6.)),cl); c+=uSunCol*(pow(s,5.)*.16+pow(s,28.)*.5+pow(s,400.)*3.+smoothstep(.99988,.99994,s)*60.);
      c=mix(c,uHaze+uSunCol*(pow(s,5.)*.35+pow(s,28.)*.9),smoothstep(.16,-.01,D.y)*.55); o=vec4(c,1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = 1000; dome.onBeforeRender = () => {}; scene.add(dome); return { dome, U: V_, lum, avg: s, sh };
}
