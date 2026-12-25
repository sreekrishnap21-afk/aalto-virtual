import * as THREE from 'three';
export const prng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 12, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
export const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const icoC = {};
export const ico = (r, d = 0) => { const k = r + ':' + d; if (!icoC[k]) { const g = new THREE.IcosahedronGeometry(r, d); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } icoC[k] = g; } return icoC[k]; };
export const mat4 = (x = 0, y = 0, z = 0, ry = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy, s));
export const rot = (x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// Merge [geometry, colour, matrix] triples into one vertex-coloured, non-indexed geometry.
export function mergeColored(list) {
  const P = [], N = [], C = [], c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [g0, col, m = new THREE.Matrix4()] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; c.set(col); nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
export function textTex(lines, { w = 512, h = 128, bg = '#111', fg = '#fff', font = '700 64px "Schibsted Grotesk", sans-serif', lh = 70 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  [].concat(lines).forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * lh, w - 20)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Foliage as small textured cards on a crown shell. c = [x,y,z,rx,ry,count,size,droop]
export function cards(crowns, seed = 1, color = '#fff') {
  const R = prng(seed), P = [], N = [], UV = [], A = [], C = [], col = new THREE.Color(color), q = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  for (const [cx, cy, cz, rx, ry, cnt, size, droop = 0] of crowns) for (let i = 0; i < cnt; i++) {
    const y = 1 - 2 * (i + .5) / cnt, a = i * 2.39996 + R(), r = Math.sqrt(1 - y * y), k = .62 + R() * .38; n.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const x0 = cx + n.x * rx * k, y0 = cy + n.y * ry * k, z0 = cz + n.z * rx * k, s = size * (.75 + R() * .5);
    v.set(n.x + (R() - .5) * .9, n.y * .7 + droop + (R() - .5) * .9, n.z + (R() - .5) * .9).normalize(); q.setFromUnitVectors(up, v); const sp = R() * 6.28, c = Math.cos(sp), t = Math.sin(sp), sh = .62 + .38 * (y * .5 + .5) * (.8 + R() * .4);
    for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const a0 = (u - .5) * s, b0 = (w - .5) * s; v.set(a0 * c - b0 * t, a0 * t + b0 * c, 0).applyQuaternion(q); P.push(x0 + v.x, y0 + v.y, z0 + v.z); N.push(n.x * .8, n.y * .8 + .35, n.z * .8); UV.push(u, w); A.push(x0, y0, z0); C.push(col.r * sh, col.g * sh, col.b * sh); }
  }
  const g = new THREE.BufferGeometry(), f = (k, a, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); f('position', P, 3); f('normal', N, 3); f('uv', UV, 2); f('aC', A, 3); f('color', C, 3); return g;
}
export function leafTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = prng(kind === 'leaf' ? 4 : 6); g.translate(64, 64);
  if (kind === 'leaf') for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 50, l = 170 + R() * 85 | 0; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(R() * 6.28); g.fillStyle = `rgb(${l},${l},${l})`; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(9, -1, 0, 10); g.quadraticCurveTo(-9, -1, 0, -10); g.fill(); g.restore(); }
  else for (let i = 0; i < 15; i++) { const a = R() * 6.28, r = R() * 34; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); for (let k = 0; k < 24; k++) { const l = 140 + R() * 115 | 0, b = R() * 6.28, d = 12 + R() * 14; g.strokeStyle = `rgb(${l},${l},${l})`; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(b) * d, Math.sin(b) * d); g.stroke(); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
