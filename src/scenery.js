import * as THREE from 'three';
import { mergeColored, box, cyl, mat4, prng, cards } from './geo.js';
import { patch, pairs, inside, U, SNOWCAP } from './world.js';

// Everything around and between the buildings: neighbouring shores and skylines (data/far.json),
// kerbs, crossings, hedges, racks (data/detail.json) and rooftop plant.
const X0 = -5000, Z0 = -4600, W = 10400, H = 9200, CELL = 50, NX = W / CELL, NZ = H / CELL, CH = 225;
const vn = (x, z) => { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };

export class Scenery {
  constructor(w, scene, q, far, det) {
    this.w = w; this.s = scene; this.q = q; this.chunks = new Map(); this.R = prng(77);
    this.land(far); this.shoreTrees(far); this.skyline(far); this.skirt();
    this.street(det); this.racks(det); this.shrubs(det); this.roofs(det); this.close();
  }

  // ---- beyond the map ------------------------------------------------------
  land(far) {
    const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff'; const k = cw / W; g.setTransform(k, 0, 0, k, -X0 * k, -Z0 * k); for (const p of far.land) { g.beginPath(); for (const r of p) { for (let i = 0; i < r.length; i += 2) i ? g.lineTo(r[i], r[i + 1]) : g.moveTo(r[i], r[i + 1]); g.closePath(); } g.fill('evenodd'); } g.fillRect(-899, -899, 1798, 1798); return [c, g]; };
    const [mc] = mk(this.q.shadow ? 2080 : 1040, this.q.shadow ? 1840 : 920), [, g2] = mk(NX * 2, NZ * 2), px = g2.getImageData(0, 0, NX * 2, NZ * 2).data;
    const m = this.mask = new Float32Array((NX + 1) * (NZ + 1)), at = (i, j) => px[(Math.max(0, Math.min(NZ * 2 - 1, i)) * NX * 2 + Math.max(0, Math.min(NX * 2 - 1, j))) * 4] / 255;
    for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NX; j++) m[i * (NX + 1) + j] = (at(i * 2, j * 2) + at(i * 2 - 1, j * 2) + at(i * 2, j * 2 - 1) + at(i * 2 - 1, j * 2 - 1)) / 4;
    let b = m.slice(); for (let k = 0; k < 5; k++) { const c = b.slice(); for (let i = 1; i < NZ; i++) for (let j = 1; j < NX; j++) { const o = i * (NX + 1) + j; c[o] = (b[o] * 2 + b[o - 1] + b[o + 1] + b[o - NX - 1] + b[o + NX + 1]) / 6; } b = c; }
    this.hy = new Float32Array(b.length);
    for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NX; j++) { const o = i * (NX + 1) + j, x = X0 + j * CELL, z = Z0 + i * CELL, s = Math.max(0, b[o] - .45) / .55; let y = 1.6 + s * s * (3 - 2 * s) * (7 + 15 * vn(x * .0021, z * .0021)); const e = Math.max(Math.abs(x) - 900, Math.abs(z) - 900, 0) / 300; if (e < 1) { const k = this.w.ground(Math.max(-899, Math.min(899, x)), Math.max(-899, Math.min(899, z))); y = Math.max(1.2, k - .15) * (1 - e) + y * e; } this.hy[o] = y; }
    const P = [], I = [], id = new Map(), v = (i, j) => { const o = i * (NX + 1) + j; if (!id.has(o)) { id.set(o, P.length / 3); P.push(X0 + j * CELL, this.hy[o], Z0 + i * CELL); } return id.get(o); };
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NX; j++) { const x = X0 + j * CELL, z = Z0 + i * CELL; if (x >= -900 && x < 900 && z >= -900 && z < 900) continue; let any = 0; for (let a = -1; a < 3; a++) for (let c = -1; c < 3; c++) any += at(i * 2 + a, j * 2 + c); if (!any) continue; const a = v(i, j), c = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); I.push(a, c, d, d, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const t = new THREE.CanvasTexture(mc); t.flipY = false; t.anisotropy = 8; this.uL = { value: t };
    const mat = patch(new THREE.MeshLambertMaterial(), { uniforms: { lm: this.uL }, fPars: 'uniform sampler2D lm;', fColor: `
      if(texture2D(lm,(vW.xz-vec2(${X0}.,${Z0}.))/vec2(${W}.,${H}.)).r<.5)discard;
      float f1=fbm(vW.xz*.0045),f2=fbm(vW.xz*.05),wd=smoothstep(.42,.56,f1+(f2-.5)*.18);
      vec3 grass=mix(vec3(.40,.36,.22),vec3(.29,.38,.14),uGreen),wood=mix(vec3(.13,.17,.10),mix(vec3(.13,.20,.07),vec3(.42,.33,.10),uGold*.55),uLeaf);
      vec3 col=mix(grass,wood,wd)*(.72+.56*f2);col=mix(col,vec3(.40,.39,.37),smoothstep(.60,.72,fbm(vW.xz*.011+9.))*.45*(1.-wd));
      col=mix(col,vec3(.45,.42,.35),smoothstep(2.6,1.4,vW.y)*.6);
      col=mix(col,vec3(.86,.9,.96)*(.9+.12*f2),smoothstep(.1,.7,uSnow)*mix(.92,.42,wd));diffuseColor.rgb=col;` });
    this.s.add(new THREE.Mesh(g, mat));
  }
  farY(x, z) { const u = Math.min(NX - .001, Math.max(0, (x - X0) / CELL)), v = Math.min(NZ - .001, Math.max(0, (z - Z0) / CELL)), i = v | 0, j = u | 0, a = v - i, b = u - j, o = i * (NX + 1) + j, h = this.hy; return (h[o] * (1 - b) + h[o + 1] * b) * (1 - a) + (h[o + NX + 1] * (1 - b) + h[o + NX + 2] * b) * a; }
  isLand(x, z) { const j = Math.round((x - X0) / CELL), i = Math.round((z - Z0) / CELL); return i >= 0 && j >= 0 && i <= NZ && j <= NX && this.mask[i * (NX + 1) + j] > .9; }

  shoreTrees(far) {
    const R = this.R, M = [], out = (x, z, p = 6) => Math.abs(x) > 900 + p || Math.abs(z) > 900 + p, k = this.q.shadow ? 1 : .4, B = new Set(); for (let i = 0; i < far.b.length; i += 6) { const x = far.b[i] * 2, z = far.b[i + 1] * 2, r = Math.max(far.b[i + 2], far.b[i + 3]) + 14; if (Math.hypot(x, z) < 3600) for (let a = -r; a <= r; a += 14) for (let b = -r; b <= r; b += 14) B.add(Math.round((x + a) / 14) + ':' + Math.round((z + b) / 14)); }
    const put = (x, z, s) => { if (out(x, z) && !B.has(Math.round(x / 14) + ':' + Math.round(z / 14))) M.push(mat4(x, this.farY(x, z) - .6, z, R() * 3.14, (9 + R() * 7) * s)); };
    for (const p of far.land) for (const r of p) for (let i = 0, n = r.length; i < n; i += 2) { const ax = r[i], az = r[i + 1], bx = r[(i + 2) % n], bz = r[(i + 3) % n], L = Math.hypot(bx - ax, bz - az); if (Math.hypot(ax, az) > 4300 || Math.abs(ax) > 4950 && ax === bx) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L, sg = this.isLand((ax + bx) / 2 + nx * 45, (az + bz) / 2 + nz * 45) ? 1 : -1; for (let t = R() * 14; t < L; t += (9 + R() * 14) / k) { const o = (5 + R() * 26) * sg; if (R() < .82) put(ax + (bx - ax) * t / L + nx * o, az + (bz - az) * t / L + nz * o, 1); } }
    for (let i = 0; i < 24000 * k; i++) { const a = R() * 6.283, d = 900 + R() * R() * 3000, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 1.15; if (!this.isLand(x, z)) continue; if (vn(x * .006, z * .006) + (R() - .5) * .5 < .42) continue; put(x, z, 1.1); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), S = prng(8); // left: spruce, right: birch
    const dab = (x, y, r, l) => { g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 0, 7); g.fill(); };
    g.fillStyle = '#555'; g.fillRect(61, 210, 6, 46); g.fillRect(189, 160, 6, 96);
    for (let i = 0; i < 420; i++) { const t = S(), y = 232 - t * 220, r = (1 - t) * 46 + 4; dab(64 + (S() - .5) * 2 * r, y, 7 - t * 3, 110 + S() * 90 + t * 40 | 0); }
    for (let i = 0; i < 420; i++) { const a = S() * 6.283, r = Math.sqrt(S()), x = 192 + Math.cos(a) * r * 50, y = 92 + Math.sin(a) * r * 82; dab(x, y, 9, 120 + S() * 70 + (92 - y) * .5 | 0); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const G = new THREE.BufferGeometry(), P = [], N = [], T = []; for (const [dx, dz] of [[.36, 0], [0, .36]]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push((u * 2 - 1) * dx, v, (u * 2 - 1) * dz); N.push(0, 1, 0); T.push(u, v); } G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    const m = patch(new THREE.MeshLambertMaterial({ map: tx, alphaTest: .35, side: THREE.DoubleSide }), { vPars: 'varying float vK,vR;', vMain: 'vR=fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233)*43758.5);vK=step(.6,vR);\n#ifdef USE_MAP\nvMapUv.x=vMapUv.x*.5+vK*.5;\n#endif\n', fPars: 'varying float vK,vR;',
      fColor: 'vec3 dl=mix(vec3(.38,.33,.27),mix(vec3(.30,.40,.14),vec3(.80,.52,.12),uGold),uLeaf);diffuseColor.rgb*=mix(vec3(.20,.30,.16),dl,vK)*(.75+.5*vR)*1.15;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),smoothstep(.1,.8,uSnow)*.42);' });
    const o = new THREE.InstancedMesh(G, m, M.length); M.forEach((a, i) => o.setMatrixAt(i, a)); o.frustumCulled = false; this.s.add(o); this.nFar = M.length;
  }

  skyline(far) {
    const b = far.b, n = b.length / 6, o = new THREE.InstancedMesh(box(1, 1, 1).translate(0, .5, 0), null, n), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), c = new THREE.Color(), R = prng(12), pal = ['#d9d2c4', '#cfc6b5', '#b98a6c', '#a86a50', '#e2ddd2', '#c2b59f', '#a9a59b'];
    for (let i = 0; i < n; i++) { const [x, z, wd, d, a, h] = b.slice(i * 6, i * 6 + 6), y = this.farY(x * 2, z * 2); q.setFromAxisAngle(up, -a / 20); M.compose(new THREE.Vector3(x * 2, y - 4, z * 2), q, new THREE.Vector3(Math.max(6, wd * 2), h + 4, Math.max(6, d * 2))); o.setMatrixAt(i, M); c.set(h > 45 && Math.hypot(x, z) < 1000 ? '#6f8591' : pal[R() * pal.length | 0]); o.setColorAt(i, c); }
    o.material = patch(new THREE.MeshLambertMaterial(), { fColor: `
      if(vWN.y>.5)diffuseColor.rgb=mix(vec3(.36,.35,.34),vec3(.88,.92,.98),smoothstep(.05,.6,uSnow));else{float u=dot(vW.xz,vec2(vWN.z,-vWN.x)),v=vW.y;vec2 g=vec2(u/3.4,v/3.2),f=fract(g);float w=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.8),k=smoothstep(.25,.8,fwidth(g.x)+fwidth(g.y));
      diffuseColor.rgb=mix(diffuseColor.rgb*(.93+.14*h21(floor(g))),uSky*.3,mix(w,.29,k)*.8);}`,
      fEmit: 'if(vWN.y<.5){vec2 g=vec2(dot(vW.xz,vec2(vWN.z,-vWN.x))/3.4,vW.y/3.2),f=fract(g);float w=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.8)*step(.62,h21(floor(g)+7.));totalEmissiveRadiance+=mix(w,.035,smoothstep(.25,.8,fwidth(g.x)+fwidth(g.y)))*uNight*vec3(1.,.72,.38)*.8;}' });
    o.frustumCulled = false; this.s.add(o);
  }
  skirt() { // closes hairline gaps where the detailed ground meets the coarse land
    const P = [], N = [], w = this.w, S = 900, st = 6; const e = (f, nx, nz) => { for (let t = -S; t < S; t += st) { const [a, b] = f(t), [c, d] = f(t + st), y0 = w.ground(a, b), y1 = w.ground(c, d); P.push(a, y0, b, a, y0 - 7, b, c, y1, d, c, y1, d, a, y0 - 7, b, c, y1 - 7, d); for (let i = 0; i < 6; i++) N.push(0, 1, 0); } };
    e(t => [-S, t]); e(t => [S, t]); e(t => [t, -S]); e(t => [t, S]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const m = w.groundMat.clone(); m.onBeforeCompile = w.groundMat.onBeforeCompile; m.customProgramCacheKey = w.groundMat.customProgramCacheKey; m.side = THREE.DoubleSide; this.s.add(new THREE.Mesh(g, m));
  }

  // ---- streets -------------------------------------------------------------
  chunk(x, z) { const k = Math.floor(x / CH) + ':' + Math.floor(z / CH); let c = this.chunks.get(k); if (!c) this.chunks.set(k, c = { x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, P: [], N: [], C: [], F: [], bikes: [], shrubs: [], m: [] }); return c; }
  tri(c, a, b, d, n, col) { c.P.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { c.N.push(...n); c.C.push(col.r, col.g, col.b); } }
  quad(c, a, b, d, e, n, col) { this.tri(c, a, b, d, n, col); this.tri(c, a, d, e, n, col); }
  part(geo, x, z, ry, y = 0) { const c = this.chunk(x, z), m = mat4(x, this.w.ground(x, z) + y, z, ry), p = geo.attributes.position, n = geo.attributes.normal, k = geo.attributes.color, v = new THREE.Vector3(), nm = new THREE.Matrix3().setFromMatrix4(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); c.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm); c.N.push(v.x, v.y, v.z); c.C.push(k.getX(i), k.getY(i), k.getZ(i)); } }
  // A bar that follows a polyline and the ground: kerbs, edging, walls, hedges.
  bar(line, wd, h, col, { max = 4, sub = .35, from = 0, rough = 0 } = {}) {
    const c0 = new THREE.Color(col), q = []; for (let i = from; i < line.length; i += 2) q.push([line[i] / 10, line[i + 1] / 10]);
    const pts = []; for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / max)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } pts.push(q[q.length - 1]);
    const closed = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < .2, n = pts.length, S = pts.map((p, i) => { const a = pts[i ? i - 1 : closed ? n - 2 : 0], b = pts[i < n - 1 ? i + 1 : closed ? 1 : n - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, r = rough ? 1 + (vn(p[0] * 1.7, p[1] * 1.7) - .5) * rough : 1, w = wd / 2 * r, y = this.w.ground(p[0], p[1]); return [[p[0] + nx * w, y + h * r, p[1] + nz * w], [p[0] - nx * w, y + h * r, p[1] - nz * w], [p[0] + nx * w, y - sub, p[1] + nz * w], [p[0] - nx * w, y - sub, p[1] - nz * w], nx, nz]; });
    for (let i = 0; i < n - 1; i++) { const a = S[i], b = S[i + 1], c = this.chunk(a[0][0], a[0][2]); this.quad(c, a[0], b[0], b[1], a[1], [0, 1, 0], c0); this.quad(c, a[2], b[2], b[0], a[0], [a[4], 0, a[5]], c0); this.quad(c, a[1], b[1], b[3], a[3], [-a[4], 0, -a[5]], c0); }
    if (!closed && h > .3) for (const [s, f] of [[S[0], -1], [S[n - 1], 1]]) this.quad(this.chunk(s[0][0], s[0][2]), s[0], s[1], s[3], s[2], [s[5] * f, 0, -s[4] * f], c0);
  }
  street(d) {
    const w = this.w; for (const k of d.kerb) this.bar(k, .15, .1, '#a29d95'); for (const k of d.edge) this.bar(k, .13, .045, '#8f8a83');
    for (const k of d.wall) this.bar(k, .32, k[0] / 10, '#8b867e', { from: 1, sub: .6 });
    const hd = this.chunks; this.chunks = new Map(); for (const k of d.hedge) this.bar(k, .95, 1.15, '#ffffff', { max: .8, sub: .1, rough: .5 }); this.hedges = this.chunks; this.chunks = hd;
    const post = mergeColored([[box(.06, 1.15, .06), '#3b4042', mat4(0, .57, 0)]]); for (const f of d.fence) { const q = []; for (let i = 0; i < f.length; i += 2) q.push([f[i] / 10, f[i + 1] / 10]); for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)), c0 = new THREE.Color('#3b4042'); if (L < .3) continue; const nn = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L]; for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], r = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], y = w.ground(...p), Y = w.ground(...r); this.part(post, p[0], p[1], 0); const c = this.chunk(...p); for (const h of [1.08, .72, .36]) this.quad(c, [p[0], y + h, p[1]], [r[0], Y + h, r[1]], [r[0], Y + h + .045, r[1]], [p[0], y + h + .045, p[1]], nn, c0); } } }
    // paint on asphalt: zebra crossings and centre lines
    const paint = (x, z, a, l, wd) => { const c = this.chunk(x, z), ca = Math.cos(a), sa = Math.sin(a), p = (u, v) => { const X = x + ca * u - sa * v, Z = z + sa * u + ca * v; return [X, w.ground(X, Z) + .03, Z]; }, A = p(-l / 2, -wd / 2), B = p(l / 2, -wd / 2), C = p(l / 2, wd / 2), D = p(-l / 2, wd / 2); c.F.push(...A, ...C, ...B, ...A, ...D, ...C); };
    for (const [x, z, a, r] of d.zebra) { const an = a / 100, hw = r / 20 - .25; for (let o = -hw + .25; o < hw; o += 1) paint(x / 10 - Math.sin(an) * o, z / 10 + Math.cos(an) * o, an, 3, .5); }
    const zb = d.zebra.map(z => [z[0] / 10, z[1] / 10]); for (const l of d.dash) { let s = 0; for (let i = 0; i + 3 < l.length; i += 2) { const ax = l[i] / 10, az = l[i + 1] / 10, dx = l[i + 2] / 10 - ax, dz = l[i + 3] / 10 - az, L = Math.hypot(dx, dz); for (let t = (9 - s % 9) % 9; t + 1.5 < L; t += 9) if (Math.abs(ax + dx * t / L) < 880 && Math.abs(az + dz * t / L) < 880 && !zb.some(q => Math.hypot(q[0] - ax - dx * (t + 1.5) / L, q[1] - az - dz * (t + 1.5) / L) < 5)) paint(ax + dx * (t + 1.5) / L, az + dz * (t + 1.5) / L, Math.atan2(dz, dx), 3, .12); s += L; } }
    const bin = mergeColored([[cyl(.24, .2, .85, 8), '#2f4a3c', mat4(0, .43, 0)], [cyl(.26, .26, .07, 8), '#1f2a25', mat4(0, .88, 0)]]), rec = mergeColored([0, 1, 2].flatMap(i => [[box(1.1, 1.35, 1), ['#3f6b4a', '#3a5a80', '#7a7d80'][i], mat4(i * 1.3 - 1.3, .67, 0)], [box(1.16, .1, 1.06), '#2b2e30', mat4(i * 1.3 - 1.3, 1.4, 0)]]));
    for (const [x, z, r] of d.bin) if (w.roofAt(x / 10, z / 10) < -50) this.part(r ? rec : bin, x / 10, z / 10, x % 7);
    const tb = mergeColored([[box(1.8, .06, .8), '#8b6a48', mat4(0, .74, 0)], [box(1.8, .05, .28), '#8b6a48', mat4(0, .44, .68)], [box(1.8, .05, .28), '#8b6a48', mat4(0, .44, -.68)], [box(.08, .74, .08), '#6d5238', mat4(-.7, .37, 0)], [box(.08, .74, .08), '#6d5238', mat4(.7, .37, 0)], [box(.08, .06, 1.5), '#6d5238', mat4(-.7, .4, 0)], [box(.08, .06, 1.5), '#6d5238', mat4(.7, .4, 0)]]); for (const [x, z] of d.table) this.part(tb, x / 10, z / 10, x % 5);
  }
  racks(d) {
    const w = this.w, R = this.R, hoop = mergeColored([[box(.05, .8, .05), '#8f979c', mat4(0, .4, -.35)], [box(.05, .8, .05), '#8f979c', mat4(0, .4, .35)], [box(.05, .05, .75), '#8f979c', mat4(0, .8, 0)]]), pole = mergeColored([[box(.09, 2.4, .09), '#33383b', mat4(0, 1.2, 0)]]), cc = ['#c4161c', '#1f3b57', '#dcdcd6', '#2c2f31', '#3d6b52', '#8a5a2b', '#5a6d8a'];
    for (const [x, z, a, l, cov] of d.rack) { const an = a / 100, L = l / 10, n = Math.max(2, Math.round(L / .95)), ca = Math.cos(an), sa = Math.sin(an), X = x / 10, Z = z / 10; let any = 0;
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .95, px = X + ca * o, pz = Z + sa * o; if (w.roofAt(px, pz) > -50) continue; any = 1; this.part(hoop, px, pz, -an); if (R() < .5) this.chunk(px, pz).bikes.push([mat4(px + ca * .22, w.ground(px, pz), pz + sa * .22, -an + (R() < .5 ? Math.PI : 0) + (R() - .5) * .2), cc[R() * cc.length | 0]]); }
      if (cov && any) { for (const s of [-1, 1]) for (const t of [-1, 1]) this.part(pole, X + ca * s * L / 2 - sa * t * .9, Z + sa * s * L / 2 + ca * t * .9, 0); this.part(mergeColored([[box(L + .7, .1, 2.5), '#4a5257', mat4(0, 2.45, 0)]]), X, Z, -an); } }
  }
  shrubs(d) { const w = this.w, k = this.q.shadow ? 1 : .35; for (let i = 0; i < d.shrub.length; i += 2) { const x = d.shrub[i] / 10, z = d.shrub[i + 1] / 10, y = w.ground(x, z); if (y < .5 || this.R() > k) continue; this.chunk(x, z).shrubs.push(mat4(x, y - .1, z, this.R() * 6.28, .7 + this.R() * .8)); } }

  // ---- rooftops ------------------------------------------------------------
  // Plant positions are illustrative; only the Maarintalo solar panels are mapped.
  roofs(d) {
    const w = this.w, keep = w.roof; w.roof = keep.slice(); for (const b of w.d.buildings) if (!b.o) for (const s of b.s) if (s.b >= 2.3) w.fillRoof(s.r[0], s.r.slice(1), b.t + s.h); // true tops, upper storeys included
    const R = prng(21), AH = [], FN = [], VP = [], PV = [];
    const ahu = mergeColored([[box(4.4, 1.7, 2.1), '#b9bdbd', mat4(0, 1.1, 0)], [box(1.5, 1.2, 1.7), '#9ea4a5', mat4(3, .85, 0)], [box(4.5, .06, 2.2), '#d2d5d4', mat4(0, 1.98, 0)], [box(.05, 1.1, 1.6), '#5f676b', mat4(-2.23, 1.1, 0)], [box(4, .25, .2), '#4b5052', mat4(0, .12, .7)], [box(4, .25, .2), '#4b5052', mat4(0, .12, -.7)], [box(1, 1.1, .04), '#8b9394', mat4(-1, 1.1, 1.07)], [box(1, 1.1, .04), '#8b9394', mat4(.6, 1.1, 1.07)]]);
    const fan = mergeColored([[box(3.3, 1, 1.7), '#c3c6c5', mat4(0, .85, 0)], ...[-.8, .8].flatMap(x => [[cyl(.62, .62, .16, 14), '#8d9496', mat4(x, 1.42, 0)], [cyl(.52, .52, .02, 14), '#2c3032', mat4(x, 1.51, 0)]]), [box(3, .35, .12), '#4b5052', mat4(0, .18, .6)], [box(3, .35, .12), '#4b5052', mat4(0, .18, -.6)]]);
    const vent = mergeColored([[cyl(.16, .16, 1, 7), '#8f9697', mat4(0, .5, 0)], [cyl(.3, .3, .14, 8), '#767d7f', mat4(0, 1.05, 0)]]);
    for (const b of w.d.buildings) { if (b.o) continue; for (const s of b.s) {
      if (s.g || s.h < 6 || s.h - s.b < 2 || ['copper', 'smokki', 'wood', 'blank'].includes(s.s)) continue; const r = s.r[0], y = b.t + s.h; let A = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, bl = 0, an = 0; for (let i = 0, n = r.length; i < n; i += 2) { const a = r[i], c = r[i + 1], e = r[(i + 2) % n], f = r[(i + 3) % n], L = Math.hypot(e - a, f - c); A += a * f - e * c; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, c); z1 = Math.max(z1, c); if (L > bl) { bl = L; an = -Math.atan2(f - c, e - a); } } A = Math.abs(A / 2); if (A < 160) continue;
      const free = (x, z, q) => { for (const [u, v] of [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q], [q, q], [-q, -q], [q, -q], [-q, q]]) if (Math.abs(w.roofAt(x + u, z + v) - y) > .06) return false; return true; }, used = [];
      const drop = (n, q, L) => { for (let k = 0, t = 0; k < n && t < n * 9; t++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!inside(r, x, z) || !free(x, z, q) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + q)) continue; used.push([x, z, q]); L.push(mat4(x, y, z, an + (R() < .25 ? Math.PI / 2 : 0))); k++; } };
      drop(Math.min(5, Math.max(1, Math.round(A / 900))), 3.6, AH); drop(Math.min(5, Math.round(A / 650)), 2.6, FN); drop(Math.min(14, Math.round(A / 130)), .9, VP); } }
    for (const g of d.solar) { const q = []; for (let i = 0; i < g.length; i++) q.push(g[i] / 10); let bl = 0, an = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; if (q.length < 6) { x0 = q[0] - 18; x1 = q[0] + 18; z0 = q[1] - 10; z1 = q[1] + 10; } for (let i = 0, n = q.length; i < n && n > 5; i += 2) { const L = Math.hypot(q[(i + 2) % n] - q[i], q[(i + 3) % n] - q[i + 1]); if (L > bl) { bl = L; an = Math.atan2(q[(i + 3) % n] - q[i + 1], q[(i + 2) % n] - q[i]); } x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 1]); z1 = Math.max(z1, q[i + 1]); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, S = Math.hypot(x1 - x0, z1 - z0) / 2, ca = Math.cos(an), sa = Math.sin(an); for (let u = -S; u < S; u += 2.1) for (let v = -S; v < S; v += 1.9) { const x = cx + ca * u - sa * v, z = cz + sa * u + ca * v; if (q.length > 5 && !inside(q, x, z)) continue; const y = w.roofAt(x, z); if (y > -50) PV.push(mat4(x, y, z, -an)); } }
    w.roof = keep; const m = this.w.pm, put = (g, L, sh = true) => { if (!L.length) return; const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((a, i) => o.setMatrixAt(i, a)); o.castShadow = sh; o.receiveShadow = true; o.computeBoundingSphere(); this.s.add(o); return o; };
    put(ahu, AH); put(fan, FN); put(vent, VP, false); put(mergeColored([[box(2, .05, 1.15), '#17263f', new THREE.Matrix4().makeTranslation(0, .5, 0).multiply(new THREE.Matrix4().makeRotationX(.3))], [box(1.9, .3, .05), '#8a9093', mat4(0, .2, -.45)]]), PV); this.plant = [AH.length, FN.length, VP.length, PV.length];
  }

  close() {
    const mk = (c, m, sh) => { const g = new THREE.BufferGeometry(), f = (n, a) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); f('position', c.P); f('normal', c.N); f('color', c.C); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = sh; this.s.add(o); return o; }, side = this.w.pm.clone(); side.onBeforeCompile = this.w.pm.onBeforeCompile; side.customProgramCacheKey = this.w.pm.customProgramCacheKey; side.side = THREE.DoubleSide;
    const pm = patch(new THREE.MeshLambertMaterial({ color: '#e4e4df', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, depthWrite: false }), { fColor: 'diffuseColor.a=(.62+.3*vn(vW.xz*9.))*(1.-smoothstep(.05,.45,uSnow));diffuseColor.rgb*=1.-uWet*.2;' });
    const hm = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { fColor: 'float hn=vn(vW.xz*9.+vW.y*7.)*.6+vn(vW.xz*23.-vW.y*19.)*.4;vec3 hg=mix(vec3(.30,.23,.16),mix(vec3(.13,.24,.06),vec3(.42,.32,.08),uGold*.7),.25+.75*uLeaf);diffuseColor.rgb=hg*(.35+1.35*hn);' + SNOWCAP });
    const bg = this.bike(), sg = cards([[0, .55, 0, .62, .5, 13, .85], [.45, .4, .3, .45, .35, 6, .7]], 9), I = (g, m, L, col) => { const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((a, i) => { o.setMatrixAt(i, col ? a[0] : a); if (col) o.setColorAt(i, new THREE.Color(a[1])); }); o.computeBoundingSphere(); this.s.add(o); return o; };
    for (const c of this.chunks.values()) { if (c.P.length) c.m.push(mk(c, side, false)); if (c.F.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.F, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.F.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const o = new THREE.Mesh(g, pm); o.receiveShadow = true; o.renderOrder = 1; this.s.add(o); c.m.push(o); } if (c.bikes.length) c.m.push(I(bg, this.w.pm, c.bikes, 1)); if (c.shrubs.length) { const o = I(sg, this.w.leafMat, c.shrubs); o.receiveShadow = true; c.leaf = o; } c.P = c.N = c.C = c.F = null; }
    for (const c of this.hedges.values()) mk(c, hm, true);
  }
  bike() { const wh = z => [new THREE.TorusGeometry(.33, .022, 3, 11).rotateY(Math.PI / 2), '#26282a', mat4(0, .34, z)], bar = (a, b, col = '#fff', r = .024) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A); return [cyl(r, r, D.length(), 3, true), col, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))]; }; return mergeColored([wh(.52), wh(-.52), bar([0, .34, -.52], [0, .4, 0]), bar([0, .4, 0], [0, .85, -.2]), bar([0, .8, -.18], [0, .82, .36]), bar([0, .4, 0], [0, .8, .38]), bar([0, .34, .52], [0, 1, .34]), bar([0, .34, -.52], [0, .8, -.18]), bar([-.27, 1.02, .3], [.27, 1.02, .3], '#222'), [box(.14, .05, .26), '#222', mat4(0, .9, -.22)]]); }

  // Small things are only drawn near the camera.
  lod(c, leaf) { const r = this.q.detail || 160; for (const k of this.chunks.values()) { const d = Math.max(Math.abs(k.x - c.x), Math.abs(k.z - c.z)) - CH / 2, v = d < r && c.y < 130; for (const m of k.m) m.visible = v; if (k.leaf) k.leaf.visible = d < r * 1.3 && c.y < 160 && leaf > .02; } }
}
