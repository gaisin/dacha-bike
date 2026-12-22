import * as THREE from 'three';
import { SUN, FENCES, HOUSES, TREES } from './layout.js';
import { V } from './lib.js';
import { BOX } from './area.js';
import { SHADOW_GLSL } from './shadow.js';

const az = SUN.az * Math.PI / 180, el = SUN.el * Math.PI / 180;
export const SUN_DIR = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
export const VIS = { x0: BOX.e0, z0: -(BOX.n0 + BOX.h), w: BOX.w, h: BOX.h };

export const G = {
  uTime: { value: 0 }, uVis: { value: null }, uSunDir: { value: SUN_DIR }, uSunCol: { value: new THREE.Color(1, 0.8, 0.55) },
  uHaze: { value: new THREE.Color(0.62, 0.72, 0.86) }, uBounce: { value: new THREE.Color(0.155, 0.168, 0.178) }, uDyn: { value: null }, uDynM: { value: new THREE.Matrix4() }, uFogK: { value: 0.0016 }, uNoise: { value: null },
  uSH: { value: Array.from({ length: 9 }, () => V(0, 0, 0)) },
};
const C = THREE.ShaderChunk;
export function installChunks() {
  const swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error('three изменился, не найдено место в чанке ' + k); C[k] = C[k].replace(a, b); };

  swap('envmap_physical_pars_fragment', 'vec3 getIBLIrradiance(', `uniform vec3 uSH[9];
  vec3 skySH(vec3 d){ return max(vec3(0.),uSH[0]+uSH[1]*d.x+uSH[2]*d.y+uSH[3]*d.z+uSH[4]*(d.x*d.y)+uSH[5]*(d.y*d.z)+uSH[6]*(d.x*d.z)+uSH[7]*(d.x*d.x-d.z*d.z)+uSH[8]*(d.y*d.y)); }
  vec3 getIBLIrradiance(`);
  swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );', 'vec3 envMapColor = skySH( worldNormal );');
  swap('envmap_physical_pars_fragment', 'return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor * envMapIntensity;');
  swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', `
      #ifdef SOFT_ENV
        vec3 envMapColor = skySH( reflectVec );
      #else
        vec3 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness ).rgb;
      #endif`);
  swap('envmap_physical_pars_fragment', 'return envMapColor.rgb * envMapIntensity;', 'return envMapColor * envMapIntensity;');
  C.fog_pars_vertex = 'varying vec3 vWP;\nuniform float uTime;';
  C.fog_vertex = 'vec4 wp4_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp4_=instanceMatrix*wp4_;\n#endif\nvWP=(modelMatrix*wp4_).xyz;';
  C.fog_pars_fragment = `#ifndef LITK
  #define LITK 1.
  #endif
  #ifdef LEAF
  #define SUNLIT true
  #else
  #define SUNLIT ( dot( geometryNormal, directLight.direction ) > 0. )
  #endif
  varying vec3 vWP; uniform float uTime,uFogK; uniform sampler2D uVis,uDyn; uniform vec3 uSunDir,uSunCol,uHaze,uBounce; uniform mat4 uDynM;
  float skyVis(vec3 p, vec3 n){
    vec2 uv=(p.xz+n.xz*.32-vec2(${VIS.x0}.,${VIS.z0}.))/vec2(${VIS.w}.,${VIS.h}.); if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 1.; uv.y=1.-uv.y; // камера карты смотрит вниз, север (z0) у неё сверху
    vec4 v=texture2D(uVis,uv); float y=p.y; float r=y<1.?mix(v.x,v.y,clamp(y,0.,1.)):y<2.5?mix(v.y,v.z,(y-1.)/1.5):mix(v.z,v.w,clamp((y-2.5)/3.,0.,1.)); return mix(r,1.,clamp((y-5.5)/4.,0.,1.));
  }
  vec3 hazeColor(vec3 d){ float s=max(dot(d,uSunDir),0.); return uHaze+uSunCol*(pow(s,5.)*.35+pow(s,28.)*.9); }`;
  C.fog_fragment = `#ifdef USE_FOG
  { vec3 d_=vWP-cameraPosition; float L_=length(d_); float s_=max(dot(d_/L_,uSunDir),0.); float f_=1.-exp(-L_*uFogK*(1.+2.6*pow(s_,4.))); gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeColor(d_/L_),f_); }
  #endif`;
  C.shadowmap_pars_fragment += SHADOW_GLSL;

  swap('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if( receiveShadow && SUNLIT ) directLight.color *= LITK * sunShadow( inverseTransformDirection( nonPerturbedNormal, viewMatrix ) );');

  C.lights_fragment_maps = C.lights_fragment_maps + `
  #if defined( LEAF ) && NUM_DIR_LIGHTS > 0
  { float back=max(0.,-dot(geometryNormal,directLight.direction)); vec3 tc=pow(max(material.diffuseColor,vec3(.0001)),vec3(.62,.55,.95))*vec3(1.02,1.12,.42); float vs=pow(max(dot(-geometryViewDir,directLight.direction),0.),3.);
    reflectedLight.directDiffuse+=directLight.color*(back*.62+vs*.5)*RECIPROCAL_PI*tc*leafThin; }
  #endif
  #if defined( RE_IndirectDiffuse )
  { vec3 wn_=inverseTransformDirection(geometryNormal,viewMatrix); float sv_=skyVis(vWP,wn_);
    #ifdef LEAF
    sv_*=leafAO;
    #endif
    #ifdef USE_ENVMAP
    iblIrradiance=iblIrradiance*sv_+uBounce*(1.-sv_)*2.2*(.5+.5*clamp(vWP.y*.4+.4,0.,1.)); radiance*=mix(.25,1.,sv_)*sv_;
    #endif
  }
  #endif`;
}

export function makeNoise() {
  const N = 512, d = new Uint8Array(N * N * 4), rnd = (() => { let s = 12345; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; })(), g = new Float32Array(N * N);
  for (const [cells, amp] of [[64, 0.5], [128, 0.27], [256, 0.15], [512, 0.08]]) { const l = Float32Array.from({ length: cells * cells }, rnd), k = cells / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x * k, Y = y * k, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = j * cells, b = (j + 1) % cells * cells, q = (i + 1) % cells; g[y * N + x] += amp * ((l[a + i] * (1 - u) + l[a + q] * u) * (1 - v) + (l[b + i] * (1 - u) + l[b + q] * u) * v); } }
  for (let i = 0; i < N * N; i++) { d[i * 4] = rnd() * 255.99; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; G.uNoise.value = t;
}
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, G); };

export function patch(m, parts = {}) {
  const { vert = '', begin = '', frag = '', color = '', rough = '', normal = '', uniforms = {}, defines = {} } = parts;
  m.defines = { ...(m.defines ?? {}), ...defines };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <fog_pars_vertex>', `#include <fog_pars_vertex>\n${vert}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${begin}`);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${frag}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${rough}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`);
  };
  const key = JSON.stringify([vert, begin, frag, color, rough, normal]); m.customProgramCacheKey = () => key; return m;
}

const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
export function pass(r, mat, target) { quad.material = mat; r.setRenderTarget(target); r.render(quadScene, quadCam); }
const fs = (frag, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; ${frag}`, ...extra });

export function buildVis(renderer, groundY) {
  const W = VIS.w * 6, H = VIS.h * 6, s = new THREE.Scene(), hm = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mat = v => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying float y; void main(){ gl_FragColor=vec4(y,${v.toFixed(2)},0.,1.); }` }), solid = mat(1), soft = mat(0.5);
  const box = (cx, cz, w, h, d, yaw, m = solid) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(cx, h / 2, cz); b.rotation.y = yaw; s.add(b); };
  for (const f of FENCES) if (f.kind !== 'forged' && f.kind !== 'mesh') for (let i = 0; i + 1 < f.p.length; i++) { const [a, b] = [f.p[i], f.p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); box((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, 0.2, f.h + (f.base ?? 0) + (f.lift ?? 0), L, Math.atan2(b[0] - a[0], -(b[1] - a[1]))); }
  for (const h of HOUSES) { const yaw = -h.az * Math.PI / 180, o = h.over ?? 0.4; box(h.c[0], -h.c[1], h.w, h.eave, h.d, yaw); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), solid); const g = new THREE.Mesh(new THREE.BoxGeometry(h.w + 2 * o, 0.1, h.d + 2 * o), soft); g.position.set(h.c[0], h.eave - 0.08, -h.c[1]); g.rotation.y = yaw; s.add(g); p.scale.set(h.w, h.ridge - h.eave, h.d); p.position.set(h.c[0], (h.eave + h.ridge) / 2, -h.c[1]); p.rotation.y = yaw; s.add(p); }
  for (const t of TREES) { const m = new THREE.Mesh(t.k === 'spruce' ? new THREE.ConeGeometry(t.r * 0.8, t.h, 10) : new THREE.SphereGeometry(1, 12, 8), soft); if (t.k === 'spruce') m.position.set(t.p[0], t.h / 2, -t.p[1]); else { m.scale.set(t.r * 0.8, t.h * 0.36, t.r * 0.8); m.position.set(t.p[0], t.h * 0.6, -t.p[1]); } s.add(m); }
  const cam = new THREE.OrthographicCamera(VIS.x0, VIS.x0 + VIS.w, -VIS.z0, -(VIS.z0 + VIS.h), 0.1, 100); cam.position.set(0, 50, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(hm); renderer.clear(); renderer.render(s, cam);
  let vis = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const m = fs(`uniform sampler2D h; const vec2 S=vec2(${VIS.w}.,${VIS.h}.);
  void main(){ vec4 lv=vec4(.05,1.,2.5,5.5), acc=vec4(0.);
    for(int a=0;a<20;a++){ float t=(float(a)+.5)/20.*6.28318; vec2 d=vec2(cos(t),sin(t)); vec4 mx=vec4(0.); 
      for(int i=0;i<18;i++){ float r=.18*pow(1.29,float(i)); vec4 q=textureLod(h,vUv+d*r/S,0.); vec4 e=max(vec4(0.),vec4(q.x)-lv)/r; e=e/sqrt(1.+e*e)*q.y; mx=max(mx,e); }
      acc+=1.-mx*mx*.55-mx*.45; }
    o=clamp(acc/20.,0.,1.); }`, { h: { value: hm.texture } });
  pass(renderer, m, vis); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); hm.dispose(); G.uVis.value = vis.texture; return vis;
}

export function buildSun(scene) { const sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.copy(SUN_DIR); scene.add(sun, sun.target); return sun; }

export class RiderShadow {
  constructor() { this.rt = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.cam = new THREE.OrthographicCamera(-1.5, 1.5, 1.7, -1.3, 0.5, 30); this.mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, blending: THREE.NoBlending }); this.mat.onBeforeCompile = () => {}; G.uDyn.value = this.rt.texture; }
  render(r, obj, at) { const c = this.cam; c.position.copy(at).addScaledVector(SUN_DIR, 8); c.lookAt(at); c.updateMatrixWorld(); G.uDynM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const s = this.scene ??= Object.assign(new THREE.Scene(), { overrideMaterial: this.mat }), parent = obj.parent, vis = obj.visible; s.add(obj); obj.visible = true; r.setRenderTarget(this.rt); r.setClearColor(0xffffff, 1); r.clear(); if (this.on !== false) r.render(s, c); r.setRenderTarget(null); obj.visible = vis; parent?.add(obj); }
}

export class Post {
  constructor(renderer) {
    this.r = renderer; const L = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
    this.ao = new THREE.WebGLRenderTarget(4, 4, { ...L, type: THREE.UnsignedByteType }); this.ao2 = this.ao.clone(); this.b = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, L)); this.u = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, L));
    const U = this.U = { d: { value: null }, px: { value: new THREE.Vector2() }, ip: { value: new THREE.Matrix4() }, nf: { value: new THREE.Vector2() }, P: { value: new THREE.Vector2() } };
    const dep = 'uniform sampler2D d; uniform vec2 px,nf,P; float lin(vec2 u){ float z=texture(d,u).x*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); } vec3 pos(vec2 u){ vec2 S=vec2(textureSize(d,0)); u=(floor(u*S+.02)+.5)/S; float z=lin(u); return vec3((u*2.-1.)*P*z,-z); }';
    this.mAO = fs(`${dep} void main(){ vec3 p=pos(vUv); if(-p.z>90.){ o=vec4(1.); return; }
      vec3 a=pos(vUv+vec2(px.x,0.))-p, b=p-pos(vUv-vec2(px.x,0.)), c=pos(vUv+vec2(0.,px.y))-p, e=p-pos(vUv-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(e.z)?c:e));
      float R=.55, s=0., an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, sr=min(R/(P.y*-p.z)*.5,.12);
      for(int i=0;i<11;i++){ float k=(float(i)+.5)/11., t=an+float(i)*2.39996; vec2 q=vUv+vec2(cos(t)*P.y/P.x,sin(t))*k*sr; vec3 v=pos(q)-p; float l2=dot(v,v); s+=max(0.,dot(v,n)-.012*-p.z*.12-.008)/(l2+.012)*max(0.,1.-l2/(R*R*1.6)); }
      float ao=clamp(1.-s*.052*2.6,0.,1.); o=vec4(mix(ao,1.,smoothstep(60.,90.,-p.z)),clamp(-p.z/90.,0.,1.),0.,1.); }`, U);
    this.mBl = fs(`uniform sampler2D t; uniform vec2 dir; void main(){ vec4 c=texture(t,vUv); float s=c.x, w=1.; for(int i=-3;i<=3;i++) if(i!=0){ vec4 q=texture(t,vUv+dir*float(i)); float k=max(0.,1.-abs(q.y-c.y)/(c.y*.05+.0015)); s+=q.x*k; w+=k; } o=vec4(s/w,c.y,0.,1.); }`, { t: { value: null }, dir: { value: new THREE.Vector2() } });
    this.mDn = fs(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 q=vec2(i&1,i>>1)*2.-1.; vec3 s=min(texture(t,vUv+q*px*.5).rgb,vec3(30.)); if(th>0.){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(th,th*2.5,l); } c+=s; } o=vec4(c*.25,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.mUp = fs(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) c+=texture(t,vUv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.+texture(b,vUv).rgb,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.look = { exp: { value: 1.12 }, sat: { value: 1.06 }, con: { value: 1.04 }, lift: { value: new THREE.Vector3(0.006, 0.010, 0.022) }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.16 }, blm: { value: 0.05 }, aoK: { value: 1 }, sharp: { value: 0.22 }, dbg: { value: 0 } };
    this.mOut = fs(`uniform sampler2D t,a,g; uniform vec2 px; uniform float exp_,sat,con,vig,blm,aoK,sharp,dbg,tm; uniform vec3 lift,gain;
      vec3 film(vec3 x){ x=max(vec3(0.),x); vec3 a=x*(x*1.36+.047), b=x*(x*.96+.56)+.14; return clamp(a/b,0.,1.); } // мягкая плёночная кривая: тени приподняты, свет сворачивается
      vec3 tone(vec3 c){ vec3 f=film(c); float l=dot(c,vec3(.2126,.7152,.0722)); vec3 fl=film(vec3(l))*(c/max(l,1e-4)); return mix(f,min(fl,vec3(1.)),.28); }
      void main(){ vec3 c=texture(t,vUv).rgb; vec3 n=texture(t,vUv+vec2(0.,px.y)).rgb+texture(t,vUv-vec2(0.,px.y)).rgb+texture(t,vUv+vec2(px.x,0.)).rgb+texture(t,vUv-vec2(px.x,0.)).rgb; vec3 lo=min(c,n*.25)*.6; c=max(c+(c-n*.25)*sharp*step(max(c.r,c.g),6.),lo);
        float ao=mix(1.,texture(a,vUv).x,aoK); float lum=dot(c,vec3(.3,.6,.1))*exp_; ao=mix(ao,1.,smoothstep(.5,2.,lum)*.6); c*=mix(vec3(ao),vec3(1.),vec3(.06,.03,0.)*(1.-ao)); 
        c+=texture(g,vUv).rgb*blm; c*=exp_*gain; vec2 q=vUv-.5; c*=1.-dot(q,q)*vig*2.;
        c=tone(c); c=pow(c,vec3(1./2.2)); c=(c-.5)*con+.5; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=c*(1.-lift)+lift; 
        c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+tm))-.5)*.011; if(dbg>.5) c=vec3(texture(a,vUv).x); o=vec4(clamp(c,0.,1.),1.); }`,
      { t: { value: null }, a: { value: null }, g: { value: null }, px: { value: new THREE.Vector2() }, tm: { value: 0 }, exp_: this.look.exp, ...this.look });
  }
  size(w, h) { if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.main.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.ao.setSize(a, b); this.ao2.setSize(a, b); this.b.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.u.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); }
  render(scene, cam) {
    const { r, U } = this; r.setRenderTarget(this.main); r.setClearColor(0, 1); r.clear(); r.render(scene, cam);
    U.d.value = this.main.depthTexture; U.px.value.set(1 / this.ao.width, 1 / this.ao.height); U.nf.value.set(cam.near, cam.far); const ty = Math.tan(cam.fov * Math.PI / 360); U.P.value.set(ty * cam.aspect, ty); pass(r, this.mAO, this.ao);
    const B = this.mBl.uniforms; B.t.value = this.ao.texture; B.dir.value.set(1 / this.ao.width, 0); pass(r, this.mBl, this.ao2); B.t.value = this.ao2.texture; B.dir.value.set(0, 1 / this.ao.height); pass(r, this.mBl, this.ao);
    let src = this.main, D = this.mDn.uniforms; this.b.forEach((t, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.th.value = i ? 0 : 2.2 / this.look.exp.value; pass(r, this.mDn, t); src = t; });
    const Q = this.mUp.uniforms; let up = this.b[4]; for (let i = 3; i >= 0; i--) { Q.t.value = up.texture; Q.b.value = this.b[i].texture; Q.px.value.set(1 / up.width, 1 / up.height); pass(r, this.mUp, this.u[i]); up = this.u[i]; }
    const O = this.mOut.uniforms; O.t.value = this.main.texture; O.a.value = this.ao.texture; O.g.value = up.texture; O.px.value.set(1 / this.w, 1 / this.h); O.tm.value = (O.tm.value + 0.37) % 1; pass(r, this.mOut, null);
  }
}
