/* ============================================================
   5. LANDMARKS - the hand-built places: Accord Basin, the big
   towers, the gardens, the rocket field, the pier, the drive-in
   ============================================================ */
{
  const { City, Geo, ACC, PI, TAU, lerp, CURB, HALF, P } = VC, X = City.special, use = City.use, prop = City.prop, col = City.col, splat = VC.splat;
  const nop = () => { };
  City.pools = []; City.stalls = []; City.parked = [];
  // places worth finding; each hides one keepsake for the rooftop
  City.places = [
    { id: 'home', name: 'Hotel Andromeda', x: 50, z: 130, d: 'lantern' },
    { id: 'accord', name: 'Accord Basin', x: 0, z: 62, y: .15, keep: 'globe', item: 'Snow globe of the Accord', at: [-52, .15, 40] },
    { id: 'crown', name: 'Leviathan Plaza', x: 50, z: -196, keep: 'jar', item: 'Jar of real sunlight', at: [16, .15, -205] },
    { id: 'kettle', name: 'Kettle Row', x: 400, z: 98, keep: 'kettle', item: 'Brass kettle, slightly haunted', at: [350, .15, 32.5] },
    { id: 'starlite', name: 'Starlite Strip', x: -400, z: 105, keep: 'arcade', item: 'Retired arcade cabinet', at: [-411, .15, 88] },
    { id: 'tidewater', name: 'Tidewater Pier', x: -905, z: 150, keep: 'fish', item: 'Clockwork goldfish', at: [-1018, .15, 172] },
    { id: 'gardens', name: 'Atomic Gardens', x: -600, z: -640, keep: 'fern', item: 'Cutting of a glow fern', at: [-600, .4, -655] },
    { id: 'perigee', name: 'Perigee Field', x: 700, z: -720, keep: 'helmet', item: 'Space helmet, one owner', at: [706, .15, -742] },
    { id: 'foundry', name: 'The Foundry', x: 650, z: 650, keep: 'arm', item: 'Spare robot arm (it waves)', at: [610, .15, 612] },
    { id: 'bubble', name: 'Bubble Heights', x: -500, z: 750, keep: 'flamingo', item: 'Chrome lawn flamingo', at: [-489, .15, 712] },
    { id: 'moonlight', name: 'Moonlight Drive-In', x: 500, z: -250, keep: 'popcorn', item: 'Popcorn machine', at: [540, .15, -222] },
    { id: 'light', name: 'Tidewater Light', x: -990, z: 50, keep: 'lens', item: 'Lighthouse lamp', at: [-984, .15, 55] }
  ];
  const disc = (S, x, y, z, r, seg = 32) => S.lathe(x, y, z, [[r, 0], [0, .001]], seg);

  /* ---- Accord Basin: a round pool and two hands, one flesh, one steel ---- */
  X['9,9'] = (i, j, c, K) => {
    const { S, D, G, R } = K; City.pools.push([0, 0, 46, .44]);
    S.c(0xcdbb9a).lathe(0, CURB, 0, [[49, 0], [49, .32], [48.6, .5], [46.2, .5], [46, .2]], 72); S.c(0x5dffe0, .5).torus(0, CURB + .42, 0, 45.9, .05, 72, 4); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, x = Math.cos(a) * 47.6, z = Math.sin(a) * 47.6; col(x, z, 7.6, 7.6, 0, .66, { thin: 1 }); }
    // plinth
    S.c(0xb9a888).lathe(0, .1, 0, [[11, 0], [11, 1.1], [9.4, 1.2], [9.4, 2.3], [7.6, 2.4], [7.6, 3.5], [0, 3.55]], 40); S.c(0xffb060, .45).torus(0, 1.3, 0, 9.6, .07, 40, 4); S.torus(0, 2.5, 0, 7.8, .07, 40, 4); City.colR(0, 0, 11, 0, 1.2); City.colR(0, 0, 7.6, 1, 3.6);
    const arm = (s, hex, gl, robot) => { // s = -1 west, 1 east
      const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([s * lerp(7.4, 1.9, t), 3.4 + 10.6 * t ** .9, 0]); }
      S.c(hex, 0, gl).pipe(pts, [2.1, 2.15, 2.15, 2.05, 1.95, 1.8, 1.62, 1.5, 1.45], 14);
      if (robot) { for (const k of [1, 2.5, 4, 5.5, 7]) { const a = pts[Math.floor(k)], b = pts[Math.ceil(k)], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]; S.c(0x39454c, 0, .8).push().t(q[0], q[1], 0).rz(s * .52).torus(0, 0, 0, 2.08 - k * .07, .2, 22, 5).pop(); S.c(0x5dffe0, .55).push().t(q[0] - s * .16, q[1] + .32, 0).rz(s * .52).torus(0, 0, 0, 2.08 - k * .07, .07, 22, 4).pop(); } }
      else { S.c(0xa2543c).push().t(pts[1][0], pts[1][1], 0).rz(s * .52).lathe(0, -1.2, 0, [[2.45, 0], [2.4, 2.5], [2.1, 2.7]], 18).pop(); S.c(0xffd98a, 0, .8).push().t(pts[2][0], pts[2][1], 0).rz(s * .52).torus(0, .4, 0, 2.3, .16, 18, 5).pop(); }
      S.c(hex, 0, gl).push().t(s * .55, 14.7, s * .75).rz(-s * .1).loft([[-.85, 1.1, -1.5, 1.4, 2.6], [-.55, 1.9, -1.8, 1.7, 3], [.45, 1.9, -1.8, 1.7, 3], [.8, 1.1, -1.5, 1.4, 2.6]], 16).pop();
      for (let k = 0; k < 4; k++) { const y = 15.75 - k * .84; S.pipe([[s * .3, y, s * 1.5], [-s * 1.5, y - .1, s * 1.75], [-s * 2.45, y - .15, s * .9], [-s * 2.5, y - .18, -s * .1]], [.44, .45, .42, .34], 8); if (robot) S.c(0x5dffe0, .5).ball(-s * 1.5, y - .1, s * 1.85, .2, 6, 4).c(hex, 0, gl); }
      S.pipe([[s * 1.5, 15.9, s * .4], [s * .8, 17.2, 0], [-s * .4, 17.3, -s * .5]], [.6, .55, .42], 8);
    };
    arm(-1, 0xc98f66, .25, false); arm(1, 0xb9c8cc, .95, true); splat(0, 0, 26, 0xffc080, 2.6); splat(0, 0, 58, 0x5dffe0, .5); City.lights.push([0, 9, 9, 26, 0xffb878, 3], [0, 8, -9, 24, 0x7ff4ff, 2]);
    City.ribbons.push({ x: 0, z: 0, y: 5.2, r: 11.6, row: 4, hex: 0xffd9a8, h: 1.5 });
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + .1; City.holos.push({ t: 'jet', x: Math.cos(a) * 33, z: Math.sin(a) * 33, y: .5, h: k % 2 ? 6.5 : 4.2, ry: -a }); splat(Math.cos(a) * 33, Math.sin(a) * 33, 9, 0x5dd8ff, 1); }
    // four corner pylons, lamps, trees and seats
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = u * 70, z = v * 70, a = u > 0 ? (v > 0 ? 0 : 3) : (v > 0 ? 7 : 4); S.c(0xd8c8a8).lathe(x, CURB, z, [[2.6, 0], [2.6, 1], [1.2, 1.4], [.6, 17], [0, 18]], 4); S.c(ACC[a], .5); for (let k = 0; k < 6; k++) S.torus(x, 6 + k * 1.9, z, 1.9 - k * .22, .09, 20, 4); K.star(x, 19.5, z, 2.4, a); col(x, z, 4, 4, 0, 16); splat(x, z, 22, ACC[a], 2.4); }
    for (let k = 0; k < 28; k++) { const a = k / 28 * TAU + .11, r = 56; prop(k % 2 ? 'lampA' : 'bench', Math.cos(a) * r, CURB, Math.sin(a) * r, -a - PI / 2 + (k % 2 ? PI : 0), 1, k % 2 ? 0xffd9a0 : [0xd8453a, 0x1f8a86, 0xe8b43a][k % 3]); if (k % 2) splat(Math.cos(a) * r, Math.sin(a) * r, 13, 0xffd9a0, 1.9); }
    for (let k = 0; k < 34; k++) { const a = k / 34 * TAU, r = 78 + (k % 3) * 5; if (Math.abs(Math.cos(a) * r) > 85 || Math.abs(Math.sin(a) * r) > 85) continue; prop('tree', Math.cos(a) * r, CURB, Math.sin(a) * r, a, 1 + (k % 4) * .1, 0xffffff, k / 34); }
    for (const [x, z, ry] of [[62, 30, 0], [-62, -30, 1], [64, -34, 2], [-64, 26, 3]]) { prop('stall', x, CURB, z, ry, 1, [0xff5d4a, 0xffc94d, 0x5dffc3, 0xff5fc4][ry], ry / 4); col(x, z, 2.2, 2.2, 0, 2.4); splat(x, z, 9, 0xffc890, 3); City.spots.push({ x, z, t: 'stall' }); }
    City.spots.push({ x: -40, z: 66, t: 'band' }, { x: 62, z: 8, t: 'chess' }, { x: 24, z: 72, t: 'dance' }, { x: -66, z: -4, t: 'chess' });
  };
  X['10,9'] = X['9,10'] = X['10,10'] = nop;

  /* ---- around the basin ---- */
  X['8,10'] = (i, j, c, K) => { // the Nine Lives building; a cat the size of a church sits on top
    const b = K.B.stream(-150, 50, 70, 70, 54, 15); K.dress({ ...b, W: 0 }, -150, 50, 70, 70, 54, 15, { blade: .3 }); K.word('NINE LIVES', -114.2, 40, 50, PI / 2, 5.4, ACC[7]); K.screen(-115.3, 24, 50, 1, 0, 34, 17, 3); K.screen(-150, 26, 85, 0, 1, 26, 13, 28); City.street(i, j, c, { tree: .3 }); City.holos.push({ t: 'cat', x: -146, y: 55, z: 54, ry: 1.02 });
  };
  X['8,9'] = (i, j, c, K) => { // a stack of records with a dancer on the roof
    const { S, F, R } = K; K.T(-150, -50, 70, 70, 0, 10, 3, 0xb98e62, 1, 9, .8); K.dress({ y: 10 }, -150, -50, 70, 70, 20, 15, { blade: .4 }); let y = 10; for (let k = 0; k < 9; k++) { K.drum(-150, -50, 24, y, y + 4.6, 3, 0xe0c8a0, 1, 0, .7, 32); S.c(0xefe0c4).lathe(-150, y + 4.4, -50, [[24, 0], [28, .3], [28, .9], [24, 1.3]], 36); if (k % 2) K.ring(-150, y + 4.9, -50, 28.1, 1, .5, .14); y += 5.4; } S.c(0xefe0c4).cyl(-150, y - .6, -50, 25, 25, .6, 36); K.spire(-172, -72, 10, 40, 1.6, 0xc9d3d3, 0); K.word('RECORDS', -114, 12.5, -50, PI / 2, 4, ACC[1], { legs: 2 }); City.street(i, j, c); City.holos.push({ t: 'dancer', x: -150, y, z: -50, ry: 1.2 });
  };
  X['11,9'] = (i, j, c, K) => { const b = K.B.stream(150, -50, 70, 70, 26, 15); K.dress({ ...b, W: 0 }, 150, -50, 70, 70, 26, 15, { blade: .4 }); K.word('TORUS', 114, 19, -50, -PI / 2, 5, ACC[7]); K.S.c(0x555b62).cyl(150, 26, -50, 3, 2.2, 9, 12); City.street(i, j, c); City.holos.push({ t: 'donut', x: 150, y: 50, z: -50 }); };
  X['11,10'] = (i, j, c, K) => { for (const p of City.plots(i, j, 2, 2, 6, 6)) { const h = K.R.r(16, 26), b = K.B[K.R.pick(['stream', 'slab'])](p.x, p.z, p.w, p.d, h, p.m); K.dress(b, p.x, p.z, p.w, p.d, h, p.m, { blade: .6, scr: 0 }); } K.word('ARCADE', 118, 27, 80, -PI / 2, 4, ACC[4], { legs: 1.4 }); City.street(i, j, c); };

  /* ---- the big five of the skyline ---- */
  X['9,5'] = (i, j, c, K) => { K.B.ray(-50, -450, 70.8, 70.8, 330, 15); K.dress({ y: 9 }, -50, -450, 70.8, 70.8, 60, 15, { blade: .1 }); for (const [y, r] of [[60, 34], [150, 35], [236, 28]]) City.ribbons.push({ x: -50, z: -450, y, r, row: y === 150 ? 3 : 1, hex: y === 150 ? 0x9dffe6 : 0xffb35c, h: 8 }); City.street(i, j, c); City.holos.push({ t: 'sun', x: -50, y: 424, z: -450 }); };
  X['10,7'] = (i, j, c, K) => { K.B.deco(50, -262, 70.8, 46, 212, 7); K.dress({ y: 12 }, 50, -262, 70.8, 46, 60, 7, { blade: .1 }); K.word('LEVIATHAN', 50, 84, -240.6, 0, 6.6, ACC[4]); City.ribbons.push({ x: 50, z: -262, y: 118, r: 40, row: 0, hex: 0x8fd0ff, h: 8 }); City.street(i, j, c); for (let k = 0; k < 6; k++) { prop('holotree', 22 + k * 11.2, CURB, -219, 0, 1.1, 0xffffff, k / 6); } City.spots.push({ x: 50, z: -224, t: 'yard' }); splat(50, -226, 34, 0x4f9fff, 1.6); };
  X['8,7'] = (i, j, c, K) => { K.B.round(-150, -250, 70.8, 70.8, 138, 15); K.dress({ y: 9 }, -150, -250, 70.8, 70.8, 60, 15, { blade: .2 }); City.ribbons.push({ x: -150, z: -250, y: 46, r: 33, row: 2, hex: 0xff6a5a, h: 7 }); City.street(i, j, c); City.holos.push({ t: 'bottle', x: -150, y: 158, z: -250 }); };
  X['11,6'] = (i, j, c, K) => { K.T(150, -350, 70.8, 70.8, 0, 12, 1, 0x2a5250, 3, 9, .8); K.T(150, -350, 46, 42, 12, 224, 1, 0x24504a, 3, 3, .45); K.S.c(0x24504a, 0, .5).box(150, 224, -350, 30, 8, 26); K.spire(150, -350, 232, 46, 1.6, 0xc9d3d3, 3); K.dress({ y: 12 }, 150, -350, 70.8, 70.8, 60, 15, { blade: .1 }); K.screen(150, 60, -329, 0, 1, 30, 60, 5); K.screen(127, 90, -350, -1, 0, 26, 52, 21); City.street(i, j, c); City.holos.push({ t: 'eye', x: 150, y: 172, z: -318 }); };
  X['7,6'] = (i, j, c, K) => { K.B.pods(-250, -350, 64, 64, 168, 15); K.dress({ y: 7 }, -250, -350, 64, 64, 60, 15, { blade: .2 }); City.street(i, j, c); };
  X['8,8'] = (i, j, c, K) => { K.B.twin(-150, -150, 70, 62, 118, 15); K.dress({ y: 9 }, -150, -150, 70, 62, 60, 15, { blade: .2 }); K.screen(-171, 62, -128.1, 0, 1, 18, 36, 0); K.screen(-129, 62, -128.1, 0, 1, 18, 36, 2); City.street(i, j, c); };
  X['11,8'] = (i, j, c, K) => { K.B.needle(150, -150, 66, 66, 168, 15); K.dress({ y: 5 }, 150, -150, 66, 66, 40, 15, { blade: .1 }); City.street(i, j, c); };
  X['9,8'] = (i, j, c, K) => { K.B.glass(-50, -150, 70, 56, 128, 15); K.dress({ y: 9 }, -50, -150, 70, 56, 60, 15, { blade: .2 }); K.screen(-50, 76, -123.5, 0, 1, 34, 17, 8); City.street(i, j, c); };
  X['10,8'] = (i, j, c, K) => { K.B.deco(50, -150, 62, 62, 142, 15); K.dress({ y: 9 }, 50, -150, 62, 62, 60, 15, { blade: .2 }); K.screen(50, 48, -123.3, 0, 1, 15, 30, 11); City.street(i, j, c); };

  /* ---- home, seen from the street: Hotel Andromeda ---- */
  VC.HOME = { x: 50, z: 130, w: 44, d: 32, y: 48 };
  X['10,11'] = (i, j, c, K) => {
    const H = VC.HOME, { S, D, G, F } = K; K.T(H.x, H.z, H.w, H.d, 0, H.y, 2, 0x9a5a48, 0, 8, .5, { par: 0, roof: 0x4a443f }); S.c(0xc9b48e).box(H.x, 4.4, H.z, H.w + .6, .5, H.d + .6); S.box(H.x, 38, H.z, H.w + .5, .4, H.d + .5); S.box(H.x, H.y - 1.3, H.z, H.w + 1.3, .9, H.d + 1.3);
    for (const s of [-1, 1]) for (const k of [0, 1]) S.c(0xc9b48e).box(H.x + s * H.w / 2, 4.4, H.z + (k ? 1 : -1) * H.d / 2, 1.5, H.y - 4.4, 1.5);
    for (const q of K.faces(H.x, H.z, H.w, H.d, 1)) { K.shops([q[0], q[1], 57, q[1], 0, -1], { awn: 0 }); K.shops([43, q[1], q[2], q[3], 0, -1], { awn: 1 }); }
    // lobby door and canopy
    G.c(0xffffff).panel(50, 1.9, 113.94, 6, 3.4, PI, 4, 17, 5, 1.6, .3); D.c(0x7a1f2a).box(50, 3.9, 111.4, 9, .4, 5.2, true); D.c(0xffd98a, .5, 0, 0, .3); for (let k = 0; k < 16; k++) D.ball(45.7 + k * .575, 4.1, 108.7, .11, 5, 4); D.c(0xd9b46a, 0, .8); for (const s of [-4, 4]) D.cyl(50 + s, CURB, 109.2, .1, .1, 3.8, 8); D.c(0x8a1f2a).box(50, CURB + .001, 111.5, 3.4, .03, 5.4); splat(50, 109, 13, 0xffc890, 3.4); K.word('HOTEL ANDROMEDA', 50, 5.1, 113.4, PI, 1.25, ACC[0]);
    K.blade(27.9, 122, -1, 0, 26, 12, 0); const b1 = K.B.brick(21.2, 130, 12.4, 30, 11, 11); K.dress(b1, 21.2, 130, 12.4, 30, 11, 11, { scr: 0 }); const b2 = K.B.slab(81.4, 130, 7.6, 30, 9, 5); K.dress(b2, 81.4, 130, 7.6, 30, 9, 5, { scr: 0, blade: 0 });
    for (const [x, w, h] of [[26, 22, 21], [50, 22, 26], [74, 21, 18]]) { const b = K.B.brick(x, 169.5, w, 30, h, 2 | (x < 30 ? 8 : 0) | (x > 70 ? 4 : 0)); K.dress(b, x, 169.5, w, 30, h, 2 | (x < 30 ? 8 : 0) | (x > 70 ? 4 : 0), { blade: .6 }); }
    City.street(i, j, c, { tree: .3 });
  };

  /* ---- Atomic Gardens ---- */
  const CX = -600, CZ = -600;
  X['2,2'] = (i, j, c, K) => {
    const { S, D, R } = K, dz = CZ - 40; City.pools.push([-690, -500, 40, .3]); S.c(0x9a9484).lathe(-690, CURB, -500, [[42, 0], [42, .3], [40.6, .34], [40, .05]], 48); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; if (k % 5) prop('fern', -690 + Math.cos(a) * 42.5, CURB, -500 + Math.sin(a) * 42.5, a, R.r(.8, 1.6), 0xffffff, R()); }
    // glass dome
    const r = 60, ico = new THREE.IcosahedronGeometry(r, 3).toNonIndexed().attributes.position.array, seen = new Set(); S.c(0xdfe9e4, 0, .5);
    for (let t = 0; t < ico.length; t += 9) for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) { const p = [ico[t + a], ico[t + a + 1], ico[t + a + 2]], q = [ico[t + b], ico[t + b + 1], ico[t + b + 2]]; if (p[1] < -1 && q[1] < -1) continue; const m = ((p[0] + q[0]) * 5 | 0) + ',' + ((p[1] + q[1]) * 5 | 0) + ',' + ((p[2] + q[2]) * 5 | 0); if (seen.has(m)) continue; seen.add(m); if ((p[1] + q[1]) < 16 && (Math.abs(p[0] + q[0]) < 20)) continue; S.bar([CX + p[0], Math.max(.1, p[1]), dz + p[2]], [CX + q[0], Math.max(.1, q[1]), dz + q[2]], .17, 4); }
    City.holos.push({ t: 'dome', x: CX, y: 0, z: dz, r: r - .4 }); S.c(0xcfd8d2).torus(CX, .4, dz, r, .5, 64, 5); for (let k = 0; k < 44; k++) { const a = k / 44 * TAU; if (Math.abs(Math.cos(a)) < .13) continue; col(CX + Math.cos(a) * r, dz + Math.sin(a) * r, 7, 7, 0, 9, { thin: 1 }); } K.word('ATOMIC GARDENS', CX, 10, dz + r + 2.4, 0, 4, ACC[3], { legs: 9.6 });
    // tower trees with lights in the crowns
    const tower = (x, z, h, a) => { S.c(0x6a4a5a).lathe(x, 0, z, [[2.4, 0], [1.4, h * .2], [1.1, h * .6], [2, h * .84]], 10); for (let k = 0; k < 16; k++) { const q = k / 16 * TAU, c1 = Math.cos(q), s1 = Math.sin(q); S.c(0x7d5a6a).pipe([[x + c1 * 1.4, h * .6, z + s1 * 1.4], [x + c1 * 3, h * .84, z + s1 * 3], [x + c1 * h * .34, h, z + s1 * h * .34]], [.22, .2, .1], 4); S.c(ACC[(a + (k % 3) * 2) % 12], .55, 0, 0, .1 + (k % 5) * .15).ball(x + c1 * h * .34, h, z + s1 * h * .34, .42, 6, 4); } for (let k = 1; k < 4; k++) K.ring(x, h * (.6 + k * .1), z, 1.6 + k * k * .62, a, .5, .09); City.colR(x, z, 1.8, 0, h * .8); splat(x, z, h * .8, ACC[a], 2); };
    tower(-500, -500, 34, 3); tower(-530, -470, 27, 7); tower(-470, -530, 30, 4); tower(-700, -700, 32, 6); tower(-725, -660, 25, 10); tower(-480, -700, 36, 2); tower(CX - 24, dz + 10, 24, 3); tower(CX + 22, dz - 12, 28, 7);
    for (let k = 0; k < 620; k++) { const a = R() * TAU, q = Math.sqrt(R()), near = k % 3 === 0; const x = near ? CX + (R.chance(.5) ? 1 : -1) * R.r(6, 22) : CX + Math.cos(a) * q * 180, z = near ? CZ + R.r(-185, 185) : CZ + Math.sin(a) * q * 180; if (Math.hypot(x + 690, z + 500) < 46 || Math.abs(Math.hypot(x - CX, z - dz) - r) < 5 || Math.abs(x - CX) < 5 || Math.abs(z - CZ - 70) < 5 || Math.abs(Math.abs(x - CX) - 95) < 4 || Math.abs(z - CZ + 60) < 0) continue; const inD = Math.hypot(x - CX, z - dz) < r; prop(inD ? (R.chance(.6) ? 'fern' : 'palm') : R.chance(.75) ? 'tree' : 'fern', x, CURB, z, a, R.r(.9, inD ? 1.9 : 1.6), 0xffffff, R()); if (R.chance(.2)) splat(x, z, 8, R.pick([0x5dffa3, 0x9dffe6, 0xff7ab8, 0xb58cff]), 1.6); }
    // paths
    D.c(0xb8a98a); for (const [x, z, w, d] of [[CX, CZ, 7, 380], [CX, CZ + 70, 380, 6], [CX - 95, CZ, 5, 250], [CX + 95, CZ, 5, 250]]) if (w > d || true) { D.box(x, CURB - .06, z, w, .09, d); const L = Math.max(w, d); for (let u = -L / 2 + 8; u < L / 2; u += 19) { const px = w > d ? x + u : x + w / 2 + .8, pz = w > d ? z + d / 2 + .8 : z + u; if (Math.abs(Math.hypot(px - CX, pz - dz) - r) < 4) continue; prop('mush', px, CURB, pz, 0, 1, R.pick([0x5dffc3, 0xffb0dc, 0xffd98a])); for (let e = 0; e < 5; e++) prop('fern', px + (w > d ? 2 + e * 3 : .4), CURB, pz + (w > d ? .4 : 2 + e * 3), e, R.r(.7, 1.2), 0xffffff, R()); splat(px, pz, 9, 0x9dffd0, 1.9); } }
    for (let k = 0; k < 14; k++) prop('bench', CX + 5.2, CURB, CZ - 20 + k * 14, -PI / 2, 1, 0x1f8a86); City.spots.push({ x: CX - 12, z: CZ + 86, t: 'chess' }, { x: CX + 14, z: CZ + 88, t: 'chess' }, { x: CX + 4, z: dz + 6, t: 'yard' }, { x: -640, z: -470, t: 'band' }, { x: -560, z: -540, t: 'yard' });
    splat(CX, dz, 62, 0x7dffb0, 1.6); City.lights.push([CX, 14, dz, 50, 0x9dffc0, 1.6]);
  };
  for (let j = 2; j < 6; j++) for (let i = 2; i < 6; i++) if (i + j > 4) X[i + ',' + j] = nop;

  /* ---- Perigee Field ---- */
  VC.PAD = { x: 830, z: -850 };
  X['15,0'] = (i, j, c, K) => {
    const { S, D, G, F, R } = K, p = VC.PAD; S.c(0x6d7278).lathe(p.x, CURB, p.z, [[34, 0], [31, 1.6], [0, 1.61]], 8); City.colR(p.x, p.z, 32, 0, 1.75); S.c(0xffc94d, .4).torus(p.x, 1.85, p.z, 26, .14, 48, 4); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; S.c(0xff5d4a, .7, 0, 0, k / 12).ball(p.x + Math.cos(a) * 30, 2, p.z + Math.sin(a) * 30, .4, 8, 5); }
    // gantry
    S.c(0xc8503a); const gx = p.x + 17, gz = p.z; for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) S.bar([gx + a, 1.6, gz + b], [gx + a, 70, gz + b], .4, 4); for (let y = 6; y < 70; y += 7) { for (const [a, b, e, f] of [[-3, -3, 3, -3], [3, -3, 3, 3], [3, 3, -3, 3], [-3, 3, -3, -3]]) { S.bar([gx + a, y, gz + b], [gx + e, y, gz + f], .18, 4); S.bar([gx + a, y, gz + b], [gx + e, y + 7, gz + f], .12, 4); } S.c(0xffd9a0, .5).bx(gx, y + .4, gz - 3.2, .8, .4, .3).c(0xc8503a); } S.box(gx - 7, 44, gz, 10, 1.6, 2.4, true); S.box(gx - 7, 24, gz, 10, 1.6, 2.4, true); S.c(0xff3b30, 1, 0, 0, .1).ball(gx, 71, gz, .8, 8, 5); col(gx, gz, 7, 7, 0, 70); splat(p.x, p.z, 60, 0xffd0a0, 1.6);
    // terminal with a wing of a roof
    const tx = 660, tz = -668; K.T(tx, tz, 96, 34, 0, 9, 1, 0x3a5a66, 4, 9, 1, { par: 0 }); S.c(0xefe6d2); for (let k = 0; k < 14; k++) { const u0 = k / 14, u1 = (k + 1) / 14, h = u => 9.2 + 13 * Math.abs(u - .5) ** 1.6 * 1.7, a = tx - 58 + u0 * 116, b = tx - 58 + u1 * 116; S.c(0xefe6d2).quad([a, h(u0) + .8, tz + 25], [b, h(u1) + .8, tz + 25], [b, h(u1) + .8, tz - 25], [a, h(u0) + .8, tz - 25]).quad([a, h(u0), tz - 25], [b, h(u1), tz - 25], [b, h(u1), tz + 25], [a, h(u0), tz + 25]); S.c(ACC[4], .12).quad([a, h(u0), tz + 25], [b, h(u1), tz + 25], [b, h(u1) + .8, tz + 25], [a, h(u0) + .8, tz + 25]).quad([b, h(u1), tz - 25], [a, h(u0), tz - 25], [a, h(u0) + .8, tz - 25], [b, h(u1) + .8, tz - 25]); } K.word('PERIGEE FIELD', tx, 14, tz + 17.6, 0, 5, ACC[6], { legs: 5 }); splat(tx, tz + 26, 60, 0xcfe8ff, 2.2); K.screen(tx - 30, 5.6, tz - 17.2, 0, -1, 12, 6, 27); K.screen(tx + 30, 5.6, tz - 17.2, 0, -1, 12, 6, 8);
    K.B.needle(560, -770, 34, 34, 62, 0); for (let k = 0; k < 4; k++) { const x = 560 + k * 44, z = -935; S.c([0x8fa6ac, 0xb98e62, 0x7f9a86, 0xa9786a][k]); S.push().t(x, 0, z).loft([[-24, 17, -17, 17, 2], [24, 17, -17, 17, 2]], 28).pop(); S.c(0xffd9a0, .16).box(x, .1, z + 24.05, 25, 11, .1); K.word('ABCD'[k], x, 12.6, z + 24.4, 0, 3, ACC[k * 2]); col(x, z, 32, 48, 0, 13); splat(x, z + 34, 24, 0xffcf90, 2.2); City.map.push([x, z, 34, 48, 16]); }
    for (let k = 0; k < 30; k++) for (const s of [-1, 1]) { S.c(s > 0 ? 0x3fe0ff : 0xffc94d, .5, 0, 0, (k % 10) / 10 + .02).ball(540 + k * 14, .3, -706 + s * 13 - 80, .2, 6, 4); } for (let k = 0; k < 4; k++) City.parked.push([610 + k * 26, .15, -770 + (k % 2) * 6, 1.2 + k, 1, k * .23 + .05]);
    for (const [x, z] of [[520, -620], [600, -625], [720, -625], [800, -640], [880, -640], [960, -700], [960, -820], [960, -920], [700, -900]]) { prop('mast', x, CURB, z, 0, 1, 0xffe2b0); splat(x, z, 40, 0xffe2b0, 1.8); } City.spots.push({ x: 640, z: -634, t: 'yard' }, { x: 690, z: -634, t: 'yard' });
  };
  for (let j = 0; j < 4; j++) for (let i = 15; i < 20; i++) if (i !== 15 || j) X[i + ',' + j] = nop;

  /* ---- Tidewater Pier ---- */
  VC.WHEEL = { x: -962, y: 47, z: 150, r: 40 };
  X['1,8'] = (i, j, c, K) => {
    const { S, D, G, R } = K, W = VC.WHEEL;
    for (const s of [-1, 1]) { S.c(0xf0e6d2, 0, .2); S.bar([W.x + s * 5, 0, W.z - 17], [W.x + s * 3.4, W.y, W.z], .9, 8); S.bar([W.x + s * 5, 0, W.z + 17], [W.x + s * 3.4, W.y, W.z], .9, 8); S.c(ACC[s > 0 ? 0 : 3], .5).bar([W.x + s * 5.9, 0, W.z - 17], [W.x + s * 4.4, W.y, W.z], .12, 4); S.bar([W.x + s * 5.9, 0, W.z + 17], [W.x + s * 4.4, W.y, W.z], .12, 4); } S.c(0xc9d3d3, 0, .8).push().t(W.x, W.y, W.z).rz(PI / 2).cyl(0, -4.6, 0, 1.6, 1.6, 9.2, 14).pop(); col(W.x, W.z - 17, 12, 3, 0, 5); col(W.x, W.z + 17, 12, 3, 0, 5); splat(W.x, W.z, 52, 0xffb0a0, 2.2);
    // hall, lighthouse, booths
    K.T(-852, 150, 34, 84, 0, 11, 3, 0xe6b8c8, 7, 9, .9); K.dress({ y: 11 }, -852, 150, 34, 84, 14, 15, { blade: .3 }); S.c(0xf4e4c8); for (let k = 0; k < 3; k++) S.lathe(-852, 11, 122 + k * 28, [[11, 0], [10, 4], [6.4, 7.4], [1, 9], [.3, 12], [0, 14]], 20); for (let k = 0; k < 3; k++) K.ring(-852, 11.4, 122 + k * 28, 11.2, [7, 4, 2][k], .5); K.word('TIDEWATER', -834.4, 12.4, 150, PI / 2, 6, ACC[4], { legs: 1.2 }); K.word('PIER', -870, 12.4, 150, -PI / 2, 7, ACC[0], { legs: 1.2 });
    const lx = -992, lz = 50; S.c(0xf4ecdc).lathe(lx, 0, lz, [[3.6, 0], [2.3, 22]], 18); S.c(0xd8453a); for (let k = 0; k < 3; k++) S.lathe(lx, 3 + k * 7, lz, [[3.42 - k * .42, 0], [3.24 - k * .42, 3]], 18); S.c(0x2b2f36).lathe(lx, 22, lz, [[3.2, 0], [3.2, .4], [1.6, .42]], 18); S.c(0xffe9b0, .9).cyl(lx, 22.4, lz, 1.3, 1.3, 2.4, 12); S.c(0xd8453a).lathe(lx, 24.8, lz, [[2, 0], [0, 2]], 14); City.colR(lx, lz, 3.4, 0, 24); splat(lx, lz, 22, 0xffe2b0, 2); City.lamp = [lx, 23.6, lz];
    // carousel base; the ponies are elsewhere
    VC.CAROUSEL = { x: -850, z: 40 }; S.c(0xd9b46a).lathe(-850, CURB, 40, [[9.4, 0], [9.4, .5], [0, .51]], 28); City.colR(-850, 40, 2, 0, 6); splat(-850, 40, 24, 0xffc070, 3.2);
    for (let k = 0; k < 9; k++) { const z = -170 + k * 64; if (z > 100 && z < 200 || Math.abs(z - 40) < 20) continue; const cc = [0xff5d4a, 0xffc94d, 0x5dffc3, 0xff5fc4, 0x3fe0ff][k % 5]; prop('stall', -872, CURB, z, PI / 2, 1.1, cc, k / 9); col(-872, z, 2.2, 2.6, 0, 2.6); splat(-872, z, 11, cc, 2.8); City.spots.push({ x: -872, z, t: 'stall' }); }
    for (let z = -190; z < 400; z += 22) { prop('lampA', -897.6, CURB, z, -PI / 2, 1, 0xffc890); splat(-896, z, 14, 0xffc890, 2.2); if ((z + 190) % 44 === 0) prop('bench', -895, CURB, z + 9, PI / 2, 1, 0x1f8a86); prop('lampA', -812, CURB, z + 8, PI / 2, 1, 0xffb0dc); splat(-812, z + 8, 14, 0xffb0dc, 2); }
    for (let x = -900; x > -1010; x -= 18) for (const [z, s] of [[42.6, 1], [57.4, -1], [121, 1], [179, -1], [252.6, 1], [267.4, -1]]) { prop('mush', x, CURB, z, 0, 1.1, 0xffd9a0); splat(x, z, 9, 0xffd9a0, 1.8); }
    S.c(0xe9e1cf); const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3); for (let k = 0; k <= n; k++) D.c(0xe9e1cf).cyl(lerp(x0, x1, k / n), CURB, lerp(z0, z1, k / n), .06, .06, 1, 5); D.c(0xe9e1cf).bar([x0, 1.15, z0], [x1, 1.15, z1], .05, 4); D.bar([x0, .7, z0], [x1, .7, z1], .035, 4); col((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + .2, Math.abs(z1 - z0) + .2, 0, 1.2, { thin: 1 }); };
    for (const [z, d, x1] of [[50, 16, -1000], [150, 60, -1030], [260, 16, -1000]]) { rail(-900, z - d / 2 + .3, x1, z - d / 2 + .3); rail(-900, z + d / 2 - .3, x1, z + d / 2 - .3); rail(x1, z - d / 2 + .3, x1, z + d / 2 - .3); } rail(-899.6, -200, -899.6, 42); rail(-899.6, 58, -899.6, 120); rail(-899.6, 180, -899.6, 252); rail(-899.6, 268, -899.6, 400);
    // a few boats at rest
    for (let k = 0; k < 7; k++) { const x = -935 - (k % 3) * 20, z = -150 + k * 70 + (k === 3 ? 34 : 0); if (Math.abs(z - 150) < 40 || Math.abs(z - 50) < 14 || Math.abs(z - 260) < 14) continue; S.at(x, City.SEA + .1, z, k, g => { g.c([0xd8453a, 0xf0e6d2, 0x1f8a86][k % 3], 0, .4).loft([[-5, .3, 0, 1.4], [-3, 1.5, -.5, 1.3], [1.5, 1.8, -.6, 1.2], [4, 1.2, -.3, 1.4], [5.4, .1, .8, 1.6]], 12); g.c(0xf4ecdc).box(0, 1.1, -1, 1.9, 1.5, 2.6); g.c(0xffd9a0, .35).bx(0, 1.9, .34, 1.5, .5, .06); g.c(k % 2 ? 0xff5d4a : 0x5dffc3, .8, 0, .2).ball(0, 3.1, -1, .16, 6, 4); }); }
    City.spots.push({ x: -884, z: 30, t: 'dance' }, { x: -884, z: 220, t: 'band' }, { x: -1010, z: 135, t: 'yard' }, { x: -905, z: 262, t: 'yard' }); City.holos.push({ t: 'jelly', x: -930, y: 62, z: 330 });
  };
  for (let j = 9; j < 14; j++) X['1,' + j] = nop;

  /* ---- Moonlight Drive-In ---- */
  X['14,6'] = (i, j, c, K) => {
    const { S, D, R } = K; City.cinema = { x: 500, y: 21, z: -379.5, w: 58, h: 29 }; S.c(0x2a2433).box(500, 4, -381, 62, 34, 2); for (const s of [-24, -8, 8, 24]) { S.c(0x4a4452).bar([500 + s, 0, -382], [500 + s, 8, -382], .6, 6); S.bar([500 + s, 0, -390], [500 + s, 28, -382], .4, 6); } col(500, -384, 60, 6, 0, 38); S.c(ACC[7], .5, 0, 0, .3); S.pipe([[469, 38.2, -380], [531, 38.2, -380]], .16, 4); S.pipe([[469, 38.2, -380], [469, 4, -380]], .16, 4); S.pipe([[531, 38.2, -380], [531, 4, -380]], .16, 4); K.word('MOONLIGHT', 500, 39.4, -381, 0, 5.4, ACC[2]); splat(500, -352, 60, 0xb8c0ff, 2.4);
    for (let r = 0; r < 6; r++) for (let k = 0; k < 12; k++) if (R.chance(.8)) { const x = 440 + k * 10.6 + (r % 2) * 4, z = -340 + r * 15; City.parked.push([x, CURB, z, PI + R.r(-.06, .06), 1, R()]); D.c(0x9aa3a8, 0, .5).cyl(x + 3, CURB, z, .05, .05, 1.1, 5); D.c(0xffc94d, .4).bx(x + 3, 1.3, z, .22, .3, .16); }
    K.B.diner(546, -234, 26, 18, 8, 15); splat(546, -224, 20, 0xffd9a8, 3); for (const [x, z] of [[420, -390], [580, -390], [420, -215], [585, -215]]) { prop('mast', x, CURB, z, 0, .8, 0xb8c0ff); splat(x, z, 26, 0xb8c0ff, 1.5); } City.spots.push({ x: 532, z: -216, t: 'yard' }, { x: 470, z: -240, t: 'yard' });
  };
  X['15,6'] = X['14,7'] = X['15,7'] = nop;

  /* ---- beyond the island: bridge, hills and far-off towers ---- */
  City.buildFar = function () {
    const S = new Geo('solid', 8000), R = VC.rng(5); S.c(0x7a6a62);
    for (let k = 0; k < 90; k++) { const a = k / 90 * TAU, r = 2300 + R() * 250, h = 60 + 190 * Math.abs(Math.sin(a * 2.3 + 1)) * R.r(.6, 1), w = 260; S.c(0x1c2a30).lathe(Math.cos(a) * r, -10, Math.sin(a) * r, [[w, 0], [w * .62, h * .5], [w * .22, h * .9], [0, h]], 7); }
    for (let k = 0; k < 60; k++) { const a = R() * TAU, r = 1900 + R() * 260, x = Math.cos(a) * r, z = Math.sin(a) * r, h = R.r(40, 190); S.c(0x26343c).box(x, -6, z, R.r(24, 60), h, R.r(24, 60)); for (let q = 0; q < 6; q++) S.c(R.pick([0xffc890, 0xff8a6a, 0x9dffe6]), .3).bx(x + R.r(-14, 14), R.r(8, h * .9), z + (z > 0 ? -31 : 31), R.r(3, 12), 1.4, .5); S.c(0xff3b30, .8, 0, 0, .1).ball(x, h - 2, z, 1.6, 5, 4); }
    const bz = 50; S.c(0x8f4a3c).box(1720, 11, bz, 1410, 2.4, 20, true); for (const x of [1240, 1620, 2000]) { for (const s of [-1, 1]) { S.c(0xb4604a).box(x, -8, bz + s * 11, 7, 108, 5); S.c(0xffa060, .5).bx(x - 3.8, 60, bz + s * 11, .3, 70, .8); } S.c(0xb4604a).box(x, 64, bz, 6, 5, 22, true); S.box(x, 94, bz, 6, 5, 22, true); S.c(0xff3b30, 1, 0, 0, .1).ball(x, 103, bz, 1.6, 6, 4); }
    for (const s of [-1, 1]) for (const [a, b] of [[1025, 1240], [1240, 1620], [1620, 2000], [2000, 2300]]) { const pts = [], ya = a === 1025 ? 14 : 98, yb = b === 2300 ? 20 : 98; for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push([lerp(a, b, t), lerp(ya, yb, t) - (ya === yb ? 74 : 34) * 4 * t * (1 - t) * (ya === yb ? 1 : .5), bz + s * 11]); } S.c(0xb4604a).pipe(pts, .8, 4); for (const p of pts) { S.c(0xffd9a0, .55).ball(p[0], p[1] + 1, p[2], .9, 5, 4); } }
    for (let x = 1030; x < 2300; x += 30) for (const s of [-1, 1]) S.c(0xffd9a0, .5).ball(x, 18, bz + s * 9, .6, 5, 4);
    return S;
  };
}
