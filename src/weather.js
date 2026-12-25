import * as THREE from 'three';
import { U } from './world.js';
import { lerp } from './season.js';
// Weather. "Typical" rolls a day from the 30-year mean rainfall; the exact sequence of days is invented.
export const KINDS = ['Typical', 'Clear', 'Cloudy', 'Rain', 'Snow', 'Fog'];
const T = { Clear: [.42, 1, 0, 0, 1], Cloudy: [.95, .42, 0, 0, .8], Rain: [1.1, .22, 1, 0, .45], Snow: [1.0, .3, 0, 1, .42], Fog: [.9, .3, 0, 0, .1] }; // cloud, sun, rain, snow, visibility
const h = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
export class Weather {
  constructor(scene, q) {
    this.pick = 'Typical'; this.v = [...T.Clear]; const n = this.n = q.shadow ? 2600 : 1000, P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; P.set(a, i * 6); P.set(a, i * 6 + 3); E[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1)); this.u = { t: U.uTime, amt: { value: 0 }, night: U.uNight };
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float e;uniform float t,amt;varying float a;void main(){vec3 S=vec3(34.,20.,34.);vec3 w=vec3(position.x*S.x+t*2.,position.y*S.y-t*(19.+position.x*5.),position.z*S.z);vec3 q=mod(w-cameraPosition,S)-S*.5+cameraPosition;q+=e*vec3(-.06,.62,0.);a=step(fract(position.z*77.3),amt)*(.2+e*.35);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', fragmentShader: 'uniform float night;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(vec3(.78,.84,.9)*(1.-night*.6),a);}' })); this.rain.frustumCulled = false; scene.add(this.rain);
  }
  kind(D, cl) { if (this.pick !== 'Typical') return this.pick; const d = Math.floor(D), r = h(d), p = cl.at('rain', d) / 4.6; if (d === 276 || d === 120 || d === 273 || d === 172) return 'Clear'; return r < p ? (cl.at('mean', d) < .6 ? 'Snow' : 'Rain') : r < p + .24 ? 'Cloudy' : r > .965 ? 'Fog' : 'Clear'; }
  update(D, cl, dt) { this.now = this.kind(D, cl); const k = Math.min(1, dt * 1.1); T[this.now].forEach((x, i) => this.v[i] += (x - this.v[i]) * k); const [c, s, r, sn, vis] = this.v; U.uWet.value = lerp(U.uWet.value, r, Math.min(1, dt * .5)); this.u.amt.value = r; this.rain.visible = r > .03; return { cloud: c, sun: s, rain: r, snow: sn, vis }; }
}
