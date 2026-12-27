// All lyd lages i nettleseren, så spillet trenger ingen lydfiler.
let ac, master, music, muted = false, timer;
export function startAudio() {
  if (ac) { ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .55; master.connect(ac.destination);
  music = ac.createGain(); music.gain.value = .3; music.connect(master); loop();
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : .55; return muted; }
function tone(f0, f1, len, type = 'sine', vol = .3, at = 0, out = master) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(len, freq, vol, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start(t);
}
export const sfx = {
  meow() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.linearRampToValueAtTime(720, t + .16); o.frequency.linearRampToValueAtTime(380, t + .55); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + .2); f.frequency.linearRampToValueAtTime(700, t + .55); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5, t + .08); g.gain.linearRampToValueAtTime(.0001, t + .6); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + .62); },
  hiss() { noise(.7, 5200, .5); }, bark(p = 1) { for (const a of [0, .17]) { tone(330 * p, 140 * p, .12, 'sawtooth', .16, a); noise(.09, 900 * p, .35, a); } },
  leap() { noise(.25, 1300, .3); tone(260, 620, .18, 'triangle', .12); }, step(q) { noise(.05, q ? 500 : 950, q ? .04 : .11); },
  crash() { noise(.4, 320, 1); for (let i = 0; i < 9; i++) tone(500 + Math.random() * 900, 250, .07, 'square', .06, .05 + i * .055 + Math.random() * .03); },
  whistle() { for (let i = 0; i < 6; i++) tone(2300, 2600, .06, 'sine', .14, i * .06); }, hurt() { tone(520, 140, .4, 'sawtooth', .2); noise(.2, 600, .5); },
  good() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .3, 'triangle', .16, i * .08)); }, ball() { tone(700, 300, .1, 'sine', .2); }, blip(p = 1) { tone(300 * p, 260 * p, .035, 'triangle', .08); }, box() { noise(.15, 400, .5); },
};
// En egen liten springar-aktig melodi i d-dorisk, plukket på "strenger".
const N = { D: 146.8, E: 164.8, F: 174.6, G: 196, A: 220, B: 246.9, C: 261.6, d: 293.7, e: 329.6, f: 349.2, g: 392, a: 440, b: 493.9, c: 523.3 };
const tune = 'd-fa-fe-dC-A-|dfa-c-b-ag---|f-ag-fe-dC-e-|d-CA-Gd-----|a-ba-gf-ge-c-|A-Cd-ef-ed---|'.replace(/\|/g, ''); let beat = 0; export const mood = { v: 1 };
function loop() {
  const st = mood.v > 1 ? .145 : .19; const n = N[tune[beat % tune.length]];
  if (n) { tone(n, n, .5, 'triangle', .22, .02, music); tone(n * 2.003, n * 2, .22, 'sawtooth', .028, .02, music); }
  const bar = Math.floor(beat / 6) % 4, root = [N.D, N.G, N.C / 2, N.D][bar] / 2; if (beat % 6 === 0) tone(root, root, .55, 'triangle', .4, .02, music); if (beat % 6 === 3) tone(root * 1.5, root * 1.5, .3, 'triangle', .26, .02, music);
  beat++; timer = setTimeout(loop, document.hidden ? 1000 : st * 1000);
}
