/* ============================================================
   16. ARMS - what you fight with. Everything runs off one cell
   that fills itself back up, quicker where there is light
   ============================================================ */
{
  const { City, Life, Geo, FX, In, Player: Pl, PI, TAU, clamp, lerp, damp, sstep, angDiff, CURB } = VC, U = VC.U, V3 = THREE.Vector3, M = VC.Flesh.m;
  const Ar = VC.Arms = { i: 0, cell: 1, hot: 0, cd: 0, swing: -1, charge: 0, dry: 0, torch: true, tk: 0, zoom: 0, spread: 0, target: null, heals: 2, flares: 3, flareT: 0, lw: -1, relL: 0, cdL: 0, kbL: 0, hand: 0, pend: 0 }, Sp = VC.Spin;
  const snd = (n, ...a) => VC.Sound[n] && VC.Sound[n](...a), up = k => (VC.Save.up && VC.Save.up[k]) || 0;
  Ar.KIT = VC.GUNS.map((d, i) => Object.assign(d, { name: d.n, i, am: d.cap || 0, cap: d.cap || 0, n: d.pellets, kick: d.auto ? .34 : d.long ? 1.6 : d.dmg > 100 ? 2 : 1 }));
  // the one in his other hand, if he has called for it and both hands are free to hold one
  Object.defineProperty(Ar, 'l', { get() { return Ar.lw >= 0 && Ar.lw !== Ar.i && !Ar.cur.long ? Ar.lw : -1; }, set(v) { Ar.lw = v; } });
  // his own guns never run dry here: this city has nothing if not lead. What the police left does
  const load = d => { const n = Ar.full(d) - d.am; if (!d.mod) { d.am += n; return; } const R = VC.Mod.res, k = Math.min(n, R(d.i)); d.am += k; R(d.i, -k); }, more = d => !d.mod || VC.Mod.res(d.i) > 0;
  Ar.count = d => d.mod ? `${d.am} / ${VC.Mod.res(d.i)}` : `${d.am} of ${Ar.full(d)}`;
  Object.defineProperty(Ar, 'cur', { get() { return Ar.KIT[Ar.i]; } });

  Ar.build = function () { U.uFC.value.set(1.0, .93, .80).multiplyScalar(1.15); U.uFD.value.w = Math.cos(.54); U.uFP.value.w = 46; };
  Ar.full = d => d.mod ? d.cap : d.cap + (d.cap > 2 ? Math.round(d.cap / 6) * up('cell') : d.cap > 1 ? 0 : 0);
  Ar.fill = function () { for (const d of this.KIT) if (!d.mod) d.am = this.full(d); this.rel = this.relL = 0; this.dry = 0; };
  Ar.reload = function () { const d = this.cur, e = this.l >= 0 ? this.KIT[this.l] : null; if (Sp.on || Sp.holst) return; if (!this.rel && d.am < this.full(d) && more(d)) { this.rel = .0001; snd('reload', d.reload); } if (e && !this.relL && e.am < this.full(e) && more(e)) { this.relL = .0001; if (!this.rel) snd('reload', e.reload); } };

  /* ---- where you are pointing ---- */
  const f = new V3(), A = { o: [0, 0, 0], d: [0, 0, -1], p: [0, 0, 0] };
  const dirOf = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const wall = (o, d, max) => { let t = City.ray(o[0], o[1], o[2], d[0], d[1], d[2], max, .45); return t; };
  function sight() { // what the middle of the screen is on
    const c = VC.eng.cam, e = c.matrixWorld.elements, d = [-e[8], -e[9], -e[10]], back = Pl.cr || 1, o = [c.position.x + d[0] * back * .95, c.position.y + d[1] * back * .95, c.position.z + d[2] * back * .95]; const w = wall(o, d, 90); let h = VC.Foes.ray(o, d, w, .02);
    // nose to nose the camera looks right over its head, but he would not miss: anything he is up against and facing is hit
    if (!h || h.t > 1.7) { let bd = 1.55; for (const z of VC.Foes.list) if (z.hp > 0 && z.state !== 'lie' && Math.abs(z.y - Pl.y) < 1) { const x = z.x - Pl.x, q = z.z - Pl.z, L = Math.hypot(x, q); if (L < bd && (x * d[0] + q * d[2]) / (L * Math.hypot(d[0], d[2]) || 1) > .78) { bd = L; const c = z.B && z.B.chestP || [z.x, z.y + 1.1, z.z]; h = { t: Math.max(.1, L - .2), part: 'body', z, near: [c[0] - x / L * .16, c[1], c[2] - q / L * .16] }; } } }
    if (h && h.near) { o.splice(0, 3, Pl.x, Pl.y + 1.4, Pl.z); const v = h.near.map((q, i) => q - o[i]), L = Math.hypot(...v) || 1; for (let i = 0; i < 3; i++) d[i] = v[i] / L; } const t = h ? h.t : w; A.o = o; A.d = d; A.hit = h; A.p = h && h.near || [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; return A;
  }
  Ar.aimAt = A;
  // a little help for thumbs: the nearest thing worth hitting inside a narrow cone
  function helper() {
    const c = VC.eng.cam.position, best = VC.Foes.cone([c.x, c.y, c.z], A.d, In.pad ? lerp(.13, .10, Pl.aim) : .045, 46); Ar.target = best;
    let slow = 1; if (In.pad && best) slow = lerp(.62, .42, Pl.aim) + clamp(best.a / .10) * .5; In.slow = Math.min(1, slow) * lerp(1, .62, Pl.aim) * (Ar.zoom ? .6 : 1);
  }
  const bend = (d, k) => { const b = Ar.target; if (!b || !k) return d; const w = clamp(1 - b.a / k); if (w <= 0) return d; const n = M.nrm([lerp(d[0], b.d[0], w > .15 ? 1 : w * 6), lerp(d[1], b.d[1], w > .15 ? 1 : w * 6), lerp(d[2], b.d[2], w > .15 ? 1 : w * 6)]); return n; };

  /* ---- each frame, before the body is posed ---- */
  Ar.input = function (dt, t, live) {
    const h = In.hit; Sp.input(dt, h, live); const W = this.cur, lit = VC.Power.at(Pl.x, Pl.z) > .6, S = VC.Save; this.cd = Math.max(0, this.cd - dt); this.hot = Math.max(0, this.hot - dt); this.lastShot = (this.lastShot || 0) + dt; this.cap = 1 + .25 * up('cell');
    if (this.rel) { this.rel += dt / (W.reload * (1 - .12 * up('cell'))); if (this.rel >= 1) { this.rel = 0; load(W); snd('click'); } } const E = this.l >= 0 ? this.KIT[this.l] : null; this.cdL = Math.max(0, this.cdL - dt); if (this.relL) { if (!E) this.relL = 0; else { this.relL += dt / (E.reload * (1 - .12 * up('cell'))); if (this.relL >= 1) { this.relL = 0; load(E); snd('click'); } } } this.kbL = damp(this.kbL, 0, 11, dt); this.pend = Math.max(0, this.pend - dt); for (const d of this.KIT) if (d === W || d === E) d.away = 0; else if (d.am < this.full(d) && more(d)) { d.away = (d.away || 0) + dt; if (d.away > d.reload * 1.6) { load(d); d.away = 0; } } this.cell = this.rel ? this.rel : W.am / this.full(W); this.dry = this.rel ? 1 : 0; if (h.two && live) this.two();
    if (this.flares < 3 + up('flare')) { this.flareT += dt * (lit ? 5 : 1); if (this.flareT > 26) { this.flareT = 0; this.flares++; } } this.zoom = damp(this.zoom, Pl.aim > .6 && W.zoom ? 1 : 0, 10, dt);
    if (h.torch && live) { this.torch = !this.torch; snd('click'); } sight(); if (!live) { this.charge = 0; In.slow = 1; this.torchAt(dt, t); return; } helper();
    if (In.pad && h.aim && this.target && this.target.a < .17 && !this.zoom) { const b = this.target.d, y = Math.atan2(-b[0], -b[2]), p = Math.asin(clamp(b[1], -1, 1)); this.snapY = angDiff(Pl.yaw, y); this.snapP = p - Pl.pitch; } if (this.snapY || this.snapP) { const k = 1 - Math.exp(-22 * dt); Pl.yaw += this.snapY * k; Pl.pitch += this.snapP * k; this.snapY *= 1 - k; this.snapP *= 1 - k; if (Math.abs(this.snapY) + Math.abs(this.snapP) < .002) this.snapY = this.snapP = 0; }
    // a held trigger follows what it is on, gently
    if (In.pad && Pl.aim > .5 && this.target && this.target.a < .05 && Math.hypot(In.rx, In.ry) < .5) { const b = this.target.d, y = Math.atan2(-b[0], -b[2]); Pl.yaw += angDiff(Pl.yaw, y) * Math.min(1, dt * 2.4); }
    const own = S.guns, go = this.go = k => { const W = this.cur; if (VC.Save.guns.includes(k) && k !== this.i && Sp.cut()) { if (Sp.holst) Sp.set(false); if (k === this.lw) { this.lw = this.i; this.relL = 0; } const n = this.KIT[k]; W.away = this.rel * W.reload * 1.6; this.i = k; this.rel = n.am <= 0 && n.away ? Math.min(.99, n.away / (n.reload * 1.6)) : 0; this.cd = .24; snd('swap'); VC.UI.weapon(); } }; for (let k = 0; k < 9; k++) if (h['w' + (k + 1)] && own[k] !== undefined) go(own[k]); if (h.next || h.prev || In.wheel) { const n = own.length, k = own.indexOf(this.i), s = h.prev || In.wheel < 0 ? n - 1 : 1; let q = (k + s) % n; if (own[q] === this.lw) q = (q + s) % n; go(own[q]); In.wheel = 0; } if (h.reload) this.reload();
    if (h.heal && this.heals > 0 && Pl.hp < Pl.max - 1) { this.heals--; Pl.mend = 1.2; snd('heal'); FX.flash(Pl.x, Pl.y + 1, Pl.z, 6, 0x7dffb0, 2, .5); } else if (h.heal && !this.heals) VC.UI.toast('No tonic left.', 'The dead drop them. So does standing in the light.');
    if (h.flare && Pl.roll < 0) { if (this.flares > 0) { this.flares--; this.toss = .34; const d = dirOf(Pl.yaw, clamp(Pl.pitch + .22, -.4, 1.1)); setTimeout(() => FX.flare(Pl.x + d[0] * .5, Pl.y + 1.55, Pl.z + d[2] * .5, d[0] * 13 + Pl.vx * .5, d[1] * 13 + 1.5, d[2] * 13 + Pl.vz * .5), 90); snd('toss'); } else VC.UI.toast('No flares.', 'They come back, slowly. Faster in the light.'); } this.toss = Math.max(0, (this.toss || 0) - dt);
    if (h.melee && Pl.mode === 'foot' && !Sp.air() && this.swing < 0 && Pl.roll < 0 && this.charge <= 0) { Sp.stop(); if (Sp.holst) { Sp.set(false); Sp.u = 0; } this.swing = 0; this.sw = (this.sw || 0) + 1; this.did = false; snd('swing'); const T = VC.Foes.nearest(Pl.x, Pl.z, 3.2, Pl.aim > .3 ? Pl.yaw + PI : Pl.h, 1.5); if (T) { Pl.h = Math.atan2(T.x - Pl.x, T.z - Pl.z); if (T.d > 1.3) Pl.kick = [Math.sin(Pl.h) * 5, Math.cos(Pl.h) * 5]; } }
    if (this.swing >= 0) { this.swing += dt / .46; if (this.swing > .34 && !this.did) { this.did = true; let n = 0; for (const z of VC.Foes.within(Pl.x, Pl.y, Pl.z, 2.3, Pl.h, 1.25)) { VC.Foes.hit(z, 66 * (1 + .25 * up('dmg')), z.hp < 70 && Math.random() < .5 ? 'head' : 'body', [Math.sin(Pl.h), 0, Math.cos(Pl.h)], { push: 3.4, blade: 1, at: [z.x, z.y + 1.25, z.z] }); n++; } if (n) { snd('thwack'); Pl.shake = Math.max(Pl.shake, .12); In.buzz(.7, .4, 90); } } if (this.swing >= 1) this.swing = -1; }
    // the trigger
    const can = Pl.roll < 0 && this.swing < 0 && !Pl.busy && Sp.ready, press = h.fire && !Sp.eat || Sp.shot; if (press) this.pend = .45; const pull = d => d.cap > 2 ? In.keys.fire && !Sp.eat || Sp.shot : this.pend > 0;
    if (can) { let left = false; if (E && this.cd <= 0 && this.cdL <= 0) { const a = W.am > 0 && !this.rel, b = E.am > 0 && !this.relL; left = b && (!a || this.hand === 1); }
      if (left) { if (pull(E)) { this.pend = 0; this.hand = 0; this.shoot(E, t, true); } } else if (this.cd <= 0 && !(E && this.cdL > 0)) { if (W.am <= 0) { if (!this.rel) { if (more(W)) this.reload(); else if (press) { snd('empty'); const o = own.filter(k => !this.KIT[k].mod); VC.UI.toast(`${W.name}: empty.`, 'Look for the green light. Or go back to what never runs out.'); if (o.length) go(o[o.length - 1]); } } } else if (this.rel) { if (press && W.cap > 2) { this.rel = 0; this.pend = 0; this.shoot(W, t); } } else if (pull(W)) { this.pend = 0; this.hand = 1; this.shoot(W, t); } } }
    this.spread = damp(this.spread, 0, 7, dt); if (Pl.mend > 0) { Pl.mend -= dt; Pl.hp = Math.min(Pl.max, Pl.hp + dt * 48); } this.torchAt(dt, t);
  };

  // a second pistol, for the other hand
  Ar.two = function () { if (this.lw >= 0) { this.lw = -1; this.relL = 0; snd('leather'); VC.UI.weapon(); return; } if (this.cur.long) { VC.UI.toast(`The ${this.cur.name} takes both hands.`); return; } const o = VC.Save.guns.filter(k => k !== this.i && !this.KIT[k].long).sort((a, b) => this.KIT[b].dmg - this.KIT[a].dmg); if (!o.length) { VC.UI.toast('Only one pistol on you.', 'Find another and you can carry one in each hand.'); return; } if (!Sp.cut()) return; this.lw = o[0]; if (Sp.holst) Sp.set(false); snd('draw'); VC.UI.weapon(); };
  Ar.shoot = function (W, t, left) {
    W.am--; this.shots = (this.shots || 0) + 1; this.lastShot = 0; this.hip = Pl.aim < .5 && !W.mod; if (left) { this.cdL = W.cool * .62; this.kbL = 1; } else { this.cd = W.cool * (W.mod ? 1 : Pl.aiming || W.long ? 1.12 : .86) * (this.l >= 0 ? .62 : 1); this.cdT = this.cd; } this.hot = .7; const eye = A.o, dm = W.dmg * (1 + .22 * up('dmg')), base = A.hit && A.hit.part === 'head' ? A.d : bend(A.d, In.pad ? lerp(.085, .060, Pl.aim) : .016), m = left && VC.Cow.tipL ? { x: VC.Cow.tipL[0], y: VC.Cow.tipL[1], z: VC.Cow.tipL[2] } : Pl.muzzle, from = Math.hypot(m.x - Pl.x, m.z - Pl.z) > 1.6 ? [Pl.x, Pl.y + 1.4, Pl.z] : [m.x, m.y, m.z];
    const jit = k => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * k, rx = [Math.cos(Pl.yaw), 0, -Math.sin(Pl.yaw)]; return M.nrm([base[0] + rx[0] * Math.cos(a) * r, base[1] + Math.sin(a) * r, base[2] + rx[2] * Math.cos(a) * r]); };
    const max = (W.pierce || 1) + (up('dmg') >= 2 && !W.n ? 1 : 0); for (let k = 0; k < (W.n || 1); k++) { const d = jit(W.n ? W.cone * lerp(1, .72, Pl.aim) : W.spread + lerp(.018, 0, Pl.aim) + this.spread * .02), w = wall(eye, d, W.n ? 34 : 95), L = VC.Foes.through(eye, d, w, W.n ? .05 : .03).slice(0, max), e = L.length === max ? L[max - 1].t : w, p = [eye[0] + d[0] * e, eye[1] + d[1] * e, eye[2] + d[2] * e]; for (const h of L) { VC.Foes.hit(h.z, dm * (W.n ? clamp(1.25 - h.t / 24, .2, 1) : 1), h.part, d, { push: W.n ? 2.4 : dm / 60, at: h.p, pop: !W.n || h.t < 14, cal: W.n ? 3 : dm > 140 ? 3 : dm > 50 ? 2 : 1, near: h.t < (W.n ? 7 : 3) }); if (h.z.type !== 'dead') FX.sparks(...h.p, 2, [4, 3, 1.5], 2.5); } FX.bolt(from, p, { c: [1.1, .72, .34], w: .006, life: .05, wild: 0 }); if (L.length < max && e < 90) { FX.dust(...p, 2, .12); FX.sparks(...p, 2, [3, 2.2, 1], 2.5); if (L.length && L[L.length - 1].z.type === 'dead') VC.Dread.wall(L[L.length - 1].p, d, W.n ? .5 : 1); } }
    // black powder: a lick of flame and a good deal of smoke
    if (W.mod) { VC.Mod.fired(W, from, base, left); } for (let k = 0; k < 4; k++) Life.puff(from[0] + base[0] * k * .07, from[1] + base[1] * k * .07, from[2] + base[2] * k * .07, base[0] * 3, base[1] * 3, base[2] * 3, .055 - k * .009, .2, .07, 2.6, 1.3, .4, .9); for (let k = 0; k < W.smoke; k++) Life.puff(...from, base[0] * (1.5 + Math.random() * 3) + (Math.random() - .5) * .8, base[1] * 2 + .3 + Math.random() * .4, base[2] * (1.5 + Math.random() * 3) + (Math.random() - .5) * .8, .06, .42, 1.1 + Math.random() * .8, .34, .33, .32, .34);
    if (W.auto) FX.flash(...from, 7, 0xffb878, .9, .16); else FX.flash(...from, W.n || dm > 150 ? 9 : 6, 0xffb060, W.n || dm > 150 ? 2.6 : 1.5, .08); snd('shot', W.vol * (W.auto ? .62 : 1), W.pitch); if (W.mod) snd('crack', W.vol, W.pitch); if (W.lv) setTimeout(() => snd('rack'), 120); VC.Foes.noise(Pl.x, Pl.z, 34 + W.vol * 14); this.spread = Math.min(1, this.spread + .2); Pl.shake = Math.max(Pl.shake, W.n || dm > 150 ? .13 : 0); In.buzz(W.vol * .55, .5, 70 + W.vol * 50); Pl.recoil = Math.min(1.3, (Pl.recoil || 0) + W.kick * .5); if (!left) this.kb = W.auto ? .45 : 1; if (W.auto && U.uCalm.value < .5) Pl.pitch += .0035 + Math.random() * .003; VC.UI.fired(); if (W.am <= 0) setTimeout(() => { if ((this.cur === W || this.l === W.i) && W.am <= 0 && more(W)) this.reload(); }, 160);
  };
  Ar.hide = function () { };

  /* ---- the torch on your shoulder, or the headlamp of whatever you are riding ---- */
  const tp = new V3(), td = new V3(0, 0, -1);
  Ar.torchAt = function (dt, t) {
    const P = U.uFP.value, D = U.uFD.value; let on = this.torch && !Pl.dead && VC.In.on ? 1 : 0, o, d, w = Math.cos(.54), r = 46, k = 1; const V = Pl.mode === 'road' ? VC.Road.car : Pl.mode === 'car' ? VC.Car : null;
    if (V) { const s = Math.sin(V.h), c = Math.cos(V.h), q = V === VC.Car; o = [V.x + s * (q ? 2.7 : 1.4), V.y + (V.two ? 1.02 : .9), V.z + c * (q ? 2.7 : 1.4)]; d = M.nrm([s, q ? -.30 : -.10, c]); w = Math.cos(.50); r = 78; k = 2.0; } else { const y = Pl.yaw, rx = Math.cos(y), rz = -Math.sin(y); d = dirOf(y, Pl.pitch + .015); o = [Pl.x + rx * .24 + d[0] * .25, Pl.y + 1.52 + VC.Horse.mk * 1.05 - (Pl.roll >= 0 ? .7 : 0), Pl.z + rz * .24 + d[2] * .25]; }
    const lit = VC.Power.at(o[0], o[2]); if (lit > .9 && !V) k *= .55; if (Pl.mode === 'relax' || Pl.film) on = 0; if (VC.glitch > 0) on *= Math.random() < .5 ? 0 : 1; U.uFOn.value = this.tk = damp(this.tk, on, 16, dt); td.set(d[0], d[1], d[2]); const e = 1 - Math.exp(-(V ? 12 : 20) * dt); D.x = lerp(D.x, d[0], e); D.y = lerp(D.y, d[1], e); D.z = lerp(D.z, d[2], e); const l = Math.hypot(D.x, D.y, D.z) || 1; D.x /= l; D.y /= l; D.z /= l; D.w = w; P.set(o[0], o[1], o[2], r); const f = VC.Flesh.n1(t * 3, 5) > .82 && !V && U.uCalm.value < .5 ? .90 : 1; U.uFC.value.set(1.0, .93, .80).multiplyScalar(1.6 * k * f * this.tk);
  };
}
