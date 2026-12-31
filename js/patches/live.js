/* Punch Deck · patch: LIVE ON RIDDIM (v49)
   With LIVE on, the beat that is playing here plays on a Teenage Engineering EP-40 over USB MIDI, on the EP-40's own sounds.
   - It follows the normal clock, so step edits, SOLO, SONG, LIB grooves and the effects that move steps are heard as they happen.
     Effects that only change the sound (filters, distortion, echo) stay in the app.
   - The app's own sound is off while LIVE is on; APP SOUND brings it back.
   - PADS IN: while the beat loops, pads tapped on the EP-40 are written into the nearest step (drums from group A, bass from the bass pad).
   Notes: drums go to group A on channel 10, bass to channel 2, the same as SEND TO RIDDIM (riddim.js), which owns the connection.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const KEY = 'wopr.live', AHEAD = .1;                         // seconds: how early notes are handed to the browser, same as the sequencer
  const cfg = Object.assign({live:false, sound:false, drums:true, bass:true}, store.get(KEY, {}));
  const save = () => store.set(KEY, {live:cfg.live, sound:cfg.sound, drums:cfg.drums, bass:cfg.bass});
  let take = false;                                           // PADS IN is armed
  const el = id => document.getElementById(id);
  const active = () => cfg.live && !!RIDDIM.dev() && !RIDDIM.busy();
  const say = t => { log(t); el('lvMsg').textContent = '> ' + t; };

  /* ---------- the app's own sound: one switch after everything else ---------- */
  let out = null;
  const _audio = audio;
  audio = function(){
    const fresh = !AC, r = _audio.apply(this, arguments);
    if (fresh){ out = AC.createGain(); fxComp.disconnect(); fxComp.connect(out); out.connect(AC.destination); out.gain.value = active() && !cfg.sound ? 0 : 1; }
    return r;
  };
  function setSound(){ if (out) out.gain.setTargetAtTime(active() && !cfg.sound ? 0 : 1, AC.currentTime, .01); }

  /* ---------- audio time to MIDI time ----------
     The audio clock moves in small jumps, so the smallest gap seen over the last second is the true one. */
  let gaps = [], lastCt = -1;
  function sync(){
    if (!AC || AC.state !== 'running'){ gaps = []; lastCt = -1; return; }
    const ct = AC.currentTime; if (ct === lastCt) return;
    if (lastCt >= 0){ gaps.push(performance.now() - ct * 1000); if (gaps.length > 40) gaps.shift(); }
    lastCt = ct;
  }
  const lat = () => cfg.sound ? (AC.outputLatency || 0) * 1000 : 0;   // with both sounding, wait for the speakers so they line up
  const toMidi = t => t * 1000 + Math.min(...gaps) + lat();
  const toAudio = ms => (ms - Math.min(...gaps) - lat()) / 1000;

  /* ---------- sending ---------- */
  const offs = {};                                            // per pad: its waiting note-off
  let q = [], held = null, sent = [];                         // q: waiting notes; held: the bass note sounding; sent: what went out lately
  function put(t, msg){ const e = {t, msg}; q.push(e); return e; }
  function flush(){
    sync();
    const d = active() && RIDDIM.dev();
    if (!d){ q = []; return; }
    if (!q.length || !gaps.length) return;
    const lim = AC.currentTime + AHEAD, go = q.filter(e => e.t <= lim), now = performance.now();
    if (!go.length) return;
    q = q.filter(e => e.t > lim);
    go.sort((a, b) => a.t - b.t || (a.msg[0] & 0x10) - (b.msg[0] & 0x10));    // note-offs first
    go.forEach(e => {
      const at = Math.max(now, toMidi(e.t));
      d.send(e.msg, at); e.done = true;
      if ((e.msg[0] & 0xF0) === 0x90) sent.push({n:e.msg[1], at});
    });
    sent = sent.filter(s => s.at > now - 1000);
  }
  function silence(){                                         // stop everything that may still ring
    q = [];
    const d = RIDDIM.dev(); if (!d) return;
    const now = performance.now();
    [now, now + AHEAD * 1000 + 40].forEach(t => {             // twice: notes already handed over play up to a tenth of a second later
      new Set([...Object.values(RIDDIM.PAD).map(p => p[0]), ...Object.keys(offs).map(Number)]).forEach(n => d.send([0x89, n, 0], t));   // offs: pads PAD SHUFFLE reached in other groups
      if (held) d.send([0x80 + RIDDIM.BCH, held.n, 0], t);
      d.send([0xB0 + RIDDIM.BCH, 123, 0], t);
    });
    held = null;
  }
  const ms2 = () => Math.min(.05, stepDur() / 2);
  function drum(id, t){
    if (!cfg.drums) return;
    const note = id === 'tom' ? TOM_NOTES[fxTom !== null ? fxTom : hitIdx >= 0 ? tomLevel(S.main.tom, hitIdx) : 1] : TRACKS.find(x => x.id === id).note;
    const own = RIDDIM.PAD[note]; if (!own) return;
    const p = [(fxBurst || RIDDIM.swap)[note] || own[0]];     // swap: PAD SHUFFLE in liveplay.js
    const v = hitIdx >= 0 ? S.main[id][hitIdx] : 1;           // below 1 is a ghost note
    const vel = Math.max(1, Math.min(127, Math.round((v < 1 ? 45 : 100) * (fxLv || 1))));
    if (playing){
      const o = offs[p[0]]; if (o && !o.done && o.t > t - .001) o.t = t - .001;   // a fast roll: let go before the next hit, never during it
      put(t, [0x99, p[0], vel]); offs[p[0]] = put(t + ms2(), [0x89, p[0], 0]);
    }
    else { const d = RIDDIM.dev(), now = performance.now(); d.send([0x99, p[0], vel], now); d.send([0x89, p[0], 0], now + 50); sent.push({n:p[0], at:now}); }
  }
  function bass(m, t, dur, acc){
    if (!cfg.bass) return;
    const n = Math.max(0, Math.min(127, m + RIDDIM.shift() + Math.round(12 * Math.log2(fxPm || 1)))), c = RIDDIM.BCH;
    const vel = Math.max(1, Math.min(127, Math.round((acc > 0 ? 120 : acc < 0 ? 50 : 96) * (fxLv || 1))));
    if (!playing){ const d = RIDDIM.dev(), now = performance.now(); d.send([0x90 + c, n, vel], now); d.send([0x80 + c, n, 0], now + dur * 1000); sent.push({n, at:now}); return; }
    if (held && !held.off.done) held.off.t = Math.min(held.off.t, t - .001);   // one voice: the last note ends first
    put(t, [0x90 + c, n, vel]);
    held = {n, t, off:put(t + dur, [0x80 + c, n, 0])};
  }

  RIDDIM.swap = {};                                           // app drum note -> the Riddim note (any group) that plays it instead
  RIDDIM.cutBass = () => { if (AC && held && !held.off.done){ held.off.t = Math.min(held.off.t, Math.max(AC.currentTime, held.t + .01)); flush(); } };

  /* ---------- listening to the sequencer ---------- */
  let inTick = false, hush = false;
  const skip = {};                                            // a pad you just tapped already sounded: do not send that step again this once
  const skipped = (id, idx, t) => { const s = skip[id]; if (!s || s.idx !== idx) return false; delete skip[id]; return t < s.until; };
  /* while the beat runs, a step you click is heard when the beat reaches it, not at the moment of the click */
  const wants = () => active() && !hush && (inTick || !playing);
  IDS.forEach(id => {
    const v0 = VOICE[id];
    VOICE[id] = t => { v0(t); if (wants() && !(hitIdx >= 0 && skipped(id, hitIdx, t))) drum(id, t); };
  });
  on('bassnote', (m, t, dur, acc, idx) => { if (wants() && !(idx >= 0 && skipped('bass', idx, t))) bass(m, t, dur, acc); });
  const _pv = preview; preview = function(){ hush = true; try { _pv(); } finally { hush = false; } };   // the KIT demo is the app's sounds only

  let steps = [];                                             // the steps played lately, for PADS IN
  const _ps = playStep;
  playStep = function(idx, t){
    if (!songOn()){ steps.push({idx, t}); if (steps.length > 64) steps.shift(); }
    if (take && idx % 4 === 0 && !IDS.some(id => S.main[id].some(Boolean))) click(t, idx % 16 === 0);
    return _ps.apply(this, arguments);
  };
  function click(t, hi){                                      // an empty beat has nothing to play along to
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = hi ? 1600 : 1000; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .04);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .05);
  }
  const _fx = fxStep;                                         // called once per step: six clock pulses, so the Riddim's tempo follows
  fxStep = function(g, base, t){ if (active()) for (let k = 0; k < 6; k++) put(t + k * stepDur() / 6, [0xF8]); return _fx.apply(this, arguments); };
  const _tick = tick;
  tick = function(){ inTick = true; try { _tick(); } finally { inTick = false; } flush(); };
  const _start = start; start = function(){ steps = []; audio(); setSound(); return _start.apply(this, arguments); };
  const _stop = stop;
  stop = function(){ if (take) disarm(); _stop.apply(this, arguments); if (active()) silence(); q = []; steps = []; };

  /* a worker keeps time when the window is behind another one */
  let worker = null;
  const beat = () => { if (!active()) return; if (playing) tick(); else flush(); };
  function clock(){ if (worker) return; try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),20)']))); worker.onmessage = beat; } catch(_){ worker = setInterval(beat, 20); } }

  /* ---------- PADS IN: notes from the Riddim become steps ---------- */
  const DRUM = {};                                            // Riddim note -> sound here (all three tom pads fill the TOMS row)
  Object.entries(RIDDIM.PAD).forEach(([n, p]) => { DRUM[p[0]] = (TRACKS.find(x => x.note === +n) || {id:'tom'}).id; });
  const movedTo = n => Object.keys(RIDDIM.swap).find(a => RIDDIM.swap[a] === n);
  const drumOf = n => { const from = movedTo(n); return DRUM[from ? RIDDIM.PAD[from][0] : n]; };   // with the pads shuffled, a tap means the sound that plays there now
  let input = null, bassIn = null;
  function listen(){
    const i = RIDDIM.input(); if (i === input) return;
    if (input) input.onmidimessage = null;
    input = i; if (i) i.onmidimessage = got;
  }
  function stepAt(tt){                                        // the step nearest to a moment, and whether it is still to come
    const last = steps[steps.length - 1]; if (!last) return null;
    if (tt > last.t + stepDur() / 2) return {idx:(last.idx + 1) % S.len, next:true};
    return {idx:steps.reduce((a, b) => Math.abs(b.t - tt) < Math.abs(a.t - tt) ? b : a).idx, next:false};
  }
  function got(e){
    const [st, n, v] = e.data, k = st & 0xF0, ch = st & 15; if (k !== 0x90 && k !== 0x80) return;
    if (k === 0x90 && v) emit('riddimnote', ch, n);           // MATCH BASS PAD in riddim.js listens for this, with LIVE on or off
    if (!active()) return;
    const at = e.timeStamp || performance.now();
    if (k === 0x80 || !v){                                    // a bass key let go: that sets the note's length
      if (bassIn && bassIn.n === n && S.bass && S.bass.n[bassIn.idx] === bassIn.o){
        const g = Math.max(1, Math.min(16, Math.round((at - bassIn.at) / 1000 / stepDur())));
        if (g > 1){ S.bass.g[bassIn.idx] = g; touchHistory(); render(); }
      }
      if (bassIn && bassIn.n === n) bassIn = null;
      return;
    }
    if (sent.some(s => s.n === n && at - s.at > -15 && at - s.at < 60)) return;   // our own note coming back
    const isBass = ch === RIDDIM.BCH || (n >= 48 && !movedTo(n)), id = isBass ? 'bass' : drumOf(n);
    if (!id){ if (take) say('THAT PAD HAS NO SOUND HERE. USE GROUP A, PADS 1 TO 9'); return; }
    if (!take || !playing){ if (!isBass && !playing && ui.sel !== id){ ui.sel = id; render(); } return; }   // stopped: a tap picks the sound to edit
    if (songOn()){ say('PADS IN WORKS ON THE BEAT, NOT THE SONG'); return; }
    if (!gaps.length) return;
    const tt = toAudio(at), s = stepAt(tt); if (!s) return;
    if (isBass){
      const B = S.bass; if (!B || B.n.length !== S.len) return;
      const o = BASS.inKey(n - BASS.base(B) - RIDDIM.shift(), B.sc);
      B.n[s.idx] = o; B.g[s.idx] = 1; B.a[s.idx] = 0; B.s[s.idx] = 0; B.ed[Math.floor(s.idx / 16)] = 1;
      bassIn = {n, o, idx:s.idx, at};
    } else { S.main[id][s.idx] = 1; ui.sel = id; }
    if (s.next) skip[id] = {idx:s.idx, until:tt + stepDur() * 2};
    touchHistory(); say(`${isBass ? 'BASS' : NAME[id]} ON STEP ${s.idx % 16 + 1}${S.len > 16 ? ` · PATTERN ${Math.floor(s.idx / 16) + 1}` : ''}`); render();
  }
  function disarm(){ take = false; bassIn = null; Object.keys(skip).forEach(k => delete skip[k]); }

  /* ---------- buttons ---------- */
  async function turnOn(){
    cfg.live = true; save(); clock();
    if (!RIDDIM.dev()) await RIDDIM.connect();
    changed();
  }
  function changed(){                                         // connected, unplugged or switched
    listen(); setSound();
    if (take && !active()) disarm();
    if (cfg.live){
      const d = RIDDIM.dev();
      if (d) say(`LIVE ON ${d.name.toUpperCase()}${playing ? '' : ' · PRESS PLAY'}`);
      else say(RIDDIM.supported() ? 'LIVE IS WAITING. PLUG IN THE RIDDIM, TURN IT ON, AND ALLOW MIDI IF ASKED' : 'THIS BROWSER CAN\'T SEND MIDI. USE CHROME, OR MIDIWEB ON AN IPHONE');
    }
    paint();
  }
  A.live = () => {
    if (!cfg.live) return turnOn();
    if (active()) silence();
    cfg.live = false; save(); disarm(); setSound(); say('LIVE OFF'); paint();
  };
  A.lvSound = () => { cfg.sound = !cfg.sound; save(); setSound(); say(cfg.sound ? 'APP SOUND ON' : 'APP SOUND OFF WHILE LIVE'); paint(); };
  const SENDS = {drums:'DRUMS', bass:'BASS'};
  A.lvSend = v => { cfg[v] = !cfg[v]; save(); if (active()) silence(); say(`SENDING ${SENDS[v]} TO THE RIDDIM: ${cfg[v] ? 'ON' : 'OFF'}`); paint(); };
  A.lvPads = async () => {
    if (take){ disarm(); say('PADS IN OFF'); paint(); return; }
    if (!cfg.live || !RIDDIM.dev()) await turnOn();
    if (!active()) return;
    if (!RIDDIM.input()){ say('THE RIDDIM IS NOT SENDING NOTES TO THIS BROWSER'); return; }
    if (songOn()) stop();
    const lk = S.locks.bass; S.locks.bass = true;             // a new history entry must not re-fit the bass line to the kick
    try { pushHistory(); } finally { S.locks.bass = lk; }     // the back arrow at the top undoes the whole take
    take = true;
    if (!playing) start(); else render();
    say('PADS IN: TAP GROUP A, PADS 1 TO 9, OR PLAY THE BASS PAD');
  };
  function paint(){
    const d = RIDDIM.dev();
    document.querySelectorAll('[data-act="live"]').forEach(b => { b.classList.toggle('on', cfg.live && !!d); b.classList.toggle('lvwait', cfg.live && !d); b.setAttribute('aria-pressed', cfg.live); b.innerHTML = `<small>RIDDIM</small>${!cfg.live ? 'LIVE' : d ? 'LIVE ON' : 'NOT FOUND'}`; });
    document.querySelectorAll('[data-act="lvSound"]').forEach(b => { b.disabled = !cfg.live; const s = cfg.sound || !cfg.live || !d; b.classList.toggle('on', s && cfg.live); b.setAttribute('aria-pressed', s); b.innerHTML = `<small>APP SOUND</small>${s ? 'ON' : 'OFF'}`; });
    document.querySelectorAll('[data-act="lvPads"]').forEach(b => { b.classList.toggle('lvrec', take); b.setAttribute('aria-pressed', take); b.innerHTML = `<small>PADS IN</small>${take ? '● ON' : 'OFF'}`; });
  }
  let wasOn = false;
  const _paint = paint;
  paint = function(){ _paint(); const lv = cfg.live && !!RIDDIM.dev(); if (document.documentElement.classList.toggle('lvon', lv) !== wasOn){ wasOn = lv; fxShow(); } document.querySelectorAll('[data-act="lvSend"]').forEach(b => { const s = cfg[b.dataset.v]; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); b.innerHTML = `<small>SEND ${SENDS[b.dataset.v]}</small>${s ? 'ON' : 'OFF'}`; }); };
  on('render', () => paint());
  on('riddim', changed);
  on('riddimtake', () => { if (active()) silence(); if (take) disarm(); setTimeout(() => { setSound(); paint(); }, 0); });

  on('ready', () => {
    const btns = '<button class="btn cyc" data-act="live" aria-pressed="false"></button><button class="btn cyc" data-act="lvSound"></button><button class="btn cyc" data-act="lvPads"></button>';
    const grp = document.querySelector('#outPanel .ogrp');    // the TO THE RIDDIM box
    grp.insertAdjacentHTML('beforebegin', `<div class="ogrp"><h3>LIVE ON THE RIDDIM</h3><div class="row">${btns}</div><p class="note" id="lvMsg" role="status"></p>
      <div class="row"><button class="btn cyc" data-act="lvSend" data-v="drums"></button><button class="btn cyc" data-act="lvSend" data-v="bass"></button><button class="btn" data-act="rdSetup">SETUP + SOUND CHECK</button></div>
      <p class="note">LIVE plays this beat on the Riddim as you change it. PADS IN writes what you tap on the Riddim into the steps. Wrong sounds? Open SETUP + SOUND CHECK.</p></div>`);
    document.querySelector('.runbar .tempo').insertAdjacentHTML('beforebegin', `<div id="lvBar" role="group" aria-label="Riddim live">${btns}</div>`);
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>LIVE ON THE RIDDIM</h2><p>Plug in the EP-40 by USB-C, press RIDDIM LIVE and press play. The beat plays on the Riddim's own sounds and every step you change is heard the next time the beat reaches it. Nothing is recorded on the Riddim, so leave it stopped. The buttons are at the top of a wide window, and on the OUT tab everywhere. Drums play group A: 1 kick, 2 snare, 3 closed hat, 4 open hat, 5 metal, 6 crash, 7 to 9 toms. The bass plays the pad you set to MIDI channel 2 (see SEND TO RIDDIM, FIRST-TIME SETUP). APP SOUND turns this app's own sound back on. Effects that repeat or move steps are heard on the Riddim; filters, distortion and echo are not.</p></section>
      <section><h2>PADS IN</h2><p>With the beat looping, press PADS IN and tap the Riddim's pads in time. Each tap lands on the nearest step. Hits add up on every pass; click a step to take it out, or press ◄ at the top to undo the whole take. An empty beat gives you a click to play to. For bass, turn SEND DRUMS off on the OUT tab and APP SOUND on, then play the channel 2 pad in KEYS mode; notes move to the nearest one in the bass scale. KEYS on makes the Riddim play drum notes on the selected pad, so turn it off again before you turn SEND DRUMS back on. While the beat is stopped, a tap on a drum pad picks that sound to edit.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>
      #lvBar{display:none}
      .wide #lvBar{display:flex;gap:6px;height:100%;flex:0 1 330px;min-width:0}
      #lvBar .btn{flex:1 1 0;min-width:0;height:100%;padding:0 4px;font-size:18px;white-space:nowrap}
      .btn.lvwait{border-color:var(--amber);color:var(--amber)}
      .btn.lvrec{background:var(--amber);color:#1a0f00;border-color:var(--amber);text-shadow:none}.btn.lvrec small{color:inherit}
    </style>`);
    paint();
    if (cfg.live && RIDDIM.supported()){                      // you left it on: reconnect by itself, but only where that asks nothing
      clock();
      const go = () => RIDDIM.connect();
      try { navigator.permissions.query({name:'midi'}).then(p => { if (p.state === 'granted') go(); }, go); } catch(_){ go(); }
    }
  });
})();
