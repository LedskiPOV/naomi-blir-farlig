// Kulissen: Oslo S en desemberkveld, bygd som et miniatyrsett av malt tre, gips, filt og messing.
// Alt som står stille bakes sammen per materiale og sone, så mobilen slipper unna med få tegnekall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Egen tilfeldighet, så settet blir likt hver gang uansett hva dukkeverkstedet gjør.
let seed = 4711;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const pick = a => a[Math.floor(rnd() * a.length)];
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// ---------- Teksturer ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

// Åretegning i tre. Lys grunn, fordi fargen ligger i hjørnepunktene.
function grain(g, x, y, w, h, base) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = grey(base); g.fillRect(x, y, w, h);
  const kx = x + rnd(.2, .8) * w, ky = y + rnd(.3, .7) * h;
  for (let i = 0; i < h / 2.6; i++) {
    const yy = y + rnd(0, h), v = base + rnd(-62, 22); g.strokeStyle = grey(v, rnd(.15, .5)); g.lineWidth = rnd(.6, 2.6); g.beginPath();
    for (let q = 0; q <= w; q += 16) { const d = (yy - ky) / 26, b = Math.exp(-(((x + q - kx) / 46) ** 2)) * 12 * Math.sign(d) * Math.exp(-Math.abs(d)); g.lineTo(x + q, yy + b + Math.sin(q * .012 + i) * 2); }
    g.stroke();
  }
  g.fillStyle = grey(base - 80, .5); g.beginPath(); g.ellipse(kx, ky, 9, 5, 0, 0, 7); g.fill(); g.restore();
}
const T = {};
function makeTextures() {
  T.wood = canvasTex(512, 256, (g, w, h) => grain(g, 0, 0, w, h, 226));
  T.plank = canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 6; i++) { const y = i * h / 6; grain(g, 0, y, w, h / 6, rnd(196, 236)); g.fillStyle = grey(50, .85); g.fillRect(0, y, w, 3.5); g.fillStyle = grey(255, .25); g.fillRect(0, y + 4, w, 2); const j = rnd(.1, .9) * w; g.fillStyle = grey(60, .8); g.fillRect(j, y, 3, h / 6); for (const s of [-9, 11]) for (const q of [.28, .72]) { g.beginPath(); g.arc(j + s, y + q * h / 6, 2.2, 0, 7); g.fill(); } }
  });
  T.plaster = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = grey(224); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = grey(rnd(180, 255), .16); g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(5, 34), rnd(3, 11), rnd(-.7, .7), 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = grey(120, .35); g.lineWidth = 1; g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo(x += rnd(-14, 14), y += rnd(4, 17)); g.stroke(); }
  });
  T.felt = canvasTex(256, 256, (g, w) => {
    g.fillStyle = grey(212); g.fillRect(0, 0, w, w);
    for (let i = 0; i < 5200; i++) { g.strokeStyle = grey(rnd(140, 255), .4); g.lineWidth = rnd(.6, 1.7); const x = rnd(0, w), y = rnd(0, w), a = rnd(0, 6.28), l = rnd(4, 13); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
  // Steingulv: håndmalte fliser i krem og rust, 8 x 8 meter per gjentakelse.
  T.floor = canvasTex(1024, 1024, (g, w) => {
    const n = 8, s = w / n; g.fillStyle = '#4b3a2e'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = rnd(.86, 1.1), c = (i + j) % 2 ? [204, 180, 138] : [158, 112, 76]; g.fillStyle = `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`;
      const o = () => rnd(1.5, 4.5); g.beginPath(); g.moveTo(i * s + o(), j * s + o()); g.lineTo(i * s + s - o(), j * s + o()); g.lineTo(i * s + s - o(), j * s + s - o()); g.lineTo(i * s + o(), j * s + s - o()); g.fill();
      for (let q = 0; q < 26; q++) { g.fillStyle = rnd() < .5 ? 'rgba(255,240,210,.09)' : 'rgba(40,20,10,.1)'; g.beginPath(); g.ellipse(i * s + rnd(8, s - 8), j * s + rnd(8, s - 8), rnd(3, 24), rnd(2, 7), rnd(0, 3), 0, 7); g.fill(); }
      if (rnd() < .2) { g.strokeStyle = 'rgba(40,24,16,.6)'; g.lineWidth = 1.5; g.beginPath(); let x = i * s + rnd(10, s - 10), y = j * s + 4; g.moveTo(x, y); while (y < j * s + s - 10) g.lineTo(x += rnd(-10, 10), y += 16); g.stroke(); }
    }
  });
  // Rimfrost i kantene av rutene.
  T.frost = canvasTex(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w * .45, w * .25, w / 2, w * .5, w * .72); r.addColorStop(0, 'rgba(120,160,230,.05)'); r.addColorStop(1, 'rgba(214,230,255,.75)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(235,244,255,.5)'; for (let i = 0; i < 170; i++) { const a = rnd(0, 6.28); let x = w / 2 + Math.cos(a) * w * .6, y = w / 2 + Math.sin(a) * w * .6; x = clamp(x, 0, w); y = clamp(y, 0, w); g.lineWidth = rnd(.5, 1.6); g.beginPath(); g.moveTo(x, y); const b = a + PI + rnd(-.8, .8), l = rnd(8, 52); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); }
  });
  T.flake = canvasTex(32, 32, g => { const r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, '#fff'); r.addColorStop(.5, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  T.sky = canvasTex(2048, 700, paintOslo);
}

// Det malte bakteppet: blåtime over Oslo med åser, rådhustårn, domkirke og snø på takene.
function paintOslo(g, w, h) {
  const r = g.createLinearGradient(0, 0, 0, h); [[0, '#0d1838'], [.35, '#1d3568'], [.58, '#46619a'], [.7, '#9a86a4'], [.76, '#d79a7c'], [1, '#8a93b8']].forEach(s => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? 'rgba(150,175,230,.05)' : 'rgba(8,14,46,.07)'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h * .7), rnd(20, 130), rnd(3, 12), rnd(-.12, .12), 0, 7); g.fill(); }
  for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,244,214,${rnd(.3, .95)})`; g.beginPath(); g.arc(rnd(0, w), rnd(0, h * .42), rnd(.7, 2), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,240,205,.16)'; g.beginPath(); g.arc(1490, 170, 66, 0, 7); g.fill(); g.fillStyle = '#f6e7bd'; g.beginPath(); g.arc(1490, 170, 38, 0, 7); g.fill(); g.fillStyle = '#1b2f5f'; g.beginPath(); g.arc(1473, 160, 34, 0, 7); g.fill();
  const hill = (y0, amp, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 - amp * (Math.sin(x / w * 6.283 * k) * .6 + Math.sin(x / w * 6.283 * (k * 2 + 1) + 2) * .4)); g.lineTo(w, h); g.fill(); };
  hill(h * .64, 46, '#3d5288', 2); hill(h * .69, 30, '#2c3f72', 3);
  for (let i = 0; i < 190; i++) { g.fillStyle = `rgba(255,${rnd(170, 220) | 0},110,${rnd(.4, .95)})`; g.fillRect(rnd(0, w), h * rnd(.63, .73), 2.4, 2.4); }
  // Hoppbakken i åsen
  g.strokeStyle = '#dfe6f6'; g.lineWidth = 5; g.beginPath(); g.moveTo(276, h * .5); g.quadraticCurveTo(300, h * .61, 372, h * .625); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(282, h * .52); g.lineTo(290, h * .64); g.stroke();
  const house = (x, y, bw, bh, col, lit = .5) => {
    g.fillStyle = col; g.fillRect(x, y - bh, bw, h - y + bh); g.fillStyle = '#d5def2'; const t = bh * rnd(.18, .34);
    g.beginPath(); g.moveTo(x - 4, y - bh + 2); g.lineTo(x + bw * .5, y - bh - t); g.lineTo(x + bw + 4, y - bh + 2); g.fill();
    g.fillStyle = 'rgba(24,34,78,.35)'; g.beginPath(); g.moveTo(x + bw * .5, y - bh - t); g.lineTo(x + bw + 4, y - bh + 2); g.lineTo(x + bw * .62, y - bh + 2); g.fill();
    for (let a = x + 8; a < x + bw - 12; a += 17) for (let b = y - bh + 12; b < h * .93; b += 23) { g.fillStyle = rnd() < lit ? pick(['#ffcf70', '#ffb84e', '#ffe2a0']) : '#131c3e'; g.fillRect(a + rnd(-1, 1), b + rnd(-1, 1), 8, 12); }
  };
  for (let x = -10; x < w - 40;) { const bw = rnd(44, 92); house(x, h * .8, bw, rnd(34, 84), pick(['#33406f', '#3d3a66', '#2b3a66', '#4a3c5e'])); x += bw + rnd(-2, 6); }
  // Rådhuset og domkirken
  for (const x of [640, 742]) { g.fillStyle = '#5b3440'; g.fillRect(x, h * .5, 62, h * .5); g.fillStyle = '#d5def2'; g.fillRect(x - 3, h * .495, 68, 8); for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) { g.fillStyle = rnd() < .45 ? '#ffcb68' : '#25183a'; g.fillRect(x + 10 + a * 17, h * .53 + b * 23, 8, 12); } }
  g.fillStyle = '#5b3440'; g.fillRect(690, h * .69, 70, h * .3); g.fillStyle = '#f7e6b8'; g.beginPath(); g.arc(773, h * .535, 15, 0, 7); g.fill();
  g.fillStyle = '#6a4244'; g.fillRect(1180, h * .58, 56, h * .4); g.fillStyle = '#3f7a72'; g.beginPath(); g.moveTo(1176, h * .58); g.quadraticCurveTo(1192, h * .5, 1202, h * .47); g.lineTo(1208, h * .36); g.lineTo(1214, h * .47); g.quadraticCurveTo(1224, h * .5, 1240, h * .58); g.fill(); g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(1208, h * .63, 14, 0, 7); g.fill();
  for (let x = -20; x < w - 60;) { const bw = rnd(80, 150); if (x > 1640 && x < 1700) { // Operaens hvite skråtak
      g.fillStyle = '#e4ebf8'; g.beginPath(); g.moveTo(x, h * .9); g.lineTo(x + 230, h * .72); g.lineTo(x + 250, h * .9); g.fill(); g.fillStyle = '#ffd98c'; g.fillRect(x + 130, h * .79, 92, 40); g.fillStyle = '#c3cfe8'; g.beginPath(); g.moveTo(x + 90, h * .77); g.lineTo(x + 240, h * .77); g.lineTo(x + 240, h * .79); g.lineTo(x + 90, h * .79); g.fill(); x += 262; continue; }
    house(x, h * .88, bw, rnd(50, 118), pick(['#7a3a35', '#8a6a3a', '#35566a', '#5a4468', '#6e4a3c']), .6); x += bw + rnd(0, 10); }
  g.fillStyle = '#b9c6e6'; g.fillRect(0, h * .93, w, h * .07); for (let i = 0; i < 60; i++) { g.fillStyle = '#dfe8fa'; g.beginPath(); g.ellipse(rnd(0, w), h * .935, rnd(20, 70), rnd(4, 11), 0, 0, 7); g.fill(); }
}

// ---------- Trykksaker: ett felles ark med skilt, plakater, aviser og urskiver ----------
const ARK = 2048; let at = null;
function tile(name, w, h, draw) {
  if (at.x + w > ARK) { at.x = 0; at.y += at.h + 4; at.h = 0; }
  if (at.y + h > ARK) console.warn('Trykkarket er fullt:', name);
  const g = at.g; g.save(); g.translate(at.x, at.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
  at.uv[name] = [(at.x + 1) / ARK, 1 - (at.y + h - 1) / ARK, (at.x + w - 1) / ARK, 1 - (at.y + 1) / ARK]; at.x += w + 4; at.h = Math.max(at.h, h);
}
// Bokstavene males én og én, litt skjevt, som et håndmalt skilt.
function letters(g, txt, x, y, size, col, o = {}) {
  g.font = `${o.w || 'bold'} ${size}px ${o.f || 'Georgia, "DejaVu Serif", "Liberation Serif", serif'}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  const sp = o.sp || 0, ws = [...txt].map(c => g.measureText(c).width + sp), tot = ws.reduce((a, b) => a + b, 0); let k = 1; if (o.max && tot > o.max) k = o.max / tot;
  let cx = o.left ? x : x - tot * k / 2;
  [...txt].forEach((c, i) => { g.save(); g.translate(cx + ws[i] * k / 2, y + rnd(-1, 1) * size * (o.wob ?? .03)); g.rotate(rnd(-1, 1) * (o.wob ?? .03)); g.scale(k, 1); if (o.sh) { g.fillStyle = o.sh; g.fillText(c, size * .05, size * .06); } g.fillStyle = col; g.fillText(c, 0, 0); g.restore(); cx += ws[i] * k; });
}
// Rosemaling: C-svinger og blomster.
function rose(g, x, y, s, m = 1, cols = ['#e9c46a', '#c8442c', '#f1e3c4']) {
  g.save(); g.translate(x, y); g.scale(s * m, s); g.lineCap = 'round';
  for (const [a, c, lw] of [[0, cols[0], 7], [1, cols[2], 3]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(22, -34, 66, -30, 62, -2); g.bezierCurveTo(58, 16, 36, 12, 40, -2); g.moveTo(8, 2 + a * 2); g.bezierCurveTo(30, 34, 74, 30, 92, 4); g.stroke(); }
  for (const [px, py, r] of [[0, 0, 11], [66, 14, 7]]) { g.fillStyle = cols[1]; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(px + Math.cos(i) * r * .8, py + Math.sin(i) * r * .8, r * .55, 0, 7); g.fill(); } g.fillStyle = cols[2]; g.beginPath(); g.arc(px, py, r * .45, 0, 7); g.fill(); }
  g.restore();
}
function brush(g, w, h, col, k = 1) { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 80 * k; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,240,210,.05)' : 'rgba(20,8,0,.07)'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(20, w * .3), rnd(2, 7), rnd(-.05, .05), 0, 7); g.fill(); } }
function makePrints() {
  const c = document.createElement('canvas'); c.width = c.height = ARK; at = { g: c.getContext('2d'), x: 0, y: 0, h: 0, uv: {} };
  at.g.fillStyle = '#c9a877'; at.g.fillRect(0, 0, ARK, ARK);
  const shop = (n, bg, fg, sh) => tile(n, 1020, 132, (g, w, h) => { brush(g, w, h, bg, 2); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18); rose(g, 40, h / 2, .95); rose(g, w - 40, h / 2, .95, -1); letters(g, n, w / 2, h / 2 + 4, 94, fg, { sp: 16, sh, max: 730 }); });
  shop('KIOSK', '#1f4d4a', '#f6dc9a', '#0a1f1e'); shop('PØLSER', '#a3301f', '#fbe7b4', '#3d0c06'); shop('BLOMSTER', '#3c5a2c', '#f9e6c0', '#14240c'); shop('HITTEGODS', '#5a3a6a', '#f8dd96', '#20102a');
  tile('frise', 1020, 72, (g, w, h) => { brush(g, w, h, '#27504a', 2); for (let i = 0; i < 6; i++) { rose(g, 88 + i * 170, h / 2, .74, 1); rose(g, 82 + i * 170, h / 2, .74, -1); } g.fillStyle = '#d9a441'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); });
  const dirs = (n, txt, bg, arrow, w = 500) => tile(n, w, 88, (g, W, h) => { brush(g, W, h, bg); g.strokeStyle = '#f3dfae'; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, h - 12); letters(g, txt, W / 2 + (arrow ? 26 : 0), h / 2 + 3, 50, '#f8e8c0', { sp: 4, max: W - 130 }); if (arrow) { g.save(); g.translate(48, h / 2); g.rotate(-PI / 2); g.fillStyle = '#f0b63c'; g.beginPath(); g.moveTo(0, -26); g.lineTo(22, 4); g.lineTo(8, 4); g.lineTo(8, 26); g.lineTo(-8, 26); g.lineTo(-8, 4); g.lineTo(-22, 4); g.fill(); g.restore(); } });
  dirs('togene', 'TIL TOGENE', '#22365e', 'v'); dirs('byen', 'UTGANG BYEN', '#6a2a1e', 'v'); dirs('spor3', 'SPOR 3', '#22365e', '', 300); dirs('spor4', 'SPOR 4', '#22365e', '', 300); dirs('kaffe', 'KAFFE & BOLLER', '#6b3b1d', '');
  dirs('stengt', 'STENGT TIL TOGET KOMMER', '#8c2a1a', ''); dirs('oslo', 'OSLO S', '#1c2f57', '', 400); dirs('foto', 'FOTOAUTOMAT', '#7a2430', '', 460);
  // Reiseplakater med egne motiver
  const poster = (n, sky, txt, draw) => tile(n, 250, 350, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, sky[0]); r.addColorStop(1, sky[1]); g.fillStyle = r; g.fillRect(0, 0, w, h); draw(g, w, h); g.fillStyle = '#f2e4c2'; g.fillRect(0, h - 58, w, 58); letters(g, txt, w / 2, h - 29, 34, '#4a1f16', { max: w - 24, sp: 2 }); g.strokeStyle = '#f2e4c2'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); });
  const tri = (g, x, y, s, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * k); g.lineTo(x + s, y); g.fill(); };
  poster('p1', ['#f0b25a', '#c9562f'], 'BERGEN', (g, w, h) => { tri(g, 60, 230, 110, 1.3, '#4b5a5e'); tri(g, 180, 230, 130, 1.1, '#34474f'); for (let i = 0; i < 6; i++) { const c = ['#b8371f', '#e8b04a', '#f1e0ba'][i % 3]; g.fillStyle = c; g.fillRect(12 + i * 38, 200, 36, 60); tri(g, 30 + i * 38, 200, 20, 1.1, c); g.fillStyle = '#3a1c14'; for (let q = 0; q < 4; q++) g.fillRect(20 + i * 38 + (q % 2) * 13, 208 + (q >> 1) * 20, 7, 11); } g.fillStyle = '#27506a'; g.fillRect(0, 260, w, 60); });
  poster('p2', ['#16305c', '#6c9ac0'], 'FINSE 1222', (g, w, h) => { tri(g, 90, 292, 130, 1.5, '#e8f0fa'); tri(g, 200, 292, 110, 1.2, '#b9cde6'); g.fillStyle = '#b32a1c'; g.fillRect(30, 250, 150, 30); g.fillStyle = '#ffd98a'; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 23, 256, 14, 12); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) g.fillRect(rnd(0, w), rnd(0, 280), 3, 3); });
  poster('p3', ['#3c7a72', '#e6cf8c'], 'LOFOTEN', (g, w, h) => { tri(g, 70, 240, 90, 1.9, '#2c3f4c'); tri(g, 170, 240, 100, 1.6, '#3b5464'); g.fillStyle = '#1e5a70'; g.fillRect(0, 240, w, 60); g.fillStyle = '#c2381f'; g.fillRect(100, 218, 46, 26); tri(g, 123, 218, 28, .6, '#f3ead2'); g.fillStyle = '#f7d07a'; g.beginPath(); g.arc(190, 70, 28, 0, 7); g.fill(); });
  poster('p4', ['#e7d3a0', '#d98a3a'], 'MJØSA RUNDT', (g, w, h) => { g.fillStyle = '#2f6d7c'; g.beginPath(); g.ellipse(125, 250, 150, 60, 0, 0, 7); g.fill(); g.fillStyle = '#f5ecd6'; g.fillRect(50, 214, 140, 24); g.fillRect(74, 192, 90, 22); g.fillStyle = '#1a1412'; g.fillRect(112, 146, 16, 48); g.fillStyle = '#b7331f'; g.fillRect(112, 152, 16, 12); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(132 + i * 18, 132 - i * 13, 12 + i * 4, 0, 7); g.fill(); } });
  poster('p5', ['#54263a', '#c65a3e'], 'KATTENS NATT', (g, w, h) => { g.fillStyle = '#f7dc92'; g.beginPath(); g.arc(125, 130, 74, 0, 7); g.fill(); g.fillStyle = '#160f16'; g.beginPath(); g.ellipse(125, 226, 44, 66, 0, 0, 7); g.fill(); g.beginPath(); g.arc(125, 146, 34, 0, 7); g.fill(); tri(g, 104, 130, 15, 2.3, '#160f16'); tri(g, 146, 130, 15, 2.3, '#160f16'); g.fillStyle = '#e8d23c'; g.beginPath(); g.ellipse(112, 146, 8, 5, .2, 0, 7); g.ellipse(139, 146, 8, 5, -.2, 0, 7); g.fill(); g.strokeStyle = '#160f16'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(160, 274); g.bezierCurveTo(230, 270, 176, 210, 214, 190); g.stroke(); });
  poster('p6', ['#dfe7ee', '#8fb2c8'], 'GOD JUL', (g, w, h) => { for (let i = 0; i < 3; i++) tri(g, 125, 160 + i * 56, 46 + i * 22, 1.35, '#24563a'); g.fillStyle = '#c2331f'; for (let i = 0; i < 13; i++) { g.beginPath(); g.arc(125 + rnd(-1, 1) * (12 + i * 5), 128 + i * 12, 7, 0, 7); g.fill(); } g.fillStyle = '#f0b83c'; g.beginPath(); g.arc(125, 98, 13, 0, 7); g.fill(); });
  // Aviser, blader og oppslag
  const avis = (n, head, bg, line, pic) => tile(n, 150, 204, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); letters(g, head, w / 2, 24, 25, '#1b1512', { max: w - 14, wob: .01 }); g.fillStyle = '#2a201a'; g.fillRect(8, 42, w - 16, 2); letters(g, line, w / 2, 60, 21, '#8e1f14', { max: w - 14, wob: .01 }); g.fillStyle = pic; g.fillRect(10, 78, w - 20, 62); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(w / 2, 112, 18, 0, 7); g.fill(); tri(g, w / 2 - 11, 104, 8, 2, 'rgba(0,0,0,.55)'); tri(g, w / 2 + 11, 104, 8, 2, 'rgba(0,0,0,.55)'); g.fillStyle = 'rgba(30,22,18,.5)'; for (let i = 0; i < 6; i++) { g.fillRect(10, 150 + i * 8, 60, 3); g.fillRect(80, 150 + i * 8, rnd(40, 60), 3); } });
  avis('a1', 'NATTPOSTEN', '#efe6d0', 'KATT PÅ RØMMEN?', '#c98a4a'); avis('a2', 'TOGTIDENDE', '#e9dcc0', 'NY FORSINKELSE', '#6c8aa0'); avis('a3', 'Strikk & Drikk', '#d8a0a0', '24 LUER', '#e8d080'); avis('a4', 'Fisk i dag', '#a9cbd0', 'LUTEFISK NÅ!', '#e0b070');
  tile('meny', 420, 300, (g, w, h) => { brush(g, w, h, '#1d2420'); g.strokeStyle = '#a8703a'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); letters(g, 'I KVELD', w / 2, 42, 40, '#f4d98c'); [['Grillpølse', '39'], ['Wiener i lompe', '42'], ['Juletallerken', '149'], ['Rekesalat', '12'], ['Ekstra lompe', '6']].forEach(([a, b], i) => { letters(g, a, 34, 92 + i * 40, 29, '#efe8d6', { left: 1, w: 'normal' }); letters(g, b + ',-', 335, 92 + i * 40, 29, '#f0b65a', { left: 1, w: 'normal' }); }); });
  tile('kaffemeny', 300, 300, (g, w, h) => { brush(g, w, h, '#2b1c14'); g.strokeStyle = '#c99a4a'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); letters(g, 'KAFFE', w / 2, 44, 44, '#f4d98c'); ['Svart  32', 'Med melk  38', 'Kakao  41', 'Skolebolle  35', 'Fløteskål  9'].forEach((s, i) => letters(g, s, w / 2, 100 + i * 40, 28, '#f0e4cc', { w: 'normal' })); });
  tile('ur', 300, 300, (g, w) => { g.fillStyle = '#c69a45'; g.fillRect(0, 0, w, w); g.fillStyle = '#f7ecd0'; g.beginPath(); g.arc(150, 150, 143, 0, 7); g.fill(); for (let i = 0; i < 60; i++) { g.save(); g.translate(150, 150); g.rotate(i * PI / 30); g.fillStyle = '#1d1512'; g.fillRect(i % 5 ? -1.5 : -4, -137, i % 5 ? 3 : 8, i % 5 ? 9 : 20); g.restore(); } for (let i = 1; i < 13; i++) letters(g, '' + i, 150 + Math.sin(i * PI / 6) * 97, 150 - Math.cos(i * PI / 6) * 97, 33, '#1d1512', { wob: .02 }); letters(g, 'OSLO S', 150, 196, 17, '#8e2a1a'); });
  tile('billett', 220, 340, (g, w, h) => { brush(g, w, h, '#e6d3a4'); g.fillStyle = '#22365e'; g.fillRect(0, 0, w, 62); letters(g, 'BILLETTER', w / 2, 33, 32, '#f8e8c0', { max: w - 20 }); g.fillStyle = '#10261f'; g.fillRect(20, 78, w - 40, 104); letters(g, 'Hvor skal du?', w / 2, 104, 21, '#9fe0a4', { wob: .01, max: 165 }); ['Bergen', 'Hamar', 'Hjem'].forEach((s, i) => letters(g, '› ' + s, 40, 130 + i * 19, 16, '#9fe0a4', { left: 1, wob: .01, w: 'normal' })); for (let i = 0; i < 12; i++) { g.fillStyle = i === 11 ? '#3b8a46' : i === 9 ? '#b8321f' : '#8a7a5c'; g.beginPath(); g.arc(44 + (i % 3) * 30, 204 + (i / 3 | 0) * 26, 10, 0, 7); g.fill(); } g.fillStyle = '#1c1512'; g.fillRect(140, 204, 58, 9); g.fillRect(140, 240, 58, 9); g.fillRect(40, 312, 140, 18); });
  tile('kart', 400, 300, (g, w, h) => { brush(g, w, h, '#e9dcb8'); [['#b8321f', [[30, 60], [150, 80], [220, 150], [370, 170]]], ['#22507a', [[60, 260], [160, 200], [220, 150], [260, 60], [350, 40]]], ['#3f7a3c', [[40, 160], [220, 150], [300, 250], [380, 260]]]].forEach(([c, p]) => { g.strokeStyle = c; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.stroke(); p.forEach(q => { g.fillStyle = '#fff'; g.beginPath(); g.arc(...q, 8, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); }); }); letters(g, 'RUTEKART', 110, 26, 28, '#4a1f16'); });
  tile('forsiktig', 200, 120, (g, w, h) => { brush(g, w, h, '#c79a62'); letters(g, 'FORSIKTIG', w / 2, 42, 30, '#7a1d12', { wob: .02, max: 170 }); letters(g, 'denne side opp', w / 2, 84, 20, '#3a2415', { w: 'normal', max: 170 }); });
  tile('vindu', 120, 160, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#ffe2a0'); r.addColorStop(1, '#f0a044'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = '#7a2c20'; g.fillRect(0, 0, 20, h); g.fillRect(w - 20, 0, 20, h); g.fillStyle = '#4a2a26'; g.beginPath(); g.arc(62, 92, 20, 0, 7); g.fill(); g.beginPath(); g.ellipse(62, 146, 34, 38, 0, 0, 7); g.fill(); });
  tile('rose', 200, 200, (g, w, h) => { brush(g, w, h, '#7c2d20'); for (let i = 0; i < 4; i++) { g.save(); g.translate(100, 100); g.rotate(i * PI / 2 + .3); rose(g, 0, 0, .95); g.restore(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T.print = t;
}

// ---------- Materialer ----------
const MATS = {};
function makeMaterials() {
  const S = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  MATS.wood = S({ map: T.wood, bumpMap: T.wood, bumpScale: 1.6, roughness: .62 });
  MATS.plank = S({ map: T.plank, bumpMap: T.plank, bumpScale: 2.4, roughness: .72 });
  MATS.plaster = S({ map: T.plaster, bumpMap: T.plaster, bumpScale: 1.8, roughness: .95 });
  MATS.felt = S({ map: T.felt, bumpMap: T.felt, bumpScale: 2.6, roughness: 1, side: THREE.DoubleSide });
  MATS.gloss = S({ roughness: .3 });
  MATS.brass = S({ roughness: .34, metalness: .4 });
  MATS.floor = S({ map: T.floor, roughness: .42 });
  MATS.print = S({ map: T.print, emissiveMap: T.print, emissive: '#ffffff', emissiveIntensity: .22, roughness: .7 });
  MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  MATS.twinkle = new THREE.MeshBasicMaterial({ vertexColors: true });
  MATS.glass = new THREE.MeshBasicMaterial({ map: T.frost, transparent: true, depthWrite: false, opacity: .7 });
}

// ---------- Snekkerbenken ----------
const G = {
  sph: new THREE.SphereGeometry(1, 10, 7), sphL: new THREE.SphereGeometry(1, 18, 12), sphS: new THREE.SphereGeometry(1, 6, 4), hemi: new THREE.SphereGeometry(1, 12, 4, 0, PI * 2, 0, PI / 2), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cylS: new THREE.CylinderGeometry(1, 1, 1, 6), tub: new THREE.CylinderGeometry(1, .78, 1, 9), cone: new THREE.ConeGeometry(1, 1, 12), coneS: new THREE.ConeGeometry(1, 1, 5), tor: new THREE.TorusGeometry(1, .16, 5, 16), torT: new THREE.TorusGeometry(1, .06, 4, 18), torH: new THREE.TorusGeometry(1, .13, 5, 10, PI), plane: new THREE.PlaneGeometry(1, 1), ico: new THREE.IcosahedronGeometry(1, 0), disc: new THREE.CircleGeometry(1, 24),
};
const C = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
const TILE = { wood: 1.6, plank: 1.5, plaster: 5, felt: .8, floor: 8 };

// Kloss med mykt slipte kanter. r = 0 gir en vanlig kloss.
function block(mat, w, h, d, r) {
  if (Math.min(w, h, d) < .09) r = 0; // tynne lister trenger ikke avrunding
  const n = r ? 3 : 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, no = g.attributes.normal, uv = g.attributes.uv, half = [w / 2, h / 2, d / 2], per = (n + 1) ** 2, t = TILE[mat] || 1, ou = rnd(), ov = rnd();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)].map((c, k) => Math.sign(c) * (Math.abs(c) > .3 ? half[k] : half[k] - r));
    if (r) { const q = v.map((c, k) => clamp(c, r - half[k], half[k] - r)), e = v.map((c, k) => c - q[k]), l = Math.hypot(...e) || 1; for (let k = 0; k < 3; k++) v[k] = q[k] + e[k] / l * r; no.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
    p.setXYZ(i, ...v);
    const ax = i / per / 2 | 0, a = ax === 0 ? 2 : 0, b = ax === 1 ? 2 : 1; let long = half[a] >= half[b] ? a : b; if (mat === 'plank' && ax !== 1) long = 1; // stående panel på vegger
    uv.setXY(i, v[long] / t + ou, v[long === a ? b : a] / t + ov);
  }
  return g;
}
class Bygg {
  constructor() { this.parts = {}; this.m = new THREE.Matrix4(); this.st = []; this.k = 1; this.cast = true; this.zones = false; }
  push(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S3.set(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  // Legger en form på riktig haug. Fargen kan være [farge, styrke] for ting som lyser.
  put(mat, geo, color, p, s = 1, r = [0, 0, 0], own) {
    const g = own ? geo : geo.clone(); if (typeof s === 'number') s = [s, s, s];
    g.applyMatrix4(M4.compose(P.set(...p), Q.setFromEuler(E.set(...r)), S3.set(...s))).applyMatrix4(this.m);
    const n = g.attributes.position.count; if (!g.index) g.setIndex([...Array(n).keys()]);
    if (!g.attributes.color) { let k = this.k * rnd(.93, 1.07); if (Array.isArray(color)) { k = color[1]; color = color[0]; } C.set(color).multiplyScalar(k); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    let z = ''; if (this.zones) { g.computeBoundingBox(); g.boundingBox.getCenter(P); z = P.z > 20.7 ? 'S' : P.z < -20.7 ? 'N' : P.x < -11 ? 'V' : P.x > 11 ? 'Ø' : 'M'; }
    (this.parts[`${mat}|${this.cast && !/brass|glow|twinkle/.test(mat) ? 1 : 0}|${z}`] ||= []).push(g); return this;
  }
  box(mat, color, x, y, z, w, h, d, r = 0, rot) { return this.put(mat, block(mat, w, h, d, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), color, [x, y, z], 1, rot, true); }
  cyl(mat, color, x, y, z, r, h, r2 = r, seg = 14, rot) { const g = new THREE.CylinderGeometry(r2, r, h, seg), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h / 1.6, uv.getX(i) * 2); return this.put(mat, g, color, [x, y, z], 1, rot, true); }
  lathe(mat, color, x, y, z, prof, seg = 16) { return this.put(mat, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg), color, [x, y, z], 1, [0, 0, 0], true); }
  tube(mat, color, pts, r, seg = 12, sides = 5) { return this.put(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, sides), color, [0, 0, 0], 1, [0, 0, 0], true); }
  sign(name, x, y, z, w, h, r, k = 1) { const g = name === 'ur' ? G.disc.clone().scale(.5, .5, 1) : G.plane.clone(), u = at.uv[name], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u[0] + (u[2] - u[0]) * uv.getX(i), u[1] + (u[3] - u[1]) * uv.getY(i)); const c = this.cast; this.cast = false; this.put('print', g, ['#ffffff', k], [x, y, z], [w, h, 1], r, true); this.cast = c; return this; }
  bulb(x, y, z, r = .05, c = '#ffc56a', k = 4, tw) { const o = this.cast; this.cast = false; this.put(tw ? 'twinkle' : 'glow', G.sphS, [c, k * .42], [x, y, z], r); this.cast = o; return this; }
  bake(parent) {
    for (const key in this.parts) { const [mat, cast] = key.split('|'), m = new THREE.Mesh(mergeGeometries(this.parts[key]), MATS[mat]); m.name = key; m.castShadow = cast === '1'; m.receiveShadow = !(mat === 'glow' || mat === 'twinkle'); this.parts[key].forEach(g => g.dispose()); parent.add(m); }
    this.parts = {}; return parent;
  }
}

// Avlang kropp langs en bane med skiftende tykkelse, malt av en fargefunksjon. Brukes til tigeren.
function loft(pts, n, m, paint) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), a = new THREE.SplineCurve(pts.map((p, i) => new THREE.Vector2(p[3], p[4]))), pos = [], nor = [], col = [], uv = [], idx = [], o = new THREE.Vector3(), t = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(0, 0, 1), q = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n; c.getPoint(u, o); c.getTangent(u, t); up.crossVectors(side, t).normalize(); a.getPoint(u, P); const A = P.x, B = P.y;
    for (let j = 0; j <= m; j++) { const f = j / m * PI * 2 - PI / 2, cs = Math.cos(f), sn = Math.sin(f), cut = 1 + Math.sin(i * 2.1 + j * 3.7) * .006; q.copy(o).addScaledVector(side, cs * A * cut).addScaledVector(up, sn * B * cut); nn.set(0, 0, 0).addScaledVector(side, cs / Math.max(A, .01)).addScaledVector(up, sn / Math.max(B, .01)).normalize(); pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); uv.push(u * 1.5, j / m); paint(C, q, nn, u); col.push(C.r, C.g, C.b); if (i && j) { const k = i * (m + 1) + j, l = k - m - 1; idx.push(l - 1, l, k - 1, l, k, k - 1); } }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(idx); return g;
}

// ---------- Rekvisitter ----------
const RED = '#a8321f', CREAM = '#e8d3a2', GREEN = '#2c5a48', DARK = '#4a2c1c', OAK = '#a5713c', BRASS = '#e0ac4c', MUST = '#d09a35', TEAL = '#2f6d70', SNOW = '#b8c8ee';
function suitcase(b, x, y, z, w, h, d, col, ry = 0) { // står på høykant, bredde langs x
  b.push(x, y, z, ry).box('felt', col, 0, h / 2, 0, w, h, d, .04);
  for (const s of [-1, 1]) { b.box('wood', '#5b341c', s * w * .28, h / 2, 0, .05, h + .02, d + .02, .008); b.box('brass', BRASS, s * w * .28, h * .72, d / 2 + .015, .06, .06, .02); for (const q of [.05, h - .05]) for (const e of [-1, 1]) b.put('brass', G.sphS, BRASS, [s * (w / 2 - .03), q, e * (d / 2 - .03)], .04); }
  b.put('wood', G.torH, '#3b2114', [0, h, 0], [.1, .07, .1]).pop();
}
function gift(b, x, y, z, s, c, rib) { const h = s * rnd(.6, 1.1); b.push(x, y, z, rnd(0, 3)).box('felt', c, 0, h / 2, 0, s, h, s, .02).box('gloss', rib, 0, h / 2, 0, s * 1.02, h * 1.02, s * .16).box('gloss', rib, 0, h / 2, 0, s * .16, h * 1.02, s * 1.02); for (const q of [-1, 1]) b.put('gloss', G.tor, rib, [q * s * .15, h + s * .1, 0], [s * .15, s * .11, s * .15], [0, 0, q * .5]); b.pop(); }
function fir(b, x, y, z, h, r, tiers, per, snow = 0) { // lagvis gran av små filtkjegler
  b.cyl('wood', '#4b2f1d', x, y + h * .12, z, .035 * h, h * .3, .025 * h, 7);
  for (let i = 0; i < tiers; i++) { const u = i / tiers, rr = r * (1 - u * .9), yy = y + h * (.16 + u * .76), n = Math.max(5, Math.round(per * (1 - u * .72)));
    b.put('felt', G.cone, ['#173826', .9], [x, yy + h * .045, z], [rr * .72, h * .2, rr * .72]);
    for (let j = 0; j < n; j++) { const a = (j + (i % 2) * .5) / n * PI * 2 + rnd(-.1, .1), l = rr * rnd(.85, 1.1); b.push(x, yy, z, a).put('felt', G.coneS, pick(['#1f4d30', '#2a5f3a', '#1a4229', '#33683c']), [0, -l * .13, l * .52], [l * .24, l, l * .12], [PI / 2 + .34, 0, 0]); if (snow && rnd() < snow) b.put('felt', G.coneS, SNOW, [0, -l * .1 + .035 * h * .3, l * .6], [l * .16, l * .8, l * .1], [PI / 2 + .34, 0, 0]); b.pop(); } }
}
function garland(b, a, c, sag, n = 12) { // granbar med varme pærer og sløyfer i endene
  const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - Math.sin(u * PI) * sag, a[2] + (c[2] - a[2]) * u]); }
  b.tube('felt', '#22512f', pts, .075, n * 2, 5);
  for (let i = 0; i < n * 3; i++) { const p = pts[Math.min(n, Math.round(i / 3))]; b.put('felt', G.coneS, pick(['#2a6138', '#1c4529']), [p[0] + rnd(-.2, .2) * Math.sign(c[0] - a[0] || .01), p[1] + rnd(-.09, .07), p[2] + rnd(-.09, .09)], [.045, .26, .045], [rnd(-2, 2), 0, rnd(-2, 2)]); }
  for (let i = 1; i < n; i++) b.bulb(pts[i][0], pts[i][1] - .12, pts[i][2], .055, i % 3 ? '#ffbe62' : '#ff7a4a', 4.5, i % 2);
  for (const p of [a, c]) { b.put('felt', G.sphS, RED, p, .1); for (const s of [-1, 1]) b.put('felt', G.sph, RED, [p[0] + s * .16, p[1] + .05, p[2]], [.15, .1, .07], [0, 0, s * .5]).box('felt', '#8c2718', p[0] + s * .08, p[1] - .22, p[2], .07, .34, .02, 0, [0, 0, s * .25]); }
}
function wreath(b, x, y, z, r) { for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; b.put('felt', G.coneS, pick(['#2a6138', '#1c4529', '#356e40']), [x + Math.cos(a) * r, y + Math.sin(a) * r, z + rnd(0, .05)], [r * .22, r * .55, r * .22], [rnd(-.4, .4), 0, a + rnd(-.4, .4)]); if (i % 4 === 0) b.put('gloss', G.sphS, RED, [x + Math.cos(a) * r, y + Math.sin(a) * r, z + .09], r * .1); } for (const s of [-1, 1]) b.put('felt', G.sph, RED, [x + s * r * .25, y - r, z + .1], [r * .26, r * .17, .05], [0, 0, s * .4]); }
function flowers(b, x, y, z, r, h, n, cols, leaf = '#3b6e35') { // bukett i bøtte
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n) * r, hh = h * rnd(.8, 1.1), px = x + Math.cos(a) * q * 1.3, pz = z + Math.sin(a) * q * 1.3, c = pick(cols), s = rnd(.045, .075);
    b.put('felt', G.coneS, leaf, [(x + Math.cos(a) * q * .5 + px) / 2, y + hh * .5, (z + Math.sin(a) * q * .5 + pz) / 2], [.028, hh, .028], [Math.sin(a) * q, 0, -Math.cos(a) * q]);
    b.put('felt', G.ico, c, [px, y + hh, pz], [s, s * .7, s], [rnd(0, 3), rnd(0, 3), 0]).put('gloss', G.sphS, '#f0c044', [px, y + hh + s * .6, pz], s * .38); }
  for (let i = 0; i < n * .6; i++) { const a = rnd(0, 6.28); b.put('felt', G.sphS, leaf, [x + Math.cos(a) * r, y + h * rnd(.4, .75), z + Math.sin(a) * r], [.05, .11, .025], [rnd(-.6, .6), a, rnd(-.6, .6)]); }
}
function bucket(b, x, y, z, r, h, c) { b.put('gloss', G.tub, c, [x, y + h / 2, z], [r, h, r]).put('brass', G.torT, BRASS, [x, y + h * .97, z], [r, r, r * .7], [PI / 2, 0, 0]); }
function bench(b, x, z, ry, len = 2.6) { // dobbel perrongbenk i malt tre
  b.push(x, 0, z, ry); for (const s of [-1, 1]) { b.box('wood', '#33211a', s * (len / 2 - .12), .22, 0, .1, .44, .86, .02).box('wood', '#33211a', s * (len / 2 - .12), .72, 0, .1, .66, .12, .02).box('wood', OAK, s * (len / 2 - .12), .64, 0, .11, .06, .96, .02); b.put('brass', G.sph, BRASS, [s * (len / 2 - .12), 1.1, 0], .06); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.box('wood', pick([OAK, '#b57d44', '#96622f']), 0, .45, s * (.14 + i * .125), len, .045, .11, .012, [0, rnd(-.004, .004), 0]); for (let i = 0; i < 3; i++) b.box('wood', i === 2 ? RED : pick([OAK, '#b57d44']), 0, .6 + i * .17, s * (.09 - i * .012), len, .13, .035, .012, [s * .06, 0, rnd(-.005, .005)]); }
  b.pop();
}
function pendant(b, x, y, z, top, s = 1) { // emaljert taklampe med messingkrone
  b.cyl('brass', BRASS, x, (y + top) / 2, z, .025, top - y, .025, 5); b.lathe('gloss', GREEN, x, y, z, [[.06, .5], [.16, .42], [.24, .3], [.62, .06], [.68, 0], [.62, .02], [.1, .26]].map(p => [p[0] * s, p[1] * s]), 20);
  b.put('brass', G.torT, BRASS, [x, y + .01, z], .67 * s, [PI / 2, 0, 0]); b.bulb(x, y + .06 * s, z, .2 * s, '#ffcf86', 5);
}
function jar(b, x, y, z, c) { b.put('gloss', G.cylS, c, [x, y + .13, z], [.085, .26, .085]).put('brass', G.cylS, BRASS, [x, y + .28, z], [.09, .05, .09]); }
function bottle(b, x, y, z, c) { b.put('gloss', G.cylS, c, [x, y + .12, z], [.045, .24, .045]).put('gloss', G.cylS, c, [x, y + .29, z], [.018, .12, .018]).put('gloss', G.cylS, CREAM, [x, y + .12, z], [.047, .1, .047]); }
function cup(b, x, y, z, s = 1, c = '#f1e4cb') { b.put('plaster', G.tub, c, [x, y + .07 * s, z], [.05 * s, .14 * s, .05 * s], [PI, 0, 0]).put('felt', G.cylS, '#8a4a28', [x, y + .06 * s, z], [.05 * s, .055 * s, .05 * s]); }

// ---------- Tigeren: utskåret i tre, malt med striper ----------
function tiger(b) {
  const org = new THREE.Color('#dd7a1e'), deep = new THREE.Color('#b4540f'), blk = new THREE.Color('#17100d'), crm = new THREE.Color('#f3e2bd');
  const fur = (f, belly = 1) => (c, p, n) => { c.copy(org).lerp(deep, smooth(.2, 1, n.y) * .6); const low = smooth(.25, .8, -n.y) * belly; c.lerp(crm, low); const s = Math.sin(p.x * f + Math.sin(p.y * 7 + p.x * 2) * .9 + Math.abs(p.z) * 3), w = .42 + low * .4 + .22 * Math.sin(p.x * 3.1 + p.y * 9); c.lerp(blk, smooth(w - .1, w + .1, s)); };
  const leg = (c, p, n) => { c.copy(org).lerp(crm, smooth(.32, .06, p.y) + (Math.abs(n.z) < .3 ? .15 : 0)); c.lerp(blk, smooth(.45, .62, Math.sin(p.y * 30 + Math.sin(p.x * 9) * 1.2)) * smooth(.16, .3, p.y)); };
  // Kropp med høye skuldre og dyp bringe
  b.put('wood', loft([[-1.12, .98, 0, .08, .1], [-1.02, 1.0, 0, .25, .27], [-.72, 1.02, 0, .32, .35], [-.2, .97, 0, .3, .32], [.3, 1.0, 0, .33, .38], [.68, 1.08, 0, .32, .42], [.95, 1.2, .03, .25, .33], [1.15, 1.34, .08, .2, .25]], 110, 40, fur(17)), 0, [0, 0, 0], 1, [0, 0, 0], true);
  // Ben i gange
  for (const [x, z, f, k] of [[.66, .2, .3, 1], [.62, -.2, -.16, 1], [-.82, .2, -.26, 0], [-.78, -.2, .2, 0]]) {
    b.put('wood', loft(k ? [[x, 1.02, z * .8, .15, .25], [x + f * .3, .72, z, .145, .17], [x + f * .6, .42, z, .11, .115], [x + f * .85, .16, z, .095, .1], [x + f, .05, z, .1, .1]] : [[x + .06, 1.02, z * .8, .19, .31], [x + .12 + f * .3, .7, z, .17, .22], [x - .1 + f * .6, .43, z, .105, .12], [x + f * .9 - .02, .16, z, .09, .095], [x + f, .05, z, .1, .1]], 48, 18, leg), 0, [0, 0, 0], 1, [0, 0, 0], true);
    b.put('wood', G.sph, '#ecd9b2', [x + f + .09, .075, z], [.19, .085, .125]); for (let i = -1; i < 2; i++) b.put('wood', G.sphS, '#ecd9b2', [x + f + .24, .055, z + i * .07], [.06, .055, .04]).put('gloss', G.coneS, '#2a1d16', [x + f + .305, .04, z + i * .07], [.012, .045, .012], [0, 0, -1.9]);
  }
  // Halen i en stolt S
  b.put('wood', loft([[-1.05, 1.08, 0, .085, .085], [-1.36, .92, .02, .07, .07], [-1.62, .74, .06, .065, .065], [-1.86, .86, .1, .06, .06], [-1.94, 1.16, .12, .058, .058], [-1.84, 1.4, .13, .05, .05], [-1.7, 1.46, .13, .015, .015]], 70, 12, (c, p, n, u) => { c.copy(org); c.lerp(blk, u > .88 ? 1 : smooth(.2, .45, Math.sin(u * 52))); }), 0, [0, 0, 0], 1, [0, 0, 0], true);
  // Skjerf, for det er jo jul
  b.push(.98, 1.22, .04, 0, 0, -.62); b.put('felt', G.tor, RED, [0, 0, 0], [.35, .3, .62], [0, PI / 2, 0]); b.pop(); b.box('felt', RED, 1.06, .86, .31, .17, .5, .05, .02, [.1, 0, .1]).box('felt', CREAM, 1.05, .7, .325, .175, .06, .055, .01, [.1, 0, .1]);
  // Hodet, vendt ut mot hallen
  b.push(1.2, 1.5, .12, .82, .06, 0, 1.18);
  const hg = new THREE.SphereGeometry(1, 40, 30), hp = hg.attributes.position, hn = hg.attributes.normal, hc = []; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); C.copy(org).lerp(deep, smooth(.3, 1, y) * .5).lerp(crm, smooth(-.25, -.6, y) + smooth(.55, .8, Math.abs(x)) * smooth(.1, -.3, y) * .9); if (z < .2) C.lerp(blk, smooth(.4, .6, Math.sin(z * 15 + 1))); hc.push(C.r, C.g, C.b); hp.setXYZ(i, x * .33 * (1 + .1 * smooth(.1, -.3, y)), y * .3, z * .31); } hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.computeVertexNormals(); b.put('wood', hg, 0, [0, 0, 0], 1, [0, 0, 0], true);
  b.put('wood', G.sph, '#dd7a1e', [0, .02, .27], [.095, .1, .15], [.35, 0, 0]);
  for (const s of [-1, 1]) {
    b.put('wood', G.sphL, '#f3e2bd', [s * .085, -.105, .315], [.115, .09, .115]); b.put('wood', G.sph, '#f3e2bd', [s * .15, .165, .235], [.075, .05, .05], [0, 0, s * .3]);
    b.put('gloss', G.sph, '#17100d', [s * .14, .075, .262], [.075, .052, .05], [0, s * .4, s * .3]).put('gloss', G.sph, '#f2c12e', [s * .138, .076, .288], [.05, .042, .035]).put('gloss', G.sphS, '#0b0808', [s * .134, .077, .315], [.019, .027, .014]).put('gloss', G.sphS, '#ffffff', [s * .134 + .012, .092, .326], .008);
    b.put('wood', G.sphL, '#17100d', [s * .235, .265, -.02], [.105, .115, .05], [0, s * .3, -s * .3]).put('wood', G.sph, '#f3e2bd', [s * .23, .262, .018], [.066, .075, .035], [0, s * .3, -s * .3]);
    for (let i = 0; i < 5; i++) b.put('wood', G.coneS, i % 2 ? '#f3e2bd' : '#e7bd7c', [s * (.31 - i * .02), -.06 - i * .055, .06 - i * .005], [.055, .2, .06], [0, 0, s * (2.0 + i * .22)]);
    // Pannestriper og kinnstriper
    for (let i = 0; i < 3; i++) b.tube('gloss', '#17100d', [[s * .015, .175 + i * .042, .262 - i * .045], [s * .07, .2 + i * .04, .245 - i * .045], [s * (.115 + i * .02), .212 + i * .03, .215 - i * .045]], .013 - i * .001, 6, 5);
    for (let i = 0; i < 3; i++) b.tube('gloss', '#17100d', [[s * .245, .04 - i * .07, .225 - i * .012], [s * .3, .035 - i * .08, .15], [s * .335, .015 - i * .09, .06]], .013, 6, 5);
    for (let i = 0; i < 3; i++) b.put('gloss', G.sphS, '#2a1d16', [s * (.1 + i * .032), -.1 + (i % 2) * .03, .425 - i * .018], .008).tube('brass', '#f6ead0', [[s * .12, -.1 + i * .02, .41], [s * .27, -.09 + i * .035, .42], [s * .43, -.12 + i * .05, .36]], .0045, 5, 3);
    b.put('gloss', G.coneS, '#fbf3df', [s * .062, -.2, .37], [.02, .1, .02], [PI, 0, 0]);
  }
  b.put('gloss', G.sph, '#b04a3c', [0, -.035, .418], [.055, .036, .03]).tube('gloss', '#17100d', [[-.13, -.17, .37], [-.06, -.178, .42], [0, -.12, .432], [.06, -.178, .42], [.13, -.17, .37]], .01, 12, 5).put('gloss', G.sph, '#7a1f1a', [0, -.19, .32], [.09, .035, .08]).put('wood', G.sph, '#f3e2bd', [0, -.235, .28], [.1, .05, .1]);
  b.pop();
}

// ---------- Butikkene. Bygges i egne mål: bakvegg z = 0, disk ut mot +z ----------
const DEEP = 4.4, WIDE = 10;
function shopShell(b, o) {
  const w = WIDE, d = DEEP, front = b.cast; b.cast = false; b.k = 1.35;
  b.box('plank', o.inner, 0, 1.9, .06, w, 3.8, .12).box('plank', OAK, 0, .04, d / 2, w, .08, d).box('plank', '#8a5a34', 0, 3.72, d / 2, w, .12, d);
  for (const s of [-1, 1]) b.box('plank', o.inner, s * (w / 2 - .14), 1.9, d / 2 - .1, .16, 3.8, d - .3);
  b.k = 1; b.cast = front;
  // Utsiden: sidevegger, søyler med utskjæring, disk med fyllinger
  for (const s of [-1, 1]) {
    b.box('plank', o.outer, s * (w / 2 - .02), 2.1, d / 2 - .1, .12, 4.2, d - .2); b.sign('rose', s * (w / 2 + .045), 1.7, d / 2, 1.5, 1.5, [0, s * PI / 2, 0]); b.box('wood', o.trim, s * (w / 2 + .03), .12, d / 2, .06, .24, d - .2);
    b.box('wood', o.trim, s * (w / 2 - .2), 1.75, d - .06, .4, 3.5, .36, .04).box('wood', o.accent, s * (w / 2 - .2), 1.75, d + .13, .2, 2.3, .06, .02).box('wood', o.accent, s * (w / 2 - .2), .18, d - .02, .5, .36, .48, .04).box('wood', o.accent, s * (w / 2 - .2), 3.2, d - .02, .52, .16, .5, .04); b.put('brass', G.sph, BRASS, [s * (w / 2 - .2), 1.75, d + .17], [.07, .07, .04]);
  }
  b.box('wood', o.outer, 0, .55, d - .38, w - .8, .98, .62, .02).box('wood', OAK, 0, 1.07, d - .36, w - .75, .09, .86, .03).box('wood', '#2d1b13', 0, .08, d - .02, w - .8, .16, .1);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.5; b.box('wood', o.trim, x, .6, d - .06, 1.28, .68, .05, .015).box('wood', o.accent, x, .6, d - .03, 1.02, .44, .05, .02); }
  // Skiltkasse med pærer rundt
  b.box('wood', o.trim, 0, 3.92, d - .05, w + .2, 1.16, .42, .04, [0, 0, o.tilt || 0]).box('wood', o.accent, 0, 4.55, d, w + .5, .14, .7, .04).box('wood', o.accent, 0, 3.34, d, w + .3, .1, .56, .03);
  b.sign(o.name, 0, 3.94, d + .175, 8.1, 1.04, [0, 0, o.tilt || 0], 1.25);
  for (let i = 0; i < 21; i++) { const x = (i - 10) * .47; b.bulb(x, 4.43, d + .24, .055, '#ffc56a', 4.5, i % 2); b.bulb(x, 3.44, d + .24, .055, '#ffc56a', 4.5, (i + 1) % 2); }
  // Stripet markise i filt
  if (o.stripes) for (let i = 0; i < 20; i++) { const x = (i - 9.5) * .47, c = o.stripes[i % 2]; b.box('felt', c, x, 3.13, d + .48, .47, .025, .72, 0, [.42, 0, 0]).put('felt', G.disc, c, [x, 2.97, d + .81], [.235, .17, 1]); }
  // Lamper inne
  const lz = o.lamp || d * .5; for (const x of [-3, 0, 3]) { b.cyl('brass', BRASS, x, 3.45, lz, .012, .5, .012, 4); b.lathe('gloss', o.accent, x, 3.0, lz, [[.04, .24], [.09, .2], [.27, 0], [.24, 0], [.06, .16]], 12); b.bulb(x, 3.03, lz, .1, '#ffd592', 6); }
}
function shelves(b, ys, col, z = .42, dep = .6, w = WIDE - .5, ups = 5) { b.k = 1.35; for (const y of ys) b.box('wood', col, 0, y - .03, z, w, .06, dep, .01, [0, 0, rnd(-.002, .002)]); for (let i = 0; i <= ups; i++) b.box('wood', col, (i / ups - .5) * w, 1.7, z, .07, 3.3, dep, .01); b.k = 1; }

function kiosk(b) {
  shopShell(b, { name: 'KIOSK', inner: '#c79a52', outer: '#1f5552', trim: '#17403e', accent: MUST, stripes: [TEAL, CREAM], tilt: .004 });
  b.cast = false; shelves(b, [.55, 1.1, 1.65, 2.2, 2.75], '#8a5a2e'); b.k = 1.4;
  for (const y of [1.1, 1.65, 2.2, 2.75]) for (let i = 0; i < 26; i++) { const x = -4.5 + i * .36 + rnd(-.03, .03); if (Math.abs((x + 4.75) % 1.9) < .1) continue; const z = .48, k = (Math.floor((x + 4.75) / 1.9) + y * 20 | 0) % 4;
    if (k === 0) jar(b, x, y, z, pick(['#d8432f', '#f0b83c', '#5fae5a', '#e88aa0', '#f3e3c0'])); else if (k === 1) bottle(b, x, y, z, pick(['#2f7a45', '#b8461f', '#e0a030', '#31608a'])); else if (k === 2) { const h = rnd(.2, .4); b.box('felt', pick([RED, MUST, TEAL, '#6a4a80', CREAM]), x, y + h / 2, z, .28, h, .22, .012, [0, rnd(-.12, .12), 0]); } else b.put('gloss', G.sph, pick(['#e8842a', '#e8842a', '#c2331f', '#8fb43a']), [x, y + .1, z], .1).put('gloss', G.sph, '#e8842a', [x + .13, y + .1, z + .12], .1).put('gloss', G.sph, '#e8932a', [x + .06, y + .25, z + .05], .1); }
  // Bladhylle i taket og aviser foran disken
  for (let i = 0; i < 12; i++) b.sign(pick(['a1', 'a2', 'a3', 'a4']), -4.1 + i * .74, 2.55, DEEP - .35, .42, .57, [-.05, rnd(-.08, .08), rnd(-.03, .03)], 1.2);
  b.box('wood', DARK, 0, 2.86, DEEP - .37, 9, .04, .04); b.k = 1; b.cast = true;
  for (let i = 0; i < 9; i++) { if (i === 5 || i === 6) continue; const x = -3.75 + i * .94; b.box('wood', '#7a4a26', x, .62, DEEP + .14, .8, .05, .22, .01).box('wood', '#7a4a26', x, .5, DEEP + .26, .8, .2, .03, .01); b.sign('a' + (i % 4 + 1), x, .86, DEEP + .16, .52, .7, [-.2, 0, rnd(-.03, .03)]); }
  // På disken: kasseapparat, glass med drops, kjærligheter
  b.push(-1.6, 1.12, DEEP - .4, -.1).box('gloss', '#7a2a1e', 0, .16, 0, .6, .32, .46, .05).box('gloss', '#7a2a1e', 0, .42, -.08, .52, .24, .24, .05).box('glow', ['#bfe8a0', 1.2], 0, .45, .05, .3, .1, .02); for (let i = 0; i < 12; i++) b.put('brass', G.cylS, CREAM, [-.17 + (i % 4) * .115, .33, .02 + (i / 4 | 0) * .075], [.03, .03, .03]); b.pop();
  for (let i = 0; i < 6; i++) jar(b, -4.1 + i * .3, 1.12, DEEP - .3 + (i % 2) * .12, ['#d8432f', '#f0b83c', '#5fae5a', '#e88aa0', '#8a4fa0', '#f3e3c0'][i]);
  b.put('gloss', G.tub, CREAM, [3.9, 1.24, DEEP - .32], [.16, .24, .16]); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .1 + i * .011, y = 1.62 + rnd(-.08, .12); b.put('gloss', G.cylS, CREAM, [3.9 + Math.cos(a) * r * .8, y - .16, DEEP - .32 + Math.sin(a) * r * .8], [.007, .34, .007]).put('gloss', G.sphS, pick(['#d8432f', '#f0b83c', '#5fae5a', '#e88aa0']), [3.9 + Math.cos(a) * r, y, DEEP - .32 + Math.sin(a) * r], .055); }
  // Bunker av aviser på taket av kiosken, og en stor gipskopp
  for (let i = 0; i < 5; i++) { const n = 3 + i % 3; for (let j = 0; j < n; j++) b.box('plaster', pick(['#e0d2b0', '#d4c39c']), -3.8 + i * .8, 4.3 + j * .13, DEEP - 1.4 + (i % 2) * .3, .62, .12, .8, .01, [0, rnd(-.2, .2), 0]); }
  b.lathe('gloss', '#e9d9b4', 2.6, 4.2, DEEP - 1.2, [[0, 0], [.42, 0], [.62, .9], [.68, 1.05], [.6, 1.05], [.55, .85]], 20).put('gloss', G.tor, '#e9d9b4', [3.3, 4.75, DEEP - 1.2], [.3, .32, .4]).put('gloss', G.disc, '#3b2013', [2.6, 5.08, DEEP - 1.2], .58, [-PI / 2, 0, 0]);
}
function polser(b) {
  shopShell(b, { name: 'PØLSER', inner: '#e0c48a', outer: '#94301f', trim: '#6e2016', accent: '#e4b352', stripes: ['#b5331f', CREAM], tilt: -.005 });
  b.cast = false; shelves(b, [.55, 1.2, 2.55], '#7a4a26', .35, .5); b.k = 1.4;
  b.sign('meny', -2.8, 1.95, .7, 1.75, 1.2, [-.04, 0, .015], 1.3).sign('p6', 3.0, 1.92, .7, .8, 1.15, [0, 0, -.02], 1.2);
  // Pølser på snor, kobberkjeler og flasker
  for (let j = 0; j < 9; j++) { const x0 = -.9 + j * .33; for (let i = 0; i < 5; i++) b.put('gloss', G.sph, pick(['#a8432a', '#8e3320', '#bf5a34']), [x0 + Math.sin(i * 1.7 + j) * .05, 2.38 - i * .23, .78], [.055, .125, .055], [0, 0, (i % 2 ? 1 : -1) * .22]); }
  b.box('brass', BRASS, .4, 2.53, .78, 3.2, .04, .04);
  for (let i = 0; i < 24; i++) { const x = -4.4 + i * .38; if (i % 3 === 0) b.put('brass', G.cyl, '#c8703a', [x, 1.32, .4], [.15, .24, .15]).put('brass', G.torT, '#c8703a', [x, 1.45, .4], [.15, .15, .2], [PI / 2, 0, 0]); else if (x < -3.8 || x > -1.8) bottle(b, x, 1.2, .42, i % 2 ? '#c2331f' : '#e2b22e'); bottle(b, x, 2.55, .4, i % 2 ? '#c2331f' : '#e2b22e'); if (i % 2) bottle(b, x + .15, 2.55, .32, i % 4 === 1 ? '#c2331f' : '#6a4a2a'); }
  b.k = 1; b.cast = true;
  // Grillen på disken
  b.box('gloss', '#2a2624', -1.2, 1.26, DEEP - .42, 2.3, .28, .7, .04).box('brass', BRASS, -1.2, 1.41, DEEP - .42, 2.34, .03, .74, .01).box('glow', ['#ff5a1e', 1.6], -1.2, 1.425, DEEP - .42, 2.1, .01, .56);
  for (let i = 0; i < 13; i++) b.put('gloss', G.sph, pick(['#a8432a', '#8a2f1c', '#c0603a']), [-2.15 + i * .16, 1.49, DEEP - .42 + rnd(-.03, .03)], [.055, .055, .27], [0, rnd(-.12, .12), 0]);
  // Lomper og brød, krukker med sennep og ketchup
  for (let i = 0; i < 7; i++) b.put('felt', G.sph, i % 2 ? '#d9a45c' : '#cf9348', [1.0 + (i % 4) * .3 + (i > 3 ? .15 : 0), 1.2 + (i > 3 ? .13 : 0), DEEP - .5], [.13, .09, .22]);
  for (const [x, c] of [[2.7, '#c2331f'], [3.05, '#e2b22e'], [3.4, '#7a3f1f']]) b.lathe('gloss', c, x, 1.12, DEEP - .3, [[0, 0], [.12, 0], [.13, .3], [.09, .38], [.02, .56], [0, .56]], 10);
  // Kjempepølse i brød som takskilt
  b.push(0, 4.62, DEEP - .75, 0, 0, .05); for (const s of [-1, 1]) b.put('felt', G.sphL, '#d79a4e', [0, .4, s * .36], [2.0, .42, .4]); b.put('gloss', loft([[-2.6, .75, 0, .05, .05], [-2.5, .72, 0, .24, .24], [-1.4, .62, 0, .3, .3], [0, .56, 0, .31, .31], [1.4, .62, 0, .3, .3], [2.5, .74, 0, .24, .24], [2.6, .77, 0, .05, .05]], 36, 16, (c, p, n) => c.set('#a83c22').lerp(new THREE.Color('#d8764a'), smooth(.2, 1, n.y) * .4)), 0, [0, 0, 0], 1, [0, 0, 0], true); const sen = []; for (let i = 0; i <= 22; i++) sen.push([-2.1 + i * .19, .93 - .05 * Math.cos(i * .28 - 3.1) + Math.abs(i - 11) * .008, (i % 2 ? 1 : -1) * .13]); b.tube('gloss', '#eab92c', sen, .055, 66, 6); b.pop();
}
function blomster(b) {
  shopShell(b, { name: 'BLOMSTER', inner: '#d9b98a', outer: '#456b36', trim: '#2f4d26', accent: '#d98a7a', stripes: ['#4f7a3e', '#f0dcc0'], tilt: .005 });
  const col = [['#d8432f', '#b32a1c'], ['#f3e6d0', '#f6f0e0'], ['#e88aa0', '#d8607a'], ['#f0b83c', '#e88a2c'], ['#8a5ab0', '#b48ad0'], ['#d8432f', '#f3e6d0']];
  b.cast = false; shelves(b, [.55, 1.15, 1.85, 2.6], '#7a5630', .4, .6, WIDE - .5, 4); b.k = 1.4;
  for (const [y, h] of [[1.15, .36], [1.85, .4], [2.6, .34]]) for (let i = 0; i < 12; i++) { const x = -4.35 + i * .79; bucket(b, x, y, .45, .13, .22, pick([CREAM, TEAL, '#b5603a', BRASS])); flowers(b, x, y + .18, .45, .12, h, 7, col[(i + y * 10 | 0) % 6]); }
  // Trappetrinn med bøtter midt i boden
  for (let j = 0; j < 2; j++) { b.box('wood', '#8a6238', 0, .45 + (1 - j) * .22, 1.6 + j * .7, 8.6, .9 + (1 - j) * .44, .66, .02); for (let i = 0; i < 12; i++) { const x = -4 + i * .73; bucket(b, x, .9 + (1 - j) * .44, 1.6 + j * .7, .17, .28, pick([CREAM, TEAL, '#b5603a', '#8a9a9a'])); flowers(b, x, 1.12 + (1 - j) * .44, 1.6 + j * .7, .16, .42, 8, col[(i * 5 + j) % 6]); } }
  b.k = 1; b.cast = true;
  for (const x of [-3.7, -2.9, -2.1, 1.3, 2.1, 2.9, 3.7]) { bucket(b, x, 1.12, DEEP - .36, .16, .22, pick([RED, BRASS, CREAM])); for (let i = 0; i < 12; i++) { const a = i / 6 * PI, u = i < 6; b.put('felt', G.coneS, u ? '#c2281c' : '#2f6b38', [x + Math.cos(a) * .13, 1.44 - (u ? 0 : .07), DEEP - .36 + Math.sin(a) * .13], [.065, .24, .02], [0, -a, -PI / 2], 0); } b.put('gloss', G.sphS, '#f0c044', [x, 1.47, DEEP - .36], .04); }
  b.box('plaster', CREAM, -.3, 1.15, DEEP - .35, .9, .06, .6, .01).put('felt', G.cone, '#e6cfa0', [-.3, 1.28, DEEP - .35], [.14, .55, .14], [0, 0, 1.45]); flowers(b, -.62, 1.2, DEEP - .35, .1, .12, 6, ['#e88aa0', '#f6f0e0']);
  // Hengende ampler, kranser og bøtter på gulvet foran
  for (const x of [-4, -2, 2, 4]) { b.cyl('brass', BRASS, x, 3.02, DEEP - .2, .01, .36, .01, 4); b.put('gloss', G.tub, '#b5603a', [x, 2.76, DEEP - .2], [.17, .2, .17]); flowers(b, x, 2.76, DEEP - .2, .15, .22, 9, pick(col)); for (let i = 0; i < 9; i++) b.put('felt', G.sphS, pick(['#4f8a44', '#3b6e35']), [x + Math.cos(i * 1.3) * .18, 2.72 - i * .035, DEEP - .2 + Math.sin(i * 1.3) * .18], [.05, .08, .03], [.3, i, 0]); }
  for (const x of [-3.9, -3.3, 3.3, 3.9, 4.45]) { bucket(b, x, 0, DEEP + .28, .22, .38, pick(['#8a9a9a', BRASS, TEAL])); flowers(b, x, .34, DEEP + .28, .2, .5, 12, col[(x * 10 & 7) % 6]); }
  fir(b, -4.45, 0, DEEP + .3, 1.3, .32, 6, 9);
  wreath(b, -4.8, 2.45, DEEP + .15, .26); wreath(b, 4.8, 2.45, DEEP + .15, .26);
  for (let i = 0; i < 9; i++) { const x = -3.8 + i * .95; b.put('gloss', G.tub, '#b5603a', [x, 4.76, DEEP - .5], [.24, .3, .24]); fir(b, x, 4.82, DEEP - .5, .75 + (i % 3) * .16, .3, 5, 7); }
}
// Hittegods: tomme hyllerom i to rader, der hodene stilles ut
const LOST_Y = [1.62, 2.42], LOST_X = [-3.4, -1.7, 0, 1.7, 3.4], LOST_Z = 2.15;
function hittegods(b) {
  shopShell(b, { name: 'HITTEGODS', inner: '#8a6a9a', outer: '#5a3a6c', trim: '#40284e', accent: '#d9a94a', tilt: -.006, lamp: 3.3 });
  b.cast = false; b.k = 1.6;
  b.box('plank', '#c09a68', 0, 1.7, LOST_Z - .42, 9.4, 3.4, .06);
  for (const y of [.3, .95, ...LOST_Y, 3.16]) b.box('wood', '#9a6a38', 0, y - .035, LOST_Z, 9.4, .07, .8, .015);
  for (let i = 0; i < 6; i++) b.box('wood', '#7e5228', -4.25 + i * 1.7, 1.6, LOST_Z, .08, 3.15, .8, .015);
  for (const y of LOST_Y) for (const x of LOST_X) { b.box('felt', '#7c2438', x, y + .008, LOST_Z + .05, .78, .016, .6); b.box('plaster', CREAM, x, y - .035, LOST_Z + .41, .3, .075, .015); b.bulb(x, y + .68, LOST_Z + .28, .035, '#ffd592', 5); }
  // Under og over: alt folk har mistet
  for (let i = 0; i < 10; i++) { const x = -3.8 + i * .85; suitcase(b, x, .3, LOST_Z + .05, .62, rnd(.38, .5), .24, pick([RED, TEAL, '#8a5a2e', MUST, '#4a5a80']), rnd(-.08, .08)); if (i % 2) b.put('felt', G.sph, pick([RED, MUST, GREEN]), [x, 1.07, LOST_Z + .1], [.2, .13, .17]).put('felt', G.sphS, CREAM, [x, 1.22, LOST_Z + .1], .06); else b.box('felt', pick([MUST, TEAL, '#b5603a']), x, 1.1, LOST_Z + .1, .4, .3, .2, .06).put('wood', G.torH, DARK, [x, 1.25, LOST_Z + .1], [.12, .1, .1]); }
  // Paraplyer, bamse, ski og en trompet
  bucket(b, -4.45, 0, 3.1, .24, .5, BRASS); for (let i = 0; i < 6; i++) b.put('felt', G.coneS, pick(['#23365e', RED, '#1c1719', GREEN]), [-4.45 + rnd(-.1, .1), .85, 3.1 + rnd(-.1, .1)], [.055, .85, .055], [PI + rnd(-.12, .12), 0, rnd(-.12, .12)]).put('wood', G.torH, OAK, [-4.45 + i * .03, 1.32, 3.1], [.05, .06, .05]);
  b.k = 1; b.cast = true;
  b.push(3.2, 1.12, DEEP - .4, -.2).put('felt', G.sph, '#b07a40', [0, .17, 0], [.16, .18, .14]).put('felt', G.sph, '#b07a40', [0, .42, .02], .13).put('felt', G.sph, '#d9b078', [0, .38, .13], [.06, .05, .05]); for (const s of [-1, 1]) b.put('felt', G.sphS, '#b07a40', [s * .1, .53, 0], .05).put('gloss', G.sphS, '#120d0a', [s * .045, .45, .135], .015).put('felt', G.sph, '#b07a40', [s * .13, .05, .14], [.06, .06, .13]).put('felt', G.sph, '#b07a40', [s * .17, .22, .06], [.05, .11, .05], [-.6, 0, s * .5]); b.pop();
  b.put('brass', G.hemi, BRASS, [-.6, 1.13, DEEP - .3], .11).put('brass', G.sphS, BRASS, [-.6, 1.26, DEEP - .3], .025).box('wood', DARK, -1.5, 1.15, DEEP - .35, .7, .05, .5, .01).box('plaster', '#f0e4c4', -1.5, 1.185, DEEP - .35, .62, .03, .42, .01, [0, .05, 0]);
  b.push(1.6, 1.12, DEEP - .45, .3).box('felt', '#3a2a24', 0, .15, 0, .5, .3, .36, .06).pop();
  // Glemt bagasje på taket
  for (let i = 0; i < 8; i++) suitcase(b, -4 + i * 1.12, 4.62 - (i % 2 ? 0 : .02), DEEP - .5 - (i % 3) * .3, .9, rnd(.5, .85), .34, pick([RED, TEAL, '#8a5a2e', MUST, '#4a5a80', '#7a4a60']), rnd(-.3, .3));
  b.push(.2, 4.62, DEEP - .1, .1); for (const s of [-1, 1]) b.box('wood', '#c2762e', -.2 + s * .05, .9, .2, .07, 1.9, .02, .005, [0, 0, s * .06]); b.pop();
}

// ---------- Bygget rundt ----------
function shapeWall(b, w, topFn, holes, depth, mat, col) { // vegg med hull, trukket ut i dybden så vinduene får smyg
  const s = new THREE.Shape(); topFn(s); holes.forEach(h => s.holes.push(h)); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }), uv = g.attributes.uv, t = TILE[mat]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / t, uv.getY(i) / t); return g;
}
const EAVE = 10, RIDGE = 12.6, WX = [-23, -11.5, 0, 11.5, 23], WW = 4, SILL = 1.7, SPRING = 5;
function hall(b, col) {
  const plaster = '#d0a05c', slope = Math.atan((RIDGE - EAVE) / 20), sl = Math.hypot(20, RIDGE - EAVE);
  b.cast = false;
  // Nordvegg med fem buevinduer
  const holes = WX.map(x => { const p = new THREE.Path(); p.moveTo(x - WW, SILL); p.lineTo(x + WW, SILL); p.lineTo(x + WW, SPRING); p.absarc(x, SPRING, WW, 0, PI, false); p.lineTo(x - WW, SILL); return p; });
  b.put('plaster', shapeWall(b, 64, s => { s.moveTo(-32, 0); s.lineTo(32, 0); s.lineTo(32, EAVE); s.lineTo(-32, EAVE); }, holes, .7, 'plaster'), plaster, [0, 0, -20.7]);
  for (const x of WX) {
    const z = -20.35, fr = '#e6d2a4';
    b.box('wood', '#7c4a28', x, SILL - .06, -19.88, WW * 2 + .5, .14, .5, .03); b.put('glass', G.plane, '#fff', [x, (SILL + SPRING + WW) / 2, z], [WW * 2, SPRING + WW - SILL, 1]);
    b.put('wood', new THREE.TorusGeometry(WW - .06, .12, 6, 36, PI), fr, [x, SPRING, z], 1, [0, 0, 0], true); b.put('wood', new THREE.TorusGeometry(WW + .16, .17, 6, 36, PI), '#a5582f', [x, SPRING, -19.98], 1, [0, 0, 0], true); b.put('wood', new THREE.TorusGeometry(WW * .45, .07, 6, 24, PI), fr, [x, SPRING, z], 1, [0, 0, 0], true);
    for (const s of [-1, 1]) { b.box('wood', fr, x + s * (WW - .08), (SILL + SPRING) / 2, z, .2, SPRING - SILL, .2, .02).box('wood', '#a5582f', x + s * (WW + .16), (SILL + SPRING) / 2, -19.98, .32, SPRING - SILL + .1, .22, .03); b.box('wood', '#e4b352', x + s * (WW + .16), SPRING, -19.93, .46, .3, .32, .04); }
    b.box('wood', fr, x, SPRING, z, WW * 2, .2, .2, .02).box('wood', fr, x, (SILL + SPRING) / 2, z, .16, SPRING - SILL, .16, .02).box('wood', fr, x, SILL + .1, z, WW * 2, .2, .22, .02);
    for (const q of [-2, 2]) b.box('wood', fr, x + q, (SILL + SPRING) / 2, z, .09, SPRING - SILL, .1); for (const y of [2.8, 3.9]) b.box('wood', fr, x, y, z, WW * 2, .09, .1);
    for (let i = 1; i < 6; i++) { const a = i / 6 * PI, r = WW * .725; b.box('wood', fr, x + Math.cos(a) * r, SPRING + Math.sin(a) * r, z, WW * .55, .08, .09, 0, [0, 0, a]); }
    b.put('brass', G.sph, BRASS, [x, SPRING + WW + .2, -19.85], [.28, .34, .16]);
    // Snø som har lagt seg på utsiden, og en rød pute i vinduskarmen inne
    for (let i = 0; i < 9; i++) b.put('plaster', G.sph, SNOW, [x - 3.6 + i * .9, SILL + .1, z - .22], [.62, rnd(.14, .32), .2]); for (let i = 0; i < 6; i++) b.put('plaster', G.sph, SNOW, [x - 3.3 + i * 1.32, SPRING + .12, z - .14], [.55, .12, .1]);
    b.push(x, 0, 0); wreath(b, 0, SPRING + .2, -20.05, .5); for (const s of [-1, 1]) { b.put('brass', G.cone, BRASS, [s * 1.6, SILL + .12, -19.86], [.16, .16, .1]); for (let i = -3; i < 4; i++) { b.put('wood', G.cylS, CREAM, [s * 1.6 + i * .11, SILL + .34 - Math.abs(i) * .04, -19.86], [.02, .22, .02]); b.bulb(s * 1.6 + i * .11, SILL + .49 - Math.abs(i) * .04, -19.86, .032, '#ffcf7a', 5); } b.box('wood', RED, s * 1.6, SILL + .2, -19.86, .76, .05, .08, .01); } b.pop();
  }
  // Gavler øst og vest, og sørveggen med åpning mot perrongen
  const gable = () => shapeWall(b, 40, s => { s.moveTo(-20.7, 0); s.lineTo(20.7, 0); s.lineTo(20.7, EAVE); s.lineTo(0, RIDGE); s.lineTo(-20.7, EAVE); }, [], .7, 'plaster');
  b.put('plaster', gable(), plaster, [-32.7, 0, 0], 1, [0, PI / 2, 0]); b.put('plaster', gable(), plaster, [32, 0, 0], 1, [0, PI / 2, 0]);
  b.put('plaster', shapeWall(b, 64, s => { s.moveTo(-32, 0); s.lineTo(-6, 0); s.lineTo(-6, 4.1); s.quadraticCurveTo(0, 5.6, 6, 4.1); s.lineTo(6, 0); s.lineTo(32, 0); s.lineTo(32, EAVE); s.lineTo(-32, EAVE); }, [], .7, 'plaster'), plaster, [0, 0, 20]);
  for (const s of [-1, 1]) b.box('wood', '#a5582f', s * 6.1, 2.05, 19.93, .5, 4.1, .3, .05).box('wood', '#e4b352', s * 6.1, 4.12, 19.9, .7, .26, .42, .05).box('wood', '#e4b352', s * 6.1, .2, 19.9, .66, .4, .4, .05);
  { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([-6 + u * 12, 4.2 + 3 * u * (1 - u) * 1, 19.95]); } b.tube('wood', '#a5582f', pts, .17, 24, 7); }
  // Brystpanel, rosemalt frise og messinglist rundt hele hallen
  const panel = (x, z, len, ry) => { b.push(x, 0, z, ry); b.box('plank', '#8c3826', 0, .65, .05, len, 1.3, .1).box('wood', '#4a2018', 0, .12, .09, len, .24, .1, .02).box('wood', '#e4b352', 0, 1.33, .1, len, .09, .16, .02); const n = Math.max(1, Math.round(len / 6)); for (let i = 0; i < n; i++) b.sign('frise', (i - (n - 1) / 2) * len / n, 1.59, .04, len / n, .4); b.pop(); };
  panel(0, -20, 64, 0); for (const s of [-1, 1]) { panel(s * 19.15, 20, 25.5, PI); panel(s * 32, -17.6, 4.8, -s * PI / 2); panel(s * 32, -3, 4, -s * PI / 2); panel(s * 32, 14.6, 10.8, -s * PI / 2); }
  // Skrått plankehimling
  for (const s of [-1, 1]) b.box('plank', '#b07c4a', 0, (EAVE + RIDGE) / 2 + .1, s * 10, 65, .16, sl + .8, 0, [s * slope, 0, 0]);
  b.box('wood', '#5a341f', 0, RIDGE - .25, 0, 64, .5, .45, .04);
  for (const s of [-1, 1]) { b.box('wood', '#8a5832', 0, 9.05, s * 8, 64, .55, .5, .05); b.box('wood', '#8a5832', 0, EAVE - .1, s * 19.8, 64, .5, .4, .05); b.box('wood', '#8a5832', 0, 10.9, s * 14, 64, .26, .26, .03); for (let i = 0; i < 42; i++) b.box('wood', '#e4b352', -30.75 + i * 1.5, 8.7, s * 8, .22, .16, .56, .03); }
  // Takstoler: bindbjelke, kongestolpe, skråstag
  for (const x of [-22, -12, 0, 12, 22]) {
    b.box('wood', '#94603a', x, 9.5, 0, .46, .5, 40, .05, [0, rnd(-.004, .004), 0]).box('wood', '#94603a', x, 11, 0, .4, 2.7, .4, .05);
    for (const s of [-1, 1]) { b.box('wood', '#8a5832', x, (EAVE + RIDGE) / 2 - .22, s * 10, .36, .36, sl, .04, [s * slope, 0, 0]); b.box('wood', '#a86c40', x, 10.55, s * 4.1, .3, .3, 8, .04, [-s * -.27, 0, 0]).box('wood', '#a86c40', x, 10.2, s * 8, .34, 1.5, .34, .04); b.put('brass', G.sph, BRASS, [x, 9.5, s * 1.2], [.27, .12, .12]); }
    b.box('wood', '#e4b352', x, 9.5, 0, .54, .62, .7, .05);
  }
  // Pilastre og reiseplakater høyt på gavlene
  for (const s of [-1, 1]) { [-19.4, -4.6, 8.6, 19.4].forEach(z => { b.box('wood', '#a5582f', s * 31.9, 5, z, .3, 10, .5, .05).box('wood', '#e4b352', s * 31.85, 8.6, z, .44, .3, .7, .05); });
    [[-12, s < 0 ? 'p1' : 'p3'], [2, s < 0 ? 'p2' : 'p5'], [14, s < 0 ? 'p4' : 'p6']].forEach(([z, n]) => { b.push(s * 31.93, z > 10 ? 4.6 : 7.1, z, -s * PI / 2, 0, rnd(-.012, .012)); b.box('wood', DARK, 0, 0, 0, 2.9, 3.95, .12, .04).sign(n, 0, 0, .08, 2.62, 3.67, undefined, 1.15); b.cyl('brass', BRASS, 0, 2.2, .3, .03, .7, .03, 5, [PI / 2, 0, 0]).box('brass', BRASS, 0, 2.2, .62, 1.5, .1, .16, .04).box('glow', ['#ffd592', 3], 0, 2.14, .62, 1.3, .03, .1); b.pop(); }); }
  // Oppslag på sørveggen
  for (const [x, n, w, h] of [[-13.6, 'kart', 2.4, 1.8], [13.6, 'kart', 2.4, 1.8], [-24, 'p3', 1.5, 2.1], [-27, 'p6', 1.5, 2.1], [24, 'p1', 1.5, 2.1], [27, 'p5', 1.5, 2.1], [17.5, 'p2', 1.5, 2.1], [-18, 'p5', 1.5, 2.1]]) b.push(x, 3.1, 19.93, PI, 0, rnd(-.015, .015)).box('wood', DARK, 0, 0, 0, w + .2, h + .2, .1, .03).sign(n, 0, 0, .065, w, h).pop();
  for (const x of [-22.3, 22.3, -12, 12, -31.7, 31.7]) b.box('wood', '#a5582f', x, 6, 19.92, .5, 8, .26, .05).box('wood', '#e4b352', x, 8.6, 19.88, .7, .3, .4, .05); for (const s of [-1, 1]) { garland(b, [s * 12.2, 7.6, 19.6], [s * 22, 7.6, 19.6], 1.1); garland(b, [s * 22.6, 7.6, 19.6], [s * 31.4, 7.6, 19.6], 1.1); }
  for (const [n, x] of [['togene', -9.6], ['byen', 9.6]]) b.push(x, 5.2, 19.7, PI).box('wood', '#2d1b13', 0, 0, 0, 4.1, .82, .2, .04).sign(n, 0, 0, .12, 3.9, .69, undefined, 1.3).pop();
  col(-32.7, 32.7, -20.7, -19.85, 11); col(-32.7, -32, -20.7, 33.4, 11); col(32, 32.7, -20.7, 33.4, 11); col(-32.7, -5.85, 19.8, 20.7, 11); col(5.85, 32.7, 19.8, 20.7, 11);
  b.cast = true;
}
// Søyler i malt tre med åttekantet skaft og knekter opp mot bjelkene
function column(b, x, z, col) {
  b.box('plaster', '#9a8a72', x, .14, z, 1.2, .28, 1.2, .04).box('wood', '#6e2a1e', x, .72, z, .92, .9, .92, .05); for (let i = 0; i < 4; i++) b.push(x, .72, z, i * PI / 2).box('wood', '#e4b352', 0, 0, .465, .62, .62, .03, .01).sign('rose', 0, 0, .484, .54, .54).pop();
  b.box('wood', '#e4b352', x, 1.22, z, 1.02, .12, 1.02, .04); b.cyl('wood', '#2f665c', x, 4.6, z, .36, 6.7, .3, 8); for (const [y, r, c] of [[1.4, .43, '#e4b352'], [3, .385, RED], [3.12, .39, '#e4b352'], [6.4, .36, RED], [6.52, .37, '#e4b352'], [7.7, .42, '#e4b352']]) b.cyl('wood', c, x, y, z, r, .11, r, 8);
  b.cast = false; b.lathe('wood', '#e4b352', x, 7.8, z, [[.32, 0], [.36, .2], [.62, .75], [.7, .8], [.7, .98]], 8);
  for (const s of [-1, 1]) { b.tube('wood', '#a86c40', [[x + s * .3, 7.0, z], [x + s * .75, 7.9, z], [x + s * 1.7, 8.75, z]], .14, 8, 6); b.tube('wood', '#a86c40', [[x, 7.2, z + s * .3], [x, 8.2, z + s * .75], [x, 9.25, z + s * 1.7]], .14, 8, 6); }
  for (const s of [-1, 1]) { b.box('brass', BRASS, x, 3.75, z + s * .48, .05, .05, .35).lathe('gloss', '#e9d9b4', x, 3.5, z + s * .68, [[.05, .3], [.2, .05], [.22, 0], [.18, .02]], 10); b.bulb(x, 3.55, z + s * .68, .1, '#ffd08a', 5); }
  b.cast = true; col(x - .6, x + .6, z - .6, z + .6, 9);
}

// Møbler og stasjonsting i hallen
function furniture(b, col) {
  // Tigeren på sokkel, med et trinn der en liten katt kan sitte
  b.box('plaster', '#8f8070', 0, .12, -1.72, 5.2, .24, 3.0, .05).box('plaster', '#a08d74', 0, .52, -2, 4.3, .8, 1.9, .06).box('wood', '#e4b352', 0, .95, -2, 4.5, .1, 2.06, .03).box('wood', '#5a341f', 0, 1.03, -2, 4.2, .1, 1.8, .03).box('wood', '#6e2a1e', 0, .55, -1.02, 2.2, .46, .06, .02).box('plaster', '#a08d74', 0, .33, -.62, 1.5, .2, .66, .05).box('felt', RED, 0, .44, -.62, .8, .05, .5, .02);
  b.push(.1, 1.08, -2, 0, 0, 0, 1.02); tiger(b); b.pop(); col(-2.6, 2.6, -3.22, -.22, 2.6);
  b.cast = false; b.put('brass', new THREE.RingGeometry(4.55, 4.7, 48), '#c08a3a', [0, .008, -1.8], 1, [-PI / 2, 0, 0], true); b.put('brass', new THREE.RingGeometry(3.95, 4.02, 48), '#c08a3a', [0, .008, -1.8], 1, [-PI / 2, 0, 0], true); b.cast = true;
  // Hengende ur (viserne beveger seg og ligger utenfor bakingen)
  b.cast = false; b.cyl('brass', BRASS, 0, 9.3, 3, .05, 1.7, .05, 6); b.put('wood', G.cyl, '#5a2a1c', [0, 7.4, 3], [1.18, .5, 1.18], [PI / 2, 0, 0]); for (const s of [-1, 1]) { b.put('brass', G.torT, BRASS, [0, 7.4, 3 + s * .25], [1.13, 1.13, 1.3]); b.sign('ur', 0, 7.4, 3 + s * .262, 2.16, 2.16, [0, s < 0 ? PI : 0, 0], 1.6); } b.put('brass', G.cone, BRASS, [0, 8.68, 3], [.22, .35, .22]).put('brass', G.cone, BRASS, [0, 6.05, 3], [.18, .35, .18], [PI, 0, 0]);
  for (const s of [-1, 1]) b.tube('brass', BRASS, [[s * 1.15, 7.7, 3], [s * 1.45, 8.3, 3], [s * .8, 8.75, 3], [.1 * s, 8.8, 3]], .04, 14, 5);
  // Avgangstavlens kasse og stag
  b.box('wood', '#2d1b13', 0, 6.65, 19.35, 11, 3.5, .5, .08).box('wood', '#e4b352', 0, 8.46, 19.3, 11.4, .2, .7, .05).box('wood', '#e4b352', 0, 4.86, 19.3, 11.2, .14, .6, .04); for (const x of [-4.4, 4.4]) b.cyl('brass', BRASS, x, 9.4, 19.3, .05, 1.9, .05, 6); for (let i = 0; i < 23; i++) b.bulb(-5.28 + i * .48, 8.3, 19.05, .05, '#ffc56a', 4, i % 2);
  // Taklamper
  for (const [x, z] of [[-6.5, -13], [6.5, -13], [-17, -13.5], [17, -13.5], [-7, 3], [7, 3], [-17, 11.5], [17, 11.5], [-26, -3], [26, -3]]) pendant(b, x, 6.3 + rnd(-.1, .1), z, 11, 1.25);
  // Granbar mellom søylene
  for (const z of [-8, 8]) { garland(b, [-21.6, 5.9, z], [-12.4, 5.9, z], 1); garland(b, [12.4, 5.9, z], [21.6, 5.9, z], 1); garland(b, [-11.6, 8.5, z], [11.6, 8.5, z], .9, 24); } for (const s of [-1, 1]) garland(b, [s * 12, 5.9, 7.6], [s * 12, 5.9, -7.6], 1.1, 16);
  b.cast = true;
  // Benker
  for (const [x, z, r] of [[-6.6, -9.6, .02], [6.6, -9.6, -.03], [-6.4, 5.6, -.02], [6.4, 5.6, .03]]) { bench(b, x, z, r); col(x - 1.35, x + 1.35, z - .52, z + .52, 1.1); }
  bench(b, -26.6, 13.4, PI / 2); col(-27.12, -26.08, 12.05, 14.75, 1.1); bench(b, 27, 14.6, PI / 2); col(26.48, 27.52, 13.25, 15.95, 1.1);
  // Oppbevaringsskap: høye nok til å gjemme seg bak
  for (const [cx, cz, n] of [[-19.6, 14, 12], [19.4, 14.4, 10]]) { const w = n * .55; b.push(cx, 0, cz).box('wood', '#234a4a', 0, 1.18, 0, w + .1, 2.2, .86, .03).box('wood', '#e4b352', 0, 2.32, 0, w + .3, .12, 1.02, .03).box('wood', '#241812', 0, .06, 0, w, .12, .8);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const x = (i - (n - 1) / 2) * .55, y = .48 + j * .69, c = [TEAL, MUST, '#a5452c'][(i * 2 + j) % 3], ajar = rnd() < .06; b.box('gloss', c, x + (ajar ? .1 : 0), y, s * (ajar ? .52 : .44), .49, .63, .05, .015, [0, ajar ? .6 : 0, rnd(-.008, .008)]); if (!ajar) { b.put('brass', G.sphS, BRASS, [x + s * .17, y, s * .48], .028).box('plaster', CREAM, x, y + .2, s * .467, .16, .08, .01); for (let q = 0; q < 2; q++) b.box('gloss', '#1c1512', x, y - .16 - q * .06, s * .466, .24, .018, .01); } }
    suitcase(b, -w * .3, 2.38, 0, .9, .5, .4, '#8a5a2e', .15); suitcase(b, w * .22, 2.38, .05, .7, .42, .36, RED, -.2); b.pop(); col(cx - w / 2 - .12, cx + w / 2 + .12, cz - .52, cz + .52, 2.4); }
  // Billettautomater
  for (const x of [-11.4, -10.1, -8.8, 8.8, 10.1]) { b.push(x, 0, 19.35, PI + rnd(-.03, .03)).box('wood', '#8c2a1a', 0, 1, 0, 1, 2, .7, .07).box('wood', '#e4b352', 0, 2.04, 0, 1.1, .12, .8, .03).sign('billett', 0, 1.12, .362, .82, 1.4, undefined, 1.5).box('brass', BRASS, 0, .3, .37, .7, .16, .05, .02); b.bulb(0, 2.2, 0, .1, '#8fd06a', 3).pop(); } col(-11.95, -8.25, 18.9, 19.9, 2.1); col(8.25, 10.65, 18.9, 19.9, 2.1);
  // Plantekasser med små graner
  for (const [x, z] of [[-5.6, -18.9], [5.6, -18.9], [-28.6, -18.9]]) { b.box('wood', GREEN, x, .4, z, 1.3, .8, 1.1, .05).box('wood', '#e4b352', x, .8, z, 1.4, .09, 1.2, .03).box('felt', '#d9dfee', x, .82, z, 1.2, .1, 1, .04); b.sign('rose', x, .4, z + .56, .6, .6); fir(b, x, .7, z, 2.3, .72, 8, 11, .3); for (let i = 0; i < 9; i++) b.bulb(x + Math.cos(i * 2.4) * .6 * (1 - i * .085), 1.25 + i * .19, z + Math.sin(i * 2.4) * .6 * (1 - i * .085), .035, '#ffc56a', 5, i % 2); col(x - .72, x + .72, z - 1, z + .62, 2.4); }
  // Plakatsøyle, fotoautomat og piano
  b.cyl('wood', '#4a2018', -12.6, .2, -15.4, .92, .4, .88, 20).cyl('plaster', '#c9b286', -12.6, 1.6, -15.4, .78, 2.5, .78, 20).cyl('wood', '#e4b352', -12.6, 2.9, -15.4, .95, .16, .95, 20).lathe('gloss', TEAL, -12.6, 2.96, -15.4, [[.92, 0], [.8, .25], [.3, .6], [.1, .95], [0, 1.1]], 20).put('brass', G.sph, BRASS, [-12.6, 4.1, -15.4], .12); for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(.795, .795, 1.15, 5, 1, true, i * PI / 3, .92), u = at.uv['p' + (i + 1)], uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, u[0] + uv.getX(k) * (u[2] - u[0]), u[1] + uv.getY(k) * (u[3] - u[1])); b.put('print', g, ['#fff', 1], [-12.6, 1.65 + (i % 2) * .12, -15.4], 1, [0, 0, 0], true); } col(-13.5, -11.7, -16.3, -14.5, 3);
  b.push(12, 0, -18.9).box('wood', '#7a2430', -.55, 1.1, 0, 1.3, 2.2, 1.3, .06).box('wood', '#7a2430', .3, 2.06, 0, 2.6, .3, 1.3, .05).box('wood', '#7a2430', 1.52, 1.1, 0, .16, 2.2, 1.3, .03).box('wood', '#3a141a', .8, 1.05, -.55, 1.4, 2, .1).cyl('wood', OAK, .8, .3, 0, .24, .6, .24, 12); for (let i = 0; i < 9; i++) b.put('felt', G.cylS, i % 2 ? '#2f4a7a' : '#27406c', [.24 + i * .09, 1.3, .55], [.05, 1.35, .05]); b.sign('foto', .3, 2.36, .3, 2.4, .46, [-.1, 0, 0], 1.5).box('wood', '#e4b352', .3, 2.34, .2, 2.6, .56, .14, .03).sign('p5', -.55, 1.25, .665, .7, .98).box('glow', ['#ffe2a8', 2], .8, 1.7, -.48, .9, .06, .04).pop(); col(10.75, 13.65, -19.9, -18.2, 2.4);
  b.push(21, 0, -19).box('wood', '#4a2418', 0, .68, -.1, 1.7, 1.36, .5, .04).box('wood', '#5c2d1d', 0, 1.38, -.08, 1.8, .07, .6, .02).box('wood', '#4a2418', 0, .72, .28, 1.7, .14, .42, .03).box('gloss', '#f3e8cc', 0, .81, .32, 1.5, .04, .24, .008); for (let i = 0; i < 21; i++) if (i % 7 !== 2 && i % 7 !== 6) b.box('gloss', '#120d0c', -.7 + i * .07, .84, .26, .035, .04, .14); for (const s of [-1, 1]) b.box('wood', '#4a2418', s * .78, .34, .4, .1, .68, .1, .02).put('brass', G.cylS, BRASS, [s * .6, 1.5, .02], [.05, .16, .05]).bulb(s * .6, 1.66, .02, .035, '#ffcf7a', 5); b.box('plaster', '#f0e4c4', 0, 1.1, .2, .5, .34, .02, .005, [-.2, 0, 0]).cyl('wood', '#4a2418', 0, .24, .95, .06, .48, .06, 6).cyl('felt', RED, 0, .5, .95, .24, .1, .24, 12).pop(); col(20.05, 21.95, -19.9, -17.75, 1.5);
  // Bagasjetralle og glemte kofferter
  b.push(-20, 0, -18.2, .06).box('wood', '#8a5a2e', 0, .42, 0, 2.2, .1, 1.05, .02); for (const x of [-.75, .75]) for (const z of [-.42, .42]) b.put('gloss', G.cyl, '#1f1512', [x, .2, z], [.2, .07, .2], [PI / 2, 0, 0]).put('brass', G.sphS, BRASS, [x, .2, z + Math.sign(z) * .05], .05); b.tube('brass', BRASS, [[1.05, .45, -.42], [1.15, 1.2, -.4], [1.15, 1.35, 0], [1.15, 1.2, .4], [1.05, .45, .42]], .03, 16, 6); suitcase(b, -.5, .47, -.2, .95, .62, .36, '#4a5a80', .05); suitcase(b, .45, .47, -.18, .8, .75, .34, '#8a5a2e', -.08); suitcase(b, -.3, .47, .25, .8, .5, .3, RED, .1); suitcase(b, -.45, 1.09, -.15, .7, .4, .32, MUST, .12); b.pop(); col(-21.25, -18.7, -18.85, -17.55, 1.7);
  suitcase(b, -8.4, 0, 5.7, .62, .72, .28, TEAL, .4); suitcase(b, -8.75, 0, 5.4, .5, .5, .24, MUST, .2); col(-9.05, -8.05, 5.15, 6.0, .75); suitcase(b, 8.35, 0, -9.6, .6, .75, .3, '#7a4a60', -.3); col(8, 8.75, -9.85, -9.3, .8);
}
// Kaffeøya: rund stemning på firkantet disk, med messingmaskin og boller
function coffee(b, col) {
  b.push(16, 0, 0);
  for (const s of [-1, 1]) { b.box('wood', '#7a3f22', 0, .52, s * 1.25, 4.4, 1.04, .6, .05).box('wood', '#7a3f22', s * 1.9, .52, 0, .6, 1.04, 2.2, .05); for (let i = 0; i < 6; i++) b.box('wood', i % 2 ? '#e4b352' : CREAM, (i - 2.5) * .7, .56, s * 1.56, .58, .7, .05, .02); for (let i = 0; i < 4; i++) b.box('wood', i % 2 ? CREAM : '#e4b352', s * 2.21, .56, (i - 1.5) * .68, .05, .7, .56, .02); }
  for (const s of [-1, 1]) b.box('wood', OAK, 0, 1.08, s * 1.25, 4.7, .08, .8, .03).box('wood', OAK, s * 1.9, 1.085, 0, .8, .08, 2.4, .03);
  for (const x of [-2, 2]) for (const z of [-1.35, 1.35]) b.cyl('wood', RED, x, 2.05, z, .07, 1.95, .06, 8).put('brass', G.sph, BRASS, [x, 1.2, z], .1);
  b.cast = false; // baldakin
  b.box('wood', '#6b3b1d', 0, 3.15, 0, 4.9, .34, 3.4, .05); for (const s of [-1, 1]) { b.sign('kaffe', 0, 3.17, s * 1.72, 2.6, .34, [0, s < 0 ? PI : 0, 0], 1.6); for (let i = 0; i < 12; i++) b.put('felt', G.disc, i % 2 ? '#8a4a28' : CREAM, [(i - 5.5) * .41, 2.93, s * 1.705], [.205, .2, 1]); for (let i = 0; i < 8; i++) b.put('felt', G.disc, i % 2 ? '#8a4a28' : CREAM, [s * 2.455, 2.93, (i - 3.5) * .42], [.21, .2, 1], [0, PI / 2, 0]); for (let i = 0; i < 11; i++) b.bulb((i - 5) * .47, 3.36, s * 1.68, .05, '#ffc56a', 4.5, i % 2); }
  b.lathe('gloss', '#f1e4cb', 0, 3.34, 0, [[0, 0], [.5, 0], [.78, 1.25], [.82, 1.3], [.86, 1.3], [.86, 1.42], [.3, 1.55], [0, 1.55]], 20).cyl('felt', '#8a4a28', 0, 3.95, 0, .66, .55, .73, 20); // kjempekopp på taket
  b.cast = true;
  b.push(-.9, 1.12, -1.2).box('brass', '#d08a4a', 0, .32, 0, 1.1, .64, .5, .08).put('brass', G.hemi, '#e0ac4c', [0, .64, 0], [.3, .34, .22]).put('brass', G.sphS, RED, [0, 1.0, 0], .05); for (const s of [-1, 0, 1]) b.put('gloss', G.cylS, '#1c1512', [s * .3, .3, -.3], [.03, .2, .03], [1.2, 0, 0]).put('brass', G.cylS, BRASS, [s * .3, .3, .28], [.05, .08, .05]); b.pop();
  for (let i = 0; i < 16; i++) cup(b, .3 + (i % 4) * .13, 1.12 + (i / 8 | 0) * .13, -1.3 + (i / 4 | 0) % 2 * .13);
  for (let j = 0; j < 2; j++) { b.cyl('brass', BRASS, .7 + j * .9, 1.2, 1.25, .04, .16, .04, 8).cyl('gloss', CREAM, .7 + j * .9, 1.29, 1.25, .34, .03, .34, 18); for (let i = 0; i < 8; i++) { const a = i / 7 * PI * 2, r = i === 7 ? 0 : .21; b.put('felt', G.sph, '#c98540', [.7 + j * .9 + Math.cos(a) * r, 1.36 + (i === 7 ? .08 : 0), 1.25 + Math.sin(a) * r], [.1, .065, .1]).put('gloss', G.sphS, j ? '#f0c83c' : '#f6efe0', [.7 + j * .9 + Math.cos(a) * r, 1.41 + (i === 7 ? .08 : 0), 1.25 + Math.sin(a) * r], [.05, .03, .05]); } }
  b.push(-1.2, 1.12, 1.3).box('wood', DARK, 0, .38, 0, .84, .84, .06, .02, [-.15, 0, 0]).sign('kaffemeny', 0, .385, .04, .76, .76, [-.15, 0, 0], 1.2).pop(); for (let i = 0; i < 5; i++) cup(b, 1.85, 1.12, -.6 + i * .28, 1.1);
  for (const x of [-.8, .8]) { b.cyl('brass', BRASS, x, 2.85, 0, .01, .5, .01, 4); b.bulb(x, 2.55, 0, .13, '#ffd592', 5); }
  b.pop(); col(13.6, 18.4, -1.72, 1.72, 3.2);
}
function christmasTree(b, col) {
  b.push(-16, 0, 0); b.put('wood', G.tub, '#6e2a1e', [0, .4, 0], [.95, .8, .95]).put('brass', G.torT, BRASS, [0, .66, 0], [.92, .92, 1], [PI / 2, 0, 0]).put('felt', G.cyl, '#d9dfee', [0, .8, 0], [.92, .08, .92]);
  fir(b, 0, .2, 0, 7.4, 2.35, 13, 24, .22);
  const on = (u, a, k = 1) => { const r = 2.3 * (1 - u * .92) * k; return [Math.cos(a) * r, 1.15 + u * 5.9 - r * .16, Math.sin(a) * r]; };
  for (let i = 0; i < 120; i++) b.bulb(...on(i / 124, i * 2.4, .98), .055, pick(['#ffc56a', '#ffc56a', '#ff8a5a']), 5, i % 2); for (let i = 0; i < 70; i++) b.put('gloss', G.sph, pick([RED, RED, BRASS, CREAM, TEAL]), on(i / 78, i * 2.4 + 1, 1.0), rnd(.09, .15));
  for (let i = 0; i < 20; i++) { const p = on(i / 24, i * 1.9 + .5, 1.02); b.push(...p, -i * 1.9 - .5 + PI / 2).box('felt', RED, 0, 0, 0, .2, .2, .03, .02, [0, 0, .78]).put('felt', G.torH, CREAM, [0, .13, 0], .08).pop(); } // julekurver
  { const p = []; for (let i = 0; i < 90; i++) p.push(on(i / 94, i * .42, 1.0)); b.tube('brass', BRASS, p, .022, 240, 4); }
  b.push(0, 7.5, 0); for (let i = 0; i < 5; i++) b.put('glow', G.coneS, ['#ffc24a', 2.2], [Math.sin(i * PI * .4) * .24, Math.cos(i * PI * .4) * .24, 0], [.12, .42, .06], [0, 0, -i * PI * .4]); b.put('brass', G.sph, BRASS, [0, 0, 0], [.16, .16, .1]).pop();
  for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2 + rnd(-.1, .1), r = rnd(1.15, 1.45); gift(b, Math.cos(a) * r, 0, Math.sin(a) * r, rnd(.3, .52), pick([RED, GREEN, MUST, TEAL, CREAM, '#6a4a80']), pick([CREAM, BRASS, RED])); }
  b.pop(); col(-17.75, -14.25, -1.75, 1.75, 1.8);
}

// Perrongen: dekke, tak med snekkerglede, benker, lykter og snø i kanten
function platform(b, col) {
  b.cast = false;
  b.box('plaster', '#8d8078', 0, -.52, 27.1, 66, 1.04, 12.75); for (let i = 0; i < 32; i++) b.box('plaster', '#6a5e5a', -31 + i * 2, .003, 27.1, .05, .012, 12.6); for (const z of [23.6, 27.2, 30.6]) b.box('plaster', '#6a5e5a', 0, .003, z, 64, .012, .05);
  b.box('gloss', '#e0a830', 0, .008, 32.1, 64, .02, .22).box('plaster', CREAM, 0, .02, 33.25, 64.4, .1, .42, .03);
  for (let i = 0; i < 46; i++) b.put('plaster', G.sph, SNOW, [rnd(-32, 32), 0, rnd(32.5, 33.3)], [rnd(.4, 1.5), rnd(.05, .16), rnd(.2, .45)]);
  for (const s of [-1, 1]) b.box('plank', '#8c3e2a', s * 19, .7, 20.76, 26, 1.4, .1).box('wood', '#e4b352', s * 19, 1.44, 20.8, 26, .08, .16, .02); // lav nok til at porten glir foran
  b.box('brass', '#c08a3a', 0, .004, 20.65, 11.8, .03, .5); // dørterskel mellom hall og perrong
  // Tak
  b.box('plank', '#6b4a30', 0, 5.75, 26.3, 64.5, .12, 11.4, 0, [.075, 0, 0]).box('wood', '#8a5832', 0, 5.33, 29.4, 64, .3, .26, .03).box('wood', '#5a341f', 0, 5.75, 23.4, 64, .3, .26, .03); for (let i = 0; i < 17; i++) b.box('wood', '#7a4a2a', -32 + i * 4, 5.62, 26.3, .18, .24, 11.2, .02, [.075, 0, 0]);
  b.box('wood', '#e4d0a0', 0, 5.3, 31.95, 64.5, .24, .1, .02); for (let i = 0; i < 108; i++) { const x = -32 + i * .6; b.put('wood', G.coneS, i % 2 ? '#e4d0a0' : '#c98a4a', [x, 5.02, 31.95], [.26, .46, .05], [PI, 0, 0]); if (rnd() < .6) b.put('gloss', G.coneS, '#cfe0ff', [x + .25, 5.03 - .1, 32.03], [.035, rnd(.2, .7), .035], [PI, 0, 0]); }
  for (let i = 0; i < 40; i++) b.put('plaster', G.sph, SNOW, [-32 + i * 1.65, 5.5, 31.9], [1.1, rnd(.14, .3), .4]);
  b.cast = true;
  for (const x of [-24, -12, 12, 24]) { const z = 29.4; b.box('wood', '#6e2a1e', x, .4, z, .5, .8, .5, .04).cyl('wood', '#2f665c', x, 2.9, z, .16, 4.6, .13, 8).box('wood', '#e4b352', x, .84, z, .58, .1, .58, .02); for (const s of [-1, 1]) b.tube('wood', '#a86c40', [[x + s * .12, 3.9, z], [x + s * .4, 4.7, z], [x + s * 1.2, 5.15, z]], .08, 8, 5).tube('wood', '#a86c40', [[x, 3.9, z + s * .12], [x, 4.7, z + s * .4], [x, 5.2, z + s * 1.2]], .08, 8, 5); garland(b, [x - .01, 3.6, z - .2], [x + .01, 3.6, z + .2], .3, 3); col(x - .3, x + .3, z - .3, z + .3, 5); }
  for (const [x, n] of [[-17, 'spor3'], [17, 'spor3'], [0, 'oslo'], [6.2, 'spor4']]) if (n !== 'spor4') { b.push(x, 4.2, 29.4); for (const s of [-1, 1]) b.cyl('brass', BRASS, s * .7, .65, 0, .02, .9, .02, 4); b.box('wood', '#2d1b13', 0, 0, 0, 2.2, .66, .14, .03).sign(n, 0, 0, .08, 2.05, .56, undefined, 1.6).sign(n, 0, 0, -.08, 2.05, .56, [0, PI, 0], 1.6).pop(); }
  for (const x of [-28, -20, -8, 8, 20, 28]) pendant(b, x, 4.35, 26, 5.6, .7);
  for (const x of [-18, 18]) { bench(b, x, 22.2, 0); col(x - 1.35, x + 1.35, 21.68, 22.72, 1.1); } bench(b, -5.5, 29.4, .02); col(-6.9, -4.1, 28.85, 29.95, 1.1);
  b.push(24.5, 0, 22.2, .1).box('wood', '#8a5a2e', 0, .42, 0, 2.2, .1, 1.05, .02); for (const x of [-.75, .75]) for (const z of [-.42, .42]) b.put('gloss', G.cyl, '#1f1512', [x, .2, z], [.2, .07, .2], [PI / 2, 0, 0]); suitcase(b, -.5, .47, 0, .95, .72, .4, RED, .05); suitcase(b, .5, .47, .05, .8, .55, .36, TEAL, -.1); suitcase(b, .45, 1.02, .05, .7, .4, .32, '#8a5a2e', .12); gift(b, -.5, 1.2, 0, .4, GREEN, CREAM); b.pop(); col(23.3, 25.7, 21.5, 22.9, 1.6);
  for (const [x, n] of [[-24, 'p2'], [-13, 'p1'], [13, 'p4'], [29, 'p3']]) b.push(x, 2.85, 20.78, 0, 0, rnd(-.02, .02)).box('wood', DARK, 0, 0, 0, 1.7, 2.3, .1, .03).sign(n, 0, 0, .06, 1.5, 2.1).pop();
  for (const s of [-1, 1]) { b.box('plank', '#7a3524', s * 32.2, 1.5, 27, .3, 3, 12.6).box('wood', '#e4b352', s * 32.1, 3.05, 27, .5, .12, 12.7, .03); for (let i = 0; i < 9; i++) b.put('plaster', G.sph, SNOW, [s * 32.1, 3.12, 21.4 + i * 1.4], [.32, .16, .85]); }
  // Snømann, sparkstøtting, postsekker og graner i tønner
  b.push(-26.5, 0, 31.2, 2.6); for (const [y, q] of [[.42, .52], [1.1, .38], [1.6, .26]]) b.put('plaster', G.sphL, '#c9d6f4', [0, y, 0], q); b.put('felt', G.cone, '#e07a24', [0, 1.6, .36], [.045, .3, .045], [PI / 2, 0, 0]).put('felt', G.tor, RED, [0, 1.38, 0], [.25, .25, .4], [PI / 2, 0, 0]).box('felt', RED, .14, 1.16, .32, .13, .4, .05, .01).cyl('felt', '#1c1719', 0, 1.82, 0, .34, .04, .34, 14).cyl('felt', '#1c1719', 0, 2.02, 0, .2, .4, .22, 14); for (const s of [-1, 1]) b.put('gloss', G.sphS, '#120d0c', [s * .09, 1.68, .23], .032).tube('wood', DARK, [[s * .3, 1.15, 0], [s * .6, 1.35, .05], [s * .85, 1.6, .05]], .022, 5, 4); for (let i = 0; i < 3; i++) b.put('gloss', G.sphS, '#120d0c', [0, .92 + i * .15, .36 - Math.abs(i - 1) * .02], .03); b.pop(); col(-27.1, -25.9, 30.6, 31.8, 2);
  b.push(10.4, 0, 22, -.5); for (const s of [-1, 1]) b.tube('brass', '#8a8a92', [[s * .2, .04, -1], [s * .2, .03, .6], [s * .2, .14, .95], [s * .2, .3, 1.05]], .018, 14, 4).tube('wood', OAK, [[s * .2, .05, -.1], [s * .2, .6, -.16], [s * .2, 1.05, -.3]], .025, 8, 5).cyl('wood', OAK, s * .2, .25, .4, .02, .45, .02, 5); b.box('wood', RED, 0, .47, .15, .46, .05, .55, .01).cyl('wood', OAK, 0, 1.05, -.3, .024, .56, .024, 6, [0, 0, PI / 2]); gift(b, 0, .5, .15, .3, GREEN, CREAM); b.pop(); col(9.9, 10.9, 21.3, 22.8, 1.1);
  for (const [x, z, q] of [[-22.2, 21.6, .4], [-21.6, 21.5, .34], [-21.9, 22.1, .36], [-21.8, 21.7, .34]]) { const y = q === .34 && x === -21.8 ? .62 : 0; b.lathe('felt', '#b59a6a', x, y, z, [[0, 0], [q, .04], [q * 1.05, .3], [q * .7, .58], [q * .22, .68], [q * .35, .8]], 10).put('felt', G.torT, RED, [x, y + .68, z], q * .24, [PI / 2, 0, 0]); } col(-22.7, -21.2, 21.1, 22.5, 1.3);
  for (const x of [-10.5, 7.4, 30.6]) { const z = x > 30 ? 30.8 : 22; if (x === 7.4) continue; b.put('wood', G.tub, '#7a3f22', [x, .34, z], [.5, .68, .5]).put('brass', G.torT, BRASS, [x, .52, z], [.47, .47, .8], [PI / 2, 0, 0]); fir(b, x, .5, z, 2.4, .75, 8, 11, .4); for (let i = 0; i < 12; i++) b.bulb(x + Math.cos(i * 2.4) * .66 * (1 - i * .07), 1.05 + i * .15, z + Math.sin(i * 2.4) * .66 * (1 - i * .07), .038, '#ffc56a', 5, i % 2); col(x - .55, x + .55, z - .55, z + .55, 2.5); }
  // Veggen over panelet: lykter og en lang girlander
  for (const s of [-1, 1]) for (const x of [9.5, 16.5, 23]) garland(b, [s * x, 4.4, 20.95], [s * (x + 6.4), 4.4, 20.95], .7, 9);
  col(-32.7, 32.7, 33, 38, 6);
}
// Utenfor: snødekt mark, skinner, lykter, små kulissehus og graner
function outside(b) {
  b.cast = false; const blue = '#7f95cf';
  b.box('plaster', blue, 0, -.6, -42, 150, .5, 43).box('plaster', '#6f84bd', 0, -1.35, 52, 160, .5, 40).box('plaster', '#6f84bd', 0, -1.2, 34.7, 160, .3, 4);
  for (const z of [34.6, 36.2]) b.box('brass', '#8a7a78', 0, -.93, z, 150, .12, .1); for (let i = 0; i < 88; i++) b.box('wood', '#4a3328', -66 + i * 1.5, -1.02, 35.4, .3, .12, 2.7, .02);
  b.box('plaster', '#6d625f', 0, -.5, 41, 90, 1, 3.4); for (let i = 0; i < 40; i++) b.put('plaster', G.sph, SNOW, [-44 + i * 2.25, .02, rnd(40, 42)], [rnd(1.2, 2.2), rnd(.12, .32), 1.1]);
  for (let i = 0; i < 26; i++) b.put('plaster', G.sph, '#93a8de', [rnd(-45, 45), -.4, rnd(-23, -32)], [rnd(1.5, 4.5), rnd(.25, .8), rnd(1, 2)]);
  const lamp = (x, y, z) => { b.cyl('gloss', '#141a22', x, y + 2, z, .07, 4, .05, 6).put('gloss', G.cone, '#141a22', [x, y + 4.55, z], [.34, .3, .34]).put('plaster', G.sph, SNOW, [x, y + 4.68, z], [.3, .12, .3]); b.bulb(x, y + 4.2, z, .22, '#ffc56a', 5); };
  for (const x of [-27, -15, -5.5, 5.5, 17, 28]) lamp(x, -.35, -25.5); for (const x of [-30, -15, 0, 15, 30]) lamp(x, 0, 41);
  for (let i = 0; i < 15; i++) { const x = -44 + i * 6.3 + rnd(-1, 1), z = rnd(-35, -30); if (i % 3) fir(b, x, -.4, z, rnd(3, 5.4), rnd(1, 1.6), 7, 10, .8); fir(b, x + 2, 0, rnd(43, 47), rnd(3, 6), rnd(1, 1.7), 7, 9, .8); }
  for (let i = 0; i < 11; i++) { const x = -46 + i * 9.2, w = rnd(5, 7), h = rnd(4.5, 8.5), c = pick(['#8a3a30', '#b08a48', '#3f6474', '#6a5478', '#8a5a48']); b.push(x, -.4, -44 + rnd(-2, 2), rnd(-.12, .12), 0, rnd(-.012, .012)).box('plank', c, 0, h / 2, 0, w, h, 5).put('plaster', new THREE.CylinderGeometry(1, 1, 1, 3), SNOW, [0, h + w * .15, 0], [w * .64, 5.5, w * .3], [-PI / 2, 0, 0]); b.put('plank', new THREE.CylinderGeometry(1, 1, 1, 3), c, [0, h + w * .125, .12], [w * .57, 5.5, w * .25], [-PI / 2, 0, 0]); for (let a = -1; a < 2; a++) for (let y = 1.2; y < h - .5; y += 1.7) { const on = rnd() < .7; b.box('wood', CREAM, a * w * .3, y, 2.52, .95, 1.25, .06).box('glow', on ? ['#ffb850', rnd(1, 1.7)] : ['#101a3a', 1], a * w * .3, y, 2.56, .75, 1.05, .04).box('wood', CREAM, a * w * .3, y, 2.6, .06, 1.05, .03).box('wood', CREAM, a * w * .3, y, 2.6, .75, .06, .03); } b.box('plank', '#5a2a22', w * .28, h + w * .3, 0, .6, 1.6, .6).put('plaster', G.sph, SNOW, [w * .28, h + w * .3 + .8, 0], [.42, .16, .42]).pop(); }
  b.cast = true;
}
// Toget: rødt lokomotiv og to vogner med folk i vinduene
function train(b) {
  const car = (x, len, nose) => {
    b.push(x, 0, 0).box('gloss', '#b22a1c', 0, 1.35, 0, len, 2.9, 3.1, .42).box('gloss', '#7a1d14', 0, .1, 0, len - .3, .7, 2.9, .1).box('gloss', CREAM, 0, 2.86, 0, len - .7, .14, 2.72, .05).box('gloss', '#4a4a52', 0, 2.95, 0, len - .5, .3, 2.2, .14).box('gloss', CREAM, 0, .82, -1.54, len - .9, .13, .06).box('gloss', CREAM, 0, .62, -1.54, len - .9, .04, .06);
    for (let i = 0; i < len / 1.4; i++) b.put('plaster', G.sph, SNOW, [-len / 2 + 1 + i * 1.38, 3.08, 0], [1, .14, 1]);
    const n = nose ? 5 : 7, wdt = (len - 4.6) / n; for (let i = 0; i < n; i++) { const wx = (i - (n - 1) / 2) * wdt + (nose ? .7 : 0); b.box('wood', '#e4b352', wx, 1.72, -1.54, wdt - .28, 1.12, .07, .03).box('glow', ['#ffb858', 1.5], wx, 1.72, -1.56, wdt - .42, .98, .06); b.sign('vindu', wx, 1.72, -1.6, wdt - .42, .98, [0, PI, 0], 1.9); }
    for (const s of nose ? [-1] : [-1, 1]) b.box('wood', '#8e2015', s * (len / 2 - 1.25), 1.25, -1.55, 1.05, 2.3, .07, .03).box('wood', '#e4b352', s * (len / 2 - 1.25), 1.75, -1.58, .62, .86, .05, .03).box('glow', ['#ffb858', 1.5], s * (len / 2 - 1.25), 1.75, -1.6, .5, .74, .04).put('brass', G.sphS, BRASS, [s * (len / 2 - 1.62), 1.1, -1.62], .05).box('wood', DARK, s * (len / 2 - 1.25), .02, -1.62, 1.1, .06, .3, .01);
    for (const s of [-1, 1]) for (const q of [-.6, .6]) b.put('gloss', G.cyl, '#1b1716', [s * (len / 2 - 2.6) + q, -.45, -1], [.44, .14, .44], [PI / 2, 0, 0]).put('brass', G.torT, '#b08a4a', [s * (len / 2 - 2.6) + q, -.45, -1.08], .36).put('brass', G.sphS, BRASS, [s * (len / 2 - 2.6) + q, -.45, -1.1], .1);
    b.box('gloss', '#2a2220', -len / 2 - .2, .15, 0, .5, 1.2, 1.2, .05).pop();
  };
  car(-17.5, 16, 0); car(-1, 16, 0); car(14.4, 14, 1);
  b.push(21.4, 0, 0).box('gloss', '#b22a1c', -.2, .85, 0, 1.9, 1.9, 2.9, .5).box('glow', ['#8fb4e8', .7], -.16, 2.15, 0, .5, .8, 2.2, .1).box('gloss', CREAM, .72, .8, 0, .08, .14, 2.4, .03).box('gloss', '#4a1410', .5, -.4, 0, .6, .5, 2.8, .1).put('brass', G.torT, BRASS, [.76, 1.05, 0], [.3, .3, .5], [0, PI / 2, 0]); for (const z of [-.95, .95]) b.put('brass', G.cyl, BRASS, [.68, .6, z], [.24, .2, .24], [0, 0, PI / 2]).put('glow', G.sph, ['#fff0c0', 5], [.78, .6, z], [.1, .19, .19]); b.pop();
  b.sign('oslo', 12.5, .36, -1.57, 1.4, .3, [0, PI, 0]); b.tube('gloss', '#2a2220', [[12, 3.1, -.5], [13.2, 3.9, 0], [12, 4.6, 0]], .04, 10, 5).box('gloss', '#2a2220', 12, 4.62, 0, .1, .06, 1.7);
}

// ---------- Avgangstavla ----------
const RUTER = [['Bergen', 3, 7], ['Drammen', 4, 11], ['Trondheim', 1, 16], ['Moss', 9, 22], ['Lillehammer', 6, 27], ['Hamar', 5, 34], ['Bergen (natt)', 3, 58]], MERK = ['Forsinket', '', 'Innstilt', '', 'Forsinket', '', 'Ta med lue'];
function drawBoard(g, w, h, now) {
  seed = 99; g.fillStyle = '#0f1512'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,240,200,${rnd(0, .025)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(20, 180), 2); }
  g.fillStyle = '#d9a03a'; g.fillRect(0, 0, w, 98); letters(g, 'AVGANGER', 60, 53, 78, '#1c120a', { left: 1, sp: 12, wob: .015 }); letters(g, `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, w - 170, 53, 74, '#1c120a', { wob: .01 });
  for (const [t, x] of [['TID', 60], ['TIL', 330], ['SPOR', 1090], ['MERKNAD', 1330]]) letters(g, t, x, 126, 34, '#c9b27a', { left: 1, wob: .01 });
  RUTER.forEach(([til, spor, min], i) => { const y = 188 + i * 66, d = new Date(now.getTime() + min * 6e4), m = MERK[i], out = m === 'Innstilt'; g.fillStyle = i % 2 ? '#141c18' : '#1c2621'; g.fillRect(24, y - 31, w - 48, 62);
    const c = out ? '#9a8c6c' : '#ffdf9a', o = { left: 1, wob: .012 }; letters(g, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, 60, y + 2, 52, c, o); letters(g, til, 330, y + 2, 54, c, o); letters(g, '' + spor, 1130, y + 2, 52, c, o); if (m) letters(g, m, 1330, y + 2, 48, out ? '#ff5a3c' : i === 6 ? '#9fe0a4' : '#ffa63a', o); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(24, y, w - 48, 2); });
}

// ================= Alt settes sammen =================
export function buildWorld(scene) {
  seed = 4711; makeTextures(); makePrints(); makeMaterials();
  scene.background = new THREE.Color('#14224a'); scene.fog = new THREE.Fog('#3a3352', 42, 150);
  const root = new THREE.Group(); root.name = 'verden'; scene.add(root);
  const colliders = [], col = (x0, x1, z0, z1, h) => { const c = { x0, x1, z0, z1, h }; colliders.push(c); return c; };
  const own = (x, z, build, ry = 0) => { const g = new THREE.Group(), b = new Bygg(); build(b); b.bake(g); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g; };

  // Alt som står stille
  const b = new Bygg(); b.zones = true;
  // Gulvet får malte lyspytter under lampene i stedet for ekte lys
  { const g = new THREE.PlaneGeometry(65, 41.2, 65, 41).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv, c = [], pools = [[-6.5, -13], [6.5, -13], [-17, -13.5], [17, -13.5], [-7, 3], [7, 3], [-17, 11.5], [17, 11.5], [-25.5, -10], [-25.5, 4], [25.5, -10], [25.5, 4], [0, 12.5], [-16, 0], [16, 0]];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); uv.setXY(i, x / 8, z / 8); let k = .62; for (const q of pools) k += .62 * Math.exp(-((x - q[0]) ** 2 + (z - q[1]) ** 2) / 15); const w = smooth(-12, -20, z) * .35; c.push(k * (1 - w * .5), k * (1 - w * .15) * .97, k * (.92 + w)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.cast = false; b.put('floor', g, 0, [0, 0, 0], 1, [0, 0, 0], true); b.cast = true; }
  hall(b, col); for (const x of [-22, -12, 12, 22]) for (const z of [-8, 8]) column(b, x, z, col);
  furniture(b, col); coffee(b, col); christmasTree(b, col); platform(b, col); outside(b);
  for (const [fn, x, z, front] of [[kiosk, -32, -10, .35], [polser, -32, 4, .1], [blomster, 32, -10, .55], [hittegods, 32, 4, .1]]) { b.push(x, 0, z, x < 0 ? PI / 2 : -PI / 2); fn(b); b.pop(); const f = DEEP + front; x < 0 ? col(-32, -32 + f, z - 5.1, z + 5.1, 4.5) : col(32 - f, 32, z - 5.1, z + 5.1, 4.5); }
  b.bake(root);

  // Malt bakteppe rundt hele settet
  T.sky.repeat.set(3, 1); T.sky.offset.x = .13; const sky = new THREE.Mesh(new THREE.CylinderGeometry(74, 74, 46, 48, 1, true), new THREE.MeshBasicMaterial({ map: T.sky, side: THREE.BackSide, fog: false })); sky.position.set(0, 17, 4); root.add(sky);
  // Snø ute, i to felt. Hele feltet synker og hopper tilbake, så ingen punkter må regnes ut.
  const FALL = 14, snowMat = new THREE.PointsMaterial({ map: T.flake, size: .17, transparent: true, depthWrite: false, color: '#e6eeff', opacity: .9 });
  const snow = [[-36, -21.2, 900], [32.6, 46, 900]].map(([z0, z1, n]) => { const p = []; for (let i = 0; i < n; i++) { const x = rnd(-36, 36), y = rnd(0, FALL), z = rnd(z0, z1); p.push(x, y, z, x, y + FALL, z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, snowMat); m.frustumCulled = false; root.add(m); return m; });

  // Avgangstavla tegnes på nytt hvert minutt
  const bc = document.createElement('canvas'); bc.width = 1900; bc.height = 620; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 3.39), new THREE.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: '#fff', emissiveIntensity: .75, roughness: .6 })); board.position.set(0, 6.65, 19.08); board.rotation.y = PI; root.add(board);
  // Urviserne, ett sett på hver side
  const hands = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(0, 7.4, 3 + s * .29); if (s < 0) g.rotation.y = PI; const mk = (l, w, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, .02).translate(0, l * .4, z), new THREE.MeshStandardMaterial({ color: '#1d1512', roughness: .5 })); g.add(m); return m; }; const r = { h: mk(.62, .1, 0), m: mk(.92, .06, .025) }; root.add(g); return r; });

  // Pappesker å gjemme seg i
  const boxes = [[-30.9, -18.75, .1], [30.9, -18.7, -.15], [-30.95, 18.7, .2], [30.9, 18.7, -.1], [-31, -3, .08], [31, 21.9, .12]].map(([x, z, ry]) => ({ x, z, mesh: own(x, z, b => {
    const c = '#c08a4e', w = .95, h = .78; b.box('plaster', '#9a6a38', 0, .015, 0, w, .03, w); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, i * PI / 2).box('plaster', c, 0, h / 2, w / 2, w, h, .025).box('plaster', '#cf9c60', 0, h + (i % 2 ? -.03 : .08), w / 2 + .15, w * .96, .025, .36, 0, [i % 2 ? .5 : -.45, 0, rnd(-.04, .04)]).pop(); }
    for (let i = 0; i < 4; i++) b.push(0, 0, 0, i * PI / 2).sign('forsiktig', .05, .42, w / 2 + .015, .56, .34, [0, 0, .04]).pop(); }, ry) }));

  // Ting en katt gjerne dytter ned på folk
  const push = (x, z, r, h, label, build) => ({ x, z, label, mesh: own(x, z, build), collider: col(x - r, x + r, z - r, z + r, h) });
  const pushables = [
    push(23.6, -12.6, .34, 1.8, 'Blomsterkrukke', b => { b.box('wood', '#e4b352', 0, .05, 0, .6, .1, .6, .02).cyl('wood', '#6e2a1e', 0, .5, 0, .2, .84, .16, 10).box('wood', '#e4b352', 0, .95, 0, .52, .08, .52, .02).lathe('gloss', '#b5603a', 0, .99, 0, [[0, 0], [.16, 0], [.25, .34], [.28, .36], [.28, .42], [.22, .42]], 16).put('felt', G.disc, '#3a2415', [0, 1.38, 0], .23, [-PI / 2, 0, 0]); flowers(b, 0, 1.36, 0, .22, .42, 22, [RED, '#d8432f', '#f3e6d0']); }),
    push(-6.6, 13, .5, 1.9, 'Koffertstabel', b => { [[1, .3, .62, '#6b4426'], [.92, .32, .58, TEAL], [.8, .28, .52, RED], [.72, .3, .48, MUST], [.56, .24, .4, '#4a5a80'], [.42, .22, .34, '#7a4a60']].reduce((y, [w, h, d, c], i) => { b.push(rnd(-.05, .05), y, rnd(-.03, .03), rnd(-.22, .22)).box('felt', c, 0, h / 2, 0, w, h, d, .045); for (const s of [-1, 1]) b.box('wood', '#4a2a18', s * w * .28, h / 2, 0, .05, h + .015, d + .015, .008).box('brass', BRASS, s * w * .28, h * .5, d / 2 + .015, .07, .07, .02); b.put('wood', G.torH, '#33201a', [0, h * .45, d / 2], [.09, .05, .1], [PI / 2, 0, 0]); b.pop(); return y + h; }, 0); }),
    push(7.2, 12.4, .38, 1.8, 'Brosjyrestativ', b => { b.cyl('wood', '#33211a', 0, .04, 0, .36, .08, .32, 14).cyl('brass', BRASS, 0, .9, 0, .03, 1.75, .03, 8).put('brass', G.sph, BRASS, [0, 1.8, 0], .07); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, i * PI / 2).box('wood', i % 2 ? RED : TEAL, 0, 1.02, .2, .46, 1.36, .04, .015); for (let j = 0; j < 3; j++) b.box('wood', OAK, 0, .46 + j * .44, .29, .44, .1, .03, .01).box('wood', OAK, 0, .42 + j * .44, .25, .44, .03, .1).sign(['p1', 'p2', 'p3', 'p4', 'p6'][(i * 3 + j) % 5], -.1, .62 + j * .44, .265, .19, .28, [-.12, 0, .04]).sign(['p4', 'p6', 'p1', 'p5', 'p2'][(i * 3 + j) % 5], .11, .62 + j * .44, .27, .19, .28, [-.12, 0, -.03]); b.pop(); } }),
    push(16.6, 3.9, .4, 1.9, 'Kaffekopptårn', b => { b.cyl('wood', '#7a3f22', 0, .3, 0, .3, .6, .34, 14).cyl('wood', OAK, 0, .62, 0, .4, .06, .4, 16); let y = .65; for (let k = 5; k > 0; k--) { for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i === 0 || j === 0 || i === k - 1 || j === k - 1) cup(b, (i - (k - 1) / 2) * .125, y, (j - (k - 1) / 2) * .125, 1.15); y += .165; b.box('plaster', '#cfae78', 0, y - .003, 0, k * .125, .008, k * .125); } cup(b, 0, y, 0, 2.1); }),
    push(-12.6, 3.7, .48, 1.9, 'Julepynt', b => { b.cyl('wood', RED, 0, .2, 0, .44, .4, .44, 16).put('felt', G.cyl, '#d9dfee', [0, .42, 0], [.45, .06, .45]); fir(b, 0, .38, 0, 1.3, .4, 7, 10, .3); for (let i = 0; i < 16; i++) { const u = i / 17, r = .39 * (1 - u * .9), a = i * 2.4; i % 2 ? b.bulb(Math.cos(a) * r, .62 + u * .95, Math.sin(a) * r, .028, '#ffc56a', 5, 1) : b.put('gloss', G.sphS, i % 4 ? RED : BRASS, [Math.cos(a) * r, .6 + u * .95, Math.sin(a) * r], .045); } b.put('brass', G.ico, BRASS, [0, 1.72, 0], .09);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4, x = Math.cos(a) * .32, z = Math.sin(a) * .32; b.put('felt', G.cone, pick(['#8a8f98', GREEN, '#4a5a80']), [x, .58, z], [.09, .3, .09]).put('felt', G.sphS, '#f0dcc0', [x, .74, z], .05).put('felt', G.cone, RED, [x, .87, z], [.065, .2, .065]); } }),
  ];

  // Porten mot perrongen: to smijernsfløyer som glir bak veggen
  const leaves = [-1, 1].map(s => own(s * 3, 21, b => {
    b.box('gloss', '#23302e', 0, .1, 0, 5.9, .12, .1, .02).box('gloss', '#23302e', 0, 2.5, 0, 5.9, .1, .09, .02).box('gloss', '#23302e', 0, 1.15, 0, 5.9, .08, .08, .02); for (let i = 0; i <= 16; i++) { const x = (i - 8) * .365; b.cyl('gloss', '#23302e', x, 1.45, 0, .025, 2.7, .025, 6).put('brass', G.coneS, BRASS, [x, 2.9, 0], [.05, .22, .05]); if (i < 16) b.put('brass', G.torT, '#c08a3a', [x + .18, 2.28, 0], [.16, .16, .3]).put('brass', G.torT, '#c08a3a', [x + .18, .62, 0], [.17, .38, .3]); }
    for (const x of [-2.5, 2.5]) b.put('gloss', G.cylS, '#1b1512', [x, .06, 0], [.09, .06, .09], [PI / 2, 0, 0]); b.box('wood', '#2d1b13', 0, 1.65, -.04, 2.6, .52, .06, .02).sign('stengt', 0, 1.65, -.08, 2.5, .44, [0, PI, 0], 1.3); }));
  const gateCol = col(-6, 6, 20, 21.1, 2.8);
  const gate = { isOpen: false, k: 0, collider: gateCol, open() { if (gate.isOpen) return; gate.isOpen = true; const i = colliders.indexOf(gateCol); if (i >= 0) colliders.splice(i, 1); } };

  // Toget kommer fra vest, bremser og blir stående
  const tr = own(-120, 35.4, train); tr.visible = false;
  const wt = { mesh: tr, state: 'borte', x: -120, speed: 0, t: 0, arrive(done) { if (wt.state !== 'borte') return; wt.state = 'kommer'; wt.t = 0; wt.done = done; tr.visible = true; } };

  // Lys: ett varmt hovedlys med skygge, blått og brunt fyll, og fem lyspunkter der folk samles
  const sun = new THREE.DirectionalLight('#ffd7a6', 1.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const R = 17; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 60 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#a3b0dc', '#b98a5e', 1.75); scene.add(hemi);
  const points = [[-25.2, 3.4, -3, 95, '#ffb15e'], [25.2, 3.4, -3, 95, '#ffb15e'], [16, 5.2, 4, 70, '#ffbd70'], [-14, 5.2, 4.5, 70, '#ffb060'], [0, 4, 27, 110, '#ffb868']].map(([x, y, z, i, c]) => { const l = new THREE.PointLight(c, i, 30, 2); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; });
  // Skyggekameraet flyttes i hele skyggepiksler, så kantene ikke kryper
  const dir = new THREE.Vector3(8, 19, 11).normalize(), sx = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), sy = dir.clone().cross(sx), px = 2 * R / 2048, v = new THREE.Vector3();
  const follow = pos => { v.set(pos.x, 0, pos.z); const a = Math.round(v.dot(sx) / px) * px, c = Math.round(v.dot(sy) / px) * px, d = v.dot(dir); sun.target.position.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, c).addScaledVector(dir, d); sun.position.copy(sun.target.position).addScaledVector(dir, 30); };
  follow({ x: 0, z: 8 });

  let minute = -1;
  function update(dt, t) {
    const now = new Date(), st = Math.floor(t * 12) / 12; // snø og blink går i dukkefilmtakt
    if (now.getMinutes() !== minute) { minute = now.getMinutes(); drawBoard(bc.getContext('2d'), bc.width, bc.height, now); bt.needsUpdate = true; for (const h of hands) { h.m.rotation.z = -minute / 60 * PI * 2; h.h.rotation.z = -((now.getHours() % 12) + minute / 60) / 12 * PI * 2; } }
    snow.forEach((s, i) => { s.position.y = -((st * (1.1 + i * .15)) % FALL) - .4; s.position.x = Math.sin(st * .5 + i) * .5; });
    MATS.twinkle.color.setScalar(.72 + .28 * Math.sin(st * 2.3)); points.forEach((l, i) => { l.intensity = l.userData.i * (1 + Math.sin(st * (7 + i) + i * 2) * .025 + (Math.sin(st * 31.7 + i * 9) > .985 ? -.18 : 0)); });
    if (gate.isOpen && gate.k < 1) { gate.k = Math.min(1, gate.k + dt / 2.4); const e = gate.k * gate.k * (3 - 2 * gate.k); leaves.forEach((l, i) => { l.position.x = (i ? 1 : -1) * (3 + e * 5.7); l.position.y = Math.abs(Math.sin(e * 24)) * .012; }); }
    if (wt.state === 'kommer') { wt.t += dt; const u = Math.min(1, wt.t / 7), old = wt.x; wt.x = -120 * (1 - u) ** 2.4; wt.speed = dt ? (wt.x - old) / dt : 0; tr.position.x = wt.x; tr.position.y = Math.sin(wt.x * 1.7) * .012; if (u === 1) { wt.state = 'stasjon'; wt.speed = 0; wt.done && wt.done(); } }
  }
  update(0, 0);

  const P2 = a => a.map(([x, z]) => ({ x, z }));
  return {
    colliders, boxes, pushables, gate, train: wt, update, follow, root,
    waypoints: P2([[0, 9], [0, 3], [-4, 10], [4, 10], [0, 16.5], [-9.4, 9], [9.5, 9], [-9.6, -5], [9.6, -5], [0, -7.4], [0, -15], [-9.5, -12.5], [9, -14.5], [-16.5, -11.8], [16, -11.5], [-25, -17], [25.5, -16.5], [-24.2, -5.6], [24.2, -5], [-24.6, 3], [24.6, 3], [-24, 10.4], [24, 10.6], [-16.5, 7], [14.2, 7.5], [20.5, 4.6], [-20.2, -4.5], [15, 17.5], [-15.5, 17], [-28.6, 17], [28, 11.4], [5.6, 1.5], [-6, 1.2], [19.8, -5.2]]),
    platformWaypoints: P2([[0, 24.5], [-9, 26], [9, 26], [-15, 25.5], [16, 26], [-21, 27], [20.5, 27.5], [-28, 25], [28.5, 27], [0, 31], [15, 31.3], [-15, 31.3]]),
    lostSlots: LOST_Y.flatMap(y => LOST_X.map(x => new THREE.Vector3(32 - LOST_Z - .05, y + .02, 4 + x))), lostFacing: -PI / 2,
    spots: { start: { x: 0, z: 11, face: PI }, statueCat: { x: 0, z: -.6, y: .47, face: 0 }, boss: { x: 0, z: 28 }, kioskCat: { x: -32 + DEEP - .32, z: -11.6, y: 1.12, face: PI / 2 } },
    bounds: { x0: -32, x1: 32, z0: -19.85, z1: 33 }, lights: { sun, hemi, points },
  };
}
