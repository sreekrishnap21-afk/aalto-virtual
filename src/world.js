import * as THREE from 'three';
import { mergeColored, box, cyl, cone, ico, mat4, prng, cards, leafTex } from './geo.js';

// Shared uniforms: one write per frame drives the whole campus through the year.
export const U = {
  uSnow: { value: 0 }, uLeaf: { value: 1 }, uGold: { value: 0 }, uGreen: { value: 1 }, uLitter: { value: 0 }, uIce: { value: 0 },
  uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uSky: { value: new THREE.Color('#9cc3e0') }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() },
};
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.13+7.)*.28+vn(p*4.31+3.)*.17;}`;
const UDEF = 'uniform float uWet,uSnow,uLeaf,uGold,uGreen,uLitter,uIce,uNight,uTime;uniform vec3 uSky,uSun,uSunC;';
export function patch(mat, { vPars = '', vMain = '', fPars = '', fColor = '', fEmit = '', uniforms = {} }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + UDEF + '\nvarying vec3 vW;varying vec3 vWN;\n' + vPars)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vMain}
      vec4 wp4=vec4(transformed,1.);vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
      wp4=instanceMatrix*wp4;wn=mat3(instanceMatrix)*wn;
      #endif
      vW=(modelMatrix*wp4).xyz;vWN=normalize(mat3(modelMatrix)*wn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + UDEF + '\nvarying vec3 vW;varying vec3 vWN;\n' + NOISE + fPars)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + fColor)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + fEmit);
  };
  mat.customProgramCacheKey = () => vMain + fColor + fEmit;
  return mat;
}
export const SNOWCAP = `{float sn=smoothstep(.35,.75,vWN.y+fbm(vW.xz*1.7)*.3-.15)*smoothstep(.05,.6,uSnow);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.94,1.),sn);}`;
export const propMat = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { fColor: SNOWCAP });

const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
export { pairs };

export class World {
  constructor(d, scene, q) {
    this.d = d; this.S = d.S; this.N = d.N; this.step = 2 * d.S / (d.N - 1); this.scene = scene; this.q = q;
    const b = Uint8Array.from(atob(d.ground), c => c.charCodeAt(0)); this.G = new Int16Array(b.buffer);
    this.R = 2 * d.S; this.roof = new Float32Array(this.R * this.R).fill(-99); this.platforms = [];
  }
  ground(x, z) {
    const N = this.N, G = this.G; let i = (z + this.S) / this.step, j = (x + this.S) / this.step;
    i = Math.min(Math.max(i, 0), N - 1.001); j = Math.min(Math.max(j, 0), N - 1.001);
    const a = i | 0, b = j | 0, u = i - a, v = j - b, k = a * N + b;
    return (G[k] * (1 - u) * (1 - v) + G[k + N] * u * (1 - v) + G[k + 1] * (1 - u) * v + G[k + N + 1] * u * v) / 100;
  }
  paved(x, z) { if (!this.pm1) { const c = document.createElement('canvas'); c.width = c.height = 900; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.m1, 0, 0, 900, 900); this.pm1 = g.getImageData(0, 0, 900, 900).data; } const i = ((z + 900) / 2 | 0) * 900 + ((x + 900) / 2 | 0); return this.pm1[i * 4] + this.pm1[i * 4 + 1] + this.pm1[i * 4 + 2] > 110; }
  roofAt(x, z) { const i = Math.floor(z + this.S), j = Math.floor(x + this.S); return i < 0 || j < 0 || i >= this.R || j >= this.R ? -99 : this.roof[i * this.R + j]; }
  // Height you would stand on at (x,z) when you are at height y; water returns its surface (or ice).
  surface(x, z, y = 1e9) {
    let g = this.ground(x, z), w = this.waterAt(x, z); if (w !== null && g < w) g = w - (U.uIce.value > .5 ? 0 : .55);
    const r = this.roofAt(x, z); if (r > g) g = r;
    for (const p of this.platforms) if (Math.hypot(x - p.x, z - p.z) < p.r && y > p.top - 1.2) g = Math.max(g, p.top);
    return g;
  }
  blockedAt(x, z, y) { for (const p of this.platforms) if (Math.hypot(x - p.x, z - p.z) < p.r && y > p.bot - 1 && y < p.top - 1.2) return true; return false; }
  waterAt(x, z) {
    for (const p of this.d.ponds) { const b = p.bb; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && inside(p.p, x, z)) return p.y; }
    return this.ground(x, z) < -.05 ? 0 : null;
  }
  fillRoof(ring, holes, h) {
    const S = this.S, R = this.R; let z0 = 1e9, z1 = -1e9; for (let i = 1; i < ring.length; i += 2) { z0 = Math.min(z0, ring[i]); z1 = Math.max(z1, ring[i]); }
    for (let r = Math.max(0, Math.floor(z0 + S)); r <= Math.min(R - 1, Math.ceil(z1 + S)); r++) {
      const z = r + .5 - S, xs = [];
      for (const g of [ring, ...holes]) for (let i = 0, n = g.length; i < n; i += 2) {
        const ax = g[i], az = g[i + 1], bx = g[(i + 2) % n], bz = g[(i + 3) % n];
        if ((az > z) !== (bz > z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let c = Math.max(0, Math.round(xs[k] + S)); c < Math.min(R, Math.round(xs[k + 1] + S)); c++) { const i = r * R + c; if (h > this.roof[i]) this.roof[i] = h; }
    }
  }

  build() {
    for (const p of this.d.ponds) { const q = pairs(p.p); p.bb = [Math.min(...q.map(a => a[0])), Math.min(...q.map(a => a[1])), Math.max(...q.map(a => a[0])), Math.max(...q.map(a => a[1]))]; }
    this.masks(); this.terrain(); if (this.q.grass) this.grass(); this.water(); this.buildings(); this.trees(); this.props();
  }

  masks() {
    const sz = this.maskSize = this.q.mask, S = this.S, k = sz / (2 * S), d = this.d;
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = sz; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sz, sz); g.setTransform(k, 0, 0, k, S * k, S * k); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
    const poly = (g, a, col) => { g.fillStyle = col; g.beginPath(); a.forEach((v, i) => i % 2 || (i ? g.lineTo(v, a[i + 1]) : g.moveTo(v, a[i + 1]))); g.closePath(); g.fill(); };
    const line = (g, a, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); a.forEach((v, i) => i % 2 || (i ? g.lineTo(v, a[i + 1]) : g.moveTo(v, a[i + 1]))); g.stroke(); };
    const [c1, a] = mk(), [c2, b] = mk(), A = '#f00', P = '#0f0', V = '#00f';
    for (const [t, p] of d.areas) if (t === 4) poly(b, p, A); else if (t === 5) poly(b, p, P); else if (t === 7 || t === 8) poly(b, p, V);
    for (const r of d.roads) if (r[0] === 3) line(a, r[2], r[1], V);
    for (const [t, p] of d.areas) if (t === 1) poly(a, p, A); else if (t === 2) poly(a, p, P);
    line(a, d.tram, 7, P);
    for (const r of d.roads) if (r[0] === 2) line(a, r[2], r[1], P);
    for (const r of d.roads) if (r[0] === 1) line(a, r[2], r[1], A);
    line(a, d.tram.slice(0), 0.1, P);
    const c3 = document.createElement('canvas'); c3.width = c3.height = 1200; const e = c3.getContext('2d'), ek = 1200 / (2 * S); e.fillStyle = '#000'; e.fillRect(0, 0, 1200, 1200); e.setTransform(ek, 0, 0, ek, S * ek, S * ek); e.globalCompositeOperation = 'lighter'; e.lineJoin = 'round';
    for (const p of d.buildings) if (!p.o) for (const s of p.s) if (s.b < 2.3) { const r = s.r[0]; e.beginPath(); for (let i = 0; i < r.length; i += 2) i ? e.lineTo(r[i], r[i + 1]) : e.moveTo(r[i], r[i + 1]); e.closePath(); for (const [w, v] of [[9, 28], [5.5, 40], [2.8, 60]]) { e.lineWidth = w; e.strokeStyle = `rgb(${v},0,0)`; e.stroke(); } }
    for (let i = 0; i < d.trees.length; i += 4) { const x = d.trees[i + 1], z = d.trees[i + 2], r = (d.trees[i] === 1 ? 3 : 3.6) * d.trees[i + 3]; for (const [k, v] of [[1, 45], [.6, 60]]) { e.fillStyle = `rgb(0,${v},0)`; e.beginPath(); e.arc(x, z, r * k, 0, 6.3); e.fill(); } }
    this.m1 = c1; this.m2 = c2;
    const tex = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
    this.uM = { m1: { value: tex(c1) }, m2: { value: tex(c2) }, m3: { value: tex(c3) } };
  }

  terrain() {
    const { S, N, G, step } = this, C = 6, n = (N - 1) / C, nrm = new Float32Array(N * N * 3);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const l = G[i * N + Math.max(0, j - 1)], r = G[i * N + Math.min(N - 1, j + 1)], u = G[Math.max(0, i - 1) * N + j], w = G[Math.min(N - 1, i + 1) * N + j];
      const x = (l - r) / 100, z = (u - w) / 100, y = 2 * step, m = Math.hypot(x, y, z), k = (i * N + j) * 3; nrm[k] = x / m; nrm[k + 1] = y / m; nrm[k + 2] = z / m;
    }
    const mat = this.groundMat = patch(new THREE.MeshLambertMaterial(), {
      uniforms: this.uM, fPars: 'uniform sampler2D m1,m2,m3;',
      fColor: `
      vec2 uv0=(vW.xz+900.)/1800.;vec4 a=texture2D(m1,uv0),b=texture2D(m2,uv0);
      float dist=length(vW-cameraPosition),nearF=1.-smoothstep(20.,90.,dist);
      float f1=fbm(vW.xz*.06),f2=fbm(vW.xz*.9),f3=mix(.5,vn(vW.xz*7.)*.4+vn(vW.xz*23.)*.35+vn(vW.xz*61.)*.25,nearF);
      vec3 dry=mix(vec3(.42,.36,.21),vec3(.50,.45,.28),f2),lush=mix(vec3(.16,.25,.075),vec3(.265,.35,.13),f1*.7+f2*.4);
      vec3 col=mix(dry,lush,clamp(uGreen+(f2-.5)*.25,0.,1.))*(.62+f3*.76);
      vec3 moss=mix(vec3(.17,.20,.08),vec3(.27,.23,.13),f2)*(.8+f3*.4);
      float wood=smoothstep(.35,.65,b.r+(f2-.5)*.35);col=mix(col,moss,wood*.85);
      vec3 pitch=mix(dry,vec3(.24,.42,.13),uGreen)*(.94+.1*step(.5,fract(vW.z/12.)));col=mix(col,pitch,smoothstep(.45,.55,b.g));
      col=mix(col,vec3(.33,.31,.29)*(.7+f2*.7),smoothstep(.4,.6,b.b));
      col=mix(col,vec3(.55,.49,.37)*(.8+f2*.4),smoothstep(1.,.35,vW.y+f2*.4));
      float lit=uLitter*smoothstep(.50-.2*max(wood,.35),.85,vn(vW.xz*3.1)*.5+f2*.6)*mix(.5,smoothstep(.42,.6,vn(vW.xz*17.)),nearF);
      vec3 leafc=mix(vec3(.80,.50,.07),vec3(.62,.24,.06),vn(vW.xz*5.));col=mix(col,leafc,lit*.8);
      float gr=smoothstep(.42,.58,a.b),pv=smoothstep(.45,.55,a.g),as=smoothstep(.45,.55,a.r);
      col=mix(col,vec3(.45,.38,.28)*(.8+f2*.3+f3*.15),gr);
      vec2 tl=abs(fract(vW.xz/1.2)-.5);float joint=smoothstep(.47,.495,max(tl.x,tl.y))*nearF;
      col=mix(col,mix(vec3(.50,.45,.41),vec3(.58,.53,.48),h21(floor(vW.xz/1.2)))*(.93+f2*.12)*(1.-joint*.35),pv);
      col=mix(col,vec3(.205,.21,.22)*(.85+f2*.2+f3*.18),as);
      col=mix(col,leafc,lit*.35*max(pv,as)*step(.6,vn(vW.xz*4.7)));
      float hard=max(as,pv),sn=smoothstep(.0,.35,uSnow*1.35-f2*.55-hard*.62-gr*.2-smoothstep(.96,.80,vWN.y)*.3);
      vec3 snowc=vec3(.86,.905,.97)*(.95+f3*.07);snowc=mix(snowc,vec3(.60,.61,.63),hard*.55);
      col=mix(col,snowc,sn);
      float pud=uWet*smoothstep(.5,.72,fbm(vW.xz*.22))*max(as,pv);col*=1.-uWet*.32*(1.-sn);col=mix(col,uSky*.55,pud*.5*(1.-sn));
      vec4 ao=texture2D(m3,uv0);col*=(1.-min(ao.r*1.05,.5))*(1.-min(ao.g*1.1,.46)*mix(.55,1.,uLeaf)*(1.-sn*.5));
      diffuseColor.rgb=col;`,
    });
    for (let ci = 0; ci < C; ci++) for (let cj = 0; cj < C; cj++) {
      const P = new Float32Array((n + 1) ** 2 * 3), Q = new Float32Array(P.length), I = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const a = ci * n + i, b = cj * n + j, k = (i * (n + 1) + j) * 3; P[k] = -S + b * step; P[k + 1] = G[a * N + b] / 100; P[k + 2] = -S + a * step;
        for (let c = 0; c < 3; c++) Q[k + c] = nrm[(a * N + b) * 3 + c];
        if (i < n && j < n) { const v = i * (n + 1) + j; I.push(v, v + n + 1, v + 1, v + 1, v + n + 1, v + n + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.scene.add(m);
    }
  }

  // Grass tufts that follow the camera; masks decide where they may grow.
  grass() {
    const N = this.N, h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = this.G[i] / 100; const ht = new THREE.DataTexture(h, N, N, THREE.RedFormat, THREE.FloatType); ht.needsUpdate = true;
    const n = this.q.grass, R = prng(31), g = new THREE.InstancedBufferGeometry(), P = [], K = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, x = Math.cos(a) * .09 * (b % 3), z = Math.sin(a) * .09 * (b % 3), w = .018, l = .16 + (b % 4) * .05, dx = Math.cos(a + 1) * w, dz = Math.sin(a + 1) * w, lx = Math.cos(a) * .07, lz = Math.sin(a) * .07; P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, l, z + lz); K.push(0, 0, 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); const o = new Float32Array(n * 3); for (let i = 0; i < o.length; i++) o[i] = R(); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m1: this.uM.m1, m2: this.uM.m2, ht: { value: ht }, li: this.uGrassL = { value: new THREE.Color(1, 1, 1) } }, vertexShader: UDEF + `attribute float k;attribute vec3 o;uniform sampler2D m1,m2,ht;varying float vK,vS;varying vec2 vP;
      float H(vec2 p){vec2 q=(p+900.)/3.;vec2 i=floor(q),f=q-i;ivec2 c=ivec2(i);return mix(mix(texelFetch(ht,c,0).r,texelFetch(ht,c+ivec2(1,0),0).r,f.x),mix(texelFetch(ht,c+ivec2(0,1),0).r,texelFetch(ht,c+ivec2(1,1),0).r,f.x),f.y);}
      void main(){float L=52.;vec2 b=cameraPosition.xz,p=mod(o.xy*L-b,L)-L*.5+b;vec2 uv=(p+900.)/1800.;vec4 a=texture2D(m1,uv),c=texture2D(m2,uv);float d=length(p-b),s=(1.-smoothstep(15.,25.,d))*step(a.r+a.g+a.b,.3)*step(c.g+c.b,.4)*(1.-uSnow)*mix(1.,.45,c.r);float y=H(p);s*=step(1.,y);s*=.6+o.z*.8;
      vec3 v=position*s;v.xz+=k*vec2(sin(uTime*1.8+p.x*.6+p.y*.3),cos(uTime*1.4+p.y*.7))*.035*s;vK=k;vS=o.z;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p.x+v.x,y+v.y-.01,p.y+v.z,1.);}`,
      fragmentShader: UDEF + `varying float vK,vS;varying vec2 vP;uniform vec3 li;void main(){vec3 l=mix(vec3(.14,.22,.06),vec3(.34,.45,.16),vK),d=mix(vec3(.36,.31,.17),vec3(.62,.56,.35),vK);vec3 c=mix(d,l,clamp(uGreen+(vS-.5)*.5,0.,1.))*li;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); for (const k in U) m.uniforms[k] = U[k]; const o3 = new THREE.Mesh(g, m); o3.frustumCulled = false; this.scene.add(o3); this.grassMesh = o3;
  }

  // Full trees near the camera, light ones further out; only near trees cast shadows.
  lod(c, frac) { const cut = this.q.near || 110; for (const m of this.treeMeshes) { const s = m.boundingSphere.center, d = Math.hypot(s.x - c.x, s.z - c.z) - 210, near = d < cut && c.y < 170; m.count = near === !m.userData.far ? Math.ceil(m.userData.n * frac * (near || d < 700 ? 1 : .8)) : 0; m.castShadow = near && d < cut; } }

  water() {
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true,
      vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: UDEF + `varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n` + NOISE + `
      void main(){vec3 V=normalize(cameraPosition-vW);float d=length(cameraPosition-vW),k=1./(1.+d*.012);
      vec2 p=vW.xz;float t=uTime;vec2 e=vec2(.35,0.);
      #define HH(q) (vn((q)*.55+vec2(t*.5,t*.23))+.55*vn((q)*1.25-vec2(t*.62,-t*.4)))
      float h=HH(p);vec3 n=normalize(vec3((h-HH(p+e.xy))*.8*k,1.,(h-HH(p+e.yx))*.8*k));
      float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);float day=1.-uNight*.93;
      vec3 deep=vec3(.035,.10,.115)*day,c=mix(deep,uSky*.9,clamp(fr+.12,0.,1.));
      vec3 H=normalize(V+uSun);c+=uSunC*pow(max(dot(n,H),0.),260.)*1.6;
      float cr=smoothstep(.485,.5,vn(p*.09))*smoothstep(.53,.5,vn(p*.09));float drift=fbm(p*.045+3.);
      vec3 ice=mix(vec3(.60,.70,.76),vec3(.88,.92,.97),smoothstep(.3,.6,drift))*(uSky*.45+.55*max(uSun.y+.25,.0)+.08)*mix(1.,.55,uNight);ice=mix(ice,ice*.78,cr);
      float im=smoothstep(.0,.25,uIce*1.25-fbm(p*.02)*.35);c=mix(c,ice,im);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      }` });
    for (const k in U) mat.uniforms[k] = U[k];
    const g = new THREE.CircleGeometry(11000, 64); g.rotateX(-Math.PI / 2); const sea = new THREE.Mesh(g, mat); this.scene.add(sea);
    for (const p of this.d.ponds) {
      const sh = new THREE.Shape(pairs(p.p).map(a => new THREE.Vector2(a[0], a[1]))); p.h.forEach(h => sh.holes.push(new THREE.Path(pairs(h).map(a => new THREE.Vector2(a[0], a[1])))));
      const s = new THREE.ShapeGeometry(sh); s.rotateX(Math.PI / 2); const q = s.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; }
      const m = new THREE.Mesh(s, mat); m.position.y = p.y; this.scene.add(m);
    }
  }

  buildings() {
    const STY = { blank: 0, ribbon: 1, punched: 2, glass: 3, fins: 4, copper: 5, wood: 6, concrete: 7, brick: 8, smokki: 9, vslit: 10, print: 11, marsio: 12, kide: 13, aalto: 14, link: 15 };
    const P = [], N = [], C = [], F = [], E = []; const col = new THREE.Color();
    const push = (p, n, c, f, e) => { P.push(...p); N.push(...n); C.push(c.r, c.g, c.b); F.push(...f); E.push(...e); };
    this.info = [];
    this.addSolid = (rings, y0, yb, y1, sty, colr, seed, gable, walk = true) => {
      col.set(colr); const c = col.clone(), sid = STY[sty] ?? 2, area = a => { let s = 0; for (let i = 0; i < a.length; i += 2) { const n = a.length; s += a[i] * a[(i + 3) % n] - a[(i + 2) % n] * a[i + 1]; } return s; };
      rings.forEach((r, ri) => {
        const sg = (area(r) > 0 ? 1 : -1) * (ri ? -1 : 1), n = r.length;
        for (let i = 0; i < n; i += 2) {
          const ax = r[i], az = r[i + 1], bx = r[(i + 2) % n], bz = r[(i + 3) % n], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
          const nn = [(bz - az) / L * sg, 0, -(bx - ax) / L * sg], e = [L, y1 - yb], pp = !gable && y1 - yb > 6 && sid !== 5 && sid !== 9 ? .42 : 0, q = [[ax, y0, az, 0], [bx, y0, bz, L], [bx, y1 + pp, bz, L], [ax, y1 + pp, az, 0]];
          for (const k of sg > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const v = q[k]; push([v[0], v[1], v[2]], nn, c, [v[3], v[1] - yb, sid, seed], e); }
        }
      });
      const rc = new THREE.Color(sty === 'copper' ? '#5b7d6a' : sty === 'concrete' ? '#99958c' : sty === 'smokki' ? '#3b3b3d' : '#6d6b67').lerp(c, .05);
      if (gable && rings[0].length === 8) { this.gable(rings[0], y1, rc, c, push); }
      else {
        const con = pairs(rings[0]).map(a => new THREE.Vector2(...a)), hol = rings.slice(1).map(h => pairs(h).map(a => new THREE.Vector2(...a)));
        const T = THREE.ShapeUtils.triangulateShape(con, hol), all = [con, ...hol].flat();
        for (const t of T) { const [a, b, d] = t.map(i => all[i]), up = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0; for (const v of up ? [a, b, d] : [a, d, b]) push([v.x, y1, v.y], [0, 1, 0], rc, [v.x, v.y, 20, seed], [1, 1]);
          if (y0 > yb + 1.9 || y0 === y1 - .4) for (const v of up ? [a, d, b] : [a, b, d]) push([v.x, y0, v.y], [0, -1, 0], rc, [v.x, v.y, 20, seed], [1, 1]); }
      }
      if (walk) this.fillRoof(rings[0], rings.slice(1), y1);
    };
    for (const b of this.d.buildings) {
      const g = b.t; let top = 0, seed = (b.id % 997) / 997;
      for (const s of b.s) {
        const rings = s.r.map((r, i) => i === 0 && b.id === 4148 ? this.cutFan(r) : r), y1 = g + s.h; top = Math.max(top, y1);
        this.addSolid(rings, s.b ? g + s.b : b.y - 1, g, y1, s.s, s.c, seed, s.g, !b.o && s.b < 2.3);
      }
      this.info.push({ n: b.e || b.n, fi: b.n, x: b.m[0], z: b.m[1], top });
    }
    this.finishBuildings = () => {
      const g = new THREE.BufferGeometry(); const at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aF', F, 4); at('aE', E, 2);
      const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
        vPars: 'attribute vec4 aF;attribute vec2 aE;varying vec4 vF;varying vec2 vE;', vMain: 'vF=aF;vE=aE;', fPars: 'varying vec4 vF;varying vec2 vE;',
        fColor: `
        float st=floor(vF.z+.5),win=0.,glow=0.;vec3 bc=diffuseColor.rgb;bc=mix(vec3(dot(bc,vec3(.35,.5,.15))),bc,.74)*.96;float dist=length(vW-cameraPosition),nr=1.-smoothstep(12.,55.,dist);
        if(st>19.){float t=fbm(vW.xz*.35);bc*=.74+t*.4;float t2=vn(vW.xz*.06+vF.w*40.);bc=mix(bc,bc*vec3(1.12,1.08,1.),t2);bc*=1.-.25*smoothstep(.62,.8,fbm(vW.xz*.16+5.));vec2 s=abs(fract(vW.xz/6.)-.5);bc*=1.-.12*smoothstep(.48,.5,max(s.x,s.y))*nr;}
        else{
          float fh=3.45,fl=floor(vF.y/fh),f=fract(vF.y/fh),L=vE.x,H=vE.y;bool ok=vF.y<floor((H+.25)/fh)*fh&&vF.y>0.;
          float cw=st==2.?2.9:st==4.?1.1:st==10.?1.5:st==11.?1.45:st==12.?2.1:st==13.?2.05:1.55,n=max(1.,floor(L/cw)),cx=vF.x/L*n,ci=floor(cx),x=fract(cx),id=h21(vec2(ci+fl*31.,floor(vF.w*997.+.5)*.37+st));vec3 avg=mix(bc,uSky*.42,st==3.?.72:st==4.?.5:st==1.||st==9.?.34:st==2.?.16:st==10.?.2:st==11.?.45:st==12.?.45:st==13.?.42:st==15.?.8:.05);if(st==11.&&vF.y>4.3)avg=vec3(.62,.70,.68);if(st==12.&&H-vF.y<3.6)avg=vec3(.10,.085,.075);
          float fr=.06;
          if(st==1.||st==9.){bc*=.9+.2*vn(vec2(vF.x*4.,vF.y*13.));if(ok&&L>3.2&&vF.x>.7&&vF.x<L-.7&&f>.3&&f<.78){win=1.;float m=step(x,fr)+step(1.-fr,x)+step(f,.33)+step(.755,f);if(m>.5){win=0.;bc=vec3(.80,.78,.73);}}
            if(st==9.&&vF.y>H-.7)bc=vec3(.13);}
          else if(st==2.){bc*=.92+.16*vn(vec2(vF.x*4.,vF.y*13.));if(ok&&L>2.4&&x>.27&&x<.73&&f>.26&&f<.76){win=1.;if(x<.31||x>.69||f<.29||f>.735||abs(x-.5)<.018){win=0.;bc=vec3(.86,.85,.81);}}}
          else if(st==3.){win=1.;if(x<.045||f<.10||vF.y>H-.5){win=0.;bc=mix(bc,vec3(.30,.32,.33),.35);}}
          else if(st==4.){bc*=.9+.2*vn(vec2(vF.x*9.,vF.y*13.));if(x>.36&&f>.09&&f<.93&&ok){win=1.;}if(x<.36)bc*=.85+.5*x;}
          else if(st==5.){float s=fract(vF.x/.62);bc*=.75+.35*vn(vec2(floor(vF.x/.62)*3.7,vF.y*.4));bc*=1.-.4*step(.93,s);if(L>4.&&vF.y>1.&&vF.y<3.6&&x>.12){win=1.;}else if(L>4.&&vF.y>.7&&vF.y<3.9)bc=vec3(.43,.25,.12);}
          else if(st==6.){bc*=.8+.35*h21(vec2(floor(vF.x/.16),3.));if(ok&&L>3.&&x>.25&&x<.75&&f>.35&&f<.72)win=1.;}
          else if(st==7.){float s=fract(vF.y/.5);bc*=.88+.2*fbm(vec2(vF.x*.7,vF.y*.7))-.12*step(.94,s);}
          else if(st==8.||st==0.){bc*=.86+.28*vn(vec2(vF.x*4.,vF.y*13.));}
          else if(st==10.){bc*=.88+.24*vn(vec2(vF.x*4.,vF.y*13.));float g=(vF.y-.7)/4.3,gf=fract(g);if(vF.y>.7&&g<floor((H-.7)/4.3)&&gf>.07&&gf<.9&&abs(x-.5)<.17){win=1.;if(abs(x-.5)<.02||abs(x-.5)>.155){win=0.;bc=vec3(.12);}}}
          else if(st==11.){if(vF.y<4.3){bc*=.88+.24*vn(vec2(vF.x*4.,vF.y*13.));if(x>.3&&vF.y>.35&&vF.y<3.8)win=1.;}else{float cu=vn(vec2(vF.x*2.6,3.));vec3 pn=mix(vec3(.60,.73,.68),vec3(.84,.88,.87),.35+.65*cu);vec2 pd=fract(vec2(vF.x*4.+floor(vF.y*7.)*.5,vF.y*7.))-.5;pn=mix(pn,vec3(.95),smoothstep(.36,.26,length(pd*vec2(1.,.75)))*nr*.7);bc=mix(pn,uSky*.8,.22);if(x<.03||fract((vF.y-4.3)/3.)<.03||vF.y>H-.25)bc=vec3(.22,.24,.25);glow=uNight*.28;}}
          else if(st==12.){float t=H-vF.y;if(t<3.6){float s=fract(vF.x/.42);bc=vec3(.115,.095,.085)*(.55+.9*step(.45,s));if(t>1.9&&t<3.3&&s>.5&&s<.92&&fract(vF.x/2.52)>.3)bc=vec3(.55,.56,.52);}else{bc*=.86+.26*vn(vec2(vF.x*4.,vF.y*13.));if(x>.38&&vF.y>.25&&t>4.3){win=1.;if(x<.41||x>.985||abs(x-.69)<.012){win=0.;bc=vec3(.09);}}}}
          else if(st==13.){float g=fract(vF.y/4.);bc*=.88+.24*vn(vec2(vF.x*4.,vF.y*13.));if(x>.17&&x<.86&&g>.2&&g<.86&&vF.y<H-.5){win=1.;if(abs(x-.52)<.015||x<.19||x>.84){win=0.;bc=vec3(.1);}}}
          else if(st==14.){bc*=.87+.26*vn(vec2(vF.x*4.,vF.y*13.));bool lg=L>28.;if(lg&&vF.x>1.&&vF.x<L-1.&&((vF.y>1.&&vF.y<2.9)||(vF.y>5.6&&vF.y<7.2))){win=1.;if(x<.06){win=0.;bc=vec3(.10,.11,.10);}}else if(!lg&&L>7.&&id>.8&&f>.34&&f<.66&&x>.1&&x<.9&&fl<2.)win=1.;}
          else if(st==15.){win=1.;if(x<.035||f<.05||vF.y>H-.8){win=0.;bc=vec3(.075,.078,.08);}}
          if(win>.5){vec3 V=normalize(cameraPosition-vW);float fr2=.18+.72*pow(1.-abs(dot(V,normalize(vWN))),3.);vec3 rf=uSky*(.75+.35*vn(vec2(vW.x+vW.z,vW.y)*.12));bc=mix(vec3(.05,.065,.075),rf,fr2)*(.85+.3*id);
            glow=step(id,.42)*uNight;}
          bc=mix(bc,avg*(.93+.14*id),smoothstep(.22,.75,fwidth(cx)+fwidth(vF.y)*.35));bc*=.72+.28*smoothstep(0.,1.6,vF.y);if(vF.y>H+.24){bc=vec3(.42,.43,.43);glow=0.;}
        }
        diffuseColor.rgb=bc;` + SNOWCAP,
        fEmit: 'totalEmissiveRadiance+=glow*mix(vec3(1.,.62,.26),vec3(.95,.85,.62),fract(floor(vF.w*997.+.5)*.137))*.85;',
      });
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.bmesh = m;
    };
  }
  gable(r, y, rc, wc, push) {
    const p = pairs(r), l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), o = l(p[0], p[1]) > l(p[1], p[2]) ? 0 : 1, [a, b, c, d] = [0, 1, 2, 3].map(i => p[(i + o) % 4]);
    const w = l(b, c), h = Math.min(3.2, w * .32), m1 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], m2 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2];
    const tri = (A, B, C, col, f) => { const v = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).normalize(); if (v.y < 0) { v.negate(); [B, C] = [C, B]; } for (const q of [A, B, C]) push([q.x, q.y, q.z], [v.x, v.y, v.z], col, [q.x, q.z, f, .3], [1, 1]); };
    const V = (q, h) => new THREE.Vector3(q[0], y + h, q[1]);
    tri(V(a, 0), V(b, 0), V(m1, h), rc, 20); tri(V(a, 0), V(m1, h), V(m2, h), rc, 20); tri(V(d, 0), V(c, 0), V(m1, h), rc, 20); tri(V(d, 0), V(m1, h), V(m2, h), rc, 20);
    tri(V(b, 0), V(c, 0), V(m1, h), wc, 8); tri(V(a, 0), V(d, 0), V(m2, h), wc, 8);
  }
  cutFan(r) { return r; } // the auditorium notch is cut in tools/build_data.py

  trees() {
    const t = this.d.trees, R = prng(5), cell = 300, buckets = new Map(), put = (k, m) => (buckets.get(k) || buckets.set(k, []).get(k)).push(m);
    this.treePts = [];
    for (let i = 0; i < t.length; i += 4) { const x = t[i + 1], z = t[i + 2], y = this.ground(x, z); if (y < .25) continue; put(t[i] + ':' + Math.floor(x / cell) + ':' + Math.floor(z / cell), mat4(x, y - .15, z, R() * 6.28, t[i + 3], t[i + 3] * (.85 + R() * .35))); this.treePts.push(x, z); }
    const T = (r0, r1, h, c, y) => [cyl(r0, r1, h, 6), c, mat4(0, y, 0)];
    const pineW = mergeColored([T(.17, .3, 9, '#85604a', 4.5), T(.1, .17, 6, '#b87a52', 12), ...Array.from({ length: 6 }, (_, i) => [cyl(.025, .06, 2.6, 4), '#a5643e', new THREE.Matrix4().makeRotationY(i * 2.2).multiply(new THREE.Matrix4().makeTranslation(0, 10.4 + i * .75, 0)).multiply(new THREE.Matrix4().makeRotationZ(-1.15)).multiply(new THREE.Matrix4().makeTranslation(0, 1.2, 0))])]);
    const pineL = cards([[0, 14.9, 0, 1.7, 1.2, 26, 1.7, .3], [1.7, 12.9, .5, 1.5, .75, 20, 1.6, .3], [-1.6, 13.2, -.7, 1.45, .75, 20, 1.6, .3], [.3, 11.6, -1.8, 1.3, .6, 16, 1.5, .3], [-.6, 11.3, 1.6, 1.2, .6, 14, 1.5, .3]], 3, '#7f9c60');
    const spruceW = mergeColored([T(.05, .27, 14, '#4a3a2c', 7)]), spr = []; for (let i = 0; i < 9; i++) { const t = i / 9; spr.push([0, 1.9 + t * 12.3, 0, 2.35 * (1 - t) + .22, .5, Math.round(24 * (1 - t) + 7), 1.75 * (1 - t * .5), .55]); } const spruceL = cards(spr, 4, '#628a5e');
    const birchW = mergeColored([T(.09, .19, 11, '#d9d5cb', 5.5), ...Array.from({ length: 13 }, (_, i) => [cyl(.012, .045, 2.9 - i * .12, 3), i % 2 ? '#5b4a40' : '#8f877c', new THREE.Matrix4().makeRotationY(i * 2.4).multiply(new THREE.Matrix4().makeTranslation(0, 4.2 + i * .54, 0)).multiply(new THREE.Matrix4().makeRotationZ(-.75 + i * .02)).multiply(new THREE.Matrix4().makeTranslation(0, 1.35, 0))])]);
    const leaf = cards([[0, 10.8, 0, 1.6, 1.8, 40, 1.4], [1.3, 8.8, .5, 1.6, 1.6, 36, 1.4], [-1.3, 8.4, .8, 1.6, 1.6, 36, 1.4], [.2, 7.5, -1.5, 1.6, 1.5, 34, 1.4], [-.8, 6, -.6, 1.5, 1.2, 26, 1.35], [.9, 6.2, 1.2, 1.5, 1.2, 26, 1.35]], 5);
    const sway = 'float sw=position.y*position.y*.0009;transformed.x+=sin(uTime*1.3+instanceMatrix[3].x*.3)*sw;transformed.z+=cos(uTime*1.1+instanceMatrix[3].z*.3)*sw;';
    const flut = 'transformed+=(position-aC)*.06*sin(uTime*2.7+aC.x*5.+aC.y*3.+instanceMatrix[3].z);';
    const wood = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { vMain: sway, fColor: 'diffuseColor.rgb*=.75+.5*vn(vec2(vW.x*3.+vW.z*3.,vW.y*7.));' + SNOWCAP });
    const card = (tx, o) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, map: tx, alphaTest: .42, side: THREE.DoubleSide }), o);
    const MIP = '{vec2 mu=vMapUv*128.;vec2 da=dFdx(mu),db=dFdy(mu);diffuseColor.a*=1.+.55*max(0.,.5*log2(max(max(dot(da,da),dot(db,db)),1.)));}'; const con = card(leafTex('needle'), { vPars: 'attribute vec3 aC;', vMain: flut + sway, fColor: MIP + 'if(length(vW-cameraPosition)<1.4+2.6*h21(floor(gl_FragCoord.xy)))discard;diffuseColor.rgb*=.75+.5*vn(vW.xz*.7);{float sn=smoothstep(.25,.8,normalize(vWN).y+vn(vW.xz*2.+vW.y)*.5-.1)*smoothstep(.15,.95,uSnow);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.98),sn*.88);}' });
    const lm = card(leafTex('leaf'), {
      vPars: 'attribute vec3 aC;varying float vR,vQ;', vMain: 'vR=fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233)*43758.5);vQ=fract(sin(dot(aC,vec3(12.9,78.2,37.7)))*4375.5);float bl=smoothstep(0.,.3,uLeaf*1.32-vQ);transformed=mix(aC,transformed,bl);' + flut + sway, fPars: 'varying float vR,vQ;',
      fColor: MIP + 'if(length(vW-cameraPosition)<1.4+2.6*h21(floor(gl_FragCoord.xy)))discard;vec3 sp=vec3(.42,.58,.16),g=mix(vec3(.21,.37,.08),vec3(.36,.50,.13),vQ);g=mix(sp,g,smoothstep(.2,1.,uLeaf));vec3 yl=mix(vec3(.95,.68,.10),mix(vec3(.90,.46,.08),vec3(.74,.20,.08),step(.85,vR)),smoothstep(.45,1.,vR));diffuseColor.rgb*=mix(g,yl*(.8+vQ*.35),smoothstep(0.,.8,uGold*1.6-vR*.55-vQ*.2))*1.25;' });
    this.leafMat = lm; this.leafMeshes = []; this.treeMeshes = [];
    // Cheaper versions for trees further away: fewer, larger cards on a plain trunk.
    const F = (r0, r1, h, c) => mergeColored([[cyl(r0, r1, h, 4, true), c, mat4(0, h / 2, 0)]]), fspr = []; for (let i = 0; i < 6; i++) { const t = i / 6; fspr.push([0, 2.2 + t * 12, 0, 2 * (1 - t) + .15, .5, Math.round(6 * (1 - t) + 2), 3.1 * (1 - t * .6), .5]); }
    const farT = [[F(.12, .3, 14, '#9a6548'), cards([[0, 14.8, 0, 1.4, 1, 7, 2.9, .3], [1.6, 12.8, .5, 1.2, .6, 5, 2.5, .3], [-1.6, 13.1, -.7, 1.2, .6, 5, 2.5, .3], [0, 11.5, 0, 1.6, .5, 5, 2.3, .3]], 3, '#7f9c60')], [F(.05, .27, 14, '#4a3a2c'), cards(fspr, 4, '#628a5e')], [F(.07, .2, 11, '#d9d5cb'), cards([[0, 10.4, 0, 1.3, 1.6, 9, 2.5], [.9, 8.4, .4, 1.3, 1.4, 8, 2.5], [-.9, 8, .5, 1.3, 1.4, 8, 2.5], [0, 6.5, -.6, 1.4, 1.2, 8, 2.3]], 5)]];
    for (const [k, a] of buckets) {
      const kind = +k[0], mk = (g, m, far = 0) => { const s = new THREE.InstancedMesh(g, m, a.length); a.forEach((x, i) => s.setMatrixAt(i, x)); s.computeBoundingSphere(); s.castShadow = true; s.receiveShadow = true; s.userData.n = a.length; s.userData.far = far; this.scene.add(s); this.treeMeshes.push(s); return s; };
      if (kind === 0) { mk(pineW, wood); mk(pineL, con); } else if (kind === 1) { mk(spruceW, wood); mk(spruceL, con); } else { mk(birchW, wood); this.leafMeshes.push(mk(leaf, lm)); }
      const [fw, fl] = farT[kind]; mk(fw, wood, 1); const q = mk(fl, kind === 2 ? lm : con, 1); if (kind === 2) this.leafMeshes.push(q);
    }
  }

  props() {
    const d = this.d, S = this.scene, pm = this.pm = propMat(), inst = (g, mats, m = pm, sh = true) => { const s = new THREE.InstancedMesh(g, m, mats.length); mats.forEach((x, i) => s.setMatrixAt(i, x)); s.castShadow = sh; s.computeBoundingSphere(); S.add(s); return s; };
    const at = (a, f) => pairs(a).map(([x, z], i) => mat4(x, this.ground(x, z), z, f ? f(x, z, i) : 0));
    inst(mergeColored([[cyl(.05, .08, 5, 6), '#3c4043', mat4(0, 2.5, 0)], [box(.5, .1, .28), '#2c2f31', mat4(.18, 5, 0)]]), at(d.nodes.lamp));
    const lg = new THREE.MeshBasicMaterial({ color: '#ffd9a0' }); this.lampHeads = inst(box(.44, .05, .24).translate(.18, 4.93, 0), at(d.nodes.lamp), lg, false); this.lampMat = lg;
    this.lamps = pairs(d.nodes.lamp);
    inst(cyl(.05, .09, 9, 6).translate(0, 4.5, 0).setAttribute('color', new THREE.Float32BufferAttribute(new Array(cyl(.05, .09, 9, 6).attributes.position.count * 3).fill(.85), 3)), at(d.nodes.flag));
    inst(mergeColored([[box(3.6, .1, 1.5), '#2f3437', mat4(0, 2.4, 0)], [box(3.6, 2.3, .05), '#a9bcc4', mat4(0, 1.2, -.7)], [box(2.4, .08, .4), '#8a6a4a', mat4(0, .5, -.4)], [cyl(.04, .04, 2.8, 5), '#2f3437', mat4(2.4, 1.4, .6)], [box(.05, .5, .5), '#1f5fae', mat4(2.4, 2.6, .6)]]), at(d.nodes.stop, () => .8));
    inst(mergeColored([[box(1.7, .07, .45), '#7d5a3a', mat4(0, .46, 0)], [box(1.7, .4, .06), '#7d5a3a', mat4(0, .78, -.22)], [box(.07, .46, .4), '#333', mat4(-.7, .23, 0)], [box(.07, .46, .4), '#333', mat4(.7, .23, 0)]]), at(d.nodes.bench));
    // yellow city bikes
    const bikeM = []; pairs(d.nodes.bike).forEach(([x, z]) => { for (let i = 0; i < 9; i++) bikeM.push(mat4(x + i * .75 - 3, this.ground(x + i * .75 - 3, z), z, 0)); });
    inst(this.bikeGeo('#f3c211'), bikeM);
    const cars = [], R = prng(9), cc = ['#d8dadb', '#8c9296', '#23272b', '#7a1f22', '#29425f', '#e9e9e6', '#4d5b52'], colr = [];
    for (let i = 0; i < d.cars.length; i += 3) { if (R() < .45) continue; const [x, z, a] = d.cars.slice(i, i + 3); cars.push(mat4(x, this.ground(x, z), z, a + (R() < .5 ? Math.PI : 0))); colr.push(new THREE.Color(cc[R() * cc.length | 0])); }
    const car = mergeColored([[box(1.75, .62, 4.2), '#ffffff', mat4(0, .62, 0)], [box(1.55, .55, 2.2), '#4a5a63', mat4(0, 1.18, -.15)], [box(1.45, .06, 1.7), '#ffffff', mat4(0, 1.48, -.15)], ...[[-.8, 1.3], [.8, 1.3], [-.8, -1.3], [.8, -1.3]].map(([x, z]) => [cyl(.33, .33, .22, 10), '#17191a', new THREE.Matrix4().makeTranslation(x, .33, z).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))])]);
    const cm = inst(car, cars); colr.forEach((c, i) => cm.setColorAt(i, c)); this.carM = cars;
    // piers and tram rails
    for (const [t, p] of d.areas) if (t === 9) { const y = .75; const sh = new THREE.Shape(pairs(p).map(a => new THREE.Vector2(a[0], -a[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#8d7355' })); m.position.y = y - .25; m.receiveShadow = m.castShadow = true; S.add(m); this.fillRoof(p, [], y); }
    const rp = [], rail = off => { const q = pairs(d.tram); for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .1) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, n = Math.ceil(L / 6); for (let k = 0; k < n; k++) { const p0 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], p1 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], v = (p, o) => { const x = p[0] + nx * (off + o), z = p[1] + nz * (off + o); return [x, Math.max(this.ground(x, z), .3) + .06, z]; }; rp.push(...v(p0, -.05), ...v(p0, .05), ...v(p1, .05), ...v(p0, -.05), ...v(p1, .05), ...v(p1, -.05)); } } };
    [-.5, .5, 2.6, 3.6].forEach(o => rail(o)); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); S.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#777c80', side: THREE.DoubleSide })));
  }
  bikeGeo(c) {
    const w = z => [new THREE.TorusGeometry(.33, .03, 5, 14).rotateY(Math.PI / 2), '#1a1a1a', mat4(0, .34, z)], bar = (a, b, col = c, r = .025) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), g = cyl(r, r, D.length(), 5); return [g, col, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))]; };
    return mergeColored([w(.52), w(-.52), bar([0, .34, -.52], [0, .4, 0]), bar([0, .4, 0], [0, .85, -.2]), bar([0, .8, -.18], [0, .82, .36]), bar([0, .4, 0], [0, .8, .38]), bar([0, .34, .52], [0, 1, .34]), bar([0, .34, -.52], [0, .8, -.18]), bar([-.27, 1.02, .3], [.27, 1.02, .3], '#222'), [box(.16, .06, .28), '#222', mat4(0, .9, -.22)]]);
  }
}
export function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }
