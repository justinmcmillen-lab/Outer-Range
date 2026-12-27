/* ============================================================
   10b. GEAR - the rocket pack, once you have earned it
   ============================================================ */
{
  const { City, Life, Geo, clamp, damp } = VC;
  const Gear = VC.Gear = { pack: false, fuel: 1, cap: 1, thrust: 0, brake: 0 }, snd = (n, ...a) => VC.Sound && VC.Sound[n] && VC.Sound[n](...a);
  function packModel(g) {
    g.c(0x2f3a42, 0, .5).bx(0, .02, -.055, .27, .5, .09); g.c(0x3f4a50, 0, .35).bx(0, .27, -.055, .22, .07, .11);
    for (const s of [1, -1]) {
      g.c(0x9c4a2c, 0, .55).push().t(s * .1, .07, -.085).lathe(0, 0, 0, [[0, -.23], [.062, -.255], [.075, -.2], [.075, .17], [.06, .225], [0, .245]], 22).pop();
      g.c(0xf4e4c8, 0, .5).torus(s * .1, .105, -.085, .077, .011, 12, 5, 'y');
      g.c(0xf4e4c8, 0, .5).torus(s * .1, -.055, -.085, .077, .011, 12, 5, 'y');
      g.c(0x8d979c, 0, .7).push().t(s * .1, -.3, -.07).rx(.22).lathe(0, 0, 0, [[.035, .08], [.045, -.01], [.072, -.1]], 11).pop();
      g.c(0xffb060, .5).ball(s * .1, -.395, -.048, .03, 8, 5, 1, .5); // the bell mouth, warm even when idle
      g.c(0x2f3a42, 0, .4).bar([s * .075, .28, -.03], [s * .085, .34, .06], .02, 5);
      g.c(0x3f4a50, 0, .3).push().t(s * .095, .13, .055).rz(s * .06).bx(0, 0, 0, .055, .44, .03).pop(); // shoulder strap
    }
    g.c(0xd9b46a, 0, .8).torus(0, .17, -.045, .045, .01, 12, 4);
    g.c(0x5dffc3, .4).ball(0, .17, -.032, .022, 7, 5, 1, .6);
    g.c(0x1d2228, 0, .3).bx(0, -.02, .05, .1, .06, .02);
  }

  Gear.build = function (scene) { const g = new Geo('solid', 900); packModel(g); this.mesh = new THREE.Mesh(g.build(), VC.mat.live); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.layers.enable(1); scene.add(this.mesh); this.jl = [0, 0, 0, 11, 0xffa050, 2.2]; this.jl.on = 0; this.jl.live = 1; City.lights.push(this.jl); };
  // strapped to your chest bone, so it goes where your back goes
  Gear.wear = function (Pl, B) { const m = this.mesh; this.shown = this.pack && Pl.mode === 'foot'; if (!this.shown) return; const r = B.chestR, o = VC.Flesh.m.add(B.chestP, VC.Flesh.m.mv(r, [0, .075, -.105])), s = .80; m.matrix.set(r[0] * s, r[1] * s, r[2] * s, o[0], r[3] * s, r[4] * s, r[5] * s, o[1], r[6] * s, r[7] * s, r[8] * s, o[2], 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; this.at = o; this.R = r; };
  Gear.update = function (t, dt) {
    this.mesh.visible = !!this.shown && !VC.Player.eye && !(VC.Player.film && VC.Player.film.hide); this.jl.on = 0; this.brake = Math.max(0, this.brake - dt); const k = Math.max(this.thrust, this.brake > 0 ? .7 : 0); if (k > .02 && this.shown && this.at) {
      const mv = VC.Flesh.m.mv, add = VC.Flesh.m.add, Pl = VC.Player; this.jl[0] = Pl.x; this.jl[1] = Pl.y + .7; this.jl[2] = Pl.z; this.jl.on = k; for (const s of [-.11, .11]) { const p = add(this.at, mv(this.R, [s * .8, -.33, -.05])), d = mv(this.R, [0, -1, -.25]); for (let q = 0; q < 2; q++) Life.puff(p[0], p[1], p[2], d[0] * 7 + Pl.vx * .5 + (Math.random() - .5), d[1] * 7, d[2] * 7 + Pl.vz * .5 + (Math.random() - .5), .055, .55, .16 + Math.random() * .08, 7, 3.2, 1.0, .9 * k); }
      if (Math.random() < dt * 14) Life.puff(Pl.x, Pl.y + .5, Pl.z, 0, -2, 0, .2, 1.2, 1.4, .32, .3, .32, .3); if ((this.jt = (this.jt || 0) - dt) < 0) { this.jt = .1; snd('jet'); VC.In.buzz(.10, .22, 110); }
    }
  };
  // called while jump is held in the air: true if it is pushing
  Gear.fly = function (Pl, dt, held) { const go = this.pack && held && this.fuel > .001 && !Pl.ground; if (go) { this.fuel = Math.max(0, this.fuel - dt / (3.4 * this.cap)); this.thrust = damp(this.thrust, 1, 9, dt); } else { this.thrust = damp(this.thrust, 0, 7, dt); if (Pl.ground) this.fuel = Math.min(1, this.fuel + dt / 2.2); } return go; };
}
