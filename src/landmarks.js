import * as THREE from 'three';
import { mergeColored, box, cyl, cone, ico, sph, mat4, rot, prng, textTex } from './geo.js';
import { propMat, pairs, U } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Landmarks {
  constructor(w, scene) { this.w = w; this.s = scene; this.m = propMat(); this.doors = {}; this.sets = {}; this.spin = [];
    this.amfi(); w.finishBuildings(); this.tower(); this.dipoli(); this.chapel(); this.art(); this.metro(); this.trams(); this.wappu(); this.otatarha(); this.kokko(); }
  add(list, x = 0, y = 0, z = 0, ry = 0, m = this.m) { const o = new THREE.Mesh(mergeColored(list), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; this.s.add(o); return o; }
  g(x, z) { return this.w.ground(x, z); }

  amfi() { // Aalto's auditorium: outdoor seating, then copper-and-glass light bands, then the sloping copper roof
    const C = [31.5, -64.5], y0 = this.g(31, -62), a0 = -48 * Math.PI / 180, a1 = 36 * Math.PI / 180, n = 28, L = [];
    const rings = []; let r = 8.4, h = .25; for (let i = 0; i < 14; i++) { rings.push([r, r + .82, h, '#b9afa2']); r += .82; h += .42; }
    const lv0 = h; for (let i = 0; i < 5; i++) { rings.push([r, r + 1.9, h + 1.95 * (i + 1), 'band']); r += 1.9; } const top0 = h + 9.75;
    const P = [], N = [], Cc = [], c = new THREE.Color(); const quad = (a, b, d, e, nn, col) => { c.set(col); for (const v of [a, b, d, a, d, e]) { P.push(...v); N.push(...nn); Cc.push(c.r, c.g, c.b); } };
    const pt = (r, a, h) => [C[0] + r * Math.sin(a), y0 + h, C[1] - r * Math.cos(a)];
    let prev = -1; for (const [ra, rb, hh, col] of rings) {
      for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2, inn = [-Math.sin(m), 0, Math.cos(m)];
        quad(pt(ra, a, hh), pt(ra, b, hh), pt(rb, b, hh), pt(rb, a, hh), [0, 1, 0], col === 'band' ? '#6f9a86' : col);
        if (col === 'band') { quad(pt(ra, a, prev), pt(ra, b, prev), pt(ra, b, prev + .5), pt(ra, a, prev + .5), inn, '#5d8a76'); quad(pt(ra, a, prev + .5), pt(ra, b, prev + .5), pt(ra, b, hh), pt(ra, a, hh), inn, i % 2 ? '#cfe0e4' : '#b9d0d6'); const e = .012, q = ra - .06; quad(pt(q, a, prev), pt(q, a + e, prev), pt(q, a + e, hh), pt(q, a, hh), inn, '#4f7a68'); }
        else quad(pt(ra, a, prev), pt(ra, b, prev), pt(ra, b, hh), pt(ra, a, hh), inn, '#8d8378'); }
      prev = hh; }
    const rs = r, re = 38.4, he = 23.5, hs = top0, seg = 8;
    for (let k = 0; k < seg; k++) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, r0 = rs + (re - rs) * k / seg, r1 = rs + (re - rs) * (k + 1) / seg, H = q => hs + (he - hs) * (q - rs) / (re - rs); quad(pt(r0, a, H(r0)), pt(r0, b, H(r0)), pt(r1, b, H(r1)), pt(r1, a, H(r1)), [0, .93, .3], i % 2 ? '#6b9783' : '#7aa793'); }
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2; quad(pt(re, a, -2), pt(re, b, -2), pt(re, b, he), pt(re, a, he), [Math.sin(m), 0, -Math.cos(m)], '#a5614d'); }
    const prof = [...rings.map(q => [q[0], q[1], q[2]]), [rs, re, null]];
    for (const [a, sg] of [[a0, -1], [a1, 1]]) for (const [ra, rb, hh] of prof) { const H = hh ?? null, nn = [Math.cos(a) * sg, 0, Math.sin(a) * sg]; quad(pt(ra, a, -2), pt(rb, a, -2), pt(rb, a, H ?? he), pt(ra, a, H ?? hs), nn, '#a5614d'); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    const m2 = propMat(); m2.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m2); o.castShadow = o.receiveShadow = true; this.s.add(o);
    const W = this.w; for (let x = -10; x < 62; x++) for (let z = -106; z < -50; z++) { const dx = x + .5 - C[0], dz = z + .5 - C[1], q = Math.hypot(dx, dz), a = Math.atan2(dx, -dz); if (a < a0 || a > a1 || q < 8.4 || q > re) continue; const e = rings.find(k => q >= k[0] && q < k[1]), hh = e ? e[2] : hs + (he - hs) * (q - rs) / (re - rs); W.roof[(z + W.S) * W.R + x + W.S] = y0 + hh; }
  }
  tower() {
    const x = -394, z = 423, y = this.g(x, z), L = [], n = 10, con = '#a8a297';
    L.push([cyl(18.4, 16.6, 14.5, n), con, mat4(0, 43.6, 0)], [cyl(18.9, 18.9, 1.1, n), '#969086', mat4(0, 51.2, 0)], [cyl(16.6, 13, 2.2, n), '#8f897f', mat4(0, 35.4, 0)], [cyl(4.2, 4.6, 35, 12), '#9d978c', mat4(0, 17, 0)], [cyl(4, 4, 4.5, 8), '#8e887e', mat4(0, 54, 0)], [cyl(.12, .2, 9, 5), '#777', mat4(0, 60, 0)]);
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283; L.push([box(1.9, 37, 3), '#9f998e', new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 17.5, 14.6))]); for (let k = 0; k < 9; k++) L.push([box(10.6, .1, .12), '#8d877c', new THREE.Matrix4().makeRotationY(i / n * 6.283 + .314).multiply(rot(0, 38 + k * 1.45, 16.05 + k * .19, 0, 0, 0))]); }
    this.add(L, x, y - .5, z); this.w.platforms.push({ x, z, r: 18.4, top: y + 51.2, bot: y + 34 }); this.towerTop = y + 51.2;
    for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) if (Math.hypot(i + .5, j + .5) < 4.6) this.w.roof[(z + i + 900) * 1800 + x + j + 900] = y + 34;
  }
  dipoli() {
    const R = prng(3), b = this.w.d.buildings.find(b => b.n === 'Dipoli'), L = [], ring = b.s.length > 3 ? null : b.s[0].r[0];
    for (const s of b.s) { const p = pairs(s.r[0]); for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(a[0] - c[0], a[1] - c[1]); for (let k = 0; k < l; k += 1.7) { const t = k / l, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; let out = 0; for (const [q, w] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (this.w.roofAt(x + q, z + w) < 0) out++; if (!out || R() < .3) continue; const s = .55 + R() * 1.1; L.push([ico(1, 0), ['#8d8580', '#a08d85', '#77726e'][R() * 3 | 0], rot(x + R() - .5, this.g(x, z) + s * .25, z + R() - .5, R() * 3, R() * 3, R(), s, s * .75, s)]); } } }
    this.add(L);
    const k = [], y = this.g(282, 16); for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) { const t = i / 9, a = j / 12 * 6.283 + (i % 2) * .26, r = 1.15 * Math.sin(.35 + t * 2.6); k.push([cone(.3, .7, 4), i % 2 ? '#dfe6ea' : '#b7c3c9', new THREE.Matrix4().makeTranslation(Math.sin(a) * r, 1.1 + t * 2.4, Math.cos(a) * r).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.2, a, 0, 'YXZ')))]); } this.add([[cyl(.7, .9, .6, 8), '#6b6865', mat4(0, .3, 0)], ...k], 282, y, 16);
  }
  chapel() {
    const x = 562, z = -466, y = this.g(x, z), L = []; // timber-slat belfry beside the brick forecourt
    for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) L.push([box(.22, 9, .22), '#23211f', mat4(a, 4.5, b)]);
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) L.push([box(3.6, .16, .08), '#2d2926', mat4(0, 4.6 + i * .3, s * 1.75)], [box(.08, .16, 3.6), '#2d2926', mat4(s * 1.75, 4.6 + i * .3, 0)]);
    L.push([box(.12, 2.4, .12), '#1b1a19', mat4(0, 10.1, 0)], [box(1.1, .12, .12), '#1b1a19', mat4(0, 10.6, 0)]); this.add(L, x, y, z);
    const cx = 568, cz = -515; this.add([[box(.2, 5.2, .2), '#e9e6de', mat4(0, 2.6, 0)], [box(2.4, .2, .2), '#e9e6de', mat4(0, 3.9, 0)]], cx, this.g(cx, cz), cz, .28); // the outdoor cross seen through the altar window
  }
  art() {
    // Learning Centre: round roof lights and the entrance canopy on dark green columns
    { const L = [], y = this.w.roofAt(44, 28); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = 26 + i * 8.6 + j * -5, z = 4 + i * 10.4 + j * 6; if (Math.abs(this.w.roofAt(x, z) - y) < .3) L.push([cyl(1.5, 1.9, 1.5, 18), '#d9d7d0', mat4(x, y + .7, z)], [cyl(1.35, 1.35, .1, 18), '#a9c6cf', mat4(x, y + 1.5, z)]); } this.add(L);
      const g = this.g(47, 62), C = [[box(15, .35, 5), '#e4e1d8', mat4(0, 3.5, 0)]]; for (let i = 0; i < 6; i++) C.push([cyl(.16, .16, 3.4, 10), '#2f4a40', mat4(-6.6 + i * 2.64, 1.7, 1.9)]); this.add(C, 41, g, 58, -.42); }
    // Jämerän silmä: a granite slab with an eye; Resinahka: the old rail trolley; plus simple plinths for other mapped works
    const sh = new THREE.Shape([[-1.1, 0], [-1, 2.6], [-.75, 3.9], [.2, 4.2], [1, 3.8], [1.15, 1.5], [1.2, 0]].map(a => new THREE.Vector2(...a))), h = new THREE.Path(); h.moveTo(-.55, 1.35); [[-.62, 2.6], [-.5, 3.45], [.1, 3.6], [.5, 3.4], [.45, 2.2], [.2, 1.35], [-.15, 1.1]].forEach(a => h.lineTo(...a)); h.closePath(); sh.holes.push(h);
    this.add([[new THREE.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 1 }), '#a98379']], 509, this.g(509, -316) - .1, -316, -.43);
    this.add([[box(2.6, .16, 1.5), '#a4835a', mat4(0, .85, 0)], ...[[-.85, .75], [.85, .75], [-.85, -.75], [.85, -.75]].map(([a, b]) => [cyl(.36, .36, .1, 14), '#4a554c', rot(a, .45, b, Math.PI / 2, 0, 0)]), [box(.1, 1.2, .1), '#2e3a46', rot(-.3, 1.4, 0, 0, 0, .3)], [box(.1, 1.2, .1), '#2e3a46', rot(.3, 1.4, 0, 0, 0, -.3)], [box(2.3, .1, .1), '#3a4a58', rot(0, 1.95, 0, 0, 0, .12)], [box(5, .1, .08), '#5a4a40', mat4(0, .08, .7)], [box(5, .1, .08), '#5a4a40', mat4(0, .08, -.7)]], 529, this.g(529, -328), -328, .5);
    for (const [x, z, c] of [[270, 117, '#7d6a4f'], [51, -217, '#6a7078'], [363, -84, '#a33e2c'], [107, -530, '#5b6f7a'], [600, -570, '#a99a86'], [181, 551, '#77828a']]) this.add([[box(1.1, .5, 1.1), '#8d8984', mat4(0, .25, 0)], [new THREE.TorusKnotGeometry(.5, .14, 40, 6, 2, 3), c, mat4(0, 1.5, 0)]], x, this.g(x, z), z);
  }
  metro() {
    for (const [x, z] of [[-345, -10], [-30, 40]]) { const t = textTex('M', { w: 128, h: 128, bg: '#d8202a', font: '800 100px "Schibsted Grotesk", sans-serif' }), y = this.g(x, z); this.add([[cyl(.08, .1, 4.4, 6), '#33373a', mat4(0, 2.2, 0)]], x, y, z); const s = new THREE.Mesh(box(1.1, 1.1, .18), new THREE.MeshBasicMaterial({ map: t })); s.position.set(x, y + 4.4, z); s.rotation.y = .6; this.s.add(s); this.spin.push(s); }
  }
  trams() { // Raide-Jokeri light rail, line 15, running on its mapped track
    const p = pairs(this.w.d.tram), D = [0]; for (let i = 1; i < p.length; i++) D.push(D[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.tp = p; this.tD = D;
    const seg = (cab) => { const L = [[box(2.4, 2.5, 6.7), '#e8ebe6', mat4(0, 1.85, 0)], [box(2.44, 1, 6.1), '#20282b', mat4(0, 2.1, 0)], [box(2.45, .55, 6.72), '#00835a', mat4(0, .85, 0)], [box(2.1, .3, 5.6), '#5b6164', mat4(0, 3.25, 0)]]; if (cab) L.push([box(2.2, 1.9, .9), '#00835a', mat4(0, 1.5, 3.6)], [box(2, 1.1, .1), '#1a2023', rot(0, 2.3, 3.95, -.25, 0, 0)], [box(.4, .16, .06), '#fff6d8', mat4(.7, 1, 4.08)], [box(.4, .16, .06), '#fff6d8', mat4(-.7, 1, 4.08)]); return L; };
    this.trams = [0, 1].map(k => ({ s: k * .5, dir: k ? -1 : 1, cars: [0, 1, 2, 3, 4].map(i => { const o = this.add(seg(i === 0 || i === 4)); if (i === 4) o.userData.flip = 1; return o; }) }));
  }
  tramPos(s) { const D = this.tD, p = this.tp; let i = 1; while (i < D.length - 1 && D[i] < s) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; }
  tick(t, dt) {
    const T = this.tD.at(-1) - 60; for (const tr of this.trams) { tr.s += dt * 9 / T; const s = tr.s % 1, base = (tr.dir > 0 ? s : 1 - s) * T + 20, off = tr.dir > 0 ? 0 : 3.1;
      tr.cars.forEach((c, i) => { const a = this.tramPos(base + (2 - i) * 7 * tr.dir + 1.5), b = this.tramPos(base + (2 - i) * 7 * tr.dir - 1.5), dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz) || 1, x = (a[0] + b[0]) / 2 - dz / l * off, z = (a[1] + b[1]) / 2 + dx / l * off; c.position.set(x, Math.max(this.g(x, z), .3) + .1, z); c.rotation.y = Math.atan2(dx, dz) + (c.userData.flip ? Math.PI : 0) + (tr.dir < 0 ? Math.PI : 0); }); }
    this.spin.forEach(s => s.rotation.y += dt * .4);
    if (this.sets.kokko.visible) this.fire.children.forEach((f, i) => { f.scale.y = 1 + .35 * Math.sin(t * 7 + i * 2); f.rotation.y = t + i; });
    if (this.sets.wappu.visible) this.balloons.position.y = Math.sin(t * .8) * .15;
  }
  // Which door of a building faces a given outside point
  door(name, ox, oz, title) {
    const b = this.w.d.buildings.find(b => b.n === name || b.id === name); let best = [1e9];
    for (const s of b.s) if (!s.b) { const p = pairs(s.r[0]); p.forEach((a, i) => { const c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 5) return; const t = Math.min(1 - 2.2 / l, Math.max(2.2 / l, ((ox - a[0]) * (c[0] - a[0]) + (oz - a[1]) * (c[1] - a[1])) / l / l)), x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, d = Math.hypot(ox - x, oz - z); if (d < best[0]) best = [d, x, z, ox - x, oz - z, c[0] - a[0], c[1] - a[1]]; }); }
    let [, x, z, dx, dz, ex, ez] = best, l = Math.hypot(ex, ez), nx = -ez / l, nz = ex / l; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; }
    const gy = this.g(x + nx * 2, z + nz * 2), a = Math.atan2(nx, nz);
    this.add([[box(3.4, 3, .3), '#26292b', mat4(0, 1.5, 0)], [box(1.4, 2.5, .34), '#9fc0cb', mat4(-.75, 1.3, .02)], [box(1.4, 2.5, .34), '#9fc0cb', mat4(.75, 1.3, .02)], [box(4.2, .2, 2.2), '#c4161c', mat4(0, 3.15, .9)], [box(3.6, .12, 2.6), '#8b8680', mat4(0, .02, 1.3)]], x + nx * .1, gy, z + nz * .1, a);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .8), new THREE.MeshBasicMaterial({ map: textTex(title, { w: 672, h: 128, bg: '#c4161c', font: '700 58px "Schibsted Grotesk", sans-serif' }), toneMapped: false })); s.position.set(x + nx * 2.08, gy + 3.55, z + nz * 2.08); s.rotation.y = a; this.s.add(s);
    return { x: x + nx * 3, z: z + nz * 3, a };
  }
  group(id) { const g = new THREE.Group(); g.visible = false; this.s.add(g); this.sets[id] = g; return g; }
  into(g, list, x = 0, y = 0, z = 0, ry = 0) { const o = this.add(list, x, y, z, ry); g.add(o); return o; }
  wappu() {
    const g = this.group('wappu'), R = prng(21), roofY = this.w.roofAt(531, -380), cols = ['#e23b3b', '#f6c21c', '#2f7fd3', '#f08bb4', '#3aa35b', '#f5f5f0', '#7d4aa8'];
    this.smokkiRoof = roofY;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.7), new THREE.MeshBasicMaterial({ map: textTex('HAUSKAA WAPPUA!', { w: 1024, h: 128, bg: '#f7f6f1', fg: '#c4161c', font: '800 92px "Schibsted Grotesk", sans-serif' }), side: THREE.DoubleSide, toneMapped: false })); ban.position.set(537.4, roofY - .3, -380); ban.rotation.y = Math.PI / 2 - .06; g.add(ban);
    this.into(g, [[box(1, 1.2, .7), '#6b4a30', mat4(0, .6, 0)], [cyl(.03, .03, .7, 5), '#222', mat4(0, 1.4, .1)], [sph(.09, 8, 6), '#111', mat4(0, 1.75, .1)], [box(.8, 1.3, .7), '#1c1c1e', mat4(-3, .65, 0)], [box(.8, 1.3, .7), '#1c1c1e', mat4(3, .65, 0)]], 533.6, roofY, -380, Math.PI / 2);
    // guild tents, sima and munkki tables, balloons, streamers
    const T = []; for (const [x, z, i] of [[538, -328, 0], [546, -325, 1], [554, -324, 2], [120, -28, 3], [132, -20, 4], [112, -14, 5], [128, -6, 6], [144, -30, 0]]) { const y = this.g(x, z); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) T.push([cyl(.04, .04, 2.3, 5), '#ddd', mat4(x + a, y + 1.15, z + b)]); T.push([cone(2.4, 1.1, 4), cols[i], new THREE.Matrix4().makeTranslation(x, y + 2.8, z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4))], [box(2.2, .08, .8), '#c9a26d', mat4(x, y + .8, z)]); for (let k = 0; k < 5; k++) T.push([k % 2 ? sph(.1, 6, 5) : cyl(.05, .07, .3, 6), k % 2 ? '#b5722f' : '#f2cf4a', mat4(x - .8 + k * .4, y + .95, z)]); } this.into(g, T);
    const B = []; for (let i = 0; i < 70; i++) { const c = [[537, -358], [537, -402], [31, -48], [250, 160], [546, -326], [120, -20]][i % 6], x = c[0] + R() * 5 - 2.5, z = c[1] + R() * 5 - 2.5, y = this.g(x, z) + 5.2 + R() * 2.4; B.push([ico(.34, 1), cols[i % 7], mat4(x, y, z, 0, 1, 1.2)], [cyl(.008, .008, 3.4, 3), '#eee', mat4(x, y - 2, z)]); } this.balloons = this.into(g, B);
    const st = []; for (let k = 0; k < 5; k++) for (let i = 0; i < 40; i++) { const t = i / 39, x = 537 + t * 22, z = -400 + k * 11 + t * 3; st.push([box(.62, .02, .13), cols[k], rot(x, roofY + 1.5 - Math.sin(t * 3.14) * 1.8 - t * .6, z + Math.sin(i * .9) * .16, Math.sin(i * .8) * .8, 0, 0)]); } this.into(g, st);
    // Finnish flags on every mapped flagpole
    const f = this.group('flags'), c = document.createElement('canvas'); c.width = 180; c.height = 110; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 180, 110); q.fillStyle = '#0a3c82'; q.fillRect(50, 0, 30, 110); q.fillRect(0, 40, 180, 30); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const P = pairs(this.w.d.nodes.flag), fg = new THREE.PlaneGeometry(1.9, 1.16, 6, 1).translate(.98, 0, 0), pp = fg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 3.2) * .12); fg.computeVertexNormals(); const im = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide }), P.length); P.forEach(([x, z], i) => im.setMatrixAt(i, mat4(x, this.g(x, z) + 8.3, z, .5))); f.add(im);
  }
  otatarha() { const g = this.group('otatarha'), L = [], R = prng(4), y = this.g(252, 158);
    for (const s of [-6.6, 6.6]) L.push([box(.3, 5, .3), '#222', mat4(s, 2.5, 0)]); L.push([box(13.5, 1.1, .25), '#f6f5ef', mat4(0, 4.9, 0)]); for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) L.push([box(.5, .5, .28), '#111', mat4(-6.25 + i * .5, 4.65 + j * .5, 0)]);
    this.into(g, L, 236, this.g(236, 156), 156, -.7); const b = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, x = 243 + Math.cos(a) * 11, z = 166 + Math.sin(a) * 9; b.push([cyl(.45, .45, .7, 10), i % 2 ? '#c4161c' : '#f3f1ea', mat4(x, this.g(x, z) + .35, z)]); } this.into(g, b); }
  kokko() { const g = this.group('kokko'), x = 742, z = -300, y = .35, L = [[box(7, .5, 7), '#6d5136', mat4(0, -.1, 0)]]; /* midsummer bonfire on a raft */ for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; L.push([cyl(.1, .14, 5.4, 5), i % 2 ? '#7a5b3d' : '#5c4230', new THREE.Matrix4().makeRotationY(a).multiply(rot(0, 2.4, 1.3, -.5, 0, 0))]); } this.into(g, L, x, y, z); this.fire = new THREE.Group(); [['#ff7a18', 1.7, 6], ['#ffb52e', 1.2, 4.8], ['#ffe58a', .7, 3.4]].forEach(([c, r, h]) => { const m = new THREE.Mesh(cone(r, h, 7).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); this.fire.add(m); }); this.fire.position.set(x, y + .6, z); const l = new THREE.PointLight('#ff9a40', 260, 60, 1.8); l.position.set(x, y + 4, z); g.add(this.fire, l); }
}
