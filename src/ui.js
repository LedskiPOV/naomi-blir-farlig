// Alt som ligger oppå 3D-bildet: tittel, skilt, liv, replikker, menyer og tommelknapper.
// createUI(kills) bygger det i #ui og gir tilbake et objekt spillet kan styre.

// Små byggeklosser. Tekst går alltid gjennom textContent; svg() får bare faste strenger herfra.
const el = (tag, cls, ...kids) => {
  const n = document.createElement(tag); if (cls) n.className = cls;
  for (const k of kids) if (k != null) n.append(k);
  return n;
};
const svg = (box, body, cls = '') => {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 ${box}" class="${cls}" aria-hidden="true" focusable="false">${body}</svg>`;
  return t.content.firstChild;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, +v || 0));
const text = (n, s) => { s = s == null ? '' : String(s); if (n.textContent !== s) n.textContent = s; };

// Tegninger. Alle er klippet ut for hånd, derfor litt skjeve.
const CAT = '<path class="fur" d="M3.4 3.2 9 7.1c2-.7 4.3-.8 6.3-.1L21 2.8l.6 9.4c.2 5.7-4.1 9.6-9.7 9.5-5.5-.1-9.7-4-9.3-9.6z"/>';
const ICON = {
  live: CAT + '<path class="face" d="M7.2 12.6c1-1.3 2.5-1.3 3.3 0-.9 1.1-2.4 1.1-3.3 0zM13.7 12.6c.9-1.3 2.4-1.3 3.3 0-.9 1.1-2.4 1.1-3.3 0zM10.9 16.1h2.5l-1.3 1.5z"/>',
  dead: CAT + '<path class="cross" d="m7 11 3 3m0-3-3 3m7.2-3 3 3m0-3-3 3M10 17.8h4"/>',
  leash: '<path class="loop" d="M12 3c5 0 7 3 7 6.5S16 16 12 16s-7-3-7-6.5S7 3 12 3z"/><path class="loop" d="M12 16v5"/><circle class="tag" cx="12" cy="16" r="2.3"/>',
  cut: '<path class="loop" d="M9.5 3.5C6.5 4.3 5 6.6 5 9.5 5 13 8 16 12 16v5"/><path class="loop" d="M15.5 5.8c2.3 1.1 3.5 2.6 3.5 4.7 0 2.2-1.3 3.8-3 4.7"/><path class="snip" d="m11.5 1.5 2.5 3-3 1.5 3.5 3"/>',
  klor: '<path d="M8 4c1.5 7-.5 14-3.5 20C9 19 11.5 11 8 4zM16 3c1.5 8-.5 16-4 22 5-5 7.8-14 4-22zM24 4c1.5 7-.5 14-4 20 5-5 7.5-13 4-20z"/>',
  harball: '<path d="M14 5c5.5-.5 9.5 3.5 9.3 8.8C23 19.5 19 23 13.7 23 8.4 23 5 19 5 14c0-5.2 3.8-8.6 9-9z"/><path class="ink" d="M8 13c2-4 8-5 10-1s-4 7-7 4 3-6 5-3M6 9 2.5 7M9 6 7.5 2.5M20 7l3-3M23 17l3.5 1.5M11 23l-1.5 3"/>',
  garn: '<circle cx="13" cy="13" r="9"/><path class="ink" d="M6 8c5 1 10 6 12 12M10 5c5 2 9 6 11 11M4.5 13c4 1 7 4 9 8.5M16 4.5C11 8 7 13 6.5 19"/><path class="line" d="M18 21c2 4 6 4 8 1"/>',
  maling: '<path d="M4 6l4.5 3.5a11 11 0 0 1 7 0L20 6l.5 8c0 5-3.5 8.5-8.3 8.5S3.8 19 3.8 14z"/><path class="ink" d="M7 13.5c1 1.2 2.3 1.2 3.2 0m4 0c1 1.2 2.3 1.2 3.2 0M10 17.5c.8 1 1.7 1 2.2 0 .5 1 1.5 1 2.2 0"/><path class="line" d="M23 9c1.5 2.5 1.5 6 0 8.5M26 7c2 4 2 8.5 0 12.5"/>',
  leap: '<path class="line" d="M3 23C5 10 14 5 22 13"/><path d="M25 20.5 16.8 15.8 25.5 9.5z"/><path class="line" d="M2 26h9"/>',
  sneak: '<path d="M4 21c0-5 4-7 9-7h4l1-4 3 2 3-2 .8 5.5c.2 2.5-1.5 4-3.8 4.2V22H4z"/><path class="line" d="M5 20C1 18 2 12 5.5 10M2 25h24"/>',
  talk: '<path d="M4 5.5 24 4l1 13-11 .8L8 24l.6-5.8-4 .3z"/><path class="ink" d="M9 9.5l10-.7M9 13.5l7-.5"/>',
  voice: '<path d="M4 11l5-.6L19 5v17l-10-4.5-5-.5z"/><path class="line" d="M22.5 10c1.5 2 1.5 5 0 7M9 18l1.5 6"/>',
  vision: '<path d="M2 14C7 6 21 6 26 14 21 22 7 22 2 14z"/><path class="inkf" d="M14 8c2.5 4 2.5 8 0 12-2.5-4-2.5-8 0-12z"/>',
  box: '<path d="M5 12h18v12H5z"/><path d="M5 11 1.5 6.5 11 5l3 6zM23 11l3.5-4.5L17 5l-3 6z"/><path class="ink" d="M14 12v5M5 12h18"/>',
  lock: '<path class="line" d="M9 13V9.5a5 5 0 0 1 10 0V13"/><path d="M6 12.5h16V24H6z"/>',
  pause: '<path d="M7 5h5v18H7zM16 5h5v18h-5z"/>',
  claws: '<path d="M9 0c10 22 4 60-9 92C22 64 27 24 9 0zM39 0c10 24 4 68-10 104 24-32 29-78 10-104zM69 4c9 21 4 56-9 88 21-28 26-66 9-88z"/>',
};
const icon = id => svg(ICON[id] === ICON.live || ['dead', 'leash', 'cut'].includes(id) ? '24 24' : '28 28', ICON[id] || '<circle cx="14" cy="14" r="9"/>', 'ic');

// Tastenavn slik de står på norske tastaturer.
const keyName = k => {
  k = String(k ?? ''); if (k === ' ' || /^space$/i.test(k)) return 'Mellomrom';
  return k.replace(/^(Digit|Key|Numpad)/, '').toUpperCase();
};
const clock = t => typeof t === 'number' && isFinite(t)
  ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : String(t ?? '–');

export function createUI(kills = []) {
  const root = document.getElementById('ui') || document.body.appendChild(Object.assign(el('div'), { id: 'ui' }));
  root.textContent = ''; root.className = 'hud-off';
  const coarse = !!window.matchMedia?.('(pointer:coarse)').matches;
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
  root.classList.toggle('touch', coarse);
  const isLeap = k => k.id === 'leap' || /^( |space)$/i.test(String(k.key ?? ''));
  const shown = kills.filter(k => k.key != null && k.key !== '');

  // Slipper stikka når noe annet tar over skjermen. Byttes ut når det finnes tomler.
  let letGo = () => {};

  // Handlinger: både HUD-knapper og tommelknapper melder fra her.
  const listeners = [];
  const act = id => { if (!menus.length && (!cur || id === 'pause')) for (const f of listeners) f(id); };

  // Knapper i HUD-en tar aldri fokus, ellers ville mellomrom både hoppe og trykke.
  const hudBtn = (cls, label, id, ...kids) => {
    const b = el('button', cls, ...kids); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.button > 0 || b.disabled) return; b.classList.add('down'); act(id); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('down'));
    for (const t of ['mousedown', 'click', 'contextmenu']) b.addEventListener(t, e => { e.preventDefault(); e.stopPropagation(); if (t === 'click' && e.detail === 0) act(id); });
    return b;
  };

  // ---------- Kattesyn, treff og snakkebobler ligger nederst ----------
  const visionBox = el('div', 'vision'), hurt = el('div', 'hurt', svg('90 104', ICON.claws));
  const bubbles = el('div', 'bubbles'); bubbles.setAttribute('aria-hidden', 'true');

  // ---------- Skiltet med oppdraget ----------
  const qTitle = el('h2'), qText = el('p'), qTokens = el('div', 'tokens'), qNum = el('span', 'num');
  const questBox = el('section', 'quest sign', qTitle, qText, el('div', 'count', qTokens, qNum));
  questBox.setAttribute('aria-label', 'Oppdrag');

  // ---------- Liv, nivå og garntråden som viser erfaring ----------
  const lives = el('div', 'lives'); lives.setAttribute('role', 'img');
  const heads = Array.from({ length: 9 }, () => { const s = el('span', 'head', icon('live'), icon('dead')); lives.append(s); return s; });
  const lvl = el('b'), medal = el('div', 'medal', el('small', '', 'Nivå'), lvl);
  const yarn = svg('200 14', '<path class="under" d="M2 7q6-6 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0"/><path class="thread" pathLength="100" d="M2 7q6-6 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0"/>', 'yarn');
  yarn.setAttribute('preserveAspectRatio', 'none');
  const thread = yarn.querySelector('.thread'), xpNum = el('span', 'xpnum');
  const stat = el('section', 'stat', medal, el('div', 'statcol', lives, el('div', 'xprow', yarn, xpNum)));
  stat.setAttribute('aria-label', 'Liv og nivå');

  // ---------- Midten øverst: mål, formann, nytt nivå ----------
  const tName = el('b'), tTitle = el('span'), target = el('div', 'target', tName, tTitle);
  const bName = el('b'), bFill = el('i'), bossBox = el('div', 'boss', bName, el('div', 'bossbar', bFill));
  bFill.append(el('s'), el('s'));
  const luNum = el('h2'), luLine = el('p'), luNew = el('p', 'new'), banner = el('div', 'banner', el('div', 'bannerin', luNum, luLine, luNew));
  banner.setAttribute('role', 'status');

  // ---------- Øyet som passer på, og pauseknappen ----------
  const eye = svg('44 28', '<path class="lid" d="M2 14C9 2 35 2 42 14 35 26 9 26 2 14z"/><ellipse class="pup" cx="22" cy="14" rx="2" ry="9"/>', 'eye');
  const pup = eye.querySelector('.pup'), aText = el('span'), aFill = el('i');
  const alertBox = el('div', 'alert', eye, el('div', 'alertcol', aText, el('div', 'alertbar', aFill)));
  const pauseBtn = hudBtn('pausebtn', 'Pause', 'pause', icon('pause'));
  if (!coarse) pauseBtn.hidden = true;

  // ---------- Midten nederst: replikk fra den døde, beskjed og tast ----------
  const kHead = el('b'), kLast = el('q'), kFoot = el('span'), card = el('div', 'card', kHead, kLast, kFoot); card.setAttribute('role', 'status');
  const toastBox = el('div', 'toast'); toastBox.setAttribute('role', 'status');
  const pText = el('span'), prompt = hudBtn('prompt', 'Snakk eller bruk', 'talk', el('kbd', '', 'E'), pText);
  const mid = el('div', 'mid', toastBox, prompt);

  // ---------- Drapsknapper ----------
  const cds = new Map(), locks = [];
  const reg = (id, b) => { if (!cds.has(id)) cds.set(id, []); cds.get(id).push(b); };
  const killRow = el('div', 'kills');
  for (const k of shown) {
    if (coarse && isLeap(k)) continue;
    const b = hudBtn('kill', `${k.name}${k.desc ? '. ' + k.desc : ''}`, isLeap(k) ? 'leap' : k.id,
      el('span', 'face', ICON[k.id] ? icon(k.id) : icon(isLeap(k) ? 'leap' : 'ukjent'), el('i', 'cd'), el('span', 'locked', icon('lock'), el('span', '', String(k.level ?? '')))),
      el('span', 'kname', k.name), el('kbd', isLeap(k) ? 'bar' : '', keyName(k.key)));
    b.title = k.desc || k.name; killRow.append(b); reg(k.id, b); locks.push([k, b]);
  }

  // ---------- Tommelknapper ----------
  const touch = { x: 0, y: 0, active: false }; let ldx = 0, ldy = 0, sneakBtn = null, visBtn = null;
  const look = el('div', 'look'), stickZone = el('div', 'stickzone'), knob = el('i'), stick = el('div', 'stick', knob), pad = el('div', 'pad', killRow);
  if (coarse) {
    const tb = (id, word, cls = '') => hudBtn('tb ' + cls, word, id, icon(id), el('span', '', word));
    visBtn = tb('vision', 'Syn'); sneakBtn = tb('sneak', 'Snik', 'wide');
    const leapBtn = tb('leap', 'Sprang', 'wide leap'); leapBtn.append(el('i', 'cd')); reg('leap', leapBtn);
    for (const k of shown) if (isLeap(k) && k.id !== 'leap') reg(k.id, leapBtn);
    pad.append(visBtn, tb('box', 'Eske'), tb('voice', 'Lokk'), tb('talk', 'Snakk'), sneakBtn, leapBtn);
    stickZone.append(stick);

    // Dra i høyre, ledige felt for å se seg rundt.
    let lid = null, lx = 0, ly = 0;
    look.addEventListener('pointerdown', e => { if (lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; try { look.setPointerCapture(lid); } catch {} });
    look.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; ldx += e.clientX - lx; ldy += e.clientY - ly; lx = e.clientX; ly = e.clientY; });
    const lookEnd = e => { if (e.pointerId === lid) lid = null; };
    look.addEventListener('pointerup', lookEnd); look.addEventListener('pointercancel', lookEnd);

    // Stikka flytter seg dit tommelen lander.
    let sid = null, cx = 0, cy = 0;
    const move = e => {
      const r = 46; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), k = d > r ? r / d : 1; dx *= k; dy *= k;
      const dead = Math.hypot(dx, dy) < 6; touch.x = dead ? 0 : dx / r; touch.y = dead ? 0 : dy / r; knob.style.transform = `translate(${dx}px,${dy}px)`;
    };
    stickZone.addEventListener('pointerdown', e => {
      if (sid !== null) return; e.preventDefault(); sid = e.pointerId; try { stickZone.setPointerCapture(sid); } catch {}
      stick.style.transform = ''; const b = stick.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) > b.width / 2) { stick.style.transform = `translate(${e.clientX - cx}px,${e.clientY - cy}px)`; cx = e.clientX; cy = e.clientY; }
      touch.active = true; stick.classList.add('down'); move(e);
    });
    stickZone.addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); });
    const end = e => { if (e && e.pointerId !== sid) return; sid = null; touch.x = touch.y = 0; touch.active = false; stick.classList.remove('down'); stick.style.transform = knob.style.transform = ''; };
    stickZone.addEventListener('pointerup', end); stickZone.addEventListener('pointercancel', end);
    letGo = () => { sid = null; end(); lid = null; ldx = ldy = 0; };
  }

  // Rutenettet. På berøringsskjerm bor livene øverst, for tomlene trenger bunnen.
  const left = el('div', 'left', questBox), right = el('div', 'right', pauseBtn, alertBox), centre = el('div', 'centre', bossBox, target, banner);
  const top = el('div', 'top', left, centre, right), bot = el('div', 'bot', card, mid, pad);
  if (coarse) left.append(stat); else bot.prepend(stat);
  const hud = el('div', 'hud', top, bot);

  // ---------- Dialogpanelet ----------
  const who = el('b', 'who'), typed = el('span'), rest = el('span', 'rest'), line = el('p', 'speech', typed, rest), more = el('span', 'more', el('kbd', '', coarse ? 'Trykk' : 'E'));
  const live = el('p', 'sr'); live.setAttribute('aria-live', 'polite'); line.setAttribute('aria-hidden', 'true');
  const panel = el('div', 'say', who, line, more, live);
  const iris = el('div', 'iris'), menuBox = el('div', 'menus');
  root.append(visionBox, hurt, bubbles, look, stickZone, hud, iris, panel, menuBox);

  // Køen av replikker. Sier noen noe mens noen snakker, må de vente på tur.
  let queue = [], cur = null, typing = false, shownN = 0, budget = 0, lastT = 0, ticker = 0;
  const finish = () => { typing = false; typed.textContent = cur.line.text; rest.textContent = ''; panel.classList.add('ready'); };
  const tick = () => {
    const now = performance.now(), dt = Math.min(200, now - lastT); lastT = now; if (!cur || !typing || menus.length) return;
    budget += dt; const s = cur.line.text;
    while (budget > 0 && shownN < s.length) { const c = s[shownN++]; budget -= /[.!?…]/.test(c) ? 190 : c === ',' ? 110 : 27; }
    typed.textContent = s.slice(0, shownN); rest.textContent = s.slice(shownN); if (shownN >= s.length) finish();
  };
  const step = () => {
    cur = queue.shift() || null;
    if (!cur) { clearInterval(ticker); ticker = 0; root.classList.remove('talking'); return; }
    if (cur.done) { const f = cur.done; if (!queue.length) { cur = null; clearInterval(ticker); ticker = 0; root.classList.remove('talking'); } f(); if (cur && cur.done) step(); return; }
    const l = cur.line; if (!root.classList.contains('talking')) { root.classList.add('talking'); letGo(); }
    text(who, l.who || ''); panel.dataset.who = l.who || ''; panel.classList.remove('ready'); typed.textContent = ''; rest.textContent = l.text; text(live, `${l.who}: ${l.text}`);
    typing = true; shownN = 0; budget = 0; lastT = performance.now(); if (!ticker) ticker = setInterval(tick, 24);
    if (l.fx) cur.onFx?.(l.fx, l);
  };
  const next = () => { if (!cur) return false; if (typing) finish(); else step(); return true; };

  // ---------- Menyer ----------
  // Åpne menyer ligger i en bunke; bare den øverste får taster.
  const menus = [];
  const openMenu = (cls, node, { esc, label } = {}) => {
    const m = { box: el('div', 'menu ' + cls, node), esc, back: document.activeElement };
    m.box.setAttribute('role', 'dialog'); m.box.setAttribute('aria-label', label || cls); if (menus.length) menus[menus.length - 1].box.inert = true;
    menus.push(m); menuBox.append(m.box); root.classList.add('menu-open'); letGo();
    if (document.pointerLockElement) document.exitPointerLock?.();
    m.box.tabIndex = -1; (coarse ? m.box : m.box.querySelector('button'))?.focus({ preventScroll: true }); return m;
  };
  const closeMenu = m => {
    const i = menus.indexOf(m); if (i < 0) return; menus.splice(i, 1); m.box.remove();
    const t = menus[menus.length - 1]; if (t) { t.box.inert = false; (t.box.contains(m.back) ? m.back : t.box.querySelector('button'))?.focus({ preventScroll: true }); }
    else { root.classList.remove('menu-open'); document.activeElement?.blur?.(); }
  };
  const btn = (label, fn, cls = '') => { const b = el('button', 'btn ' + cls, label); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); fn(b); }); return b; };

  // Tastaturet. Ingenting stoppes med mindre en meny eller replikk er oppe.
  let eatClick = false;
  window.addEventListener('keydown', e => {
    const m = menus[menus.length - 1];
    if (m) {
      if (e.code === 'KeyM' || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return;
      e.stopImmediatePropagation();
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault();
      if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) m.esc?.(); return; }
      const bs = [...m.box.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
      const d = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0;
      const sc = m.box.querySelector('.scroll');
      if (d && e.key !== 'Tab' && sc && sc.scrollHeight > sc.clientHeight + 2) { e.preventDefault(); sc.scrollTop += d * 60; return; }
      if (d && bs.length) { e.preventDefault(); bs[(i + d + bs.length) % bs.length].focus(); }
      else if ((e.key === 'Enter' || e.key === ' ') && i < 0) { e.preventDefault(); bs[0]?.focus(); }
      return;
    }
    if (cur && (e.code === 'KeyE' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) next();
    }
  }, true);
  // Klikk hvor som helst blar i replikkene, også når musa er låst til lerretet.
  window.addEventListener('pointerdown', e => {
    eatClick = false; if (!cur || menus.length || e.target.closest?.('.pausebtn')) return;
    e.stopImmediatePropagation(); eatClick = true; if (!(e.button > 0)) next();
  }, true);
  for (const t of ['mousedown', 'mouseup', 'click']) window.addEventListener(t, e => { if (eatClick) { e.stopImmediatePropagation(); if (t === 'click') eatClick = false; } }, true);

  // ---------- Slik spiller du ----------
  let helpMenu = null;
  const help = (show = true) => {
    if (!show) { if (helpMenu) closeMenu(helpMenu); helpMenu = null; return; }
    if (helpMenu) return;
    const k = (...a) => el('span', 'caps', ...a.map(x => el('kbd', '', x))), ic = (...a) => el('span', 'caps', ...a.map(icon));
    const row = (a, t, d) => el('li', '', a, el('span', 'what', el('b', '', t), d ? el('span', '', d) : null));
    const base = coarse ? [
      row(ic('leap'), 'Sprang', 'Dødsspranget. Best bakfra'), row(ic('sneak'), 'Snik', 'Hunder hører mindre da'),
      row(ic('talk'), 'Snakk', 'Prat, gjem deg i eske, dytt ting ned'), row(ic('box'), 'Eske', 'Rett i nærmeste pappeske'),
      row(ic('voice'), 'Lokk', 'Snakk til et menneske, så kommer det'), row(ic('vision'), 'Syn', 'Kattesyn. Hundeeiere lyser'),
    ] : [
      row(k('W', 'A', 'S', 'D'), 'Gå', 'Piltastene virker også'), row(k('Mus'), 'Se deg rundt'),
      row(k('Mellomrom'), 'Dødsspranget', 'Best bakfra'), row(k('Shift'), 'Snik', 'Hunder hører mindre da'),
      row(k('E'), 'Bruk', 'Snakk, gjem deg i eske, dytt ting ned'), row(k('Q'), 'Lokk', 'Snakk til et menneske, så kommer det'),
      row(k('F'), 'Kattesyn', 'Hundeeiere lyser'), row(k('Esc', 'M'), 'Pause og lyd'),
    ];
    const ks = shown.filter(x => !isLeap(x)).map(x => row(coarse ? ic(x.id) : k(keyName(x.key)), x.name, `${x.desc || ''}${x.desc && !/[.!?]$/.test(x.desc) ? '.' : ''} Fra nivå ${x.level}`.trim()));
    const close = () => help(false);
    helpMenu = openMenu('help', el('div', 'felt sheet',
      el('h2', '', 'Slik er du katt'),
      el('div', 'scroll',
        el('p', 'lead', 'Finn mennesker med hund. Få dem alene. La hunden være i fred. Du har ni liv.', coarse ? ' Venstre tommel går, høyre tommel ser.' : ''),
        el('ul', 'keys', ...base), ks.length ? el('h3', '', 'Drap du lærer underveis') : null, el('ul', 'keys', ...ks)),
      el('div', 'row', btn('Tilbake', close, 'main'))), { esc: close, label: 'Slik spiller du' });
  };

  // Resultattavla på slutten, som en avgangstavle.
  const board = rows => el('dl', 'board', ...rows.map(([a, b]) => el('div', '', el('dt', '', a), el('dd', '', String(b ?? '–')))));

  // ---------- Det spillet får styre ----------
  let titleM = null, pauseM = null, muted = false, muteBtn = null, level = 0, qKey = '', luT = 0, cardT = 0, toastT = 0, hurtT = 0, irisT = 0, irisCb = null, irisRaf = 0;
  const showFor = (n, ms, old) => { clearTimeout(old); n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); return setTimeout(() => n.classList.remove('on'), ms); };
  const bub = new Map();
  const setMuted = m => { muted = !!m; if (muteBtn) text(muteBtn, muted ? 'Skru på lyden' : 'Skru av lyden'); };
  const setR = r => iris.style.setProperty('--r', r.toFixed(1) + 'px');

  const ui = {
    touch,
    lookDelta() { const d = { dx: ldx, dy: ldy }; ldx = ldy = 0; return d; },
    onAction(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },

    // Tittelen: en filtlapp, og tre klør tvers gjennom siste ord.
    title({ onStart, best } = {}) {
      ui.hideTitle();
      const word = (cls, s) => { const w = el('span', cls); [...s].forEach((c, i) => { const l = el('span', '', c); l.style.setProperty('--i', i); w.append(l); }); return w; };
      const h = el('h1', '', word('w1', 'Naomi'), word('w2', 'blir'), el('span', 'w3box', word('w3', 'farlig'), svg('90 104', ICON.claws, 'claws'))); h.setAttribute('aria-label', 'Naomi blir farlig');
      const b = best == null || best === '' ? null : typeof best === 'object'
        ? [best.kills != null && `${best.kills} drap`, best.time != null && `på ${clock(best.time)}`].filter(Boolean).join(' ') : clock(best);
      const start = btn('Slipp katten løs', () => { onStart?.(); }, 'main');
      titleM = openMenu('title', el('div', 'felt poster', h, el('p', 'lead', 'Hun er ikke katt. Det er det ingen som har turt å si.'),
        el('div', 'row', start, btn('Slik spiller du', () => help(true))), b ? el('p', 'best', `Beste kveld: ${b}`) : null), { label: 'Naomi blir farlig' });
    },
    hideTitle() { help(false); if (titleM) closeMenu(titleM); titleM = null; },
    help,

    // Replikker.
    say(lines, { onFx, onDone } = {}) {
      for (const l of [].concat(lines || [])) queue.push({ line: typeof l === 'string' ? { who: 'Forteller', text: l } : l, onFx });
      if (onDone) queue.push({ done: onDone }); if (!cur) step();
    },
    isTalking: () => !!cur, talker: () => cur && typing ? cur.line?.who ?? null : null, next,

    // Bobler over hodene. Bredden måles én gang, etterpå flyttes de bare.
    bubble(id, s, seconds = 3) {
      let b = bub.get(id); if (!s) { b?.n.remove(); bub.delete(id); return; }
      if (!b) { b = { n: el('div', 'bubble', el('span')) }; bub.set(id, b); b.n.style.visibility = 'hidden'; bubbles.append(b.n); }
      text(b.n.firstChild, s); b.w = 0; b.until = performance.now() + seconds * 1000;
    },
    placeBubbles(fn) {
      const now = performance.now(), W = innerWidth;
      for (const b of bub.values()) if (!b.w) { b.w = b.n.offsetWidth; b.h = b.n.offsetHeight; }
      const placed = [];
      for (const [id, b] of bub) {
        if (now > b.until) { b.n.remove(); bub.delete(id); continue; }
        const p = fn(id), ok = !!(p && p.visible !== false && p.x > -40 && p.x < W + 40 && p.y > 0 && p.y < innerHeight + 40);
        if (ok !== b.ok) { b.ok = ok; b.n.style.visibility = ok ? 'visible' : 'hidden'; } if (!ok) continue;
        const x = Math.max(8, Math.min(W - b.w - 8, p.x - b.w / 2));
        let y = p.y - b.h - 10; // står en boble i veien, legger denne seg over
        for (const q of placed) if (x < q.x + q.w + 4 && x + b.w + 4 > q.x && y < q.y + q.h + 4 && y + b.h + 4 > q.y) y = q.y - b.h - 5;
        y = Math.max(6, y); placed.push({ x, y, w: b.w, h: b.h });
        b.n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      }
    },

    // HUD.
    hud(show = true) { root.classList.toggle('hud-off', !show); if (!show) letGo(); },
    setLives(n) { n = Math.round(clamp(n, 0, 9)); heads.forEach((h, i) => h.classList.toggle('gone', i >= n)); lives.setAttribute('aria-label', `${n} av 9 liv`); lives.classList.toggle('last', n <= 2); },
    setXP(l, xp, need) {
      ui.setLevel(l); const f = need > 0 && isFinite(need) ? clamp(xp / need) : 1;
      thread.style.strokeDashoffset = (100 - f * 100).toFixed(1); text(xpNum, need > 0 && isFinite(need) ? `${Math.floor(xp)}/${need}` : 'Full');
    },
    setLevel(l) {
      if (l === level) return; level = l; text(lvl, l);
      for (const [k, b] of locks) { const no = (k.level ?? 0) > l; b.classList.toggle('off', no); b.disabled = no; b.setAttribute('aria-label', no ? `${k.name}, fra nivå ${k.level}` : `${k.name}${k.desc ? '. ' + k.desc : ''}`); }
    },
    levelUp(l, k, s) {
      ui.setLevel(l); text(luNum, `Nivå ${l}`); text(luLine, s || ''); const n = typeof k === 'string' ? k : k?.name; luNew.textContent = ''; luNew.hidden = !n;
      if (n) { if (k.key != null && !coarse) luNew.append(el('kbd', '', keyName(k.key))); else if (ICON[k.id]) luNew.append(icon(k.id)); luNew.append(el('span', '', `Nytt drap: ${n}`)); }
      luT = showFor(banner, 4600, luT);
    },
    setQuest(t, s, n, count) {
      const key = [t, s, n, count].join('|'); if (key === qKey) return; qKey = key;
      questBox.hidden = !t && !s; text(qTitle, t); text(qText, s); const has = count > 0; qTokens.parentNode.hidden = !has;
      if (has) {
        if (qTokens.childElementCount !== count) { qTokens.textContent = ''; if (count <= 10) for (let i = 0; i < count; i++) qTokens.append(el('span', 'leash', icon('leash'), icon('cut'))); }
        [...qTokens.children].forEach((c, i) => c.classList.toggle('is-cut', i < n)); text(qNum, `${n || 0} av ${count}`);
      }
    },
    setPrompt(s) { if (s) text(pText, s); prompt.classList.toggle('on', !!s); },
    // v = hvor mye som er igjen å vente: 1 rett etter bruk, 0 når klar.
    setCooldown(id, v) { v = Math.round(clamp(v) * 60) / 60; for (const b of cds.get(id) || []) if (b._cd !== v) { b._cd = v; b.style.setProperty('--cd', v * 360 + 'deg'); b.classList.toggle('wait', v > 0); } },
    setTarget(n, t) { if (n) { text(tName, n); text(tTitle, t); } target.classList.toggle('on', !!n); },
    setAlert(v, kind) {
      v = clamp(v); const on = v > .02 && !!kind; alertBox.classList.toggle('on', on); if (!on) return;
      v = Math.round(v * 50) / 50; if (alertBox._v === v && alertBox._k === kind) return; alertBox._v = v; alertBox._k = kind;
      pup.setAttribute('rx', (1.5 + v * 7.5).toFixed(1)); aFill.style.transform = `scaleX(${v})`; alertBox.classList.toggle('hot', v >= .7);
      text(aText, kind === 'guard' ? (v >= 1 ? 'Vakta har sett deg' : 'Vakta myser') : (v >= 1 ? 'Hunden bjeffer' : 'Hunden værer deg'));
    },
    killcard(n, last, kn, xp) { text(kHead, n); text(kLast, last); kLast.hidden = !last; text(kFoot, [kn, xp ? `+${xp} erfaring` : ''].filter(Boolean).join(', ')); toastBox.classList.remove('on'); cardT = showFor(card, 3800, cardT); },
    toast(s) { text(toastBox, s); toastT = showFor(toastBox, 3000, toastT); },
    boss(n, v) { const on = v != null && !!n; bossBox.classList.toggle('on', on); root.classList.toggle('has-boss', on); if (on) { text(bName, n); bFill.style.setProperty('--v', clamp(v)); } },
    vision(on) { root.classList.toggle('seeing', !!on); visBtn?.classList.toggle('held', !!on); },
    setSneak(on) { sneakBtn?.classList.toggle('held', !!on); },
    damage() { hurtT = showFor(hurt, 620, hurtT); },

    // Iris: true lukker bildet til svart, false åpner det igjen.
    fade(on, cb) {
      if (irisCb) { const f = irisCb; irisCb = null; f(); } clearTimeout(irisT); cancelAnimationFrame(irisRaf); irisCb = cb || null;
      const R = Math.hypot(innerWidth, innerHeight) / 2 + 20, ms = calm.matches ? 250 : 850, t0 = performance.now(); iris.classList.add('on'); iris.classList.toggle('calm', calm.matches);
      const draw = p => { if (calm.matches) { setR(0); iris.style.opacity = on ? p : 1 - p; } else { iris.style.opacity = 1; const q = on ? 1 - p : p; setR(R * q * q); } };
      draw(0); const run = () => { const p = clamp((performance.now() - t0) / ms); draw(p); if (p < 1) irisRaf = requestAnimationFrame(run); }; irisRaf = requestAnimationFrame(run);
      irisT = setTimeout(() => { cancelAnimationFrame(irisRaf); draw(1); if (!on) iris.classList.remove('on'); const f = irisCb; irisCb = null; f?.(); }, ms + 30);
    },

    // Menyene. Knappen som trykkes, lukker selv menyen.
    pause(show, { onResume, onHelp, onMute } = {}) {
      if (!show) { help(false); if (pauseM) closeMenu(pauseM); pauseM = muteBtn = null; return; }
      if (pauseM) return;
      const resume = () => { ui.pause(false); onResume?.(); };
      muteBtn = btn('', () => { const m = onMute?.(); setMuted(typeof m === 'boolean' ? m : !muted); });
      setMuted(muted);
      pauseM = openMenu('pause', el('div', 'felt sheet small', el('h2', '', 'Pause'), el('p', 'lead', 'Naomi stirrer på en vegg. Det er helt normalt.'),
        el('div', 'col', btn('Fortsett', resume, 'main'), btn('Slik spiller du', () => { onHelp?.(); help(true); }), muteBtn)), { esc: resume, label: 'Pause' });
    },
    setMuted,
    gameOver({ onRetry } = {}) {
      const m = openMenu('over', el('div', 'film', el('p', 'lead', 'Ni liv. Alle brukt.'), el('h2', '', 'Snipp, snapp, pus'), el('p', '', 'Hundefolket kan puste ut. Foreløpig.'),
        el('div', 'row', btn('Stå opp igjen', () => { closeMenu(m); onRetry?.(); }, 'main'))), { label: 'Spillet er over' });
    },
    end({ time, kills: k, level: l, dogs, lives: n, onAgain } = {}) {
      const m = openMenu('end', el('div', 'felt sheet', el('h2', '', 'Naomi ble hundemenneske'), el('p', 'lead', 'Hun ber om at det ikke går videre.'),
        board([['Tid brukt', clock(time)], ['Mennesker tatt', k], ['Nivå', l], ['Hunder som følger etter', dogs], ['Liv igjen', n]]),
        el('div', 'row', btn('En kveld til', () => { closeMenu(m); onAgain?.(); }, 'main'))), { label: 'Slutt' });
    },
  };
  ui.setLives(9); ui.setXP(1, 0, 1); ui.setQuest('', '');
  addEventListener('resize', () => { for (const b of bub.values()) b.w = 0; });
  return ui;
}
