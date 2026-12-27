/* ============================================================
   10a. INPUT - a PS5 controller first, keyboard and mouse
   second, thumbs on glass if there is nothing else
   ============================================================ */
{
  const { clamp } = VC;
  // keys: held things. hit: things pressed this frame. mx,my: how far to look, in radians
  const In = VC.In = { keys: {}, hit: {}, mx: 0, my: 0, wheel: 0, lx: 0, ly: 0, gx: 0, gy: 0, rx: 0, ry: 0, gas: 0, up: false, down: false, run: false, locked: false, touch: false, pad: false, sens: 1, invert: false, on: false, last: 0, slow: 1 };
  const MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'use', Enter: 'use', KeyC: 'dodge', ControlLeft: 'dodge', KeyQ: 'melee', KeyG: 'spin', KeyB: 'flare', KeyY: 'two', KeyZ: 'holster', KeyH: 'heal', KeyF: 'torch', KeyX: 'whistle', KeyV: 'shoulder', KeyM: 'map', KeyR: 'reload', KeyT: 'next', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4', Digit5: 'w5', Digit6: 'w6', Digit7: 'w7', Digit8: 'w8', Digit9: 'w9', Escape: 'menu', Tab: 'menu', KeyP: 'menu' };
  In.press = k => { if (!In.keys[k]) In.hit[k] = true; In.keys[k] = true; In.last = performance.now(); }; In.release = k => { In.keys[k] = false; }; In.tap = k => { In.hit[k] = true; In.last = performance.now(); };
  const using = p => { if (In.pad === p) return; In.pad = p; document.body.classList.toggle('pad', p); if (!p) padClear(); VC.UI && VC.UI.device && VC.UI.device(); };
  const padClear = () => { In.gx = In.gy = In.rx = In.ry = In.gas = 0; for (const k of ['jump', 'fire', 'aim', 'down', 'use', 'run', 'spin', 'dup', 'ddn']) In.keys[k] = false; In.sprint = false; };

  In.bind = function (cv) {
    addEventListener('keydown', e => { const t = e.target; if (t.closest && t.closest('input,select,textarea')) return; const k = MAP[e.code]; if (!k) return; if (e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey || e.altKey) return; using(false); if (!In.on && k !== 'menu') return; if (VC.UI && VC.UI.open && k !== 'menu' && k !== 'map') return; if (e.code === 'Enter' && t.closest && t.closest('button')) return; e.preventDefault(); if (!e.repeat) In.press(k); });
    addEventListener('keyup', e => { const k = MAP[e.code]; if (k) In.release(k); }); addEventListener('blur', () => { In.keys = {}; });
    let drag = null; const look = (dx, dy, k) => { In.mx += dx * k * In.sens; In.my += dy * k * In.sens * (In.invert ? -1 : 1); if (Math.abs(dx) + Math.abs(dy) > .5) In.last = performance.now(); };
    const refused = () => { if (!In.ever) In.noLock = true; else if (!In.locked && In.on && VC.UI && !VC.UI.open) VC.UI.hint('Click the picture to look around again.', 5); };
    In.lock = () => { if (In.touch || In.pad) return; try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(refused); else if (!cv.requestPointerLock) In.noLock = true; } catch (e) { refused(); } };
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === cv; if (In.locked && !l && In.on && !In.pad && VC.UI) VC.UI.unlocked(); In.locked = l; if (l) { In.ever = true; In.noLock = false; } }); document.addEventListener('pointerlockerror', refused);
    let moved = 0; addEventListener('mousemove', e => { if (In.pad) { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (moved > 60) { moved = 0; using(false); } } if (In.locked) look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0020 * In.slow); });
    const BTN = ['fire', null, 'aim'];
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') { In.touch = true; document.body.classList.add('touch'); using(false); touch(e); return; } using(false); if (In.touch) { In.touch = false; document.body.classList.remove('touch'); } if (!In.on) return;
      if (!In.locked && !In.noLock) { In.lock(); return; } if (BTN[e.button]) In.press(BTN[e.button]); drag = [e.clientX, e.clientY];
    });
    addEventListener('mousedown', e => { if (In.locked && In.on && BTN[e.button]) In.press(BTN[e.button]); }); addEventListener('mouseup', e => { if (BTN[e.button]) In.release(BTN[e.button]); });
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') { tmove(e); return; } if (In.noLock && In.on && drag) { look(e.clientX - drag[0], e.clientY - drag[1], .0042); drag = [e.clientX, e.clientY]; } });
    addEventListener('pointerup', e => { if (e.pointerType === 'touch') tend(e); else if (BTN[e.button]) In.release(BTN[e.button]); drag = null; }); addEventListener('pointercancel', e => { tend(e); drag = null; }); cv.addEventListener('wheel', e => { In.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
    let stick = null, eye = null; const nub = document.getElementById('stick'), touch = e => { if (!In.on) return; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; nub.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; } else if (!eye) eye = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, tmove = e => { if (stick && e.pointerId === stick.id) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), m = Math.min(d, 52); In.lx = d ? dx / d * m / 52 : 0; In.ly = d ? dy / d * m / 52 : 0; In.run = d > 74; nub.firstElementChild.style.transform = `translate(${In.lx * 38}px,${In.ly * 38}px)`; In.last = performance.now(); } else if (eye && e.pointerId === eye.id) { look(e.clientX - eye.x, e.clientY - eye.y, .0062); eye.x = e.clientX; eye.y = e.clientY; } }, tend = e => { if (stick && e.pointerId === stick.id) { stick = null; In.lx = In.ly = 0; In.run = false; nub.style.opacity = 0; } if (eye && e.pointerId === eye.id) eye = null; };
  };

  /* ---- the controller ---- */
  const NAMES = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'touchpad'];
  const FOOT = { cross: 'jump', circle: 'dodge', square: 'use', triangle: 'heal', l1: 'melee', r1: 'spin', l2: 'aim', r2: 'fire', create: 'map', touchpad: 'map', options: 'menu', r3: 'torch', left: 'prev', right: 'next', down: 'ddn', up: 'dup' };
  const WHEELS = { cross: 'down', circle: 'jump', square: 'use', triangle: 'use', create: 'map', touchpad: 'map', options: 'menu', r3: 'torch', l3: 'run' }, WING = { cross: 'jump', circle: 'down', triangle: 'use', square: 'use', create: 'map', touchpad: 'map', options: 'menu', l3: 'run', r3: 'torch' };
  // some browsers hand a Sony pad over just as it comes off the wire, so its buttons are put back in the usual order
  const SONY = /054c|dualsense|dualshock|playstation/i, LINUX = /Linux|X11/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent), RAW = LINUX ? { b: [0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 11, 12, -1, -1, -1, -1, 10, -1], rx: 3, ry: 4 } : { b: [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13], rx: 2, ry: 5 };
  const read = (g, k) => {
    const on = i => { const b = g.buttons[i]; return !!b && (b.pressed || b.value > .35); }, val = i => g.buttons[i] ? g.buttons[i].value : 0, ax = i => g.axes[i] || 0;
    if (g.mapping === 'standard' || !SONY.test(g.id)) return { b: NAMES.map((_, i) => on(i)), lx: ax(0), ly: ax(1), rx: ax(2), ry: ax(3), l: val(6), r: val(7) };
    const b = RAW.b.map(i => i >= 0 && on(i)); if (LINUX) { b[12] = ax(7) < -.5; b[13] = ax(7) > .5; b[14] = ax(6) < -.5; b[15] = ax(6) > .5; } else { if (k.hat === undefined) { const h = g.axes.findIndex((v, i) => i > 2 && v > 1.05); if (h > 0) k.hat = h; } const v = k.hat === undefined ? 2 : ax(k.hat); if (v <= 1.05) { const d = Math.round((v + 1) * 3.5); b[12] = d === 7 || d < 2; b[15] = d > 0 && d < 4; b[13] = d > 2 && d < 6; b[14] = d > 4; } }
    return { b, lx: ax(0), ly: ax(1), rx: ax(RAW.rx), ry: ax(RAW.ry), l: +b[6], r: +b[7] };
  };
  const dead = (x, y, z = .13) => { const m = Math.hypot(x, y); if (m < z) return [0, 0]; const k = Math.min(1, (m - z) / (.94 - z)) / m; return [x * k, y * k]; };
  const known = new Map(); let cur = null, lost = 0;
  In.poll = function (dt) {
    let L = []; try { L = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(g => g && g.connected && g.buttons.length > 5 && g.mapping !== 'xr-standard'); } catch (e) { }
    const all = L.map(g => { let k = known.get(g.index); const first = !k || k.id !== g.id; if (first) known.set(g.index, k = { id: g.id, was: [] }); const s = read(g, k); s.k = k; k.g = g; s.hits = NAMES.filter((n, i) => s.b[i] && !k.was[i]); s.outs = NAMES.filter((n, i) => !s.b[i] && k.was[i]); k.was = s.b; if (Math.hypot(s.lx, s.ly) < .3) k.l0 = 1; if (Math.hypot(s.rx, s.ry) < .3) k.r0 = 1; [s.lx, s.ly] = k.l0 ? dead(s.lx, s.ly) : [0, 0]; [s.rx, s.ry] = k.r0 ? dead(s.rx, s.ry, .1) : [0, 0]; return s; });
    for (const [i, k] of known) if (!all.some(s => s.k === k)) known.delete(i);
    let m = all.find(s => s.k === cur); const o = all.find(s => s.k !== cur && s.hits.length); if (cur && !m && this.pad) { using(false); lost = 1; if (this.on && VC.UI && !VC.UI.open) { VC.UI.show('menuP'); VC.UI.toast('The controller has gone quiet.', 'Press its PS button to wake it, or carry on with the keyboard.'); } } if (!m || o) m = o || m || all[0]; cur = m ? m.k : null; if (!m) return;
    if (m.hits.length || Math.hypot(m.lx, m.ly) > .35 || Math.hypot(m.rx, m.ry) > .35) { if (!this.pad) { using(true); VC.Sound && VC.Sound.on && VC.Sound.A && VC.Sound.A.resume(); } this.last = performance.now(); } if (!this.pad) return;
    this.raw = m; const UI = VC.UI;
    if (UI && (UI.open || !this.on || UI.talking && UI.talking())) { padClear(); UI.padNav && UI.padNav(m, dt); shut = new Set(NAMES.filter((n, i) => m.b[i])); return; }
    for (const n of [...shut]) if (!m.b[NAMES.indexOf(n)]) shut.delete(n); // a button that closed a page must come up again first
    const Pl = VC.Player, mode = Pl ? Pl.mode : 'foot', M = mode === 'road' ? WHEELS : mode === 'car' ? WING : FOOT;
    for (const n of m.hits) if (!shut.has(n)) { if (n === 'l3' && M === FOOT) this.sprint = !this.sprint; else if (M[n]) this.press(M[n]); } for (const n of m.outs) if (M[n]) this.release(M[n]);
    this.gx = m.lx; this.gy = m.ly; this.rx = m.rx; this.ry = m.ry; this.gas = M === FOOT ? 0 : m.r - m.l; if (Math.hypot(m.lx, m.ly) < .3) { if ((this.slack = (this.slack || 0) + dt) > .25) this.sprint = false; } else this.slack = 0;
    // a small push looks slowly, a full one quickly, and it eases off when something is in your sights
    const r = Math.hypot(m.rx, m.ry), full = r > .97 ? (this.fullT = Math.min(1, (this.fullT || 0) + dt * 2.2)) : (this.fullT = 0), k = r * r * (.55 + .45 * r), S = this.sens * this.slow; if (r > 0) { this.mx += m.rx / r * k * dt * (3.0 + full * 1.7) * S; this.my += m.ry / r * k * dt * 2.05 * S * (this.invert ? -1 : 1); }
  };
  let shut = new Set();
  In.axis = function () { let x = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0) + this.lx + this.gx, y = (this.keys.b ? 1 : 0) - (this.keys.f ? 1 : 0) + this.ly + this.gy; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } return [x, y, Math.min(1, d)]; };
  // a shake in the hands: a is the heavy side, b the light one
  let until = 0, force = 0; In.buzz = (a, b, ms) => { if (!In.pad || !cur || VC.Save && VC.Save.set.rumble === false) return; const t = performance.now(), f = Math.max(a, b * .7); if (t < until && f < force) return; until = t + ms; force = f; const v = cur.g.vibrationActuator; try { const r = v && v.playEffect ? v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(a), weakMagnitude: clamp(b) }) : cur.g.hapticActuators && cur.g.hapticActuators[0] && cur.g.hapticActuators[0].pulse(clamp(f), ms); if (r && r.catch) r.catch(() => { }); } catch (e) { } };
  // what each button looks like
  const MARK = { cross: 'M-.5-.5.5.5M.5-.5-.5.5', circle: 'M0-.58A.58.58 0 1 1-.01-.58Z', square: 'M-.5-.5H.5V.5H-.5Z', triangle: 'M0-.62.62.44H-.62Z' }, WORD = { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', l3: 'L3', r3: 'R3', create: 'Create', options: 'Options', touchpad: 'Touchpad', ls: 'Left stick', rs: 'Right stick', up: 'D-pad ↑', uph: 'Hold D-pad ↑', r1h: 'Hold R1', dnh: 'Hold D-pad ↓', down: 'D-pad ↓', left: 'D-pad ←', right: 'D-pad →', sides: 'D-pad ← →' };
  In.glyph = n => MARK[n] ? `<kbd class="ps ${n}" role="img" aria-label="${n} button"><svg viewBox="-1 -1 2 2" aria-hidden="true"><path d="${MARK[n]}"/></svg></kbd>` : `<kbd>${WORD[n] || n}</kbd>`;
  const KB = { jump: ['Space', 'cross'], dodge: ['C', 'circle'], use: ['E', 'square'], heal: ['H', 'triangle'], flare: ['B', 'up'], melee: ['Q', 'l1'], spin: ['G', 'r1'], two: ['Y', 'uph'], holster: ['Z', 'r1h'], aim: ['Right click', 'l2'], fire: ['Click', 'r2'], torch: ['F', 'r3'], map: ['M', 'touchpad'], menu: ['Esc', 'options'], run: ['Shift', 'l3'], next: ['T', 'right'], reload: ['R', 'square'], sides: ['1 to 9', 'sides'], whistle: ['X', 'down'], shoulder: ['V', 'dnh'], move: ['W A S D', 'ls'], look: ['Mouse', 'rs'] };
  In.key = a => { const k = KB[a]; return !k ? a : In.pad ? In.glyph(k[1]) : `<kbd>${k[0]}</kbd>`; };
  In.say = s => s.replace(/\{(\w+)\}/g, (_, a) => In.key(a)); // turns {jump} into the right button for whatever is in your hands
}
