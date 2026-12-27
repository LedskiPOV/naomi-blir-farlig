// Dødskatalogen: seks svært katteaktige måter å ta livet av hundeeiere på.
// Alle er dukker, så det som ryker er lemmer, sagflis, ull, fjærer og knapper.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { posePerson } from './puppets.js';
import { sfx } from './audio.js';

export const KILLS = [
  { id: 'sprang', name: 'Dødsspranget', desc: 'Rumpevrikk, byks, og så står bare støvlene igjen.', level: 1, key: '1', cooldown: 1.2, range: 3.2, xp: 20 },
  { id: 'dytt', name: 'Dytt det ned', desc: 'Dytt noe ned mens du holder blikkontakt. Eieren blir papp.', level: 1, key: '2', cooldown: 4, range: 5, xp: 25 },
  { id: 'klor', name: 'Klorestolpen', desc: 'Hvesser klørne til offeret er et pent dreid bordbein.', level: 2, key: '3', cooldown: 5, range: 1.8, xp: 35 },
  { id: 'harball', name: 'Hårballen', desc: 'Hark. Host. Glup. Noen blir ballong.', level: 3, key: '4', cooldown: 6, range: 9, xp: 45 },
  { id: 'garn', name: 'Garnnøstet', desc: 'Surrer inn, snurrer rundt og rekker opp hele mennesket.', level: 4, key: '5', cooldown: 8, range: 8, xp: 60 },
  { id: 'maling', name: 'Dødsmalingen', desc: 'Mal så hardt at skruene løsner på alle i nærheten.', level: 5, key: '6', cooldown: 14, range: 5, xp: 50 },
];

// Tidsskjema i sekunder. lock brukes også til å oversette k (0..1) til sekunder i poseNaomi.
const LOCK = { leap: 1, push: .85, claw: 1.15, cough: .7, throw: 1.75, purr: 1.35 };
const POSE = { sprang: 'leap', dytt: 'push', klor: 'claw', harball: 'cough', garn: 'throw', maling: 'purr' };
const BONES = ['head', 'foreL', 'foreR', 'armL', 'armR', 'shinL', 'shinR', 'legL', 'legR', 'torso', 'hips'];

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k);
const backOut = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const R = (a = 0, b = 1) => a + (b - a) * Math.random();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), col = new THREE.Color();

// Malte rekvisitter: samme triks som i dukkeverkstedet, farge per hjørne.
function painted(geo, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(color);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
}
const PAL = Object.fromEntries(Object.entries({ pine: '#d9ac6a', pine2: '#b98345', pine3: '#f0d3a0', wool: '#f2e9d8', wool2: '#d9cbb2', dust: '#b7a78f', button: '#1a1512', brass: '#d0a040', steel: '#9aa3ab', red: '#c22f2a', pink: '#e2657a', star: '#f2c33c', china: '#eef1f0', blue: '#3f6da8', hair: '#8a4c22' }).map(([k, c]) => [k, new THREE.Color(c)]));

// ---- Partikler: tett pakkede lister, så ingenting lages på nytt underveis. ----
const N = 21; // px py pz  vx vy vz  rx ry rz  wx wy wz  sx sy sz  alder levetid tyngde motstand gulv voks
function makePool(geo, mat, max, picks) {
  const mesh = new THREE.InstancedMesh(geo, mat, max), f = new Float32Array(max * N);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.castShadow = !picks; mesh.receiveShadow = true;
  return { mesh, f, max, n: 0, next: 0, pick: picks ? geo.attributes.aPick : null };
}
function emit(P, x, y, z, vx, vy, vz, sx, sy, sz, life, c, grav, drag, floor, grow = 0, spin = 12, kind = 0) {
  let i = P.n; if (i < P.max) P.n++; else { i = P.next; P.next = (P.next + 1) % P.max; }
  const f = P.f, o = i * N;
  f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = vx; f[o + 4] = vy; f[o + 5] = vz;
  for (let j = 0; j < 3; j++) { f[o + 6 + j] = spin ? R(0, TAU) : 0; f[o + 9 + j] = R(-spin, spin); }
  f[o + 12] = sx; f[o + 13] = sy; f[o + 14] = sz; f[o + 15] = 0; f[o + 16] = life; f[o + 17] = grav; f[o + 18] = drag; f[o + 19] = floor; f[o + 20] = grow;
  const a = P.mesh.instanceColor.array, s = R(.86, 1.12); a[i * 3] = c.r * s; a[i * 3 + 1] = c.g * s; a[i * 3 + 2] = c.b * s; P.mesh.instanceColor.needsUpdate = true;
  if (P.pick) { P.pick.array[i] = kind; P.pick.needsUpdate = true; }
}
function runPool(P, dt) {
  const f = P.f, col3 = P.mesh.instanceColor.array;
  for (let i = P.n - 1; i >= 0; i--) {
    const o = i * N; f[o + 15] += dt; if (f[o + 15] < f[o + 16]) continue;
    const l = --P.n; if (i === l) continue;
    f.copyWithin(o, l * N, l * N + N); col3.copyWithin(i * 3, l * 3, l * 3 + 3); P.mesh.instanceColor.needsUpdate = true;
    if (P.pick) { P.pick.array[i] = P.pick.array[l]; P.pick.needsUpdate = true; }
  }
  for (let i = 0; i < P.n; i++) {
    const o = i * N, g = f[o + 17], d = Math.exp(-f[o + 18] * dt), low = f[o + 19] + Math.min(f[o + 12], f[o + 13], f[o + 14]) * .6;
    f[o] += f[o + 3] * dt; f[o + 1] += f[o + 4] * dt - .5 * g * dt * dt; f[o + 2] += f[o + 5] * dt;
    f[o + 3] *= d; f[o + 4] = (f[o + 4] - g * dt) * d; f[o + 5] *= d;
    if (g > 0 && f[o + 1] < low) { f[o + 1] = low; if (f[o + 4] < -.6) { f[o + 4] *= -.4; for (const j of J) f[o + j] *= .6; } else { f[o + 4] = 0; const s = Math.exp(-9 * dt); for (const j of J) f[o + j] *= s; } }
    f[o + 6] += f[o + 9] * dt; f[o + 7] += f[o + 10] * dt; f[o + 8] += f[o + 11] * dt;
    const u = f[o + 15] / f[o + 16], k = f[o + 20] ? (.45 + .75 * Math.sqrt(u)) * (1 - u * u * u) : Math.min(1, f[o + 15] * 18 + .3) * Math.min(1, (1 - u) * 5);
    m1.compose(v1.set(f[o], f[o + 1], f[o + 2]), q1.setFromEuler(e1.set(f[o + 6], f[o + 7], f[o + 8])), v2.set(f[o + 12] * k, f[o + 13] * k, f[o + 14] * k)).toArray(P.mesh.instanceMatrix.array, i * 16);
  }
  P.mesh.count = P.n; P.mesh.visible = P.n > 0; if (P.n) P.mesh.instanceMatrix.needsUpdate = true;
}
const J = [3, 5, 9, 10, 11];

// Fjær, hjerte og stjerne deler én mesh; hver instans velger sin form i vertex-shaderen.
const SPRING = 0, HEART = 1, STAR = 2;
function figureGeo(max) {
  const helix = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 4; helix.push(new THREE.Vector3(Math.cos(a) * .35, i / 40 * 1.4 - .7, Math.sin(a) * .35)); }
  const spring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 48, .07, 4).toNonIndexed();
  const h = new THREE.Shape(); h.moveTo(0, -.9); h.bezierCurveTo(-1.5, .2, -.8, 1.1, 0, .45); h.bezierCurveTo(.8, 1.1, 1.5, .2, 0, -.9);
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath();
  const ex = q => { const g = new THREE.ExtrudeGeometry(q, { depth: .22, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 1, curveSegments: 6 }); return (g.index ? g.toNonIndexed() : g).translate(0, 0, -.11); };
  const list = [spring, ex(h), ex(s)];
  list.forEach((g, i) => g.setAttribute('aKind', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)));
  const g = mergeGeometries(list); g.setAttribute('aPick', new THREE.InstancedBufferAttribute(new Float32Array(max), 1)); return g;
}

// En ulldott: fire små klumper i én, så røyk og fyll ser ut som plukket bomull.
const tuftGeo = () => mergeGeometries([[0, 0, 0, .8], [.5, .22, .1, .55], [-.42, .3, .25, .56], [-.05, -.2, -.5, .58], [.05, .12, .55, .5]].map(([x, y, z, q]) => new THREE.SphereGeometry(q, 7, 5).translate(x, y, z)));

// ---- Rekvisitter som bygges én gang og deles. ----
let props;
function getProps() {
  if (props) return props;
  const ball = new THREE.SphereGeometry(1, 14, 10), cone = new THREE.ConeGeometry(.1, .7, 4).translate(0, 1.1, 0), hair = [painted(ball, '#6b3a1c', [0, 0, 0], [.95, .8, 1])];
  for (let i = 0; i < 90; i++) { const y = 1 - 2 * (i + .5) / 90, a = i * 2.4, r = Math.sqrt(1 - y * y); q1.setFromUnitVectors(UP, v1.set(Math.cos(a) * r, y, Math.sin(a) * r)); e1.setFromQuaternion(q1); hair.push(painted(cone, ['#c96a28', '#1d1719', '#8a4c22'][i % 3], [0, 0, 0], [1, R(.8, 1.15), 1], [e1.x + R(-.5, .5), e1.y, e1.z + R(-.5, .5)])); }
  const yarn = [painted(ball, '#a82420')]; for (let i = 0; i < 16; i++) yarn.push(painted(new THREE.TorusGeometry(R(.94, 1), .07, 5, 26), i % 3 ? '#c8332c' : '#de5247', [0, 0, 0], [1, 1, 1], [R(0, 3), R(0, 3), 0]));
  // Pent dreid bordbein, målt i dukkens egne enheter: fra gulvet til nakken.
  const prof = [[0, 0], [.15, 0], [.16, .04], [.13, .08], [.075, .11], [.07, .15], [.11, .19], [.12, .23], [.075, .28], [.062, .34], [.085, .5], [.1, .64], [.085, .74], [.115, .77], [.115, .81], [.07, .85], [.1, .93], [.125, 1.02], [.12, 1.1], [.07, 1.18], [.095, 1.21], [.095, 1.25], [.05, 1.29], [.05, 1.42], [0, 1.42]].map(p => new THREE.Vector2(...p));
  const wood = [painted(new THREE.LatheGeometry(prof, 20), '#d9ac6a')]; for (const y of [.42, .55, .6, .67, .98, 1.05]) wood.push(painted(new THREE.TorusGeometry(y > .9 ? .121 : .09, .006, 4, 20), '#8d5a2a', [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  // Garnet som surres rundt offeret: én lang spiral som vises gradvis med drawRange.
  const pts = [], turns = 25, rad = y => y < .4 ? lerp(.19, .27, (y - .22) / .18) : y < 1.18 ? lerp(.27, .245, (y - .4) / .78) : lerp(.245, .1, (y - 1.18) / .17);
  for (let i = 0; i <= turns * 14; i++) { const u = i / (turns * 14), a = u * TAU * turns, y = lerp(.22, 1.35, u) + Math.sin(a * .5 + u * 9) * .008, r = rad(y) + Math.sin(a * 1.7) * .008; pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * .86)); }
  // Reserverekvisitt til "Dytt det ned": en altfor stor kaffekopp.
  const cup = [painted(new THREE.LatheGeometry([[0, .02], [.24, 0], [.3, .08], [.33, .5], [.36, .62], [.32, .62], [.29, .5], [.27, .5], [0, .5]].map(p => new THREE.Vector2(...p)), 24), '#e9eee9'), painted(new THREE.CylinderGeometry(.28, .28, .02, 20), '#4a2a16', [0, .515, 0]), painted(new THREE.TorusGeometry(.15, .035, 7, 18), '#e9eee9', [.36, .32, 0]), painted(new THREE.TorusGeometry(.322, .016, 5, 30), '#3f6da8', [0, .4, 0], [1, 1, 1], [Math.PI / 2, 0, 0])];
  const std = r => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  props = { hair: mergeGeometries(hair), yarn: mergeGeometries(yarn), peg: mergeGeometries(wood), cup: mergeGeometries(cup), wrap: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 18, .027, 5), thread: new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, .5, 0), rough: std(.95), gloss: std(.25), wool: new THREE.MeshStandardMaterial({ color: '#c8332c', roughness: 1 }) };
  return props;
}

export function createKills(scene) {
  const stage = new THREE.Group(); stage.name = 'kills'; scene.add(stage);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  const figMat = std({ roughness: .4, metalness: .1 });
  figMat.onBeforeCompile = s => { s.vertexShader = 'attribute float aKind;\nattribute float aPick;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= step(abs(aKind - aPick), .5);'); };
  const chips = makePool(new THREE.BoxGeometry(1, 1, 1), std(), 190), dots = makePool(tuftGeo(), std({ roughness: 1 }), 170), figs = makePool(figureGeo(60), figMat, 60, true);
  stage.add(chips.mesh, dots.mesh, figs.mesh);
  const active = []; let lastT = NaN, gaze = 0, now = 0; const heard = {};

  // Lyd med sperre, så fire samtidige ofre ikke blir til ren støy.
  const say = (name, gap = .07, arg) => { if (now - (heard[name] ?? -9) >= gap) { heard[name] = now; sfx[name](arg); } };

  // ---- Effekter ----
  const cotton = (x, y, z, n, sp, size, c = PAL.dust) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), s = size * R(.6, 1.2); emit(dots, x + Math.cos(a) * .05, y + R(0, .08), z + Math.sin(a) * .05, Math.cos(a) * sp * R(.5, 1), R(.1, .6) * sp, Math.sin(a) * sp * R(.5, 1), s, s * .8, s, R(.35, .65), c, -.4, 4, 0, 1, 2); } };
  const flis = (p, n, floor = 0, sp = 2.2) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), s = R(.01, .024); emit(chips, p.x + R(-.08, .08), p.y + R(-.1, .1), p.z + R(-.08, .08), Math.cos(a) * R(.2, 1) * sp, R(.4, 1.5) * sp, Math.sin(a) * R(.2, 1) * sp, s, s * .6, s * R(1, 2), R(.7, 1.3), i % 3 ? PAL.pine : PAL.pine3, 8, 1.4, floor); } };
  const shaving = (x, y, z, vx, vz, floor) => emit(chips, x, y, z, vx + R(-.7, .7), R(1, 3.2), vz + R(-.7, .7), R(.018, .032), .005, R(.07, .15), R(.6, 1.1), Math.random() < .5 ? PAL.pine3 : PAL.pine, 7, 1.8, floor, 0, 18);
  const stuffing = (p, n, floor, sp = 2.6) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), y = R(-.4, 1), s = R(.03, .075), h = Math.sqrt(1 - y * y); emit(dots, p.x, p.y, p.z, Math.cos(a) * h * sp * R(.4, 1), y * sp + .8, Math.sin(a) * h * sp * R(.4, 1), s * 1.2, s * .8, s, R(.9, 1.6), i % 3 ? PAL.wool : PAL.wool2, 3.2, 2.4, floor, 0, 5); } };
  const innards = (p, floor, springs, buttons, splinters, tone) => {
    for (let i = 0; i < springs; i++) { const a = R(0, TAU), s = R(.05, .08); emit(figs, p.x, p.y, p.z, Math.cos(a) * R(1, 2.4), R(2.5, 4.5), Math.sin(a) * R(1, 2.4), s, s * R(1, 1.6), s, R(1, 1.5), i % 2 ? PAL.steel : PAL.brass, 9, .4, floor, 0, 14, SPRING); }
    for (let i = 0; i < buttons; i++) { const a = R(0, TAU); emit(dots, p.x, p.y, p.z, Math.cos(a) * R(1, 3), R(2, 4), Math.sin(a) * R(1, 3), .026, .026, .011, R(1, 1.5), i % 2 ? PAL.button : PAL.brass, 9, .3, floor, 0, 16); }
    for (let i = 0; i < splinters; i++) { const a = R(0, TAU), w = R(.008, .018); emit(chips, p.x, p.y + R(-.3, .3), p.z, Math.cos(a) * R(1, 4), R(1, 4), Math.sin(a) * R(1, 4), w, R(.06, .17), w, R(.8, 1.4), i % 3 === 0 && tone ? tone : i % 2 ? PAL.pine2 : PAL.pine3, 9, .6, floor, 0, 16); }
  };
  const fx = {
    puff: p => cotton(p.x, p.y, p.z, 6, .9, .07),
    sawdust: (p, n = 14) => flis(p, n, Math.min(0, p.y)),
    hearts: p => { for (let i = 0; i < 5; i++) emit(figs, p.x + R(-.25, .25), p.y + R(0, .25), p.z + R(-.2, .2), R(-.25, .25), R(.7, 1.3), R(-.25, .25), .05, .05, .05, R(.8, 1.3), i % 2 ? PAL.red : PAL.pink, -.3, 1, -9, 0, 1.4, HEART); },
    poof: p => { cotton(p.x, p.y, p.z, 11, 1.7, .12, PAL.wool); flis(p, 8, Math.min(0, p.y)); },
    stars: p => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; emit(figs, p.x, p.y, p.z, Math.cos(a) * 1.7, R(.8, 1.8), Math.sin(a) * 1.7, .05, .05, .05, R(.5, .8), PAL.star, 3, 2, -9, 0, 7, STAR); } },
    shards: p => { for (let i = 0; i < 16; i++) { const a = R(0, TAU), s = R(.03, .08); emit(chips, p.x, p.y, p.z, Math.cos(a) * R(.8, 3), R(1, 3.4), Math.sin(a) * R(.8, 3), s, .012, s * R(.6, 1.4), R(.8, 1.4), i % 4 ? PAL.china : PAL.blue, 9, .5, Math.min(0, p.y), 0, 14); } },
  };

  // ---- Hjelpere for det enkelte dødsfallet ----
  const cross = (k, at) => k.T0 < at && k.T >= at;
  const ticks = (k, rate) => Math.floor(k.T * rate) - Math.floor(k.T0 * rate);
  const own = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.shared = true; return m; };
  const dispose = o => o.traverse(m => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); });
  const colorOf = b => { const m = b.children.find(c => c.isMesh), a = m?.geometry.attributes.color; return a ? new THREE.Color(a.getX(0), a.getY(0), a.getZ(0)) : PAL.pine; };
  function turnNaomi(k, x, z) { const n = k.n; if ((x - n.pos.x) ** 2 + (z - n.pos.z) ** 2 < 1e-4) return; n.face = Math.atan2(x - n.pos.x, z - n.pos.z); if (n.root) n.root.rotation.y = n.face; }
  function slideNaomi(k, u, x, z) { const n = k.n, a = k.from; n.pos.x = lerp(a.x, x, u); n.pos.z = lerp(a.z, z, u); if (n.root && n.root.position !== n.pos) { n.root.position.x = n.pos.x; n.root.position.z = n.pos.z; } }
  const handOf = (k, out) => { const h = k.n.root?.foreR; return h ? (h.updateWorldMatrix(true, false), out.set(0, -.26, 0).applyMatrix4(h.matrixWorld)) : out.set(k.n.pos.x, 1.1, k.n.pos.z); };
  const mouthOf = (r, out) => { r.head.updateWorldMatrix(true, false); return out.set(0, .12, .18).applyMatrix4(r.head.matrixWorld); };
  // Offeret stivner og stirrer: brukes som varsel før det smeller.
  function fright(k, t, a, jaw = .5) { const r = k.root; posePerson(r, 'idle', t, 0); r.armL.rotation.set(-1.9 * a, 0, .2 + .7 * a); r.armR.rotation.set(-1.9 * a, 0, -.2 - .7 * a); r.torso.rotation.x = -.18 * a; r.head.jaw.rotation.x = jaw * a; r.head.rotation.set(-.1 * a, clamp(wrap(k.toNaomi - k.yaw), -1, 1) * a, 0); }

  // Løsner et bein (eller en rekvisitt) og gir det en egen kropp med tyngdepunkt i midten.
  const bb = new THREE.Box3(), b2 = new THREE.Box3();
  function detach(k, bone) {
    bone.updateWorldMatrix(true, true); bb.makeEmpty();
    for (const m of bone.children) if (m.isMesh) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.scale.setScalar(1); bb.union(b2.copy(m.geometry.boundingBox)); }
    if (bb.isEmpty()) bb.setFromCenterAndSize(v1.set(0, 0, 0), v2.setScalar(.1));
    const o = new THREE.Group(), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(v3), rad = Math.min(s.x, s.z) * .5 * k.scale;
    bone.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.position.copy(c).applyMatrix4(bone.matrixWorld);
    bone.position.copy(c).negate(); bone.rotation.set(0, 0, 0); bone.scale.setScalar(1); bone.visible = true; o.add(bone); stage.add(o);
    const b = { o, bone, v: new THREE.Vector3(), w: new THREE.Vector3(), r: rad, l: Math.max(0, s.y * .5 * k.scale - rad), hold: 0, slot: null, out: 0, dead: false };
    k.bodies.push(b); return b;
  }
  const throwBody = (b, x, y, z, spin) => { b.v.set(x, y, z); b.w.set(R(-spin, spin), R(-spin, spin), R(-spin, spin)); };
  // Selve dødsøyeblikket: alt løsner, roten forlater scenen og main får beskjed én gang.
  function die(k, skip, each) {
    const r = k.root, p = r.head.localToWorld(new THREE.Vector3(0, .2, 0)); k.dead = true; k.deadT = k.T;
    for (const name of BONES) { if (!r[name] || skip?.includes(name) || k.loose?.has(name)) continue; const b = detach(k, r[name]); if (name === 'head') k.headBody = b; each(b, name); }
    if (r.parent) r.parent.remove(r); dispose(r);
    // Rydding skjer forskjøvet, minste deler først, slik at det popper bortover gulvet.
    let i = 0; for (const b of k.bodies) if (b !== k.headBody) b.out = k.after - .45 + (i++ % 6) * .055;
    k.opts.onDead?.(p);
  }

  // Enkel fysikk: hver del er en kapsel som spretter, velter og legger seg.
  function simulate(b, dt, floor) {
    const o = b.o, p = o.position; let left = dt;
    while (left > 1e-7) {
      const h = Math.min(left, 1 / 90); left -= h;
      p.x += b.v.x * h; p.z += b.v.z * h; p.y += b.v.y * h - 4.9 * h * h; b.v.y -= 9.8 * h;
      const w = b.w.length(); if (w > 1e-4) o.quaternion.premultiply(q1.setFromAxisAngle(v1.copy(b.w).divideScalar(w), w * h)).normalize();
      v1.copy(UP).applyQuaternion(o.quaternion); if (v1.y < 0) v1.negate();
      const low = floor + b.r + b.l * v1.y;
      if (p.y < low) {
        p.y = low; const hit = -b.v.y;
        if (hit > .8) { b.v.y = hit * .4; b.v.x *= .75; b.v.z *= .75; b.w.multiplyScalar(.6); if (hit > 2.2) say('box', .12); } else b.v.y = 0;
        const s = Math.exp(-3.5 * h); b.v.x *= s; b.v.z *= s; b.w.multiplyScalar(s);
        // Lange deler på høykant velter; runde deler ruller i fartsretningen.
        if (b.l > .02 && v1.y < .9995) { v2.set(v1.z, 0, -v1.x).normalize(); b.w.addScaledVector(v2, 9 / (b.l * 6 + .4) * v1.y * h); }
        else if (b.l <= .02) { b.w.x = lerp(b.v.z / b.r, b.w.x, s); b.w.z = lerp(-b.v.x / b.r, b.w.z, s); }
      }
    }
  }

  // Etterspillet: delene lander, hodet kommenterer, alt ploppes vekk og hodet leveres til hittegods.
  function aftermath(k, dt) {
    const age = k.T - k.deadT, end = k.after;
    for (const b of k.bodies) {
      if (b.dead) continue; const o = b.o, head = b === k.headBody;
      if (head && age > end - .34) {
        if (!b.up) { b.up = o.position.clone(); b.q0 = o.quaternion.clone(); say('ball'); }
        const u = seg(age, end - .34, end); o.position.y = b.up.y + backOut(u) * .55; q2.setFromAxisAngle(UP, k.yaw + (1 - ease(u)) * TAU); o.quaternion.copy(b.q0).slerp(q2, seg(u, 0, .45)); o.scale.setScalar(k.scale * (1 - seg(u, .8, 1) * .95)); continue;
      }
      if (b.slot) {
        const s = b.slot, u = seg(age, s.at, s.at + .24); o.position.lerpVectors(s.p0, s.p, ease(u)); o.position.y += Math.sin(u * Math.PI) * s.arc; o.quaternion.copy(s.q0).slerp(s.q, ease(u));
        if (u === 1 && !s.hit) { s.hit = true; say('box', .05); cotton(o.position.x, k.floor + .04, o.position.z, 2, .8, .05); }
        const v = seg(age, s.at + .24, s.at + .42), q = 1 - Math.sin(v * Math.PI) * .22; o.scale.set(k.scale * (2 - q), k.scale * q, k.scale * (2 - q));
      } else if (b.hold > 0) { b.hold -= dt; if (b.hold <= 0) b.w.set(R(-1, 1) < 0 ? -1.6 : 1.6, 0, R(-1.2, 1.2)); }
      else simulate(b, dt, k.floor);
      // Flatklemte og oppblåste deler spretter tilbake til riktig form.
      if (!b.slot) { const c = 1 - Math.exp(-14 * dt); o.scale.set(lerp(o.scale.x, k.scale, c), lerp(o.scale.y, k.scale, c), lerp(o.scale.z, k.scale, c)); }
      if (head) b.bone.jaw && (b.bone.jaw.rotation.x = age > .55 ? .08 + .3 * (Math.floor(age * 9) % 2) : .5);
      else if (age > b.out) { const u = seg(age, b.out, b.out + .12); o.scale.setScalar(k.scale * (1 + .25 * Math.sin(u * Math.PI)) * (1 - u * u)); if (u === 1) { b.dead = true; o.visible = false; cotton(o.position.x, o.position.y, o.position.z, 2, .7, .055); say('blip', .05, 1.6 + R(0, .8)); } }
    }
    if (age < end) return;
    const h = k.headBody; fx.stars(h.o.position); say('good', .3); clear(k, h.bone);
    const b = h.bone; b.removeFromParent(); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.setScalar(1); b.visible = true; if (b.jaw) b.jaw.rotation.set(0, 0, 0);
    const i = active.indexOf(k); if (i >= 0) active.splice(i, 1);
    k.gone = true; k.opts.onDone?.(b);
  }

  // Fjerner alt et dødsfall eier. keep er hodet som skal videre til hylla.
  function clear(k, keep) {
    if (keep) keep.removeFromParent();
    for (const b of k.bodies) { b.o.removeFromParent(); dispose(b.o); } k.bodies.length = 0;
    for (const m of k.extra) { m.removeFromParent(); dispose(m); } k.extra.length = 0;
    if (k.prop) restoreProp(k); if (k.root.parent) k.root.removeFromParent(); if (!k.dead) dispose(k.root);
  }
  const extra = (k, geo, mat, parent = stage) => { const m = own(geo, mat); parent.add(m); k.extra.push(m); return m; };

  // ---- Gjenstanden i "Dytt det ned" ----
  function takeProp(k) {
    let p = k.opts.pushable, mesh = p?.mesh;
    if (!mesh || mesh.userData.pushing) { // Ingen ting i nærheten? Da tar hun med seg en egen kopp.
      const a = k.toNaomi, d = Math.min(1.1, k.dist * .5); mesh = extra(k, getProps().cup, props.gloss); mesh.position.set(k.pos.x + Math.sin(a) * d, k.floor, k.pos.z + Math.cos(a) * d); k.ownCup = true; cotton(mesh.position.x, k.floor + .2, mesh.position.z, 8, 1, .1);
    }
    mesh.userData.pushing = true; mesh.matrixAutoUpdate = true; mesh.updateWorldMatrix(true, true); bb.setFromObject(mesh);
    const w = mesh.getWorldPosition(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(v3);
    k.prop = { mesh, p0: mesh.position.clone(), q0: mesh.quaternion.clone(), c, d: c.clone().sub(w), hy: s.y / 2, rad: Math.max(s.x, s.z) / 2, axis: v4.set(k.pos.z - c.z, 0, c.x - k.pos.x).normalize().clone(), pq: mesh.parent.getWorldQuaternion(new THREE.Quaternion()), done: false };
    if (k.prop.axis.lengthSq() < .5) k.prop.axis.set(1, 0, 0);
  }
  // Setter gjenstanden etter midtpunkt og veltevinkel, uansett hvilken gruppe den bor i.
  function placeProp(P, x, y, z, ang) {
    q1.setFromAxisAngle(P.axis, ang); v1.copy(P.d).applyQuaternion(q1).negate(); v1.x += x; v1.y += y; v1.z += z; P.mesh.position.copy(P.mesh.parent.worldToLocal(v1));
    q2.copy(P.pq).invert().multiply(q1).multiply(P.pq); P.mesh.quaternion.copy(q2).multiply(P.q0);
  }
  function restoreProp(k) { const P = k.prop; if (P.done) return; P.done = true; P.mesh.position.copy(P.p0); P.mesh.quaternion.copy(P.q0); P.mesh.userData.pushing = false; }

  // ---- De seks dødsfallene. st er sann når stopmotion-klokka har tikket. ----
  const SCRIPT = {
    // 1: vrikk, byks, og støvlene blir stående og ryke.
    sprang(k, dt, t, st) {
      const HIT = .54, T = k.T, d = Math.max(0, k.dist - .42), dx = Math.sin(k.toNaomi), dz = Math.cos(k.toNaomi);
      if (k.T0 === 0) turnNaomi(k, k.pos.x, k.pos.z);
      if (cross(k, .3)) { say('leap'); cotton(k.from.x, k.floor + .05, k.from.z, 5, 1.2, .07); }
      slideNaomi(k, seg(T, .3, HIT), k.pos.x + dx * Math.min(k.dist, k.dist - d), k.pos.z + dz * Math.min(k.dist, k.dist - d));
      if (st) { fright(k, t, ease(seg(T, .12, .34)), .55); k.root.position.y = k.floor + (T > .3 ? .06 : 0); k.root.rotation.z = T > .25 ? (Math.floor(T * 24) % 2 ? .03 : -.03) : 0; }
      if (T < HIT) return;
      const c = k.root.torso.getWorldPosition(new THREE.Vector3()); c.y += .25 * k.scale;
      say('crash', .1); say('hurt', .15); cotton(c.x, c.y, c.z, 12, 2.6, .15, PAL.wool); stuffing(c, 18, k.floor, 3.2); innards(c, k.floor, 5, 7, 20, k.tone); flis(c, 12, k.floor, 2.6); fx.stars(c);
      die(k, null, (b, name) => {
        if (name.startsWith('shin')) { const s = name === 'shinL' ? 1 : -1; b.hold = .6 + (s > 0 ? .12 : 0); b.o.quaternion.setFromAxisAngle(UP, k.yaw + s * .25); b.o.position.set(k.pos.x + Math.cos(k.yaw) * .11 * s, k.floor + b.r + b.l, k.pos.z - Math.sin(k.yaw) * .11 * s); b.boot = true; return; }
        const a = R(-1.3, 1.3), f = R(1.6, 3.2), x = -Math.sin(k.toNaomi + a) * f, z = -Math.cos(k.toNaomi + a) * f;
        if (name === 'head') throwBody(b, -dx * .7, 5.2, -dz * .7, 9); else throwBody(b, x, R(1.8, 4.2), z, 13);
      });
    },

    // 2: dask, dask, DYTT. Tingen lander på offeret, som reiser seg som en pappfigur.
    dytt(k, dt, t, st) {
      const T = k.T, P = k.prop, GO = .62, LAND = 1, HOME = 1.28, POP = 2, r = k.root, s = k.scale;
      if (k.T0 === 0) { const dx = k.from.x - P.c.x, dz = k.from.z - P.c.z, l = Math.hypot(dx, dz) || 1, w = Math.min(l, P.rad + .5); k.to = { x: P.c.x + dx / l * w, z: P.c.z + dz / l * w }; turnNaomi(k, P.c.x, P.c.z); }
      if (T < .3) { slideNaomi(k, ease(seg(T, 0, .16)), k.to.x, k.to.z); turnNaomi(k, P.c.x, P.c.z); }
      gaze = clamp(wrap(Math.atan2(k.pos.x - k.n.pos.x, k.pos.z - k.n.pos.z) - (k.n.face ?? 0)), -1.25, 1.25);
      // Gjenstanden: to prøvende dask, en flygetur og en pen retur hjem.
      const taps = seg(T, .2, .26) * .5 + seg(T, .4, .46) * .5, nx = (k.pos.x - P.c.x), nz = (k.pos.z - P.c.z), nl = Math.hypot(nx, nz) || 1;
      if (cross(k, .2) || cross(k, .4)) say('step'); if (cross(k, GO)) { say('whistle'); k.flat = false; }
      if (!P.done) {
        const wob = (T > .2 && T < GO) ? Math.exp(-(T > .4 ? T - .4 : T - .2) * 9) * .22 * Math.sin((T > .4 ? T - .4 : T - .2) * 40) + .12 * taps : 0, near = .08 * taps / nl;
        if (T < GO) placeProp(P, P.c.x + nx * near, P.c.y, P.c.z + nz * near, wob);
        else if (T < LAND) { const u = seg(T, GO, LAND), high = Math.max(P.c.y, k.floor + 1.8 * s + P.hy); placeProp(P, lerp(P.c.x + nx * near, k.pos.x, Math.min(1, u * 1.35)), u < .74 ? lerp(P.c.y, high + .25, Math.sin(u / .74 * Math.PI / 2)) : lerp(high + .25, k.floor + P.hy + .04, ((u - .74) / .26) ** 2), lerp(P.c.z + nz * near, k.pos.z, Math.min(1, u * 1.35)), TAU * ease(Math.min(1, u * 1.35))); }
        else if (T < HOME) placeProp(P, k.pos.x, k.floor + P.hy + .04 + Math.abs(Math.sin((T - LAND) * 22)) * .1 * Math.exp(-(T - LAND) * 12), k.pos.z, Math.sin((T - LAND) * 30) * .1 * Math.exp(-(T - LAND) * 9));
        else if (T < HOME + .36) { const u = seg(T, HOME, HOME + .36); placeProp(P, lerp(k.pos.x, P.c.x, u), lerp(k.floor + P.hy, P.c.y, u) + Math.sin(u * Math.PI) * .7, lerp(k.pos.z, P.c.z, u), -TAU * ease(u)); }
        else { restoreProp(k); say('box'); cotton(P.c.x, k.floor + .05, P.c.z, 5, 1, .07); if (k.ownCup) { P.mesh.visible = false; fx.shards(v4.copy(P.c)); say('crash', .2); } }
      }
      if (cross(k, LAND)) { say('crash', .1); say('hurt', .15); cotton(k.pos.x, k.floor + .08, k.pos.z, 12, 3, .13); flis(v4.copy(k.pos).setY(k.floor + .2), 12, k.floor, 2.5); }
      if (T < LAND) { if (st) { fright(k, t, ease(seg(T, GO, GO + .2)), .6); const up = seg(T, GO, GO + .15); r.head.rotation.x = -.75 * up; if (T < GO) r.head.rotation.y = clamp(wrap(k.toNaomi - k.yaw), -1, 1) * seg(T, .2, .3); } return; }
      // Papputgaven: først flat på gulvet, så vipper den opp og viser hvor tynn den er blitt.
      if (st) { posePerson(r, 'idle', 0, 0); r.armL.rotation.set(0, 0, 1.15); r.armR.rotation.set(0, 0, -1.15); r.foreL.rotation.set(0, 0, .5); r.foreR.rotation.set(0, 0, -.5); r.legL.rotation.z = .22; r.legR.rotation.z = -.22; r.head.rotation.set(0, 0, T > 1.7 ? (Math.floor(T * 10) % 2 ? .12 : -.12) : 0); r.head.jaw.rotation.x = .3; }
      const up = seg(T, HOME + .02, HOME + .24), a = T < HOME + .24 ? -Math.PI / 2 * (1 - ease(up)) : Math.sin((T - HOME - .24) * 17) * .32 * Math.exp(-(T - HOME - .24) * 3), tw = seg(T, HOME + .24, POP);
      r.position.set(k.pos.x, k.floor + .02, k.pos.z); r.quaternion.setFromAxisAngle(UP, k.yaw + Math.sin(tw * Math.PI * 2.5) * 1.25 * Math.sin(tw * Math.PI)).multiply(q1.setFromAxisAngle(X, a));
      const swell = seg(T, POP - .1, POP); r.scale.set(s * (1.3 - .3 * swell), s * (1.05 + .12 * swell), s * lerp(.045, .3, swell)); if (cross(k, HOME + .05)) say('leap');
      if (T < POP) return;
      const c = r.torso.getWorldPosition(new THREE.Vector3()); c.y += .2; say('ball'); say('crash', .1); cotton(c.x, c.y, c.z, 8, 2, .12, PAL.wool); stuffing(c, 14, k.floor); innards(c, k.floor, 4, 6, 14, k.tone);
      for (let i = 0; i < 14; i++) emit(chips, c.x, c.y + R(-.4, .4), c.z, R(-2.4, 2.4), R(1, 3.4), R(-2.4, 2.4), R(.05, .1), R(.05, .1), .006, R(.9, 1.4), i % 2 ? k.tone : PAL.pine2, 6, 1.6, k.floor);
      die(k, null, (b, name) => { const g = R(0, TAU), f = R(.8, 2.2); throwBody(b, Math.cos(g) * f, name === 'head' ? 4.4 : R(1.4, 3.4), Math.sin(g) * f, 11); });
    },

    // 3: klorer i vei til bare et dreid bordbein med hode står igjen. Så faller det. Stivt.
    klor(k, dt, t, st) {
      const T = k.T, r = k.root, FROM = .14, TO = 1.1, FALL = 1.45, HIT = 1.86, dx = Math.sin(k.toNaomi), dz = Math.cos(k.toNaomi);
      if (k.T0 === 0) { turnNaomi(k, k.pos.x, k.pos.z); k.peg = new THREE.Group(); k.peg.add(own(getProps().peg, props.rough)); k.peg.visible = false; r.add(k.peg); k.loose = new Set(['hips', 'torso', 'legL', 'legR', 'shinL', 'shinR']); say('hiss'); }
      if (T < .3) slideNaomi(k, ease(seg(T, 0, FROM)), k.pos.x + dx * .55, k.pos.z + dz * .55);
      const u = seg(T, FROM, TO); if (T > .3) k.peg.visible = true;
      if (st) {
        if (T < TO) {
          fright(k, t, .55, .7); const f = Math.floor(T * 24) % 2 ? 1 : -1; r.rotation.set(0, k.yaw + f * .1, f * .035); r.head.rotation.set(.1, f * .5, -f * .15);
          // Klær og kropp høvles innover til bordbeinet stikker ut.
          const w = lerp(1, .22, ease(u)); for (const b of [r.hips, r.torso, r.legL, r.legR, r.shinL, r.shinR]) for (const m of b.children) if (m.isMesh) m.scale.set(w, 1, w);
        } else {
          posePerson(r, 'idle', 0, 0); for (const b of [r.hips, r.torso, r.legL, r.legR, r.shinL, r.shinR]) for (const m of b.children) if (m.isMesh) m.visible = false;
          r.rotation.set(0, k.yaw, 0); r.hips.position.y = .84; r.torso.rotation.x = 0; r.head.rotation.set(T < 1.32 ? .75 : -.1, 0, T < 1.32 ? 0 : .12); r.head.jaw.rotation.x = T > 1.32 ? .6 : .1;
        }
      }
      const n = T > FROM && T < TO ? ticks(k, 85) : 0, side = Math.floor(T * 14) % 2 ? 1 : -1; for (let i = 0; i < n; i++) shaving(k.pos.x + dx * .15 + R(-.1, .1), k.floor + R(.5, 1.35) * k.scale, k.pos.z + dz * .15 + R(-.1, .1), dz * side * 1.6 + dx * .5, -dx * side * 1.6 + dz * .5, k.floor);
      if (T > FROM && T < TO) { say('step', .055); if (ticks(k, 9)) cotton(k.pos.x, k.floor + R(.1, .9), k.pos.z, 1, 1.3, .13, PAL.pine3); }
      // Armene ryker underveis, den ene etter den andre.
      for (const [name, at, s] of k.arms) if (cross(k, at)) { say('box'); for (const q of [name.replace('arm', 'fore'), name]) { k.loose.add(q); const b = detach(k, r[q]); throwBody(b, Math.cos(k.yaw) * s * R(1.6, 2.4), R(2, 3.2), -Math.sin(k.yaw) * s * R(1.6, 2.4), 14); } }
      for (const b of k.bodies) simulate(b, dt, k.floor);
      if (cross(k, TO)) { say('ball'); cotton(k.pos.x, k.floor + .5, k.pos.z, 7, 1.6, .13, PAL.pine3); }
      if (cross(k, FALL)) say('whistle');
      if (T > FALL) { const f = seg(T, FALL, HIT), wob = f < .3 ? Math.sin(f * 30) * .04 : 0; r.quaternion.setFromAxisAngle(v1.set(-dz, 0, dx), (f ** 2.6) * Math.PI / 2 * .97 + wob).multiply(q1.setFromAxisAngle(UP, k.yaw)); }
      if (T < HIT) return;
      const c = r.head.getWorldPosition(new THREE.Vector3()); say('crash', .1); cotton(c.x, k.floor + .08, c.z, 9, 2.2, .11); flis(c, 16, k.floor); innards(c, k.floor, 3, 3, 8, k.tone); fx.stars(c);
      const peg = detach(k, k.peg); peg.v.set(-dx * .6, 1.5, -dz * .6); peg.w.set(0, 2.5, 0);
      die(k, null, (b, name) => throwBody(b, -dx * 1.5, 3.6, -dz * 1.5, name === 'head' ? 9 : 6));
    },

    // 4: hårballen svelges hel. Offeret blåses opp, letter, mister en knapp og smeller.
    harball(k, dt, t, st) {
      const T = k.T, r = k.root, GO = .46, HIT = .86, POP = 1.95, s = k.scale;
      if (k.T0 === 0) { turnNaomi(k, k.pos.x, k.pos.z); k.ball = extra(k, getProps().hair, props.rough); k.ball.visible = false; }
      if (cross(k, .1) || cross(k, .27)) say('hiss', .1); if (cross(k, GO)) { say('meow', .3); mouthOf(k.n.root, k.p0); k.ball.visible = true; cotton(k.p0.x, k.p0.y, k.p0.z, 4, .8, .05); }
      if (T < HIT) {
        if (st) { fright(k, t, .35 * seg(T, .1, .3) + .3 * seg(T, GO, HIT), .5 + seg(T, GO, HIT)); if (T > GO) r.head.rotation.x = -.35; }
        if (T > GO) { const u = seg(T, GO, HIT); mouthOf(r, v3); k.ball.position.lerpVectors(k.p0, v3, u); k.ball.position.y += Math.sin(u * Math.PI) * (.35 + k.dist * .1); k.ball.rotation.set(T * 15, T * 9, 0); k.ball.scale.setScalar(lerp(.05, .13, Math.min(1, u * 3)) * (u > .9 ? 1.6 - u * .65 : 1)); if (ticks(k, 40)) emit(chips, k.ball.position.x, k.ball.position.y, k.ball.position.z, R(-.3, .3), R(-.2, .3), R(-.3, .3), .004, .004, .06, .5, PAL.hair, 2, 2, k.floor); }
        return;
      }
      if (cross(k, HIT)) { // Glup.
        k.ball.visible = false; say('ball'); const c = colorOf(r.torso), hex = c.getHex(), g = [painted(new THREE.SphereGeometry(1, 26, 18), hex)]; for (let i = 0; i < 4; i++) g.push(painted(new THREE.TorusGeometry(1, .014, 4, 40), c.clone().multiplyScalar(.5).getHex(), [0, 0, 0], [1, 1, 1], [0, i * Math.PI / 4, 0])); for (let i = -1; i < 3; i++) g.push(painted(new THREE.SphereGeometry(.07, 8, 6), '#1a1512', [0, Math.sin(i * .3) * 1.0, Math.cos(i * .3) * 1.0], [1, 1, 1]));
        k.balloon = new THREE.Mesh(mergeGeometries(g), r.torso.children.find(m => m.isMesh).material); k.balloon.castShadow = true; k.balloon.position.y = .2; r.torso.add(k.balloon); r.torso.rotation.x = 0;
      }
      // Oppblåsing i tre pumpetak, med en skjelvende pause før smellet.
      let u = 0; for (let i = 0; i < 3; i++) { const at = HIT + .1 + i * .22; u += backOut(seg(T, at, at + .17)) / 3; if (cross(k, at)) say('blip', .05, 1.2 + i * .7); }
      const last = seg(T, POP - .22, POP), tremble = last > 0 ? (Math.floor(T * 40) % 2 ? .03 : -.03) : 0, big = u + last * .14; if (cross(k, POP - .24)) { mouthOf(r, v3); say('ball'); for (let i = 0; i < 3; i++) emit(dots, v3.x, v3.y - .45, v3.z, Math.sin(k.yaw) * 3 + R(-.8, .8), R(.5, 2), Math.cos(k.yaw) * 3 + R(-.8, .8), .035, .035, .013, 1.2, PAL.button, 8, .3, k.floor, 0, 20); }
      k.balloon.scale.set(lerp(.1, .5, big) + tremble, lerp(.1, .46, big) - tremble, lerp(.08, .5, big) + tremble);
      if (st) { r.legL.rotation.set(Math.sin(t * 16) * .3, 0, .15 + .45 * u); r.legR.rotation.set(-Math.sin(t * 16) * .3, 0, -.15 - .45 * u); r.shinL.rotation.x = r.shinR.rotation.x = .2; r.armL.rotation.set(0, 0, .2 + 1.35 * u + Math.sin(t * 19) * .15); r.armR.rotation.set(0, 0, -.2 - 1.35 * u + Math.sin(t * 19) * .15); r.foreL.rotation.set(0, 0, .2); r.foreR.rotation.set(0, 0, -.2); r.head.rotation.set(last > 0 ? .3 : -.12, 0, Math.sin(t * 7) * .08); r.head.jaw.rotation.x = last > 0 ? .7 : .05; r.torso.rotation.x = 0; }
      r.armL.position.x = lerp(k.armX, .43, u); r.armR.position.x = -r.armL.position.x; r.armL.position.y = r.armR.position.y = lerp(.405, .33, u); r.head.position.y = lerp(.5, .6, u); r.head.scale.set(1 + .22 * u, 1 + .06 * u, 1 + .18 * u);
      const lift = ease(seg(T, HIT + .3, POP - .15)); r.position.y = k.floor + lift * .85 + Math.sin(T * 6) * .04 * lift; r.rotation.set(0, k.yaw + Math.sin(T * 3) * .25 * lift, Math.sin(T * 5) * .14 * lift);
      if (T < POP) return;
      const c = k.balloon.getWorldPosition(new THREE.Vector3()); say('crash', .1); say('box'); cotton(c.x, c.y, c.z, 12, 3, .16, PAL.wool); stuffing(c, 55, k.floor, 4.2); innards(c, k.floor, 4, 8, 6, k.tone);
      for (let i = 0; i < 12; i++) emit(chips, c.x, c.y, c.z, R(-3, 3), R(0, 3.5), R(-3, 3), R(.05, .12), .006, R(.05, .12), R(.9, 1.4), k.tone, 4, 2, k.floor);
      k.balloon.removeFromParent(); k.balloon.geometry.dispose(); k.ball.scale.setScalar(1); // Hårballen selv kommer uskadd ut igjen.
      k.ball.removeFromParent(); k.ball.rotation.set(0, 0, 0); k.ball.position.set(0, 0, 0); k.ball.visible = true; const hb = new THREE.Group(); hb.add(k.ball); hb.position.copy(c); stage.add(hb); k.extra.length = 0; k.ball.scale.setScalar(.13 / s); k.bodies.push({ o: hb, bone: hb, v: new THREE.Vector3(0, 1.5, 0), w: new THREE.Vector3(3, 1, 2), r: .11, l: 0, hold: 0, slot: null, out: 0, dead: false }); hb.scale.setScalar(s);
      die(k, null, (b, name) => { const g = R(0, TAU), f = R(1.2, 3); throwBody(b, Math.cos(g) * f, name === 'head' ? 3 : R(0, 2.6), Math.sin(g) * f, 13); });
    },

    // 5: garnet surres på nedenfra, offeret snurrer som en snurrebass og rekkes opp.
    garn(k, dt, t, st) {
      const T = k.T, r = k.root, GO = .26, HIT = .56, FULL = .98, SPIN = 1.16, END = 1.84, s = k.scale;
      if (k.T0 === 0) { turnNaomi(k, k.pos.x, k.pos.z); getProps(); k.ball = extra(k, props.yarn, props.rough); k.ball.scale.setScalar(.1); k.thread = extra(k, props.thread, props.wool); k.thread.visible = false; k.spin = 0; }
      const hand = handOf(k, v4);
      if (T < GO) k.ball.position.copy(hand);
      if (cross(k, GO)) { k.p0.copy(hand); say('leap'); k.thread.visible = true; }
      let ty = .9; // Høyden der tråden treffer offeret.
      if (T < HIT) { if (st) fright(k, t, .5 * seg(T, GO, HIT), .5); if (T > GO) { const u = seg(T, GO, HIT); v3.set(k.pos.x, k.floor + .5 * s, k.pos.z); k.ball.position.lerpVectors(k.p0, v3, u); k.ball.position.y += Math.sin(u * Math.PI) * (.4 + k.dist * .06); k.ball.rotation.set(T * 14, 0, T * 5); } }
      else {
        if (!k.wrap) { // Egen geometri med delte buffere, så hvert offer kan ha sin egen drawRange.
          const g = new THREE.BufferGeometry(); for (const a in props.wrap.attributes) g.setAttribute(a, props.wrap.attributes[a]); g.setIndex(props.wrap.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), .9);
          k.wrap = new THREE.Mesh(g, props.wool); k.wrap.castShadow = k.wrap.receiveShadow = true; const m = r.torso.children.find(c => c.isMesh).geometry; if (!m.boundingBox) m.computeBoundingBox(); const w = clamp((m.boundingBox.max.x - m.boundingBox.min.x) / .36, 1, 1.7); k.wrap.scale.set(w, 1, w); r.add(k.wrap); say('ball');
        }
        const on = seg(T, HIT, FULL), off = seg(T, SPIN + .2, END), shown = on * (1 - off), total = props.wrap.index.count; k.wrap.geometry.setDrawRange(0, Math.floor(total * shown / 3) * 3); ty = lerp(.22, 1.35, shown);
        // Nøstet kretser rundt og legger garn. Ved opprekking løper hele kroppen rundt isteden.
        if (T < FULL) { const a = on * TAU * 5; k.ball.position.set(k.pos.x + Math.cos(a) * .42, k.floor + ty * s, k.pos.z + Math.sin(a) * .42); k.ball.scale.setScalar(.1 - .05 * on); if (ticks(k, 12)) say('step', .05, 1); }
        else k.ball.visible = false;
        const sp = seg(T, SPIN, END); k.spin += (sp > 0 ? 5 + 42 * sp * sp : 0) * dt; if (cross(k, SPIN)) say('whistle');
        if (st) { posePerson(r, 'idle', 0, 0); const h = 1 - on; r.armL.rotation.set(-.6 * h, 0, .05 + .5 * h); r.armR.rotation.set(-.6 * h, 0, -.05 - .5 * h); r.foreL.rotation.set(0, 0, 0); r.foreR.rotation.set(0, 0, 0); r.legL.rotation.z = -.05; r.legR.rotation.z = .05; r.torso.rotation.x = 0; const look = T > FULL && T < SPIN; r.head.rotation.set(look ? .45 : -.05, look ? (T < 1.07 ? .5 : -.5) : 0, sp * .25); r.head.jaw.rotation.x = sp > .05 ? .65 : look ? .05 : .4; }
        const lean = .06 + .2 * sp * (1 - .4 * sp); v2.set(Math.cos(T * 11), 0, Math.sin(T * 11)); r.quaternion.setFromAxisAngle(v2, sp > 0 ? lean : 0).multiply(q1.setFromAxisAngle(UP, k.yaw + k.spin)); r.scale.set(s * (1 - .16 * sp), s * (1 + .16 * sp), s * (1 - .16 * sp)); r.position.y = k.floor + .1 * sp;
        const n = sp > .1 ? ticks(k, 10 + 40 * sp | 0) : 0; for (let i = 0; i < Math.min(n, 6); i++) { const a = R(0, TAU), f = 1 + 3 * sp; emit(i % 2 ? dots : chips, k.pos.x + Math.cos(a) * .25, k.floor + R(.3, 1.5), k.pos.z + Math.sin(a) * .25, -Math.sin(a) * f, R(.2, 1.4), Math.cos(a) * f, .012, .012, R(.02, .09), R(.4, .8), i % 3 ? PAL.red : PAL.wool, 5, 1.6, k.floor); }
      }
      // Stram tråd fra poten til nøstet eller offeret.
      if (T > GO) { v3.copy(k.ball.position); if (T >= FULL) v3.set(k.pos.x, k.floor + ty * s, k.pos.z); const L = v3.distanceTo(hand); k.thread.position.copy(hand); k.thread.quaternion.setFromUnitVectors(UP, v1.subVectors(v3, hand).divideScalar(L || 1)); k.thread.scale.set(.008, L, .008); }
      if (T < END) return;
      const c = r.torso.getWorldPosition(new THREE.Vector3()); say('crash', .1); say('hurt', .15); k.thread.visible = false; cotton(c.x, c.y, c.z, 9, 2.6, .13, PAL.wool); stuffing(c, 14, k.floor, 3); innards(c, k.floor, 3, 6, 12, k.tone);
      for (let i = 0; i < 12; i++) { const a = R(0, TAU), q = R(.07, .13); emit(figs, c.x, c.y + R(-.4, .4), c.z, -Math.sin(a) * R(1, 3.4), R(1, 3), Math.cos(a) * R(1, 3.4), q, q, q, R(1, 1.5), PAL.red, 6, 1, k.floor, 0, 12, SPRING); }
      k.wrap.removeFromParent(); k.wrap.geometry.dispose();
      let i = 0; die(k, null, (b, name) => { const a = i++ / BONES.length * TAU, f = R(2.2, 3.4); b.o.position.x += Math.cos(a) * .1; b.o.position.z += Math.sin(a) * .1; if (name === 'head') { b.v.set(0, 4.6, 0); b.w.set(0, 26, 0); } else throwBody(b, -Math.sin(a) * f, R(1.2, 3), Math.cos(a) * f, 14); });
    },

    // 6: malingen rister løs skrue for skrue. Så faller alt i en pinlig ryddig stabel.
    maling(k, dt, t, st) {
      const T = k.T, r = k.root, END = 1.3 + k.late, u = seg(T, .2, END), amp = u * u, f = k.floor;
      if (T < 1.3) { if (ticks(k, 13)) say('step', .06, 1); if (ticks(k, 3)) { v3.set(k.n.pos.x, f + .45, k.n.pos.z); if (now - (heard.hjerte ?? -9) > .25) { heard.hjerte = now; fx.hearts(v3); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; emit(dots, v3.x + Math.cos(a) * .5, f + .05, v3.z + Math.sin(a) * .5, Math.cos(a) * 5, .15, Math.sin(a) * 5, .05, .035, .05, .6, PAL.dust, 0, 1.6, f, 1, 1); } } } }
      if (k.T0 === 0) say('meow', .3);
      const j = Math.floor(T * 30) % 2 ? 1 : -1; r.position.x = k.pos.x + j * .022 * amp; r.position.z = k.pos.z - j * .012 * amp; r.rotation.z = j * .03 * amp;
      if (st) {
        posePerson(r, 'idle', t, 0); const w = i => Math.sin(Math.floor(T * 12) * 2.4 + i * 1.9); r.head.rotation.set(w(1) * .3 * amp, w(2) * .6 * amp, w(3) * .35 * amp); r.head.jaw.rotation.x = Math.floor(T * 12) % 2 ? .45 * u : .02;
        // Leddene glir gradvis fra hverandre.
        k.rest.forEach(([b, p], i) => { b.position.set(p.x * (1 + .5 * amp) + w(i) * .035 * amp, p.y + (b === r.head ? .1 : -.03) * amp + w(i + 4) * .025 * amp, p.z + w(i + 8) * .03 * amp); b.rotation.z += w(i + 3) * .3 * amp; });
      }
      const n = u > .25 && u < 1 ? ticks(k, 7 + 16 * u | 0) : 0; for (let i = 0; i < Math.min(n, 3); i++) { const y = f + R(.4, 1.4) * k.scale, a = R(0, TAU); if (Math.random() < .45) emit(figs, k.pos.x, y, k.pos.z, Math.cos(a) * 1.5, R(1, 2.4), Math.sin(a) * 1.5, .035, .045, .035, 1.1, PAL.steel, 9, .4, f, 0, 14, SPRING); else emit(dots, k.pos.x, y, k.pos.z, Math.cos(a) * 1.5, R(1, 2.4), Math.sin(a) * 1.5, .02, .02, .01, 1.1, PAL.brass, 9, .3, f, 0, 16); }
      if (T < END) return;
      const c = r.torso.getWorldPosition(new THREE.Vector3()); say('crash', .12); cotton(k.pos.x, f + .1, k.pos.z, 7, 1.8, .11); flis(c, 10, f, 1.6); innards(c, f, 3, 4, 4, k.tone);
      // Stabelen: bein som vedkubber, armer på tvers, så kropp og hode på toppen.
      const S = k.scale, slot = { shinL: [-.21, .07, 0, 1], shinR: [-.07, .07, 0, 1], legL: [.07, .07, 0, 1], legR: [.21, .07, 0, 1], foreL: [0, .19, -.18, 2], foreR: [0, .19, -.06, 2], armL: [0, .19, .06, 2], armR: [0, .19, .18, 2], hips: [.0, .34, 0, 0], torso: [0, .56, 0, 3], head: [0, .84, 0, 0] }, order = ['shinL', 'shinR', 'legL', 'legR', 'foreL', 'foreR', 'armL', 'armR', 'hips', 'torso', 'head'], yaw = q2.setFromAxisAngle(UP, k.yaw).clone(); let y = f, layer = -1, h = 0;
      die(k, null, () => {}); if (k.gone) return; // main kan ha nullstilt alt i onDead
      for (const name of order) { // Høyden regnes av delenes faktiske tykkelse, så frakker også får plass.
        const b = k.bodies.find(q => q.bone === r[name]), a = slot[name], lay = a[3] === 1 ? 0 : a[3] === 2 ? 1 : name === 'hips' ? 2 : name === 'torso' ? 3 : 4, half = a[3] ? b.r : b.r + b.l * .8;
        if (lay !== layer) { y += h * (lay > 2 ? .82 : .95); h = 0; layer = lay; } h = Math.max(h, half * 2);
        const q = new THREE.Quaternion(); if (a[3] === 1) q.setFromEuler(e1.set(Math.PI / 2, 0, 0)); if (a[3] >= 2) q.setFromEuler(e1.set(0, 0, Math.PI / 2)); if (name === 'head') q.setFromEuler(e1.set(0, 0, .16));
        b.slot = { p0: b.o.position.clone(), q0: b.o.quaternion.clone(), p: new THREE.Vector3(a[0] * S, 0, a[2] * S).applyQuaternion(yaw).add(k.pos).setY(y + half), q: yaw.clone().multiply(q), at: lay * .085 + (lay < 2 ? Math.abs(a[0] || a[2]) * .1 : 0) + (name === 'head' ? .12 : 0), arc: name === 'head' ? .55 : .12, hit: false };
      }
    },
  };

  // Overtar offeret og setter i gang dødsfallet.
  function start(id, victim, naomi, opts = {}) {
    if (!SCRIPT[id]) throw new Error('Ukjent dødsfall: ' + id);
    const root = victim.root; root.updateWorldMatrix(true, true); if (root.parent !== stage) stage.attach(root); root.visible = true;
    const pos = root.position.clone(), face = victim.face ?? root.rotation.y, dx = naomi.pos.x - pos.x, dz = naomi.pos.z - pos.z, dist = Math.hypot(dx, dz);
    root.rotation.set(0, face, 0);
    const k = { id, root, n: naomi, opts, T: 0, T0: 0, dead: false, gone: false, deadT: 0, after: id === 'maling' ? 1.5 : 1.25, bodies: [], extra: [], headBody: null, prop: null, pos, yaw: face, floor: pos.y, scale: root.scale.x, dist, toNaomi: dist > .01 ? Math.atan2(dx, dz) : face, from: naomi.pos.clone(), p0: new THREE.Vector3(), tone: colorOf(root.torso), late: Math.min(.3, dist * .05), armX: root.armL.position.x, rest: null, arms: [['armL', .5, 1], ['armR', .78, -1]], fresh: true };
    if (id === 'dytt') takeProp(k);
    if (id === 'maling') k.rest = BONES.filter(b => b !== 'hips' && b !== 'torso').map(b => [root[b], root[b].position.clone()]);
    active.push(k); const pose = POSE[id]; return { lock: LOCK[pose], pose };
  }

  function update(dt, t) {
    if (!(dt > 0)) return; dt = Math.min(dt, .1); now += dt; const st = t !== lastT; lastT = t;
    // Baklengs, fordi et dødsfall kan fjerne seg selv og tilbakekall kan starte nye.
    for (let i = active.length - 1; i >= 0; i--) {
      const k = active[i]; if (!k || k.gone) continue; k.T += dt;
      if (k.dead) { aftermath(k, dt); if (k.id === 'sprang' && !k.gone) for (const b of k.bodies) if (b.boot && b.hold > 0 && ticks(k, 9)) emit(dots, b.o.position.x + R(-.03, .03), b.o.position.y + .2, b.o.position.z + R(-.03, .03), R(-.22, .22), R(.4, .8), R(-.22, .22), .05, .05, .05, .7, PAL.dust, -.3, 1, -9, 1, 2); }
      else SCRIPT[k.id](k, dt, t, st || k.fresh);
      k.fresh = false; k.T0 = k.T;
    }
    runPool(chips, dt); runPool(dots, dt); runPool(figs, dt);
  }

  function reset() { for (const k of active) { k.gone = true; clear(k); } active.length = 0; for (const P of [chips, dots, figs]) { P.n = 0; P.mesh.count = 0; P.mesh.visible = false; } }

  return { start, poseNaomi: (root, pose, k, t) => poseNaomi(root, pose, k, t, gaze), update, fx, reset, get active() { return active.length; } };
}

// ---- Naomis positurer. k er andel av låsetiden, så bevegelsene treffer samtidig med manuset over. ----
const mix = (b, x, y, z, w = 1) => { b.rotation.x = lerp(b.rotation.x, x, w); b.rotation.y = lerp(b.rotation.y, y, w); b.rotation.z = lerp(b.rotation.z, z, w); };
function poseNaomi(p, pose, k, t, gaze) {
  const s = clamp(k) * (LOCK[pose] || 1), flip = Math.floor(s * 14) % 2 ? 1 : -1, out = 1 - ease(seg(k, .86, 1)); // out: myk retur til vanlig stand
  if (pose === 'leap') {
    if (s < .3) { posePerson(p, 'sneak', t, 0); p.hips.position.y = .5; p.hips.rotation.y = s > .06 ? flip * .22 : 0; p.hips.rotation.z = s > .06 ? flip * .1 : 0; p.head.rotation.y = -p.hips.rotation.y; }
    else if (s < .54) { const u = seg(s, .3, .54); posePerson(p, 'leap', t, 0); p.hips.position.y = .75 + Math.sin(u * 2.5) * .62; p.head.jaw.rotation.x = .6; }
    else { // Landing på bøyde knær, og så en likegyldig potevask.
      const c = 1 - ease(seg(s, .54, .74)); posePerson(p, 'idle', t, 0); mix(p.torso, .8, 0, 0, c); mix(p.legL, -1.3, 0, .2, c); mix(p.legR, -1.3, 0, -.2, c); mix(p.shinL, 1.9, 0, 0, c); mix(p.shinR, 1.9, 0, 0, c); p.hips.position.y = lerp(.84, .5, c);
      const w = ease(seg(s, .64, .76)) * out; mix(p.armR, -1.15, 0, .3, w); mix(p.foreR, -2 + flip * .18, 0, 0, w); mix(p.head, .22 + flip * .1, -.25, -.2, w);
    }
  } else if (pose === 'push') { // Hele tiden blikkontakt med offeret, aldri med det hun dytter.
    posePerson(p, 'idle', t, 0); const w = ease(seg(s, .04, .16)) * out, tap = Math.max(1 - Math.abs(s - .23) / .07, 1 - Math.abs(s - .43) / .07, 0), shove = seg(s, .56, .63) * (1 - seg(s, .7, .82));
    p.torso.rotation.x = .12 + .3 * shove; mix(p.armR, -1.05 - .35 * tap - .5 * shove, .3 * tap, .1, w); mix(p.foreR, -.75 + .55 * tap + .75 * shove, 0, 0, w); mix(p.head, .06, gaze, .2, w);
    p.tail?.forEach((b, i) => { b.rotation.y = Math.sin(s * 16 - i * .5) * .3; });
  } else if (pose === 'claw') {
    posePerson(p, 'idle', t, 0); const w = ease(seg(s, 0, .12)) * out; p.hips.position.y = lerp(.84, .72, w); mix(p.torso, .38, 0, 0, w); p.hips.rotation.y = flip * .12 * w; mix(p.legL, -.7, 0, .14, w); mix(p.legR, -.35, 0, -.14, w); mix(p.shinL, .9, 0, 0, w); mix(p.shinR, .75, 0, 0, w);
    mix(p.armL, flip > 0 ? -2.45 : -1.35, 0, .1, w); mix(p.armR, flip > 0 ? -1.35 : -2.45, 0, -.1, w); mix(p.foreL, flip > 0 ? -.2 : -.95, 0, 0, w); mix(p.foreR, flip > 0 ? -.95 : -.2, 0, 0, w); mix(p.head, -.3, flip * .12, flip * .1, w); p.head.jaw.rotation.x = .4 * w;
  } else if (pose === 'cough') { // To hark med krum rygg, så kommer den.
    posePerson(p, 'sneak', t, 0); const heave = Math.max(Math.sin(seg(s, .06, .22) * Math.PI), Math.sin(seg(s, .23, .39) * Math.PI)), go = seg(s, .4, .47) * (1 - seg(s, .56, .7)); p.hips.position.y = .6 + .1 * heave; p.torso.rotation.x = .8 + .4 * heave - .15 * go; p.head.rotation.x = -.45 + .5 * heave - .55 * go; p.head.jaw.rotation.x = .25 * heave + .85 * go;
  } else if (pose === 'throw') {
    posePerson(p, 'idle', t, 0); const back = ease(seg(s, 0, .17)), go = seg(s, .19, .28);
    if (s < .5) { mix(p.armR, lerp(-2.9 * back, -1.4, go), 0, -.2); mix(p.foreR, lerp(-1.3 * back, -.1, go), 0, 0); mix(p.armL, -1.2 * back * (1 - go), 0, .2); p.torso.rotation.x = lerp(-.25 * back, .3, go); }
    else { // Haler inn tråden, pote over pote.
      const a = .5 + .5 * Math.sin(s * 21), w = out; mix(p.armR, -1.5 + .45 * a, 0, .12, w); mix(p.foreR, -.2 - 1.1 * a, 0, 0, w); mix(p.armL, -1.05 - .45 * a, 0, -.12, w); mix(p.foreL, -1.3 + 1.1 * a, 0, 0, w); p.torso.rotation.x = lerp(.02, -.14, w); mix(p.head, .05, 0, flip * .05, w); p.head.jaw.rotation.x = .2 * w;
    }
  } else if (pose === 'purr') { // Krøller seg sammen på siden som en smultring, med halen rundt.
    posePerson(p, 'idle', t, 0); const w = ease(seg(s, 0, .2)) * out, br = flip * .012; p.hips.position.y = lerp(.84, .17, w) + br * w; mix(p.hips, 0, 0, 1.42, w); mix(p.torso, .95 + br, 0, 0, w); mix(p.legL, -1.95, 0, .05, w); mix(p.legR, -1.8, 0, -.05, w); mix(p.shinL, 2.15, 0, 0, w); mix(p.shinR, 2.05, 0, 0, w); mix(p.armL, -1.2, 0, -.15, w); mix(p.armR, -1.35, 0, .15, w); mix(p.foreL, -1.9, 0, 0, w); mix(p.foreR, -1.8, 0, 0, w); mix(p.head, .35, 0, -.3 + br, w);
    p.tail?.forEach((b, i) => mix(b, i ? -.3 : -.75, 0, 0, w));
  } else posePerson(p, 'idle', t, 0);
}
