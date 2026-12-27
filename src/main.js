// Limet i spillet: styring, kamera, folk og hunder, drap, erfaring og oppdraget.
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createKills, KILLS } from './kills.js';
import { createUI } from './ui.js';
import * as S from './story.js';
import * as cast from './cast.js';
import { posePerson, poseBeast } from './puppets.js';
import { startAudio, toggleMute, sfx, mood } from './audio.js';

const TEST = new URLSearchParams(location.search).has('test');
const TOUCH = matchMedia('(pointer:coarse)').matches;
// På mobil finnes ikke tastene, så tipsene som nevner dem hoppes over.
const HINTS = S.pusHints.filter(h => !TOUCH || !/Shift|Trykk F|med Q|Trykk E|\bE\. |mellomrom/.test(h));
const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * clamp(k, 0, 1);

// ---------- Tegning. Bildet går via en egen flate, så filmlooken kan legges på til slutt ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, .1, 160);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const film = new THREE.ShaderMaterial({
  uniforms: { t: { value: rt.texture }, px: { value: new THREE.Vector2() }, s: { value: 0 }, blur: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  // Uskarpt oppe og nede gir miniatyrfølelse. Så varm fargetone, korn og mørke hjørner som på gammel film.
  fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float s,blur;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+s)*43758.5453);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){float b=smoothstep(.3,.56,abs(v.y-.46))*blur*3.4;vec3 c=texture2D(t,v).rgb;
  if(b>.05){for(int i=0;i<8;i++){float a=float(i)*2.399;float r=b*(.4+.6*fract(float(i)*.618));c+=min(texture2D(t,v+vec2(cos(a),sin(a))*r*px).rgb,vec3(4.));}c/=9.;}
  c=aces(c*1.12);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*c*(3.-2.*c),.3);c=mix(vec3(l),c,.94);c*=mix(vec3(.93,.97,1.05),vec3(1.05,1.,.9),smoothstep(0.,.7,l));
  vec2 q=v-.5;c*=1.-dot(q,q)*.75;c+=(h(floor(v/px/1.5))-.5)*.055;gl_FragColor=vec4(c,1.);}`,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), film), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
let quality = 1;
function resize() {
  const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, 1.5) * quality;
  renderer.setPixelRatio(p); renderer.setSize(w, h, false); rt.setSize(Math.round(w * p), Math.round(h * p)); film.uniforms.px.value.set(1 / (w * p), 1 / (h * p)); camera.aspect = w / h;
  camera.fov = w < h ? 64 : 52; frameTitle();
}
// Tittelbildet: Naomi skyves til side så tittelen får plass.
function frameTitle() {
  const w = innerWidth, h = innerHeight;
  if (G && G.state === 'title') w > h ? camera.setViewOffset(w, h, -w * .23, 0, w, h) : camera.setViewOffset(w, h, 0, h * .2, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}

let G = null;
const world = buildWorld(scene), kills = createKills(scene), cols = world.colliders;
const KEYS = { sprang: ' ', klor: '2', harball: '3', garn: '4', maling: '5' };
const ui = createUI(KILLS.map(k => ({ ...k, key: KEYS[k.id] || '' })));
const K = Object.fromEntries(KILLS.map(k => [k.id, k]));

// ---------- Vegger og siktlinjer ----------
function push(p, r) {
  for (const c of cols) {
    const x = clamp(p.x, c.x0, c.x1), z = clamp(p.z, c.z0, c.z1), dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz;
    if (d >= r * r) continue;
    if (d > 1e-8) { const l = Math.sqrt(d); p.x = x + dx / l * r; p.z = z + dz / l * r; }
    else { const e = [p.x - c.x0 + r, c.x1 - p.x + r, p.z - c.z0 + r, c.z1 - p.z + r], i = e.indexOf(Math.min(...e)); i === 0 ? p.x -= e[0] : i === 1 ? p.x += e[1] : i === 2 ? p.z -= e[2] : p.z += e[3]; }
  }
  const b = world.bounds; p.x = clamp(p.x, b.x0 + r, b.x1 - r); p.z = clamp(p.z, b.z0 + r, b.z1 - r);
}
// Hvor langt langs en linje den første veggen kommer (0 til 1, 1 = fri sikt).
function hit(a, b, pad = 0, minH = 0, y0 = null, y1 = null) {
  let best = 1; const dx = b.x - a.x, dz = b.z - a.z;
  for (const c of cols) {
    if (c.h < minH) continue; let t0 = 0, t1 = 1;
    for (const [o, d, lo, hi] of [[a.x, dx, c.x0 - pad, c.x1 + pad], [a.z, dz, c.z0 - pad, c.z1 + pad]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    }
    if (t0 <= t1 && t0 < best && t0 >= 0 && (y0 === null || y0 + (y1 - y0) * t0 < c.h + pad)) best = t0;
  }
  return best;
}
const sees = (a, b) => hit(a, b, 0, 1.5) >= 1;

// ---------- Skuespillerne ----------
const P = { root: cast.naomi(), pos: new THREE.Vector3(), face: Math.PI, vy: 0, air: 0, ph: 0, speed: 0, sneak: false, box: null, lock: null, inv: 0, mode: 'idle', vx: 0, vz: 0 };
const roger = { root: cast.roger(), pos: new THREE.Vector3(), face: 0, ph: 0, mode: 'idle' };
const mons = cast.cat('mons'), pus = cast.cat('pus');
for (const [c, s] of [[mons, world.spots.statueCat], [pus, world.spots.kioskCat]]) { c.position.set(s.x, s.y, s.z); c.rotation.y = s.face; scene.add(c); }
scene.add(P.root, roger.root);
// Et svakt lys ved kamera, så ansikter og mørke klær alltid kan leses.
const fill = new THREE.PointLight('#ffe2b8', 9, 14, 1.6); scene.add(fill);
let folk = [], dogs = [], balls = [], heads = [], trail = [];

// Hundebåndene tegnes som små ledd i én felles mesh.
const leash = new THREE.InstancedMesh(new THREE.CylinderGeometry(.013, .013, 1, 5).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a3261c', roughness: .6 }), 110); leash.frustumCulled = false; leash.castShadow = true; scene.add(leash);
// Kattesyn: en glødende skikkelse som synes gjennom vegger.
const glowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#ff5a1e'; g.shadowBlur = 16; g.fillStyle = '#ffb052'; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(32, 32, 11, 0, 7); g.fill(); g.beginPath(); g.roundRect(20, 46, 24, 40, 9); g.fill(); g.fillRect(22, 82, 8, 28); g.fillRect(34, 82, 8, 28); } return new THREE.CanvasTexture(c); })();
const glowMat = new THREE.SpriteMaterial({ map: glowTex, depthTest: false, depthWrite: false, transparent: true, opacity: .75, fog: false });
const ballGeo = new THREE.SphereGeometry(.09, 12, 10), ballMat = new THREE.MeshStandardMaterial({ color: '#c6d63a', roughness: .9 }), ringGeo = new THREE.RingGeometry(.5, .66, 28).rotateX(-Math.PI / 2), ringMat = new THREE.MeshBasicMaterial({ color: '#d8361e', transparent: true, opacity: .75 });

function person(kind, root, at, data = {}) { const f = { kind, root, pos: new THREE.Vector3(at.x, 0, at.z), face: R(0, 6), ph: R(0, 6), mode: 'walk', wp: null, wait: R(0, 2), susp: 0, flee: 0, lure: 0, lured: 0, id: kind + Math.random().toString(36).slice(2, 7), speed: kind === 'guard' ? 1.5 : R(1, 1.45), stuck: 0, ...data }; scene.add(root); root.position.copy(f.pos); folk.push(f); return f; }
function addDog(root, own) { const d = { root, owner: own, pos: own.pos.clone().add(new THREE.Vector3(.7, 0, .5)), face: 0, ph: 0, mode: 'walk', bark: 0, size: root.scale.x }; scene.add(root); dogs.push(d); return d; }
let ownerQueue = [];
function spawnOwner(far = true) {
  if (!ownerQueue.length) ownerQueue = [...S.owners].sort(() => Math.random() - .5);
  let o = ownerQueue.pop(); if (folk.some(f => f.info === o)) { ownerQueue.unshift(o); o = ownerQueue.pop(); if (folk.some(f => f.info === o)) return; }
  const ws = world.waypoints.filter(w => (!far || dist(w, P.pos) > 14) && !folk.some(f => dist(f.pos, w) < 3)), f = person('owner', cast.owner(o.id), any(ws), { info: o });
  const s = new THREE.Sprite(glowMat); s.scale.set(1.15, 2.3, 1); s.position.y = .98; s.renderOrder = 9; s.visible = false; f.root.add(s); f.glow = s; f.dogs = [addDog(cast.dog(o.id), f)]; return f;
}
function dropGeo(o) { o.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); }
function remove(f) { scene.remove(f.root); folk = folk.filter(x => x !== f); }

// ---------- Ny kveld på Oslo S ----------
const need = l => [0, 40, 70, 90, 110, 160][l] || Infinity;
function reset() {
  kills.reset(); for (const f of folk) { scene.remove(f.root); dropGeo(f.root); } for (const d of dogs) { scene.remove(d.root); dropGeo(d.root); } for (const h of heads) { scene.remove(h); dropGeo(h); } for (const b of balls) scene.remove(b.m, b.ring);
  folk = []; dogs = []; balls = []; heads = []; trail = []; if (P.box) leaveBox();
  G = { state: 'title', step: 0, bitten: false, count: 0, kills: 0, level: 1, xp: 0, lives: 9, time: 0, cd: {}, used: new Set(), spawn: 0, calm: 0, voice: 0, chat: 4, slow: 1, boss: null, vision: false, hint: 0, next: [] };
  const s = world.spots.start; P.pos.set(s.x, 0, s.z); P.face = s.face; P.lock = null; P.sneak = false; P.inv = 0; P.root.visible = true; roger.pos.set(s.x + 1.3, 0, s.z + 1.9); roger.face = s.face; cam.yaw = Math.PI; cam.pitch = .2;
  for (let i = 0; i < 5; i++) spawnOwner(false);
  for (let i = 0; i < 6; i++) person('commuter', cast.commuter(i), any(world.waypoints));
  for (const x of [-20, 20]) { const w = world.waypoints.reduce((a, b) => dist(b, { x, z: 8 }) < dist(a, { x, z: 8 }) ? b : a); person('guard', cast.guard(), w, { chase: 0, tired: 0 }); }
  ui.setLives(9); ui.setXP(1, 0, need(1)); ui.setLevel(0); ui.boss(null, null); ui.vision(false); ui.setAlert(0, null); ui.setPrompt(null); ui.setTarget(null); ui.setSneak?.(false); quest();
}
function quest() { const q = S.quest.steps[G.step]; ui.setQuest(S.quest.title, q.text, q.count ? G.count : undefined, q.count); }
const later = (t, f) => G.next.push({ t, f });
let best = null; try { best = JSON.parse(localStorage.getItem('naomi-best')); } catch { /* lagring kan være avslått */ }

// ---------- Kamera ----------
const cam = { yaw: Math.PI, pitch: .2, d: 4.4, cur: 4.4, idle: 0, cine: null, k: 0, shake: 0 }, vA = new THREE.Vector3(), vB = new THREE.Vector3(), look = new THREE.Vector3(), cpos = new THREE.Vector3();
function placeCamera(dt, t) {
  if (G.state === 'title') { const a = P.face + .32 + Math.sin(t * .25) * .12; camera.position.set(P.pos.x + Math.sin(a) * 1.75, 1.58, P.pos.z + Math.cos(a) * 1.75); camera.lookAt(P.pos.x, 1.42, P.pos.z); return; }
  const hy = P.box ? .7 : P.sneak ? 1.05 : 1.55; vA.set(P.pos.x, P.pos.y + hy, P.pos.z);
  const cp = Math.cos(cam.pitch), want = cam.d * (innerWidth < innerHeight ? 1.2 : 1); vB.set(vA.x - Math.sin(cam.yaw) * cp * want, vA.y + Math.sin(cam.pitch) * want + .25, vA.z - Math.cos(cam.yaw) * cp * want);
  const f = Math.max(.16, hit(vA, vB, .18, 0, vA.y, vB.y) - .03); cam.cur += (want * f - cam.cur) * (want * f < cam.cur ? 1 : Math.min(1, dt * 4)); vB.lerpVectors(vA, vB, cam.cur / want); vB.y = Math.max(.35, vB.y);
  look.lerp(vA, Math.min(1, dt * 14)); cpos.copy(vB); let lx = look.x, ly = look.y, lz = look.z;
  cam.k = clamp(cam.k + (cam.cine ? dt : -dt) * 1.8, 0, 1); if (cam.cine) cam.last = cam.cine; if (cam.k > 0 && cam.last) { const e = cam.k * cam.k * (3 - 2 * cam.k), c = cam.last; cpos.lerp(vB.set(...c.pos), e); lx += (c.at[0] - lx) * e; ly += (c.at[1] - ly) * e; lz += (c.at[2] - lz) * e; }
  cam.shake = Math.max(0, cam.shake - dt * 1.8); const q = cam.shake * cam.shake * .12; camera.position.set(cpos.x + R(-q, q), cpos.y + R(-q, q), cpos.z + R(-q, q)); camera.lookAt(lx, ly, lz);
}

// ---------- Taster, mus og tommelknapper ----------
const down = new Set(); let menu = false, locked = false, drag = false, ownExit = false;
const playing = () => G.state === 'play' && !menu && !ui.isTalking();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; down.add(e.code); if (e.code === 'KeyM' && !e.repeat) { ui.setMuted?.(toggleMute()); return; }
  if (G.state !== 'play') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
  const a = { Space: 'leap', Digit1: 'leap', KeyE: 'talk', KeyQ: 'voice', KeyF: 'vision', Escape: 'pause', KeyP: 'pause', Digit2: 'klor', Digit3: 'harball', Digit4: 'garn', Digit5: 'maling', KeyC: 'sneak' }[e.code]; if (a) action(a);
});
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
ui.onAction(action);
function freeMouse() { if (document.pointerLockElement) { ownExit = true; document.exitPointerLock(); } }
function grab() { if (matchMedia('(pointer:coarse)').matches || TEST) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dra med musa i stedet */ } }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (!locked && !ownExit && playing()) pause(); ownExit = false; });
canvas.addEventListener('mousedown', () => { drag = true; if (playing()) grab(); }); addEventListener('mouseup', () => drag = false);
addEventListener('mousemove', e => { if (G.state === 'play' && !menu && (locked || drag)) turnCam(e.movementX * .0026, e.movementY * .0022); });
canvas.addEventListener('wheel', e => { cam.d = clamp(cam.d + e.deltaY * .003, 2.6, 7); }, { passive: true });
function turnCam(x, y) { cam.yaw -= x; cam.pitch = clamp(cam.pitch + y, -.25, 1.1); cam.idle = 0; }
function pause() { if (menu || G.state !== 'play') return; menu = true; freeMouse(); ui.pause(true, { onResume() { ui.pause(false); menu = false; grab(); }, onHelp() { ui.help?.(true); }, onMute: toggleMute }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) pause(); });

function action(a) {
  if (a === 'pause') return pause(); if (!playing()) return;
  if (a === 'vision') { G.vision = !G.vision; ui.vision(G.vision); if (G.vision) sfx.hiss(); return; }
  if (a === 'sneak') { P.sneak = !P.sneak; ui.setSneak?.(P.sneak); return; }
  if (P.lock) return;
  if (a === 'voice') return voice(); if (a === 'talk' || a === 'box') return use(a);
  if (P.box) leaveBox(); if (a === 'leap') return attack('sprang') || jump(); attack(a);
}
function jump() { if (P.pos.y > 0) return; P.vy = 4.3; P.air = 1; const s = P.speed > .5 ? 7.2 : 5; P.vx = Math.sin(P.face) * s; P.vz = Math.cos(P.face) * s; sfx.leap(); }

// E gjør det som er nærmest: prate, dytte eller gjemme seg.
function nearest() {
  if (P.box) return { type: 'out', text: 'Kom ut av esken' };
  if (G.step === 0 && dist(P.pos, mons.position) < 2.6) return { type: 'mons', text: 'Snakk med Mons' };
  if (G.bitten) for (const o of world.pushables) if (dist(P.pos, o) < 1.9) { const v = target(K.dytt.range, o, true); return { type: 'push', o, v, text: v ? `Dytt ${o.label.toLowerCase()} på ${v.info ? v.info.name : 'pendleren'}` : 'Dytt. Vent til noen går forbi' }; }
  for (const b of world.boxes) if (dist(P.pos, b) < 1.5) return { type: 'box', b, text: 'Gjem deg i esken' };
  if (dist(P.pos, pus.position) < 3) return { type: 'pus', text: 'Snakk med Pus' };
  if (G.step > 0 && dist(P.pos, mons.position) < 2.4) return { type: 'purr', text: 'Snakk med Mons' };
  return null;
}
function use(a) {
  const n = nearest(); if (!n) return; if (a === 'box' && n.type !== 'box' && n.type !== 'out') return;
  if (n.type === 'out') leaveBox(); else if (n.type === 'box') { P.box = n.b; P.root.visible = false; P.pos.set(n.b.x, 0, n.b.z); sfx.box(); ears.visible = true; n.b.mesh.add(ears); }
  else if (n.type === 'pus') { sfx.meow(); ui.bubble('pus', HINTS[G.hint++ % HINTS.length], 6); } else if (n.type === 'purr') { sfx.meow(); ui.bubble('mons', any(['Jeg jobber.', 'Du lukter bikkje.', 'Roger er rar. Han stirrer på en søppelkasse.', 'Husk å slikke deg bak ørene.']), 4); }
  else if (n.type === 'push') { if (n.v) kill('dytt', [n.v], { pushable: n.o }); } else if (n.type === 'mons') biteScene();
}
const ears = new THREE.Group(); { const g = new THREE.ConeGeometry(.07, .17, 10), m = new THREE.MeshStandardMaterial({ color: '#1c1719', roughness: 1 }); for (const s of [-1, 1]) { const e = new THREE.Mesh(g, m); e.position.set(s * .15, .78, 0); e.rotation.z = -s * .25; e.castShadow = true; ears.add(e); } }
function leaveBox() { const b = P.box; P.box = null; P.root.visible = true; b.mesh.remove(ears); b.x = P.pos.x; b.z = P.pos.z; P.pos.x += Math.sin(P.face) * .5; P.pos.z += Math.cos(P.face) * .5; sfx.box(); }

// Naomi kan snakke menneskespråk. Hundeeiere elsker å bli snakket til.
function voice() {
  if (G.voice > 0) return; sfx.meow(); let b = null, bd = 15; for (const f of folk) { const d = dist(f.pos, P.pos); if (f.kind === 'owner' && d < bd && f.flee <= 0 && f.lured <= 0) { b = f; bd = d; } }
  if (!b) { const c = folk.find(f => f.kind === 'commuter' && dist(f.pos, P.pos) < 6); ui.bubble('naomi', 'Unnskyld?', 2); if (c) ui.bubble(c.id, any(S.commuterLines), 3.5); G.voice = 2; return; }
  G.voice = 6; b.lure = 5.5; b.lured = 16; b.susp = 0; ui.bubble('naomi', any(['Unnskyld, kan jeg klappe?', 'Så fin hund. Hvem er eieren?', 'Pus, pus, pus. Du der, mener jeg.']), 2.6); ui.bubble(b.id, b.info.lure, 4.5);
}

// ---------- Drap ----------
function target(range, from = P.pos, any_ = false) {
  let b = null, bs = 1e9; for (const f of folk) {
    if (f.kind === 'guard' || f.dead || (f.stun || 0) > 0) continue; const d = dist(f.pos, from); if (d > range) continue; const dx = f.pos.x - P.pos.x, dz = f.pos.z - P.pos.z, dot = (dx * Math.sin(P.face) + dz * Math.cos(P.face)) / (Math.hypot(dx, dz) || 1);
    if (!any_ && dot < -.2 && d > 1.2) continue; if (!any_ && !sees(P.pos, f.pos)) continue; const s = d - dot * 1.2 + (f.kind === 'commuter' ? 6 : 0); if (s < bs) { bs = s; b = f; }
  } return b;
}
function attack(id) {
  const k = K[id]; if (!G.bitten) { ui.toast('Du er ikke farlig ennå. Snakk med Mons.'); return false; }
  if (G.level < k.level) { ui.toast(`${k.name} låses opp på nivå ${k.level}`); return false; } if (G.cd[id] > 0) return id === 'sprang';
  if (id === 'maling') { const v = folk.filter(f => (f.kind === 'owner' || f.kind === 'boss') && !f.dead && !(f.stun > 0) && dist(f.pos, P.pos) < k.range); if (!v.length) { ui.toast('Ingen hundeeiere er nær nok til å høre deg male'); return false; } return kill(id, v); }
  const v = target(k.range); if (!v) { if (id !== 'sprang') ui.toast('Ingen innen rekkevidde'); return false; } return kill(id, [v]);
}
function kill(id, list, opt = {}) {
  const k = K[id]; G.cd[id] = k.cooldown; P.pos.y = 0; P.air = 0; let lock = null;
  for (const v of list) {
    if (v.kind === 'boss' && v.hp > 1) { lock = bossHit(v, id) || lock; continue; }
    v.dead = true; v.root.position.copy(v.pos); if (v.glow) v.root.remove(v.glow); folk = folk.filter(f => f !== v); ui.bubble(v.id, '', 0); const name = v.info?.name || (v.kind === 'boss' ? 'Bikkje-Bjarne' : null);
    const first = name && !G.used.has(id), xp = name ? k.xp + (first ? 15 : 0) + (v.kind === 'boss' ? 100 : 0) : 0;
    const r = kills.start(id, { root: v.root, pos: v.pos, face: v.face }, P, { ...opt,
      onDead(p) {
        G.slow = .22; cam.shake = .8; for (const d of dogs) if (d.owner === v) freeDog(d); for (const g of folk) if (g.kind === 'guard' && dist(g.pos, P.pos) < 15 && sees(g.pos, P.pos) && !P.box) chase(g);
        if (!name) { ui.toast(any(S.wrongKill)); for (const g of folk) if (g.kind === 'guard') chase(g); return; }
        G.kills++; G.used.add(id); ui.killcard(name, v.info?.last || 'Møtet … er … hevet …', k.name + (first ? ' (nytt triks)' : ''), xp); gain(xp);
        if (v.kind === 'owner') { G.spawn = 4; if (G.step === 1) { G.count = Math.min(6, G.count + 1); quest(); if (G.count === 6) later(4, questDone); } if (Math.random() < .6) later(1.6, () => ui.bubble('naomi', any(S.naomiKillLines), 3)); }
        else { ui.boss(null, null); later(4, finale); }
      },
      onDone(h) { shelf(h); } });
    if (!lock || r.lock > lock.dur) lock = { t: 0, dur: r.lock, pose: r.pose };
  }
  P.lock = lock; P.sneak = false; ui.setSneak?.(false); return true;
}
// Hodene havner på Hittegods. De er ikke fornøyde.
function shelf(h) { const i = heads.length % world.lostSlots.length; if (heads.length >= world.lostSlots.length) { const o = heads[i]; scene.remove(o); dropGeo(o); } h.position.copy(world.lostSlots[i]); h.rotation.set(0, world.lostFacing, 0); scene.add(h); if (heads.length < world.lostSlots.length) heads.push(h); else heads[i] = h; }
function gain(x) {
  if (G.level >= 6) return; G.xp += x; while (G.level < 6 && G.xp >= need(G.level)) { G.xp -= need(G.level); G.level++; const u = KILLS.find(k => k.level === G.level), l = G.level; later(.9, () => { sfx.good(); ui.setLevel(l); ui.levelUp(l, u ? { ...u, key: KEYS[u.id] } : null, S.levelLines[l]); }); }
  ui.setXP(G.level, G.level >= 6 ? 0 : G.xp, need(G.level));
}
function freeDog(d) { d.owner = null; d.free = true; d.bark = 0; kills.fx.hearts(d.pos.clone().setY(.7)); if (Math.random() < .5) later(5, () => ui.bubble('naomi', any(S.dogFollowLines), 3.2)); }
function chase(g) { if (g.chase <= 0) { sfx.whistle(); ui.bubble(g.id, any(S.guardLines), 3); } g.chase = 5; g.last = P.pos.clone(); }
function hurt(from) {
  if (P.inv > 0 || G.state !== 'play') return; P.inv = 2.6; G.lives--; ui.setLives(G.lives); ui.damage(); sfx.hurt(); cam.shake = 1; const a = Math.atan2(P.pos.x - from.x, P.pos.z - from.z); P.vx = Math.sin(a) * 6; P.vz = Math.cos(a) * 6; P.vy = 3; P.air = 1;
  if (G.lives <= 0) { G.state = 'over'; freeMouse(); setTimeout(() => ui.gameOver({ onRetry() { G.lives = 9; ui.setLives(9); G.state = 'play'; P.inv = 3; if (P.box) leaveBox(); P.air = P.vy = P.pos.y = 0; P.pos.set(G.step >= 3 ? 0 : world.spots.start.x, 0, G.step >= 3 ? 16 : world.spots.start.z); for (const g of folk) if (g.chase) g.chase = 0; grab(); } }), TEST ? 0 : 700); }
}

// ---------- Oppdraget ----------
function start() {
  startAudio(); ui.fade(true, () => { ui.hideTitle(); G.state = 'play'; frameTitle(); ui.hud(true); look.set(P.pos.x, 1.5, P.pos.z); ui.fade(false); grab(); cam.cine = { pos: [P.pos.x + 1.6, 1.7, P.pos.z - 2.9], at: [P.pos.x + .5, 1.25, P.pos.z + .6] }; cam.k = 1; ui.say(S.intro, { onDone() { cam.cine = null; } }); });
}
function biteScene() {
  P.pos.set(.1, 0, 1.05); P.face = Math.PI; P.speed = 0; cam.yaw = Math.PI; cam.cine = { pos: [2.3, 1.45, 1.5], at: [-.1, 1.0, .15] };
  ui.say(S.bite, { onFx(f) { if (f === 'bite') { sfx.hiss(); sfx.hurt(); ui.damage(); cam.shake = 1.2; G.bitten = true; ui.vision(true); kills.fx.stars(new THREE.Vector3(P.pos.x, 1.6, P.pos.z)); later(1.5, () => ui.vision(G.vision)); } } });
  ui.say(S.afterBite, { onDone() { cam.cine = null; G.step = 1; ui.setLevel(1); quest(); ui.toast(TOUCH ? 'Trykk Snik for å gå stille. Slå til med Sprang.' : 'Snik deg nær med Shift. Slå til med mellomrom.'); } });
}
function questDone() {
  gain(60); ui.say(S.questDone, { onDone() { G.step = 2; quest(); world.gate.open(); world.train.arrive(); sfx.good();
    const b = G.boss = person('boss', cast.boss(), world.spots.boss, { hp: 3, throwT: 2, stun: 0, face: Math.PI, info: null }); b.dogs = cast.bossDogs().map(r => addDog(r, b)); const s = new THREE.Sprite(glowMat); s.scale.set(1.15, 2.3, 1); s.position.y = .98; s.renderOrder = 9; b.root.add(s); b.glow = s; } });
}
function bossScene() { const b = G.boss; G.step = 3; quest(); P.speed = 0; b.face = Math.PI; b.pos.set(world.spots.boss.x, 0, world.spots.boss.z); P.pos.set(0, 0, 22.4); P.face = 0; cam.yaw = 0; cam.cine = { pos: [b.pos.x + 1.9, 1.7, b.pos.z - 4.2], at: [b.pos.x - .2, 1.35, b.pos.z] }; ui.say(S.bossIntro, { onDone() { cam.cine = null; ui.boss('Formann Bikkje-Bjarne', 1); mood.v = 2; } }); }
// Formannen tåler tre angrep. For hvert treff mister han en hund.
function bossHit(b, id) {
  b.hp--; const i = 2 - b.hp, pose = { sprang: 'leap', klor: 'claw', harball: 'cough', garn: 'throw', maling: 'purr' }[id]; b.stun = 4.2; if (id === 'sprang' || id === 'klor') { const a = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z); P.face = a; P.dash = { x: b.pos.x - Math.sin(a) * .8, z: b.pos.z - Math.cos(a) * .8 }; }
  later(.4, () => { const p = b.pos.clone().setY(1.3); kills.fx.shards(p); kills.fx.stars(p.setY(1.9)); kills.fx.sawdust(p, 26); sfx.crash(); cam.shake = 1; G.slow = .3; ui.boss('Formann Bikkje-Bjarne', b.hp / 3); gain(40); const d = dogs.find(x => x.owner === b); if (d) freeDog(d); });
  later(1.1, () => ui.say(S.bossHits[i])); return { t: 0, dur: .75, pose };
}
function finale() {
  mood.v = 1; ui.say(S.bossHits[2], { onDone() { ui.fade(true, () => {
    G.step = 4; quest(); G.state = 'end'; G.next = []; G.vision = false; ui.vision(false);
    // Siste bilde skal være uten hundeeiere.
    for (const f of [...folk]) { ui.bubble(f.id, '', 0); if (f.kind === 'owner') { for (const d of f.dogs) { scene.remove(d.root); dropGeo(d.root); } dogs = dogs.filter(d => d.owner !== f); remove(f); dropGeo(f.root); } } ui.bubble('naomi', '', 0); ui.bubble('roger', '', 0); for (const f of [...folk]) if (f.kind === 'guard') { f.pos.set(24, 0, 14); f.chase = 0; } P.pos.set(.1, 0, 1.5); P.face = 0; P.speed = 0; roger.pos.set(1.9, 0, .4); roger.face = -.25;
    dogs.filter(d => d.free).forEach((d, i, a) => { const u = -1.15 + 2.3 * (i / Math.max(1, a.length - 1)); d.pos.set(Math.sin(u) * 2.7, 0, 1.6 + Math.cos(u) * 2.3); d.face = Math.atan2(P.pos.x - d.pos.x, P.pos.z - d.pos.z); d.stay = true; });
    cam.cine = { pos: [1.5, 2.5, 8], at: [0, .85, 1.3] }; cam.k = 1; ui.fade(false); ui.say(S.ending, { onDone() { freeMouse(); const r = { kills: G.kills, time: G.time }; if (!best || r.time < best.time) { best = r; try { localStorage.setItem('naomi-best', JSON.stringify(r)); } catch { /* går fint uten */ } } ui.end({ time: G.time, kills: G.kills, level: G.level, dogs: dogs.filter(d => d.free).length, lives: G.lives, onAgain: () => location.reload() }); } });
  }); } });
}

// ---------- Naomi beveger seg ----------
function movePlayer(dt, raw) {
  if (P.lock) { const l = P.lock; l.t += dt; if (P.dash) { const k = Math.min(1, dt * 9); P.pos.x += (P.dash.x - P.pos.x) * k; P.pos.z += (P.dash.z - P.pos.z) * k; } if (l.t >= l.dur) { P.lock = P.dash = null; P.speed = 0; push(P.pos, .34); } return; }
  const on = playing(); let x = 0, y = 0; if (on) { x = (down.has('KeyD') || down.has('ArrowRight')) - (down.has('KeyA') || down.has('ArrowLeft')); y = (down.has('KeyW') || down.has('ArrowUp')) - (down.has('KeyS') || down.has('ArrowDown')); if (ui.touch?.active) { x = ui.touch.x; y = -ui.touch.y; } }
  const m = Math.min(1, Math.hypot(x, y)), sn = P.sneak || down.has('ShiftLeft') || down.has('ShiftRight'), max = P.box ? 1.5 : sn ? 2.3 : 5.5; P.isSneak = sn;
  if (P.air) { P.vy -= 13 * dt; P.pos.y += P.vy * dt; P.pos.x += P.vx * dt; P.pos.z += P.vz * dt; if (P.pos.y <= 0) { P.pos.y = 0; P.air = 0; P.speed = 3; sfx.step(); kills.fx.puff(P.pos.clone()); } }
  else {
    P.speed += ((m > .08 ? max * m : 0) - P.speed) * Math.min(1, dt * 11);
    if (m > .08) { const a = cam.yaw - Math.atan2(x, y); P.face = turn(P.face, a, dt * 11); if (cam.idle > 1.2 && !locked && Math.abs(x) > .2) cam.yaw -= x * dt * .9; }
    P.pos.x += Math.sin(P.face) * P.speed * dt; P.pos.z += Math.cos(P.face) * P.speed * dt; const o = P.ph; P.ph += P.speed * dt * (sn ? 3.4 : 2.05); if (P.speed > .4 && Math.floor(o / Math.PI) !== Math.floor(P.ph / Math.PI)) sfx.step(sn);
  }
  push(P.pos, .34); P.mode = P.air ? 'leap' : P.speed < .35 ? (sn ? 'sneak' : 'idle') : sn ? 'sneak' : 'run'; if (P.box) { P.box.mesh.position.set(P.pos.x, 0, P.pos.z); P.box.mesh.rotation.y = P.face; P.box.x = P.pos.x; P.box.z = P.pos.z; }
  if (!trail.length || dist(trail[0], P.pos) > .25) { trail.unshift({ x: P.pos.x, z: P.pos.z }); if (trail.length > 140) trail.pop(); }
}

// ---------- Folk ----------
function go(f, to, sp, dt) { const dx = to.x - f.pos.x, dz = to.z - f.pos.z, d = Math.hypot(dx, dz); if (d < .1) return d; const ox = f.pos.x, oz = f.pos.z; f.face = turn(f.face, Math.atan2(dx, dz), dt * 7); const s = Math.min(d, sp * dt); f.pos.x += dx / d * s; f.pos.z += dz / d * s; push(f.pos, .32); f.ph += sp * dt * 2.3; f.stuck = Math.hypot(f.pos.x - ox, f.pos.z - oz) < s * .3 ? f.stuck + dt : 0; return d; }
function route(f, away) {
  const ws = f.kind === 'boss' ? world.platformWaypoints : world.waypoints, ok = ws.filter(w => dist(w, f.pos) > 2 && hit(f.pos, w, .42) >= 1);
  if (!ok.length) return ws.reduce((a, b) => dist(b, f.pos) < dist(a, f.pos) ? b : a);
  if (!away) return any(ok); return ok.reduce((a, b) => { const q = w => dist(w, P.pos) - dist(w, f.pos) * .25; return q(b) > q(a) ? b : a; });
}
function moveFolk(dt, t) {
  let alert = 0, who = null; const live = playing(), noise = P.box ? (P.speed > .4 ? 1.5 : 0) : P.speed < .4 ? 2.4 : P.isSneak ? 2.1 : 9;
  for (const f of folk) {
    const d = dist(f.pos, P.pos); f.lured -= dt; if (f.stuck > .8) { f.stuck = 0; f.wp = route(f); }
    if (f.kind === 'owner') {
      if (live && G.bitten) { // Hunden hører henne først. Løping høres langt, sniking nesten ikke.
        const hear = d < noise && f.lure <= 0 && f.flee <= 0; f.susp = clamp(f.susp + dt * (hear ? (P.isSneak || P.speed < .4 ? .38 : 1.15) : -.3), 0, 1); for (const g of f.dogs) { g.bark -= dt; if (hear && f.susp > .3 && g.bark <= 0) { g.bark = 1.1; sfx.bark(1.5 - g.size * .5); } }
        if (f.susp > alert && d < 14) { alert = f.susp; who = 'dog'; }
        if (f.susp >= 1) { f.susp = 0; f.flee = 7; f.wp = route(f, true); ui.bubble(f.id, f.info.alarm, 3); let g = null; for (const q of folk) if (q.kind === 'guard' && (!g || dist(q.pos, f.pos) < dist(g.pos, f.pos))) g = q; if (g && dist(g.pos, f.pos) < 22) { g.look = P.pos.clone(); g.wait = 0; } }
      }
      if (f.flee > 0) { f.flee -= dt; f.mode = 'flee'; if (!f.wp || go(f, f.wp, 4.4, dt) < .5) f.wp = route(f, true); continue; }
      if (f.lure > 0) { f.lure -= dt; f.susp = 0; if (d > 1.7) { f.mode = 'walk'; go(f, P.pos, 1.7, dt); } else { f.mode = 'talk'; f.face = turn(f.face, Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), dt * 6); } continue; }
    }
    if (f.kind === 'guard') {
      f.tired -= dt; const vis = !P.box && d < 17 && sees(f.pos, P.pos);
      if (f.chase > 0 && live) { if (vis) { f.last = P.pos.clone(); f.chase = Math.max(f.chase, 3.2); } f.chase -= dt; f.mode = 'run'; const c = clamp(f.chase / 3, .2, 1); if (c > alert || who === 'dog') { alert = c; who = 'guard'; } const e = go(f, f.last, 4.75, dt);
        if (!vis && e < .5) f.chase = Math.min(f.chase, .8); if (d < .95 && vis && P.pos.y < .9 && !P.lock) { hurt(f.pos); f.chase = 0; f.tired = 5; ui.bubble(f.id, any(S.guardLines), 2.5); } if (f.chase <= 0) { f.wp = route(f); if (P.box) ui.bubble(f.id, 'Bare en eske. Den maler.', 3); } continue; }
      if (f.look && live) { f.mode = 'walk'; if (go(f, f.look, 2.8, dt) < 1.5 || f.stuck > .6) f.look = null; continue; }
    }
    if (f.kind === 'boss') {
      f.stun -= dt; const act = live && G.step === 3; if (f.stun > 2.9) { f.mode = 'flee'; f.wp = null; continue; }
      if (f.stun > 0) { if (!f.wp) f.wp = route(f, true); f.mode = 'flee'; if (go(f, f.wp, 5.2, dt) < .5) f.stun = 0; continue; }
      if (!act) { f.mode = G.step >= 3 ? 'talk' : 'idle'; continue; }
      if (d < 3.4 && !f.run) { f.run = 1.6; f.wp = route(f, true); } if (f.run > 0) { f.run -= dt; f.mode = 'run'; if (go(f, f.wp, 3.7, dt) < .5) f.run = 0; } else { f.run = 0; f.mode = 'talk'; f.face = turn(f.face, Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), dt * 5); }
      f.throwT -= dt; if (f.throwT <= 0 && d < 24) { f.throwT = 1.25 + f.hp * .4; throwBall(f); } continue;
    }
    if (f.wait > 0) { f.wait -= dt; f.mode = 'idle'; if (f.kind !== 'owner' && d < 2.5) f.face = turn(f.face, Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z), dt * 3); continue; }
    f.mode = 'walk'; if (!f.wp) f.wp = route(f); if (go(f, f.wp, f.speed, dt) < .4) { f.wp = null; f.wait = Math.random() < .5 ? R(1, 4.5) : 0; }
  }
  ui.setAlert(alert, who); if (G.step !== 3) mood.v = who === 'guard' ? 2 : 1;
}
// Formannen kaster tennisballer. Den røde ringen viser hvor de lander.
function throwBall(b) { const v = 1.05, a = b.pos, tx = P.pos.x + (P.air ? 0 : Math.sin(P.face) * P.speed * .45), tz = P.pos.z + (P.air ? 0 : Math.cos(P.face) * P.speed * .45), m = new THREE.Mesh(ballGeo, ballMat), ring = new THREE.Mesh(ringGeo, ringMat); m.castShadow = true; m.scale.setScalar(1.5); ring.position.set(tx, .03, tz); scene.add(m, ring); balls.push({ m, ring, t: 0, T: v, a: a.clone().setY(1.9), x: tx, z: tz }); sfx.ball(); if (Math.random() < .35) ui.bubble(b.id, any(['Apport!', 'Hent den, pus!', 'Vedtektene paragraf ni!', 'Ordenssak!']), 1.8); }
function moveBalls(dt) { for (const b of [...balls]) { b.t += dt; const k = b.t / b.T; b.m.position.set(b.a.x + (b.x - b.a.x) * k, Math.max(.13, b.a.y * (1 - k) + Math.sin(Math.PI * Math.min(1, k)) * 2.2), b.a.z + (b.z - b.a.z) * k); b.ring.scale.setScalar(1.5 - .5 * Math.min(1, k)); if (k >= 1 && !b.done) { b.done = true; scene.remove(b.ring); kills.fx.puff(new THREE.Vector3(b.x, .1, b.z)); sfx.ball(); if (Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < .85 && P.pos.y < 1 && !P.lock) hurt(b.a); } if (k > 1.6) { scene.remove(b.m); balls.splice(balls.indexOf(b), 1); } } }

function moveDogs(dt) {
  let n = 0; for (const d of dogs) {
    let tx, tz, sp = 0; if (d.stay) { d.mode = 'sit'; continue; }
    if (d.owner) { const o = d.owner, i = o.dogs.indexOf(d), a = o.face + .75 - i * .75; tx = o.pos.x + Math.sin(a) * 1.05; tz = o.pos.z + Math.cos(a) * 1.05; }
    else { const p = trail[Math.min(trail.length - 1, 9 + n * 5)] || P.pos; n++; tx = p.x + Math.sin(n * 2.4) * .35; tz = p.z + Math.cos(n * 2.4) * .35; }
    const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz); if (l > .18) { sp = Math.min(l * 3.4, d.owner ? 5.4 : 6.6); d.pos.x += dx / l * Math.min(l, sp * dt); d.pos.z += dz / l * Math.min(l, sp * dt); push(d.pos, .2); }
    if (sp > .8) d.face = turn(d.face, Math.atan2(dx, dz), dt * 8); else d.face = turn(d.face, Math.atan2(P.pos.x - d.pos.x, P.pos.z - d.pos.z), dt * (d.free || d.bark > 0 ? 4 : 0)); d.ph += sp * dt * 5; d.mode = d.bark > .3 ? 'bark' : sp > 3 ? 'run' : sp > .5 ? 'walk' : d.free ? 'sit' : 'idle';
  }
  // Roger rusler etter. Han har ingen oppgaver.
  const h = trail[Math.min(trail.length - 1, 7)] || roger.pos, p = { x: h.x + Math.cos(P.face) * -1.5, z: h.z + Math.sin(P.face) * 1.5 }, l = dist(p, roger.pos); if (l > 1.1 && G.state === 'play') { const s = clamp(l * 1.5, 1, 5.3); go(roger, p, s, dt); roger.mode = s > 3 ? 'run' : 'walk'; } else roger.mode = 'idle';
}

// ---------- Stopmotion: alt som er dukke flyttes bare tolv ganger i sekundet ----------
const _q = new THREE.Vector3(), _w = new THREE.Vector3(), _o = new THREE.Object3D(); let lastTick = -1;
function animate(t, tick) {
  const talk = ui.talker(); P.root.position.copy(P.pos); P.root.rotation.y = P.face; if (P.lock) kills.poseNaomi(P.root, P.lock.pose, clamp(P.lock.t / P.lock.dur, 0, 1), tick / 12); P.root.visible = !P.box && !(P.inv > 0 && P.inv < 2.4 && tick % 2);
  if (tick === lastTick) return; lastTick = tick; const q = tick / 12;
  if (!P.lock) posePerson(P.root, talk === 'Naomi' ? 'talk' : P.mode, q, P.ph, talk === 'Naomi' ? 1 : 0);
  for (const f of folk) { if (f.dead) continue; f.root.position.copy(f.pos); f.root.rotation.y = f.face; if (dist(f.pos, camera.position) < 34) posePerson(f.root, f.mode, q + f.ph * .01, f.ph, f.mode === 'talk' && (f.kind !== 'boss' || talk === 'Formannen' || G.step === 3) ? 1 : 0); if (f.glow) f.glow.visible = G.vision; }
  roger.root.position.copy(roger.pos); roger.root.rotation.y = roger.face; posePerson(roger.root, roger.mode, q * .6, roger.ph); if (roger.mode === 'idle') { roger.root.torso.rotation.x = .13; roger.root.head.rotation.x = .1; }
  for (const d of dogs) { d.root.position.copy(d.pos); d.root.rotation.y = d.face; if (dist(d.pos, camera.position) < 34) poseBeast(d.root, d.mode, q + d.size, d.ph); }
  poseBeast(mons, 'sit', q, 0); poseBeast(pus, 'sit', q + 3, 0); if (talk === 'Mons') mons.head.jaw.rotation.x = .35 * Math.abs(Math.sin(q * 12)); if (talk === 'Pus') pus.head.jaw.rotation.x = .35 * Math.abs(Math.sin(q * 12));
  heads.forEach((h, i) => { if (h.jaw) h.jaw.rotation.x = Math.sin(q * 1.3 + i * 2) > .5 ? Math.abs(Math.sin(q * 11)) * .35 : 0; h.rotation.z = Math.sin(q + i) * .05; });
  let n = 0; for (const d of dogs) if (d.owner) { d.owner.root.updateMatrixWorld(true); d.root.updateMatrixWorld(true); d.owner.root.foreL.localToWorld(_q.set(0, -.25, 0)); d.root.neck.localToWorld(_w.set(0, .05, 0)); let px = _q.x, py = _q.y, pz = _q.z; const len = _q.distanceTo(_w); for (let i = 1; i <= 8 && n < 110; i++) { const k = i / 8, x = _q.x + (_w.x - _q.x) * k, y = _q.y + (_w.y - _q.y) * k - Math.sin(k * Math.PI) * Math.max(0, 1.5 - len) * .35, z = _q.z + (_w.z - _q.z) * k; _o.position.set((x + px) / 2, (y + py) / 2, (z + pz) / 2); _o.lookAt(x, y, z); _o.scale.set(1, 1, Math.hypot(x - px, y - py, z - pz)); _o.updateMatrix(); leash.setMatrixAt(n++, _o.matrix); px = x; py = y; pz = z; } }
  leash.count = n; leash.instanceMatrix.needsUpdate = true;
}
const spotFor = id => { if (id === 'naomi') return [P.pos, P.box ? 1.1 : 2.05]; if (id === 'roger') return [roger.pos, 2.15]; if (id === 'mons') return [mons.position, .8]; if (id === 'pus') return [pus.position, .8]; if (id.startsWith('head')) { const h = heads[+id.slice(4)]; return h && [h.position, .5]; } const f = folk.find(x => x.id === id); return f && [f.pos, f.kind === 'boss' ? 2.4 : 2.05]; };
function bubbles() { ui.placeBubbles(id => { const s = spotFor(id); if (!s) return null; _q.copy(s[0]); _q.y += s[1]; const d = _q.distanceTo(camera.position); _q.project(camera); return { x: (_q.x + 1) / 2 * innerWidth, y: (1 - _q.y) / 2 * innerHeight, visible: _q.z < 1 && d < 26 && Math.abs(_q.x) < 1.1 }; }); }

// ---------- Hovedløkka ----------
let time = 0, targetNow = null;
function step(dt) {
  const run = !menu && G.state !== 'over'; time += dt; const l = ui.lookDelta?.(); if (l && playing()) turnCam(l.dx * .0055, l.dy * .0045); cam.idle += dt;
  if (run) {
    G.slow += (1 - G.slow) * Math.min(1, dt * 1.7); const g = dt * G.slow; if (playing()) G.time += dt;
    P.inv -= dt; G.voice -= dt; for (const k in G.cd) { G.cd[k] = Math.max(0, G.cd[k] - dt); ui.setCooldown(k, G.cd[k] / K[k].cooldown); if (!G.cd[k]) delete G.cd[k]; }
    if (!ui.isTalking() || G.state === 'end') for (const n of [...G.next]) if ((n.t -= dt) <= 0) { G.next.splice(G.next.indexOf(n), 1); n.f(); }
    movePlayer(g); const talk = ui.isTalking(); if (!talk || G.state === 'end' || G.step < 3) moveFolk(talk ? g * .6 : g, time); if (!talk) moveBalls(g); moveDogs(g); kills.update(g, Math.floor(time * 12) / 12);
    if (G.step === 2 && P.pos.z > 21.4 && playing() && !P.lock) bossScene();
    if ((G.spawn -= dt) < 0 && G.state === 'play') { G.spawn = 6; if (folk.filter(f => f.kind === 'owner').length < 5) spawnOwner(); }
    if (playing() && (G.chat -= dt) < 0) { G.chat = R(5, 10); const near = folk.filter(f => f.kind === 'commuter' && dist(f.pos, P.pos) < 9); if (heads.length && P.pos.x > 18 && Math.abs(P.pos.z - 4) < 9) ui.bubble('head' + Math.floor(Math.random() * heads.length), any(S.lostLines), 4); else if (Math.random() < .5) ui.bubble('roger', any(S.rogerLines), 3); else if (near.length) ui.bubble(any(near).id, any(S.commuterLines), 3.5); }
    if (playing() && !P.lock) { const n = nearest(); ui.setPrompt(n ? n.text : null); targetNow = G.bitten ? target(Math.max(...KILLS.filter(k => k.level <= G.level && k.id !== 'dytt' && k.id !== 'maling').map(k => k.range))) : null; } else { ui.setPrompt(null); targetNow = null; }
    ui.setTarget(targetNow ? (targetNow.info?.name || (targetNow.kind === 'boss' ? 'Bikkje-Bjarne' : 'Pendler uten hund')) : null, targetNow ? (targetNow.info?.title || (targetNow.kind === 'boss' ? 'Formann på livstid' : 'Fredet')) : '');
  }
  world.update(dt, time); world.follow(P.pos); animate(time, Math.floor(time * 12)); placeCamera(dt, time); fill.position.copy(camera.position); fill.position.y += .7; fill.intensity = G.state === 'title' ? 5 : 9; camera.updateMatrixWorld(); bubbles();
}
function draw() { film.uniforms.s.value = Math.floor(time * 12) % 97; film.uniforms.blur.value = G.state === 'title' ? .5 : 1; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(qs, qc); }

// Går det tregt, senkes oppløsningen gradvis i stedet for at spillet hakker.
let last = 0, slowN = 0, frames = 0;
function frame(now) { requestAnimationFrame(frame); const d = (now - last) / 1000; last = now; if (document.hidden) return; step(clamp(d, .001, .05)); draw(); if (++frames > 60 && d < .5) { slowN = clamp(slowN + (d > .027 ? 1 : -.5), 0, 50); if (slowN >= 50 && quality > .5) { quality -= .17; slowN = 0; frames = 0; if (quality < .7) world.lights.sun.shadow.mapSize.set(1024, 1024), world.lights.sun.shadow.map?.dispose(), world.lights.sun.shadow.map = null; resize(); } } }

reset(); addEventListener('resize', resize); resize(); ui.title({ onStart: start, best }); document.getElementById('load').remove();
if (TEST) window.__spill = { step(dt, n = 1) { for (let i = 0; i < n; i++) step(dt); }, draw, get G() { return G; }, P, get folk() { return folk; }, get dogs() { return dogs; }, get heads() { return heads; }, get balls() { return balls; }, world, ui, action, down, cam, kill, start, renderer, roger, gain, hurt };
else requestAnimationFrame(frame);
