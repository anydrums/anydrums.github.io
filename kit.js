/* Die Klänge der App und ihre Demo-Beats. */
const Kit = (() => {
  const SLOT = {crash: 2.6, hihat: .5, snare: .9, kick: .8};          // Sekunden je Aufnahme, 6 Stärken x 3 Varianten
  const EXTRA = ['tomhigh','tommid','tomfloor','ride','ridebell','splash','china','cowbell','shaker','claps','tambourine','claves',
    'snarebright','hihathalf','bongohigh','bongolow','conga','quinto','darbuka','cowbellhigh','shakershaken'];  // je eine Aufnahme
  const KEY = {K:['kick',4],k:['kick',2],b:['kick',1],H:['hihat',3],h:['hihat',1],S:['snare',4],m:['snare',2],s:['snare',0],X:['snare',5],C:['crash',4], T:['tommid',4]};
  const beats = {
    'Film':    {bpm:106.2, swing:.5, bars:['C.H.S.H.H.K.S.H.','K.H.S.H.H.K.T.T.']},  // der Beat aus dem Film
    // aus App/Play/DemoBeats.swift
    'Rock':    {bpm:118, swing:.5,  bars:['C.K.S.HkK.H.S.H.','K.H.S.HkK.KkS.H.','K.H.S.HkK.H.S.H.','K.H.S.HkK.SSmSXX']},
    'Funk':    {bpm:98,  swing:.5,  bars:['KsHkSsHKsHbHSsHk','KsHkSsHbsHKHSskH','KsHbSsHKsHkHSsHK','KsHkSsHKsbSsKSXX']},
    'Hip-Hop': {bpm:84,  swing:.64, bars:['K..bS.hsHkK.S.Hs','K.hbS.HshkKhS.hb','K..bS.hsHkK.S.Hs','K.hbS.HskKhkShXh']}};
  const hear = {hit: [], step: [], state: []}, bufs = {}, takes = {}, voices = new Set();
  let ac, out, queue = [], timer, playing = null, pos = 0, next = 0;
  const tell = (e, ...a) => hear[e].forEach(f => f(...a));
  const ctx = () => { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); } return ac; };
  const load = k => bufs[k] ??= fetch(`audio/${k}${SLOT[k] ? '-18' : ''}.mp3`).then(r => { if (!r.ok) throw Error(k + ' ' + r.status); return r.arrayBuffer(); })
    .then(b => ctx().decodeAudioData(b)).then(b => bufs[k] = b).catch(e => { delete bufs[k]; console.warn('Klang fehlt:', e.message); });
  function sound(k, layer, t, loud = 1) {
    const b = bufs[k]; if (!b || b.then) { load(k); return; }
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = b; n.connect(g).connect(out);
    if (SLOT[k]) { g.gain.value = loud; const i = takes[k] = ((takes[k] ?? 0) + 1) % 3; n.start(t, (layer * 3 + i) * SLOT[k], SLOT[k] - .02); }
    else { g.gain.value = .25 + .15 * layer; n.start(t); }
    voices.add(n); n.onended = () => voices.delete(n);
  }
  function hit(k, vel = .6, src = null, loud = 1) {                  // ein Schlag, sofort; loud macht die Aufnahme leiser
    ctx(); if (ac.state !== 'running') ac.resume();
    sound(k, Math.round(Math.min(1, Math.max(0, vel)) * 5), 0, loud); tell('hit', k, vel, src);
  }
  function plan() {
    const b = beats[playing], step = 60 / b.bpm / 4;
    while (next < ac.currentTime + .15) {
      const bar = pos >> 4, s = pos & 15, c = KEY[b.bars[bar][s]], t = next + (s % 2 ? (b.swing - .5) * 2 * step : 0);
      if (c) sound(c[0], c[1], t);
      queue.push({t, bar, s, c}); pos = (pos + 1) % (16 * b.bars.length); next += step;
    }
  }
  const frame = () => { while (queue.length && queue[0].t <= ac.currentTime) { const q = queue.shift(); tell('step', q.bar, q.s); if (q.c) tell('hit', q.c[0], q.c[1] / 5, 'beat'); } if (playing) requestAnimationFrame(frame); };
  async function play(name) {
    stop(); playing = name; tell('state', name); ctx(); ac.resume();
    await Promise.all([...Object.keys(SLOT), 'tommid'].map(load)); if (playing !== name) return;
    pos = 0; next = ac.currentTime + .08; clearInterval(timer); timer = setInterval(plan, 40); plan(); requestAnimationFrame(frame);
  }
  function stop() { clearInterval(timer); queue = []; voices.forEach(v => { try { v.stop(); } catch {} }); if (playing) { playing = null; tell('state', null); } }
  document.addEventListener('visibilitychange', () => document.hidden && stop());
  addEventListener('load', () => [...Object.keys(SLOT), ...EXTRA].forEach(load));
  return {hit, play, stop,  on: (e, f) => hear[e].push(f), get playing() { return playing; }, toggle: n => playing === n ? stop() : play(n)};
})();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
