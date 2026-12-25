import * as THREE from 'three';
import { U } from './world.js';
import { sun, ss, lerp } from './season.js';
const C = c => new THREE.Color(c), mix = (a, b, t) => a.clone().lerp(b, t);
export class Sky {
  constructor(scene, q) {
    this.scene = scene; scene.fog = new THREE.Fog('#bcd', 250, 1500);
    this.u = { top: { value: C('#3a7bc0') }, hor: { value: C('#cfe2ee') }, glow: { value: C('#ffb070') }, sd: U.uSun, night: U.uNight, t: U.uTime, cloud: { value: .5 }, ga: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,glow,sd;uniform float night,t,cloud,ga;
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.07+3.1;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));float s=max(dot(v,sd),0.);
      c+=glow*ga*(pow(s,5.)*.55*(1.-y)+pow(s,40.)*.5);c+=vec3(1.,.93,.8)*smoothstep(.99955,.9998,s)*8.*step(-.02,sd.y);
      vec2 q=v.xz/(y+.13);float f=fb(q*.62+t*.004),e=smoothstep(1.05-cloud,1.45-cloud,f*1.25)*smoothstep(.02,.16,v.y);
      float lt=fb(q*.62+t*.004-sd.xz*.18);vec3 cc=mix(hor*.72+top*.08,mix(vec3(1.),hor,.35)*(1.05-night*.93)+glow*ga*.35,clamp(.75+(f-lt)*3.2,0.,1.));c=mix(c,cc,e*.86);
      vec2 g=v.xz/(abs(v.y)+.4)*110.;float st=step(.9975,h2(floor(g)))*smoothstep(.5,.1,length(fract(g)-.5));c+=st*night*night*(1.-e)*.9;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); o.frustumCulled = false; o.renderOrder = -1; scene.add(o);
    this.sunL = new THREE.DirectionalLight('#fff', 3); this.sunL.castShadow = q.shadow > 0; const s = this.sunL.shadow; s.mapSize.set(q.shadow || 512, q.shadow || 512); Object.assign(s.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 500 }); s.bias = -.0006; s.normalBias = .5; s.radius = 1.6; scene.add(this.sunL, this.sunL.target);
    this.hemi = new THREE.HemisphereLight('#bcd8f0', '#6b6a4c', 1.4); scene.add(this.hemi);
    // snowfall / falling leaves around the camera
    const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    this.fu = { t: U.uTime, amt: { value: 0 }, night: U.uNight }; this.flakes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.fu, vertexShader: 'uniform float t,amt;varying float a;void main(){vec3 p=position;vec3 w=vec3(p.x*46.+sin(t*.7+p.y*40.)*1.2+t*.9,p.y*26.-t*1.7,p.z*46.+cos(t*.6+p.x*30.)*1.2);vec3 S=vec3(46.,26.,46.);vec3 q=mod(w-cameraPosition,S)-S*.5+cameraPosition;vec4 m=viewMatrix*vec4(q,1.);a=step(fract(p.x*91.7),amt)*smoothstep(23.,14.,length(m.xyz));gl_PointSize=clamp(46./-m.z,1.5,9.);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float night;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5||a<.02)discard;gl_FragColor=vec4(vec3(1.-night*.45),a*.85*smoothstep(.5,.2,d));}' })); this.flakes.frustumCulled = false; scene.add(this.flakes);
  }
  update(D, h, st, focus, renderer, W) {
    const s = sun(D, h), e = s.el * 180 / Math.PI, day = ss(-6, 9, e), low = ss(-7, -1, e) * (1 - ss(4, 20, e)), night = 1 - ss(-9, 1.5, e);
    U.uNight.value = night; const wint = st.snow, warm = st.gold * .5;
    const top = mix(mix(C('#070d20'), C('#2f5a96'), ss(-10, 2, e)), mix(C('#2e74bd'), C('#7fa8c9'), wint * .6), day), hor = mix(mix(C('#141f38'), C('#8a7f9b'), ss(-9, 0, e)), mix(C('#bcd9ec'), C('#d9e4ee'), wint), day);
    hor.lerp(C('#f2b98c'), low * .55); this.u.top.value.copy(top); this.u.hor.value.copy(hor); this.u.ga.value = low * 1.1 + day * .12; this.u.glow.value.set(e < 2 ? '#ff7a4a' : '#ffbf80'); this.u.cloud.value = W.cloud + .08; const gr = 1 - W.sun, grey = mix(C('#1a1e28'), C('#a9b2ba'), day); top.lerp(grey, gr * .72); hor.lerp(grey, gr * .55); this.u.top.value.copy(top); this.u.hor.value.copy(hor); this.u.ga.value *= W.sun;
    U.uSky.value.copy(top).lerp(hor, .55); this.scene.fog.color.copy(hor).lerp(top, .12); this.scene.fog.near = lerp(320, 160, wint); this.scene.fog.far = lerp(5600, 4200, wint) * Math.pow(.2 + .8 * W.vis, 2); this.scene.fog.near *= W.vis * W.vis;
    const moon = e < -4, d = moon ? new THREE.Vector3(-.45, .62, .5).normalize() : new THREE.Vector3(...s.dir); if (!moon) d.y = Math.max(d.y, .045); d.normalize(); U.uSun.value.set(...s.dir); 
    const c = moon ? C('#a9bce0') : mix(C('#ff8a4a'), C('#fff3e0'), ss(0, 24, e)), I = moon ? .5 : 3.55 * ss(-3.5, 14, e) * W.sun + .001; this.sunL.color.copy(c); this.sunL.intensity = I; U.uSunC.value.copy(c).multiplyScalar(moon ? .15 : I / 3.2);
    this.sunL.position.copy(focus).addScaledVector(d, 220); this.sunL.target.position.copy(focus);
    this.hemi.color.copy(mix(C('#77819c'), mix(C('#c4dcf2'), C('#e5eefc'), wint), day)); this.hemi.groundColor.copy(mix(C('#3a3a40'), mix(C('#a39a7c'), C('#c9d0da'), wint), day)); this.hemi.intensity = lerp(.95, 1.95, day) + wint * .15;
    renderer.toneMappingExposure = lerp(1.35, 1, day); this.fu.amt.value = W.snow;
    if (this.gl) this.gl.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity / 3.1).add(new THREE.Color().copy(c).multiplyScalar(I * Math.max(.15, d.y) / 3.1));
    return { el: e, night };
  }
}
