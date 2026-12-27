// Dukkeverkstedet: bygger mennesker, hunder og katter som håndlagde dukker.
// Hver kroppsdel er et "bein" (Group). Delene bakes sammen per materiale for å holde antall tegnekall nede.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 7;
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
export const pick = a => a[Math.floor(rnd() * a.length)];

// Små støyteksturer gir filt, malt tre og ull uten bildefiler.
function noiseTex(draw, rep = 1, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}
const weave = noiseTex((g, s) => {
  g.fillStyle = '#888'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 5200; i++) {
    const v = rnd(60, 210) | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = rnd(.6, 1.8);
    const x = rnd(0, s), y = rnd(0, s), a = rnd(0, 6.28), l = rnd(3, 11);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}, 2);
const dabs = noiseTex((g, s) => {
  g.fillStyle = '#999'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    const v = rnd(110, 190) | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`;
    g.beginPath(); g.ellipse(rnd(0, s), rnd(0, s), rnd(3, 14), rnd(2, 6), rnd(0, 3), 0, 7); g.fill();
  }
}, 1);

export const MAT = {
  cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: weave, bumpScale: 2.2 }),
  skin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, bumpMap: dabs, bumpScale: .7 }),
  hard: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .05 }),
  hair: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }),
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Color();
const sph = new THREE.SphereGeometry(1, 16, 12), sphS = new THREE.SphereGeometry(1, 10, 8);
const cap = new THREE.CapsuleGeometry(1, 1, 5, 12), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), cone = new THREE.ConeGeometry(1, 1, 12), box = new THREE.BoxGeometry(1, 1, 1);

function paint(geo, color, spread = 0) {
  C.set(color); const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 1 + spread * (Math.sin(i * 12.99) * .5); a[i * 3] = C.r * k; a[i * 3 + 1] = C.g * k; a[i * 3 + 2] = C.b * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}

class Bone extends THREE.Group {
  constructor(parent, x = 0, y = 0, z = 0) { super(); this.position.set(x, y, z); this.parts = {}; if (parent) parent.add(this); }
  // Legger en form til beinet. s = skala, r = rotasjon.
  put(mat, geo, color, p, s = [1, 1, 1], r = [0, 0, 0]) {
    const g = geo.clone(); if (!g.attributes.color) paint(g, color);
    if (typeof s === 'number') s = [s, s, s];
    g.applyMatrix4(M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
    (this.parts[mat] ||= []).push(g); return this;
  }
  bake() {
    for (const k in this.parts) { const m = new THREE.Mesh(mergeGeometries(this.parts[k]), MAT[k]); m.castShadow = true; m.receiveShadow = true; this.add(m); }
    this.parts = {}; for (const c of [...this.children]) if (c.bake) c.bake(); return this;
  }
}

// Ett hårstrå/en hårtjafs: et avsmalnende rør langs en liste punkter.
function strand(pts, r, color) {
  const n = pts.length, sides = 4, pos = [], uv = [], idx = [], t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    t.subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize();
    a.set(.3, .1, 1).cross(t).normalize(); b.crossVectors(t, a);
    const rr = r * (i === n - 1 ? .12 : 1 - .45 * i / n);
    for (let j = 0; j < sides; j++) { const q = j / sides * 6.283; pos.push(pts[i].x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * rr, pts[i].y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * rr, pts[i].z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * rr); uv.push(j / sides, i / n); }
    if (i) for (let j = 0; j < sides; j++) { const p = (i - 1) * sides + j, q = (i - 1) * sides + (j + 1) % sides; idx.push(p, q, p + sides, q, q + sides, p + sides); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  C.set(color).multiplyScalar(rnd(.72, 1.25)); return paint(g, C.getHex());
}
const curve = (pts, r, seg = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6);

const HC = .2; // hodets senter over nakken
function headGeo(S, skin, o) {
  const g = new THREE.SphereGeometry(1, 34, 28), p = g.attributes.position, col = new Float32Array(p.count * 3), d = new THREE.Vector3();
  const base = new THREE.Color(skin), red = new THREE.Color(o.blush || '#d8593a'), dark = new THREE.Color(skin).multiplyScalar(.6);
  const G = (x, y, z, w) => Math.exp(-((d.x - x) ** 2 + (d.y - y) ** 2 + (d.z - z) ** 2) / (w * w));
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const ck = G(.55, -.22, .78, .33) + G(-.55, -.22, .78, .33), sock = G(.36, .1, .93, .2) + G(-.36, .1, .93, .2);
    const k = 1 + ck * (o.cheek ?? .1) + G(0, -.78, .62, .34) * (o.chin ?? .14) + (G(.34, .36, .87, .2) + G(-.34, .36, .87, .2)) * .06 - sock * .1;
    p.setXYZ(i, d.x * S[0] * k, d.y * S[1] * k + HC, d.z * S[2] * k);
    C.copy(base).lerp(red, Math.min(.62, ck * .55 + G(0, -.05, 1, .16) * .4)).lerp(dark, sock * .28);
    col.set([C.r, C.g, C.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

// Hårtjafser som følger hodeformen fra issen og så henger fritt.
function hair(h, S, o) {
  const color = o.hair, N = o.strands || 90;
  const at = (phi, th, k) => new THREE.Vector3(Math.sin(th) * Math.sin(phi) * S[0] * k, Math.cos(th) * S[1] * k + HC, Math.sin(th) * Math.cos(phi) * S[2] * k);
  if (o.style !== 'bald' && !o.greasy) h.put('hair', new THREE.SphereGeometry(1, 18, 10, 0, 6.283, 0, o.style === 'short' ? 1.3 : 1.55), C.set(color).multiplyScalar(.6).getHex(), [0, HC, -.012], [S[0] * 1.06, S[1] * 1.06, S[2] * 1.06], [o.style === 'short' ? -.36 : -.72, 0, 0]);
  for (let i = 0; i < N; i++) {
    let phi = rnd(-Math.PI, Math.PI); const front = Math.abs(phi) < .95, pts = [];
    let end = front ? rnd(.88, 1.02) : 1.75, hang = front ? 0 : (o.len ?? .1) * rnd(.7, 1.15);
    if (o.style === 'bald') { if (Math.abs(phi) < 1.25) continue; }
    if (o.style === 'short') { end = front ? rnd(.7, .95) : 1.7; hang *= .2; }
    const st = o.style === 'bald' ? 1.15 : rnd(.05, .55), k = rnd(1.07, 1.17);
    for (let j = 0; j < 5; j++) pts.push(at(phi + (front ? .12 * j * .4 : 0), st + (end - st) * j / 4, k));
    if (hang > .01) { const e = pts[4]; for (let j = 1; j < 4; j++) pts.push(new THREE.Vector3(e.x * (1 + .06 * j), e.y - hang * j / 3, e.z * (1 + .02 * j) - .004 * j)); }
    h.put(o.greasy ? 'hard' : 'hair', strand(pts, o.greasy ? rnd(.004, .009) : rnd(.011, .019), color), 0, [0, 0, 0]);
  }
  if (o.beard) for (let i = 0; i < 80; i++) {
    const phi = rnd(-1.5, 1.5), a = at(phi, rnd(1.95, 2.3), 1.03); if (Math.abs(phi) < .42 && a.y > HC - .12) continue;
    const l = o.beard * rnd(.6, 1.1); h.put('hair', strand([a, new THREE.Vector3(a.x * 1.08, a.y - l * .4, a.z * 1.1), new THREE.Vector3(a.x * .85, a.y - l, a.z * 1.02)], .014, o.beardColor || color), 0, [0, 0, 0]);
  }
  if (o.stache) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) h.put('hair', strand([new THREE.Vector3(s * .008 * i * .5, HC - .052, S[2] * 1.12), new THREE.Vector3(s * (.03 + i * .004), HC - .06 - i * .002, S[2] * 1.07), new THREE.Vector3(s * (.07 + i * .003), HC - .075 - i * .003, S[2] * .9)], .009, o.beardColor || color), 0, [0, 0, 0]);
}

function face(h, S, o) {
  const fem = o.fem, ez = S[2] * .885, ex = .058, ey = HC + .022;
  h.put('skin', headGeo(S, o.skin, o), 0, [0, 0, 0]);
  h.eyes = [];
  for (const s of [-1, 1]) {
    // Glassøyne slik de gamle dukkene hadde: hvit kule, farget iris og en blank pupill.
    h.put('hard', sph, '#f3ead8', [s * ex, ey, ez], fem ? .0315 : .028);
    h.put('hard', sph, o.eye || '#3d74b8', [s * ex * .97, ey, ez + (fem ? .0165 : .0145)], [.0185, .0185, .0165]);
    h.put('hard', sphS, '#0b0a0d', [s * ex * .96, ey, ez + (fem ? .0262 : .0242)], [.0095, .0115, .0085]);
    h.put('hard', sphS, '#ffffff', [s * ex * .96 + .006, ey + .008, ez + .033], .0032);
    h.put('skin', new THREE.SphereGeometry(1, 14, 8, 0, 6.283, 0, o.sly ? 1.38 : 1.12), C.set(o.skin).multiplyScalar(fem ? .72 : .86).getHex(), [s * ex, ey + .001, ez], fem ? .0345 : .031, [.42, 0, -s * (o.sly ? .22 : .05)]);
    if (fem) h.put('hard', curve([[s * (ex - .031), ey + .006, ez + .02], [s * ex, ey + .025, ez + .03], [s * (ex + .032), ey + .014, ez + .016], [s * (ex + .046), ey + .024, ez + .002]], .0032), '#17100f', [0, 0, 0]);
    const b = o.brow ?? 0;
    h.put('hair', curve([[s * .022, ey + .05 - b * .016, ez + .018], [s * .06, ey + .062, ez + .014], [s * .1, ey + .046 + b * .012, ez - .016]], fem ? .0042 : .008), o.browColor || o.hair, [0, 0, 0]);
    h.put('skin', sph, C.set(o.skin).lerp(new THREE.Color('#c9563c'), .22).getHex(), [s * S[0] * 1.02, HC - .005, -.005], [.017, .042 * (o.ear || 1), .03 * (o.ear || 1)], [0, s * .45, 0]);
    h.put('skin', sph, C.set(o.skin).lerp(new THREE.Color('#a03c28'), .5).getHex(), [s * S[0] * 1.1, HC - .005, .004], [.006, .024, .015], [0, s * .45, 0]);
  }
  if (o.bags) for (const s of [-1, 1]) h.put('skin', sph, o.bags, [s * ex, ey - .036, ez + .004], [.03, .011, .012], [.2, 0, s * .15]);
  if (o.stubble) for (let i = 0; i < 90; i++) { const a = rnd(-1.1, 1.1), y = rnd(-.15, -.07), q = Math.sqrt(Math.max(0, 1 - (y / S[1]) ** 2)) * 1.06; h.put('hair', box, o.stubble, [Math.sin(a) * S[0] * q, HC + y, Math.cos(a) * S[2] * q], [.003, .008, .003]); }
  const n = o.nose || 1, nc = C.set(o.skin).lerp(new THREE.Color('#cf4a2c'), fem ? .22 : .42).getHex();
  h.put('skin', sph, nc, [0, HC - .025, S[2] * 1.03], [.021 * n, .021 * n, .029 * n]);
  if (!fem) for (const s of [-1, 1]) h.put('skin', sphS, nc, [s * .017 * n, HC - .031, S[2] * 1.0], .013 * n);
  // Kjeven er et eget bein, så dukkene kan prate.
  const mz = S[2] * 1.005, my = HC - (fem ? .083 : .088), w = fem ? .036 : .05;
  h.put('hard', curve([[-w, my + .009, mz - .022], [0, my - .002, mz + .004], [w, my + .009, mz - .022]], .0045), '#3a1410', [0, 0, 0]);
  if (fem) h.put('skin', curve([[-w * .8, my + .009, mz - .013], [-.011, my + .009, mz + .007], [0, my + .005, mz + .008], [.011, my + .009, mz + .007], [w * .8, my + .009, mz - .013]], .0058), '#a2392f', [0, 0, 0]);
  const j = h.jaw = new Bone(h, 0, my, mz - .06);
  j.put('skin', curve([[-w * .75, .002, .046], [0, -.009, .066], [w * .75, .002, .046]], fem ? .0072 : .0085), fem ? '#b2453a' : C.set(o.skin).lerp(new THREE.Color('#b4472f'), .4).getHex(), [0, 0, 0]);
  if (!fem) j.put('skin', sph, o.skin, [0, -.032, .042], [.05, .027, .026]);
  if (o.freckles) for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; h.put('skin', sphS, '#a5583a', [s * rnd(.03, .09), HC - rnd(.02, .055), S[2] * rnd(.93, .97)], .0028); }
  if (o.whiskers) for (const s of [-1, 1]) for (let i = -1; i < 2; i++) h.put('hard', curve([[s * .05, HC - .045 + i * .012, S[2] * .99], [s * .1, HC - .043 + i * .022, S[2] * .84]], .0021, 4), '#2a1a18', [0, 0, 0]);
}

function hat(h, S, o) {
  const y = HC + S[1] * .62, c = o.hatColor;
  if (o.hat === 'lue') { h.put('cloth', new THREE.SphereGeometry(1, 18, 12, 0, 6.283, 0, 1.6), c, [0, y - .02, -.015], [S[0] * 1.2, S[1] * .86, S[2] * 1.2]); h.put('cloth', new THREE.TorusGeometry(1, .17, 8, 26), o.trim, [0, y - .01, -.015], [S[0] * 1.13, S[2] * 1.13, .2], [Math.PI / 2, 0, 0]); for (let i = 0; i < 40; i++) { const a = rnd(0, 6.3), b = rnd(-1, 1.5); h.put('hair', strand([new THREE.Vector3(0, y + .165, -.015), new THREE.Vector3(Math.cos(a) * Math.cos(b) * .062, y + .175 + Math.sin(b) * .06, -.015 + Math.sin(a) * Math.cos(b) * .062)], .013, o.trim), 0, [0, 0, 0]); } }
  if (o.hat === 'sixpence') { h.put('cloth', sph, c, [0, y + .045, .012], [S[0] * 1.32, .07, S[2] * 1.38], [.12, 0, 0]); h.put('cloth', sph, o.trim, [0, y + .012, S[2] * 1.12], [.1, .013, .075], [.22, 0, 0]); }
  if (o.hat === 'vakt') { h.put('cloth', cyl, c, [0, y + .055, -.005], [S[0] * 1.32, .075, S[2] * 1.32], [-.07, 0, 0]); h.put('cloth', cyl, '#0c1018', [0, y + .012, 0], [S[0] * 1.12, .055, S[2] * 1.12]); h.put('hard', sph, '#0a0a0e', [0, y - .005, S[2] * 1.12], [.1, .01, .07], [.3, 0, 0]); h.put('hard', sph, '#d8b04a', [0, y + .055, S[2] * 1.3], [.022, .026, .01]); }
  if (o.hat === 'pels') { h.put('hair', cyl, c, [0, y + .05, -.005], [S[0] * 1.15, .15, S[2] * 1.15]); for (let i = 0; i < 170; i++) { const a = rnd(0, 6.283), yy = y + rnd(-.04, .13), r = 1.13; const p = new THREE.Vector3(Math.sin(a) * S[0] * r, yy, Math.cos(a) * S[2] * r); h.put('hair', strand([p, p.clone().add(new THREE.Vector3(Math.sin(a) * .05, rnd(-.015, .03), Math.cos(a) * .05))], .014, c), 0, [0, 0, 0]); } }
  if (o.hat === 'pannebånd') h.put('cloth', new THREE.TorusGeometry(1, .13, 8, 26), c, [0, y - .015, -.01], [S[0] * 1.12, S[2] * 1.12, .24], [Math.PI / 2 - .12, 0, 0]);
  if (o.hat === 'blomst') { h.put('cloth', cyl, c, [0, y + .012, -.01], [S[0] * 1.95, .012, S[2] * 1.9], [-.1, 0, 0]); h.put('cloth', sph, c, [0, y + .03, -.01], [S[0] * 1.12, .12, S[2] * 1.1]); for (let i = 0; i < 9; i++) h.put('cloth', sphS, pick(['#d8432f', '#f0c04a', '#f3e6d0']), [Math.sin(i * .5 - 1) * S[0] * 1.2, y + .05 + rnd(-.01, .02), Math.cos(i * .5 - 1) * S[2] * 1.2], .024); }
  if (o.catEars) for (const s of [-1, 1]) {
    h.put('cloth', cone, '#1c1719', [s * .088, HC + S[1] * 1.12, 0], [.052, .115, .03], [0, 0, -s * .3]);
    h.put('cloth', cone, '#d98078', [s * .088, HC + S[1] * 1.09, .014], [.032, .078, .022], [0, 0, -s * .3]);
  }
}

// Et menneske. o styrer ansikt, hår, klær og kroppsform.
export function makePerson(o) {
  const root = new Bone(), S = o.head || (o.fem ? [.152, .19, .16] : [.165, .2, .17]);
  o = { skin: '#e2a679', hair: '#6b4a2a', top: '#7a3b2e', legs: '#2c3040', boots: '#2a1c14', girth: 1, ...o };
  const hips = root.hips = new Bone(root, 0, .84, 0), g = o.girth;
  hips.put('cloth', sph, o.legs, [0, -.01, 0], [.155 * g, .12, .125 * g]);
  const torso = root.torso = new Bone(hips, 0, .02, 0);
  const prof = (o.fem ? [[.128, -.05], [.142, .03], [.122, .15], [.13, .26], [.142, .35], [.125, .43], [.06, .485], [.045, .5]] : [[.15, -.06], [.158, .06], [.158, .2], [.162, .32], [.15, .41], [.07, .475], [.05, .5]]).map(p => new THREE.Vector2(p[0] * g, p[1]));
  torso.put('cloth', new THREE.LatheGeometry(prof, 22), o.top, [0, 0, 0], [1.12, 1, .84]);
  if (o.shirt) torso.put('cloth', sph, o.shirt, [0, .34, .058 * g], [.056, .14, .076 * g]);
  if (o.coat) torso.put('cloth', new THREE.LatheGeometry([[.16 * g, .1], [.18 * g, -.12], [.22 * g, -.34], [.235 * g, -.46], [.2 * g, -.46]].reverse().map(p => new THREE.Vector2(...p)), 22), o.top, [0, 0, 0], [1.1, 1, .9]);
  for (let i = 0; i < (o.buttons ?? 4); i++) torso.put('hard', sphS, o.button || '#1a1512', [.022, .33 - i * .09, (.128 + (i === 0 ? -.008 : 0)) * g + .004], [.017, .017, .009]);
  if (o.dress) { // Svart kjole med fargede skjørt under. Skjørtene henger på hoften så de følger stegene.
    const sk = (r0, r1, y, c, w) => { const g2 = new THREE.LatheGeometry([[.118, .03], [r0, -.1], [r1 * .9, y * .75], [r1, y], [r1 * .94, y]].map(q => new THREE.Vector2(...q)), 44), a = g2.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getX(i), a.getZ(i)), k = 1 + Math.sin(t * 11) * w * Math.min(1, -a.getY(i) * 3); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } g2.computeVertexNormals(); for (const m of [1, -1]) { const q = g2.clone(); if (m < 0) { const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const b = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = b; } q.computeVertexNormals(); } hips.put('cloth', q, c, [0, 0, 0], [1.08, 1, 1]); } };
    sk(.17, .27, -.33, o.dress, .05); sk(.15, .262, -.375, o.under, .09); sk(.14, .245, -.41, o.under2 || o.under, .1);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; hips.put('cloth', sphS, o.trim2 || '#e9dcc0', [Math.sin(a) * .292, -.332, Math.cos(a) * .27], .0085); }
  }
  if (o.bell) { // Halsbånd med bjelle.
    torso.put('cloth', cyl, o.bell, [0, .515, .001], [.049, .026, .049]); torso.put('hard', sph, '#e2b23c', [0, .487, .053], .021); torso.put('hard', box, '#3a2408', [0, .478, .072], [.022, .004, .006]);
  }
  if (o.collar) for (const s of [-1, 1]) torso.put('cloth', sph, o.collar, [s * .052, .45, .066], [.056, .012, .044], [.75, s * .35, -s * .25]);
  if (o.lapel) for (const s of [-1, 1]) torso.put('cloth', box, o.lapel, [s * .062 * g, .33, .118 * g], [.05, .24, .016], [-.1, s * .3, s * .22]);
  if (o.stain) for (let i = 0; i < 6; i++) torso.put('hard', sphS, i % 2 ? '#8a7a3a' : '#6b3a22', [rnd(-.05, .05), rnd(.2, .42), .126 * g], [rnd(.006, .014), rnd(.006, .016), .008]);
  if (o.belt) { torso.put('hard', new THREE.TorusGeometry(1, .11, 6, 26), o.belt, [0, -.02, 0], [.153 * g, .117 * g, .16], [Math.PI / 2, 0, 0]); torso.put('hard', box, '#c9a24a', [0, -.02, .128 * g], [.042, .035, .012]); }
  if (o.scarf) { torso.put('cloth', new THREE.TorusGeometry(1, .33, 9, 24), o.scarf, [0, .475, .008], [.083, .08, .115], [Math.PI / 2 + .12, 0, 0]); torso.put('cloth', box, o.scarf, [-.06, .355, .128 * g], [.058, .22, .022], [-.06, 0, -.12]); for (let i = 0; i < 6; i++) torso.put('cloth', cyl, o.scarf, [-.094 + i * .0098, .232, .135 * g], [.0035, .04, .0035]); }
  if (o.collarFur) for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, p = new THREE.Vector3(Math.sin(a) * .1, .46 + rnd(-.02, .02), Math.cos(a) * .09); torso.put('hair', strand([p, new THREE.Vector3(p.x * 1.8, p.y + rnd(-.05, .02), p.z * 1.8)], .016, o.collarFur), 0, [0, 0, 0]); }
  if (o.vest) for (const y of [.12, .24]) torso.put('hard', new THREE.TorusGeometry(1, .1, 5, 26), o.vest, [0, y, 0], [.176 * g, .134 * g, .16], [Math.PI / 2, 0, 0]);
  if (o.knit) for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, w = [.152, .148, .141][r] * g; torso.put('cloth', box, r === 1 ? '#f0e4cc' : o.knit, [Math.sin(a) * w * 1.13, .33 + r * .034, Math.cos(a) * w * .86], [.015, .015, .015], [0, a, .78]); }
  torso.put('skin', cyl, o.skin, [0, .515, 0], [.042, .09, .042]);
  const head = root.head = new Bone(torso, 0, .5, .006);
  face(head, S, o); hair(head, S, o); hat(head, S, o);
  if (o.glasses) for (const s of [-1, 1]) head.put('hard', new THREE.TorusGeometry(.039, .0045, 6, 20), o.glasses, [s * .058, HC + .02, S[2] + .012]);
  for (const s of [-1, 1]) {
    const a = new Bone(torso, s * .162 * g, .405, 0), f = new Bone(a, 0, -.235, 0), ac = o.sleeve || o.top;
    a.put('cloth', cap, ac, [0, -.105, 0], [.05, .12, .05]).put('cloth', sph, ac, [0, -.005, 0], .058);
    f.put('cloth', cap, ac, [0, -.09, 0], [.044, .1, .044]);
    f.put('cloth', cyl, o.cuff || ac, [0, -.185, 0], [.05, .04, .05]);
    const hc = o.glove || o.skin; f.put('skin', sph, hc, [0, -.235, 0], [.03, .044, .038]);
    for (let i = 0; i < 4; i++) f.put('skin', cap, hc, [0, -.288 + Math.abs(i - 1.4) * .005, -.026 + i * .0175], [.0088, .028, .0088]);
    f.put('skin', cap, hc, [-s * .012, -.24, .042], [.009, .025, .009], [-.65, 0, 0]);
    root[s < 0 ? 'armR' : 'armL'] = a; root[s < 0 ? 'foreR' : 'foreL'] = f;
    const l = new Bone(hips, s * .077 * g, -.05, 0), k = new Bone(l, 0, -.365, 0), t = o.fem ? .9 : 1;
    l.put('cloth', cap, o.legs, [0, -.175, 0], [.071 * t * Math.sqrt(g), .22, .073 * t * Math.sqrt(g)]);
    k.put('cloth', cap, o.legs, [0, -.13, 0], [.056 * t, .19, .058 * t]);
    k.put('cloth', cyl, o.boots, [0, -.275, -.002], [.063 * t, .13, .066 * t]).put('hard', sph, o.boots, [0, -.362, .045], [.058 * t, .052, .115]).put('hard', box, '#120d0a', [0, -.405, .035], [.1 * t, .025, .21]);
    root[s < 0 ? 'legR' : 'legL'] = l; root[s < 0 ? 'shinR' : 'shinL'] = k;
  }
  if (o.tail) { // Kattehalen sitter fast i beltet utenpå klærne.
    root.tail = []; let p = new Bone(hips, 0, .0, -.14);
    p.put('hard', new THREE.TorusGeometry(.026, .008, 6, 14), '#c9a24a', [0, 0, 0]);
    for (let i = 0; i < 11; i++) {
      root.tail.push(p); const r = .031 - Math.abs(i - 5) * .0012 - (i === 10 ? .008 : 0), c = i % 3 === 2 || i > 8 ? '#1d1719' : '#c96a28';
      p.put('cloth', cap, c, [0, 0, -.036], [r, .035, r], [Math.PI / 2, 0, 0]);
      for (let q = 0; q < 11; q++) { const a = rnd(0, 6.28); p.put('hair', strand([new THREE.Vector3(Math.cos(a) * r * .8, Math.sin(a) * r * .8, -rnd(0, .06)), new THREE.Vector3(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5, -rnd(.06, .1))], .008, c), 0, [0, 0, 0]); }
      if (i < 10) p = new Bone(p, 0, 0, -.068);
    }
  }
  root.bake(); root.scale.setScalar(o.scale || 1); return root;
}

// Firbeinte. type: 'hund' eller 'katt'.
export function makeBeast(o) {
  o = { size: 1, len: 1, leg: 1, color: '#8a5a32', belly: '#d9b88c', ears: 'heng', cat: false, ...o };
  const root = new Bone(), L = .24 * o.len, H = .3 * o.leg, body = root.body = new Bone(root, 0, H, 0), f = o.fat || 1;
  body.put('cloth', cap, o.color, [0, .06, 0], [.1 * f, L, .105 * f], [Math.PI / 2, 0, 0]);
  body.put('cloth', sph, o.belly, [0, .05, L * .62], [.09 * f, .105 * f, .11]);
  const tuft = (b, p, d, r, c) => b.put('hair', strand([new THREE.Vector3(...p), new THREE.Vector3(p[0] + d[0], p[1] + d[1], p[2] + d[2])], r, c), 0, [0, 0, 0]);
  for (let i = 0; i < (o.shag ?? 90); i++) { const a = rnd(0, 6.283), z = rnd(-L * .85, L * .85), x = Math.sin(a) * .098 * f, y = .06 + Math.cos(a) * .1 * f; tuft(body, [x, y, z], [x * .22, (y - .06) * .22 - .022, -.05], .012, y < 0 ? o.belly : o.color); }
  if (o.stripes) for (let i = -3; i < 4; i++) body.put('cloth', new THREE.TorusGeometry(1, .1, 5, 18, Math.PI), o.stripes, [0, .06, i * L * .25], [.102 * f, .108 * f, .13]);
  if (o.curls) for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283); body.put('cloth', sphS, o.color, [Math.sin(a) * .1, .06 + Math.cos(a) * .1, rnd(-L * .8, L * .9)], rnd(.032, .048)); }
  root.legs = [];
  for (const z of [1, -1]) for (const s of [-1, 1]) { const l = new Bone(body, s * .062 * f, .02, z * L * .72); l.put('cloth', cap, o.color, [0, -H * .5, 0], [.03, H * .5, .034]).put('cloth', sph, o.belly, [0, -H + .012, .016], [.034, .025, .046]); if (o.curls) l.put('cloth', sph, o.color, [0, -H * .75, 0], .05); root.legs.push(l); }
  const neck = root.neck = new Bone(body, 0, .11, L * .82), h = root.head = new Bone(neck, 0, .1, .05), hs = o.head || 1;
  neck.put('cloth', cap, o.color, [0, .02, .01], [.062, .07, .062], [.45, 0, 0]).put('hard', new THREE.TorusGeometry(.066, .013, 6, 20), o.collar || '#c0321f', [0, .035, .015], [1, 1, 1], [Math.PI / 2 + .4, 0, 0]);
  if (!o.cat) neck.put('hard', sphS, '#e0b84a', [0, -.005, .085], .018);
  h.put('cloth', sph, o.color, [0, .045, .02], [.088 * hs, .082 * hs, .09 * hs]);
  const sl = o.cat ? .045 : (o.snout ?? .1);
  h.put('cloth', sph, o.belly, [0, .018, .075 + sl * .5], [o.cat ? .042 : .043, .034, .035 + sl * .6]);
  h.put('hard', sphS, o.cat ? '#c46a5c' : '#17110f', [0, .035, .105 + sl * (o.cat ? .7 : 1.02)], o.cat ? [.012, .009, .009] : [.021, .017, .016]);
  const jaw = h.jaw = new Bone(h, 0, 0, .06); jaw.put('cloth', sph, o.belly, [0, -.008, sl * .55], [.031, .015, .03 + sl * .5]); if (!o.cat) jaw.put('skin', sph, '#d2625a', [.008, -.001, sl * .8], [.018, .008, .03]);
  for (const s of [-1, 1]) {
    h.put('hard', sph, o.cat ? '#c9c23a' : '#4a2a14', [s * .036, .064, .083 * hs], o.cat ? .02 : .0165);
    h.put('hard', sphS, '#08070a', [s * .036, .064, .083 * hs + (o.cat ? .013 : .0095)], o.cat ? [.005, .014, .008] : .01);
    h.put('hard', sphS, '#fff', [s * .036 + .005, .071, .083 * hs + .018], .003);
    if (o.ears === 'spiss') h.put('cloth', cone, o.color, [s * .05, .135, .005], [.034, .085, .02], [0, 0, -s * .25]).put('cloth', cone, '#cf8478', [s * .05, .13, .013], [.02, .06, .014], [0, 0, -s * .25]);
    else h.put('cloth', sph, C.set(o.color).multiplyScalar(.65).getHex(), [s * .088, .025, .0], [.018, .075, .042], [0, 0, s * .22]);
    if (o.cat) for (let i = -1; i < 2; i++) h.put('hard', curve([[s * .03, .02 + i * .006, .105], [s * .11, .024 + i * .02, .095]], .0016, 4), '#efe6d4', [0, 0, 0]);
  }
  if (o.curls) for (let i = 0; i < 16; i++) h.put('cloth', sphS, o.color, [rnd(-.05, .05), .12 + rnd(0, .05), rnd(-.05, .04)], .036);
  root.tail = []; let p = new Bone(body, 0, .12, -L * .95); const n = o.cat ? 8 : 5;
  for (let i = 0; i < n; i++) { root.tail.push(p); p.put('cloth', cap, o.stripes && i % 2 ? o.stripes : o.color, [0, 0, -.026], [.019, .026, .019], [Math.PI / 2, 0, 0]); if (i < n - 1) p = new Bone(p, 0, 0, -.048); }
  root.bake(); root.scale.setScalar(o.size); root.baseY = H; return root;
}

const L = (o, x, y = 0, z = 0) => o.rotation.set(x, y, z);
// Alle positurer. t er trinnvis tid (12 bilder i sekundet), slik stopmotion ser ut.
export function posePerson(p, mode, t, ph, talk = 0) {
  const s = Math.sin(ph), c = Math.cos(ph), br = Math.sin(t * 2.1);
  let hy = .84, lean = .02 + br * .008; p.hips.rotation.set(0, 0, 0); p.head.rotation.set(br * .02, Math.sin(t * .7) * .12, Math.sin(t * .9) * .03);
  if (mode === 'idle' || mode === 'talk') { L(p.legL, 0, 0, .04); L(p.legR, 0, 0, -.04); L(p.shinL, 0); L(p.shinR, 0); L(p.armL, .05 + br * .03, 0, .13); L(p.armR, .05 - br * .03, 0, -.13); L(p.foreL, -.25); L(p.foreR, -.25); if (mode === 'talk') { L(p.armR, -.7 + Math.sin(t * 5) * .22, 0, -.25); L(p.foreR, -1.1 + Math.sin(t * 6.3) * .3); } }
  if (mode === 'walk' || mode === 'run' || mode === 'flee') {
    const k = mode === 'walk' ? .5 : .95; hy += Math.abs(c) * .035 * k - .02; lean = mode === 'walk' ? .05 : .24;
    L(p.legL, -s * k); L(p.legR, s * k); L(p.shinL, Math.max(0, c) * 1.3 * k + .08); L(p.shinR, Math.max(0, -c) * 1.3 * k + .08);
    L(p.armL, s * k * .9, 0, .12); L(p.armR, -s * k * .9, 0, -.12); L(p.foreL, -.3 - k * .7); L(p.foreR, -.3 - k * .7); p.hips.rotation.y = s * .1; p.head.rotation.set(-lean * .6, -s * .06, c * .04);
    if (mode === 'flee') { L(p.armL, -2.7 + s * .4, 0, .4); L(p.armR, -2.7 - s * .4, 0, -.4); L(p.foreL, -.3); L(p.foreR, -.3); }
  }
  if (mode === 'sneak') { hy = .6 + Math.abs(c) * .015; lean = .82; L(p.legL, -1.1 - s * .32); L(p.legR, -1.1 + s * .32); L(p.shinL, 1.65 + c * .2); L(p.shinR, 1.65 - c * .2); L(p.armL, -1.35 + s * .45, 0, .1); L(p.armR, -1.35 - s * .45, 0, -.1); L(p.foreL, -.35); L(p.foreR, -.35); p.head.rotation.set(-.68, 0, 0); p.hips.rotation.y = s * .12; }
  if (mode === 'leap') { hy = .78; lean = 1.05; L(p.legL, .75); L(p.legR, .45); L(p.shinL, .35); L(p.shinR, .8); L(p.armL, -2.35, 0, .35); L(p.armR, -2.35, 0, -.35); L(p.foreL, -.3); L(p.foreR, -.3); p.head.rotation.set(-.85, 0, 0); }
  if (mode === 'cheer') { hy += Math.abs(s) * .05; L(p.legL, 0, 0, .1); L(p.legR, 0, 0, -.1); L(p.shinL, 0); L(p.shinR, 0); L(p.armL, -2.6 + s * .3, 0, .4); L(p.armR, -2.6 - s * .3, 0, -.4); L(p.foreL, -.5); L(p.foreR, -.5); }
  p.hips.position.y = hy; p.torso.rotation.x = lean; p.head.jaw.rotation.x = talk ? .1 + Math.abs(Math.sin(t * 13)) * .35 : 0;
  if (p.tail) p.tail.forEach((b, i) => { const up = mode === 'leap' ? -.02 : mode === 'sneak' ? .1 : .13; b.rotation.set(i === 0 ? (mode === 'sneak' ? -.25 : -.75) : up * (i < 7 ? 1.6 : -1.4), Math.sin(t * 2.6 - i * .5) * .16, 0); });
}
export function poseBeast(b, mode, t, ph) {
  const s = Math.sin(ph), k = mode === 'run' ? .85 : mode === 'walk' ? .45 : 0;
  b.legs.forEach((l, i) => l.rotation.x = s * k * (i === 0 || i === 3 ? 1 : -1)); b.body.position.y = b.baseY + Math.abs(Math.cos(ph)) * .02 * k * 2; b.body.rotation.x = 0; b.neck.rotation.x = 0;
  if (mode === 'sit') { b.body.rotation.x = -.72; b.body.position.y = b.baseY * .62; b.legs[0].rotation.x = b.legs[1].rotation.x = .72; b.legs[2].rotation.x = b.legs[3].rotation.x = -.75; b.neck.rotation.x = .62; }
  b.head.rotation.set(Math.sin(t * 1.7) * .05, Math.sin(t * .8) * .25, mode === 'sit' ? Math.sin(t * .6) * .14 : 0);
  b.head.jaw.rotation.x = mode === 'bark' ? .5 * Math.abs(Math.sin(t * 14)) : mode === 'talk' ? .3 * Math.abs(Math.sin(t * 12)) : .1;
  if (mode === 'bark') { b.neck.rotation.x = -.25; b.body.position.y += Math.abs(Math.sin(t * 14)) * .03; }
  b.tail.forEach((q, i) => q.rotation.set(i ? .16 : .6, Math.sin(t * (b.isCat ? 2 : 14) - i * .5) * (b.isCat ? .2 : .26), 0));
}
