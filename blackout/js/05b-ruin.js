/* ============================================================
   5b. RUIN - what twenty-two years does to a street: wrecks,
   rubble, grass through the paving, fires somebody lit, the
   airship where it came down
   ============================================================ */
{
  const { City, Geo, PI, TAU, clamp, lerp, rng, hash, N, P, HALF, CURB } = VC, U = VC.U;
  const Ruin = VC.Ruin = { fires: [], wrecks: [] };
  // the same bodies again, drawn only for the torch's shadow
  VC.mat.instDepth = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute vec4 iPos;attribute float iSc;varying vec3 vP;void main(){float c=cos(iPos.w),s=sin(iPos.w);vec3 p=position*iSc;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iPos.xyz;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 vP;uniform vec4 uFP;void main(){gl_FragColor=vec4(distance(vP,uFP.xyz)*.01,0.,0.,1.);}' });
  VC.mat.solidDepth = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: VC.mat.instDepth.fragmentShader });

  /* ---- cars that stopped where they were ---- */
  const RUST = [0x5a3420, 0x6b3f26, 0x452a1d, 0x70492e];
  function wreck(g, kind, R) {
    const paint = [0xffffff, 0xffffff, 0xffffff], c = h => g.c(h, 0, .12, 0, 0, h === 0xffffff ? 1 : 0), tilt = R.r(-.05, .05); g.push().t(0, -.16, 0).rz(tilt).rx(R.r(-.03, .03));
    const van = kind === 1, secs = van ? [[-2.5, .9, .4, 1.95, 4], [-2.3, 1.04, .32, 2.14, 5], [1, 1.04, .32, 2.14, 5], [1.9, .98, .34, 1.5, 4], [2.4, .8, .42, 1, 3]] : [[-2.45, .5, .5, .74, 3], [-2.25, .88, .34, .94, 3.2], [-1.2, .98, .30, .96, 3.2], [0, 1.0, .30, .90, 3.2], [1.2, .98, .31, .88, 3.2], [2.1, .84, .36, .80, 3], [2.42, .5, .44, .66, 3]];
    c(0xffffff).loft(secs, 16); g.c(0x0a0b0c, 0, .1);
    if (!van) { // a cabin with the glass gone: pillars and a roof, black inside
      g.loft([[-1.25, .78, .86, .92, 3], [.9, .74, .84, .90, 3]], 10); c(0xffffff); for (const s of [-1, 1]) { g.pipe([[s * .78, .88, .98], [s * .62, 1.42, .28], [s * .62, 1.44, -.62], [s * .74, .92, -1.36]], .045, 5); g.bar([s * .8, .9, -.2], [s * .62, 1.43, -.18], .04, 5); } g.loft([[-.70, .60, 1.40, 1.47, 3], [-.2, .66, 1.42, 1.50, 3], [.32, .60, 1.39, 1.46, 3]], 10);
      g.c(0x3a2a20, 0, .1); for (const s of [-1, 1]) g.push().t(s * .36, .92, -.38).rx(-.2).bx(0, .12, 0, .5, .46, .14).pop(); g.c(0x1b1c1e).torus(.36, 1.02, .46, .17, .018, 14, 4, 'z');
    } else { g.c(0x0a0b0c); for (const s of [-1, 1]) g.bx(s * 1.045, 1.5, .5, .02, .62, .8); g.push().t(0, 1.42, 1.66).rx(-.72).loft([[-.05, .86, -.4, .36, 4], [.05, .8, -.36, .32, 4]], 10).pop(); c(0xffffff).push().t(-.52, 1.2, -2.5).ry(1.0).bx(-.5, 0, 0, 1.0, 1.6, .06).pop(); }
    g.c(0x141517, 0, .1); for (const s of [-1, 1]) { g.push().t(s * .6, .58, 2.33).rx(-PI / 2).lathe(0, 0, 0, [[.14, 0], [.09, .02], [0, .0]], 9).pop(); g.bx(s * .66, .66, -2.42, .26, .14, .05); } g.c(0x55585a, 0, .4).pipe([[-.8, .48, 2.24], [-.4, .43, 2.46], [.45, .30, 2.5], [.84, .16, 2.36]], .055, 6);
    if (!van && R.chance(.6)) c(0xffffff).push().t(.99, .66, .62).ry(-1.05).bx(0, 0, -.52, .05, .52, 1.05).pop(); if (!van && R.chance(.5)) c(0xffffff).push().t(0, .86, 1.12).rx(-.75).bx(0, 0, .62, 1.6, .05, 1.2).pop();
    g.c(0x1d1f22, 0, .1); for (const [x, z] of [[-.86, 1.5], [.86, 1.5], [-.86, -1.5], [.86, -1.5]]) if (R.chance(.7)) g.push().t(x, .28, z).rz(PI / 2 + R.r(-.25, .25)).torus(0, 0, 0, .22, .08, 12, 5).pop(); g.pop();
    for (let i = 0; i < g.nv; i++) { const k = i * 4; if (g.fx[k + 3] > 200) { const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2], n = hash(Math.floor(x * 5), Math.floor(y * 5), Math.floor(z * 5)); if (n < .36 + (y < .5 ? .3 : 0)) { const h = RUST[Math.floor(n * 97) % 4]; g.col[k] = h >> 16; g.col[k + 1] = h >> 8 & 255; g.col[k + 2] = h & 255; g.fx[k + 3] = 0; } } }
  }
  const COL = [[.44, .16, .13], [.20, .34, .33], [.46, .40, .24], [.42, .40, .36], [.20, .26, .36], [.36, .22, .14], [.24, .25, .27]];

  Ruin.plan = function () { // before the meshes are made: things that use the street furniture system
    const R = rng(2222), prop = City.prop, clear = (x, z, r) => !City.push({ x, z }, r, .3, 1.8);
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) for (const v of [0, 1]) {
      if (v ? !City.roadV(a, b) : !City.roadH(a, b)) continue; const X = a * P - HALF, Z = b * P - HALF, at = (u, o) => v ? [X + o, Z + u] : [X + u, Z + o], dir = v ? 0 : PI / 2;
      const n = R.chance(.72) ? R.i(1, 4) : 0; for (let k = 0; k < n; k++) { const u = R.r(16, 84), side = R.chance(.72), o = (R.chance(.5) ? 1 : -1) * (side ? R.r(5.8, 7.2) : R.r(1, 5)), [x, z] = at(u, o); if (Math.hypot(x - 42, z - 92) < 16 || !clear(x, z, 2.6)) continue; const h = dir + (o > 0 ? 0 : PI) + (side ? R.r(-.12, .12) : R.r(-1.3, 1.3)), kd = R.chance(.26) ? 1 : 0; this.wrecks.push({ x, z, h, k: kd * 2 + R.i(0, 1), c: COL[R.i(0, 6)], y: 0 }); const s = Math.sin(h), c = Math.cos(h); for (const e of [-1.35, 0, 1.35]) City.colR(x + s * e, z + c * e, 1.0, 0, kd ? 1.95 : .82, { low: 1 }); }
      if (R.chance(.42)) { const [x, z] = at(R.r(20, 80), R.r(-8, 8)); if (clear(x, z, 1)) prop('rubble', x, 0, z, R() * TAU, R.r(.7, 1.5)); }
      if (R.chance(.13)) { const u = R.r(24, 76); for (let k = -3; k <= 3; k++) { if (R.chance(.3)) continue; const [x, z] = at(u + R.r(-.5, .5), k * 2.5); if (clear(x, z, .9)) { const h = (v ? 0 : PI / 2) + R.r(-.35, .35); prop('barrier', x, 0, z, h, 1); City.colR(x, z, .55, 0, 1.05, { low: 1, thin: 1 }); } } }
      for (const s of [-1, 1]) for (let u = 13; u < 88; u += R.r(1.3, 4.6)) { const [x, z] = at(u, s * (8.72 + R.r(-.25, .25))); prop('grass', x, 0, z, R() * TAU, R.r(.5, 1.25), [0x8f9a70, 0xa9a070, 0x7f9068, 0xc0a878][R.i(0, 3)]); if (R.chance(.35)) { const [x2, z2] = at(u + R.r(-1, 1), s * R.r(9.4, 14)); prop('grass', x2, CURB, z2, R() * TAU, R.r(.5, 1.1), 0x8f9a70); } }
      for (let k = 0; k < 7; k++) { const [x, z] = at(R.r(12, 88), R.r(-8, 8)); if (R.chance(.6)) prop('grass', x, 0, z, R() * TAU, R.r(.4, .9), 0xa09a68); }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = City.cell(i, j); if (c.water) continue; const x0 = i * P - HALF, z0 = j * P - HALF, wild = c.d === 'gardens' ? 60 : c.d === 'bubble' ? 46 : c.d === 'accord' ? 26 : c.g ? 14 : 6; for (let k = 0; k < wild; k++) { const x = x0 + R.r(10, 90), z = z0 + R.r(10, 90); if (Math.hypot(x, z) < 50 || !clear(x, z, .3)) continue; prop('grass', x, CURB, z, R() * TAU, R.r(.7, 1.7), [0x8f9a70, 0x7f9068, 0xa9a070][R.i(0, 2)]); } for (let k = 0; k < 3; k++) { const s = R.i(0, 3), u = R.r(18, 82), x = s < 2 ? x0 + u : x0 + (s === 2 ? 13.4 : 86.6), z = s < 2 ? z0 + (s ? 13.4 : 86.6) : z0 + u; if (R.chance(.7) && clear(x, z, .8)) prop(R.chance(.5) ? 'bags' : 'rubble', x, CURB, z, R() * TAU, R.r(.7, 1.1)); } }
    // fires in drums, at a few corners
    for (let k = 0; k < 4000 && this.fires.length < 30; k++) { const x = R.r(-880, 930), z = R.r(-880, 930), q = City.classAt(x, z); if (q < 2 || !clear(x, z, 1.1) || City.floor(x, z, 2) > .5 || this.fires.some(f => Math.hypot(f[0] - x, f[2] - z) < 120) || Math.hypot(x - 50, z - 110) < 40) continue; this.fires.push([x, City.floor(x, z, 2), z]); City.colR(x, z, .36, 0, .9, { low: 1 }); }
  };

  Ruin.build = function (scene) {
    const R = rng(77), W = this.flocks = []; for (let k = 0; k < 4; k++) { const g = new Geo('solid', 4000); wreck(g, k >> 1, rng(50 + k)); const f = new VC.Flock(g.build(), 70, VC.mat.inst, true); f.mesh.layers.enable(3); f.mesh.userData.depth = VC.mat.instDepth; VC.eng.casters.push(f.mesh); scene.add(f.mesh); W.push(f); }
    // drums, and the fire in them
    const d = new Geo('solid', 3000), fl = new Geo('solid', 3000);
    for (const [x, y, z] of this.fires) {
      d.c(0x4a2c1c, 0, .15).lathe(x, y, z, [[.30, 0], [.31, .28], [.29, .3], [.31, .58], [.29, .6], [.30, .86], [.26, .86], [.25, .5]], 14); d.c(0xff7a2a, .5).lathe(x, y, z, [[.25, .62], [0, .66]], 12); for (let k = 0; k < 5; k++) { const a = k * 2.3; d.c(0x2a1a10).bar([x, y + .5, z], [x + Math.cos(a) * .3, y + 1.0 + (k % 3) * .06, z + Math.sin(a) * .3], .025, 4); }
      for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? .13 : 0; fl.c([0xff8a3c, 0xffc94d, 0xff5a2a][k % 3], .7); fl.X[0] = 200; fl.X[1] = 255; fl.X[2] = 0; fl.lathe(x + Math.cos(a) * r, y + .62, z + Math.sin(a) * r, [[.12 - k * .008, 0], [.15 - k * .008, .16], [.075, .5], [0, .98 - k * .07]], 7); }
      const L = [x, y + 1.35, z, 12, 0xff8a40, 2.4]; L.live = 1; City.lights.push(L); L.fire = 1; (this.fl = this.fl || []).push(L);
    }
    const dm = new THREE.Mesh(d.build(), VC.mat.live); dm.frustumCulled = false; dm.layers.enable(1); dm.layers.enable(3); dm.userData.depth = VC.mat.solidDepth; VC.eng.casters.push(dm); scene.add(dm);
    const m = VC.holoMat('float w=max(0.,p.y-.75);p.x+=sin(uTime*7.+p.y*9.+p.z*20.)*.12*w;p.z+=cos(uTime*6.1+p.y*8.+p.x*20.)*.12*w;p.y+=.10*w*sin(uTime*11.+p.x*30.+p.z*17.);', true); m.uniforms.uAmp.value = 1.7; const fm = new THREE.Mesh(fl.build(), m); fm.frustumCulled = false; fm.renderOrder = 9; fm.layers.enable(1); scene.add(fm);
    // power lines that came down, and creeper hanging off whatever still stands
    const g = new Geo('solid', 60000), sag = (a, b, s, r, n = 12) => { const p = []; for (let k = 0; k <= n; k++) { const t = k / n; p.push([lerp(a[0], b[0], t), Math.max(.02, lerp(a[1], b[1], t) - s * 4 * t * (1 - t)), lerp(a[2], b[2], t)]); } g.pipe(p, r, 4); };
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) for (const v of [0, 1]) { if ((v ? !City.roadV(a, b) : !City.roadH(a, b)) || !R.chance(.55)) continue; const X = a * P - HALF, Z = b * P - HALF, at = (u, o, y) => v ? [X + o, y, Z + u] : [X + u, y, Z + o]; for (let k = 0; k < R.i(1, 3); k++) { const u = R.r(15, 85), w = R.r(-14, 14), down = R.chance(.35); g.c(0x101214); const A = at(u, -14.4, R.r(6.5, 11)), B = down ? at(u + w * .5, R.r(-3, 4), .03) : at(u + w, 14.4, R.r(6.5, 11)); sag(A, B, down ? R.r(.2, 1) : R.r(1.2, 3), .028); if (!down) for (let q = 0; q < 5; q++) { const t = R.r(.12, .88), x = lerp(A[0], B[0], t), z = lerp(A[2], B[2], t), y = lerp(A[1], B[1], t) - 2 * 4 * t * (1 - t) * .8, L = R.r(.5, 2.1); g.c([0x26371c, 0x33482a, 0x3d4a20][q % 3]); g.pipe([[x, y, z], [x + .07, y - L * .5, z], [x, y - L, z + .06]], [.03, .022, .01], 3); for (let e = 0; e < 5; e++) { const yy = y - L * (e + .5) / 5, c = R() * 6; g.quad([x, yy, z], [x + Math.cos(c) * .16, yy - .07, z + Math.sin(c) * .16], [x + Math.cos(c) * .2, yy - .18, z + Math.sin(c) * .2], [x + .02, yy - .14, z]); } } } }
    // the 6.15, halfway down from the track by the basin
    const lm = new THREE.Mesh(g.build(), VC.mat.solid2); lm.frustumCulled = false; scene.add(lm);
    const cg = VC.Rail.nose.g, tg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aCol', 'aFx']) tg.setAttribute(k, cg.attributes[k]); tg.setIndex(cg.index); const tr = new THREE.Mesh(tg, VC.mat.solid2); tr.frustumCulled = false; tr.position.set(-34, 8.2, 97.5); tr.rotation.set(1.02, PI / 2 + .12, .22, 'YXZ'); tr.layers.enable(1); tr.layers.enable(3); tr.userData.depth = VC.mat.solidDepth; VC.eng.casters.push(tr); scene.add(tr); City.colR(-31, 97.5, 1.7, 0, 5); City.colR(-28.5, 97.5, 1.8, 0, 3.4); City.colR(-34, 97.5, 1.4, 3, 9);
    // where the airship is lying, so nobody walks through it
    for (const [x, z, r, h] of [[-52, -34, 8.6, 18], [-42, -44, 7.6, 14], [-34, -52, 4.6, 9], [-61, -25, 8, 20], [-69, -17, 5.6, 22]]) City.colR(x, z, r, 0, h);
  };
  Ruin.update = function (t, dt, cam) {
    const c = cam.position; for (const f of this.flocks) f.begin(); for (const w of this.wrecks) { const d = (w.x - c.x) ** 2 + (w.z - c.z) ** 2; if (d < 260 * 260) this.flocks[w.k].add(w.x, w.y, w.z, w.h, 1, w.c[0], w.c[1], w.c[2], 0); } for (const f of this.flocks) f.end();
    for (let i = 0; i < this.fl.length; i++) { const L = this.fl[i]; L.on = .78 + .16 * Math.sin(t * 9 + i * 3) + .14 * Math.sin(t * 17.3 + i); if (Math.random() < dt * 5 && Math.hypot(L[0] - c.x, L[2] - c.z) < 60) VC.Life.puff(L[0] + (Math.random() - .5) * .2, L[1] + .4, L[2] + (Math.random() - .5) * .2, .2, 1.3 + Math.random(), .1, .16, .45, 3, .20, .18, .17, .35); if (Math.random() < dt * 4 && Math.hypot(L[0] - c.x, L[2] - c.z) < 40) VC.Life.puff(L[0] + (Math.random() - .5) * .3, L[1] - .1, L[2] + (Math.random() - .5) * .3, (Math.random() - .5) * .8, 1.6 + Math.random() * 1.6, (Math.random() - .5) * .8, .022, -.006, 1.4, 7, 2.4, .6, 1); }
  };
}
