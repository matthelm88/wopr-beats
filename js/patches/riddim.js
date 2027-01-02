/* Punch Deck · patch: SEND TO RIDDIM
   Adds a SEND TO RIDDIM button to the OUT tab. It plays the beat (and bass) into a Teenage Engineering EP-40 over USB MIDI
   and tells you when to hold RECORD. The Riddim follows the tempo sent from here.
   Drums go to group A on channel 10. Bass goes out on channel 2, so it can play one group B pad as notes.
   Needs a browser with Web MIDI: Chrome on a computer, or the MIDIWeb Browser app on an iPhone.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  /* app MIDI note -> [Riddim note, pad]. Group A starts at 36 with the dot pad, so pad 1 is 39. */
  const PAD = {36:[39,1], 38:[40,2], 42:[41,3], 46:[42,4], 56:[43,5], 49:[44,6], 43:[45,7], 47:[46,8], 50:[47,9]};
  const BCH = 1;                                              // channel 2, counted from 0
  const LOOK = 150, KEY = 'wopr.riddim';
  const cfg = Object.assign({oct:0, root:60}, store.get(KEY, {}));
  let midi = null, outId = '', part = 'both', run = null, timer = null, muted = false;
  let sawRid = false;                                         // once a Riddim was here, unplugging it never hands its notes to another device
  let picked = false;                                         // true once you choose a device from the menu yourself
  const dev = () => { const d = midi && midi.outputs.get(outId); return d && d.state !== 'disconnected' ? d : null; };
  const hasBass = () => !!(S.bass && S.bass.n && S.bass.n.length === S.len && S.bass.n.some(x => x !== null && x !== undefined));
  const bars = () => polyOutLen() / 16;                          // a drum with its own timing: the whole cycle (poly.js)
  const el = id => document.getElementById(id);
  const msg = t => { el('rdMsg').textContent = '> ' + t; };

  /* ---------- the notes, in steps from the start of the loop ---------- */
  function drumNotes(){                                       // read back from the app's own MIDI, so ghosts, toms and triplets match it
    const u = midiBytes(), ev = []; let p = 22, t = 0;
    while (p < u.length){
      let x = 0, b; do { b = u[p++]; x = x << 7 | b & 127; } while (b & 128); t += x;
      const st = u[p++];
      if (st === 0xFF){ p++; const n = u[p++]; p += n; continue; }
      const n = u[p++], v = u[p++], m = PAD[n];
      if (m) ev.push([t / 24, [st, m[0], v]]);
    }
    return ev;
  }
  const bassShift = () => 12 * (Math.round((cfg.root - baseOf() + 12 * (S.bass.oct || 0)) / 12) + cfg.oct);   // cfg.root: the note that plays the bass pad at its own pitch. 60 until MATCH BASS PAD learns it. OCT▲▼ is left out of the rounding, or it would cancel itself
  const baseOf = () => 28 + ((S.bass.key - 4 + 12) % 12) + 12 * (S.bass.oct || 0);   // same root as bass.js
  function bassNotes(){
    if (!hasBass()) return [];
    const X = polyOut(), B = X.b, len = X.len, ev = [], b = baseOf() + bassShift();
    for (let i = 0; i < len; i++){
      const o = B.n[i]; if (o === null || o === undefined) continue;
      let end = i + Math.max(.25, (B.g[i] || 1) * .9);        // stop just before the next note: one voice
      for (let j = i + 1; j < Math.min(len, Math.ceil(end)); j++) if (B.n[j] !== null && B.n[j] !== undefined){ end = j - .05; break; }
      const n = Math.max(0, Math.min(127, b + o)), v = B.a[i] > 0 ? 120 : B.a[i] < 0 ? 50 : 96;
      ev.push([i, [0x90 + BCH, n, v]], [Math.min(end, len - .05), [0x80 + BCH, n, 0]]);
    }
    return ev;
  }
  function notesFor(p){
    return [...(p !== 'bass' ? drumNotes() : []), ...(p !== 'drums' ? bassNotes() : [])]
      .sort((a, b) => a[0] - b[0] || (a[1][0] & 0x10) - (b[1][0] & 0x10));      // note-offs first
  }
  const quiet = (d, t) => { for (let n = 36; n < 48; n++) d.send([0x89, n, 0], t); d.send([0xB0 + BCH, 123, 0], t); (run ? run.held : []).forEach(n => d.send([0x80 + BCH, n, 0], t)); };

  /* ---------- clock: kept off the page's own timers so it stays steady ---------- */
  function ticker(fn){
    if (timer && timer.postMessage){ timer.onmessage = fn; return; }
    try { timer = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),20)']))); timer.onmessage = fn; }
    catch(_){ clearInterval(timer); timer = setInterval(fn, 20); }
  }
  function halt(){
    const r = run; if (!r) return;
    const t = performance.now() + LOOK + 20;
    quiet(r.d, t); r.d.send([0xFC], t); run = null; muted = false;
  }
  function setMute(v){ muted = v; if (v && run) quiet(run.d, performance.now() + LOOK + 20); }
  function begin(p){
    const d = dev(); if (!d) return;
    emit('riddimtake');                                       // live play steps aside while a recording runs
    const step = 60000 / S.tempo / 4, ck = step / 6, len = polyOutLen() * step;
    if (!run){
      if (playing) stop();
      run = {d, t0:performance.now() + 200, c:0, held:new Set(), len, step};
      d.send([0xFA], run.t0 - 2);
    } else setMute(false);
    const r = run, now = performance.now();
    r.ev = notesFor(p); r.part = p; r.e = 0;
    r.pass = Math.max(0, Math.ceil((now + LOOK + 30 - r.t0) / len));            // join at the next loop start
    r.rec = r.t0 + Math.ceil((now + 4000 + 5 * step * 4 - r.t0) / len) * len;   // when the take starts
    if (S.poly){                                              // a cycle can last a minute, so join in the middle and start the take on the next bar: one full turn from anywhere catches it all
      const bar = step * 16, soon = now + LOOK + 30;
      r.pass = Math.max(0, Math.floor((soon - r.t0) / len));
      r.e = r.ev.findIndex(([k]) => r.t0 + r.pass * len + k * step + 3 >= soon);
      if (r.e < 0){ r.e = 0; r.pass++; }
      r.rec = r.t0 + Math.ceil((now + 4000 + 5 * step * 4 - r.t0) / bar) * bar;
    }
    ticker(() => {
      if (run !== r) return;
      const t = performance.now(), lim = t + LOOK;
      while (r.t0 + r.c * ck < lim){ d.send([0xF8], r.t0 + r.c * ck); r.c++; }
      while (r.ev.length){
        const [k, m] = r.ev[r.e], at = r.t0 + r.pass * len + k * step + 3;
        if (at >= lim) break;
        if (!muted){ d.send(m, at); if (m[0] === 0x90 + BCH) r.held.add(m[1]); }
        if (++r.e === r.ev.length){ r.e = 0; r.pass++; }
      }
      cues(r, (t - r.rec) / (step * 4));
    });
  }

  /* ---------- the big cues ---------- */
  function cue(cls, big, small, bar, ask){
    const c = el('rdCue'); c.hidden = false; c.className = cls;
    if (el('rdBig').textContent !== big) el('rdBig').textContent = big;
    if (el('rdSmall').textContent !== small) el('rdSmall').textContent = small;
    el('rdBar').style.visibility = ask ? 'hidden' : ''; el('rdBar').firstChild.style.width = Math.max(0, Math.min(1, bar)) * 100 + '%';
    el('rdAsk').hidden = !ask;
    if (ask) el('rdAsk').querySelectorAll('[data-both]').forEach(b => { b.hidden = run.part !== 'both'; });
  }
  function cues(r, b){                                        // b: beats from the start of the take
    const L = polyOutLen() / 4;
    if (b < -5) cue('', 'GET READY', 'Put your finger on RECORD on the Riddim. Don\'t press it yet.', 0);
    else if (b < -1) cue('', String(Math.ceil(-b - 1)), 'Get ready to hold RECORD', 0);
    else if (b < L + 2) cue('hold', 'HOLD RECORD', 'Keep holding until this changes', (b + 1) / (L + 3));
    else if (b < L + 5){ if (!muted) setMute(true); cue('go', 'LET GO', 'Now listen to the Riddim', 1); }
    else cue('', 'HEAR IT?', r.part === 'both' ? 'Only the Riddim is playing now. Do you hear the drums and the bass?' : `Only the Riddim is playing now. Do you hear the ${r.part}?`, 1, true);
  }

  /* ---------- setup screen ---------- */
  function draw(){
    const b = hasBass(); if (!b) part = 'drums';
    el('rdParts').querySelectorAll('.btn').forEach(x => { x.classList.toggle('on', x.dataset.v === part); x.disabled = !b && x.dataset.v !== 'drums'; });
    const n = bars(), len = n === 1 ? '1 BAR' : n + ' BARS', d = dev();
    el('rdBeat').textContent = `${GENRES[S.genre].name} · ${S.tempo} BPM · ${len}`;
    el('rdCon').textContent = d ? 'CONNECTED' : 'CONNECT'; el('rdCon').classList.toggle('on', !!d);
    const o = midi ? [...midi.outputs.values()] : [];
    el('rdOut').replaceChildren(...o.map(x => new Option(x.name, x.id, false, x.id === outId))); el('rdOut').hidden = o.length < 2;
    el('rdGo').disabled = !d;
    const g = part === 'both' ? 'group A, then group B' : part === 'bass' ? 'group B' : 'group A';
    el('rdDo').textContent = `On the Riddim, press ${g}. ` + (n === 1 ? 'A new pattern is already 1 bar.' : `Hold RECORD and press + until it says ${n}.`) + (part === 'both' ? ' Set the length in each one.' : '')
      + (part === 'bass' ? ' Then tap pad 1 and press KEYS.' : '') + (Math.round(S.swing) === 67 ? ' This beat is triplets: press TIMING and turn X to 1/8T first.' : '');
    const ev = polyIds(S.poly).some(id => S.poly[id].m === 'even'), sec = Math.round((polyOutLen() + 12) * stepDur());
    if (S.poly && part !== 'bass') el('rdDo').textContent += (ev ? ' Press TIMING, then +, for FREE TIME, or the Riddim pulls the in-between hits onto its steps.' : Math.round(S.swing) === 67 ? '' : ' Press TIMING and turn X to 1/16.')
      + (sec > 20 ? ` You will hold RECORD for ${sec} seconds. RIDDIM SCENES on the OUT tab puts it in without recording.` : '') + (polyCut() ? ' ' + polyCut() : '');
    el('rdBassSet').hidden = part === 'drums'; el('rdOct').textContent = cfg.oct > 0 ? '+' + cfg.oct : String(cfg.oct);
  }
  const isRid = x => /riddim|ep.?40/i.test(x.name), there = m => [...m.values()].filter(x => x.state !== 'disconnected');
  function pick(){
    const o = there(midi.outputs), now = o.find(x => x.id === outId);
    if (!now || (!isRid(now) && !picked)){ const r = o.find(isRid) || now || (sawRid ? null : o[0]); outId = r ? r.id : ''; }   // a Riddim plugged in later wins over another device
    if (dev() && isRid(dev())) sawRid = true;
    if (run && !dev()){ run = null; el('rdCue').hidden = true; }
    msg(dev() ? 'CONNECTED TO ' + dev().name.toUpperCase() : 'NO RIDDIM FOUND. CHECK THE CABLE AND THAT IT IS ON.'); draw(); emit('riddim');
  }
  A.rdSetup = () => { A.riddim(); document.querySelectorAll('#rdPanel details').forEach(d => { d.open = true; }); el('rdCheck').scrollIntoView(); };
  A.riddim = () => { el('rdPanel').hidden = false; part = hasBass() ? 'both' : 'drums'; msg(dev() ? 'CONNECTED' : 'PLUG IN THE RIDDIM, THEN PRESS CONNECT'); draw(); };
  A.rdClose = () => { if (match) endMatch(); halt(); el('rdCue').hidden = true; el('rdPanel').hidden = true; };
  A.rdCon = async () => {
    if (!navigator.requestMIDIAccess){ msg('THIS BROWSER CAN\'T SEND MIDI. USE CHROME ON A COMPUTER, OR THE MIDIWEB BROWSER APP ON AN IPHONE.'); return; }
    try { midi = await navigator.requestMIDIAccess(); midi.onstatechange = pick; pick(); }
    catch(_){ msg('MIDI WAS NOT ALLOWED. PRESS CONNECT AGAIN AND CHOOSE ALLOW.'); }
  };
  /* for live.js: the device, its input side, the note maps and the bass octave shift */
  window.RIDDIM = {
    dev, PAD, BCH, shift:bassShift, busy:() => !!run, connect:() => A.rdCon(), supported:() => !!navigator.requestMIDIAccess,
    input(){ const d = dev(); if (!d) return null; const i = there(midi.inputs); return i.find(x => x.name === d.name) || i.find(isRid) || null; },
  };
  A.rdPart = v => { part = v; draw(); };
  A.rdKick = () => { const d = dev(); if (!d) return msg('CONNECT FIRST'); d.send([0x99, 39, 100]); d.send([0x89, 39, 0], performance.now() + 120); msg('SENT A KICK TO GROUP A, PAD 1'); };
  const bassTest = () => {
    const d = dev(); if (!d) return msg('CONNECT FIRST');
    const n = baseOf() + bassShift(), t = performance.now();
    [0, 7, 12].forEach((x, i) => { d.send([0x90 + BCH, n + x, 100], t + i * 260); d.send([0x80 + BCH, n + x, 0], t + i * 260 + 220); });
    msg('SENT THREE BASS NOTES. THEY SHOULD GO UP IN PITCH.');
  };
  A.rdBass = bassTest;
  /* MATCH BASS PAD: the pad's own note, as the Riddim sends it when tapped, is taken as the note that plays it at its own pitch.
     The same note is then played back, so both can be compared by ear. */
  let match = null;
  const endMatch = () => { clearTimeout(match); match = null; el('rdMatch').classList.remove('on'); };
  A.rdMatch = () => {
    if (match){ endMatch(); msg('MATCH CANCELLED'); return; }
    if (!dev()) return msg('CONNECT FIRST');
    if (playing) stop();
    match = setTimeout(() => { endMatch(); msg('NOTHING CAME IN. IS THE BASS PAD SET TO CHANNEL 2? THEN TRY AGAIN.'); }, 20000);
    el('rdMatch').classList.add('on'); msg('WITH KEYS OFF, TAP THE BASS PAD ON THE RIDDIM ONCE');
  };
  on('riddimnote', (ch, n) => {
    if (!match) return;
    if (ch !== BCH){ msg(`THAT PAD SENT NOTE ${n} ON CHANNEL ${ch + 1}. SET THE BASS PAD TO CHANNEL 2, OR TAP THE RIGHT PAD.`); return; }
    endMatch(); cfg.root = n; cfg.oct = 0; store.set(KEY, cfg); draw();
    const d = dev(), t = performance.now() + 900;
    d.send([0x90 + BCH, n, 100], t); d.send([0x80 + BCH, n, 0], t + 500);
    msg(`MATCHED TO NOTE ${n}. THE APP PLAYS IT BACK NOW: IT SHOULD SOUND LIKE YOUR TAP. IF NOT, USE − OR + BELOW.`);
  });
  A.rdOct = v => { cfg.oct = Math.max(-3, Math.min(3, cfg.oct + Number(v))); store.set(KEY, cfg); draw(); if (dev()) bassTest(); };
  A.rdGo = () => begin(part);
  A.rdAgain = () => begin(run ? run.part : part);
  A.rdOnly = v => {                                           // one of the two did not record: send just that one, on top of the other
    if (v === 'bass'){ halt(); el('rdCue').hidden = true; part = 'bass'; draw(); msg('BASS BY ITSELF: DO STEP 1 FOR GROUP B, THEN PRESS RECORD. YOUR DRUMS STAY.'); }
    else { halt(); el('rdCue').hidden = true; part = 'drums'; draw(); msg('DRUMS BY THEMSELVES: PRESS GROUP A, THEN RECORD. YOUR BASS STAYS.'); }
  };
  A.rdStop = () => { halt(); el('rdCue').hidden = true; msg('STOPPED'); };
  A.rdYes = () => { halt(); el('rdCue').hidden = true; msg('DONE. PRESS PLAY ON THE RIDDIM. IF IT WON\'T START BY ITSELF, SET 100 IN FIRST-TIME SETUP.'); };

  on('ready', () => {
    const out = document.querySelector('#outPanel'); if (!out) return;
    out.insertAdjacentHTML('afterbegin', `<div class="ogrp"><h3>TO THE RIDDIM</h3><div class="row"><button class="btn" data-act="riddim">SEND TO RIDDIM</button></div>
      <p class="note">Records this beat and bass into the EP-40 over USB. Use Chrome on a computer, or the MIDIWeb Browser app on an iPhone.</p></div>`);
    document.body.insertAdjacentHTML('beforeend', `
      <div id="rdPanel" role="dialog" aria-label="Send to Riddim" hidden><div class="rdin">
        <div class="rdhd"><b>SEND TO RIDDIM</b><button class="btn" data-act="rdClose">CLOSE</button></div>
        <p id="rdBeat"></p>
        <div class="rdrow"><button class="btn" id="rdCon" data-act="rdCon">CONNECT</button><select id="rdOut" aria-label="MIDI device" hidden></select></div>
        <p id="rdMsg" role="status"></p>
        <h3>WHAT TO SEND</h3>
        <div class="rdrow" id="rdParts"><button class="btn" data-act="rdPart" data-v="both">DRUMS + BASS</button><button class="btn" data-act="rdPart" data-v="drums">DRUMS</button><button class="btn" data-act="rdPart" data-v="bass">BASS</button></div>
        <h3>1. SET THE LENGTH</h3><p id="rdDo"></p>
        <h3>2. RECORD</h3>
        <button class="btn" id="rdGo" data-act="rdGo" disabled>RECORD INTO THE RIDDIM</button>
        <details id="rdCheck"><summary>CHECK THE SOUNDS FIRST</summary>
          <p><b>KEYS OFF:</b> with KEYS on, the Riddim plays the drum notes on whichever pad is selected. Press KEYS until it is off, in group A and in the bass group.</p>
          <p>Group A: 1 kick, 2 snare, 3 closed hat, 4 open hat, 5 metal, 6 crash, 7 to 9 low, mid and high tom. Group B: bass on pad 1.</p>
          <div class="rdrow"><button class="btn" data-act="rdKick">TEST KICK</button><button class="btn" data-act="rdBass">TEST BASS</button></div>
          <div class="rdrow"><button class="btn" id="rdMatch" data-act="rdMatch">MATCH BASS PAD</button></div>
          <p>If the bass is too high or low, press MATCH BASS PAD, then tap the bass pad once.</p>
          <div class="rdrow"><span>BASS OCTAVE</span><button class="btn" data-act="rdOct" data-v="-1" aria-label="Bass octave down">−</button><b id="rdOct"></b><button class="btn" data-act="rdOct" data-v="1" aria-label="Bass octave up">+</button></div></details>
        <details><summary>FIRST-TIME SETUP ON THE RIDDIM</summary>
          <p><b>TEMPO:</b> hold SHIFT and press ERASE. Type 101, press ENTER, then MAIN. It now follows this app. Type 100 to undo.</p>
          <p><b>CHANNELS:</b> hold SHIFT and press ERASE. Type 120, press ENTER, then MAIN. Drums are then heard on channel 10 only, so bass notes can't set off other pads. Type 110 to undo.</p>
          <p id="rdBassSet"><b>BASS:</b> put a bass sound on group B, pad 1, and tap that pad. Hold SHIFT and press SOUND, let go, then press + until it says MIDI. Turn knob X to channel 2. Press MAIN. Do this once per project.</p></details>
      </div></div>
      <div id="rdCue" role="alertdialog" aria-label="Recording" hidden><p id="rdBig" role="alert"></p><p id="rdSmall"></p><div id="rdBar"><i></i></div>
        <div id="rdAsk" hidden><button class="btn" data-act="rdYes">YES</button><button class="btn" data-act="rdOnly" data-v="bass" data-both>NO BASS</button><button class="btn" data-act="rdOnly" data-v="drums" data-both>NO DRUMS</button><button class="btn" data-act="rdAgain">TRY AGAIN</button></div>
        <button class="btn" data-act="rdStop">CANCEL</button></div>
      <style>
        #rdPanel,#rdCue{position:fixed;inset:0;z-index:62;background:var(--bg);color:var(--fg)}
        #rdPanel[hidden],#rdCue[hidden],#rdAsk[hidden],#rdPanel [hidden],#rdAsk [hidden]{display:none!important}
        #rdPanel{overflow-y:auto}.rdin{max-width:560px;margin:0 auto;padding:12px 14px 40px;display:flex;flex-direction:column;gap:10px}
        #rdPanel p{margin:0;font-size:15px;line-height:1.45}#rdPanel h3{margin:8px 0 0;font-family:var(--f-display);font-weight:400;font-size:19px;letter-spacing:.12em;color:var(--amber)}
        #rdPanel .btn,#rdCue .btn{height:auto;flex:0 0 auto;min-height:52px;font-size:18px;line-height:1.1;padding:4px 14px;white-space:normal}
        .rdhd{display:flex;justify-content:space-between;align-items:center;font-family:var(--f-display);font-size:26px;letter-spacing:.08em}
        .rdrow{display:flex;gap:8px;align-items:center;margin:4px 0}#rdPanel .rdrow .btn{flex:1 1 0;min-width:0;padding:4px 6px}.rdrow span{flex:2}#rdOct{min-width:2em;text-align:center;font-size:20px}
        #rdOut{flex:1;min-height:48px;background:var(--panel);color:var(--fg);border:1px solid var(--line);font:inherit;font-size:16px}
        #rdPanel #rdMsg{color:var(--amber);min-height:1.45em;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:1}#rdPanel #rdGo{min-height:72px;font-size:clamp(20px,6vw,28px);background:var(--fg);color:var(--bg);text-shadow:none}#rdPanel #rdGo:disabled{opacity:.35}
        #rdPanel summary{cursor:pointer;min-height:44px;padding-top:12px;font-family:var(--f-display);font-size:19px;letter-spacing:.06em}#rdPanel details p{margin-bottom:8px}
        #rdCue{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:20px;text-align:center}
        #rdCue p{margin:0}#rdBig{font-family:var(--f-display);font-size:clamp(72px,20vw,170px);line-height:.85}#rdSmall{font-size:21px;line-height:1.35;max-width:26em}
        #rdBar{width:min(84vw,560px);height:20px;border:2px solid currentColor}#rdBar i{display:block;height:100%;width:0;background:currentColor}
        #rdCue.hold{background:var(--amber);color:#1a0f00;text-shadow:none}#rdCue.go{background:var(--fg);color:var(--bg);text-shadow:none}
        #rdCue.hold .btn,#rdCue.go .btn{color:inherit;border-color:currentColor;background:none;text-shadow:none}
        #rdAsk{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
      </style>`);
    el('rdOut').addEventListener('change', e => { outId = e.target.value; picked = true; draw(); emit('riddim'); });
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>SEND TO RIDDIM</h2><p>On the OUT tab. Records the beat and bass into a Teenage Engineering EP-40 over USB. Use Chrome on a computer, or the MIDIWeb Browser app on an iPhone. The Riddim follows the tempo from here, and the screen says when to hold RECORD and when to let go. Do the first-time setup on that page once.</p></section>');
  });
})();
