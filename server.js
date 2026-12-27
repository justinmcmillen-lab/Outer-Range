#!/usr/bin/env node
// Outer Range server: serves the game and lets everyone on it share one Territory.
// No packages needed — just Node.js 14 or newer.   Run:  node server.js   (PORT=8080 by default)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = +process.env.PORT || 8080;
const ROOT = __dirname;
const WORLD = process.env.WORLD_FILE || path.join(ROOT, 'world.json');   // where the blocks people build are kept
const DAY_SECONDS = 540;                 // one in-game day, same as the game
const MAX_BLOCKS = 20000, MAX_PLAYERS = 24;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.css': 'text/css', '.ico': 'image/x-icon' };

// ---- the shared world: blocks, and the clock ----
let world = { blocks: {}, scores: {}, startDay: 0.34, startedAt: Date.now() };
try { const w = JSON.parse(fs.readFileSync(WORLD, 'utf8')); if (w && w.blocks) world = Object.assign(world, w); } catch (e) {}
let dirty = false;
if (!world.scores) world.scores = {};
if (!world.chopped) world.chopped = {};   // trees felled in the Wildcat Hills
if (!world.cabins) world.cabins = {};     // log cabins people have raised
if (!world.gold) world.gold = {};         // the Cripple Creek record book: name -> [best single find, all told], in troy ounces
if (!world.claims) world.claims = {};     // claims staked on the creek: name -> [how far along it, 0 stakes / 1 rocker / 2 sluice]
if (!world.lcamps) world.lcamps = {};     // lumber camps in the Big Trees: name -> [x, z, quarter turns, what is built (bits), men]
let heartAt = 0;                          // when the heart of the Blackwood was last stopped
// mini-game records: lower is better for the barrels and the cans, higher for the bison rodeo
const GAMES = { barrels: { n: 'Barrel race', low: true, min: 5, max: 90 }, cans: { n: 'Tin-can shootout', low: true, min: 1, max: 120 }, rodeo: { n: 'Bison rodeo', low: false, min: 0, max: 8 } };
function addScore(name, g, v) {
  const G = GAMES[g]; const L = (world.scores[g] = world.scores[g] || []);
  const i = L.findIndex(e => e[0] === name);
  if (i >= 0) { if (G.low ? v >= L[i][1] : v <= L[i][1]) return false; L.splice(i, 1); }
  L.push([name, v]); L.sort((a, b) => G.low ? a[1] - b[1] : b[1] - a[1]); L.length = Math.min(L.length, 10); dirty = true; return L.some(e => e[0] === name);
}
setInterval(() => { if (!dirty) return; dirty = false; fs.writeFile(WORLD + '.tmp', JSON.stringify(world), err => { if (!err) fs.rename(WORLD + '.tmp', WORLD, () => {}); }); }, 5000);
function clock() {
  const days = world.startDay + (Date.now() - world.startedAt) / 1000 / DAY_SECONDS;
  return { d: days % 1, c: Math.floor(days), m: (0.36 + days / 8) % 1, now: Date.now() };   // now: the train, the steamboat and the gold strike run off this
}

// ---- web server ----
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || path.basename(file).startsWith('.') || /world\.json|server\.js/.test(file)) { res.writeHead(404); return res.end('Not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
});

// ---- a small WebSocket implementation (RFC 6455, text frames only) ----
const clients = new Map(); let nextId = 1;
server.on('upgrade', (req, sock) => {
  if ((req.url || '').split('?')[0] !== '/ws' || !req.headers['sec-websocket-key']) return sock.destroy();
  if (clients.size >= MAX_PLAYERS) return sock.destroy();
  const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  const c = { id: nextId++, sock, buf: Buffer.alloc(0), name: null, hat: 0, st: null, alive: true, lastSt: 0, chatT: 0 };
  clients.set(c.id, c);
  sock.on('data', d => { c.buf = Buffer.concat([c.buf, d]); if (c.buf.length > 1 << 20) return sock.destroy(); readFrames(c); });
  sock.on('close', () => drop(c)); sock.on('error', () => drop(c));
});
function frame(op, payload) {
  const len = payload.length; let head;
  if (len < 126) head = Buffer.from([0x80 | op, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, payload]);
}
function readFrames(c) {
  for (;;) {
    const b = c.buf; if (b.length < 2) return;
    const op = b[0] & 15, masked = b[1] & 128; let len = b[1] & 127, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
    if (len > 256 * 1024) return c.sock.destroy();
    const need = off + (masked ? 4 : 0) + len; if (b.length < need) return;
    let data = b.slice(off + (masked ? 4 : 0), need);
    if (masked) { const k = b.slice(off, off + 4); data = Buffer.from(data); for (let i = 0; i < data.length; i++) data[i] ^= k[i & 3]; }
    c.buf = b.slice(need);
    if (op === 8) { try { c.sock.end(frame(8, Buffer.alloc(0))); } catch (e) {} return drop(c); }
    if (op === 9) { send(c, null, frame(10, data)); continue; }
    if (op === 1) { let m; try { m = JSON.parse(data.toString('utf8')); } catch (e) { continue; } handle(c, m); }
  }
}
function send(c, obj, raw) { if (!c.alive) return; try { c.sock.write(raw || frame(1, Buffer.from(JSON.stringify(obj)))); } catch (e) {} }
function others(c, obj) { const raw = frame(1, Buffer.from(JSON.stringify(obj))); for (const o of clients.values()) if (o !== c && o.name) send(o, null, raw); }
function everyone(obj) { const raw = frame(1, Buffer.from(JSON.stringify(obj))); for (const o of clients.values()) if (o.name) send(o, null, raw); }
function drop(c) { if (!c.alive) return; c.alive = false; clients.delete(c.id); try { c.sock.destroy(); } catch (e) {} if (c.name) { others(c, { t: 'leave', id: c.id }); log(c.name + ' left (' + clients.size + ' online)'); } }
const num = v => typeof v === 'number' && isFinite(v);
function handle(c, m) {
  if (!m || typeof m.t !== 'string') return;
  if (m.t === 'hello' && !c.name) {
    c.name = String(m.name || 'Stranger').replace(/[^\w .'\-]/g, '').trim().slice(0, 20) || 'Stranger'; if (c.name === '__proto__') c.name = 'Stranger'; c.hat = (m.hat | 0) & 15; c.fit = (m.fit | 0) & 63;
    const blocks = Object.keys(world.blocks).map(k => { const p = k.split(',').map(Number); p.push(world.blocks[k]); return p; });
    const players = [...clients.values()].filter(o => o !== c && o.name).map(o => ({ id: o.id, name: o.name, hat: o.hat, fit: o.fit, st: o.st }));
    send(c, { t: 'welcome', id: c.id, blocks, players, scores: world.scores, time: clock(), chopped: Object.keys(world.chopped), cabins: Object.values(world.cabins), gold: world.gold, claims: world.claims, lcamps: world.lcamps, server: require('os').hostname() });
    others(c, { t: 'join', id: c.id, name: c.name, hat: c.hat, fit: c.fit }); log(c.name + ' joined (' + clients.size + ' online)'); return;
  }
  if (!c.name) return;
  if (m.t === 'st' && Array.isArray(m.s) && m.s.length >= 6 && m.s.slice(0, 4).every(num)) {
    const now = Date.now(); if (now - c.lastSt < 40) return; c.lastSt = now;
    c.st = m.s.slice(0, 6); others(c, { t: 'st', id: c.id, s: c.st });
  } else if (m.t === 'shot') others(c, { t: 'shot', id: c.id });
  else if (m.t === 'blk' && Array.isArray(m.k) && m.k.length === 3 && m.k.every(v => Number.isInteger(v) && Math.abs(v) < 5000)) {
    const key = m.k.join(','), t = m.b | 0;
    if (m.a) { if (world.blocks[key] !== undefined || t < 0 || t > 8 || Object.keys(world.blocks).length >= MAX_BLOCKS) return; world.blocks[key] = t; }
    else { if (world.blocks[key] === undefined) return; delete world.blocks[key]; }
    dirty = true; others(c, { t: 'blk', a: m.a ? 1 : 0, k: m.k, b: t });
  } else if (m.t === 'score' && GAMES[m.g] && num(m.v)) {
    const G = GAMES[m.g], v = Math.round(m.v * 10) / 10; if (v < G.min || v > G.max) return;
    const now = Date.now(); if (now - (c.scoreT || 0) < 3000) return; c.scoreT = now;
    const rec = addScore(c.name, m.g, v), top = world.scores[m.g][0];
    const news = c.name + ' — ' + G.n + ': ' + v.toFixed(1) + ' s' + (top && top[0] === c.name && top[1] === v ? '. A new Territory record!' : rec ? '. On the board.' : '.');
    everyone({ t: 'scores', scores: world.scores, news }); log(news);
  } else if (m.t === 'skip' && num(m.d) && m.d >= 0 && m.d < 1) {   // someone slept, rested or lost time: the Territory's clock moves on with them
    const days = world.startDay + (Date.now() - world.startedAt) / 1000 / DAY_SECONDS;
    let target = Math.floor(days) + m.d; if (target < days) target += 1;
    if (target - days <= 0.8) { world.startDay = target; world.startedAt = Date.now(); dirty = true; everyone({ t: 'time', time: clock() }); }
  } else if (m.t === 'chop' && typeof m.id === 'string' && /^(?:[pc]\d{1,4}|x?-?\d{1,5}_-?\d{1,5})$/.test(m.id)) {   // a tree came down
    if (world.chopped[m.id]) return; world.chopped[m.id] = 1; dirty = true; others(c, { t: 'chop', id: m.id });
  } else if (m.t === 'cabin' && m.c && typeof m.c.id === 'string' && m.c.id.length <= 24 && [m.c.x, m.c.z, m.c.ry].every(num) && Number.isInteger(m.c.stage)) {   // a cabin staked out or raised another course
    const k = m.c, old = world.cabins[k.id];
    if (k.stage < 0 || k.stage > 11 || Math.abs(k.x) > 5000 || Math.abs(k.z) > 5000) return;
    if (!old && Object.keys(world.cabins).length >= 200) return;
    if (old && k.stage < old.stage) return;
    world.cabins[k.id] = { id: k.id, x: k.x, z: k.z, ry: k.ry, stage: k.stage }; dirty = true; others(c, { t: 'cabin', c: world.cabins[k.id] });
  } else if (m.t === 'gold' && num(m.best) && num(m.total) && m.best >= 0 && m.best <= 15 && m.total >= m.best * 0.99 && m.total < 1e5) {   // somebody weighed in at the assay office
    const now = Date.now(); if (now - (c.goldT || 0) < 1500) return; c.goldT = now;
    const old = world.gold[c.name], best = Math.round(Math.max(m.best, old ? old[0] : 0) * 100) / 100, total = Math.round(Math.max(m.total, old ? old[1] : 0) * 100) / 100;
    if (old && old[0] === best && old[1] === total) return;
    const top = Math.max(0, ...Object.keys(world.gold).filter(n => n !== c.name).map(n => world.gold[n][0]));
    world.gold[c.name] = [best, total]; const names = Object.keys(world.gold); if (names.length > 40) delete world.gold[names.sort((a, b) => world.gold[a][0] - world.gold[b][0])[0]];
    dirty = true; everyone({ t: 'gold', gold: world.gold, news: best >= 0.2 && best > top && (!old || best > old[0]) ? c.name + ' has the richest single find on the creek: ' + best.toFixed(2) + ' ounces.' : undefined });
  } else if (m.t === 'claim' && num(m.s)) {   // four stakes on the creek, or a claim given up
    const s = Math.round(m.s), lv = Math.max(0, Math.min(2, m.lv | 0));
    if (s === 0) { if (!world.claims[c.name]) return; delete world.claims[c.name]; } else { if (s < 400 || s > 2200 || (!world.claims[c.name] && Object.keys(world.claims).length >= 60)) return; world.claims[c.name] = [s, lv]; }
    dirty = true; others(c, { t: 'claim', name: c.name, c: world.claims[c.name] || null });
  } else if (m.t === 'look' && num(m.hat) && num(m.fit)) {   // somebody changed their hat or their clothes
    c.hat = (m.hat | 0) & 15; c.fit = (m.fit | 0) & 63; others(c, { t: 'look', id: c.id, hat: c.hat, fit: c.fit });
  } else if (m.t === 'lcamp' && [m.x, m.z, m.q, m.lv, m.men].every(num)) {   // a lumber camp pitched or added to
    if (Math.abs(m.x) > 5000 || Math.abs(m.z) > 5000 || (!world.lcamps[c.name] && Object.keys(world.lcamps).length >= 40)) return;
    world.lcamps[c.name] = [Math.round(m.x), Math.round(m.z), m.q & 3, m.lv & 255, Math.max(0, Math.min(40, m.men | 0))];
    dirty = true; others(c, { t: 'lcamp', name: c.name, c: world.lcamps[c.name] });
  } else if (m.t === 'heart') {   // the heart of the Blackwood, stopped: quiet for everybody
    const now = Date.now(); if (now - heartAt < 600000) return; heartAt = now; others(c, { t: 'heart', name: c.name }); log(c.name + ' stopped the heart of the Blackwood');
  } else if (m.t === 'chat' && typeof m.msg === 'string') {
    const now = Date.now(); if (now - c.chatT < 700) return; c.chatT = now;
    const msg = m.msg.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 140); if (msg) { everyone({ t: 'chat', id: c.id, name: c.name, msg }); log(c.name + ': ' + msg); }
  }
}
setInterval(() => everyone({ t: 'time', time: clock() }), 10000);
setInterval(() => { for (const c of clients.values()) send(c, null, frame(9, Buffer.alloc(0))); }, 25000);
function log(s) { console.log(new Date().toISOString().slice(0, 19).replace('T', ' ') + '  ' + s); }

server.listen(PORT, '0.0.0.0', () => {
  log('Outer Range is open on port ' + PORT + '. ' + Object.keys(world.blocks).length + ' blocks in the Territory.');
  const nets = require('os').networkInterfaces();
  for (const n of Object.values(nets)) for (const a of n) if (a.family === 'IPv4' && !a.internal) log('  play at  http://' + a.address + ':' + PORT);
});
