import * as THREE from 'three';
import { mergeColored, box, cyl, cone, sph, ico, mat4, rot, textTex } from './geo.js';
// The player: a Siberian flying squirrel (liito-orava), the shy neighbour of the campus woods, in student overalls.
const L = c => new THREE.MeshLambertMaterial({ color: c }), VC = () => new THREE.MeshLambertMaterial({ vertexColors: true });
export class Squirrel {
  constructor() {
    const g = this.g = new THREE.Group(), F = '#a9a39b', Bk = '#8d877f', W = '#efe9df', b = this.body = new THREE.Group(); g.add(b);
    const mk = (l, p = b, m = VC()) => { const o = new THREE.Mesh(mergeColored(l), m); o.castShadow = true; p.add(o); return o; };
    mk([[sph(.27, 18, 14), F, rot(0, .72, 0, 0, 0, 0, 1, 1.15, .92)], [sph(.22, 16, 12), W, rot(0, .72, .09, 0, 0, 0, .95, 1.12, .85)]]);
    this.suit = L('#1a1a1c'); const s = new THREE.Mesh(mergeColored([[cyl(.265, .29, .3, 18), '#fff', mat4(0, .46, 0)], [cyl(.285, .275, .09, 18), '#fff', mat4(0, .63, 0)], [box(.11, .36, .06), '#fff', rot(-.1, .47, .29, .12, 0, .22)], [box(.11, .33, .06), '#fff', rot(.11, .48, .29, .1, 0, -.3)], [sph(.085, 8, 6), '#fff', mat4(0, .63, .28)]]), this.suit); s.castShadow = true; b.add(s);
    mk([['#f3c211', -.2, .5, .18], ['#d6322f', .22, .42, .17], ['#2f7fd3', .24, .55, .1], ['#f5f3ee', -.25, .37, .1]].map(([c, x, y, z]) => [cyl(.045, .045, .02, 10), c, rot(x, y, z, Math.PI / 2, 0, -Math.sign(x) * .9)]));
    const h = this.head = new THREE.Group(); h.position.set(0, 1.12, .03); b.add(h);
    mk([[sph(.25, 20, 16), F, rot(0, .06, 0, 0, 0, 0, 1.06, .95, .98)], [sph(.16, 14, 10), W, rot(0, -.02, .13, 0, 0, 0, 1.15, .8, .8)], [sph(.028, 8, 6), '#d98f8a', mat4(0, .03, .265)], ...[-1, 1].flatMap(s => [[sph(.085, 12, 10), Bk, rot(s * .18, .27, -.01, 0, 0, -s * .3, .85, 1.25, .45)], [sph(.06, 10, 8), '#d9a79c', rot(s * .18, .27, .02, 0, 0, -s * .3, .8, 1.2, .4)]]), ...[-1, 1].flatMap(s => [[sph(.088, 16, 12), '#7a716a', rot(s * .122, .075, .160, 0, 0, 0, 1, 1.02, .7)], [sph(.062, 16, 12), '#120d0b', rot(s * .124, .078, .188, 0, 0, 0, 1, 1.08, .72)], [sph(.016, 8, 6), '#ffffff', mat4(s * .108, .108, .226)], [box(.2, .006, .006), '#ddd', rot(s * .2, -.01, .2, 0, -s * .5, s * .12)], [box(.2, .006, .006), '#ddd', rot(s * .2, -.035, .2, 0, -s * .5, -s * .08)]])], h);
    // teekkari cap: white crown, black velvet band, peak, tassel
    const c = this.cap = new THREE.Group(); c.position.set(.015, .235, -.015); c.rotation.set(-.12, 0, -.1); h.add(c);
    mk([[cyl(.205, .205, .075, 24), '#101012', mat4(0, 0, 0)], [cyl(.31, .2, .085, 6), '#f7f6f2', mat4(0, .075, 0)], [cyl(.24, .31, .045, 6), '#fbfaf7', mat4(0, .138, 0)], [sph(.02, 6, 5), '#111', mat4(0, .165, 0)], [cyl(.215, .235, .018, 18), '#0c0c0e', rot(0, -.035, .1, .28, 0, 0, .9, 1, .9)], [sph(.02, 8, 6), '#e2b33c', mat4(0, .005, .208)]], c);
    const t = this.tassel = new THREE.Group(); t.position.set(0, .165, 0); c.add(t); mk([[cyl(.009, .009, .34, 5), '#111', rot(.15, .01, 0, 0, 0, 1.55)], [cyl(.012, .045, .2, 8), '#141416', mat4(.33, -.1, 0)]], t);
    const limb = (x, y, z, len, col, foot) => { const p = new THREE.Group(); p.position.set(x, y, z); mk([[cyl(.05, .042, len, 8), col, mat4(0, -len / 2, 0)], [sph(.058, 8, 6), W, rot(0, -len, foot ? .05 : 0, 0, 0, 0, 1, .7, foot ? 1.7 : 1)]], p); b.add(p); return p; };
    this.arm = [limb(-.23, .92, .03, .34, F), limb(.23, .92, .03, .34, F)]; this.leg = [limb(-.13, .36, 0, .32, '#2a2a2d', 1), limb(.13, .36, 0, .32, '#2a2a2d', 1)]; this.leg.forEach(l => l.children[0].material = this.suitVC = this.suitVC || VC());
    this.tail = new THREE.Group(); this.tail.position.set(0, .42, -.24); b.add(this.tail); mk([[sph(.15, 14, 10), Bk, rot(0, .34, -.13, .28, 0, 0, 1, 2.9, .5)], [sph(.12, 12, 8), F, rot(0, .36, -.1, .28, 0, 0, 1, 2.8, .4)]], this.tail);
    // patagium
    const sh = new THREE.Shape([[0, .28], [.82, .42], [.62, .02], [.72, -.42], [0, -.3]].map(a => new THREE.Vector2(...a))), mg = new THREE.ShapeGeometry(sh); this.wing = [-1, 1].map(s => { const m = new THREE.Mesh(mg, new THREE.MeshLambertMaterial({ color: '#c9c1b6', side: THREE.DoubleSide })); m.position.set(s * .12, .72, -.06); m.scale.x = s; m.castShadow = true; b.add(m); return m; });
    this.t = 0; this.pose('walk', 0, 0, 0, 1);
  }
  patches(v) { if (!v || this.pt) return; this.pt = 1; const m = new THREE.Mesh(mergeColored([['#6a3b8f', -.08, .52, .272], ['#1f9d6b', .02, .39, .285], ['#f08bb4', .27, .47, -.02]].map(([c, x, y, z]) => [cyl(.05, .05, .02, 10), c, rot(x, y, z, Math.PI / 2, 0, -x * 3)])), new THREE.MeshLambertMaterial({ vertexColors: true })); this.body.add(m); }
  color(c) { this.suit.color.set(c); this.suitVC.color.set(c); this.suitVC.vertexColors = false; this.suitVC.needsUpdate = true; }
  pose(mode, sp, dt, vy, k = Math.min(1, dt * 9)) {
    this.t += dt * (mode === 'walk' ? 3 + sp * 1.9 : 6); const S = Math.sin(this.t), mv = Math.min(1, sp / 3), L = (o, p, v) => { o[p] += (v - o[p]) * k; };
    const air = mode === 'fly', ride = mode === 'bike', sit = mode === 'sit', b = this.body;
    L(b.rotation, 'x', air ? 1.15 - Math.max(-.5, Math.min(.5, vy * .06)) : ride ? .22 : mv * .16); b.position.y += ((air ? .35 : ride ? .32 : sit ? -.12 : Math.abs(S) * .06 * mv) - b.position.y) * k; b.position.z += ((air ? -.5 : ride ? -.18 : 0) - b.position.z) * k;
    L(this.head.rotation, 'x', air ? -.95 : ride ? -.18 : S * .04 * mv); 
    this.arm.forEach((a, i) => { const s = i ? 1 : -1; L(a.rotation, 'z', air ? s * 1.75 : ride ? s * .35 : s * .28); L(a.rotation, 'x', air ? -.2 : ride ? -1.25 : s * S * .9 * mv); });
    this.leg.forEach((a, i) => { const s = i ? 1 : -1; L(a.rotation, 'z', air ? s * .85 : 0); L(a.rotation, 'x', air ? .2 : ride ? -.75 + s * S * .5 * mv : sit ? -1.4 : -s * S * 1.0 * mv); });
    L(this.tail.rotation, 'x', air ? -1.5 : ride ? -.5 : -.1 + Math.sin(this.t * .5) * .06); this.tassel.rotation.y = Math.sin(this.t * .7) * .25; this.tassel.rotation.z = -Math.min(.6, sp * .03);
    this.wing.forEach((w, i) => { const s = i ? 1 : -1, v = air ? 1 : .001; w.scale.x += (s * v - w.scale.x) * k; w.visible = Math.abs(w.scale.x) > .05; w.rotation.y = Math.sin(this.t * 1.7) * .06 * s; });
  }
}
