/* ============================================================
   2b. POWER - who has light and who does not. One small picture
   of the city, a pixel for every ten metres, that every window,
   sign and lamp reads before it dares to glow
   ============================================================ */
{
  const { clamp, sstep, HALF, P, N, LM } = VC, U = VC.U, S = 220, M = LM / S;
  // the nine boards on the city exchange. ex is where the switch is, relays are what guard it
  VC.ZONES = [
    { id: 'lantern', name: 'Lanternside', tag: 'Home. What is left of it', hex: 0xff9a5c, ex: [0, 60], relays: [[22, 103], [-95, 205]], c: [-20, 130], lv: 1 },
    { id: 'kettle', name: 'Kettle Row', tag: 'Tight lanes. Watch your back', hex: 0xff6f61, ex: [400, 98], relays: [[350, 30], [432, 190], [488, 60]], c: [400, 100], lv: 2 },
    { id: 'starlite', name: 'Starlite Strip', tag: 'The crowd never went home', hex: 0xff5fc4, ex: [-440, 10], relays: [[-411, 88], [-505, -100], [-395, 250]], c: [-450, 100], lv: 2 },
    { id: 'tidewater', name: 'Tidewater Pier', tag: 'Start the lamp and the dead go blind', hex: 0x3fe0ff, ex: [-978, 60], relays: [[-884, 30], [-1010, 130], [-905, 262]], c: [-930, 140], lv: 3 },
    { id: 'gardens', name: 'Atomic Gardens', tag: 'Everything here kept growing', hex: 0x5dffa3, ex: [-600, -636], relays: [[-596, -440], [-700, -560], [-500, -620]], c: [-600, -600], lv: 3 },
    { id: 'bubble', name: 'Bubble Heights', tag: 'Quiet. That is the worst part', hex: 0x9dffe6, ex: [-500, 750], relays: [[-489, 640], [-690, 700], [-330, 800]], c: [-480, 760], lv: 4 },
    { id: 'foundry', name: 'The Foundry', tag: 'The lines are still running', hex: 0xc8895a, ex: [650, 650], relays: [[610, 610], [790, 560], [560, 790]], c: [680, 640], lv: 5 },
    { id: 'perigee', name: 'Perigee Field', tag: 'The last boat never left', hex: 0xb58cff, ex: [748, -730], relays: [[640, -634], [540, -222], [900, -660]], c: [700, -640], lv: 5 },
    { id: 'crown', name: 'The Crown', tag: 'He is watching', hex: 0xffc94d, ex: [50, -212], relays: [[-196, -300], [196, -400], [-50, -388]], c: [0, -330], lv: 6 }
  ];
  const Z = VC.ZONES, id = new Uint8Array(S * S), val = new Float32Array(S * S), px = new Uint8Array(S * S);
  const Pw = VC.Power = { zones: Z, on: Z.map(() => 0), wave: [], spots: [], n: 0, dirty: true };
  const HOMEZ = { lantern: 0, accord: 0, kettle: 1, starlite: 2, tidewater: 3, gardens: 4, bubble: 5, foundry: 6, perigee: 7, moonlight: 7, crown: 8 };
  const zoneOf = (x, z) => { const c = VC.City.at(x, z), k = HOMEZ[c.d]; if (k !== undefined && !(c.water)) return k; let b = 0, bd = 1e9; Z.forEach((q, i) => { if (i === 3) return; const d = Math.hypot(q.c[0] - x, q.c[1] - z) - (i === 8 ? 60 : 0); if (d < bd) { bd = d; b = i; } }); if (x < -885 && Math.abs(z - 100) < 330) b = 3; return b; };
  Pw.zone = (x, z) => { const a = Math.floor((x + LM / 2) / M), b = Math.floor((z + LM / 2) / M); return a < 0 || b < 0 || a >= S || b >= S ? 0 : id[b * S + a]; };
  Pw.at = (x, z) => { const a = Math.floor((x + LM / 2) / M), b = Math.floor((z + LM / 2) / M); return a < 0 || b < 0 || a >= S || b >= S ? 0 : val[b * S + a]; };
  Pw.build = function () {
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) id[b * S + a] = zoneOf((a + .5) * M - LM / 2, (b + .5) * M - LM / 2);
    const t = this.tex = new THREE.DataTexture(px, S, S, THREE.RedFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uPw.value = t; this.paint();
  };
  // a pool of light that does not depend on the district: a relay, the hotel, a lamp somebody mended
  Pw.spot = function (x, z, r, sec = 2.5) { const s = { x, z, r, k: sec ? 0 : 1, s: sec || 1 }; this.spots.push(s); this.dirty = true; return s; };
  Pw.light = function (i, x, z, quick) { if (this.on[i]) return; this.on[i] = 1; if (quick) { this.n = this.on.reduce((a, b) => a + b, 0); this.wave[i] = null; } else this.wave[i] = { x, z, r: 0, t: 0 }; this.dirty = true; };
  Pw.paint = function () {
    const W = this.wave, on = this.on, sp = this.spots; let k = 0;
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++, k++) {
      const z = id[k], x = (a + .5) * M - LM / 2, y = (b + .5) * M - LM / 2; let v = 0;
      if (on[z]) { const w = W[z]; v = w ? clamp((w.r - Math.hypot(x - w.x, y - w.z)) / 55) : 1; }
      if (v < 1) for (const s of sp) { const R = s.r * s.k, dx = x - s.x, dy = y - s.z; if (Math.abs(dx) > R + 10 || Math.abs(dy) > R + 10) continue; const q = clamp((R - Math.hypot(dx, dy)) / 9 + .5) * Math.min(1, s.k * 1.3); if (q > v) v = q; }
      val[k] = v; px[k] = v * 255;
    }
    this.tex.needsUpdate = true;
  };
  Pw.update = function (dt) {
    let live = this.dirty; this.dirty = false;
    for (const s of this.spots) if (s.k < 1) { s.k = Math.min(1, s.k + dt / s.s); live = true; }
    this.wave.forEach((w, i) => { if (!w) return; w.t += dt; w.r += dt * (45 + w.t * 26); live = true; if (w.r > 1500) { this.wave[i] = null; } });
    if (live) this.paint(); this.n = this.on.reduce((a, b) => a + b, 0); U.uLitN.value = VC.damp(U.uLitN.value, this.n / 9, .6, dt);
  };
}
