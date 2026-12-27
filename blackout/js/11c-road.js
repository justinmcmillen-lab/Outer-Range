/* ============================================================
   11c. THE ROAD - cars with rubber tyres, which stay on it.
   Three of them parked about town, a street racing circuit for
   the quick ones, and a cab shift for the patient ones
   ============================================================ */
{
  const { City, Life, Home, Gear, Geo, Flock, Player: Pl, In, PI, TAU, clamp, lerp, damp, dampAng, angDiff, rng, CURB, P, N, HALF } = VC;
  const Road = VC.Road = { cars: [], car: null, race: null, job: null, marks: [], gates: [], best: {}, fares: 0, earned: 0, loose: [], cops: [], heat: 0, seen: 0, busts: 0, took: 0 };
  const say = (t, s) => VC.UI && VC.UI.toast(t, s), snd = (n, ...a) => VC.Sound && VC.Sound[n] && VC.Sound[n](...a);
  const nx = a => a * P - HALF, R2 = (x, z) => Math.hypot(x, z);

  /* ---- bodywork. Everything is built facing +z, sitting on the axle line ---- */
  function wheelGeo(r, w) {
    const g = new Geo('solid', 400);
    g.c(0x33373d, 0, .34).push().rz(PI / 2).lathe(0, -w / 2, 0, [[r * .46, 0], [r * .94, .02], [r, .11], [r, w - .11], [r * .94, w - .02], [r * .46, w]], 16).pop();
    g.c(0x202329, 0, .2).push().rz(PI / 2).lathe(0, -w / 2 + .11, 0, [[r * 1.005, 0], [r * 1.005, w - .22]], 16).pop();   // the tread, a shade darker
    for (const e of [0, 1]) {
      g.c(0xcdd4d2, 0, .78).push().rz(PI / 2).lathe(0, -w / 2 - .008 + e * (w + .016), 0, [[r * .54, 0], [r * .5, e ? .05 : -.05], [0, e ? .07 : -.07]], 14).pop();
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + e * .3; g.c(0x8d979c, 0, .66).bar([(-w / 2 - .01) * (e ? -1 : 1), Math.cos(a) * r * .3, Math.sin(a) * r * .3], [(-w / 2 - .01) * (e ? -1 : 1), Math.cos(a) * r * .78, Math.sin(a) * r * .78], .04, 4); }
      g.c(0xffb060, .22).push().rz(PI / 2).lathe(0, -w / 2 - .016 + e * (w + .032), 0, [[r * .86, 0], [r * .8, 0]], 14).pop();
    }
    return g.build();
  }
  // a low two-seater with nothing much between you and the tarmac
  function comet(g) {
    g.c(0xf4e4c8, 0, .45, 0, 0, 1);
    g.loft([[-2.26, .64, .2, .62, 3.2], [-1.75, .86, .14, .78, 3], [-.6, .95, .1, .8, 2.7], [.7, .93, .12, .74, 2.7], [1.75, .78, .18, .62, 3], [2.3, .52, .26, .5, 3.6]], 14);
    g.c(0x12343c, 0, .95).loft([[-1.2, .72, .74, 1.2, 3.4], [-.45, .78, .76, 1.26, 3], [.5, .72, .74, 1.1, 3], [1.05, .58, .7, .9, 3.4]], 14);
    g.c(0xf4e4c8, 0, .45, 0, 0, 1).loft([[-1.26, .8, .68, .86, 3.4], [-.4, .86, .68, .9, 3.2], [.6, .8, .66, .84, 3.2], [1.12, .62, .64, .78, 3.4]], 12);
    g.c(0x24262c, 0, .3); for (const s of [-1, 1]) { g.bx(s * .97, .42, 1.45, .1, .5, 1.5); g.bx(s * .97, .42, -1.5, .1, .54, 1.6); }
    g.c(0x2f3a42, 0, .35).bx(0, .2, -2.42, 1.3, .3, .3);                       // diffuser
    g.c(0x8d979c, 0, .7); for (const s of [-1, 1]) g.push().t(s * .38, .26, -2.6).rx(PI / 2).lathe(0, 0, 0, [[.085, 0], [.085, .18], [.06, .19]], 9).pop();
    g.c(0xff3b30, .85); for (const s of [-1, 1]) g.bx(s * .52, .62, -2.3, .4, .09, .06);
    g.c(0xffe9b0, .6); for (const s of [-1, 1]) g.push().t(s * .56, .58, 2.26).rx(-PI / 2).lathe(0, 0, 0, [[.14, 0], [.12, .06]], 11).pop();
    g.c(0xf4e4c8, 0, .45, 0, 0, 1).bx(0, .9, -2.08, 1.5, .07, .4);             // the wing
    for (const s of [-1, 1]) g.bx(s * .6, .78, -2.1, .07, .3, .34);
    g.c(0x12343c, 0, .9).bx(0, .72, 2.02, 1.3, .22, .1);
  }
  // the cab: tall doors, a meter, and a sign that is on when you are
  function cab(g) {
    g.c(0xf4e4c8, 0, .4, 0, 0, 1);
    g.loft([[-2.5, .78, .22, .86, 3.6], [-1.5, .99, .16, 1, 3.2], [0, 1.02, .14, 1.02, 3], [1.4, .99, .18, .96, 3.2], [2.45, .8, .26, .78, 3.6]], 14);
    g.c(0x12343c, 0, .95).loft([[-1.5, .92, .98, 1.74, 4], [-.2, .98, 1, 1.8, 3.6], [1.1, .92, .98, 1.66, 3.8]], 14);
    g.c(0xf4e4c8, 0, .4, 0, 0, 1).loft([[-1.56, .96, 1.62, 1.82, 4.2], [-.1, 1.02, 1.68, 1.88, 4], [1.16, .96, 1.56, 1.74, 4.2]], 12);
    for (const s of [-1, 1]) { g.bx(s * 1.01, 1.3, -.7, .07, .66, 1.5); g.bx(s * 1.01, 1.3, .95, .07, .62, 1.3); }
    g.c(0x1d2228, 0, .3).bx(0, .5, 2.55, 1.6, .26, .22); g.bx(0, .5, -2.6, 1.6, .26, .22);
    g.c(0xffe9b0, .6); for (const s of [-1, 1]) g.push().t(s * .66, .74, 2.5).rx(-PI / 2).lathe(0, 0, 0, [[.16, 0], [.14, .07]], 11).pop();
    g.c(0xff3b30, .8); for (const s of [-1, 1]) g.bx(s * .72, .8, -2.55, .3, .22, .07);
    for (let k = 0; k < 11; k++) g.c(k % 2 ? 0x17181d : 0xf4ecdc, 0, .4).bx(1.01, .66, -1.3 + k * .26, .025, .17, .26).bx(-1.01, .66, -1.3 + k * .26, .025, .17, .26);
    g.c(0x1d2228, 0, .3).bx(0, 1.9, .1, .34, .09, .52);                         // the roof sign
    g.c(0xffc94d, .42).bx(0, 2.02, .1, .3, .16, .48);
    g.c(0x1d2228, 0, .4).push().t(0, 2.02, .35).letters('CAB', .1, .012, {}); g.pop();
  }
  // the Mule: a working truck, which is to say it has been reversed into things
  function mule(g) {
    g.c(0xf4e4c8, 0, .35, 0, 0, 1);
    g.loft([[-2.9, .98, .42, 1.1, 5], [-.4, 1.02, .4, 1.14, 5], [1.3, 1, .4, 1.2, 4.4], [2.6, .92, .46, 1.04, 4.6]], 12);
    g.c(0x2f3a42, 0, .3).bx(0, .78, -1.5, 1.92, .5, 2.6);                       // the bed floor
    g.c(0xf4e4c8, 0, .35, 0, 0, 1); for (const s of [-1, 1]) g.bx(s * .96, 1.22, -1.5, .1, .7, 2.7);
    g.bx(0, 1.22, -2.82, 1.96, .7, .1);
    g.c(0x12343c, 0, .95).loft([[-.3, .92, 1.16, 2.12, 5], [1.22, .9, 1.16, 2, 4.6]], 12);
    g.c(0xf4e4c8, 0, .35, 0, 0, 1).loft([[-.36, .96, 2, 2.2, 5], [1.3, .94, 1.9, 2.08, 5]], 10);
    g.c(0x1d2228, 0, .3).bx(0, .62, 2.76, 2, .34, .3); g.bx(0, .78, -2.96, 2, .3, .26);
    g.c(0x8d979c, 0, .65); for (const s of [-1, 1]) { g.bar([s * .8, 2.16, -.3], [s * .8, 2.62, -1.1], .05, 5); g.bar([s * .8, 2.62, -1.1], [s * .8, 2.2, -1.5], .05, 5); }
    g.bar([-.8, 2.62, -1.1], [.8, 2.62, -1.1], .05, 5);
    g.c(0xffe9b0, .5); for (let k = 0; k < 4; k++) g.push().t(-.56 + k * .37, 2.72, -1.08).rx(-PI / 2).lathe(0, 0, 0, [[.1, 0], [.085, .07]], 9).pop();
    for (const s of [-1, 1]) g.push().t(s * .72, .92, 2.78).rx(-PI / 2).lathe(0, 0, 0, [[.17, 0], [.15, .07]], 11).pop();
    g.c(0xff3b30, .8); for (const s of [-1, 1]) g.bx(s * .82, 1.1, -2.9, .26, .3, .08);
    g.c(0x9a7246, 0, .25).bx(-.3, 1.2, -1.9, .9, .4, .7); g.bx(.42, 1.14, -1.2, .7, .3, .6);
  }

  // an ordinary car, the kind that is parked everywhere and occasionally driven off
  function saloon(g, cop) {
    g.c(0xf4e4c8, 0, .4, 0, 0, 1);
    g.loft([[-2.4, .82, .2, .78, 3.4], [-1.7, .98, .15, .9, 3.1], [-.4, 1.01, .14, .92, 3], [1.1, .99, .16, .88, 3.1], [2.1, .88, .2, .74, 3.4], [2.44, .62, .26, .62, 3.6]], 14);
    g.c(0x12343c, 0, .95).loft([[-1.45, .9, .9, 1.52, 3.6], [-.5, .96, .92, 1.6, 3.2], [.7, .92, .9, 1.46, 3.4]], 14);
    g.c(0xf4e4c8, 0, .4, 0, 0, 1).loft([[-1.5, .94, 1.42, 1.6, 3.8], [-.45, 1, 1.48, 1.66, 3.5], [.78, .95, 1.36, 1.54, 3.8]], 12);
    for (const s2 of [-1, 1]) { g.bx(s2 * .99, 1.1, -.65, .07, .56, 1.4); g.bx(s2 * .99, 1.1, .72, .07, .5, 1.1); }
    g.c(0x1d2228, 0, .3).bx(0, .46, 2.5, 1.56, .24, .2).bx(0, .5, -2.48, 1.56, .24, .2);
    g.c(0xffe9b0, .6); for (const s2 of [-1, 1]) g.push().t(s2 * .66, .72, 2.44).rx(-PI / 2).lathe(0, 0, 0, [[.16, 0], [.14, .07]], 11).pop();
    g.c(0xff3b30, .8); for (const s2 of [-1, 1]) g.bx(s2 * .72, .78, -2.44, .3, .2, .07);
    g.c(0x8d979c, 0, .6).bx(0, .5, -2.56, .5, .1, .06);
    if (cop) {
      g.c(0x1d2228, 0, .35).bx(0, 1.68, -.1, .96, .12, .26);
      g.c(0xff2a22, .95).bx(-.26, 1.78, -.1, .42, .14, .24);
      g.c(0x3f7dff, .95).bx(.26, 1.78, -.1, .42, .14, .24);
      g.c(0xf4ecdc, .1, .5); for (const s2 of [-1, 1]) { g.push().t(s2 * 1.0, 1.08, -.1).ry(s2 * PI / 2).letters('POLICE', .18, .02, {}); g.pop(); }
      g.c(0x2f3a42, 0, .4).bx(0, .62, 2.62, 1.5, .3, .12);
    }
  }
  // two wheels and an argument with the road surface
  function bike(g) {
    g.c(0x1d2228, 0, .4).bar([0, .54, -.62], [0, .72, .5], .055, 6).bar([0, .72, .5], [0, .5, .78], .05, 6).bar([0, .5, .78], [0, .32, .3], .045, 6).bar([0, .54, -.62], [0, .38, -.1], .05, 6);
    g.c(0xf4e4c8, 0, .45, 0, 0, 1).push().t(0, .78, .12).rx(.1).lathe(0, 0, 0, [[0, -.16], [.19, -.06], [.22, .1], [.1, .24], [0, .26]], 12).pop();   // the tank
    g.c(0x23252b, 0, .25).push().t(0, .8, -.34).rx(-.08).bx(0, 0, 0, .3, .1, .62).pop();                                     // the seat
    g.c(0x9aa0a4, 0, .7); for (const s2 of [-1, 1]) g.bar([s2 * .04, .62, .74], [s2 * .11, 1.02, .58], .035, 5);              // forks
    g.c(0x1d2228, 0, .4).bar([-.3, 1.04, .56], [.3, 1.04, .56], .028, 5);                                                     // bars
    g.c(0x9aa0a4, 0, .6); for (const s2 of [-1, 1]) g.bar([s2 * .12, .5, -.1], [s2 * .2, .36, -.62], .035, 5);                // pipes
    g.c(0xffe9b0, .75).push().t(0, .92, .66).rx(-PI / 2).lathe(0, 0, 0, [[.13, 0], [.11, .06]], 11).pop();
    g.c(0xff3b30, .8).bx(0, .78, -.68, .14, .07, .05);
    g.c(0x23252b, 0, .3).bx(0, .46, -.5, .26, .3, .34);
  }
  const KIND = {
    comet: { name: 'the Comet', tag: 'Comet 400, one owner, no roof', model: comet, col: [.96, .36, .3], wr: .35, ww: .26, wb: 1.74, tw: .88, sx: 1.03, sy: .02, top: 47, acc: 34, brake: 36, grip: 9.2, sa: .58, hi: .16, sit: .21, sz: -.12, eye: 1.26, top3: 1.72 },
    cab: { name: 'the cab', tag: 'Vesper Cab Company, car 12', model: cab, col: [.98, .78, .28], wr: .39, ww: .3, wb: 1.9, tw: .96, sx: 1.02, sy: .02, top: 34, acc: 20, brake: 28, grip: 7.4, sa: .6, hi: .2, sit: .5, sz: .1, eye: 1.76, top3: 2.4, taxi: true },
    mule: { name: 'the Mule', tag: 'Half a ton of nothing in particular', model: mule, col: [.42, .72, .66], wr: .48, ww: .36, wb: 2.2, tw: 1.02, sx: 1.04, sy: .06, top: 29, acc: 16, brake: 24, grip: 5.8, sa: .52, hi: .3, sit: .76, sz: .62, eye: 2.08, top3: 2.76 },
    sedan: { name: 'the car', tag: 'Somebody else\'s evening', model: g => saloon(g, false), col: [.78, .78, .8], wr: .38, ww: .28, wb: 1.86, tw: .94, sx: 1, sy: .02, top: 36, acc: 21, brake: 28, grip: 7.6, sa: .58, hi: .2, sit: .48, sz: .08, eye: 1.72, top3: 2.34 },
    bike: { name: 'the bike', tag: 'Two wheels and an opinion', model: bike, col: [.88, .3, .24], wr: .36, ww: .15, wb: .78, tw: .3, sx: .22, sy: 0, top: 54, acc: 42, brake: 34, grip: 11.5, sa: .66, hi: .42, sit: .5, sz: -.2, eye: 1.42, top3: 1.86, two: true, lean: 1 },
    cruiser: { name: 'the patrol car', tag: 'Vesper PD', model: g => saloon(g, true), col: [.1, .14, .2], wr: .38, ww: .28, wb: 1.86, tw: .94, sx: 1, sy: .02, top: 40, acc: 25, brake: 30, grip: 8.4, sa: .58, hi: .2, sit: .48, sz: .08, eye: 1.72, top3: 2.34, cop: true }
  };

  Object.assign(VC.RoadKinds || {}, {});
  function build1(scene, id, col) {
    const K = KIND[id], g = new Geo('solid', 3000); K.model(g);
    const c = col || K.col;
    for (let i = 0; i < g.nv; i++) if (g.fx[i * 4 + 3] > 200) { g.col[i * 4] = c[0] * 255; g.col[i * 4 + 1] = c[1] * 255; g.col[i * 4 + 2] = c[2] * 255; }
    const G = new THREE.Group(), body = new THREE.Mesh(g.build(), VC.mat.live);
    body.frustumCulled = false; body.layers.enable(1); G.add(body);
    const wg = wheelGeo(K.wr, K.ww), W = [], nw = K.two ? 2 : 4;
    for (let i = 0; i < nw; i++) { const m = new THREE.Mesh(wg, VC.mat.live); m.frustumCulled = false; m.position.set(K.two ? 0 : (i & 1 ? 1 : -1) * K.sx, K.wr, i < nw / 2 ? K.wb : -K.wb); G.add(m); W.push(m); }
    body.position.y = K.wr * .5 + K.sy; scene.add(G);
    const C = Object.assign({ id, x: 0, y: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, vy: 0, steer: 0, spin: 0, pitch: 0, roll: 0, ground: true, slip: 0, G, body, W, lamp: [0, 0, 0, 13, 0xffe9b0, .9] }, K);
    C.lamp.on = 0; C.lamp.live = 1; City.lights.push(C.lamp);
    return C;
  }

  /* ---- where the streets are, as a graph you can plan on ---- */
  const KEY = (a, b) => a * 64 + b, adj = {};
  function graph() {
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
      const k = KEY(a, b), l = adj[k] || (adj[k] = []);
      if (City.roadH(a, b)) { l.push([a + 1, b]); (adj[KEY(a + 1, b)] || (adj[KEY(a + 1, b)] = [])).push([a, b]); }
      if (City.roadV(a, b)) { l.push([a, b + 1]); (adj[KEY(a, b + 1)] || (adj[KEY(a, b + 1)] = [])).push([a, b]); }
    }
    for (const k in adj) if (!adj[k].length) delete adj[k];
  }
  const nodeAt = (x, z) => { let b = null, bd = 1e9; for (const k in adj) { const a = Math.floor(k / 64), q = k % 64, d = Math.hypot(nx(a) - x, nx(q) - z); if (d < bd) { bd = d; b = [a, q]; } } return b; };
  function route(R, a0, b0, len) {
    const out = [[a0, b0]]; let cur = [a0, b0], prev = null;
    for (let i = 0; i < len; i++) {
      const o = (adj[KEY(cur[0], cur[1])] || []).filter(n => !prev || n[0] !== prev[0] || n[1] !== prev[1]);
      if (!o.length) break; const n = o[R.i(0, o.length - 1)]; prev = cur; cur = n; out.push(n);
    }
    for (const n of back(cur, [a0, b0])) out.push(n);
    return out;
  }
  function back(from, to) { // shortest way home, so every race is a loop
    const seen = { [KEY(from[0], from[1])]: null }, q = [from];
    for (let i = 0; i < q.length; i++) { const c = q[i]; if (c[0] === to[0] && c[1] === to[1]) break; for (const n of adj[KEY(c[0], c[1])] || []) { const k = KEY(n[0], n[1]); if (k in seen) continue; seen[k] = c; q.push(n); } }
    if (!(KEY(to[0], to[1]) in seen)) return [];
    const out = []; let c = to; while (c && (c[0] !== from[0] || c[1] !== from[1])) { out.unshift(c); c = seen[KEY(c[0], c[1])]; }
    return out;
  }

  // a clear strip of road beside the kerb, pointing the way traffic goes
  function spotOn(tx, tz) {
    let best = null, bd = 1e9; const A = Math.round((tx + HALF) / P), B = Math.round((tz + HALF) / P);
    for (let a = A - 4; a <= A + 4; a++) for (let b = B - 4; b <= B + 4; b++) {
      for (const v of [0, 1]) {
        if (v ? !City.roadV(a, b) : !City.roadH(a, b)) continue;
        for (let u = .12; u < .9; u += .08) {
          const x = v ? nx(a) + 6.4 : nx(a) + u * P, z = v ? nx(b) + u * P : nx(b) + 6.4, h = v ? 0 : PI / 2;
          if (City.classAt(x, z) !== 1) continue;
          if (City.push({ x, z }, 2.4, .3, 2.2)) continue;
          const d = Math.hypot(x - tx, z - tz); if (d < bd) { bd = d; best = { x, z, h }; }
        }
      }
    }
    return best || { x: tx, z: tz, h: 0 };
  }

  /* ---- gates, beacons, skid marks ---- */
  function gateGeo() {
    const g = new Geo('solid', 1400);
    g.c(0xffffff, .85, 0, 0, 0, 1).torus(0, 6.4, 0, 6.2, .22, 26, 5, 'z');
    g.c(0xffffff, .3, 0, 0, 0, 1).torus(0, 6.4, 0, 6.2, .07, 26, 4, 'z');
    g.c(0x2f3a42, 0, .4); for (const s of [-1, 1]) g.bx(s * 6.1, 2.9, 0, .34, 5.8, .34);
    return g.build();
  }
  function pinGeo() {
    const g = new Geo('solid', 700);
    g.c(0xffffff, .8, 0, 0, 0, 1).lathe(0, .02, 0, [[1.38, 0], [1.02, 0]], 20);
    g.c(0xffffff, .45, 0, 0, 0, 1).lathe(0, .06, 0, [[.52, 0], [.42, 3.4], [.24, 6.6], [0, 7.4]], 12);
    g.c(0xffffff, .9, 0, 0, 0, 1).ball(0, 7.6, 0, .34, 10, 7);
    return g.build();
  }
  function markGeo() { const g = new Geo('solid', 40); g.c(0x0b0c0e, 0, .12).quad([-.17, 0, -.7], [.17, 0, -.7], [.17, 0, .7], [-.17, 0, .7]); return g.build(); }

  /* ---- building the lot ---- */
  Road.build = function (scene) {
    graph();
    const R = rng(4411);
    this.cars = [build1(scene, 'bike', [.62, .16, .10]), build1(scene, 'mule', [.34, .42, .30]), build1(scene, 'comet', [.55, .30, .16])];
    this.rival = build1(scene, 'comet', [.3, .85, .78]); this.rival.name = 'Dex'; this.rival.G.visible = false; this.rival.ai = true;
    const homes = [[Home.ox - 8, Home.oz - 38], [330, 190], [560, 560]];
    for (const [i, C] of this.cars.entries()) { const s = spotOn(homes[i][0], homes[i][1]); C.x = s.x; C.z = s.z; C.h = s.h; C.y = City.floor(C.x, C.z, 2); C.park = [s.x, s.z, s.h]; }
    this.gate = new Flock(gateGeo(), 3); scene.add(this.gate.mesh); this.gate.mesh.layers.enable(1);
    this.pin = new Flock(pinGeo(), 3); scene.add(this.pin.mesh);
    this.mark = new Flock(markGeo(), 300); scene.add(this.mark.mesh);
    this.gl = [0, 0, 0, 16, 0xffc94d, 1.1]; this.gl.on = 0; City.lights.push(this.gl);

    // three circuits, each starting on a straight somebody has painted
    const NAMES = [['Kettle Dash', 420, 240, 7, 120], ['Foundry Mile', 620, 620, 10, 190], ['Shoreline Run', -700, 180, 13, 280]];
    this.races = NAMES.map(([name, x, z, len, pay], i) => {
      const n0 = nodeAt(x, z), path = route(rng(900 + i * 37), n0[0], n0[1], len);
      const pts = path.map(([a, b]) => ({ x: nx(a), z: nx(b) }));
      let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
      const a1 = Math.atan2(pts[1].x - pts[0].x, pts[1].z - pts[0].z);
      return { id: 'r' + i, name, pts, pay, L, tag: `${(L / 1000).toFixed(1)} km, ${pts.length - 1} gates`, sx: pts[0].x - Math.sin(a1) * 16, sz: pts[0].z - Math.cos(a1) * 16, sh: a1 };
    });
    // cars that belong to other people, left at the kerb
    const LK = ['bike', 'bike', 'bike', 'mule'];
    const COL = [[.82, .26, .22], [.26, .5, .72], [.9, .78, .3], [.86, .86, .82], [.3, .62, .5], [.56, .3, .66], [.2, .24, .3], [.88, .56, .3]];
    const keys = Object.keys(adj);
    for (const [i, k] of LK.entries()) {
      const q = keys[Math.floor(R() * keys.length)], a = Math.floor(q / 64), b = q % 64;
      const sp = spotOn(nx(a) + R.r(-40, 40), nx(b) + R.r(-40, 40));
      const C = build1(scene, k, COL[i % COL.length]);
      C.x = sp.x; C.z = sp.z; C.h = sp.h; C.y = City.floor(C.x, C.z, 2); C.park = [sp.x, sp.z, sp.h]; C.loose = true; C.locked = false;
      this.loose.push(C);
    }
    for (let i = 0; i < 3; i++) { const C = build1(scene, 'cruiser'); C.cop = true; C.G.visible = false; C.live = false; C.bl = [0, 0, 0, 18, 0xff2a22, 1]; C.bl.on = 0; City.lights.push(C.bl); this.cops.push(C); }
    this.all = [...this.cars, ...this.loose, ...this.cops, this.rival];
    
  };
  Road.keep = function () { return; const S = VC.Save; S.best = this.best; S.fares = this.fares; S.earned = this.earned; S.busts = this.busts; S.took2 = this.took; VC.save(); };

  /* ---- how a car with tyres behaves ---- */
  const WH = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  function physics(C, dt, gas, steerIn, hand) {
    const fx = Math.sin(C.h), fz = Math.cos(C.h);
    let vf = C.vx * fx + C.vz * fz, vs = C.vx * fz - C.vz * fx;
    if (!C.ground) gas = 0;
    // the engine, the brakes and the long argument with the air
    if (gas > 0) vf += gas * C.acc * (1 - clamp(vf / C.top, 0, 1.15)) * dt;
    else if (gas < 0) vf += gas * (vf > .5 ? C.brake : C.acc * .42) * dt;
    vf *= 1 - (hand ? 1.4 : gas ? .13 : 1.1) * dt;
    vf = clamp(vf, -C.top * .36, C.top * 1.06);
    C.vx = fx * vf + fz * vs; C.vz = fz * vf - fx * vs;
    // the front wheels point somewhere; the body comes round to meet them
    C.steer = damp(C.steer, steerIn, 10, dt);
    const sp = Math.abs(vf), ang = C.steer * C.sa * (1 - .58 * clamp(sp / C.top)) * (hand ? 1.3 : 1);
    const yaw = C.ground && sp > .3 ? vf / C.wb * Math.tan(ang) * .62 : 0;
    C.h -= clamp(yaw, -2.8, 2.8) * dt;
    // the velocity stayed where it was, so now some of it is sideways. Tyres eat that, slowly if they are sliding
    const f2x = Math.sin(C.h), f2z = Math.cos(C.h);
    vf = C.vx * f2x + C.vz * f2z; vs = C.vx * f2z - C.vz * f2x;
    const grip = (hand ? C.grip * .16 : C.grip) * (C.ground ? 1 : .25) * (1 - .4 * VC.Sky.wet);
    vs *= Math.exp(-grip * dt);
    if (Math.abs(vs) > 16) vs = Math.sign(vs) * 16;
    C.v = vf; C.slip = damp(C.slip, Math.abs(vs), 9, dt);
    C.vx = f2x * vf + f2z * vs; C.vz = f2z * vf - f2x * vs;
    return yaw;
  }
  function roll(C, dt) { // the ground decides where the body sits
    let lo = 1e9, hi = -1e9, fr = 0, bk = 0, lf = 0, rt = 0;
    const s = Math.sin(C.h), c = Math.cos(C.h);
    for (const [sx, sz] of WH) {
      const wx = C.x + s * C.wb * sz + c * C.sx * sx, wz = C.z + c * C.wb * sz - s * C.sx * sx;
      const f = City.floor(wx, wz, C.y + 1.4, .3); lo = Math.min(lo, f); hi = Math.max(hi, f);
      if (sz > 0) fr += f / 2; else bk += f / 2; if (sx > 0) lf += f / 2; else rt += f / 2;
    }
    C.gy = hi; C.tilt = [clamp((bk - fr) / (C.wb * 2), -.5, .5), clamp((rt - lf) / (C.sx * 2), -.5, .5)];
    return hi;
  }
  function move(C, dt) {
    const n = Math.max(1, Math.ceil(Math.hypot(C.vx, C.vz) * dt / 1.1)), h = dt / n, r = 1.5 + C.sx * .3;
    for (let i = 0; i < n; i++) {
      const q = { x: C.x + C.vx * h, z: C.z + C.vz * h }, ox = q.x, oz = q.z;
      if (City.push(q, r, C.y + .35, C.y + 1.5)) {
        const e = Math.hypot(q.x - ox, q.z - oz), hx = (q.x - ox) / (e || 1), hz = (q.z - oz) / (e || 1);
        const into = -(hx * C.vx + hz * C.vz) / (Math.hypot(C.vx, C.vz) || 1);
        if (into > .12) {
          const sp = Math.hypot(C.vx, C.vz), vn = C.vx * hx + C.vz * hz;
          if (sp > 7 && Life.t > (C.bt || 0)) { C.bt = Life.t + .5; snd('bump', clamp(sp / 34)); if (C === Road.car) { Pl.shake = .16 + clamp(sp / 60) * .35; if (Road.job && Road.job.rider) Road.job.bumps++; } }
          if (vn < 0) { C.vx -= hx * vn * 1.25; C.vz -= hz * vn * 1.25; }
          const k = clamp(into, 0, 1); C.vx *= 1 - k * .34; C.vz *= 1 - k * .34;
        }
      }
      C.x = q.x; C.z = q.z;
    }
    const g = roll(C, dt);
    if (C.y <= g + .04) { if (!C.ground && C.vy < -5) { snd('bump', .22); if (C === Road.car) Pl.shake = .18; } C.y = g; C.vy = 0; C.ground = true; }
    else { C.vy -= 24 * dt; C.y += C.vy * dt; if (C.y <= g) { C.y = g; C.vy = 0; C.ground = true; } else C.ground = false; }
    if (C.ground && Math.abs(C.y - g) > .001) C.y = damp(C.y, g, 26, dt);
    // other traffic is traffic
    if (C === Road.car || C.ai) for (let qi = 0, qn = Math.min(Life.carMax, Life.cars.length); qi < qn; qi++) {
      const q = Life.cars[qi]; if (!q.live) continue; const dx = q.x - C.x, dz = q.z - C.z, d = Math.hypot(dx, dz);
      if (d > 4.4 || d < .01) continue;
      const k = (4.4 - d) / 4.4; C.x -= dx / d * k * .6; C.z -= dz / d * k * .6; C.vx *= 1 - k * .5; C.vz *= 1 - k * .5;
      if (Math.hypot(C.vx, C.vz) > 8 && Life.t > (C.ht || 0)) { C.ht = Life.t + 1.6; snd('honk', q); if (C === Road.car) { if (Road.job && Road.job.rider) Road.job.bumps++; if (Math.hypot(C.vx, C.vz) > 17) Road.crime(5); } }
    }
    C.spin += (C.vx * Math.sin(C.h) + C.vz * Math.cos(C.h)) / C.wr * dt;
    const t = C.tilt || [0, 0];
    C.pitch = damp(C.pitch, t[0] * .9 + clamp(-(C.v - (C.lv ?? C.v)) / Math.max(dt, .001) * .004, -.09, .09), 7, dt);
    C.roll = damp(C.roll, t[1] * .9 + clamp(C.steer * clamp(Math.abs(C.v) / C.top) * (C.lean ? -.72 : .22), -.6, .6), C.lean ? 8 : 6, dt);
    C.lv = C.v;
  }
  const SKID = [];
  function tyres(C, dt) {
    const sl = C.slip, s = Math.sin(C.h), c = Math.cos(C.h);
    if (sl > 3.4 && C.ground) {
      if ((C.mt = (C.mt || 0) - dt) < 0) {
        C.mt = .035;
        for (const sx of [-1, 1]) { const wx = C.x - s * C.wb + c * C.sx * sx, wz = C.z - c * C.wb - s * C.sx * sx; Road.marks.push({ x: wx, z: wz, y: C.y + .013, h: C.h, t: 0 }); }
        while (Road.marks.length > 290) Road.marks.shift();
      }
      if (Math.random() < dt * (6 + sl)) { const sx = Math.random() < .5 ? -1 : 1, wx = C.x - s * C.wb + c * C.sx * sx, wz = C.z - c * C.wb - s * C.sx * sx; Life.puff(wx, C.y + .2, wz, (Math.random() - .5) * 1.4, .7 + Math.random(), (Math.random() - .5) * 1.4, .3, 2.6, 1.2, .82, .82, .88, .36); }
      if (C === Road.car && (C.st = (C.st || 0) - dt) < 0) { C.st = .2; snd('skid', clamp((sl - 3) / 7)); }
    }
  }

  /* ---- getting in and out ---- */
  Road.enter = function (C) {
    this.car = C; Pl.mode = 'road'; Pl.homeRoof = false; Pl.glide = 0; Pl.vx = Pl.vz = Pl.vy = 0; Pl.free = 0;
    C.vx = C.vz = C.v = 0; snd('door'); snd('engine', true);
    0 && VC.UI.hint(`${In.touch ? 'Stick to drive and steer.' : In.pad ? 'Triggers drive, stick steers.' : 'W and S drive, A and D steer.'} ${In.touch ? 'Hold Down' : In.pad ? 'Hold B' : 'Hold C'} for the handbrake. It has tyres: no flying.`, 9);
    VC.UI.riding && VC.UI.riding(C);
  };
  Road.leave = function () {
    const C = this.car; if (!C) return; this.car = null; Pl.mode = 'foot'; snd('engine', false); snd('door');
    const a = C.h - PI / 2, q = { x: C.x + Math.sin(a) * 2.3, z: C.z + Math.cos(a) * 2.3 };
    City.push(q, .35, C.y + .4, C.y + 1.6);
    Pl.x = q.x; Pl.z = q.z; Pl.y = City.floor(q.x, q.z, C.y + 1.2); Pl.vx = Pl.vz = Pl.vy = 0; Pl.ground = true;
    Pl.h = C.h; Pl.yaw = C.h + PI; C.vx = C.vz = C.v = 0; C.steer = 0;
    if (this.race && this.race.on) this.quit('You walk away from the race.');
    if (this.job) this.clock(true);
  };

  /* ---- racing ---- */
  Road.start = function (r) {
    const C = this.car;
    this.race = { r, cp: 1, t: -3.05, on: true, best: this.best[r.id] || 0 };
    const rv = this.rival, a = r.sh;
    rv.x = r.sx + Math.cos(a) * 2.6; rv.z = r.sz - Math.sin(a) * 2.6; rv.h = a; rv.y = City.floor(rv.x, rv.z, 2);
    rv.vx = rv.vz = rv.v = 0; rv.cp = 1; rv.G.visible = true; rv.done = 0;
    C.x = r.sx - Math.cos(a) * 2.6; C.z = r.sz + Math.sin(a) * 2.6; C.h = a; C.y = City.floor(C.x, C.z, 2); C.vx = C.vz = C.v = 0;
    say(r.name, `${r.tag}. Dex is in the other car.`); snd('whistle');
  };
  Road.quit = function (why) { if (this.rival) this.rival.G.visible = false; this.race = null; if (why) say(why, 'No hard feelings. The line is still there.'); };
  function raceStep(dt) {
    const S = Road.race, C = Road.car; if (!S || !C) return;
    const was = S.t; S.t += dt;
    if (was < 0) { const n = Math.ceil(-S.t), p = Math.ceil(-was); if (n !== p && n >= 0) snd(n ? 'ui' : 'find'); if (S.t >= 0 && was < 0) say('Go.'); }
    const pts = S.r.pts, g = pts[S.cp];
    if (g && Math.hypot(C.x - g.x, C.z - g.z) < 9.5 && C.y < 9) {
      S.cp++; snd('ding', { x: g.x, z: g.z });
      if (S.cp >= pts.length) return finish(S, C);
    }
    const rv = Road.rival;
    if (S.t > 0 && !rv.done) {
      drive_ai(rv, pts, dt);
      if (rv.cp >= pts.length) { rv.done = S.t; say('Dex is through.', 'The gates are still open.'); }
    } else if (S.t <= 0) { rv.vx *= .8; rv.vz *= .8; move(rv, dt); }
  }
  function finish(S, C) {
    const T = S.t, r = S.r, rv = Road.rival, won = !rv.done || T < rv.done;
    let pay = won ? r.pay : Math.round(r.pay * .35), note = won ? 'You beat Dex.' : `Dex had ${(T - rv.done).toFixed(1)} s on you.`;
    const b = Road.best[r.id];
    if (!b || T < b) { Road.best[r.id] = Math.round(T * 100) / 100; pay += 25; note += b ? ' A new best time, and a bonus.' : ' First time round, and a bonus.'; }
    Gear.have += pay; Gear.keep(); Road.earned += pay; Road.keep();
    say(`${r.name}, ${T.toFixed(2)} s`, `${note} ${pay} credits.`); snd('keep');
    rv.G.visible = false; Road.race = null;
  }
  function drive_ai(C, pts, dt) {
    const g = pts[C.cp]; if (!g) { C.vx *= .96; C.vz *= .96; move(C, dt); return; }
    const dx = g.x - C.x, dz = g.z - C.z, D = Math.hypot(dx, dz);
    if (D < 11) { C.cp++; }
    const bear = Math.atan2(dx, dz), err = angDiff(C.h, bear);
    const n2 = pts[C.cp + 1], turn = n2 ? Math.abs(angDiff(bear, Math.atan2(n2.x - g.x, n2.z - g.z))) : 0;
    const want = C.top * (.95 - .5 * clamp(turn / 1.5) * clamp(1 - (D - 14) / 40)) * .92;
    const gas = C.v < want ? 1 : C.v > want + 4 ? -.6 : 0;
    physics(C, dt, gas, clamp(-err * 2.1, -1, 1), false); move(C, dt); tyres(C, dt);
  }

  /* ---- the cab shift ---- */
  const WHO = ['a man with a cello', 'a woman in a wet coat', 'two robots and a ladder', 'a cook on her break', 'a man holding a cake', 'somebody late for a shift', 'a courier with a dented box', 'a tired musician', 'a robot carrying a fish'];
  const WORD = ['Nice driving.', 'You took the quiet way. I noticed.', 'Keep the change.', 'Smoothest ride all week.', 'You know the city.'];
  function farSpot(from, lo, hi) {
    for (let k = 0; k < 400; k++) {
      const keys = Object.keys(adj), q = keys[Math.floor(Math.random() * keys.length)], a = Math.floor(q / 64), b = q % 64;
      const x = nx(a), z = nx(b), d = Math.hypot(x - from.x, z - from.z);
      if (d < lo || d > hi) continue;
      const s = spotOn(x + (Math.random() - .5) * 40, z + (Math.random() - .5) * 40);
      if (Math.hypot(s.x - from.x, s.z - from.z) < lo) continue;
      return s;
    }
    return spotOn(from.x + 200, from.z + 120);
  }
  Road.clock = function (off) {
    if (off) {
      const J = this.job; this.job = null; if (!J) return;
      if (J.who) { const i = Life.extras.indexOf(J.who); if (i >= 0) Life.extras.splice(i, 1); }
      say('Shift over.', J.n ? `${J.n} fare${J.n > 1 ? 's' : ''}, ${J.paid} credits.` : 'Nobody got in. It happens.');
      return;
    }
    this.job = { n: 0, paid: 0, bumps: 0, rider: null, who: null };
    say('On shift.', 'The dispatcher finds you somebody. Pull up close and stop.');
    fare();
  };
  function fare() {
    const J = Road.job, C = Road.car; if (!J || !C) return;
    const p = farSpot(C, 120, 620);
    J.at = p; J.rider = null; J.bumps = 0; J.who = Life.place(p.x - Math.sin(p.h + PI / 2) * 2.6, p.z - Math.cos(p.h + PI / 2) * 2.6, p.h + PI / 2, 0, { y: City.floor(p.x, p.z, 2) + CURB, set: { still: true } });
    J.name = WHO[Math.floor(Math.random() * WHO.length)];
    say('Fare waiting', `${J.name}, ${Math.round(Math.hypot(p.x - C.x, p.z - C.z) / 10) * 10} m away.`);
    snd('ui');
  }
  function jobStep(dt) {
    const J = Road.job, C = Road.car; if (!J || !C) return;
    const sp = Math.hypot(C.vx, C.vz), at = J.at;
    if (!at) return;
    const d = Math.hypot(C.x - at.x, C.z - at.z);
    if (!J.rider) {
      if (d < 8 && sp < 4.5) {
        if (J.who) { const i = Life.extras.indexOf(J.who); if (i >= 0) Life.extras.splice(i, 1); J.who = null; }
        const to = farSpot(C, 220, 980);
        J.rider = { from: { x: C.x, z: C.z }, to, t: 0 }; J.at = to; J.bumps = 0;
        J.far = Math.hypot(to.x - C.x, to.z - C.z); J.par = J.far / 17 + 22;
        snd('door'); say(`${J.name[0].toUpperCase()}${J.name.slice(1)} gets in.`, `Going ${Math.round(J.far / 10) * 10} m. Meter is running.`);
      }
    } else {
      J.rider.t += dt;
      if (d < 8 && sp < 4.5) {
        const base = Math.round(9 + J.far / 16), quick = J.rider.t < J.par, tip = (quick ? Math.round(base * .3) : 0) + (J.bumps === 0 ? 6 : 0);
        Gear.have += base + tip; Gear.keep(); J.paid += base + tip; J.n++; Road.fares++; Road.earned += base + tip; Road.keep();
        snd('door'); snd('keep');
        say(`${base + tip} credits`, tip ? `${J.bumps === 0 ? WORD[Math.floor(Math.random() * WORD.length)] + ' ' : ''}Fare ${base}, tip ${tip}.` : `Fare ${base}. ${J.bumps > 2 ? 'No tip. You hit things.' : 'No tip today.'}`);
        const w = Life.place(at.x - Math.sin(at.h + PI / 2) * 2.8, at.z - Math.cos(at.h + PI / 2) * 2.8, at.h - PI / 2, 0, { y: City.floor(at.x, at.z, 2) + CURB, set: { still: true } });
        setTimeout(() => { const i = Life.extras.indexOf(w); if (i >= 0) Life.extras.splice(i, 1); }, 22000);
        J.rider = null; J.at = null;
        setTimeout(() => { if (Road.job === J && Road.car === C) fare(); }, 2600);
      }
    }
  }

  /* ---- heat ---- */
  Road.level = () => Road.heat >= 78 ? 3 : Road.heat >= 46 ? 2 : Road.heat >= 20 ? 1 : 0;
  Road.crime = function (n, why) { return;
    const was = this.level(); this.heat = Math.min(100, this.heat + n); this.cool = 0;
    const now = this.level();
    if (now > was) { snd('siren'); say(now === 1 ? 'Somebody called it in.' : now === 2 ? 'Second unit responding.' : 'Every car in the district.', why || 'Lose them, or stop and take it.'); }
    else if (why) say(why, 'They are looking.');
  };
  function repaint(C, rgb) {
    const a = C.body.geometry.attributes.aCol, f = C.body.geometry.attributes.aFx, n = a.count;
    for (let i = 0; i < n; i++) if (f.array[i * 4 + 3] > 200) { a.array[i * 4] = rgb[0] * 255; a.array[i * 4 + 1] = rgb[1] * 255; a.array[i * 4 + 2] = rgb[2] * 255; }
    a.needsUpdate = true;
  }
  Road.breakIn = function (C) {
    C.locked = false; this.took++; this.keep();
    snd('glass'); this.crime(26, 'The window goes in.');
    this.enter(C);
  };
  // the oldest trick in the city: wait for the traffic to stop
  Road.hijack = function (q) {
    const free = this.loose.filter(v => v !== this.car);
    const V = free.find(v => v.id === 'sedan' && Math.hypot(v.x - q.x, v.z - q.z) > 60) || free[0];
    if (!V) return;
    repaint(V, q.col); V.x = q.x; V.z = q.z; V.h = q.h; V.y = City.floor(q.x, q.z, 2); V.vx = V.vz = V.v = 0; V.locked = false;
    q.live = false;
    const p = Life.place(q.x - Math.sin(q.h) * 2.4, q.z - Math.cos(q.h) * 2.4, q.h + PI, 3, { y: City.floor(q.x, q.z, 2), set: { still: true } });
    setTimeout(() => { const i = Life.extras.indexOf(p); if (i >= 0) Life.extras.splice(i, 1); }, 14000);
    snd('honk', q); this.crime(38, 'The driver gets out and runs.');
    say('It drops onto its wheels.', 'The lift fans were never the point.');
    this.enter(V);
  };
  Road.bust = function () {
    const C = this.car, fine = Math.min(Math.max(40, this.heat | 0), Math.max(0, Gear.have));
    Gear.have -= fine; Gear.keep(); this.busts++;
    if (C) { if (C.loose) { const p = C.park; C.x = p[0]; C.z = p[1]; C.h = p[2]; C.y = City.floor(C.x, C.z, 2); C.locked = true; } this.leave(); }
    this.heat = 0; for (const q of this.cops) { q.live = false; q.G.visible = false; q.bl.on = 0; }
    if (this.race) this.quit();
    const n = nodeAt(Pl.x, Pl.z), sp = spotOn(nx(n[0]), nx(n[1]));
    VC.UI.fade(() => { Pl.x = sp.x - Math.sin(sp.h + PI / 2) * 7; Pl.z = sp.z - Math.cos(sp.h + PI / 2) * 7; Pl.y = City.floor(Pl.x, Pl.z, 3); Pl.vx = Pl.vz = Pl.vy = 0; Pl.mode = 'foot'; Pl.ground = true; });
    say('Vesper PD', `${fine} credits, and a long wait on a plastic chair. You are free to go.`);
    this.keep();
  };
  function copSpawn() {
    const want = Road.level(), on = Road.cops.filter(c => c.live).length;
    if (on >= want || Life.t < (Road.spawnAt || 0)) return;
    Road.spawnAt = Life.t + 2.2;
    const C = Road.cops.find(c => !c.live); if (!C) return;
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * TAU, d = 100 + Math.random() * 60, sp = spotOn(Pl.x + Math.sin(a) * d, Pl.z + Math.cos(a) * d);
      if (Math.hypot(sp.x - Pl.x, sp.z - Pl.z) < 65) continue;
      C.x = sp.x; C.z = sp.z; C.h = Math.atan2(Pl.x - sp.x, Pl.z - sp.z); C.y = City.floor(C.x, C.z, 2);
      C.vx = C.vz = C.v = 0; C.live = true; C.G.visible = true; C.goal = null; C.bust = 0; return;
    }
  }
  function copStep(C, dt) {
    const tx = Pl.x, tz = Pl.z, D = Math.hypot(tx - C.x, tz - C.z);
    let gx = tx, gz = tz;
    if (D > 55) {                                                   // keep to the roads until they are close
      if (!C.goal || Math.hypot(C.goal[0] - C.x, C.goal[1] - C.z) < 13) {
        const n = nodeAt(C.x, C.z), o = adj[KEY(n[0], n[1])] || [];
        let best = null, bd = 1e9;
        for (const m of o) { const d = Math.hypot(nx(m[0]) - tx, nx(m[1]) - tz); if (d < bd) { bd = d; best = m; } }
        C.goal = best ? [nx(best[0]), nx(best[1])] : null;
      }
      if (C.goal) { gx = C.goal[0]; gz = C.goal[1]; }
    } else C.goal = null;
    const err = angDiff(C.h, Math.atan2(gx - C.x, gz - C.z));
    const want = C.top * (D < 14 ? .25 : D < 40 ? .72 : .95) * (1 - .4 * clamp(Math.abs(err) / 1.4));
    physics(C, dt, C.v < want ? 1 : C.v > want + 4 ? -.7 : 0, clamp(-err * 2.2, -1, 1), false);
    move(C, dt); tyres(C, dt);
    const sp = Math.hypot(Pl.mode === 'road' && Road.car ? Road.car.vx : Pl.vx, Pl.mode === 'road' && Road.car ? Road.car.vz : Pl.vz);
    if (D < 8 && sp < 5.5) { C.bust = (C.bust || 0) + dt; if (C.bust > 1.5) Road.bust(); } else C.bust = 0;
    if (D < 80 && Life.t > (C.st2 || 0)) { C.st2 = Life.t + 2.3; snd('siren'); }
  }
  function lawStep(t, dt) {
    const R = Road;
    if (R.heat > 0) {
      copSpawn();
      let near = 1e9;
      for (const C of R.cops) if (C.live) { copStep(C, dt); near = Math.min(near, Math.hypot(C.x - Pl.x, C.z - Pl.z)); }
      if (near > 135) { R.cool = (R.cool || 0) + dt; if (R.cool > 9) R.heat = Math.max(0, R.heat - 7 * dt); } else R.cool = 0;
      if (R.heat <= 0) { for (const C of R.cops) if (C.live) { C.live = false; C.G.visible = false; C.bl.on = 0; } say('They have given up.', 'For tonight.'); }
      for (const C of R.cops) if (C.live) { const f = Math.sin(t * 9) > 0; C.bl[0] = C.x; C.bl[1] = C.y + 1.8; C.bl[2] = C.z; C.bl[4] = f ? 0xff2a22 : 0x3f7dff; C.bl.on = 1; } else C.bl.on = 0;
    } else for (const C of R.cops) C.bl.on = 0;
  }

  /* ---- what E offers ---- */
  Road.options = function (Pl2, P2) {
    const C = this.car;
    if (C) {
      P2(.1, 'Get off', () => this.leave());
      return;
    }
    for (const q of this.cars) if (Math.hypot(Pl2.x - q.x, Pl2.z - q.z) < 3.8 && Math.abs(Pl2.y - q.y) < 1.8) { P2(.9, q.two ? 'Ride the bike' : `Get in ${q.name}`, () => this.enter(q)); break; }
    for (const q of this.loose) if (Math.hypot(Pl2.x - q.x, Pl2.z - q.z) < 3.8 && Math.abs(Pl2.y - q.y) < 1.8) { P2(.95, q.two ? 'Ride the bike' : `Get in ${q.name}`, () => q.locked ? this.breakIn(q) : this.enter(q)); break; }
  };

  /* ---- driving, and everything that watches you do it ---- */
  Road.drive = function (dt) {
    const C = this.car; if (!C) return;
    const [ax, ay] = In.axis(), gas = clamp(-ay + (In.gas || 0), -1, 1), hand = !!(In.keys.down || In.down);
    const boost = In.keys.run || In.run;
    if (In.hit.jump && Life.t > (C.hk || 0)) { C.hk = Life.t + .35; snd('honk', { x: C.x, z: C.z, seed: C.id === 'mule' ? .1 : C.id === 'cab' ? .6 : .9 }); VC.Foes && VC.Foes.noise(C.x, C.z, 90); }
    physics(C, dt, gas * (boost && gas > 0 ? 1.18 : 1), ax, hand);
    move(C, dt); tyres(C, dt);
    if (Math.abs(C.x) > 1180 || Math.abs(C.z) > 1180) { C.vx *= .9; C.vz *= .9; if (Life.t > (C.wt || 0)) { C.wt = Life.t + 10; say('The road runs out here.', 'Water, and then a long conversation with a harbour drone.'); } }
    if (City.classAt(C.x, C.z) === 0 && City.ground(C.x, C.z) < -1) {
      snd('splash'); VC.UI.fade(() => { const p = C.park; C.x = p[0]; C.z = p[1]; C.h = p[2]; C.y = City.floor(C.x, C.z, 2); C.vx = C.vz = C.v = C.vy = 0; });
      say('Into the water.', 'It is towed back to where it was parked. Quietly.');
      if (this.race) this.quit('The race goes on without you.');
    }
    Pl.x = C.x; Pl.y = C.y; Pl.z = C.z; Pl.h = C.h;
    if (this.race) raceStep(dt);
    if (this.job) jobStep(dt);
  };

  const E = new THREE.Euler(0, 0, 0, 'YXZ'), W4 = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  Road.update = function (t, dt, cam, Pl2) {
    const c = cam.position;
    for (const C of this.all) {
      const show = Math.hypot(C.x - c.x, C.z - c.z) < 320 && !(C === this.car && Pl2.fp) && (C !== this.rival || !!this.race);
      C.G.visible = show; C.lamp.on = 0;
      if (!show) continue;
      C.G.position.set(C.x, C.y, C.z); E.set(C.pitch, C.h, -C.roll); C.G.quaternion.setFromEuler(E);
      const steer = -C.steer * C.sa;
      const nw = C.W.length; for (let i = 0; i < nw; i++) { const m = C.W[i]; E.set(C.spin, i < nw / 2 ? steer : 0, 0); m.quaternion.setFromEuler(E); }
      if (C === this.car || C === this.rival && this.race) { C.lamp[0] = C.x + Math.sin(C.h) * 3; C.lamp[1] = C.y + .7; C.lamp[2] = C.z + Math.cos(C.h) * 3; C.lamp.on = .25; }
    }
    // skid marks, fading where the rain gets at them
    this.mark.begin();
    for (const m of this.marks) { m.t += dt * (.4 + VC.Sky.wet * 2.6); const k = 1 - m.t / 90; if (k > .05 && Math.hypot(m.x - c.x, m.z - c.z) < 190) this.mark.add(m.x, m.y, m.z, m.h, k, 1, 1, 1, 0); }
    while (this.marks.length && this.marks[0].t > 90) this.marks.shift();
    this.mark.end();
    // gates and beacons
    this.gate.begin(); this.pin.begin(); this.gl.on = 0;
    const S = this.race;
    if (S) {
      const pts = S.r.pts;
      for (let k = 0; k < 3; k++) {
        const g = pts[S.cp + k]; if (!g) break;
        const p0 = pts[S.cp + k - 1] || pts[0], a = Math.atan2(g.x - p0.x, g.z - p0.z);
        const dim = k ? .32 : 1, pulse = k ? 1 : .86 + .14 * Math.sin(t * 5);
        this.gate.add(g.x, City.floor(g.x, g.z, 3) + .02, g.z, a, 1, 1 * dim * pulse, .78 * dim * pulse, .3 * dim, 0);
        if (!k) { this.gl[0] = g.x; this.gl[1] = 5; this.gl[2] = g.z; this.gl.on = .8; }
      }
    }
    const J = this.job;
    if (J && J.at) { const p = J.at, y = City.floor(p.x, p.z, 3), g = J.rider ? [.36, 1, .62] : [1, .8, .3]; this.pin.add(p.x, y + .02, p.z, 0, 1, g[0], g[1], g[2], 0); if (!S) { this.gl[0] = p.x; this.gl[1] = 4; this.gl[2] = p.z; this.gl[4] = J.rider ? 0x5dffc3 : 0xffc94d; this.gl.on = .7; } }
    this.gate.end(); this.pin.end();
    
  };

  // blob shadows, borrowed from the same buffer the hovercar uses
  Road.blobs = function (BP, BK, b) {
    for (const C of this.all) { if (!C.G.visible || b >= 90) continue; BP[b * 4] = C.x; BP[b * 4 + 1] = C.gy ?? C.y; BP[b * 4 + 2] = C.z; BP[b * 4 + 3] = C.h; BK[b++] = 1.7; }
    return b;
  };
}
