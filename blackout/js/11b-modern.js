/* ============================================================
   11b. MODERN - what the police and the army left behind when
   the lights went out. Made up for this city, not copied from
   any maker. Built by the same tools as his own guns, so they
   sit in the same hands and spin on the same finger
   ============================================================ */
{
  const { M, m_, box, cyl, tube, octTube, prof, ring, screw, buildRevolver } = VC.gunKit, THREE = window.THREE, PI = Math.PI, G = VC.GUNS;
  const K = { poly: m_(0x1b1c1f, .22), steel: m_(0x2b2d32, .60), park: m_(0x34363a, .35), tan: m_(0x7c6c50, .10), dark: M.dark, red: m_(0xa02a20, .15), brass: M.brass, rub: m_(0x141416, .08), dot: Object.assign(m_(0xff3018, 0), { e: 1 }), tri: Object.assign(m_(0x7dff9a, 0), { e: .7 }), gl: m_(0x2a3a5a, .95), wht: m_(0xb8b8b0, .1) };
  const node = (g, x, y, z) => { const n = new THREE.Group(); n.position.set(x, y, z); g.add(n); return n; };
  const trig = (g, f, u) => prof([[f + .006, u], [f + .010, u - .022], [f + .002, u - .040], [f - .004, u - .038], [f + .001, u - .022], [f - .004, u]], .007, K.steel, g, 0, .0008);
  // a hand's worth of grip, raked back; f,u is where it leaves the frame
  const grip = (g, f, u, h, w, d, m) => { prof([[f, u], [f - .012, u - h * .45], [f - .030, u - h], [f - .036 - d, u - h - .004], [f - .022 - d, u - h * .5], [f - .006 - d, u - .01], [f - .004 - d, u]], w, m, g, 0, .005); for (let i = 0; i < 6; i++) { const y = u - h * (.18 + i * .12), x = f - .012 - .20 * (u - y) - d * .45; for (const s of [-1, 1]) box(.002, .006, d * .7, K.dark, s * (w / 2 + .0006), y, -x, g); } };
  const rail = (g, f0, f1, u) => { box(.022, .007, f1 - f0, K.park, 0, u, -(f0 + f1) / 2, g); for (let f = f0 + .012; f < f1 - .004; f += .020) box(.026, .006, .010, K.park, 0, u + .005, -f, g); };

  function pistol() {
    const g = new THREE.Group(), y = .034, sl = node(g, 0, 0, 0), mg = node(g, 0, 0, 0);
    prof([[-.128, .010], [-.128, .050], [-.118, .060], [.186, .060], [.194, .052], [.194, .010]], .044, K.steel, sl, 0, .003); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) box(.0016, .036, .0045, K.dark, s * .0225, .034, .112 - k * .010, sl);
    box(.030, .003, .056, K.dark, .004, .0605, -.010, sl); box(.0016, .022, .056, K.dark, .0224, .046, -.010, sl); tube(.0125, .016, K.steel, 0, y, -.198, sl, 16); tube(.0082, .002, K.dark, 0, y, -.2065, sl, 12); box(.004, .009, .010, K.steel, 0, .066, -.180, sl); box(.0035, .004, .002, K.tri, 0, .067, -.1745, sl); box(.026, .009, .010, K.steel, 0, .066, .116, sl); for (const s of [-1, 1]) box(.0035, .004, .002, K.tri, s * .008, .067, .1215, sl);
    prof([[-.122, .009], [.158, .009], [.158, -.012], [.030, -.016], [.018, -.024], [-.112, -.022], [-.140, .002]], .040, K.poly, g, 0, .003); for (let k = 0; k < 4; k++) box(.034, .005, .008, K.poly, 0, -.016, -.070 - k * .020, g); ring(.000, -.046, .044, .031, .0075, .014, K.poly, g); trig(g, -.004, -.018); grip(g, -.040, -.012, .190, .043, .066, K.poly);
    prof([[-.052, -.02], [-.080, -.190], [-.136, -.196], [-.104, -.02]], .026, K.steel, mg, 0, .001); prof([[-.072, -.200], [-.072, -.212], [-.146, -.220], [-.146, -.206]], .042, K.poly, mg, 0, .003);
    return { g, slide: sl, mag: mg, live: [sl, mg], guard: [0, -.044, .004], mass: [0, .005, -.02], muzzle: [0, y, -.215] };
  }
  function magnum() {
    const m = buildRevolver({ type: 'mag', steel: K.steel, steelF: K.steel, frame: K.steel, guard: K.steel, back: K.rub, strap: true, flute: true, sightBlade: true, barLen: .40, barR: .026, cylR: .062, cylLen: .125, lever: 'none', cart: true, gripLen: .235, gripM: K.rub, sight: K.red, scale: .76 }), g = m.g, by = .02 + .062 * .55;
    prof([[.055, .016], [.44, .016], [.455, .026], [.455, by - .010], [.055, by - .010]], .034, K.steel, g, 0, .003); tube(.007, .29, K.dark, 0, .024, -.235, g, 8); box(.013, .010, .38, K.steel, 0, by + .031, -.262, g); for (let k = 0; k < 6; k++) box(.016, .005, .030, K.dark, 0, by + .0295, -.110 - k * .054, g); return m;
  }
  function pump() {
    const g = new THREE.Group(), y = .030, pm = node(g, 0, 0, 0); prof([[.100, .046], [.100, -.030], [.050, -.040], [-.090, -.038], [-.116, -.012], [-.108, .038], [-.080, .046]], .044, K.park, g, 0, .003);
    tube(.0150, .52, K.steel, 0, y, -.355, g, 20); tube(.0125, .002, K.dark, 0, y, -.6155, g, 14); tube(.0135, .40, K.steel, 0, -.004, -.300, g, 16); tube(.0150, .018, K.steel, 0, -.004, -.505, g, 16); box(.030, .046, .012, K.steel, 0, .012, -.470, g); box(.006, .012, .010, K.dot, 0, y + .020, -.600, g); box(.0018, .022, .066, K.dark, .0226, .014, -.022, g);
    tube(.0255, .16, K.poly, 0, -.004, -.225, pm, 18); for (let k = 0; k < 9; k++) tube(.0272, .006, K.poly, 0, -.004, -.158 - k * .017, pm, 18); for (const s of [-1, 1]) box(.004, .008, .12, K.steel, s * .016, -.002, -.10, pm);
    ring(-.030, -.058, .044, .026, .007, .013, K.poly, g); trig(g, -.034, -.036); prof([[-.104, .034], [-.108, -.028], [-.165, -.056], [-.200, -.060], [-.420, -.122], [-.436, -.118], [-.440, .014], [-.180, .026]], .044, K.poly, g, 0, .006); box(.046, .134, .014, K.rub, 0, -.053, .442, g);
    for (let k = 0; k < 5; k++) { const x = -.0305, z = .055 - k * .026; cyl(.0095, .0095, .050, K.red, x, .008, z, g, 12); cyl(.0100, .0100, .011, K.brass, x, -.020, z, g, 12); } box(.010, .012, .130, K.poly, -.027, -.004, .003, g);
    return { g, pump: pm, live: [pm], muzzle: [0, y, -.630] };
  }
  function smg() {
    const g = new THREE.Group(), y = .044, mg = node(g, 0, 0, 0), bo = node(g, 0, 0, 0); prof([[.235, .072], [.235, .016], [.200, -.002], [-.075, -.002], [-.090, .020], [-.090, .072]], .046, K.park, g, 0, .004); tube(.022, .135, K.poly, 0, y, -.300, g, 18); for (let k = 0; k < 5; k++) for (let a = 0; a < 6; a++) { const b = box(.008, .004, .012, K.dark, Math.cos(a * PI / 3) * .0215, y + Math.sin(a * PI / 3) * .0215, -.255 - k * .022, g); b.rotation.z = a * PI / 3 + PI / 2; }
    tube(.0095, .055, K.steel, 0, y, -.392, g, 14); tube(.0060, .002, K.dark, 0, y, -.4205, g, 10); rail(g, -.07, .22, .075); box(.004, .020, .006, K.steel, 0, .092, -.205, g); box(.024, .018, .006, K.steel, 0, .090, .050, g); box(.012, .010, .024, K.steel, -.030, .058, -.120, bo); box(.0016, .018, .060, K.dark, .0236, .050, -.040, g);
    prof([[.100, .002], [.100, -.050], [.060, -.050], [.058, .002]], .036, K.park, g, 0, .003); prof([[.094, -.03], [.112, -.235], [.074, -.240], [.062, -.03]], .024, K.steel, mg, 0, .002); prof([[.116, -.232], [.116, -.246], [.070, -.250], [.070, -.236]], .030, K.poly, mg, 0, .002);
    ring(-.004, -.024, .038, .024, .007, .012, K.poly, g); trig(g, -.008, -.004); grip(g, -.034, .000, .125, .038, .046, K.poly); cyl(.014, .016, .085, K.poly, 0, -.050, -.185, g, 14); for (const s of [-1, 1]) { const b = tube(.0055, .25, K.steel, s * .017, .034, .205, g, 8); b.position.y = .034; } prof([[-.326, .058], [-.326, -.060], [-.340, -.066], [-.342, .062]], .038, K.rub, g, 0, .004);
    return { g, mag: mg, bolt: bo, live: [mg, bo], muzzle: [0, y, -.435] };
  }
  function rifle() {
    const g = new THREE.Group(), y = .046, mg = node(g, 0, 0, 0), bo = node(g, 0, 0, 0); prof([[.165, .074], [.165, .020], [.120, .004], [-.095, .004], [-.108, .022], [-.108, .066], [-.090, .074]], .044, K.park, g, 0, .004); prof([[.120, .008], [.122, -.034], [.056, -.034], [.050, .008]], .040, K.park, g, 0, .003);
    octTube(.027, .280, K.poly, 0, y, -.305, g); for (let k = 0; k < 6; k++) for (const a of [0, PI / 2, PI, -PI / 2]) { const b = box(.018, .003, .026, K.dark, Math.cos(a) * .0252, y + Math.sin(a) * .0252, -.200 - k * .042, g); b.rotation.z = a + PI / 2; } tube(.0095, .170, K.steel, 0, y, -.525, g, 14); tube(.0135, .046, K.steel, 0, y, -.630, g, 14); for (let k = 0; k < 4; k++) { const b = box(.004, .003, .026, K.dark, Math.cos(k * PI / 2 + .8) * .0132, y + Math.sin(k * PI / 2 + .8) * .0132, -.632, g); b.rotation.z = k * PI / 2 + .8; } tube(.0060, .002, K.dark, 0, y, -.6535, g, 10); prof([[.450, .046], [.470, .096], [.482, .096], [.486, .046]], .010, K.steel, g, 0, .001);
    rail(g, -.09, .155, .078); prof([[.010, .084], [.010, .122], [.056, .122], [.056, .084]], .040, K.poly, g, 0, .003); tube(.0165, .052, K.poly, 0, .124, -.032, g, 18); tube(.0140, .001, K.gl, 0, .124, -.0585, g, 18); tube(.0022, .002, K.dot, 0, .124, -.0595, g, 8); tube(.0140, .001, K.gl, 0, .124, -.0055, g, 18);
    box(.0016, .020, .062, K.dark, .0226, .052, -.030, g); box(.016, .008, .018, K.steel, .028, .060, .070, bo); prof([[.108, -.02], [.128, -.130], [.146, -.186], [.102, -.202], [.080, -.140], [.068, -.02]], .024, K.steel, mg, 0, .002); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) box(.001, .120, .003, K.dark, s * .0126, -.090, -.082 - k * .014, mg);
    ring(-.002, -.020, .040, .024, .007, .012, K.park, g); trig(g, -.006, .002); grip(g, -.036, .004, .130, .036, .050, K.poly); tube(.0165, .190, K.steel, 0, y, .200, g, 16); prof([[-.205, .068], [-.180, .020], [-.215, .002], [-.330, -.052], [-.352, -.052], [-.352, .072], [-.330, .074]], .040, K.poly, g, 0, .005); box(.040, .126, .012, K.rub, 0, .010, .356, g);
    return { g, mag: mg, bolt: bo, live: [mg, bo], muzzle: [0, y, -.670] };
  }
  function machine() {
    const g = new THREE.Group(), y = .050, mg = node(g, 0, 0, 0), bo = node(g, 0, 0, 0); prof([[.190, .086], [.190, .000], [-.120, .000], [-.130, .024], [-.130, .078], [-.112, .086]], .058, K.park, g, 0, .004); box(.054, .012, .180, K.steel, 0, .092, -.030, g); tube(.0290, .280, K.park, 0, y, -.330, g, 18); for (let k = 0; k < 7; k++) for (let a = 0; a < 6; a++) { const b = box(.013, .004, .020, K.dark, Math.cos(a * PI / 3 + .5) * .0282, y + Math.sin(a * PI / 3 + .5) * .0282, -.215 - k * .038, g); b.rotation.z = a * PI / 3 + .5 + PI / 2; } tube(.0135, .200, K.steel, 0, y, -.560, g, 16); tube(.0190, .058, K.steel, 0, y, -.680, g, 16); tube(.0080, .002, K.dark, 0, y, -.7095, g, 10);
    const h = node(g, 0, .150, -.130); tube(.0085, .130, K.poly, 0, 0, 0, h, 10); for (const s of [-1, 1]) box(.010, .056, .010, K.steel, 0, -.028, s * .058, h); for (const s of [-1, 1]) { const b = tube(.0060, .240, K.steel, s * .020, .012, -.520, g, 8); b.rotation.y = s * .06; box(.016, .008, .020, K.steel, s * .030, .010, -.395, g); } box(.004, .032, .008, K.steel, 0, y + .044, -.640, g);
    prof([[.150, -.004], [.150, -.170], [.030, -.170], [.030, -.004]], .092, K.tan, mg, -.010, .006); for (let k = 0; k < 5; k++) box(.002, .130, .008, K.poly, -.058, -.088, -.050 - k * .020, mg); for (let k = 0; k < 8; k++) { const t = k / 7, c = tube(.0062, .050, K.brass, -.036 - Math.sin(t * PI) * .020, .046 - t * .056, -.090, mg, 8); c.rotation.z = 0; tube(.0040, .016, K.wht, c.position.x, c.position.y, -.122, mg, 7); } box(.018, .010, .022, K.steel, .036, .062, .040, bo);
    ring(-.010, -.024, .040, .024, .0075, .013, K.park, g); trig(g, -.014, -.002); grip(g, -.044, .000, .130, .040, .050, K.poly); prof([[-.128, .070], [-.128, .012], [-.200, -.006], [-.380, -.064], [-.400, -.062], [-.400, .064], [-.200, .076]], .046, K.poly, g, 0, .006); box(.046, .130, .014, K.rub, 0, .001, .405, g);
    return { g, mag: mg, bolt: bo, live: [mg, bo], muzzle: [0, y, -.725] };
  }
  function marksman() {
    const g = new THREE.Group(), y = .040, mg = node(g, 0, 0, 0), bo = node(g, 0, 0, 0); prof([[.190, .010], [.480, .004], [.490, -.014], [.470, -.026], [.150, -.036], [.060, -.040], [-.050, -.032], [-.075, .004], [-.080, .024], [.190, .026]], .046, K.tan, g, 0, .005); prof([[-.074, .024], [-.072, -.020], [-.100, -.036], [-.128, -.120], [-.180, -.128], [-.168, -.050], [-.230, -.044], [-.400, -.090], [-.418, -.086], [-.418, .040], [-.360, .046], [-.200, .026]], .044, K.tan, g, 0, .006); box(.044, .126, .014, K.rub, 0, -.023, .424, g);
    tube(.0190, .300, K.steel, 0, y, -.050, g, 18); tube(.0135, .520, K.steel, 0, y, -.460, g, 18); tube(.0185, .060, K.steel, 0, y, -.745, g, 14); for (let k = 0; k < 3; k++) box(.042, .010, .008, K.dark, 0, y, -.728 - k * .016, g); tube(.0068, .002, K.dark, 0, y, -.7755, g, 10);
    tube(.0130, .250, K.steel, 0, .094, -.040, g, 16); tube(.0225, .070, K.steel, 0, .094, -.190, g, 20); tube(.0180, .060, K.steel, 0, .094, .100, g, 20); tube(.0205, .001, K.gl, 0, .094, -.2255, g, 20); tube(.0155, .001, K.gl, 0, .094, .1305, g, 18); cyl(.0110, .0110, .020, K.steel, 0, .114, -.030, g, 12); for (const f of [.040, -.050]) prof([[f - .012, .052], [f - .012, .082], [f + .012, .082], [f + .012, .052]], .024, K.steel, g, 0, .002);
    const b = cyl(.0055, .0055, .046, K.steel, .036, .026, .070, bo, 8); b.rotation.z = -1.0; const kb = tube(.0105, .018, K.steel, .056, .012, .070, bo, 12); kb.rotation.set(0, 0, 0); prof([[.070, -.030], [.072, -.084], [.000, -.088], [-.004, -.030]], .028, K.steel, mg, 0, .002); ring(-.044, -.052, .036, .022, .006, .011, K.steel, g); trig(g, -.048, -.034);
    return { g, mag: mg, bolt: bo, live: [mg, bo], muzzle: [0, y, -.790] };
  }
  const low = [.085, -.058];
  G.push(
    { n: 'Police 9 mm', b: pistol, mod: 1, dmg: 46, cap: 17, reload: 1.25, cool: .135, spread: .0065, smoke: 1, vol: .95, pitch: 1.35, lamp: 1 },
    { n: '.44 Magnum', b: magnum, mod: 1, dmg: 168, cap: 6, reload: 1.5, cool: .34, spread: .0035, smoke: 2, vol: 1.45, pitch: .74, pierce: 3 },
    { n: 'Riot shotgun', b: pump, mod: 1, dmg: 36, pellets: 10, cone: .055, cap: 7, reload: 2.5, cool: .62, spread: .04, smoke: 2, vol: 1.5, pitch: .62, long: 1, lh: .355, fy: .012 },
    { n: 'Submachine gun', b: smg, mod: 1, auto: 1, dmg: 31, cap: 32, reload: 1.6, cool: .068, spread: .010, smoke: 1, vol: .80, pitch: 1.45, long: 1, off: low, lh: .150, fy: -.010 },
    { n: 'Assault rifle', b: rifle, mod: 1, auto: 1, dmg: 56, cap: 30, reload: 1.8, cool: .095, spread: .005, smoke: 1, vol: 1.1, pitch: 1.12, long: 1, off: low, lh: .270, fy: .068, pierce: 2 },
    { n: 'Machine gun', b: machine, mod: 1, auto: 1, dmg: 62, cap: 100, reload: 4.2, cool: .082, spread: .011, smoke: 1, vol: 1.25, pitch: .92, long: 1, off: low, lh: .300, fy: .060, pierce: 2, heavy: 1 },
    { n: 'Marksman rifle', b: marksman, mod: 1, dmg: 420, cap: 5, reload: 2.2, cool: .95, spread: .0002, smoke: 2, vol: 1.5, pitch: .80, long: 1, off: [.070, -.110], lh: .300, fy: .050, pierce: 9, zoom: 1 }
  );
}
