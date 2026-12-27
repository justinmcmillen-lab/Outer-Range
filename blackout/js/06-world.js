/* ============================================================
   6. WORLD - turns the plan into meshes, scatters the street
   furniture near you, and runs the evening sky and the weather
   ============================================================ */
{
  const { City, Geo, ACC, PI, TAU, clamp, lerp, damp, CURB } = VC, U = VC.U;

  /* ---- street furniture, one model each ---- */
  const M = {
    lampA(g) { g.c(0x3f4a50, 0, .5).lathe(0, 0, 0, [[.24, 0], [.2, .5], [.07, .7], [.055, 4.3], [0, 4.4]], 8); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, x = Math.cos(a), z = Math.sin(a); g.c(0x3f4a50, 0, .5).pipe([[0, 3.9, 0], [x * .34, 4.2, z * .34], [x * .42, 4.55, z * .42]], .03, 3); g.c(0xffffff, .5, 0, 0, 0, 1).ball(x * .42, 4.72, z * .42, .19, 7, 4); } g.c(0xffffff, .55, 0, 0, 0, 1).ball(0, 5.05, 0, .25, 8, 5); g.c(0x3f4a50, 0, .5).cyl(0, 4.4, 0, .03, .03, .5, 5); },
    lampB(g) { g.c(0x59656d, 0, .5).pipe([[0, 0, 0], [0, 4, 0], [0, 6.6, .2], [0, 7.9, 1.1], [0, 8.3, 2.7]], [.17, .12, .1, .09, .07], 7); g.box(0, 0, 0, .5, .5, .5); g.c(0x59656d, 0, .5).loft([[1.9, .1, 8.2, 8.34], [2.4, .34, 8.16, 8.42], [3.4, .3, 8.24, 8.46], [3.9, .05, 8.34, 8.4]], 8); g.c(0xffffff, .6, 0, 0, 0, 1).bx(0, 8.15, 2.8, .42, .05, 1.1); g.c(0xffffff, .4, 0, 0, 0, 1).bx(0, 3.2, .13, .05, 1.8, .03); },
    mast(g) { g.c(0x59656d, 0, .5).cyl(0, 0, 0, .34, .16, 16, 8); g.bx(0, 15.6, 0, 3.4, .2, .2); for (const s of [-1.4, 0, 1.4]) { g.c(0x3f4a50).bx(s, 15.9, .2, .9, .6, .3); g.c(0xffffff, .8, 0, 0, 0, 1).bx(s, 15.9, .37, .76, .46, .04); } },
    bench(g) { g.c(0xffffff, 0, .1, 0, 0, 1); for (const z of [-.16, .02, .2]) g.bx(0, .46, z, 1.9, .05, .15); for (const y of [.68, .86]) g.bx(0, y, -.3, 1.9, .14, .05); g.c(0xb9c0c4, 0, .8); for (const s of [-.75, .75]) { g.pipe([[s, 0, .26], [s, .43, .24], [s, .43, -.24], [s, .95, -.36]], .035, 5); g.pipe([[s, 0, -.3], [s, .43, -.2]], .035, 5); } },
    bin(g) { g.c(0xb9c0c4, 0, .7).lathe(0, 0, 0, [[.26, 0], [.3, .75], [.27, .8]], 12); g.c(0x1f6f78, 0, .2).lathe(0, .8, 0, [[.31, 0], [.26, .22], [0, .32]], 12); g.c(0x101316).bx(0, .9, .24, .3, .12, .1); },
    mail(g) { g.c(0x2f4a78, 0, .3).loft([[-.24, .27, .5, 1.3, 4], [.24, .27, .5, 1.3, 4]], 12); g.c(0x33383d).cyl(0, 0, 0, .06, .06, .5, 6); g.c(0x5dffc3, .6).bx(0, 1.12, .25, .3, .05, .02); g.c(0xf4ecdc).bx(0, .82, .25, .3, .2, .02); },
    bike(g) { g.c(0xffffff, 0, .4, 0, 0, 1).loft([[-1, .05, .7, .95], [-.7, .2, .55, .95], [-.1, .16, .5, .8], [.5, .22, .42, .86], [.95, .08, .5, .7]], 10); g.c(0x24262c).loft([[-.75, .14, .92, 1.04], [-.1, .13, .8, .92]], 8); g.c(0xb9c0c4, 0, .8).pipe([[-.34, 1.12, .42], [0, 1.02, .5], [.34, 1.12, .42]], .025, 5); for (const z of [-.72, .72]) { g.c(0x33383d, 0, .5).torus(0, .34, z, .26, .07, 16, 5, 'x'); g.c(0x5dffe0, .45).torus(0, .34, z, .26, .03, 16, 4, 'x'); } g.c(0xffe9c0, .7).ball(0, .72, .95, .08, 6, 4); g.c(0xff3b30, .6).bx(0, .85, -1, .18, .05, .04); },
    vend(g) { g.c(0xffffff, 0, .3, 0, 0, 1).box(0, 0, 0, 1.08, 1.98, .8); g.c(0x1a1c22).bx(0, 1.06, .41, .9, 1.7, .03); g.c(0xffffff, .3, 0, 0, 0, 1).bx(-.12, 1.3, .43, .58, 1.1, .02); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.c([0xffffff, 0xff5d4a, 0xffc94d, 0x3fe0ff][(i + j) % 4], .22).bx(-.33 + i * .14, .92 + j * .27, .45, .08, .16, .02); g.c(0xf4ecdc, .3).bx(.32, 1.5, .43, .16, .3, .02); g.c(0xffffff, .55, 0, 0, 0, 1).bx(0, 2.02, .36, 1.08, .08, .1); },
    signal(g) { g.c(0x3f4a50, 0, .5).pipe([[0, 0, 0], [0, 5.4, 0], [.5, 6.1, 0], [5.6, 6.3, 0]], [.13, .1, .08, .06], 6); for (const [x, y] of [[5.2, 5.6], [0, 3.2]]) { g.c(0x1c1f24).loft([[-.14, .2, y - .55, y + .55, 5], [.1, .2, y - .55, y + .55, 5]], 10); [[0xff3b30, 0], [0xffb52e, .5], [0x4dffb0, 1]].forEach(([c, k], n) => { g.c(c, .5, 0, k, 1).ball(x, y + .34 - n * .34, .1, .11, 8, 5); }); } },
    stall(g) { g.c(0x5a3a26); g.box(0, 0, .5, 2.2, .95, .5); g.c(0xd9a860).box(0, .95, .5, 2.4, .07, .7); g.c(0x3a2a20); for (const [a, b] of [[-1.1, -.7], [1.1, -.7], [-1.1, .75], [1.1, .75]]) g.cyl(a, 0, b, .04, .04, 2.35, 5); for (let k = 0; k < 8; k++) { const a = -1.3 + k * .325, b = a + .325; g.c(k % 2 ? 0xf3e6cf : 0xffffff, 0, 0, 0, 0, k % 2 ? 0 : 1).quad([a, 2.2, 1.25], [b, 2.2, 1.25], [b, 2.75, 0], [a, 2.75, 0]).quad([b, 2.2, -1], [a, 2.2, -1], [a, 2.75, 0], [b, 2.75, 0]).quad([a, 2.02, 1.25], [b, 2.02, 1.25], [b, 2.2, 1.25], [a, 2.2, 1.25]).quad([b, 2.2, 1.24], [a, 2.2, 1.24], [a, 2.74, 0], [b, 2.74, 0]); } g.c(0xffc070, .5); for (const x of [-.8, 0, .8]) g.ball(x, 1.95, 1, .11, 8, 6, 1.2); g.c(0xffffff, .3, 0, 0, 0, 1).bx(0, .62, .77, 1.7, .4, .03); for (let k = 0; k < 7; k++) g.c([0xff6f61, 0xffd166, 0x5dc3a3, 0xe08a3a][k % 4], .04, .2).ball(-.9 + k * .3, 1.1, .52, .1, 6, 5, .8); g.c(0xc9d3d3, 0, .8).lathe(.75, 1.02, .4, [[.16, 0], [.2, .3], [.19, .32]], 10); },
    tree(g, far) { // twenty-two summers without a gardener
      const R = VC.rng(17), leaf = []; g.c(0x3d3128); const grow = (p, d, L, r, n) => { const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L], m = [(p[0] + q[0]) / 2 + R.r(-.08, .08) * L, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + R.r(-.08, .08) * L]; g.pipe([p, m, q], [r, r * .82, r * .66], n > 2 ? 6 : n > 1 ? 4 : 3); if (n < 3) for (let k = 0; k < (n ? 5 : 9); k++) { const t = R.r(.3, 1.08); leaf.push([p[0] + (q[0] - p[0]) * t + R.r(-.35, .35), p[1] + (q[1] - p[1]) * t + R.r(-.3, .3), p[2] + (q[2] - p[2]) * t + R.r(-.35, .35)]); } if (!n) return; const c = n > 2 ? 4 : 3; for (let k = 0; k < c; k++) { const a = k / c * TAU + R() * 1.4, s = R.r(.45, .85); const e = [d[0] + Math.cos(a) * s, d[1] * .75 + .22, d[2] + Math.sin(a) * s], l = Math.hypot(...e); grow(q, [e[0] / l, e[1] / l, e[2] / l], L * R.r(.62, .8), r * .62, n - 1); } };
      grow([0, 0, 0], [.05, .99, .04], 1.7, .17, 3); g.c(0x5b564c).lathe(0, 0, 0, [[.75, 0], [.72, .2], [.6, .23], [0, .18]], 10);
      // small pointed leaves, a few to a twig, each folded a little along its rib
      for (const [x0, y0, z0] of leaf) { const hue = R.pick([0x35502a, 0x41602e, 0x2c4526, 0x5a6a2c, 0x6a5a26, 0x4a3a1c]); for (let k = 0; k < (far ? 1 : 6); k++) { const x = x0 + R.r(-.26, .26), y = y0 + R.r(-.2, .2), z = z0 + R.r(-.26, .26), a = R() * TAU, b = R.r(-1.1, .5), s = far ? R.r(.42, .62) : R.r(.17, .30), w = s * R.r(.34, .46) * (far ? 1.15 : 1), d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], q = [-Math.sin(a), R.r(-.4, .4), Math.cos(a)]; g.c(hue, 0, .1); g.quad([x, y, z], [x + d[0] * s * .5 + q[0] * w, y + d[1] * s * .5 + q[1] * w + .02, z + d[2] * s * .5 + q[2] * w], [x + d[0] * s, y + d[1] * s, z + d[2] * s], [x + d[0] * s * .5 - q[0] * w, y + d[1] * s * .5 - q[1] * w + .02, z + d[2] * s * .5 - q[2] * w]); } }
      for (let k = 0; k < 7; k++) { const p = leaf[(k * 37) % leaf.length]; if (p[1] > 2.2) g.c(0x33482a).pipe([p, [p[0] + .1, p[1] - .7, p[2]], [p[0] + .05, p[1] - 1.5, p[2] + .1]], [.018, .014, .006], 3); }
    },
    grass(g) { const R = VC.rng(5); for (let k = 0; k < 34; k++) { const a = R() * TAU, r = Math.sqrt(R()) * .55, x = Math.cos(a) * r, z = Math.sin(a) * r, h = R.r(.18, .62) * (1.2 - r), b = R() * TAU, w = R.r(.012, .024), lx = R.r(-.18, .18), lz = R.r(-.18, .18), c = Math.cos(b) * w, s = Math.sin(b) * w; g.c(R.pick([0x3d5526, 0x4c6630, 0x5d6b30, 0x756a34, 0x32481f]), 0, .05, 0, 0, 1); const A = g.v(x - c, 0, z - s, 0, 1, .3), B = g.v(x + c, 0, z + s, 0, 1, .3), C = g.v(x + c * .7 + lx * .4, h * .6, z + s * .7 + lz * .4, 0, 1, .3), D = g.v(x - c * .7 + lx * .4, h * .6, z - s * .7 + lz * .4, 0, 1, .3), E = g.v(x + lx, h, z + lz, 0, 1, .3); g.tri(A, B, C); g.tri(A, C, D); g.tri(D, C, E); g.tri(B, A, C); g.tri(C, A, D); g.tri(C, D, E); } },
    rubble(g) { const R = VC.rng(9); for (let k = 0; k < 15; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.25, s = R.r(.09, .42) * (1.35 - r * .7); g.c(R.pick([0x6d675f, 0x59544e, 0x7d6a5a, 0x4a4744, 0x7a4438])).push().t(Math.cos(a) * r, s * .28, Math.sin(a) * r).ry(R() * 6).rx(R.r(-.6, .6)).rz(R.r(-.5, .5)).bx(0, 0, 0, s * 1.5, s * .7, s).pop(); } g.c(0x6e4a34, 0, .3); for (let k = 0; k < 4; k++) g.bar([R.r(-.8, .8), .05, R.r(-.8, .8)], [R.r(-1, 1), R.r(.4, 1), R.r(-1, 1)], .014, 4); },
    bags(g) { const R = VC.rng(3); for (let k = 0; k < 7; k++) { const a = R() * TAU, r = R() * .75, s = R.r(.22, .38); g.c(R.pick([0x16181a, 0x1c2022, 0x23262a, 0x3a3a30]), 0, .45).ball(Math.cos(a) * r, s * .55, Math.sin(a) * r, s, 7, 5, .72); } g.c(0x7a6040).push().t(.6, .16, .4).ry(.5).bx(0, 0, 0, .5, .32, .4).pop(); },
    barrier(g) { g.c(0x8a8d90, 0, .3); for (const s of [-1, 1]) { g.bar([s * .95, 0, -.3], [s * .95, 1.05, 0], .035, 5); g.bar([s * .95, 0, .3], [s * .95, 1.05, 0], .035, 5); } for (const [y, h] of [[.98, .24], [.6, .2]]) for (let k = 0; k < 7; k++) g.c(k % 2 ? 0xc8c2b4 : 0xa8402c, 0, .1).bx(-1.05 + k * .35, y, 0, .35, h, .04); },
    palm(g) { g.c(0x8a6a4c).pipe([[0, 0, 0], [.18, 2, 0], [.5, 4.2, 0], [.95, 6.1, 0]], [.2, .15, .13, .11], 7); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, c = Math.cos(a), s = Math.sin(a), P = t => [.95 + c * 2.5 * t, 6.1 + 1.1 * t - 2.3 * t * t, s * 2.5 * t]; for (let q = 0; q < 4; q++) { const p = P(q / 4), n = P((q + 1) / 4), w = .34 * Math.sin((q + .6) / 4.6 * PI), w2 = .34 * Math.sin((q + 1.6) / 4.6 * PI) * (q < 3 ? 1 : 0); g.c(0x3f8a62); g.quad([p[0] - s * w, p[1] - .06, p[2] + c * w], [n[0] - s * w2, n[1] - .06, n[2] + c * w2], n, p).quad(p, n, [n[0] + s * w2, n[1] - .06, n[2] - c * w2], [p[0] + s * w, p[1] - .06, p[2] - c * w]).quad(p, n, [n[0] - s * w2, n[1] - .08, n[2] + c * w2], [p[0] - s * w, p[1] - .08, p[2] + c * w]).quad([p[0] + s * w, p[1] - .08, p[2] - c * w], [n[0] + s * w2, n[1] - .08, n[2] - c * w2], n, p); } } },
    holotree(g) { g.c(0x3f4a50, 0, .6).lathe(0, 0, 0, [[.5, 0], [.5, .3], [.3, .5], [0, .51]], 12); g.c(0x5dffe0, .7).torus(0, .42, 0, .42, .03, 16, 4); for (let k = 0; k < 9; k++) { const t = k / 8, r = 1.25 * Math.sin(PI * (t * .82 + .14)) ** .8; g.c(k % 3 === 1 ? 0xff8ad0 : 0x5dffe0, .22).torus(0, 1.2 + t * 3.8, 0, r, .022, 18, 3); } for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, pts = []; for (let q = 0; q <= 6; q++) { const t = q / 6, r = 1.25 * Math.sin(PI * (t * .82 + .14)) ** .8; pts.push([Math.cos(a + t) * r, 1.2 + t * 3.8, Math.sin(a + t) * r]); } g.c(0x9dffe6, .18).pipe(pts, .018, 3); } },
    fern(g) { for (let k = 0; k < 10; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a), h = .5 + (k % 4) * .16, r = .35 + (k % 3) * .16; const p = [0, .02, 0], m = [c * r * .5, h, s * r * .5], e = [c * r, h * .72, s * r]; g.c(0x2f8f62); g.quad([-s * .05, .02, c * .05], [s * .05, .02, -c * .05], [m[0] + s * .07, m[1], m[2] - c * .07], [m[0] - s * .07, m[1], m[2] + c * .07]).quad([s * .05, .02, -c * .05], [-s * .05, .02, c * .05], [m[0] - s * .07, m[1], m[2] + c * .07], [m[0] + s * .07, m[1], m[2] - c * .07]); g.pipe([m, e], [.03, .012], 3); g.c([0x5dffc3, 0x9dffe6, 0xff8ad0, 0xffe66b][k % 4], .5).ball(e[0], e[1], e[2], .04, 5, 4); } },
    proj(g) { g.c(0x2b2f36, 0, .5).lathe(0, 0, 0, [[.5, 0], [.46, .22], [.24, .34], [.2, .5], [.34, .66], [.3, .7], [0, .71]], 14); g.c(0xffffff, .5, 0, 0, 0, 1).torus(0, .69, 0, .27, .03, 18, 4); g.torus(0, .24, 0, .44, .02, 18, 4); },
    mush(g) { g.c(0xe9e1cf).cyl(0, 0, 0, .07, .05, .7, 7); g.c(0xffffff, .3, 0, 0, 0, 1).lathe(0, .62, 0, [[.05, 0], [.3, .02], [.28, .12], [.14, .24], [0, .27]], 12); }
  };
  const RANGE = { lampA: 260, lampB: 300, mast: 700, tree: 230, palm: 260, holotree: 320, signal: 240, stall: 200, vend: 150, mush: 220, fern: 170, proj: 170, bench: 140, bin: 110, mail: 110, bike: 120, grass: 62, rubble: 110, bags: 80, barrier: 160 };
  const CAST = { barrier: 1, bags: 1, rubble: 1, bench: 1, bin: 1, mail: 1, lampA: 1, tree: 1, vend: 1 };
  const LEAF = [0x7fc08a, 0x5fae90, 0xb0bc62, 0xe08a4a, 0xf0a0b8, 0x74b86a];

  // draws many copies of one model; fill() rewrites the copies
  class Flock {
    constructor(geo, cap, mat = VC.mat.inst, reflect = false) {
      const g = this.g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); this.cap = cap;
      const a = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); return b; };
      g.setAttribute('iPos', this.p = a(cap, 4)); g.setAttribute('iCol', this.c = a(cap, 4)); g.setAttribute('iSc', this.s = a(cap, 1)); g.instanceCount = 0; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; if (reflect) this.mesh.layers.enable(1); this.n = 0;
    }
    begin() { this.n = 0; }
    add(x, y, z, r, s, R, G, B, seed) { const i = this.n; if (i >= this.cap) return; const p = this.p.array, c = this.c.array; p[i * 4] = x; p[i * 4 + 1] = y; p[i * 4 + 2] = z; p[i * 4 + 3] = r; c[i * 4] = R; c[i * 4 + 1] = G; c[i * 4 + 2] = B; c[i * 4 + 3] = seed; this.s.array[i] = s; this.n++; }
    end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.p.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true; }
  }
  VC.Flock = Flock;

  const World = VC.World = {
    chunks: [], flocks: {}, last: new THREE.Vector3(1e9, 0, 0), detail: 340,
    async plan(scene, tick) { this.scene = scene; VC.mat.ground.side = THREE.DoubleSide; for (const p of City.build()) await tick(p); },
    // everything has been placed: turn it into meshes
    finish() {
      const scene = this.scene, g0 = City.buildGround(); g0.X[0] = 7; g0.c(0x16323a); for (const [x, z, r, y] of City.pools) { g0.X[0] = 7; g0.lathe(x, y, z, [[r, 0], [0, .002]], 56); }
      const gm = this.ground = new THREE.Mesh(g0.build(), VC.mat.ground); gm.frustumCulled = false; gm.renderOrder = 2; scene.add(gm);
      const mk = (g, m, o, lay, k) => { if (!g.nv) return null; const q = new THREE.Mesh(g.build(), m); q.matrixAutoUpdate = false; if (lay) q.layers.enable(1); q.renderOrder = o; scene.add(q); this.verts = (this.verts || 0) + g.nv; return q; };
      for (const c of City.chunks) { if (!c) continue; this.chunks.push({ x: c.x, z: c.z, F: mk(c.F, VC.mat.facade, 1, 1), S: mk(c.S, VC.mat.solid, 1, 1), D: mk(c.D, VC.mat.solid, 0, 0), G: mk(c.G, VC.mat.sign, 1, 1) }); c.F = c.S = c.D = c.G = null; }
      const far = new THREE.Mesh(City.buildFar().build(), VC.mat.solid); far.frustumCulled = false; far.layers.enable(1); far.renderOrder = 3; scene.add(far); this.bucketProps();
    },
    bucketProps() {
      const cs = 50, B = this.buckets = new Map();
      { const g = new Geo('solid', 512); M.tree(g, 1); this.flocks.treeL = new Flock(g.build(), 1500, VC.mat.inst); this.scene.add(this.flocks.treeL.mesh); }
      for (const t in City.props) { const a = City.props[t]; const g = new Geo('solid', 512); M[t](g); const cap = Math.min(a.length / 7, t === 'grass' ? 5200 : 1500); this.flocks[t] = new Flock(g.build(), cap, VC.mat.inst, t === 'lampA' || t === 'lampB' || t === 'holotree' || t === 'mast'); this.scene.add(this.flocks[t].mesh); if (CAST[t]) { const m = this.flocks[t].mesh; m.layers.enable(3); m.userData.depth = VC.mat.instDepth; VC.eng.casters.push(m); }
        for (let i = 0; i < a.length; i += 7) { const k = Math.floor(a[i] / cs) + ',' + Math.floor(a[i + 2] / cs); let b = B.get(k); if (!b) B.set(k, b = {}); let h = a[i + 5]; if (t === 'tree' && h === 0xffffff) h = LEAF[Math.floor(a[i + 6] * 5.99)]; (b[t] || (b[t] = [])).push(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], (h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, a[i + 6]); } }
      City.props = {};
    },
    scatter(x, z, scale = 1) { // refill the props around a point
      for (const t in this.flocks) this.flocks[t].begin(); const cs = 50, a = Math.floor(x / cs), b = Math.floor(z / cs), R = 14;
      const ring = []; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) ring.push([Math.hypot(u, v) * cs, u, v]); ring.sort((p, q) => p[0] - q[0]); this.ring = this.ring || ring;
      for (const [d, u, v] of this.ring) { const k = this.buckets.get((a + u) + ',' + (b + v)); if (!k) continue; for (const t in k) { if (d > RANGE[t] * scale) continue; const L = k[t], f = t === 'tree' && d > 58 ? this.flocks.treeL : this.flocks[t]; for (let i = 0; i < L.length; i += 9) f.add(L[i], L[i + 1], L[i + 2], L[i + 3], L[i + 4], L[i + 5], L[i + 6], L[i + 7], L[i + 8]); } }
      for (const t in this.flocks) this.flocks[t].end();
    },
    update(cam, scale) {
      const p = cam.position; if (Math.hypot(p.x - this.last.x, p.z - this.last.z) > 18) { this.last.copy(p); this.scatter(p.x, p.z, scale); }
      const lim = this.detail * scale + 100; for (const c of this.chunks) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (c.D) c.D.visible = d < lim && p.y < 260; if (c.S) d < 520 * scale ? c.S.layers.enable(1) : c.S.layers.disable(1); }
      this.lamps(p);
    },
    // the eight nearest small lights are real; the rest are baked
    lamps(p) {
      const L = City.lights; for (const l of L) { l.p = l.live ? 1 : VC.Power.at(l[0], l[2]); if (l.p < .02 || l.on === 0) { l.d = 1e6 + l[3]; continue; } l.d = Math.max(0, Math.hypot(l[0] - p.x, l[1] - p.y, l[2] - p.z) - l[3] * .6) / (l.pr || 1); } L.sort((a, b) => a.d - b.d);
      for (let i = 0; i < 8; i++) { const l = L[i], q = U.uPL.value[i], c = U.uPC.value[i]; if (!l || l.d > 1e5) { q.set(0, -9999, 0, 1); continue; } q.set(l[0], l[1], l[2], l[3]); const k = l[5] * (l.on ?? 1) * clamp(1.4 - l.d / 90) * (l.live ? 1 : l.p), h = l[4]; c.set(((h >> 16 & 255) / 255) ** 2 * k, ((h >> 8 & 255) / 255) ** 2 * k, ((h & 255) / 255) ** 2 * k); }
    }
  };

  /* ---- the evening: colours of the sky by the clock. Hours past 24 are after midnight ---- */
  const S = (h, top, mid, hor, glow, gk, key, kk, amb, ak, bot, bk, stars, lit, city, ex) => ({ h, top, mid, hor, glow, gk, key, kk, amb, ak, bot, bk, stars, lit, city, ex });
  const DAY = [
    S(17.5, 0x3a6a96, 0xb48a9c, 0xf0a060, 0xffa050, .85, 0xffb478, .62, 0x6c92b4, .62, 0x9a7a6a, .34, 0, .62, 0x6a4a40, 1.02),
    S(18.4, 0x23477a, 0x86648e, 0xea7a52, 0xff6a34, .8, 0xff9060, .34, 0x4d6e98, .55, 0x8a6058, .3, .12, .85, 0x5a3c40, 1.06),
    S(19.4, 0x103352, 0x34647e, 0xb86c66, 0xe0583e, .42, 0x9ab8e0, .12, 0x35597c, .5, 0x5a4450, .26, .55, 1, 0x4a3440, 1.1),
    S(21, 0x040c16, 0x0a1c28, 0x15303a, 0x20303a, .25, 0x9ab8e8, .34, 0x213c54, .40, 0x1f2832, .26, 1, 1, 0x40303c, 1.95),
    S(25, 0x040c16, 0x0a1c28, 0x15303a, 0x20303a, .25, 0x9ab8e8, .34, 0x213c54, .40, 0x1f2832, .26, 1, 1, 0x40303c, 1.95),
    S(28, 0x14345e, 0x4a6c90, 0xc8887c, 0xf09a70, .3, 0xa8c0e0, .12, 0x3c6084, .5, 0x5a4a50, .26, .4, .55, 0x443440, 1.1),
    S(29.5, 0x4a80b0, 0xd8a8a4, 0xffcf8c, 0xffd080, .9, 0xffd0a0, .7, 0x86a8c4, .64, 0xa08a78, .36, 0, .4, 0x7a5c50, 1)
  ];
  const sq = (h, k, v) => v.set(((h >> 16 & 255) / 255) ** 2 * k, ((h >> 8 & 255) / 255) ** 2 * k, ((h & 255) / 255) ** 2 * k), A = new THREE.Vector3(), Bv = new THREE.Vector3();
  const Sky = VC.Sky = {
    hour: 23, rate: 0, rain: 0, rainT: 0, wet: 0, cloud: .45, cycle: 0, dusk: 0,
    // dawn is a paid feature: at 5:30 the shutters close and it is dusk again
    apply() {
      let h = this.hour, a = DAY[0], b = DAY[1]; for (let i = 0; i < DAY.length - 1; i++) if (h >= DAY[i].h) { a = DAY[i]; b = DAY[i + 1]; } let t = clamp((h - a.h) / (b.h - a.h)); if (h > 29.5) { a = DAY[6]; b = DAY[0]; t = clamp((h - 29.5) / .25); } t = t * t * (3 - 2 * t);
      const mix = (k, m, u) => { sq(a[k], m ? a[m] : 1, A); sq(b[k], m ? b[m] : 1, Bv); u.copy(A).lerp(Bv, t); }; const r = this.rain;
      mix('top', 0, U.uTop.value); mix('mid', 0, U.uMid.value); mix('hor', 0, U.uHor.value); mix('glow', 'gk', U.uGlow.value); mix('key', 'kk', U.uKeyCol.value); mix('amb', 'ak', U.uAmbT.value); mix('bot', 'bk', U.uAmbB.value); mix('city', 0, U.uCity.value);
      const dawn = h > 26 && h < 29.62; U.uSun.value.set(dawn ? 1 : -1, 0, dawn ? -.25 : .18).normalize(); const low = h < 19 || h > 28.6; if (low) U.uKeyDir.value.set(U.uSun.value.x * .92, .34, U.uSun.value.z + .12).normalize(); else U.uKeyDir.value.set(.42, .62, -.66).normalize();
      if (h > 29.5) { const k = Math.abs(t - .5) * 2; U.uGlow.value.multiplyScalar(k); U.uKeyCol.value.multiplyScalar(k); }
      const dim = 1 - .35 * r; for (const k of ['uTop', 'uMid', 'uHor']) { const v = U[k].value, l = (v.x + v.y + v.z) / 3; v.lerp(A.set(l * .85, l * .98, l * 1.08), r * .55).multiplyScalar(dim); } U.uKeyCol.value.multiplyScalar(1 - .75 * r); U.uGlow.value.multiplyScalar(1 - .6 * r);
      U.uStars.value = lerp(a.stars, b.stars, t) * (1 - r); U.uLit.value = lerp(a.lit, b.lit, t); this.ex = lerp(a.ex, b.ex, t); U.uClouds.value = lerp(this.cloud, .95, r); U.uWet.value = lerp(this.wet, 1, r); U.uRain.value = r; U.uFogA.value = lerp(.00085, .0019, r); U.uFogK.value = .0085; U.uMoonAd.value = 0; U.uCity.value.multiplyScalar(this.glow || 0); U.uFogA.value *= this.haze || 1; if (this.bolt > 0) { const k = U.uCalm.value > .5 ? 0 : Math.sin(Math.min(1, this.bolt) * Math.PI) ** 2 * .30; U.uAmbT.value.add(A.set(.55, .66, .85).multiplyScalar(k * .22)); U.uKeyCol.value.add(A.set(.8, .92, 1.15).multiplyScalar(k * .5)); U.uFlash.value = k; } else U.uFlash.value = 0;
    },
    update(dt) {
      this.bolt = Math.max(0, (this.bolt || 0) - dt * 1.3); this.hour += dt * this.rate; if (this.hour >= 29.75) { this.hour = 17.5; this.cycle++; } this.rain = damp(this.rain, this.rainT, .35, dt); if (Math.abs(this.rain - this.rainT) < .004) this.rain = this.rainT;
      // soaked in seconds, dry again a few minutes after the last shower
      const falling = this.rain > .04; this.wet = damp(this.wet, falling ? 1 : 0, falling ? .22 : .022, dt); if (this.wet < .002) this.wet = 0; this.apply();
    },
    clock() { let h = this.hour % 24, m = Math.floor((h % 1) * 60); h = Math.floor(h); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
  };
}
