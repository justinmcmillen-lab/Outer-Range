/* ============================================================
   09b. ROOFTOPS - the other city, the one above the signs.
   Pads to put the car down on, sheds people live in, gardens,
   washing, and somebody up there most nights
   ============================================================ */
{
  const { City, Life, Geo, Flock, PI, TAU, rng, CURB } = VC;
  const Roofs = VC.Roofs = { pads: [], scenes: 0, people: 0 };

  /* ---- the pieces ---- */
  const LEAF = [0x4e7f52, 0x5f9a5a, 0x3f6b48, 0x7aa85e, 0x87643a];

  function shed(g, R, w, d) {                                     // somebody's place
    const W = Math.min(w, R.r(3.4, 4.6)), D = Math.min(d, R.r(2.8, 3.8)), H = R.r(2.1, 2.5);
    const wall = R.pick([0xcfc2a8, 0xb9a98c, 0x9fb0ad, 0xc8a98e, 0xa8b6c2]);
    g.c(wall, 0, .25).bx(0, H / 2, 0, W, H, D);
    g.c(R.pick([0x7d4b3a, 0x3f5a62, 0x55473c]), 0, .3);
    for (const s of [-1, 1]) g.push().t(0, H + .16, 0).rz(s * .42).bx(s * W * .26, 0, 0, W * .58, .09, D + .3).pop();
    g.c(0x2f3a42, 0, .4).bx(0, H + .34, -D * .22, .22, .5, .22);   // the flue
    g.c(0x3a2f28, 0, .3).bx(-W * .26, .92, D / 2 + .02, .72, 1.84, .05);
    g.c(0xffd9a0, .55).bx(W * .22, 1.3, D / 2 + .02, .76, .62, .04);  // a window with the light on
    g.c(0x2f3a42, 0, .4).bx(W * .22, 1.3, D / 2 + .035, .04, .62, .02).bx(W * .22, 1.3, D / 2 + .035, .76, .04, .02);
    g.c(0x9aa0a4, 0, .5).bx(-W * .26 + .3, .96, D / 2 + .06, .06, .06, .06);
    return [W, D, H];
  }
  function chair(g, R) {
    const c = R.pick([0xc8694f, 0x3f7f86, 0xd8a24a, 0x6a7f5a]);
    g.c(0x6b6356, 0, .35); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.bar([sx * .22, 0, sz * .2], [sx * .26, .36, sz * .24], .028, 4);
    g.c(c, 0, .2).bx(0, .38, 0, .56, .05, .52).push().t(0, .62, -.24).rx(.26).bx(0, 0, 0, .56, .46, .05).pop();
  }
  function lounger(g, R) {
    g.c(0x6b6356, 0, .35); for (const sx of [-1, 1]) { g.bar([sx * .26, 0, -.5], [sx * .26, .3, -.5], .026, 4); g.bar([sx * .26, 0, .5], [sx * .26, .3, .5], .026, 4); }
    g.c(R.pick([0xd8c9a0, 0x7fa8b4, 0xd89a6a]), 0, .2).bx(0, .32, .1, .6, .07, 1.3).push().t(0, .46, -.56).rx(.72).bx(0, 0, 0, .6, .07, .72).pop();
  }
  function planter(g, R, L) {
    const w = R.r(.8, 1.5);
    g.c(R.pick([0x7d5a40, 0x6a6257]), 0, .3).bx(0, .2, 0, w, .4, .52);
    g.c(0x3a3026, 0, .2).bx(0, .42, 0, w - .08, .06, .44);
    for (let k = 0; k < Math.round(w * 4); k++) { const x = (k / Math.round(w * 4) - .47) * (w - .2), h = R.r(.22, .5); g.c(R.pick(LEAF), 0, .15).ball(x + R.r(-.04, .04), .46 + h * .5, R.r(-.14, .14), h * .42, 6, 4, 1, 1); }
  }
  function pot(g, R) {
    g.c(R.pick([0xb47a52, 0x9aa0a4, 0xc0a07a, 0x8a6a52]), 0, .3).lathe(0, 0, 0, [[.2, 0], [.24, .3], [.2, .32]], 9);
    const h = R.r(.4, .9); g.c(R.pick(LEAF), 0, .15); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; g.ball(Math.cos(a) * .11, .34 + h * (.4 + .18 * k), Math.sin(a) * .11, h * .3, 6, 4); }
  }
  function tank(g, R) {
    const r = R.r(.7, 1.1), h = R.r(1.1, 1.8);
    g.c(0x8a8276, 0, .35).lathe(0, .5, 0, [[r, 0], [r, h], [r * .9, h + .12], [0, h + .18]], 11);
    g.c(0x5a5f63, 0, .45); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; g.bar([Math.cos(a) * r * .8, 0, Math.sin(a) * r * .8], [Math.cos(a) * r * .8, .5, Math.sin(a) * r * .8], .05, 4); }
  }
  function vent(g, R) {
    g.c(0x6e757a, 0, .4).bx(0, .34, 0, R.r(.6, 1.1), .68, R.r(.5, .9));
    g.c(0x9aa0a4, 0, .55).lathe(0, .68, 0, [[.26, 0], [.26, .22], [.34, .26]], 9);
  }
  function crate(g, R) { const s = R.r(.5, .8); g.c(R.pick([0x8d6a42, 0x6f6a5e, 0x7a6450]), 0, .3).bx(0, s / 2, 0, s, s, s * .9); g.c(0x5a4a38, 0, .3).bx(0, s * .55, 0, s + .02, .05, s * .92); }
  function table(g, R) {
    g.c(0x6b6356, 0, .35).lathe(0, 0, 0, [[.08, 0], [.07, .5]], 7);
    g.c(R.pick([0xcfc2a8, 0x7f8a92]), 0, .25).lathe(0, .5, 0, [[.42, 0], [.42, .05], [0, .06]], 12);
    g.c(0xffd9a0, .7).lathe(0, .56, 0, [[.1, 0], [.14, .18], [.05, .2]], 9);   // a lamp, on
  }
  function trellis(g, R, w) {
    g.c(0x7d6a52, 0, .35);
    for (let k = 0; k <= 5; k++) g.bar([(k / 5 - .5) * w, 0, 0], [(k / 5 - .5) * w, 1.9, 0], .035, 4);
    for (let k = 0; k <= 3; k++) g.bar([-w / 2, k / 3 * 1.9, 0], [w / 2, k / 3 * 1.9, 0], .03, 4);
    for (let k = 0; k < 14; k++) g.c(R.pick(LEAF), 0, .15).ball((R() - .5) * w, R.r(.2, 1.9), R.r(-.07, .07), R.r(.1, .2), 6, 4);
  }

  // washing, which is how you know people live somewhere
  function line(g, R, x0, z0, x1, z1, y) {
    g.c(0x6e757a, 0, .4).bar([x0, 0, z0], [x0, y, z0], .04, 5).bar([x1, 0, z1], [x1, y, z1], .04, 5);
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / .55));
    g.c(0x3a3f45, 0, .3).bar([x0, y, z0], [x1, y, z1], .012, 3);
    for (let k = 1; k < n; k++) {
      const u = k / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, w = R.r(.2, .34), h = R.r(.3, .6);
      g.c(R.pick([0xe8e2d4, 0xd87f6a, 0x7fa8c4, 0xe0c25a, 0x9ab87a, 0xc49ad0]), 0, .2).push().t(x, y - .02 - h / 2, z).rz(R.r(-.08, .08)).bx(0, 0, 0, w, h, .02).pop();
    }
  }

  /* ---- the pad you can put the car down on ---- */
  function pad(g, r) {

    g.c(0x3d444c, 0, .34).cyl(0, 0, 0, r, r, .42, 26);                          // a raised deck
    g.c(0x23262b, 0, .3).lathe(0, .42, 0, [[r, 0], [r * .2, 0]], 26);
    g.c(0xf4ecdc, .85, .4).torus(0, .44, 0, r - .5, .17, 30, 5);                // the circle
    g.c(0xffc94d, .9, .4).bx(-r * .3, .46, 0, .5, .07, r * .95).bx(r * .3, .46, 0, .5, .07, r * .95).bx(0, .46, 0, r * .66, .07, .5);  // an H, as tradition demands
    g.c(0x5dffe0, .7, .4); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; g.push().t(Math.cos(a) * (r - .9), .46, Math.sin(a) * (r - .9)).ry(-a).bx(0, 0, 0, .14, .06, .9).bx(.38, 0, .38, .9, .06, .14).pop(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, px = Math.cos(a) * (r + .35), pz = Math.sin(a) * (r + .35); g.c(0x5a6168, 0, .4).bar([px, 0, pz], [px, 1.25, pz], .045, 4); g.c(0xff8a3c, .95).ball(px, 1.33, pz, .13, 7, 5); }
    g.c(0x6e757a, 0, .45).bar([r + .6, 0, -r - .35], [r + .6, 2.5, -r - .35], .05, 5);
    g.c(0xff8a3c, .2, .3).push().t(r + .6, 2.35, -r - .35).rz(-.55).lathe(0, 0, 0, [[.14, 0], [.2, .34], [.12, 1.05]], 9).pop();
  }

  /* ---- putting it together ---- */
  // a tower is a stack of tiers, and each tier files a roof. Only the uncovered parts are really outdoors
  function exposed(px, pz, y) {
    for (const r of City.roofs) if (r[1] > y + .3 && Math.abs(px - r[0]) < r[3] / 2 + .5 && Math.abs(pz - r[2]) < r[4] / 2 + .5) return false;
    return !City.push({ x: px, z: pz }, 1.7, y + .35, y + 2.6);
  }

  Roofs.build = function (scene) {
    const R = rng(8821), g = new Geo('solid', 240000), lit = [];
    // roofs worth standing on: big enough, high enough, and not the one you live on
    const H = VC.Home, all = City.roofs.filter(r => r[3] > 11 && r[4] > 11 && r[1] > 9 && r[1] < 150 && Math.hypot(r[0] - H.ox, r[2] - H.oz) > 40);
    for (let i = all.length - 1; i > 0; i--) { const j = R.i(0, i); const t = all[i]; all[i] = all[j]; all[j] = t; }
    const take = all.slice(0, 190);
    let padN = 0;
    for (const [n, [x, y, z, w, d]] of take.entries()) {
      const hw = w / 2 - 1.3, hd = d / 2 - 1.3, area = hw * hd * 4;
      if (hw < 3 || hd < 3 || !exposed(x, z, y)) continue;
      g.push().t(x, y, z);
      const cells = Math.max(1, Math.min(5, Math.round(area / 190)));
      // break the roof into a loose grid so two sheds never land on each other
      const cols = Math.max(1, Math.round(Math.sqrt(cells * hw / Math.max(hd, .1)))), rows = Math.max(1, Math.ceil(cells / cols));
      const want = [];
      const padHere = hw > 6.5 && hd > 6.5 && padN < 26 && (n % 5 === 0);
      for (let i = 0; i < cols * rows; i++) want.push(i === 0 && padHere ? 'pad' : R.pick(['home', 'home', 'garden', 'deck', 'wash', 'works', 'tanks', 'deck', 'home', 'garden']));
      for (let i = 0; i < cols * rows; i++) {
        const cx = (((i % cols) + .5) / cols - .5) * hw * 2, cz = ((Math.floor(i / cols) + .5) / rows - .5) * hd * 2;
        const ew = hw * 2 / cols * .5 - .3, ed = hd * 2 / rows * .5 - .3;
        if (ew < 1.6 || ed < 1.6 || !exposed(x + cx, z + cz, y)) continue;
        const kind = want[i];
        g.push().t(cx, 0, cz);
        if (kind === 'pad') {
          const r = Math.min(ew, ed, 5.4);
          pad(g, r); padN++;
          Roofs.pads.push({ x: x + cx, y, z: z + cz, r });
          City.lights.push([x + cx, y + 1.4, z + cz, 15, 0xff8a3c, .45]);
        } else if (kind === 'home' && ew > 2.4 && ed > 2.2) {
          const a = R.i(0, 3) * PI / 2 + R.r(-.2, .2);
          g.push().ry(a);
          const [W, D] = shed(g, R, ew * 1.5, ed * 1.5);
          g.push().t(W * .1, 0, D / 2 + .8).ry(R.r(-.5, .5)); chair(g, R); g.pop();
          g.push().t(-W * .5 - .45, 0, D / 2 + .45); pot(g, R); g.pop();
          if (ew > 3.4) { g.push().t(W * .5 + .6, 0, -D * .3); crate(g, R); g.pop(); }
          g.pop();
          City.colR(x + cx, z + cz, 2.2, y, y + 2.7);
          lit.push([x + cx, y + 1.5, z + cz]);
          Life.place(x + cx + R.r(-1.6, 1.6), z + cz + R.r(2.2, 3), R() * TAU, R.pick([0, 1, 7, 7]), { y, set: { still: true } });
          Roofs.people++;
        } else if (kind === 'garden') {
          for (let k = 0; k < R.i(2, 5); k++) { g.push().t(R.r(-ew, ew) * .75, 0, R.r(-ed, ed) * .75).ry(R.i(0, 1) * PI / 2); planter(g, R); g.pop(); }
          if (ed > 2.4) { g.push().t(R.r(-ew, ew) * .4, 0, -ed * .8).ry(R.r(-.3, .3)); trellis(g, R, Math.min(ew * 1.4, 3.6)); g.pop(); }
          for (let k = 0; k < 2; k++) { g.push().t(R.r(-ew, ew) * .8, 0, R.r(-ed, ed) * .8); pot(g, R); g.pop(); }
          if (R.chance(.7)) { Life.place(x + cx + R.r(-ew, ew) * .6, z + cz + R.r(-ed, ed) * .6, R() * TAU, 5, { y, set: { still: true } }); Roofs.people++; }
        } else if (kind === 'deck' && ew > 2.2) {
          g.push().ry(R.r(0, TAU));
          g.c(R.pick([0x8a6a52, 0x7f7a6a]), 0, .25).bx(0, .02, 0, Math.min(ew * 1.7, 5), .04, Math.min(ed * 1.7, 3.8));
          for (const sx of [-1, 1]) { g.push().t(sx * Math.min(ew * .5, 1.1), .04, R.r(-.3, .3)).ry(R.r(-.4, .4)); if (R.chance(.5)) lounger(g, R); else chair(g, R); g.pop(); }
          g.push().t(0, .04, -Math.min(ed * .55, 1.2)); table(g, R); g.pop();
          g.pop();
          lit.push([x + cx, y + .7, z + cz]);
          for (let k = 0; k < R.i(1, 2); k++) { Life.place(x + cx + R.r(-1.5, 1.5), z + cz + R.r(-1.1, 1.5), R() * TAU, R.pick([1, 1, 7, 10, 2]), { y: y + .04, set: { still: true } }); Roofs.people++; }
        } else if (kind === 'wash' && ew > 2) {
          for (let k = 0; k < Math.min(3, Math.floor(ed)); k++) { const z0 = -ed + .7 + k * 1.3; line(g, R, -ew + .4, z0, ew - .4, z0, R.r(1.8, 2.1)); }
          if (R.chance(.4)) { Life.place(x + cx + R.r(-ew, ew) * .5, z + cz + ed * .5, R() * TAU, 5, { y, set: { still: true } }); Roofs.people++; }
        } else if (kind === 'works') {
          for (let k = 0; k < R.i(2, 5); k++) { g.push().t(R.r(-ew, ew) * .8, 0, R.r(-ed, ed) * .8).ry(R() * TAU); crate(g, R); g.pop(); }
          g.push().t(R.r(-1, 1), 0, R.r(-1, 1)); vent(g, R); g.pop();
          if (R.chance(.6)) { Life.place(x + cx + R.r(-ew, ew) * .5, z + cz + R.r(-ed, ed) * .5, R() * TAU, R.pick([5, 5, 8]), { y, bot: true, set: { still: true } }); Roofs.people++; }
        } else {
          for (let k = 0; k < R.i(1, 2); k++) { g.push().t(R.r(-ew, ew) * .75, 0, R.r(-ed, ed) * .75); tank(g, R); g.pop(); }
          for (let k = 0; k < R.i(1, 3); k++) { g.push().t(R.r(-ew, ew) * .8, 0, R.r(-ed, ed) * .8).ry(R() * TAU); vent(g, R); g.pop(); }
        }
        g.pop();
      }
      // lights strung round the parapet, so the roofs read from the air
      if (R.chance(.45) && exposed(x + hw, z, y) && exposed(x - hw, z, y) && exposed(x, z + hd, y)) {
        const col = R.pick([0xffd9a0, 0xffc94d, 0x9fe8ff, 0xffa0c0]);
        g.c(col, .9);
        const per = .9, nx = Math.max(2, Math.round(hw * 2 / per)), nz = Math.max(2, Math.round(hd * 2 / per));
        for (let k = 0; k <= nx; k++) for (const sz of [-1, 1]) g.ball(-hw + k / nx * hw * 2, 1.05 + Math.sin(k * 1.7) * .12, sz * (hd + .55), .07, 5, 4);
        for (let k = 1; k < nz; k++) for (const sx of [-1, 1]) g.ball(sx * (hw + .55), 1.05 + Math.sin(k * 1.3) * .12, -hd + k / nz * hd * 2, .07, 5, 4);
      }
      g.pop(); Roofs.scenes++;
    }
    const m = new THREE.Mesh(g.build(), VC.mat.solid); m.frustumCulled = false; m.layers.enable(1); scene.add(m); Roofs.mesh = m;
    // a few of the homes and decks cast a little light of their own
    for (let i = 0; i < lit.length; i += 2) City.lights.push([lit[i][0], lit[i][1], lit[i][2], 11, 0xffd9a0, .42]);
  };

  // the nearest pad, for the car to aim at
  Roofs.nearPad = function (x, z, max = 90) {
    let b = null, bd = max * max;
    for (const p of this.pads) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p; } }
    return b;
  };
}
