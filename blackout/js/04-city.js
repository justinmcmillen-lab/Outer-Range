/* ============================================================
   4. CITY - street plan, ground, collision, and the kit of
   buildings each district is put together from
   ============================================================ */
{
  const { Geo, rng, hash, lerp, clamp, PI, TAU, ACC, N, P, HALF } = VC;
  const inR = (i, j, a, b, c, d) => i >= a && i <= b && j >= c && j <= d;
  const WATER = { water: true, d: 'bay' };
  const plan = [];
  const City = VC.City = { chunks: [], cols: [], props: {}, steam: [], tubes: [], ribbons: [], holos: [], map: [], lights: [], spots: [], roofs: [], smoke: [], benches: [], vends: [] };

  // district key: name, line for the title card, colour on the map
  City.D = {
    crown: ['The Crown', 'He never sleeps up there', '#ffc94d'], kettle: ['Kettle Row', 'The stalls are still set for dinner', '#ff6f61'], lantern: ['Lanternside', 'One light left, and it is yours', '#ff9a5c'],
    starlite: ['Starlite Strip', 'The crowd never went home', '#ff5fc4'], tidewater: ['Tidewater Pier', 'Mind the boards', '#3fe0ff'], gardens: ['Atomic Gardens', 'Nobody came to stop it growing', '#5dffa3'],
    perigee: ['Perigee Field', 'All departures delayed', '#b58cff'], foundry: ['The Foundry', 'The lines are still running', '#c8895a'], bubble: ['Bubble Heights', 'Quiet. That is the worst part', '#9dffe6'],
    accord: ['Accord Basin', 'Still holding hands', '#ffe0b0'], moonlight: ['Moonlight Drive-In', 'The film stopped at the good bit', '#8f9bff'], midtown: ['Midtown', 'Keep moving', '#8fb7c0'], bay: ['The Bay', 'Cold, deep, and full of phones', '#2b6f86']
  };
  function classify(i, j) {
    if (i < 0 || j < 0 || i >= N || j >= N) return WATER;
    if (inR(i, j, 9, 10, 9, 10)) return { g: 'plaza', d: 'accord' };
    if (inR(i, j, 2, 5, 2, 5)) return { g: 'gardens', d: 'gardens' };
    if (inR(i, j, 15, 19, 0, 3)) return { g: 'port', d: 'perigee' };
    if (inR(i, j, 1, 1, 8, 13)) return { g: 'pier', d: 'tidewater' };
    if (inR(i, j, 0, 0, 7, 14)) return WATER;
    if (inR(i, j, 14, 15, 6, 7)) return { g: 'drive', d: 'moonlight' };
    const x = Math.abs(i - 9.5) / 10.5, z = Math.abs(j - 9.5) / 10.5; if (!(i > 12 && j < 6) && x ** 5 + z ** 5 > .93) return WATER;
    if (inR(i, j, 7, 12, 4, 8)) return { d: 'crown' };
    if (inR(i, j, 12, 15, 9, 12)) return { d: 'kettle' };
    if (inR(i, j, 7, 11, 11, 14)) return { d: 'lantern' };
    if (inR(i, j, 3, 6, 8, 13)) return { d: 'starlite' };
    if (i >= 14 && j >= 14) return { d: 'foundry' };
    if (i <= 8 && j >= 15) return { d: 'bubble' };
    return { d: 'midtown' };
  }
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) plan[(j + 1) * (N + 2) + i + 1] = classify(i, j);
  const cell = City.cell = (i, j) => (i < -1 || j < -1 || i > N || j > N) ? WATER : plan[(j + 1) * (N + 2) + i + 1];
  const same = (a, b) => a.g && a.g === b.g;
  City.at = (x, z) => cell(Math.floor((x + HALF) / P), Math.floor((z + HALF) / P));

  /* ---- ground plan: every 100 m cell is cut at 9, 15, 85 and 91 m into road, pavement and middle ---- */
  const CUT = [0, 9, 15, 85, 91, 100], M = (N + 2) * 5, cls = new Uint8Array(M * M); // 0 water 1 road 2 pavement 3 middle
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
    const c = cell(i, j);
    for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) {
      let k; const dx = a === 0 ? -1 : a === 4 ? 1 : 0, dz = b === 0 ? -1 : b === 4 ? 1 : 0;
      if (!c.water) {
        const l = !dx || same(c, cell(i + dx, j)), m = !dz || same(c, cell(i, j + dz)), n = !dx || !dz || same(c, cell(i + dx, j + dz));
        const shore = c.g === 'pier' || c.g === 'port'; const wl = shore && dx && cell(i + dx, j).water, wm = shore && dz && cell(i, j + dz).water;
        k = (l || wl) && (m || wm) && (n || wl || wm) ? ((a === 1 || a === 3 || b === 1 || b === 3) && !c.g ? 2 : 3) : 1; if (c.g && k === 3 && (a === 1 && !same(c, cell(i - 1, j)) || a === 3 && !same(c, cell(i + 1, j)) || b === 1 && !same(c, cell(i, j - 1)) || b === 3 && !same(c, cell(i, j + 1)))) k = 2;
      } else { // a ring road and promenade round the shore
        k = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = cell(i + u, j + v); if (q.water || q.g === 'pier' || q.g === 'port') continue; const ra = u < 0 ? a : u > 0 ? 4 - a : 0, rb = v < 0 ? b : v > 0 ? 4 - b : 0, r = Math.max(ra, rb); if (r === 0) k = 1; else if (r === 1 && k !== 1) k = 2; }
      }
      cls[((j + 1) * 5 + b) * M + (i + 1) * 5 + a] = k;
    }
  }
  const cutI = v => { const c = Math.floor(v / P), r = v - c * P; return (c + 1) * 5 + (r < 9 ? 0 : r < 15 ? 1 : r < 85 ? 2 : r < 91 ? 3 : 4); };
  const classAt = City.classAt = (x, z) => { const a = cutI(x + HALF), b = cutI(z + HALF); return a < 0 || b < 0 || a >= M || b >= M ? 0 : cls[b * M + a]; };
  City.SEA = -2.4;
  City.ground = (x, z) => { const k = classAt(x, z); return k === 0 ? (City.piers.some(p => Math.abs(x - p[0]) < p[2] / 2 && Math.abs(z - p[1]) < p[3] / 2) ? VC.CURB : City.SEA) : k === 1 ? 0 : VC.CURB; };
  City.piers = [[-945, 50, 110, 16], [-960, 150, 140, 60], [-945, 260, 110, 16]];
  const PAVE = { crown: 0x6f747c, kettle: 0x6b5f5c, lantern: 0x6a6360, starlite: 0x6e6272, foundry: 0x5a5450, bubble: 0x77807a, midtown: 0x656b72, accord: 0x8a8076, gardens: 0x71806f, tidewater: 0x7a6248, perigee: 0x5f656c, moonlight: 0x4c4f58, bay: 0x6a7076 };
  City.buildGround = function () {
    const g = new Geo('solid', 60000), pos = k => (Math.floor(k / 5) - 1) * P - HALF + CUT[k % 5], c5 = VC.CURB;
    for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
      const k = cls[b * M + a]; if (!k) continue; const i = Math.floor(a / 5) - 1, j = Math.floor(b / 5) - 1, c = cell(i, j), x0 = pos(a), x1 = pos(a) + CUT[a % 5 + 1] - CUT[a % 5], z0 = pos(b), z1 = z0 + CUT[b % 5 + 1] - CUT[b % 5], y = k === 1 ? 0 : c5;
      let kind = k === 1 ? 0 : 1, col = PAVE[c.d];
      if (k === 3) { if (c.g === 'plaza') kind = 2; else if (c.g === 'gardens' || c.d === 'bubble') { kind = 3; col = 0x35603c; } else if (c.g === 'pier') { kind = 4; col = 0x8a6644; } else if (c.g === 'port' || c.g === 'drive' || c.d === 'foundry') kind = 6; }
      if (k === 2 && c.g === 'pier') { kind = 4; col = 0x8a6644; }
      g.c(col); g.X[0] = kind; g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
      g.c(0x8c8f94); g.X[0] = 9; const nb = [[1, 0, x1, z1, x1, z0], [-1, 0, x0, z0, x0, z1], [0, 1, x0, z1, x1, z1], [0, -1, x1, z0, x0, z0]];
      for (const [u, v, ax, az, bx, bz] of nb) { const A = a + u, B = b + v, q = A < 0 || B < 0 || A >= M || B >= M ? 0 : cls[B * M + A], yb = q === 0 ? -5 : q === 1 ? 0 : c5; if (yb < y) g.quad([ax, yb, az], [bx, yb, bz], [bx, y, bz], [ax, y, az]); }
    }
    for (const p of City.piers) { g.c(0x8a6644); g.X[0] = 4; const [x, z, w, d] = p, a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2; g.quad([a, c5, f], [b, c5, f], [b, c5, e], [a, c5, e]); g.X[0] = 9; for (const q of [[a, f, b, f], [b, f, b, e], [b, e, a, e], [a, e, a, f]]) g.quad([q[0], -.6, q[1]], [q[2], -.6, q[3]], [q[2], c5, q[3]], [q[0], c5, q[1]]); }
    g.c(0x16323a); g.X[0] = 5; const s = 5200, y = City.SEA; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const w = s / 3; g.quad([(u - .5) * w, y, (v + .5) * w], [(u + .5) * w, y, (v + .5) * w], [(u + .5) * w, y, (v - .5) * w], [(u - .5) * w, y, (v - .5) * w]); }
    return g;
  };

  /* ---- roads, shared by the traffic, the pedestrians and the map ---- */
  const seg = (A, B) => { if (A.water && B.water) return false; if (same(A, B)) return false; const w = A.water ? B : B.water ? A : null; return !(w && (w.g === 'pier' || w.g === 'port')); };
  City.roadH = (a, b) => a >= 0 && a < N && b >= 0 && b <= N && seg(cell(a, b - 1), cell(a, b)); // street along x, from corner a to a+1
  City.roadV = (a, b) => b >= 0 && b < N && a >= 0 && a <= N && seg(cell(a - 1, b), cell(a, b)); // street along z

  /* ---- collision: boxes and drums in a coarse grid ---- */
  const HC = 25, HN = 100, H0 = -HC * HN / 2, hgrid = Array.from({ length: HN * HN }, () => []);
  const put = c => { const f = v => clamp(Math.floor((v - H0) / HC), 0, HN - 1); for (let z = f(c.z0); z <= f(c.z1); z++) for (let x = f(c.x0); x <= f(c.x1); x++) hgrid[z * HN + x].push(c); };
  const col = City.col = (x, z, w, d, y0, y1, o) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, r: 0 }; if (o) Object.assign(c, o); put(c); City.cols.push(c); return c; };
  City.colR = (x, z, r, y0, y1, o) => { const c = col(x, z, r * 2, r * 2, y0, y1, o); c.r = r; c.x = x; c.z = z; return c; };
  City.near = (x, z) => { const a = Math.floor((x - H0) / HC), b = Math.floor((z - H0) / HC); return a < 0 || b < 0 || a >= HN || b >= HN ? [] : hgrid[b * HN + a]; };
  const inside = (c, x, z, m) => c.r ? (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + m) ** 2 : x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m;
  City.floor = (x, z, y, m = .18) => { let g = City.ground(x, z); if (g > y) g = Math.min(g, y + 1); for (const c of City.near(x, z)) if (c.y1 > g && c.y1 <= y && !c.off && inside(c, x, z, m)) g = c.y1; return g; };
  City.push = (p, r, y0, y1) => { // slide a circle out of anything it overlaps; returns true if it touched
    let hit = false;
    for (let it = 0; it < 2; it++) for (const c of City.near(p.x, p.z)) {
      if (c.off || c.y1 <= y0 || c.y0 >= y1) continue;
      if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r; if (d < R) { const k = R / (d || 1); p.x = c.x + (d ? dx * k : R); p.z = c.z + dz * k; hit = true; } continue; }
      const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = true;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
      else { const a = p.x - c.x0, b = c.x1 - p.x, e = p.z - c.z0, f = c.z1 - p.z, m = Math.min(a, b, e, f); if (m === a) p.x = c.x0 - r; else if (m === b) p.x = c.x1 + r; else if (m === e) p.z = c.z0 - r; else p.z = c.z1 + r; }
    }
    return hit;
  };
  City.ray = (ox, oy, oz, dx, dy, dz, max, step = 1.2) => { // how far a camera can pull back before it meets a wall
    for (let t = .4; t < max; t += step) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < City.ground(x, z) + .15) return Math.max(.3, t - step); for (const c of City.near(x, z)) if (!c.off && !c.thin && y > c.y0 && y < c.y1 && inside(c, x, z, .15)) return Math.max(.3, t - step); }
    return max;
  };

  /* ---- chunks: 2 x 2 blocks share a set of meshes ---- */
  let F, S, D, G, R; // facade, solid, near detail, signs, random
  const use = City.use = (i, j) => { const k = (i >> 1) + (j >> 1) * (N >> 1); const c = City.chunks[k] || (City.chunks[k] = { F: new Geo('facade', 2048), S: new Geo('solid', 4096), D: new Geo('solid', 4096), G: new Geo('sign', 512), x: ((i >> 1) + .5) * 2 * P - HALF, z: ((j >> 1) + .5) * 2 * P - HALF }); F = c.F; S = c.S; D = c.D; G = c.G; R = rng(7919 + i * 131 + j * 977); K.F = F; K.S = S; K.D = D; K.G = G; K.R = R; return c; };
  const prop = City.prop = (t, x, y, z, ry = 0, s = 1, hex = 0xffffff, seed = 0) => { (City.props[t] || (City.props[t] = [])).push(x, y, z, ry, s, hex, seed); if (t === 'bench') City.benches.push([x, y, z, ry]); if (t === 'vend') City.vends.push([x, y, z, ry]); };
  const splat = VC.splat;

  // --- one storey-stack of walls with its roof and collider
  function T(x, z, w, d, y0, y1, st, hex, acc, fl = 0, lit = .5, o = {}) {
    F.c(hex).f(st, R() * 250, clamp(lit) * 255, acc + fl * 16); F.walls(x, z, w, d, y0, y1, o.vb ?? y0);
    S.c(o.roof || 0x2a2c33); S.quad([x - w / 2, y1, z + d / 2], [x + w / 2, y1, z + d / 2], [x + w / 2, y1, z - d / 2], [x - w / 2, y1, z - d / 2]);
    if (o.par !== 0) { const h = o.par || .9, t = .35; D.c(hex); D.box(x, y1, z + d / 2 - t / 2, w, h, t); D.box(x, y1, z - d / 2 + t / 2, w, h, t); D.box(x + w / 2 - t / 2, y1, z, t, h, d - t * 2); D.box(x - w / 2 + t / 2, y1, z, t, h, d - t * 2); }
    col(x, z, w, d, y0, y1); if (y0 < 1) { VC.shade(x, z, w, d); City.map.push([x, z, w, d, y1]); } if (y1 > 8 && w > 9 && d > 9) City.roofs.push([x, y1, z, w, d]);
  }
  const drum = (x, z, r, y0, y1, st, hex, acc, fl = 0, lit = .5, seg = 24) => { F.c(hex).f(st, R() * 250, clamp(lit) * 255, acc + fl * 16); F.tower(x, z, r, r, y0, y1, seg); S.c(0x2a2c33).lathe(x, y1, z, [[r, 0], [0, .02]], seg); City.colR(x, z, r, y0, y1); if (y0 < 1) { VC.shade(x, z, r * 1.7, r * 1.7); City.map.push([x, z, r * 2, r * 2, y1, 1]); } };
  const ring = (x, y, z, r, acc, k = .45, t = .17) => S.c(ACC[acc], k).torus(x, y, z, r, t, 22, 3);
  function spire(x, z, y, h, w, hex, acc) {
    S.c(hex, 0, .6).lathe(x, y, z, [[w, 0], [w * .6, h * .12], [w * .3, h * .16], [w * .26, h * .42], [w * .12, h * .46], [w * .07, h * .97], [0, h]], 8);
    for (let k = 0; k < 4; k++) S.c(ACC[acc], .4).torus(x, y + h * (.2 + .13 * k), z, w * (.85 - .17 * k), w * .06 + .06, 11, 3);
    S.c(0xff3b30, .9, 0, 0, .05).ball(x, y + h, z, Math.max(.5, w * .16), 5, 3);
  }
  function junk(x, z, w, d, y, k = 1) { // rooftop clutter
    const n = Math.min(7, Math.floor(w * d / 90 * k) + 1);
    for (let i = 0; i < n; i++) {
      const a = x + R.r(-.36, .36) * w, b = z + R.r(-.36, .36) * d, q = R();
      if (q < .4) { const s = R.r(1.4, 2.8); D.c(0x6d747a).box(a, y, b, s * 1.4, s * .8, s); D.c(0x33383d).lathe(a, y + s * .8, b, [[s * .36, 0], [s * .36, .15], [0, .15]], 10); }
      else if (q < .6) { D.c(0x8d949a, 0, .4).cyl(a, y, b, .3, .3, R.r(1.2, 2.6), 7); D.c(0x5a6066).cyl(a, y + 2, b, .5, .2, .4, 7); }
      else if (q < .74) { const h = R.r(4, 9); D.c(0x9aa3a8, 0, .4).cyl(a, y, b, .09, .05, h, 5); for (let e = 1; e < 4; e++) D.bx(a, y + h * (.4 + e * .16), b, 1.6 - e * .3, .06, .06); D.c(0xff3b30, .8, 0, 0, .1).ball(a, y + h, b, .16, 6, 4); }
      else if (q < .86) { D.c(0xd7dcdc).at(a, y + 1.4, b, R() * TAU, g => g.push().rx(-.8).lathe(0, 0, 0, [[0, 0], [.7, .12], [1.25, .5], [1.2, .52], [.6, .18], [0, .06]], 14).pop()); D.c(0x7d848a).cyl(a, y, b, .1, .1, 1.5, 5); }
      else { D.c(0xffe2a0, .22).box(a, y, b, R.r(2, 4), .5, R.r(2, 3)); }
    }
    if (w > 11 && d > 11 && R.chance(.38 * k)) tank(x + R.r(-.25, .25) * w, z + R.r(-.25, .25) * d, y);
  }
  function tank(x, z, y, s = 1) { // wooden water tower, the skyline's signature
    D.c(0x4a4642); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) D.bar([x + a * 1.5 * s, y, z + b * 1.5 * s], [x + a * 1.2 * s, y + 3 * s, z + b * 1.2 * s], .13 * s, 4);
    D.c(R.pick([0x7a5a42, 0x6a6e72, 0x8a4a3a, 0x4f7a78])).drum(x, y + 3 * s, z, 2 * s, 3.4 * s, 12); D.c(0x5a5550).lathe(x, y + 6.4 * s, z, [[2.2 * s, 0], [0, 1.4 * s]], 12); col(x, z, 3.6 * s, 3.6 * s, y, y + 7 * s);
  }
  // --- signs
  const blade = (x, z, nx, nz, y, h, c) => { const w = h / 4, ax = x + nx * (w / 2 + .35), az = z + nz * (w / 2 + .35), ry = Math.atan2(nx, nz) + PI / 2; D.c(0x24252b); D.at(ax, y, az, ry, g => g.box(0, -h / 2, 0, w + .12, h, .3)); G.c(0xffffff); const s = R(); const tx = Math.sin(ry) * .17, tz = Math.cos(ry) * .17; const br = [1, 5, 9, 13, 17, 21, 25, 29].includes(c) ? .62 : 1.45; G.panel(ax + tx, y, az + tz, w, h, ry, 3, c, 1, br, s); G.panel(ax - tx, y, az - tz, w, h, ry + PI, 3, c, 1, br, s); splat(x + nx * 3, z + nz * 3, 13, BLC[c % 32], 1.9); };
  const BLC = [0xff4d5e, 0xffc94d, 0xff5fc4, 0x5dffc3, 0x3fe0ff, 0x4f8dff, 0xff8a3c, 0xffc94d, 0xff4d5e, 0xff8a3c, 0x9dffe6, 0xff5fc4, 0x3fe0ff, 0xfff0d2, 0xff4d5e, 0x5dffc3, 0xff8a3c, 0xb58cff, 0xff5fc4, 0xffc94d, 0xfff0d2, 0xffe66b, 0x5dffc3, 0xff4d5e, 0x4f8dff, 0xfff0d2, 0x9dffe6, 0xff5fc4, 0xff8a3c, 0x4f8dff, 0x5dffc3, 0xff4d5e];
  const ADC = VC.BRANDS.map((b, i) => [0xb3202c, 0x4f9fd6, 0xffb52e, 0xb32a6b, 0xff7fa8, 0x2fd08a, 0xff8f6b, 0xd79a34, 0xff9d52, 0x6a5fd0, 0xff6a3a, 0x7fd0e0, 0xe08a3a, 0xe8b21f, 0x5fc0c0, 0xff8a3c, 0xe07a90, 0xffc22e, 0x9fb050, 0xb04050, 0xe9e1cf, 0x4f8dff, 0x8f7bff, 0x40b0a0, 0x60c080, 0xff7a5a, 0x334, 0x5a80e0, 0xa050c0, 0xd84030, 0x70b0e0, 0xff6f61][i]);
  const hx = c => typeof c === 'number' ? c : parseInt(c.slice(1).padEnd(6, '0'), 16);
  function screen(x, y, z, nx, nz, w, h, c, bright = 1.55, mode = 2) { // LED wall on a tower
    const ry = Math.atan2(nx, nz), port = h > w ? 1 : 0; S.c(0x15171c); S.at(x + nx * .2, y, z + nz * .2, ry, g => g.box(0, -h / 2 - .4, 0, w + .8, h + .8, .4)); G.c(0xffffff).panel(x + nx * .46, y, z + nz * .46, w, h, ry, port, c, mode, bright, R());
    if (y < 90) splat(x + nx * w * .4, z + nz * w * .4, w * 1.5 + 14, ADC[c], 1.7);
  }
  function hoarding(x, y, z, w, ry, c) { // billboard on legs, both sides lit
    const h = w / 2; S.c(0x3a3d44); const cs = Math.cos(ry), sn = Math.sin(ry); for (const k of [-.36, 0, .36]) S.bar([x + cs * w * k, y, z - sn * w * k], [x + cs * w * k, y + 2.4 + h, z - sn * w * k], .16, 4);
    S.at(x, y + 2.2, z, ry, g => { g.c(0x1b1d23).box(0, 0, 0, w + .6, h + .6, .5); for (let k = -2; k <= 2; k++) g.c(0xffe2b0, .5).box(k * w * .22, -.3, .9, .5, .18, .3); }); G.c(0xffffff); G.panel(x + sn * .3, y + 2.5 + h / 2, z + cs * .3, w, h, ry, 0, c, 2, 1.25, R()); G.panel(x - sn * .3, y + 2.5 + h / 2, z - cs * .3, w, h, ry + PI, 0, (c + 9) % 32, 2, 1.25, R());
  }
  function word(t, x, y, z, ry, h, hex, o = {}) { // big neon lettering with a frame behind it
    S.at(x, y, z, ry, g => { g.c(hex, o.k || .55, 0, o.fl || 0); const w = g.letters(t, h, h * .035, { z: .35, vertical: o.vertical }); if (!o.vertical) { g.c(0x25262c); g.bar([-w / 2 - h * .2, h * .12, 0], [w / 2 + h * .2, h * .12, 0], .09, 4); g.bar([-w / 2 - h * .2, h * .88, 0], [w / 2 + h * .2, h * .88, 0], .09, 4); if (o.legs) for (let k = 0; k <= 4; k++) { const u = lerp(-w / 2, w / 2, k / 4); g.bar([u, -o.legs, 0], [u, h, 0], .11, 4); g.bar([u, -o.legs, -h * .5], [u, h * .8, 0], .08, 4); } } else { const H = t.length * h * 1.27; g.c(0x1c1d24).box(0, -H / 2 - h * .2, -.25, h * 1.1, H + h * .4, .5); } });
  }
  City.sides = { N: 1, S: 2, E: 4, W: 8 };
  const faces = (x, z, w, d, mask) => { const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, o = []; if (mask & 2) o.push([a, f, b, f, 0, 1]); if (mask & 4) o.push([b, f, b, e, 1, 0]); if (mask & 1) o.push([b, e, a, e, 0, -1]); if (mask & 8) o.push([a, e, a, f, -1, 0]); return o; };
  function shops(q, o = {}) { // a run of shopfronts along one wall
    const [ax, az, bx, bz, nx, nz] = q, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / R.r(o.bay || 6.6, (o.bay || 6.6) + 2))), w = L / n, tx = (bx - ax) / L, tz = (bz - az) / L, ry = Math.atan2(nx, nz), y0 = VC.CURB;
    for (let k = 0; k < n; k++) {
      const u = (k + .5) * w, x = ax + tx * u, z = az + tz * u, i = R.chance(.05) ? 30 + R.i(0, 1) : R.i(0, 29), sh = VC.SHOPS[i], sc = sh[5], gl = hx(sh[4]), pw = Math.min(w - .7, 9), W = Math.min(pw, 6.4), sy = 3.62;
      G.c(0xffffff).panel(x + nx * .05, y0 + 1.62, z + nz * .05, pw, 3.1, ry, 4, sc < 12 && R.chance(.4) ? sc + 20 : sc, 5, i > 29 ? .35 : 1.3, R());
      D.c(0x1b1b20); D.at(x + nx * .16, y0 + 3.24, z + nz * .16, ry, g => g.box(0, 0, 0, W + .16, W / 4 + .14, .3)); G.panel(x + nx * .33, y0 + sy - .3 + W / 8, z + nz * .33, W, W / 4, ry, 2, i, R.chance(.16) ? 1 : 0, i > 29 ? .5 : 1.35, R());
      if (i < 30) { splat(x + nx * 3.4, z + nz * 3.4, 8.5, gl, 2.2); splat(x + nx * 2.2, z + nz * 2.2, 5, 0xffd9a8, 1.6); }
      if (R.chance(o.awn ?? .3)) awning(x, z, nx, nz, ry, pw, R.pick([0xd8453a, 0x1f8a86, 0xe8b43a, 0x7a4a9a, 0x3a6fb0]));
      if (o.blade && R.chance(o.blade)) blade(x + tx * w * .5, z + tz * w * .5, nx, nz, R.r(6.4, o.top || 9), R.r(4.4, o.bh || 7.5), R.i(0, 31));
    }
    D.c(0x35383f); for (let k = 0; k <= n; k++) { const x = ax + tx * k * w, z = az + tz * k * w; D.at(x + nx * .1, y0, z + nz * .1, ry, g => g.box(0, 0, 0, .5, 4.3, .3)); }
  }
  function awning(x, z, nx, nz, ry, w, hex) { const n = Math.max(3, Math.round(w / .8)); D.at(x + nx * .1, 3.26, z + nz * .1, ry, g => { for (let k = 0; k < n; k++) { const a = -w / 2 + k * w / n, b = a + w / n; g.c(k % 2 ? 0xf3e6cf : hex); g.quad([a, -.55, 1.5], [b, -.55, 1.5], [b, 0, 0], [a, 0, 0]); g.quad([a, -.82, 1.5], [b, -.82, 1.5], [b, -.55, 1.5], [a, -.55, 1.5]); g.quad([b, -.56, 1.49], [a, -.56, 1.49], [a, -.01, 0], [b, -.01, 0]); } }); }

  /* ---- building recipes. All take x, z, width, depth, height ---- */
  const STONE = [0xd9c9a8, 0xc79a86, 0x6f9a98, 0x8a93a0, 0xb98e62, 0xa9bda6, 0xd6b48c, 0x7f8fae], BRICK = [0x8a4636, 0x9a5a3c, 0x6d4038, 0xa8704a, 0x7a5348, 0x5f6a70, 0x94685c], PASTEL = [0xf0a58c, 0x8fd0c4, 0xf2d18a, 0xe6b8c8, 0xa8c8e0, 0xf4e4c8, 0xc8d89a, 0xe8906a], GLASS = [0x2c4a58, 0x3a3f58, 0x2a5250, 0x50404e, 0x46505a];
  const B = {
    deco(x, z, w, d, h, m) {
      const hex = R.pick(STONE), a = R.i(0, 11), p = R.r(11, 19); T(x, z, w, d, 0, p, 0, hex, a, 9, .6); let y = p, W = w * .84, E = d * .84; const n = R.i(3, 5), wt = [.44, .26, .16, .1, .07].slice(0, n), sm = wt.reduce((q, v) => q + v); S.c(hex).box(x, p, z, w + .8, .6, d + .8);
      for (let k = 0; k < n; k++) { const H = (h - p) * wt[k] / sm; T(x, z, W, E, y, y + H, 0, hex, a, k === n - 1 ? 5 : 4, .5, { par: 0 }); S.c(hex); if (W > 12) for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.box(x + u * W / 2, y, z + v * E / 2, 1.7, H + 2.4, 1.7); y += H; S.box(x, y - .3, z, W + .7, .7, E + .7); W *= .76; E *= .76; }
      for (let k = 0; k < 3; k++) { S.c(hex).box(x, y + k * 2.2, z, W * (.8 - k * .2), 2.2, E * (.8 - k * .2)); } spire(x, z, y + 6.6, h * R.r(.1, .2), Math.max(1, W * .16), 0xb9c4c6, a); return { y: p, acc: a, W: w * .84, E: d * .84, hex };
    },
    glass(x, z, w, d, h, m) {
      const hex = R.pick(GLASS), a = R.i(0, 11), p = R.r(9, 15); T(x, z, w, d, 0, p, 1, hex, a, 9, .75); const W = w * R.r(.62, .8), E = d * R.r(.62, .8), k = R.i(0, 2);
      T(x, z, W, E, p, h, 1, hex, a, 3, R.r(.35, .6)); if (k === 0) { S.c(hex, 0, .5).slab([[-W / 2, 0], [W / 2, 0], [-W / 2, h * .09]], E * .9, 0); shift(S, x, h, z); } else if (k === 1) { T(x, z, W * .6, E * .6, h, h + h * .06, 7, hex, a, 4, .3); spire(x, z, h * 1.06, h * .13, 1.4, 0xb9c4c6, a); } else { S.c(0x99a3a8, 0, .6); for (let i = 0; i < 5; i++) S.box(x - W / 2 + (i + .5) * W / 5, h, z, .5, h * (.03 + .02 * i), E * .8); }
      return { y: p, acc: a, W, E, hex };
    },
    round(x, z, w, d, h, m) {
      const hex = R.pick(STONE.concat(PASTEL)), a = R.i(0, 11), p = R.r(8, 13), r = Math.min(w, d) * .4, st = R.chance(.5) ? 3 : 4; T(x, z, w, d, 0, p, 3, hex, a, 9, .7); let y = p; const H = R.r(15, 26);
      while (y < h) { const e = Math.min(h, y + H); drum(x, z, r, y, e, st, hex, a, 0, .55); S.c(hex).lathe(x, e - .4, z, [[r, 0], [r + 1.5, .3], [r + 1.5, 1.1], [r - .2, 1.4]], 28); ring(x, e + .35, z, r + 1.55, a); y = e; }
      S.c(hex, 0, .3).lathe(x, h + .8, z, [[r * .96, 0], [r * .8, r * .3], [r * .5, r * .52], [r * .2, r * .62], [0, r * .64]], 24); spire(x, z, h + r * .62, h * .16, r * .14, 0xb9c4c6, a); return { y: p, acc: a, W: r * 1.4, E: r * 1.4, hex, round: r };
    },
    needle(x, z, w, d, h, m) { // saucer on a stem
      const hex = 0xdfe3da, a = R.i(0, 11), r = Math.min(w, d) * .5; T(x, z, w, d, 0, 5.4, 1, 0x3a4a50, a, 9, .9, { par: .6 }); F.c(0x9fb0b4).f(7, R() * 250, 60, a); F.tower(x, z, r * .2, r * .12, 5.4, h * .9, 14, 0); City.colR(x, z, r * .18, 5, h * .9);
      S.c(hex, 0, .25); for (let k = 0; k < 3; k++) { const q = k * TAU / 3 + .5, c = Math.cos(q), s = Math.sin(q), pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, R2 = r * lerp(.78, .13, 1 - (1 - t) ** 2.4); pts.push([x + c * R2, 5 + h * .82 * t, z + s * R2]); } S.pipe(pts, 1.1, 6); }
      const sauc = (y, q) => { S.c(hex, 0, .35).lathe(x, y, z, [[q * .14, -q * .16], [q * .62, -q * .06], [q, 0]], 32); F.c(0x40505a).f(1, R() * 250, 240, a); F.tower(x, z, q * .97, q * .93, y, y + 3.4, 32); S.c(hex, 0, .35).lathe(x, y + 3.4, z, [[q * 1.04, 0], [q, .5], [q * .5, q * .16], [q * .16, q * .24], [0, q * .25]], 32); ring(x, y + .1, z, q + .1, a, .6, .24); ring(x, y - q * .07, z, q * .6, a, .35, .16); City.colR(x, z, q, y - 1, y + 4); };
      sauc(h * .9, r * .92); sauc(h * .9 + r * .24 + 5, r * .42); spire(x, z, h * .9 + r * .24 + 8 + r * .1, h * .2, 1.1, 0xc9d3d3, a); return { y: 5.4, acc: a };
    },
    ray(x, z, w, d, h, m) { // rocket-shaped tower with fins
      const hex = R.pick([0xcfd8d4, 0xd9b48a, 0x8fb7b4, 0xc98a7a]), a = R.i(0, 11), r = Math.min(w, d) * .36; T(x, z, w, d, 0, 9, 3, hex, a, 9, .8); const pf = [[.8, 0], [.94, .12], [1, .26], [.97, .42], [.86, .57], [.7, .69], [.52, .79], [.36, .87]]; const y0 = 9, H = h - 9;
      for (let i = 0; i < pf.length - 1; i++) { F.c(hex).f(i % 3 === 1 ? 3 : 4, R() * 250, 140, a + (i ? 0 : 64)); F.tower(x, z, r * pf[i][0], r * pf[i + 1][0], y0 + H * pf[i][1], y0 + H * pf[i + 1][1], 26); if (i) { S.c(hex, 0, .5).torus(x, y0 + H * pf[i][1], z, r * pf[i][0] + .2, .5, 26, 5); if (i % 2) ring(x, y0 + H * pf[i][1] + 1, z, r * pf[i][0] + .5, a); } City.colR(x, z, r * pf[i][0], y0 + H * pf[i][1], y0 + H * pf[i + 1][1]); }
      const t = pf[pf.length - 1]; S.c(hex, 0, .6).lathe(x, y0 + H * t[1], z, [[r * t[0], 0], [r * t[0] * .55, H * .06], [r * .08, H * .1], [r * .05, H * .22], [0, H * .24]], 16); S.c(0xff3b30, .9, 0, 0, .05).ball(x, y0 + H * (t[1] + .24), z, .8, 6, 4);
      for (let k = 0; k < 4; k++) S.at(x, y0, z, k * PI / 2 + PI / 4, g => { g.c(hex, 0, .4).slab([[r * .7, 0], [r * 1.5, 0], [r * 1.35, H * .1], [r * .98, H * .34], [r * .8, H * .34]], 1.1); g.c(ACC[a], .5).pipe([[r * 1.52, 0, 0], [r * 1.38, H * .1, 0], [r * 1.02, H * .34, 0]], .2, 4); }); return { y: 9, acc: a };
    },
    twin(x, z, w, d, h, m) {
      const hex = R.pick(STONE), a = R.i(0, 11), p = R.r(9, 14), W = w * .34, st = R.pick([0, 1, 3]); T(x, z, w, d, 0, p, st, hex, a, 9, .7); for (const s of [-1, 1]) { const H = h * (s < 0 ? 1 : .88); T(x + s * w * .3, z, W, d * .7, p, H, st, hex, a, 7, .5); spire(x + s * w * .3, z, H, h * .1, 1.2, 0xb9c4c6, a); }
      T(x, z, w * .3, d * .28, h * .56, h * .56 + 9, 1, 0x35505a, a, 1, .95, { par: 0 }); S.c(ACC[a], .5).box(x, h * .56 - .3, z, w * .28, .25, d * .3, true); return { y: p, acc: a, W: w * .9, E: d * .7, hex };
    },
    pods(x, z, w, d, h, m) { // plug-in capsule tower
      const a = R.i(0, 11), hex = R.pick([0xe8e0cc, 0x9ac0ba, 0xe0a080]), s = Math.min(w, d); T(x, z, w, d, 0, 7, 3, 0x6a6e74, a, 9, .8); F.c(0x50565c).f(7, 9, 80, a); F.walls(x, z, s * .24, s * .24, 7, h + 5, 0); col(x, z, s * .24, s * .24, 7, h + 5); S.c(0x3a3d44).box(x, h + 5, z, s * .26, 1, s * .26);
      for (let y = 9; y < h; y += 4.3) for (let k = 0; k < 4; k++) { if (R.chance(.12)) continue; const o = R.r(.24, .33) * s, u = R.r(-.06, .06) * s, cx = x + [o, u, -o, u][k], cz = z + [u, o, u, -o][k], pw = k % 2 ? s * .26 : s * .24, pd = k % 2 ? s * .24 : s * .26; F.c(R.chance(.2) ? R.pick(PASTEL) : hex).f(4, R() * 250, 165, a); F.walls(cx, cz, pw, pd, y, y + 3.7); S.c(hex).box(cx, y + 3.7, cz, pw * .96, .15, pd * .96); S.c(0x55595f).quad([cx - pw / 2, y, cz - pd / 2], [cx + pw / 2, y, cz - pd / 2], [cx + pw / 2, y, cz + pd / 2], [cx - pw / 2, y, cz + pd / 2]); }
      col(x, z, s * .8, s * .8, 9, h); spire(x, z, h + 6, h * .16, 1, 0xb9c4c6, a); return { y: 7, acc: a };
    },
    stream(x, z, w, d, h, m) { // rounded corners, ribbon windows
      const hex = R.pick(PASTEL.concat([0xe9dcc4])), a = R.i(0, 11), r = Math.min(w, d) * R.r(.2, .34), st = R.chance(.65) ? 3 : 4, o = VC.roundRect(x, z, w, d, r); F.c(hex).f(st, R() * 250, 140, a + 8 * 16); F.rounded(x, z, w, d, r, 0, h); S.c(0x2a2c33).lid(o, h); col(x, z, w, d, 0, h); VC.shade(x, z, w, d); City.map.push([x, z, w, d, h]); City.roofs.push([x, h, z, w * .8, d * .8]);
      const band = (y, k, c, t, e) => { const q = VC.roundRect(x, z, w + e, d + e, r + e / 2); S.c(c, k); for (let i = 0; i < q.length; i++) { const A = q[i], C = q[(i + 1) % q.length]; S.quad([A[0], y, A[1]], [C[0], y, C[1]], [C[0], y + t, C[1]], [A[0], y + t, A[1]]); } S.lid(q, y + t); }; band(4.5, 0, hex, .8, 1.6); band(4.8, .4, ACC[a], .22, 1.75); band(h - .2, 0, hex, 1.3, .9); band(h + .3, .45, ACC[a], .25, 1.05);
      if (R.chance(.6)) { const q = Math.min(3.2, h * .1); T(x, z, w * .3, d * .3, h, h + q * 2, 7, hex, a, 0, .4, { par: 0 }); for (const s of [-1, 0, 1]) S.c(hex).box(x + s * w * .08, h + q * 2, z, .7, q * (s ? 1.6 : 2.6), d * .22); } junk(x, z, w * .6, d * .6, h, .7); return { y: 4.4, acc: a, W: w, E: d, hex };
    },
    brick(x, z, w, d, h, m) {
      const hex = R.pick(BRICK), a = R.i(0, 11); T(x, z, w, d, 0, h, 2, hex, a, 8, R.r(.35, .62)); S.c(0xb7a68a).box(x, h - 1.1, z, w + 1, .8, d + 1); S.c(0xb7a68a).box(x, 4.35, z, w + .5, .4, d + .5); junk(x, z, w, d, h, 1.2);
      for (const q of faces(x, z, w, d, m)) if (R.chance(.55) && h > 13) { const L = Math.hypot(q[2] - q[0], q[3] - q[1]), u = R.r(.25, .75), ex = lerp(q[0], q[2], u), ez = lerp(q[1], q[3], u), ry = Math.atan2(q[4], q[5]); D.c(0x2f3236); D.at(ex, 0, ez, ry, g => { let f = 0; for (let y = 5.2; y < h - 2; y += 3.3, f++) { g.bx(0, y, .8, 4.4, .1, 1.4); g.bx(0, y + .95, 1.48, 4.4, .06, .06); g.bx(-2.2, y + .5, 1.48, .06, 1, .06); g.bx(2.2, y + .5, 1.48, .06, 1, .06); g.bar([f % 2 ? -1.7 : 1.7, y, .8], [f % 2 ? 1.7 : -1.7, y + 3.3, .8], .09, 4); } }); }
      return { y: 4.4, acc: a, W: w, E: d, hex };
    },
    slab(x, z, w, d, h, m) { const hex = R.pick(STONE.concat(PASTEL)), a = R.i(0, 11), st = R.pick([0, 3, 4, 1]); T(x, z, w, d, 0, h, st, hex, a, 9 | (R.chance(.35) ? 2 : 0), R.r(.4, .65)); S.c(hex).box(x, h - .2, z, w + .9, .6, d + .9); if (h > 18 && R.chance(.6)) { const q = h * R.r(.12, .22); T(x, z, w * .66, d * .66, h, h + q, st, hex, a, 5, .5); junk(x, z, w * .6, d * .6, h + q); } else junk(x, z, w, d, h); return { y: 4.4, acc: a, W: w, E: d, hex }; },
    diner(x, z, w, d, h, m) { // swooping roof, big glass, starburst
      const a = R.i(0, 11), hex = R.pick(PASTEL); T(x, z, w * .84, d * .84, 0, 4.4, 1, 0x35505a, a, 1, 1, { par: 0 }); S.c(hex); const n = 10, rise = t => 4.4 + 4.2 * Math.abs(t - .35) ** 1.5 * 1.6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = x - w * .55 + w * 1.1 * t0, x1 = x - w * .55 + w * 1.1 * t1, y0 = rise(t0), y1 = rise(t1), e = d * .52; S.quad([x0, y0 + .4, z + e], [x1, y1 + .4, z + e], [x1, y1 + .4, z - e], [x0, y0 + .4, z - e]); S.quad([x0, y0, z - e], [x1, y1, z - e], [x1, y1, z + e], [x0, y0, z + e]); S.c(ACC[a], .5); for (const s of [1, -1]) S.quad(s > 0 ? [x0, y0, z + e] : [x1, y1, z - e], s > 0 ? [x1, y1, z + e] : [x0, y0, z - e], s > 0 ? [x1, y1 + .4, z + e] : [x0, y0 + .4, z - e], s > 0 ? [x0, y0 + .4, z + e] : [x1, y1 + .4, z - e]); S.c(hex); }
      const px = x - w * .38, pz = z + d * .4; S.c(0xc9cfd0, 0, .5).cyl(px, 0, pz, .35, .25, 17, 6); star(px, 17, pz, 2.6, a); word(R.pick(['DINER', 'EATS', 'SHAKES', 'PIE', 'GRILL']), px + 3.4, 10.6, pz, 0, 2.4, ACC[(a + 3) % 12]); for (const q of faces(x, z, w * .84, d * .84, m)) splat((q[0] + q[2]) / 2 + q[4] * 4, (q[1] + q[3]) / 2 + q[5] * 4, 16, 0xffdca8, 3); return { y: 4.4, acc: a };
    },
    shed(x, z, w, d, h, m) { // sawtooth factory
      const hex = R.pick([0x7a5a4a, 0x5f6a6c, 0x8a6a4a, 0x4f5a62]), a = R.i(0, 11); T(x, z, w, d, 0, h, 5, hex, a, 8, .5, { par: 0 }); const n = Math.max(2, Math.round(w / 9)); for (let i = 0; i < n; i++) { const x0 = x - w / 2 + i * w / n, x1 = x0 + w / n; S.c(hex).quad([x0, h, z + d / 2], [x1, h, z + d / 2], [x1, h + 3.6, z + d / 2], [x1, h + 3.6, z + d / 2]); S.quad([x1, h, z - d / 2], [x0, h, z - d / 2], [x0, h, z - d / 2], [x1, h + 3.6, z - d / 2]); S.c(0x4b4f55).quad([x0, h, z + d / 2], [x1, h + 3.6, z + d / 2], [x1, h + 3.6, z - d / 2], [x0, h, z - d / 2]); S.c(0xffb060, .045).quad([x1, h, z + d / 2], [x1, h, z - d / 2], [x1, h + 3.6, z - d / 2], [x1, h + 3.6, z + d / 2]); } return { y: h, acc: a, W: w, E: d, hex };
    }
  };
  function star(x, y, z, s, a) { for (let k = 0; k < 7; k++) { const u = k * PI / 7, v = (k * 2.4) % PI, c = [Math.cos(u) * Math.cos(v) * s, Math.sin(u) * s, Math.cos(u) * Math.sin(v) * s]; S.c(ACC[(a + k) % 12], .55, 0, 0, .3 + k * .1).bar([x - c[0], y - c[1], z - c[2]], [x + c[0], y + c[1], z + c[2]], .06, 4); for (const g of [1, -1]) S.ball(x + c[0] * g, y + c[1] * g, z + c[2] * g, .22, 5, 3); } }
  const shift = (g, x, y, z) => { /* the last slab was built at the origin: move it */ const n = g._last ?? 0; for (let i = n; i < g.nv; i++) { g.pos[i * 3] += x; g.pos[i * 3 + 1] += y; g.pos[i * 3 + 2] += z; } };
  { const s0 = Geo.prototype.slab; Geo.prototype.slab = function (...a) { this._last = this.nv; return s0.apply(this, a); }; }

  // things that hang on a finished tower
  function dress(b, x, z, w, d, h, m, o = {}) {
    if (!b) return; const f = faces(x, z, w, d, m); for (const q of f) shops(q, { blade: o.blade ?? .3, top: Math.min(12, h * .5), bh: Math.min(9, h * .4), awn: o.awn });
    if (b.W && !b.round) for (const q of faces(x, z, b.W, b.E, m)) { const L = Math.hypot(q[2] - q[0], q[3] - q[1]), cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2; if (L > 15 && h > 34 && R.chance(o.scr ?? .4)) { const port = R.chance(.65), W = port ? Math.min(L * .55, 16) : Math.min(L * .8, 26), H = port ? W * 2 : W / 2, y = Math.min(h * .55, b.y + H / 2 + R.r(4, 26)); if (y + H / 2 < h * .75) screen(cx, y, cz, q[4], q[5], W, H, R.i(0, 31)); } }
  }
  const K = City.K = { T, drum, ring, spire, junk, tank, blade, screen, hoarding, word, shops, faces, awning, star, B, dress, prop, splat, col, ADC, STONE, BRICK, PASTEL };

  /* ---- lamps, trees, benches and signals along one block's pavements ---- */
  function street(i, j, c, o = {}) {
    const x0 = i * P - HALF, z0 = j * P - HALF, S4 = [[0, 1, City.roadV(i, j)], [0, -1, City.roadV(i + 1, j)], [1, 1, City.roadH(i, j)], [1, -1, City.roadH(i, j + 1)]], warm = { kettle: 0xffa860, lantern: 0xffc07a, crown: 0xcfe6ff, starlite: 0xffb0dc, foundry: 0xffb060, bubble: 0xb8ffe6, midtown: 0xffd9a0 }[c.d] || 0xffd9a0, lamp = c.d === 'crown' || c.d === 'midtown' ? 'lampB' : 'lampA';
    S4.forEach(([ax, s, ok], n) => {
      if (!ok) return; const e = s > 0 ? 9.9 : 90.1, inw = s > 0 ? 1 : -1, ry = ax ? (s > 0 ? PI : 0) : (s > 0 ? -PI / 2 : PI / 2), at = u => ax ? [x0 + u, z0 + e] : [x0 + e, z0 + u];
      for (const u of [22, 50, 78]) { const [x, z] = at(u); prop(lamp, x, VC.CURB, z, ry, 1, warm); splat(x + (ax ? 0 : -inw * .8), z + (ax ? -inw * .8 : 0), 14, warm, 1.7); }
      for (const u of [29, 36, 43, 57, 64, 71]) { const [x, z] = at(u), q = R(), t = o.tree ?? .3; if (q < t) prop(c.d === 'bubble' ? 'palm' : c.d === 'crown' ? 'holotree' : 'tree', x + (ax ? 0 : inw * .7), VC.CURB, z + (ax ? inw * .7 : 0), R() * TAU, R.r(.8, 1.2), 0xffffff, R()); else if (q < t + .1) prop('bin', x, VC.CURB, z, ry); else if (q < t + .2) prop('bench', x + (ax ? 0 : inw * .6), VC.CURB, z + (ax ? inw * .6 : 0), ry + PI, 1, R.pick([0xd8453a, 0x1f8a86, 0xe8b43a])); else if (q < t + .25) prop('bike', x, VC.CURB, z, ry + R.r(-.3, .3), 1, R.pick([0xff5d4a, 0x5dffc3, 0xffc94d, 0x4f8dff, 0xf4e4c8])); else if (q < t + .29) prop('mail', x, VC.CURB, z, ry); }
      if (R.chance(.5)) { const u = R.r(32, 68), [x, z] = at(u), q = 3.6; const vx = x + (ax ? 0 : inw * q), vz = z + (ax ? inw * q : 0), cc = R.pick([0xff5d4a, 0x3fe0ff, 0x5dffc3, 0xffc94d]); prop('vend', vx, VC.CURB, vz, ry, 1, cc, R()); col(vx, vz, 1.1, 1.1, 0, 2); splat(vx - (ax ? 0 : inw * 1.2), vz - (ax ? inw * 1.2 : 0), 4.5, cc, 2.4); }
      if (R.chance(o.kiosk ?? .3)) { const u = R.r(26, 74), [x, z] = at(u); City.holos.push({ t: 'panel', x: x + (ax ? 0 : inw * 1.6), z: z + (ax ? inw * 1.6 : 0), y: VC.CURB, ry: ry, c: R.i(0, 31), s: R.r(.9, 1.25) }); }
    });
    // signals on the corners where two streets meet
    for (const [a, b, sx, sz] of [[i, j, 1, 1], [i + 1, j, -1, 1], [i, j + 1, 1, -1], [i + 1, j + 1, -1, -1]]) if ((City.roadH(a, b) || City.roadH(a - 1, b)) && (City.roadV(a, b) || City.roadV(a, b - 1))) { const x = a * P - HALF + sx * 9.7, z = b * P - HALF + sz * 9.7; prop('signal', x, VC.CURB, z, sx > 0 ? (sz > 0 ? PI : -PI / 2) : (sz > 0 ? PI / 2 : 0), 1, 0xffffff, (sx * sz > 0) ? 0 : 1); }
    if (R.chance(.5)) City.steam.push([x0 + R.r(20, 80), 0, z0 + R.r(-6, 6)]); if (R.chance(.4)) City.steam.push([x0 + R.r(-6, 6), 0, z0 + R.r(20, 80)]);
  }
  City.street = street;
  // cut the middle of a block into plots; the mask says which sides face a street
  const plots = (i, j, nx, nz, gx = 0, gz = 0, jit = 0) => { const a = i * P - HALF + 14.6, b = j * P - HALF + 14.6, L = 70.8, o = [], cx = [0], cz = [0]; for (let k = 1; k < nx; k++) cx.push((k + R.r(-jit, jit)) / nx); cx.push(1); for (let k = 1; k < nz; k++) cz.push((k + R.r(-jit, jit)) / nz); cz.push(1); for (let v = 0; v < nz; v++) for (let u = 0; u < nx; u++) { const x0 = a + cx[u] * L + (u ? gx / 2 : 0), x1 = a + cx[u + 1] * L - (u < nx - 1 ? gx / 2 : 0), z0 = b + cz[v] * L + (v ? gz / 2 : 0), z1 = b + cz[v + 1] * L - (v < nz - 1 ? gz / 2 : 0); o.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, m: (v ? 0 : 1) | (v === nz - 1 ? 2 : 0) | (u === nx - 1 ? 4 : 0) | (u ? 0 : 8) }); } return o; };
  City.plots = plots;

  const DIST = {
    crown(i, j) {
      const dx = i - 9.5, dz = j - 6, q = Math.hypot(dx * .8, dz), H = lerp(250, 105, clamp(q / 3.4)); const one = R.chance(.45); const ps = one ? plots(i, j, 1, 1) : R.chance(.5) ? plots(i, j, 2, 1, 7) : plots(i, j, 1, 2, 0, 7);
      for (const p of ps) { const h = H * R.r(.62, 1.12), k = one ? R.pick(['deco', 'glass', 'round', 'ray', 'twin']) : R.pick(['deco', 'glass', 'glass', 'round', 'pods', 'needle', 'deco']); const b = B[k](p.x, p.z, p.w, p.d, h, p.m); dress(b, p.x, p.z, p.w, p.d, h, p.m, { blade: .1, scr: .75, awn: .05 }); if (R.chance(.35)) City.ribbons.push({ x: p.x, z: p.z, y: h * R.r(.3, .5), r: Math.max(p.w, p.d) * .62, row: R.i(0, 6), hex: ACC[R.i(0, 11)], h: 6 }); }
      street(i, j, cell(i, j), { tree: .35, kiosk: .7 });
    },
    midtown(i, j) {
      const nr = Math.hypot(i - 9.5, j - 7.5), H = lerp(96, 34, clamp((nr - 3) / 6.5)); const ps = R.chance(.3) ? plots(i, j, 2, 1, 5) : R.chance(.5) ? plots(i, j, 2, 2, 5, 5, .12) : plots(i, j, 3, 2, 3, 5, .1);
      for (const p of ps) { let h = H * R.r(.5, 1.25); if (j > 10 && i < 10) h = Math.min(h, 38); const k = h > 60 ? R.pick(['deco', 'glass', 'round', 'pods', 'ray']) : R.pick(['slab', 'stream', 'brick', 'slab', 'glass', 'stream']); const b = B[p.w < 16 || p.d < 16 ? 'slab' : k](p.x, p.z, p.w, p.d, Math.max(h, 14), p.m); dress(b, p.x, p.z, p.w, p.d, h, p.m, { blade: .3, scr: .35 }); if (h < 45 && R.chance(.3)) hoarding(p.x, Math.max(h, 14) + (b && b.W ? 0 : 0), p.z + p.d * .3, Math.min(16, p.w * .8), R.pick([0, PI / 2, .5]), R.i(0, 31)); }
      street(i, j, cell(i, j));
    },
    lantern(i, j) {
      const ps = R.chance(.5) ? plots(i, j, 3, 2, 2.6, 6, .14) : plots(i, j, 3, 3, 2.6, 4, .1);
      for (const p of ps) { if (!p.m) { yard(p); continue; } let h = R.r(13, 36); if (j <= 12 && i <= 9) h = Math.min(h, 30); const b = B[R.pick(['brick', 'brick', 'brick', 'stream', 'slab'])](p.x, p.z, p.w, p.d, h, p.m); dress(b, p.x, p.z, p.w, p.d, h, p.m, { blade: .5, scr: 0, awn: .5 }); if (R.chance(.16)) hoarding(p.x, h, p.z, Math.min(13, p.w * .8), R.pick([0, PI / 2]), R.i(0, 31)); }
      strings(i, j, .7); street(i, j, cell(i, j), { tree: .42, kiosk: .2 });
    },
    kettle(i, j) { // tight lanes with stalls down the middle
      const ps = plots(i, j, 4, 4, 5.4, 5.4, .06);
      for (const p of ps) { const h = R.r(8, 24), b = B[R.pick(['brick', 'slab', 'stream', 'brick'])](p.x, p.z, p.w, p.d, h, 15); for (const q of faces(p.x, p.z, p.w, p.d, 15)) shops(q, { bay: 5.4, blade: .6, top: Math.max(6.5, h * .6), bh: Math.min(6.5, h * .5), awn: .5 }); if (R.chance(.3)) hoarding(p.x, h, p.z, 10, R.pick([0, PI / 2, PI / 4]), R.i(0, 31)); }
      const x0 = i * P - HALF + 14.6, z0 = j * P - HALF + 14.6; for (let k = 1; k < 4; k++) for (let u = 6; u < 68; u += R.r(8, 13)) { const a = x0 + k * 17.7 + R.r(-.4, .4), b = z0 + u; if (Math.abs((u % 17.7) - 0) < 3 || Math.abs((u % 17.7) - 17.7) < 3) continue; const c = R.pick([0xff5d4a, 0xffc94d, 0x5dffc3, 0xff8a3c, 0xff5fc4]); prop('stall', a, VC.CURB, b, R.pick([PI / 2, -PI / 2]), .8, c, R()); col(a, b, 1.4, 1.8, 0, 2.4); splat(a, b, 7, c, 2.2); splat(a, b, 5, 0xffd0a0, 2.4); City.spots.push({ x: a, z: b, t: 'stall' }); }
      strings(i, j, 1); street(i, j, cell(i, j), { tree: .1, kiosk: .3 });
    },
    starlite(i, j) {
      const ps = R.chance(.6) ? plots(i, j, 2, 2, 6, 6) : plots(i, j, 2, 1, 8);
      for (const p of ps) { const q = R(), h = R.r(14, 40); let b; if (q < .32) b = theatre(p); else if (q < .5) b = B.diner(p.x, p.z, p.w, p.d, 8, p.m); else { b = B[R.pick(['stream', 'slab', 'round', 'stream'])](p.x, p.z, p.w, p.d, h, p.m); dress(b, p.x, p.z, p.w, p.d, h, p.m, { blade: .55, scr: .6 }); if (R.chance(.5)) { const t = R.pick(['BINGO', 'DANCE', 'LUCKY', 'ROBOTS', 'GEARS & BEERS', 'JAZZ', 'ARCADE', 'BOWL', 'PALACE', 'ORBIT']); word(t, p.x, h + 1.4 + (b.round ? 8 : 0), p.z + (p.m & 2 ? p.d * .3 : -p.d * .3), p.m & 2 ? 0 : PI, Math.min(5, p.w * 1.1 / t.length), ACC[R.i(0, 11)], { legs: 1.6 }); } } }
      street(i, j, cell(i, j), { tree: .15, kiosk: .6 });
    },
    foundry(i, j) {
      const ps = R.chance(.5) ? plots(i, j, 2, 1, 9) : plots(i, j, 2, 2, 8, 8);
      for (const p of ps) { const q = R(); if (q < .55) { const h = R.r(9, 16); B.shed(p.x, p.z, p.w, p.d, h, p.m); if (R.chance(.6)) stack(p.x + p.w * .3, p.z - p.d * .3, h, R.r(26, 58)); if (R.chance(.3)) hoarding(p.x, h + 3.6, p.z, 14, R.pick([0, PI / 2]), R.i(0, 31)); } else if (q < .75) tanks(p); else if (q < .88) cooling(p.x, p.z, Math.min(p.w, p.d) * .42); else { const b = B.brick(p.x, p.z, p.w, p.d, R.r(14, 24), p.m); dress(b, p.x, p.z, p.w, p.d, 18, p.m, { blade: .2, scr: 0 }); } }
      if (R.chance(.7)) { const x = i * P - HALF + 50, z = j * P - HALF + 50, y = R.r(8, 12); S.c(0x8a5a3c, 0, .3).pipe([[x - 32, y, z + 2], [x - 6, y, z + 2], [x - 2, y + 3, z + 2], [x + 32, y + 3, z + 2]], .7, 8); S.c(0x4f7a78, 0, .3).pipe([[x + 1.5, y - 1, z - 32], [x + 1.5, y - 1, z + 32]], .5, 8); }
      street(i, j, cell(i, j), { tree: 0, kiosk: .08 });
    },
    bubble(i, j) { for (const p of plots(i, j, 3, 2, 4, 14)) if (R.chance(.92)) house(p); street(i, j, cell(i, j), { tree: .6, kiosk: .06 }); }
  };
  function yard(p) { prop('tree', p.x, VC.CURB, p.z, 0, 1.4, 0xffffff, R()); prop('bench', p.x + 3, VC.CURB, p.z + 1, R() * TAU, 1, 0xd8453a); splat(p.x, p.z, 11, 0xffc07a, 2); City.spots.push({ x: p.x, z: p.z + 3, t: 'yard' }); }
  function strings(i, j, k) { // lanterns slung across the street
    const x0 = i * P - HALF, z0 = j * P - HALF; for (const [ax, ok, o] of [[0, City.roadV(i, j), 0], [1, City.roadH(i, j), 0]]) if (ok) for (let u = 24; u < 80; u += 14) { if (!R.chance(k)) continue; const y = R.r(8.5, 11), c = R.pick([0xffb060, 0xff7a5a, 0xffd98a, 0x9dffe6]), pts = []; for (let n = 0; n <= 8; n++) { const t = n / 8, v = lerp(-14.4, 14.4, t), yy = y - 1.6 * Math.sin(t * PI), px = ax ? x0 + u : x0 + v, pz = ax ? z0 + v : z0 + u; pts.push([px, yy, pz]); if (n && n < 8) { D.c(c, .34).ball(px, yy - .42, pz, .3, 6, 5, .85); } } D.c(0x22242a).pipe(pts, .025, 3); splat(ax ? x0 + u : x0, ax ? z0 : z0 + u, 13, c, 1.1); }
  }
  function theatre(p) {
    const f = p.m & 8 ? [-1, 0] : p.m & 4 ? [1, 0] : p.m & 2 ? [0, 1] : [0, -1], h = R.r(15, 22), hex = R.pick(PASTEL), a = R.i(0, 11); T(p.x, p.z, p.w, p.d, 0, h, 6, hex, a, 9, .2); const ry = Math.atan2(f[0], f[1]), fw = f[0] ? p.d : p.w, dp = (f[0] ? p.w : p.d) / 2, X = p.x + f[0] * dp, Z = p.z + f[1] * dp;
    S.at(X, 0, Z, ry, g => { g.c(0x1a1218).box(0, 4.6, 2.2, fw * .74, 2.6, 4.4, true); g.c(ACC[a], .5, 0, 0, .2).box(0, 7.15, 2.3, fw * .75, .22, 4.6); g.c(0xffd9a0, .5, 0, 0, .55); for (let k = 0; k < 14; k++) g.ball(-fw * .34 + k * fw * .68 / 13, 4.55, 3.6, .14, 5, 4); g.c(hex); for (let k = 0; k < 5; k++) g.box(0, 7.4, .5, 7.4 - k * 1.3, h * .42 + k * 2.2, 1.6 - k * .22); g.c(ACC[(a + 4) % 12], .5); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.bar([s * (3.75 - k * .65), 7.4, 1.4 - k * .1], [s * (3.75 - k * .65), 7.4 + h * .42 + k * 2.2, 1.4 - k * .1], .1, 4); });
    G.c(0xffffff); const br = R.i(0, 31); G.panel(X + f[0] * 4.45, 5.9, Z + f[1] * 4.45, 5, 2.4, ry, 0, br, 4, 1.7); word(R.pick(['PALACE', 'ORBIT', 'BIJOU', 'LYRIC', 'COSMO', 'EMPIRE']), X + f[0] * 1.6, h * .72 + 7.5, Z + f[1] * 1.6, ry, 2.3, ACC[(a + 7) % 12], { vertical: true }); shops([X + (f[1] ? -f[1] * fw / 2 * .98 : 0), Z + (f[0] ? f[0] * fw / 2 * .98 : 0), X + (f[1] ? f[1] * fw / 2 * .98 : 0), Z - (f[0] ? f[0] * fw / 2 * .98 : 0), f[0], f[1]], { bay: 7, awn: 0 }); for (const q of faces(p.x, p.z, p.w, p.d, p.m)) { if (q[4] === f[0] && q[5] === f[1]) continue; const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.max(2, Math.floor(L / 6.4)), r2 = Math.atan2(q[4], q[5]); for (let k = 0; k < n; k++) { const u = (k + .5) / n, ex = lerp(q[0], q[2], u), ez = lerp(q[1], q[3], u); D.c(0xd9b46a, 0, .7); D.at(ex + q[4] * .1, .9, ez + q[5] * .1, r2, g => g.box(0, 0, 0, 2.7, 5.1, .2)); G.c(0xffffff).panel(ex + q[4] * .23, 3.45, ez + q[5] * .23, 2.4, 4.8, r2, 1, R.i(0, 31), 0, .85); D.c(0xffe2b0, .6); D.at(ex + q[4] * .7, 6.3, ez + q[5] * .7, r2, g => g.bx(0, 0, 0, 1.6, .1, .16)); splat(ex + q[4] * 2.6, ez + q[5] * 2.6, 7, 0xffd9a8, 2); } for (let k = 1; k < 4; k++) S.c(ACC[(a + k * 2) % 12], .5).bar([q[0] + q[4] * .2, 7.6 + k * h * .16, q[1] + q[5] * .2], [q[2] + q[4] * .2, 7.6 + k * h * .16, q[3] + q[5] * .2], .09, 4); }
    splat(X + f[0] * 7, Z + f[1] * 7, 22, 0xffc890, 3.4); splat(X + f[0] * 10, Z + f[1] * 10, 26, ACC[a], 1.8); return null;
  }
  function stack(x, z, y, h) { S.c(0x8a5a48).lathe(x, y, z, [[1.9, 0], [1.4, h * .9], [1.7, h * .92], [1.7, h]], 12); ring(x, y + h * .6, z, 1.9, 1, .5); ring(x, y + h * .95, z, 1.95, 0, .5); City.smoke.push([x, y + h, z]); City.colR(x, z, 1.8, y, y + h); }
  function tanks(p) { for (let k = 0; k < 3; k++) { const x = p.x + (k - 1) * p.w * .3, r = p.w * .13, h = R.r(7, 14); S.c(R.pick([0xd9d2c0, 0x5f8a8a, 0xc8713c]), 0, .3).lathe(x, 0, p.z, [[r, 0], [r, h], [r * .7, h + r * .3], [0, h + r * .42]], 18); ring(x, h * .7, p.z, r + .1, R.i(0, 11), .35, .1); City.colR(x, p.z, r, 0, h + r * .4); VC.shade(x, p.z, r * 1.7, r * 1.7); City.map.push([x, p.z, r * 2, r * 2, h, 1]); } splat(p.x, p.z + p.d * .3, 20, 0xffa860, 1.4); }
  function cooling(x, z, r) { const h = r * 2.6; S.c(0xb9b2a4).lathe(x, 0, z, [[r, 0], [r * .74, h * .4], [r * .64, h * .68], [r * .7, h], [r * .62, h * .98], [r * .56, h * .7]], 26); ring(x, h * .99, z, r * .72, 0, .5); City.smoke.push([x, h, z, 3]); City.colR(x, z, r * .95, 0, h); VC.shade(x, z, r * 1.8, r * 1.8); City.map.push([x, z, r * 2, r * 2, h, 1]); splat(x, z, r * 2.6, 0xff8a50, 1.2); }
  function house(p) { // homes of the future: saucer, dome, butterfly roof
    const x = p.x, z = p.z, a = R.i(0, 11), hex = R.pick(PASTEL), k = R.i(0, 2), f = p.m & 1 ? -1 : 1; const y0 = VC.CURB;
    if (k === 0) { const r = 6.2, y = R.r(4.5, 7.5); S.c(0xcfd4cf, 0, .3).lathe(x, y0, z, [[2.4, 0], [1, y * .4], [.9, y * .8], [2, y]], 12); S.c(hex, 0, .3).lathe(x, y0 + y, z, [[2, 0], [r * .8, .7], [r, 1.6]], 24); F.c(0x35505a).f(1, R() * 250, 230, a); F.tower(x, z, r, r * .94, y0 + y + 1.6, y0 + y + 3.6, 24); S.c(hex, 0, .3).lathe(x, y0 + y + 3.6, z, [[r * 1.04, 0], [r * .8, .9], [r * .4, 1.6], [0, 1.8]], 24); ring(x, y0 + y + 1.6, z, r + .05, a, .45, .1); D.c(0xb9c0c0); for (let s = 0; s < 8; s++) D.box(x + 3 + s * .55, y0, z + f * 3, .5, y * (1 - s / 8), 1.4); City.colR(x, z, 2.2, 0, y); City.colR(x, z, r, y0 + y, y0 + y + 5); }
    else if (k === 1) { const r = 7; S.c(hex, 0, .2).lathe(x, y0, z, [[r, 0], [r, 1], [r * .92, 3], [r * .7, 5], [r * .36, 6.3], [0, 6.8]], 24); for (let q = 0; q < 5; q++) { const t = q * TAU / 5 + .6; S.c(0xffd9a0, .3).at(x + Math.cos(t) * r * .93, y0 + 2.1, z + Math.sin(t) * r * .93, -t + PI / 2, g => g.lathe(0, 0, 0, [[0, 0], [.01, 0]], 3).push().rx(PI / 2 - .3).lathe(0, 0, 0, [[1.1, -.1], [1.1, .22], [0, .22]], 14).pop()); } ring(x, y0 + 1, z, r + .1, a, .4, .09); City.colR(x, z, r, 0, 4); }
    else { T(x, z, 14, 8.5, 0, 3.6, 1, 0x3c545c, a, 0, .9, { par: 0 }); S.c(hex); const e = 5.4; for (const s of [-1, 1]) { S.quad(...(s > 0 ? [[x, 3.7, z + e], [x + 9, 6.2, z + e], [x + 9, 6.2, z - e], [x, 3.7, z - e]] : [[x - 9, 6.2, z + e], [x, 3.7, z + e], [x, 3.7, z - e], [x - 9, 6.2, z - e]])); S.quad(...(s > 0 ? [[x, 3.5, z - e], [x + 9, 6, z - e], [x + 9, 6, z + e], [x, 3.5, z + e]] : [[x - 9, 6, z - e], [x, 3.5, z - e], [x, 3.5, z + e], [x - 9, 6, z + e]])); S.c(ACC[a], .4).pipe([[x + s * 9, 6.1, z + e], [x, 3.6, z + e]], .08, 4); S.pipe([[x + s * 9, 6.1, z - e], [x, 3.6, z - e]], .08, 4); S.c(hex); } }
    splat(x, z, 13, 0xffd9a8, 1.8); splat(x, z, 11, ACC[a], 1); prop('palm', x + R.pick([-9, 9]), y0, z + f * 9, R() * 6, R.r(.8, 1.2), 0xffffff, R()); if (R.chance(.45)) { const px = x + R.r(-3, 3), pz = z - f * 11; D.c(0xe9e4d6).lathe(px, y0, pz, [[3.6, 0], [3.6, .2], [3.1, .2]], 20); D.c(0x3fe0e0, .3).lathe(px, y0, pz, [[3.1, .12], [0, .121]], 20); splat(px, pz, 8, 0x3fe0ff, 2); } D.c(0xe9e4d6); D.cyl(x + 7.5, y0, z + f * 15, .06, .06, 1.1, 5); D.c(hex).box(x + 7.5, y0 + 1.1, z + f * 15, .3, .3, .5); VC.shade(x, z, 11, 11, .6); City.map.push([x, z, 13, 13, 6, k < 2 ? 1 : 0]);
  }

  City.special = {}; // "i,j" -> builder, filled in by the landmarks
  City.build = function* () {
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const c = cell(i, j); if (c.water) continue; use(i, j); const s = City.special[i + ',' + j]; if (s) s(i, j, c, K); else if (!c.g) DIST[c.d](i, j); } yield j / N; }
  };
}
