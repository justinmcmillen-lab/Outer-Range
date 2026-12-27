/* ============================================================
   7. ACTORS - people and robots. Each body is one mesh whose
   joints are bent on the graphics card, so a crowd costs little
   ============================================================ */
{
  const { Geo, PI, TAU, clamp, lerp } = VC, U = VC.U;
  // joints: 0 hips, 1 chest, 2 head, 3/4 left arm, 5/6 right arm, 7/8 left leg, 9/10 right leg, 11 coat tails, 12 held in right hand, 13/14 feet
  // colour slots: 0 own colour, 1 skin or shell, 2 top, 3 trousers, 4 hair or trim, 5 human face, 6 robot screen
  class Body extends Geo {
    constructor(k = 1) { super('actor', 700); this.q = k; } // q below 1 makes a plainer body for the far side of the street
    sg(n, lo) { return this.q === 1 ? n : Math.max(lo, Math.round(n * this.q)); }
    ball(x, y, z, r, s = 12, t = 8, ...a) { return super.ball(x, y, z, r, this.sg(s, 5), this.sg(t, 4), ...a); }
    lathe(x, y, z, p, s = 16, ...a) { return super.lathe(x, y, z, p, this.sg(s, 6), ...a); }
    torus(x, y, z, R, r, s = 24, t = 6, ...a) { if (this.q < 1 && r < .02) return this; return super.torus(x, y, z, R, r, this.sg(s, 6), this.sg(t, 3), ...a); }
    pipe(p, r, s = 6, c) { return super.pipe(p, r, this.sg(s, 3), c); }
    loft(p, s = 12, c = true) { return super.loft(p, this.sg(s, 6), c); }
    b(bone, slot = 0, hex = 0xffffff, glow = 0, gloss = 0) { this.c(hex); this.X[0] = bone; this.X[1] = slot; this.X[2] = glow * 255 | 0; this.X[3] = gloss * 255 | 0; return this; }
    // rounded shape standing upright: rows of [y, halfWidth, halfDepth, zOffset, squareness]
    up(rows, seg = 14, x = 0, caps = true) { this.push().t(x, 0, 0).rx(-PI / 2); this.loft(rows.map(r => [r[0], r[1], -(r[3] || 0) - r[2], -(r[3] || 0) + r[2], r[4] || 2.2]), seg, caps); return this.pop(); }
  }
  const HUMAN = { sh: [.178, 1.395, 0], hip: [.095, .92, 0], el: 1.13, kn: .5, nk: [1.5, 0], head: 1.63, wrist: .88, ank: [.088, -.004], hk: .89 };
  const hips = (g, slot = 3, k = 1) => g.b(0, slot).up([[.79, .07 * k, .07], [.85, .165 * k, .112], [.93, .178 * k, .116], [.985, .152 * k, .1]], 16);
  const legs = (g, slot = 3, w = .085, shoe = 0x23242a, top = .94) => { for (const s of [1, -1]) { const x = s * .095, a = s > 0 ? 7 : 9; g.b(a, slot).up([[.455, w * .70, w * .76], [.6, w * .86, w * .92], [.78, w * 1.01, w * 1.05], [top, w * 1.1, w * 1.14]], 10, x); g.b(a + 1, slot).up([[.06, w * .48, w * .54], [.13, w * .55, w * .64], [.27, w * .76, w * .84], [.4, w * .8, w * .86], [.52, w * .73, w * .77]], 10, x); g.b(s > 0 ? 13 : 14, 0, shoe, 0, .3).push().t(x, 0, 0).loft([[-.105, .042, 0, .072], [-.072, .052, 0, .108], [-.015, .059, 0, .116], [.06, .061, 0, .086], [.128, .052, 0, .055], [.172, .03, 0, .034]], 9).pop(); } };
  const arms = (g, top = 2, hand = 1, w = .054) => { for (const s of [1, -1]) { const x = s * .184, a = s > 0 ? 3 : 5; g.b(a, top).up([[1.09, w * .78, w * .84], [1.21, w * .9, w * .96], [1.3, w * 1.02, w * 1.08], [1.355, w * 1.14, w * 1.2], [1.4, w * 1.12, w * 1.16], [1.432, w * .95, w * 1.02], [1.452, w * .55, w * .64]], 10, x); g.b(a + 1, top).up([[.915, w * .56, w * .6], [.98, w * .66, w * .7], [1.06, w * .8, w * .84], [1.145, w * .84, w * .88]], 9, x); g.b(a + 1, hand).up([[.806, .026, .019, .006, 3], [.838, .038, .025, .002, 2.6], [.886, .041, .026, 0, 2.3], [.918, .031, .022, 0, 2.2]], 9, x).ball(x - s * .032, .878, .021, .019, 7, 5, 1.1, 1.5); } };
  const SKULL = [[1.516, .022, .026, .032, 2], [1.527, .042, .046, .030, 2], [1.556, .064, .060, .024, 2.1], [1.582, .087, .074, .016, 2.2], [1.606, .105, .088, .008, 2.25], [1.632, .120, .101, .003, 2.3], [1.657, .128, .110, 0, 2.3], [1.684, .129, .112, -.002, 2.3], [1.710, .122, .106, -.004, 2.3], [1.734, .104, .090, -.006, 2.2], [1.752, .072, .062, -.008, 2.1], [1.762, .030, .026, -.008, 2]];
  const face = g => {
    g.b(2, 1).up([[1.448, .059, .063, .005], [1.498, .05, .053, .002], [1.545, .046, .049]], 10);                 // neck, thicker where it meets the shoulders
    g.b(2, 5).up(SKULL, 18);
    g.b(2, 5).ball(0, 1.634, .092, .021, 8, 6, .85, 1.25).ball(0, 1.6, .086, .016, 7, 5, 1.1, .8);               // nose and its base
    for (const s of [1, -1]) g.b(2, 1).ball(s * .122, 1.643, -.004, .021, 7, 6, .42, .78).ball(s * .117, 1.629, 0, .013, 6, 5, .4, .6);
  };
  const torso = (g, slot = 2, open) => { g.b(1, slot).up([[.885, .158, .108], [1.0, .148, .106], [1.12, .153, .109], [1.26, .173, .124, .006], [1.345, .186, .12, .002], [1.405, .19, .108], [1.45, .152, .092, -.004], [1.5, .07, .062, -.004]], 16); if (open) { g.b(1, 0, 0xf4ecdc).push().t(0, 1.3, .112).slab([[-.05, .15], [.05, .15], [0, -.14]], .016).pop(); g.b(1, 4).push().t(0, 1.28, .124).slab([[-.014, .12], [.014, .12], [.022, -.1], [0, -.14], [-.022, -.1]], .012).pop(); } };

  const SHAPES = {
    // ---- people
    jacket(g) { torso(g, 2); g.b(1, 4).push().t(0, 1.473, .006).torus(0, 0, 0, .073, .024, 14, 6).pop(); g.b(0, 0, 0x2a2622).up([[.935, .176, .116], [.98, .166, .111]], 16, 0, false); g.b(0, 0, 0xd9b46a, 0, .8).bx(0, .957, .115, .05, .04, .012); g.b(1, 4).bx(0, 1.17, .121, .016, .46, .01); hips(g); legs(g); arms(g); face(g); g.b(2, 4).up([[1.596, .092, .072, -.006], [1.632, .113, .09, -.022], [1.645, .131, .104, -.02], [1.686, .134, .108, -.016], [1.694, .134, .108, -.018], [1.704, .135, .118, -.008], [1.73, .131, .12, -.006], [1.752, .111, .103, -.006], [1.77, .058, .056, -.006]], 20, 0, false);  },
    coat(g) { torso(g, 2, true); g.b(11, 2).up([[.42, .235, .175, -.02], [.7, .205, .152, -.005], [.88, .194, .13], [.99, .17, .114]], 16, 0, false); for (const s of [1, -1]) g.b(1, 2).push().t(s * .062, 1.33, .112).rz(s * .3).box(0, -.13, 0, .055, .27, .025).pop(); g.b(0, 4).up([[.94, .19, .128], [.99, .175, .119]], 16); hips(g, 3, .94); legs(g); arms(g, 2, 1, .06); face(g); g.b(2, 4).lathe(0, 1.735, .005, [[.0, -.004], [.2, -.014], [.205, .004], [.118, .012], [.112, .11], [.09, .13], [0, .115]], 18); g.b(2, 0, 0x1b1a20).lathe(0, 1.747, .005, [[.121, 0], [.119, .032]], 18); g.b(2, 4, 0x55463c).up([[1.586, .096, .074, -.008], [1.624, .112, .09, -.026], [1.636, .131, .104, -.022], [1.676, .132, .107, -.02], [1.688, .132, .112, -.014], [1.706, .129, .114, -.012]], 16, 0, false); },
    dress(g) { g.b(1, 2).up([[.93, .13, .092], [1.05, .122, .088], [1.22, .152, .115, .01], [1.36, .16, .096], [1.43, .1, .07]], 14); g.b(11, 2).up([[.56, .29, .26], [.7, .235, .205], [.86, .17, .135], [.96, .128, .092]], 18, 0, false); g.b(11, 4).up([[.555, .292, .262], [.6, .275, .245]], 18, 0, false); g.b(0, 4).up([[.93, .132, .095], [.975, .13, .092]], 14); g.b(1, 0, 0xf4ecdc, 0, .4).push().t(0, 1.43, .015).torus(0, 0, 0, .062, .011, 14, 5).pop(); legs(g, 1, .062, 0xd8453a, .8); arms(g, 1, 1, .048); for (const s of [1, -1]) g.b(s > 0 ? 3 : 5, 2).ball(s * .184, 1.4, 0, .072, 10, 7, .8); face(g); g.b(2, 4).up([[1.47, .116, .086, -.012], [1.532, .129, .1, -.036], [1.584, .134, .106, -.028], [1.636, .136, .11, -.022], [1.692, .136, .11, -.02], [1.702, .136, .12, -.009], [1.73, .13, .119, -.007], [1.754, .11, .102, -.007], [1.772, .058, .056, -.007]], 16, 0, false); g.push().t(0, 1.742, .055).rx(-.35).loft([[-.03, .1, -.018, .028], [.04, .094, -.01, .028]], 10).pop(); g.b(2, 0, 0xffd98a, 0, .8).torus(0, 1.706, -.014, .136, .007, 16, 4); },
    afro(g) { torso(g, 2); g.b(1, 4).push().t(0, 1.2, .113).slab([[-.09, .14], [.09, .14], [0, -.12]], .02).pop(); for (const s of [1, -1]) g.b(1, 0, 0xf4ecdc).bx(s * .11, 1.2, .1, .02, .42, .04); hips(g); for (const s of [1, -1]) { const x = s * .095, a = s > 0 ? 7 : 9; g.b(a, 3).up([[.46, .066, .07], [.94, .088, .095]], 10, x); g.b(a + 1, 3).up([[.04, .115, .12], [.25, .078, .084], [.52, .064, .068]], 10, x); g.b(s > 0 ? 13 : 14, 0, 0xf4ecdc).push().t(x, 0, 0).loft([[-.09, .05, 0, .1], [.06, .06, 0, .1], [.17, .035, 0, .05]], 8).pop(); } arms(g); face(g); g.b(2, 4).ball(0, 1.724, -.03, .168, 14, 9, .96, .97); },
    suit(g) { torso(g, 2); g.b(1, 4).bx(0, 1.3, .126, .19, .028, .012); g.b(1, 0, 0xc9d3d3, 0, .7).torus(0, 1.47, 0, .1, .022, 14, 6); g.b(1, 0, 0x3f4a50, 0, .4).up([[1.06, .1, .05, -.14, 4], [1.38, .1, .05, -.14, 4]], 12); g.b(1, 0, 0x5dffc3, .5).bx(0, 1.3, -.195, .09, .02, .01); g.b(0, 4).up([[.89, .153, .101], [.94, .157, .104]], 14); hips(g, 2); legs(g, 2, .086, 0xe9e1cf); arms(g); face(g); g.b(2, 0, 0x23242a).up([[1.594, .09, .07, -.006], [1.63, .111, .088, -.022], [1.643, .129, .102, -.02], [1.688, .132, .106, -.018], [1.697, .132, .108, -.018], [1.706, .133, .117, -.009], [1.73, .128, .117, -.007], [1.752, .105, .098, -.007], [1.768, .05, .048, -.007]], 18, 0, false); g.b(2, 0, 0xd9b46a, 0, .7); for (const s of [1, -1]) g.push().t(s * .052, 1.724, .098).torus(0, 0, 0, .027, .0075, 12, 5, 'z').pop(); g.b(2, 0, 0x3a2a22).torus(0, 1.722, -.008, .122, .011, 16, 5); },
    // ---- robots
    tin(g) { g.b(1, 1, 0xffffff, 0, .45).up([[.88, .2, .14, 0, 5], [1.08, .215, .155, 0, 5], [1.36, .215, .155, 0, 5], [1.44, .17, .12, 0, 4]], 20); g.b(1, 0, 0x14202a).push().t(0, 1.2, .158).box(0, -.09, 0, .24, .18, .014).pop(); g.b(1, 0, 0xffc94d, .5).push().t(-.055, 1.2, .168).torus(0, 0, 0, .042, .009, 14, 4, 'z').pop(); g.b(1, 0, 0xff5d4a, .6).ball(.05, 1.235, .165, .018, 6, 5); g.b(1, 0, 0x5dffc3, .6).ball(.05, 1.175, .165, .018, 6, 5); g.b(0, 4, 0xffffff, 0, .3).up([[.8, .11, .09], [.89, .13, .11]], 12);
      g.b(2, 4, 0xffffff, 0, .5).cyl(0, 1.43, 0, .06, .06, .08, 10); g.b(2, 1, 0xffffff, 0, .45).up([[1.5, .145, .125, 0, 4.5], [1.7, .145, .125, 0, 4.5], [1.79, .1, .09, 0, 3], [1.815, .02, .02]], 20); g.b(2, 6).push().t(0, 1.625, .128).box(0, -.065, 0, .23, .13, .012).pop(); g.b(2, 4, 0xffffff, 0, .7).cyl(0, 1.81, 0, .012, .008, .13, 6); g.b(2, 0, 0xff5d4a, .7).ball(0, 1.95, 0, .026, 8, 6); for (const s of [1, -1]) g.b(2, 4, 0xffffff, 0, .4).push().t(s * .15, 1.63, 0).rz(-s * PI / 2).cyl(0, 0, 0, .045, .035, .035, 10).pop();
      for (const s of [1, -1]) { const x = s * .265, a = s > 0 ? 3 : 5; g.b(a, 4, 0xffffff, 0, .5).ball(s * .235, 1.37, 0, .065, 9, 7); for (let k = 0; k < 4; k++) g.b(a, 0, 0x7d878c, 0, .6).torus(x, 1.31 - k * .05, 0, .045, .016, 10, 4); g.b(a + 1, 1, 0xffffff, 0, .45).up([[.92, .058, .058], [1.12, .068, .068], [1.15, .05, .05]], 10, x); g.b(a + 1, 4, 0xffffff, 0, .6).torus(x, .87, 0, .046, .014, 12, 5, 'z', PI * 1.5, -PI * .25); const y = s * .105, l = s > 0 ? 7 : 9; for (let k = 0; k < 6; k++) g.b(l, 0, 0x7d878c, 0, .6).torus(y, .84 - k * .062, 0, .055, .018, 10, 4); g.b(l + 1, 1, 0xffffff, 0, .45).up([[.12, .085, .09], [.46, .07, .075], [.52, .05, .05]], 10, y); g.b(s > 0 ? 13 : 14, 4, 0xffffff, 0, .4).push().t(y, 0, 0).loft([[-.13, .07, 0, .13, 4], [.02, .09, 0, .15, 4], [.17, .08, 0, .07, 3]], 12).pop(); } },
    tv(g) { g.b(1, 2).up([[.9, .13, .09], [1.1, .125, .088], [1.32, .175, .1], [1.42, .17, .09], [1.46, .07, .06]], 16); g.b(1, 0, 0xf4ecdc).push().t(0, 1.31, .1).slab([[-.045, .12], [.045, .12], [0, -.14]], .014).pop(); g.b(1, 0, 0xd8453a).push().t(0, 1.41, .115).slab([[-.05, .025], [0, .006], [.05, .025], [.05, -.025], [0, -.006], [-.05, -.025]], .02).pop(); g.b(2, 0, 0x3a3f46, 0, .5).cyl(0, 1.44, 0, .03, .03, .1, 8); g.b(2, 1, 0xffffff, 0, .25).push().t(0, 0, -.02).loft([[-.17, .11, 1.56, 1.8, 4], [-.06, .19, 1.52, 1.86, 5], [.13, .2, 1.51, 1.87, 5], [.15, .19, 1.52, 1.86, 5]], 20).pop(); g.b(2, 6).push().t(-.022, 1.69, .132).box(0, -.125, 0, .28, .25, .012).pop(); g.b(2, 4, 0xffffff, 0, .5); for (let k = 0; k < 2; k++) g.push().t(.152, 1.74 - k * .07, .13).rx(PI / 2).cyl(0, 0, 0, .02, .018, .025, 8).pop(); for (const s of [1, -1]) { g.b(2, 0, 0xc9d3d3, 0, .8).pipe([[0, 1.86, -.02], [s * .13, 2.08, -.04]], .006, 4); g.ball(s * .13, 2.08, -.04, .014, 6, 4); } hips(g, 3, .86); legs(g, 3, .066, 0x17181d); arms(g, 2, 0, .052); },
    chrome(g) { g.b(1, 1, 0xffffff, 0, .95).up([[.92, .11, .08], [1.05, .095, .072], [1.25, .155, .105, .008], [1.38, .18, .1], [1.45, .1, .07], [1.5, .04, .04]], 18); g.b(1, 4, 0xffffff, .5).push().t(0, 1.29, .115).torus(0, 0, 0, .035, .008, 14, 4, 'z').pop(); g.b(0, 1, 0xffffff, 0, .95).up([[.79, .05, .06], [.85, .145, .098], [.92, .15, .1], [.98, .11, .08]], 16); g.b(2, 1, 0xffffff, 0, .95).cyl(0, 1.47, 0, .035, .04, .08, 10); g.up([[1.53, .055, .06, .012], [1.6, .092, .105, .01], [1.7, .105, .118], [1.79, .075, .09, -.015], [1.83, .02, .03, -.02]], 18); g.b(2, 6).push().t(0, 1.665, .098).rx(-.1).loft([[-.02, .085, -.022, .022, 3], [.022, .06, -.018, .018, 3]], 12).pop(); g.b(2, 4, 0xffffff, 0, .6).push().t(0, 0, -.02).ry(PI / 2).slab([[-.1, 1.78], [.08, 1.8], [.2, 1.95], [.05, 1.92], [-.06, 1.86]], .014).pop();
      for (const s of [1, -1]) { const x = s * .215, a = s > 0 ? 3 : 5, l = s > 0 ? 7 : 9, y = s * .085; g.b(a, 1, 0xffffff, 0, .95).ball(s * .2, 1.38, 0, .055, 9, 7).up([[1.12, .03, .03], [1.3, .042, .044], [1.38, .035, .035]], 9, x); g.b(a + 1, 1, 0xffffff, 0, .95).ball(x, 1.12, 0, .036, 8, 6).up([[.9, .022, .024], [1, .036, .04], [1.1, .03, .03]], 9, x); g.ball(x, .865, .008, .036, 8, 6, 1.5); g.b(l, 1, 0xffffff, 0, .95).up([[.52, .042, .045], [.72, .066, .07], [.92, .072, .076]], 10, y); g.b(l + 1, 1, 0xffffff, 0, .95).ball(y, .5, 0, .046, 8, 6).up([[.08, .028, .03], [.32, .05, .056, -.008], [.48, .04, .04]], 10, y); g.b(s > 0 ? 13 : 14, 1, 0xffffff, 0, .95).push().t(y, 0, 0).loft([[-.08, .035, 0, .09], [.05, .045, 0, .08], [.17, .02, 0, .03]], 9).pop(); } },
    barrel(g) { g.b(1, 1, 0xffffff, 0, .4).lathe(0, .34, 0, [[.16, 0], [.29, .08], [.31, .34], [.27, .62], [.2, .68]], 22); g.b(1, 4, 0xffffff, 0, .3).lathe(0, .6, 0, [[.312, 0], [.316, .02], [.316, .1], [.308, .12]], 22); g.b(1, 0, 0x14202a).push().t(0, .8, .275).box(0, -.05, 0, .2, .1, .03).pop(); for (let k = 0; k < 4; k++) g.b(1, 0, [0xff5d4a, 0xffc94d, 0x5dffc3, 0x3fe0ff][k], .5).ball(-.066 + k * .044, .8, .292, .014, 6, 4); g.b(2, 4, 0xffffff, 0, .5).lathe(0, 1.01, 0, [[.17, 0], [.18, .03], [.15, .05]], 18); g.b(2, 1, 0xffffff, 0, .5).ball(0, 1.05, 0, .185, 18, 8, 1, 1, .5, 1); g.b(2, 6).push().t(0, 1.12, .15).rx(-.35).box(0, -.045, 0, .17, .09, .03).pop(); g.b(2, 0, 0xc9d3d3, 0, .8).pipe([[.08, 1.2, -.03], [.1, 1.42, -.05]], .006, 4); g.b(2, 0, 0xffc94d, .7).ball(.1, 1.43, -.05, .02, 6, 5); g.b(0, 0, 0x24262c).push().t(0, .17, 0).torus(0, 0, 0, .13, .055, 20, 8, 'x').pop(); g.b(0, 0, 0xc9d3d3, 0, .7).push().t(0, .17, 0).rz(PI / 2).cyl(0, -.05, 0, .06, .06, .1, 10).pop(); g.b(0, 4, 0xffffff, 0, .4); for (const s of [1, -1]) g.bar([s * .075, .17, 0], [s * .09, .4, 0], .02, 5); for (const s of [1, -1]) { const a = s > 0 ? 3 : 5; g.b(a, 0, 0x8d979c, 0, .7).pipe([[s * .3, .86, 0], [s * .36, .7, .03]], .026, 6); g.b(a + 1, 0, 0x8d979c, 0, .7).pipe([[s * .36, .7, .03], [s * .34, .54, .08]], .022, 6); g.b(a + 1, 4, 0xffffff, 0, .5).torus(s * .34, .5, .09, .035, .012, 10, 5, 'z', PI * 1.5, -PI * .25); } },
    dog(g) { g.b(1, 1, 0xffffff, 0, .5).push().t(0, 0, 0).loft([[-.24, .06, .3, .44], [-.16, .1, .26, .48], [.1, .105, .25, .5], [.2, .07, .3, .5]], 14).pop(); g.b(1, 4, 0xffffff, 0, .3).push().rx(0).loft([[-.03, .112, .245, .505], [.03, .112, .245, .51]], 14, false).pop(); g.b(2, 1, 0xffffff, 0, .5).loft([[.16, .055, .48, .62], [.24, .085, .47, .66], [.32, .07, .47, .62], [.42, .035, .48, .55]], 12); g.b(2, 0, 0x15161b).ball(0, .53, .425, .022, 6, 5); g.b(2, 6).push().t(0, .6, .318).rx(-.5).box(0, -.022, 0, .11, .044, .012).pop(); for (const s of [1, -1]) { g.b(2, 4, 0xffffff, 0, .4).push().t(s * .06, .63, .2).rz(-s * .25).slab([[-.03, 0], [.03, 0], [0, .12]], .02).pop(); g.b(s > 0 ? 3 : 5, 1, 0xffffff, 0, .5).up([[0, .026, .03, .15], [.14, .02, .022, .15], [.32, .034, .038, .15]], 7, s * .075); g.b(s > 0 ? 9 : 7, 1, 0xffffff, 0, .5).up([[0, .026, .03, -.19], [.14, .02, .022, -.2], [.34, .04, .05, -.18]], 7, s * .075); } g.b(11, 0, 0xc9d3d3, 0, .8).pipe([[0, .45, -.24], [0, .56, -.32], [0, .68, -.33]], .01, 5); g.b(11, 0, 0xff5d4a, .7).ball(0, .69, -.33, .022, 6, 5); },
    cat(g) { g.b(1, 1, 0xffffff, 0, .4).loft([[-.17, .045, .17, .27], [-.1, .068, .15, .3], [.06, .066, .15, .29], [.13, .045, .19, .3]], 12); g.b(2, 1, 0xffffff, 0, .4).ball(0, .345, .19, .072, 12, 8, .92, .9); g.b(2, 6).push().t(0, .35, .253).box(0, -.022, 0, .085, .04, .008).pop(); for (const s of [1, -1]) { g.b(2, 4, 0xffffff, 0, .4).push().t(s * .04, .395, .18).slab([[-.026, 0], [.026, 0], [s * .008, .06]], .016).pop(); g.b(s > 0 ? 3 : 5, 1, 0xffffff, 0, .4).up([[0, .018, .022, .1], [.2, .022, .025, .1]], 7, s * .045); g.b(s > 0 ? 9 : 7, 1, 0xffffff, 0, .4).up([[0, .018, .022, -.12], [.2, .028, .034, -.12]], 7, s * .045); } g.b(11, 1, 0xffffff, 0, .5).pipe([[0, .26, -.17], [0, .3, -.26], [0, .4, -.3], [.01, .5, -.27]], [.018, .016, .014, .011], 6); g.b(1, 0, 0xffc94d, .4).torus(0, .28, .135, .046, .008, 12, 4, 'z'); }
  };
  const DIMS = { barrel: { sh: [.3, .86, 0], hip: [.1, .4, 0], el: .7, kn: .2, nk: [1, 0], head: 1.1, wrist: .5, roll: 1 }, dog: { sh: [.075, .32, .15], hip: [.075, .34, -.18], el: -9, kn: -9, nk: [.5, .16], head: .58, wrist: 0, quad: 1 }, cat: { sh: [.045, .2, .1], hip: [.045, .2, -.12], el: -9, kn: -9, nk: [.28, .15], head: .345, wrist: 0, quad: 1 }, tin: { sh: [.235, 1.37, 0], hip: [.105, .86, 0], el: 1.12, kn: .5, nk: [1.45, 0], head: 1.63, wrist: .87, ank: [.13, 0] } };

  const VERT = holo => `
  attribute vec4 aCol,aFx,iPos,iAn,iCo,iEx; varying vec4 vCol,vFx; varying vec3 vN,vWP,vOP; varying vec4 vI;
  uniform float uTime,uCalm; uniform vec3 uSh,uHip; uniform vec4 uJ; uniform vec4 uJ2; uniform vec2 uJ3;
  vec3 X(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
  vec3 Y(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
  vec3 Z(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
  vec3 un(float f){return vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;}
  void main(){
    int b=int(aFx.x+.5); float slot=aFx.y,ph=iAn.x,am=iAn.y,ps=floor(iAn.z),bl=min(1.,fract(iAn.z)*1.02),sd=iEx.y*6.283,t=uTime;
    // ---- walking, or standing and breathing
    float s=sin(ph),c=cos(ph),A=.52*min(am,1.)+.3*max(am-1.,0.),run=max(am-1.,0.);
    float lL=-s*A-run*.12,lR=s*A-run*.12,kL=max(c,0.)*(.75*min(am,1.)+.75*run)+.04,kR=max(-c,0.)*(.75*min(am,1.)+.75*run)+.04;
    float aL=s*A*.75+.03*sin(t*1.3+sd),aR=-s*A*.75+.03*sin(t*1.1+sd),eL=-.18-.3*am-run*.8-.42*max(-s,0.)*A*(1.+run),eR=-.18-.3*am-run*.8-.42*max(s,0.)*A*(1.+run),zL=.035,zR=-.035,ln=.05*am+run*.12,tw=s*.09*min(am,1.),hy=iEx.x,hp=.05*sin(t*.7+sd)*(1.-min(am,1.)),dy=-.022*am*(.5-.5*cos(2.*ph)),rl=0.,lay=0.;
    // ---- held poses
    float q=t*4.2+sd;
    #define SET(a,v) a=mix(a,v,bl)
    if(ps==1.){SET(lL,-1.5);SET(lR,-1.5);SET(kL,1.5);SET(kR,1.5);SET(dy,-(uHip.y-.52));SET(aL,-.42);SET(aR,-.42);SET(eL,-.75);SET(eR,-.75);SET(ln,.04+.03*sin(t*.6+sd));}
    else if(ps==2.){float h=sin(q),k=cos(q*.5);SET(lL,-.16*h);SET(lR,.16*h);SET(kL,.25+.25*h);SET(kR,.25-.25*h);SET(dy,-.05-.05*abs(h));SET(aL,-1.3-.9*k);SET(aR,-1.3+.9*k);SET(eL,-1.3+.5*h);SET(eR,-1.3-.5*h);SET(zL,.5);SET(zR,-.5);SET(tw,.4*k);SET(rl,.09*h);SET(hp,.15*h);}
    else if(ps==3.){SET(aR,-2.7);SET(eR,-.35);SET(zR,-.25+.35*sin(t*7.));SET(hp,-.05);}
    else if(ps==4.){SET(aL,-.55);SET(aR,-.5);SET(eL,-1.75);SET(eR,-1.7);SET(zL,-.25);SET(zR,.25);SET(hp,.38);}
    else if(ps==5.){SET(aL,-.7+.2*sin(q));SET(aR,-.7+.2*cos(q*1.1));SET(eL,-.9-.3*cos(q));SET(eR,-.9-.3*sin(q*1.1));SET(ln,.14);SET(hp,.2);}
    else if(ps==6.){float k=sin(q*.7);SET(aL,-.75);SET(aR,-.55);SET(eL,-1.6+.1*k);SET(eR,-1.25+.2*sin(q*2.));SET(zL,-.35);SET(zR,.3);SET(ln,.08+.1*k);SET(rl,.05*k);SET(kL,.12+.1*k);SET(kR,.12-.1*k);}
    else if(ps==7.){float k=.5+.5*sin(t*1.7+sd);SET(aL,-.5-.3*k*step(.5,sin(t*.43+sd)));SET(aR,-.45-.45*(1.-k)*step(sin(t*.43+sd),.5));SET(eL,-1.1-.4*k);SET(eR,-1.1-.4*(1.-k));SET(hp,.06*sin(t*2.6+sd));}
    else if(ps==8.){SET(aR,-3.);SET(eR,-.12);SET(zR,.05);SET(aL,.25+.1*sin(t*2.));SET(zL,.4);SET(lL,-.35+.08*sin(t*1.7));SET(lR,.1+.08*cos(t*1.5));SET(kL,.75);SET(kR,.45);SET(ln,.12);}
    else if(ps==9.){SET(lL,-1.35);SET(lR,-1.35);SET(kL,1.05);SET(kR,1.05);SET(dy,-(uHip.y-.46));SET(aL,-1.15);SET(aR,-1.15);SET(eL,-.45);SET(eR,-.45);}
    else if(ps==13.){SET(lL,-1.05);SET(lR,-1.05);SET(kL,1.3);SET(kR,1.3);SET(dy,-(uHip.y-.58));SET(aL,-1.45);SET(aR,-1.45);SET(eL,-.28);SET(eR,-.28);SET(zL,-.2);SET(zR,.2);SET(hp,.3);}
    else if(ps==10.){SET(lay,1.);SET(aL,-.15);SET(aR,-2.8);SET(eR,-2.);SET(lL,-.12);SET(kL,.25);SET(kR,.05);SET(zL,.12);SET(eL,-1.1);SET(hp,.25);}
    else if(ps==11.){SET(aL,-.95);SET(eL,-1.45);SET(aR,-.95);SET(eR,-1.45);SET(zL,-.12);SET(zR,.12);SET(hp,-.12);SET(ln,.1);}
    else if(ps==12.){SET(lL,-.52);SET(lR,-.52);SET(kL,.98);SET(kR,.98);SET(dy,-.3);SET(aL,-.3);SET(aR,-.3);SET(eL,-1.15);SET(eR,-1.15);SET(ln,.2);}
    if(iEx.z>.5&&iEx.z<1.5){aR=-.62;eR=-1.55;zR=.06;}  // umbrella up
    if(uJ2.x>.5){eL=eR=kL=kR=0.;zL=zR=0.;ln=0.;aL*=.9;aR*=.9;dy*=.3;if(ps==1.)dy=-uHip.y*.38*bl;}
    if(uJ2.y>.5){ln=.16*am;dy=.012*sin(t*3.+sd);}
    // the foot stays flat through the stance, lifts for the swing and pushes off at the end
    float wk=min(am,1.),stL=clamp(.5-.55*c,0.,1.),stR=clamp(.5+.55*c,0.,1.);
    float fL=mix(-(lL+kL),mix(-kL-.12,-(lL+kL),stL)+pow(max(-s,0.),3.)*(.7+.9*run),wk);
    float fR=mix(-(lR+kR),mix(-kR-.12,-(lR+kR),stR)+pow(max(s,0.),3.)*(.7+.9*run),wk);
    float idle=(1.-wk)*(1.-step(ps,.5)*0.)*sin(t*.41+sd*3.)*.011,pel=-tw*.8+idle*2.4,sway=.019*s*wk+idle,lift=.5-.5*cos(2.*ph);
    if(uJ2.x>.5){fL=fR=0.;pel=0.;sway=0.;}
    vec3 p=position,n=normal; vec3 S=uSh,H=uHip;
    float hum=step(uJ2.w,1.),brth=hum*(1.-wk)*sin(t*.92+sd*5.)*.5;
    if(b>=1&&b<=6){float w=smoothstep(1.0,1.34,p.y);p.z+=w*brth*.018;p.y+=w*brth*.007;}
    if(b==4||b==6||b==12){float e=b==4?eL:eR;p.y-=uJ.x;p=X(p,e);p.y+=uJ.x;n=X(n,e);}
    if(b==13||b==14){float f=b==13?fL:fR;p.y-=uJ3.x;p.z-=uJ3.y;p=X(p,f);n=X(n,f);p.y+=uJ3.x;p.z+=uJ3.y;}
    if(b==8||b==10||b==13||b==14){bool L=b==8||b==13;float e=L?kL:kR;p.y-=uJ.y;p=X(p,e);p.y+=uJ.y;n=X(n,e);}
    if(b>=3&&b<=6||b==12){bool L=b<5;float a=L?aL:aR,z=L?zL:zR;vec3 o=vec3(L?S.x:-S.x,S.y,S.z);p-=o;p=Z(X(p,a),z);n=Z(X(n,a),z);p+=o;}
    if(b>=7&&b<=10||b==13||b==14){bool L=b==7||b==8||b==13;float a=L?lL:lR;vec3 o=vec3(L?H.x:-H.x,H.y,H.z);p-=o;p=X(p,a);n=X(n,a);p+=o;}
    if(b==0||b>=7&&b<=10||b==13||b==14){vec3 o=vec3(0.,H.y,0.);p-=o;p=Y(p,pel);n=Y(n,pel);float hr=hum*(-.034*s*wk+brth*.1);p=Z(p,hr);n=Z(n,hr);p+=o;}
    if(b==11){float w=clamp((H.y-p.y)*2.2,0.,1.);if(uJ2.x>.5){p.x+=.05*sin(t*9.+sd)*smoothstep(-.15,-.33,p.z);}else{float k=(p.x>0.?lL:lR)*.55;if(ps==1.||ps==9.){k=-1.35*bl;}p.y-=H.y;p=X(p,k*w);p.y+=H.y;p.z+=.03*w*sin(t*3.+sd+p.x*9.);}}
    if(b==2){vec3 o=vec3(0.,uJ.z,uJ.w);p-=o;p*=uJ2.w;p=Y(X(p,hp-.06*rl),hy);n=Y(X(n,hp-.06*rl),hy);p+=o;p.y+=.013*wk*lift;p.x-=sway*.45;}
    if(b>=1&&b<=6||b==12){vec3 o=vec3(0.,H.y,0.);p-=o;p=Z(Y(X(p,ln),tw),rl);n=Z(Y(X(n,ln),tw),rl);p+=o;}
    p.y+=dy; p.x+=sway; if(lay>.01){float a=-1.45*lay;p=X(p,a);n=X(n,a);p.y+=.16*lay;p.z+=.9*lay;}
    vOP=position; p*=iAn.w; p=Y(p,iPos.w)+iPos.xyz; n=Y(n,iPos.w);
    vec3 col=aCol.rgb; if(slot>.5&&slot<1.5||slot==5.)col*=un(iCo.x);else if(slot<2.5&&slot>1.5)col*=un(iCo.y);else if(slot<3.5&&slot>2.5)col*=un(iCo.z);else if(slot==4.)col*=un(iCo.w);else if(slot==6.)col=un(iCo.w);
    vCol=vec4(col,1.); vFx=vec4(0.,slot,aFx.zw/255.); vI=iEx; ${holo ? 'vec4 w=modelMatrix*vec4(p,1.);p=w.xyz;n=mat3(modelMatrix)*n;' : ''} vN=n; vWP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
  const FRAG = `
  ${VC.GLSL} varying vec4 vCol,vFx; varying vec3 vN,vWP,vOP; varying vec4 vI; uniform vec4 uJ2; uniform float uHeadY;
  void main(){
    vec3 base=vCol.rgb*vCol.rgb,N=normalize(vN),V=normalize(cameraPosition-vWP); float slot=floor(vFx.y+.5),glow=vFx.z,gl=vFx.w; vec3 em=vec3(0.); float bk=step(.965,fract(uTime*.23+vI.y*7.));
    if(slot==5.&&vOP.z>.03){ // a painted face
      vec2 f=vec2(vOP.x,vOP.y-1.645); float ax=abs(f.x); vec3 ink=vec3(.022,.018,.022);
      base=mix(base,base*.66,smoothstep(.052,.015,length((vec2(ax-.055,f.y-.004))/vec2(1.45,1.)))*.5);              // the socket, which gives the brow somewhere to sit
      vec2 e=vec2(ax-.055,f.y-.004); float open=mix(1.,.05,bk), lid=.0118*open;
      float eye=smoothstep(1.,.9,length(e/vec2(.0272,max(lid,.0009))));
      base=mix(base,vec3(.66,.655,.645),eye);
      float ir=length(e/vec2(.0109,.0109*max(open,.18)));
      base=mix(base,mix(vec3(.17,.115,.07),vec3(.12,.2,.2),step(.62,fract(vI.y*7.3))),smoothstep(1.04,.84,ir)*eye); // brown eyes, or green
      base=mix(base,ink,smoothstep(.0052,.0036,length(e))*eye);
      base=mix(base,vec3(.9),smoothstep(.0032,.0014,length(e-vec2(-.0044,.0042)))*eye*open);                        // the light in them
      base=mix(base,ink,smoothstep(.0022,0.,abs(e.y-lid*.93)-.0007)*step(abs(ax-.055),.0245)*open*.85);                    // lashes along the top lid
      base=mix(base,base*.5,smoothstep(.0048,.0012,abs(f.y-.0335-.09*(.03-abs(ax-.052))))*step(abs(ax-.052),.031)); // brow
      float talk=vI.w*(.5+.5*sin(uTime*11.+vI.y*20.));
      float m=abs(f.y+.057-f.x*f.x*2.4)-.0021-talk*.013;
      base=mix(base,vec3(.2,.075,.07),smoothstep(.0025,0.,m)*step(ax,.0345));
      base=mix(base,base*vec3(1.07,.9,.88),smoothstep(.019,.004,length(vec2(f.x,(f.y+.0665)*2.1)))*.55);            // the lower lip catches the light
      base*=1.-.14*smoothstep(.028,.007,length(vec2(f.x,(f.y+.028)*1.7)));                                          // shadow under the nose
      base=mix(base,base*vec3(1.13,.93,.91),smoothstep(.04,.004,length(vec2(ax-.08,f.y+.014)))*.3);
      if(vI.y>.78){float r=abs(length(vec2(ax-.055,f.y-.004))-.0315);float br=max(abs(f.y-.004)-.0012,abs(f.x)-.0235);base=mix(base,mix(base*.25,vec3(.05,.045,.05),.6),smoothstep(.0034,.0016,min(r,br)));}
    }
    if(slot==6.){ // a screen for a face: eyes that blink, or a message
      vec2 f=vec2(vOP.x,vOP.y-uHeadY); vec3 c=vCol.rgb*vCol.rgb; float w=uJ2.z; vec2 u=f/w; float a=0.; float k=vI.y,ex=vI.x*.3; u.x+=ex*.2;
      if(k<.45){float e=length((vec2(abs(u.x)-.42,u.y-.05))*vec2(1.,mix(1.,7.,bk)));a=smoothstep(.2,.14,e);}
      else if(k<.62){a=smoothstep(.12,.06,abs(u.y))*smoothstep(.35,.0,abs(u.x-.6*sin(uTime*1.7+k*30.)))+.12*smoothstep(.12,.06,abs(u.y));}
      else if(k<.85){vec2 q=vec2(abs(u.x)-.42,u.y-.08);a=smoothstep(.08,.03,abs(length(q)-.17))*step(-.02,q.y)*(1.-bk)+smoothstep(.06,.02,abs(q.y))*step(abs(q.x),.17)*bk;}
      else{vec2 q=vec2(abs(u.x)-.42,u.y-.02)*vec2(1.,1.1);q.x=abs(q.x);float h=length(q-vec2(.075,.06))-.095;h=min(h,max(q.x+(-q.y-.02)*.9-.15,q.y-.08));a=smoothstep(.03,-.02,h);}
      float mo=vI.w*(.35+.65*abs(sin(uTime*9.+k*9.))); a+=smoothstep(.07,.03,abs(u.y+.42)-.05*mo)*step(abs(u.x),.24+.1*mo)*(vI.w>.1||k>.62?1.:0.);
      a*=1.-.3*(.5+.5*sin(vOP.y*620.))*smoothstep(.006,.002,fwidth(vOP.y)); base=vec3(.006,.012,.016); em=c*a*3.2+c*.02; gl=.3;
    }
    vec3 lt=mix(uAmbB,uAmbT,N.y*.5+.5)*1.5+lightAt(vWP,N)+bigLight(vWP,N)+uKeyCol*max(dot(N,uKeyDir),0.); vec3 c=base*lt;
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.); c+=rim*(uAmbT*.6+lightAt(vWP+V*-2.,-V)*.12);
    if(gl>.02){vec3 R=reflect(-V,N);float F=mix(.12,.95,pow(1.-clamp(dot(N,V),0.,1.),3.));F=mix(F,.88,step(.9,gl));vec3 e=envCol(R,vWP);c=mix(c,e*mix(vec3(1.),sqrt(base)*1.2,step(.6,gl)),F*gl);}
    c+=base*glow*8.+em; gl_FragColor=vec4(fog(c,vWP),1.);
  }`;
  const HOLOF = `${VC.GLSL} uniform vec3 uTint; varying vec4 vCol,vFx; varying vec3 vN,vWP,vOP; varying vec4 vI; void main(){vec3 V=normalize(cameraPosition-vWP);float r=1.-abs(dot(normalize(vN),V));float sc=.6+.4*sin(vWP.y*8.-uTime*4.);sc=mix(sc,.7,smoothstep(.12,.45,fwidth(vWP.y)));vec3 c=uTint*(.1+1.2*r*r+vFx.z*2.+(vFx.y>5.5?1.2:0.))*sc;gl_FragColor=vec4(c*exp(-length(cameraPosition-vWP)*uFogA*.5),1.);}`;

  const kinds = VC.KINDS = Object.keys(SHAPES), geos = {};
  const uni = k => { const d = DIMS[k] || HUMAN, S = SHAPES[k]; return { uSh: { value: new THREE.Vector3(...d.sh) }, uHip: { value: new THREE.Vector3(...d.hip) }, uJ: { value: new THREE.Vector4(d.el, d.kn, d.nk[0], d.nk[1]) }, uJ2: { value: new THREE.Vector4(d.quad || 0, d.roll || 0, { tin: .1, tv: .13, chrome: .075, barrel: .085, dog: .055, cat: .045 }[k] || .1, d.hk || 1.1) }, uJ3: { value: new THREE.Vector2(...(d.ank || HUMAN.ank)) }, uHeadY: { value: { tin: 1.625, tv: 1.69, chrome: 1.665, barrel: 1.125, dog: .6, cat: .348 }[k] || 1.65 } }; };
  VC.bodyGeo = (k, lo) => { const n = k + (lo ? '-' : ''); if (!geos[n]) { const g = new Body(lo ? .42 : 1); SHAPES[k](g); geos[n] = g.build(); } return geos[n]; };
  const ROBOT = VC.ROBOT = { tin: 1, tv: 1, chrome: 1, barrel: 1, dog: 1, cat: 1 };

  // a cast list holds every copy of one body on screen, plus a plainer one for people far away
  class Row {
    constructor(src, cap, m) {
      const g = this.g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); this.cap = cap; this.n = 0; const a = s => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); b.setUsage(THREE.DynamicDrawUsage); return b; };
      g.setAttribute('iPos', this.p = a(4)); g.setAttribute('iAn', this.a = a(4)); g.setAttribute('iCo', this.c = a(4)); g.setAttribute('iEx', this.e = a(4)); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
    }
    put(x, y, z, head, phase, amp, pose, scale, cols, yaw, seed, arm, talk) { const i = this.n * 4; if (this.n >= this.cap) return; const p = this.p.array, a = this.a.array, c = this.c.array, e = this.e.array; p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = head; a[i] = phase; a[i + 1] = amp; a[i + 2] = pose; a[i + 3] = scale; c[i] = cols[0]; c[i + 1] = cols[1]; c[i + 2] = cols[2]; c[i + 3] = cols[3]; e[i] = yaw; e[i + 1] = seed; e[i + 2] = arm; e[i + 3] = talk; this.n++; }
    end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.p.needsUpdate = this.a.needsUpdate = this.c.needsUpdate = this.e.needsUpdate = true; }
  }
  class Troupe {
    constructor(kind, cap, holo) {
      const m = new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, uni(kind), holo ? { uTint: { value: holo } } : {}), vertexShader: VERT(holo), fragmentShader: holo ? HOLOF : FRAG }, holo ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } : {}));
      this.near = new Row(VC.bodyGeo(kind), cap, m); this.far = holo ? null : new Row(VC.bodyGeo(kind, true), cap, m); this.mesh = this.near.mesh; if (this.far) { this.mesh = new THREE.Group(); this.mesh.add(this.near.mesh, this.far.mesh); } this.kind = kind;
    }
    begin() { this.near.n = 0; if (this.far) this.far.n = 0; }
    add(x, y, z, ...r) { const c = VC.eng && VC.eng.cam.position; (this.far && c && (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 > 380 ? this.far : this.near).put(x, y, z, ...r); }
    end() { this.near.end(); if (this.far) this.far.end(); }
  }
  VC.Troupe = Troupe;

  const SKIN = [0xf0c8a4, 0xe0a883, 0xc98a62, 0xa86a48, 0x8a5236, 0x6a3e2a, 0xf4d4b8], CLOTH = [0xd8453a, 0x1f8a86, 0xe8b43a, 0x3a5f9a, 0xe08a3a, 0x7a4a8a, 0xf4e4c8, 0x2f6f52, 0xc05070, 0x8fb7c0, 0x5a3a2a, 0xf0a58c, 0x24344a], DARK = [0x24262e, 0x3a3430, 0x2c3a4a, 0x4a3a34, 0x35424a, 0x5a4a3c], HAIR = [0x1c1618, 0x3a2418, 0x6a3a20, 0xa8702c, 0xd8c090, 0x8a2a20, 0xb8b8b8, 0x3f8a9a, 0xc05a90], SHELL = [0xd8d2c0, 0x7fb8b4, 0xd8785a, 0xe0b048, 0x8fa0ac, 0xb0c890, 0xc85a4a, 0x6f8fb8], EYES = [0x5dffe0, 0xffc94d, 0xff7a5a, 0x7fd8ff, 0xb0ff9d, 0xff8ad0];
  VC.WARD = { SKIN, CLOTH, DARK, HAIR, SHELL, EYES };
  VC.cast = (r, wantBot) => { // roll up a passer-by
    const bot = true; r.chance(.5); if (bot) { const k = r.pick(['tin', 'tin', 'tv', 'chrome', 'barrel', 'tin']); const chrome = [0xf4f6f6, 0xe8c890, 0xe0b0a0, 0xc8dce8]; return { kind: k, bot: true, cols: [k === 'chrome' ? r.pick(chrome) : r.pick(SHELL), r.pick(CLOTH), r.pick(DARK), r.pick(k === 'tv' || k === 'chrome' ? EYES : k === 'tin' ? [0xffc94d, 0x5dffe0, 0xff8a5a, 0xf4e4c8] : EYES)], scale: r.r(.92, 1.1), seed: r() }; }
    return { kind: r.pick(['jacket', 'coat', 'dress', 'afro', 'suit', 'jacket', 'dress']), bot: false, cols: [r.pick(SKIN), r.pick(CLOTH), r.pick(DARK.concat(CLOTH)), r.pick(HAIR)], scale: r.chance(.08) ? r.r(.62, .72) : r.r(.92, 1.06), seed: r() };
  };
}
