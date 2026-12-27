/* ============================================================
   0. GATE - this copy of Blackout is what is at the bottom of
   one of the jumps in Outer Range. It runs in a sealed frame:
   what he brought comes in through window.name, and everything
   else goes back and forth as messages
   ============================================================ */
window.VC = window.VC || {};
{
  const VC = window.VC; let A = {}; try { A = JSON.parse(window.name || '{}'); } catch (e) { } if (!A.vesper || parent === window) A = {};
  VC.A = A; VC.awake = false; const say = VC.say = (m, tr) => { m.from = 'vesper'; if (parent !== window) parent.postMessage(m, '*', tr || []); };
  // the bodies are fetched by the game outside, because a sealed frame may not
  const asked = {}; VC.want = u => new Promise((ok, no) => { asked[u] = [ok, no]; say({ t: 'want', u }); });
  let relay = null; const pads0 = navigator.getGamepads && navigator.getGamepads.bind(navigator); VC.hands = 0;
  addEventListener('message', e => {
    const m = e.data; if (e.source !== parent || !m || m.to !== 'vesper') return;
    if (m.t === 'have') { const q = asked[m.u]; delete asked[m.u]; if (q) m.b ? q[0](m.b) : q[1](new Error('missing ' + m.u)); }
    else if (m.t === 'go') VC.Hole && VC.Hole.go(); else if (m.t === 'pad') { relay = m.pad; VC.hands = relay ? 1 : 0; }
  });
  try { navigator.getGamepads = () => { let L = []; try { L = pads0 ? [...pads0()].filter(p => p && p.connected) : []; } catch (e) { } return L.length || !relay ? L : [relay]; }; } catch (e) { }
  say({ t: 'load', p: 0 });
}
