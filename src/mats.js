import * as THREE from 'three';
import { patch } from './gfx.js';

export const NOISE = `uniform sampler2D uNoise;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(uNoise,(i+f+.5)/512.).r; }
float fb(vec2 p){ return texture2D(uNoise,p/64.).g; }`;

export const PERTURB = k => `{ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vF),s1=dFdy(vF); vec3 N=normal, a_=cross(q1,N), b_=cross(N,q0); vec3 T=a_*s0.x+b_*s1.x, B=a_*s0.y+b_*s1.y; float d=max(dot(T,T),dot(B,B)); float sc=d==0.?0.:inversesqrt(d); normal=normalize(T*(scanN.x*${k}*sc)+B*(scanN.y*${k}*sc)+N*scanN.z); }`;

export async function createMats(load, meta) {
  const M = {};
  const set = async n => { const m = meta[n], o = {}; await Promise.all(m.files.map(async k => { if (k !== 'disp') { o[k] = await load(`tex/${n}/${k}.jpg`, k === 'color'); o[k].wrapS = o[k].wrapT = THREE.RepeatWrapping; } })); return { ...o, m }; };
  const std = async (name, scan, { rough = 1, nrm = 1, extra = '', roughX = '', pars = '', side = THREE.FrontSide, vert = '', begin = '', normalX = '', defines = {}, mix = 1, env = 1, metal = 0 } = {}) => {
    const t = await set(scan), avg = t.m.avg.map(v => Math.pow(Math.max(v, 12) / 255, 2.2)), k = (1 / t.m.size).toFixed(4);
    const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, vertexColors: true, side, envMapIntensity: env });
    M[name] = patch(m, {
      uniforms: { sC: { value: t.color }, sN: { value: t.normal }, sR: { value: t.rough ?? t.color } }, defines, vert: 'varying vec2 vF;' + vert, begin: 'vF=uv;' + begin,
      frag: `varying vec2 vF; uniform sampler2D sC,sN,sR; ${NOISE} vec3 scanN; float scanR; ${pars}`,
      color: `{ vec2 u=vF*${k}; vec3 s=texture2D(sC,u).rgb; scanN=texture2D(sN,u).xyz*2.-1.; scanR=${t.rough ? 'texture2D(sR,u).g' : '1.'}; vec3 rel=s/vec3(${avg.map(v => v.toFixed(4)).join()}); diffuseColor.rgb*=mix(vec3(1.),rel,${mix.toFixed(2)}); ${extra} }`,
      rough: `roughnessFactor=clamp(roughnessFactor*mix(.55,1.1,scanR),.05,1.); ${roughX}`, normal: normalX + PERTURB(nrm.toFixed(2)),
    });
    return M[name];
  };
  const dust = k => `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.20,.165),(.42*smoothstep(.55,.0,vWP.y-fb(vWP.xz*1.7)*.4)+.08*fb(vWP.xz*.9+vWP.y))*${k});`;
  await Promise.all([
    std('brick_light', 'brick_light', { extra: 'float bl=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(bl)*vec3(1.08,.97,.84),diffuseColor.rgb,.35)*(.78+.2*fb(vF*.6));' }), std('brick_dark', 'brick_dark', {}),
    std('wood_brown', 'wood_brown', { rough: 0.75, extra: 'diffuseColor.rgb*=.72+.5*fb(vec2(vF.x*3.1,vF.y*.22)); diffuseColor.rgb*=mix(.75,1.,smoothstep(.2,1.6,vWP.y));' }),
    std('wood_old', 'wood_old', { extra: 'diffuseColor.rgb*=.75+.5*fb(vec2(vF.x*2.,vF.y*.3));' }),
    std('blue_boards', 'wood_painted_blue', { rough: 0.85, mix: 0.5, extra: 'diffuseColor.rgb*=.8+.35*fb(vec2(vF.x*4.,vF.y*.4));' }),
    std('plaster', 'plaster', { mix: 0.8, extra: 'diffuseColor.rgb*=.82+.3*fb(vF*.5); ' + dust('1.') }),
    std('siding', 'metal_painted', { rough: 0.62, mix: 0.12, nrm: 0.3, extra: 'diffuseColor.rgb*=.9+.18*fb(vF*vec2(.6,1.4)); ' + dust('.8') }),
    std('trim', 'metal_painted', { rough: 0.55, mix: 0.25, nrm: 0.3, extra: 'diffuseColor.rgb*=.85+.25*fb(vF*1.3);' }),
    std('tile', 'metal_painted', { rough: 0.5, mix: 0.25, nrm: 0.4, extra: 'float w_=fb(vF*vec2(.5,.35)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.6+vec3(.10,.10,.09),.35*w_);' }),
    std('slate', 'roof_slate', { mix: 0.8, extra: 'diffuseColor.rgb*=.75+.4*fb(vF*.7);' }),
    std('concrete', 'concrete_pole', { rough: 0.95, mix: 0.9, extra: 'diffuseColor.rgb*=.78+.4*fb(vec2(vF.x*6.,vF.y*.5)); ' + dust('.8') }),
    std('strip', 'concrete_strip', { extra: dust('1.') }), std('logs', 'logs', { mix: 0.9 }), std('rust', 'metal_rust', { rough: 0.95, mix: 0.9 }),
    std('steel', 'metal_painted', { rough: 0.5, mix: 0.3, nrm: 0.5, extra: dust('.6') }),

    std('sheet', 'metal_painted', { env: 0.8, rough: 0.6, mix: 0.4, nrm: 0.55, side: THREE.DoubleSide, vert: 'attribute vec2 pn; varying vec2 vPn;', begin: 'vPn=pn;', defines: { LITK: '(dot(vPn,vPn)<.1?1.:smoothstep(-.01,.05,dot(vPn,uSunDir.xz)*(gl_FrontFacing?1.:-1.)))' }, pars: 'float gScr; varying vec2 vPn;', normalX: 'if(dot(vPn,vPn)>.1){ float fk=smoothstep(.12,.5,fwidth(vF.x)/.115); normal=normalize(mix(normal,(viewMatrix*vec4(vec3(vPn.x,0.,vPn.y)*(gl_FrontFacing?1.:-1.),0.)).xyz,fk)); }', roughX: 'roughnessFactor=mix(roughnessFactor,.95,gScr);', extra: `
      vec2 f=vF; float hgt=f.y, N1=fb(f*vec2(.55,.8)), str=fb(vec2(f.x*9.,f.y*.7)), fine=fb(f*vec2(23.,11.)), lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(1.05,1.05,1.)+vec3(.035,.04,.036),clamp(N1*.5-.14+.16*str,0.,.4)*.4); diffuseColor.rgb*=.80+.3*str;
      float sp=smoothstep(.30,.0,hgt-fine*.26-(N1-.35)*.55-(vn(vec2(f.x*.8,2.))-.5)*.22); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.125),sp*.5);
      float ru=smoothstep(.62,.8,fine+.45*smoothstep(.09,.0,hgt)-.12)*smoothstep(.5,.0,hgt)*.7; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.075,.028),ru);
      float scr=smoothstep(.84,.90,vn(vec2(f.x*3.+f.y*5.,f.y*160.))*vn(f*vec2(1.7,1.1)+3.)*1.6); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.9+.03,scr*.10);
      float yy=min(abs(hgt-.42),abs(hgt-1.55)), sw=1.-smoothstep(.0055,.0085,length(vec2(mod(f.x,.23)-.017,yy))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.30),sw*.75); gScr=sp;` }),
  ]);
  M.glass = patch(new THREE.MeshStandardMaterial({ color: 0x11161a, roughness: 0.06, envMapIntensity: 1.6 }), { normal: 'normal=normalize(normal+.012*sin(vWP*9.));' });
  M.curtain = new THREE.MeshStandardMaterial({ color: 0xb9b6ac, roughness: 1 }); M.white = new THREE.MeshStandardMaterial({ color: 0xdfe0da, roughness: 0.4 });
  M.set = set; M.std = std; return M;
}
