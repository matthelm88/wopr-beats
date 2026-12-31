/* Punch Deck · patch: LIVE MUTES, SOLOS (v57) and PAD SHUFFLE (v54, all four groups since v62)
   A fifth button beside the effect banks on PERFORM opens this panel. On the wide PERFORM page it is always there, under the effects.
   - ONE RULE for everything on the page (v63), the same as for the effect pads: turning something on is instant, and switching it back
     waits for the end of the 16-step pattern. What waits blinks; tap it again to keep it on. ALL OFF does that for effects, mutes,
     solos and the shuffle together. While the beat is stopped, everything switches at once.
   - MUTES: one pad per sound, plus DRUMS and BASS for the whole group, here and on the Riddim.
     A group mute sits on top of the single ones, so lifting it brings back only what you had. In HOLD MODE, letting go brings the sound back.
     BASS is the same switch as MUTE BASS on GRID and HEAR on the BASS tab.
   - SOLOS: a SOLO key under each mute (beside it on a short screen). Solos add up, and a soloed sound is heard even if it is muted. The drum ones are the same
     switches as SOLO on PADS; BASS is HEAR: SOLO on the BASS tab.
   - PAD SHUFFLE: every drum moves to a random pad on the Riddim, in any group that is lit beside it (A B C D). Press again to go back.
     NEW MIX deals other pads, and so does changing the groups; while shuffled, both wait for the pattern end too.
     The bass pad (group B, pad 1) is never used. The app can't see which pads are empty: a drum that lands on one is silent.
     Only live play is shuffled:
     SEND TO RIDDIM and RIDDIM SCENES keep the normal pads. Neither mutes nor the shuffle are saved with the beat.
   The mutes themselves (mutes, muted, heard) are in sequencer.js; live.js reads RIDDIM.swap when it sends a drum.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const PANEL = BANKS.length;                                 // the bank number of this panel
  const DN = Object.keys(RIDDIM.PAD).map(Number);             // the nine drum notes that have a pad
  const el = id => document.getElementById(id);
  const wideHere = () => !!ui.wide && ui.tab === 'perform';
  const isOff = id => id === 'bass' ? ui.bassHear === 'mute' : !!mutes[id];
  const shuffled = () => Object.keys(RIDDIM.swap).length > 0;
  const KEYCAP = ['.', '0', 'ENT', 1, 2, 3, 4, 5, 6, 7, 8, 9];  // the pads of a group in note order; group A starts at note 36, B at 48, C at 60, D at 72
  const GROUPS = ['A', 'B', 'C', 'D'], BASSPAD = 51;          // group B, pad 1
  const padNo = n => { const r = RIDDIM.swap[n]; return r ? GROUPS[Math.floor(r / 12) - 3] + KEYCAP[r % 12] : RIDDIM.PAD[n][1]; };
  const padsOf = t => t.id === 'tom' ? [...TOM_NOTES].reverse().map(padNo).join(' ') : padNo(t.note);

  /* ---------- mutes ---------- */
  function set(id, off){
    if (id === 'bass'){ ui.bassHear = off ? 'mute' : 'mix'; if (off) RIDDIM.cutBass(); }
    else if (off) mutes[id] = true; else delete mutes[id];
    back.delete('m:' + id); if (id === 'bass') back.delete('s:bass');   // one switch for both on the bass
  }
  const isSolo = id => id === 'bass' ? ui.bassHear === 'solo' : !!ui.solo[id];
  let bassWas = 'mix';                                        // a bass that was muted before its solo is muted again after it
  function solo(id, on){
    if (id === 'bass'){ if (on){ bassWas = ui.bassHear === 'mute' ? 'mute' : 'mix'; ui.bassHear = 'solo'; } else ui.bassHear = bassWas; }
    else if (on) ui.solo[id] = true; else delete ui.solo[id];
    if (on && shutOut('bass')) RIDDIM.cutBass();
    back.delete('s:' + id); if (on && id === 'bass') back.delete('m:bass');
  }

  /* ---------- switching back at the end of the pattern ---------- */
  const back = new Set();                                     // what is waiting: 'm:kick' (mute), 's:kick' (solo), 'shuf'
  let deal = false;                                           // new shuffled pads are waiting
  const KEYSOF = ['drums', 'bass', ...IDS];
  const isOn = k => k === 'shuf' ? shuffled() : k[0] === 'm' ? isOff(k.slice(2)) : isSolo(k.slice(2));
  const allOn = () => [...KEYSOF.map(id => 's:' + id), ...KEYSOF.map(id => 'm:' + id), 'shuf'].filter(isOn);
  const nameOf = k => { if (k === 'shuf') return 'PAD SHUFFLE'; const id = k.slice(2); return (id === 'drums' ? 'DRUMS' : id === 'bass' ? 'BASS' : NAME[id]) + (k[0] === 's' ? ' SOLO' : ' MUTE'); };
  function land(t){                                           // t: when the downbeat sounds; the clock runs up to a tenth of a second ahead of it
    if (!back.size && !deal) return;
    const go = [...back].filter(k => k !== 'shuf'), bassOn = !shutOut('bass') && !muted('bass');
    if (back.has('shuf')) RIDDIM.swap = {}; else if (deal && shuffled()) RIDDIM.swap = RIDDIM.shuffle();
    deal = false;
    go.filter(k => k[0] === 's' && isOn(k)).forEach(k => solo(k.slice(2), false));   // solos first: a bass that was muted before its solo is muted again
    go.filter(k => k[0] === 'm' && isOn(k)).forEach(k => set(k.slice(2), false));
    back.clear();
    if (t !== undefined && bassOn && (shutOut('bass') || muted('bass'))) later(t, RIDDIM.cutBass);
    if (t === undefined) render(); else later(t, render);
  }
  function giveBack(ks){ perfMsg = null; ks.forEach(k => back.add(k)); if (!playing) land(); else render(); }
  /* one press of a mute or solo key. Returns true if it is on now, so HOLD MODE knows to bring it back */
  function press(k){
    const id = k.slice(2);
    if (!isOn(k)){ (k[0] === 'm' ? set : solo)(id, true); perfSay(nameOf(k) + ' ON'); render(); return true; }
    if (back.has(k)){ back.delete(k); if (k === 's:bass') back.delete('m:bass'); perfSay(nameOf(k) + ' STAYS ON'); render(); return true; }
    giveBack([k]); return false;
  }
  const _bound = fxBoundary; fxBoundary = function(g, t){ land(t); return _bound.apply(this, arguments); };
  const _stop = stop; stop = function(){ _stop.apply(this, arguments); land(); };   // nothing is left waiting for a pattern that never ends
  const _allOff = fxAllOff;
  fxAllOff = function(){
    const ks = allOn(); if (isSolo('bass') && bassWas === 'mute') ks.push('m:bass');
    if (!live && !ks.length){ fxPending = null; perfSay('NOTHING IS ON'); return; }
    _allOff.apply(this, arguments); deal = false;
    if (ks.length) giveBack(ks);
  };
  const _show = fxShow;
  fxShow = function(){
    _show.apply(this, arguments);
    const on = allOn(), wait = on.filter(k => back.has(k)), fxEnd = !!live && !!fxPending && fxPending.type === 'stop';
    $('#allOffBtn').classList.toggle('ending', playing && (on.length || live) ? wait.length === on.length && (!live || fxEnd) : false);
    if (!perfMsg && (wait.length || deal)){
      const w = wait.map(nameOf).concat(deal ? ['NEW PADS'] : []), txt = w.length > 2 ? `${w.length} SWITCHES` : w.join(' + ');
      $('#perfHead').textContent = `> ${txt} ${deal && w.length === 1 ? 'START' : w.length > 1 ? 'END' : 'ENDS'} AT PATTERN END` + (live ? ` · ${FXNAME[live.id]}` + (fxPending ? ' TOO' : ' STAYS') : '');
    }
  };

  /* ---------- pad shuffle ---------- */
  let into = String(store.get('wopr.shuffle', 'ABCD')).split('').filter(g => GROUPS.includes(g));   // the groups to deal pads from
  if (!into.length) into = GROUPS.slice();
  const pool = () => into.flatMap(g => g === 'A' ? Object.values(RIDDIM.PAD).map(p => p[0]) : KEYCAP.map((_, i) => 36 + 12 * GROUPS.indexOf(g) + i).filter(n => n !== BASSPAD));
  RIDDIM.shuffle = () => {
    const all = pool(), old = RIDDIM.swap; let to;
    do {
      to = all.slice();
      for (let i = to.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [to[i], to[j]] = [to[j], to[i]]; }
    } while (DN.some((n, i) => to[i] === RIDDIM.PAD[n][0] || to[i] === old[n]));   // every drum moves, and moves again on the next press
    return Object.fromEntries(DN.map((n, i) => [n, to[i]]));
  };
  A.shufInto = g => {
    if (into.length === 1 && into[0] === g){ perfSay('KEEP AT LEAST ONE GROUP LIT'); return; }
    into = GROUPS.filter(x => into.includes(x) !== (x === g)); store.set('wopr.shuffle', into.join(''));
    perfSay(`SHUFFLE USES GROUP ${into.join(' + ')}`); if (shuffled()) redeal(); render();
  };
  function redeal(){ if (playing){ back.delete('shuf'); deal = true; } else RIDDIM.swap = RIDDIM.shuffle(); }
  A.padShuffle = () => {
    if (!shuffled()){ RIDDIM.swap = RIDDIM.shuffle(); perfSay(document.documentElement.classList.contains('lvon') ? 'PADS SHUFFLED · TAP AGAIN TO GO BACK' : 'PADS SHUFFLED · TURN ON RIDDIM LIVE TO HEAR IT'); render(); }
    else if (back.has('shuf')){ back.delete('shuf'); perfSay('PADS STAY SHUFFLED'); render(); }
    else { deal = false; giveBack(['shuf']); }
  };
  A.padDeal = () => { if (!shuffled()) return A.padShuffle(); if (deal) deal = false; else redeal(); perfMsg = null; render(); };

  /* ---------- screen ---------- */
  function paint(){
    const p = el('mutePanel'); if (!p) return;
    const show = wideHere() || ui.bank === PANEL;
    p.hidden = !show;
    $('#fxgrid').hidden = ui.bank === PANEL;
    p.querySelectorAll('[data-mute],[data-solo]').forEach(b => { const k = b.dataset.solo ? 's:' + b.dataset.solo : 'm:' + b.dataset.mute; b.classList.toggle('ending', back.has(k) && isOn(k)); });
    p.querySelectorAll('[data-mute]').forEach(b => {
      const id = b.dataset.mute, off = isOff(id), t = TRACKS.find(x => x.id === id);
      b.classList.toggle('off', off); b.classList.toggle('under', !off && (id === 'drums' ? IDS.every(shutOut) : shutOut(id) || muted(id)));
      b.setAttribute('aria-pressed', off);
      b.querySelector('small').textContent = off ? (back.has('m:' + id) ? 'COMING BACK' : 'MUTED') : t ? (shuffled() && id === 'tom' ? '' : 'PAD ') + padsOf(t) : 'GROUP';
    });
    p.querySelectorAll('[data-solo]').forEach(b => { const on = isSolo(b.dataset.solo); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    p.querySelectorAll('[data-act="shufInto"]').forEach(b => { const on = into.includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const sh = el('padShuffle'); sh.classList.toggle('on', shuffled()); sh.setAttribute('aria-pressed', shuffled()); sh.classList.toggle('ending', back.has('shuf') && shuffled());
    el('padDeal').classList.toggle('ending', deal);
  }
  const _pads = fxPads;
  fxPads = function(){
    _pads.apply(this, arguments);
    $('#banks').insertAdjacentHTML('beforeend', `<button class="btn cyc mbank${ui.bank === PANEL ? ' on' : ''}" data-act="bank" data-v="${PANEL}" aria-pressed="${ui.bank === PANEL}"><small>+ SOLO</small>MUTES</button>`);
    paint();
  };
  on('render', () => {
    if (wideHere() && ui.bank === PANEL){ ui.bank = PANEL - 1; fxPads(); }   // the wide page shows this panel anyway, so give the pads an effect bank
    paint(); fxShow();
  });
  const _rb = renderBar;                                      // a muted sound says so under PLAY, on every tab
  renderBar = function(){
    _rb.apply(this, arguments);
    const m = (mutes.drums ? ['DRUMS'] : []).concat(IDS.filter(id => mutes[id]).map(id => NAME[id]));
    if (!m.length) return;
    const say = `MUTED ${m.length > 3 ? m.length + ' SOUNDS' : m.join('+')}`, r = $('#runStat'), b = r.querySelector('b');
    if (b) b.textContent += ' · ' + say;                      // one line with the solo, so the small display does not overflow
    else if (r.innerHTML.includes('HEARING FULL KIT')) r.innerHTML = r.innerHTML.replace('HEARING FULL KIT', `<b>${say}</b>`);
    else r.insertAdjacentHTML('beforeend', ` · <b>${say}</b>`);
  };

  on('ready', () => {
    const pad = (id, n) => `<div class="mpad"><button class="mute${id === 'drums' || id === 'bass' ? ' grp' : ''}" data-mute="${id}" aria-label="Mute ${n}">${ICSVG(id === 'drums' ? 'kit' : id)}<span>${n}</span><small></small></button><button class="solo" data-solo="${id}" aria-label="Solo ${n}">SOLO</button></div>`;
    $('#fxgrid').insertAdjacentHTML('afterend', `<div id="mutePanel" role="group" aria-label="Live mutes, solos and pad shuffle" hidden>
      <div id="muteGrid">${pad('drums', 'DRUMS')}${pad('bass', 'BASS')}${TRACKS.map(t => pad(t.id, t.name)).join('')}</div>
      <div id="padRow"><button class="btn" id="padShuffle" data-act="padShuffle">PAD SHUFFLE</button><button class="btn" id="padDeal" data-act="padDeal">NEW MIX</button>
      <div id="intoRow" role="group" aria-label="Groups that pad shuffle uses">${GROUPS.map(g => `<button class="btn" data-act="shufInto" data-v="${g}" aria-label="Group ${g}">${g}</button>`).join('')}</div></div></div>`);

    /* pointerdown, not click: a mute has to land with the finger, and several fingers can play at once */
    const grid = el('muteGrid'), held = new Map(), keyOf = b => 'solo' in b.dataset ? 's:' + b.dataset.solo : 'm:' + b.dataset.mute;
    grid.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-mute],[data-solo]'); if (!b || e.button > 0) return;
      e.preventDefault();
      const k = keyOf(b), on = press(k);
      if (!ui.latch && on){ try { b.setPointerCapture(e.pointerId); } catch(_){} held.set(e.pointerId, k); }
    });
    const up = e => { const k = held.get(e.pointerId); if (!k) return; held.delete(e.pointerId); if (isOn(k)) giveBack([k]); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => grid.addEventListener(ev, up));
    grid.addEventListener('contextmenu', e => e.preventDefault());
    grid.addEventListener('keydown', e => {
      const b = e.target.closest('[data-mute],[data-solo]'); if (!b || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); press(keyOf(b));
    });

    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>PLAY THE RIDDIM LIVE</h2><p>Turn on RIDDIM LIVE, press play and open PERFORM. Bank 4, LIVE, has effects that change the notes themselves, so every one is heard on the Riddim. BASS UP and BASS DOWN move the bass an octave; BASS JUMP hops between two octaves in time with the beat, and BASS BOUNCE flips the octave on every note. BASS ONLY, DRUMS ONLY, KICK ONLY, KICK + SNARE and HATS ONLY drop everything else. DROPOUT takes random sounds away on every beat and ends by itself after a bar. CHANCE leaves single hits out at random. REPEAT FADE loops the beat you punch in on, quieter each time. PAD BURST shuffles the Riddim's pads only while you hold it, even in TAP MODE, and works on top of another effect. RANDOM FILL ends each pattern with a new fill. FADE IN and FADE OUT change how hard the notes hit, up to the end of the pattern. In HOLD MODE the bass and ONLY pads stop the moment you let go. In the other banks, OCTAVE UP and OCTAVE DOWN move the bass on the Riddim too. Its drums keep their pitch, because another note is another pad. Dimmed effects change only this app's sound.</p></section>
      <section><h2>MUTES, SOLOS AND PAD SHUFFLE</h2><p>MUTES sits beside the effect banks on PERFORM; on the wide PERFORM page the mutes are always beside the effects. Everything on the page follows one rule: it starts the moment you tap, and it switches back at the end of the 16-step pattern. While it waits it blinks; tap it again to keep it on. Tap a sound to drop it out, tap again to bring it back. DRUMS and BASS mute the whole group. SOLO under a name plays only that sound; solo several to hear them together. A soloed sound is heard even if it is muted. In HOLD MODE, letting go of a mute or solo ends it at the end of the pattern. ALL OFF ends everything together: effects, mutes, solos and the pad shuffle. PAD SHUFFLE sends every drum to a random pad on the Riddim; tap it again to go back. NEW MIX deals other pads. A, B, C and D pick the groups it uses. The small print shows where each drum went, such as C7. The bass pad (group B, pad 1) is left alone. A drum that lands on an empty pad is silent, so switch off a group that is mostly empty, or tap NEW MIX.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>
      .lvon .fx.apponly:not(.on):not(.armed){opacity:.38}
      #banks .btn{flex:1 1 0;min-width:0;overflow:hidden}
      #mutePanel{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:1cqh}
      #muteGrid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:clamp(8px,1.5cqh,14px) 8px}
      .mpad{display:grid;grid-template-rows:minmax(0,1fr) clamp(34px,5.4cqh,50px);gap:4px;min-width:0;min-height:0}
      .mute,.solo{border:2px solid var(--dim);border-radius:8px 8px 3px 3px;background:var(--lit);color:var(--fg);padding:2px;min-width:0;min-height:0;overflow:hidden;cursor:pointer;
        font-family:var(--f-display);font-size:clamp(20px,3.8cqh,30px);line-height:.9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;white-space:nowrap;
        touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
      .solo{border-radius:3px 3px 8px 8px;background:none;border-color:var(--line);font-size:17px}
      .mute .ic{--ih:clamp(20px,4cqh,38px)}
      .mute.grp{border-color:var(--fg)}
      .mute small{font-size:max(11px,.55em);letter-spacing:.02em;opacity:.8}
      .mute.off{background:none;border-style:dashed;border-color:var(--amber);color:var(--amber)}
      .mute.under{opacity:.4}
      .solo.on{background:var(--fg);border-color:var(--fg);color:var(--bg);text-shadow:none}
      .mute.ending,.solo.ending,#padShuffle.ending,#padDeal.ending{animation:fxblink .5s steps(1) infinite}
      @media (prefers-reduced-motion:reduce){.mute.ending,.solo.ending,#padShuffle.ending,#padDeal.ending{animation:none;outline:2px dashed var(--amber);outline-offset:1px}}
      #padRow{flex:none;display:flex;gap:6px;height:max(44px,6.6cqh)}
      #padRow .btn{flex:1 1 0;min-width:0;padding:0 2px}
      #padRow>.btn{line-height:1;white-space:normal}
      #padShuffle{flex-grow:1.35!important}
      #intoRow{flex:1.7 1 0;min-width:0;display:flex;gap:3px}
      #padShuffle.on{background:var(--amber);border-color:var(--amber);color:var(--bg)}
      /* the wide page: effects on the left, mutes, solos and the switches on the right */
      .wide[data-scr="perform"] #tab-perform:not([hidden]){display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:10px 22px}
      .wide[data-scr="perform"] #perfHead{grid-area:1/1;height:36px}
      .wide[data-scr="perform"] .perfbar{grid-area:1/2;height:36px}
      .wide[data-scr="perform"] .pfbanks{grid-area:2/1}
      .wide[data-scr="perform"] #fxgrid{grid-area:3/1/6/2;gap:10px}
      .wide[data-scr="perform"] #mutePanel{grid-area:2/2/4/3;gap:10px}
      .wide[data-scr="perform"] .pfplay{grid-area:4/2}
      .wide[data-scr="perform"] .pfkeep{grid-area:5/2}
      .wide[data-scr="perform"] :is(.pfplay,.pfkeep,#padRow){height:clamp(40px,6.4cqh,56px)}
      .wide[data-scr="perform"] .fx{padding:6px 10px}
      .wide[data-scr="perform"] .fx .nm{font-size:clamp(20px,4.6cqh,36px)}
      .wide[data-scr="perform"] .fx .n{font-size:17px;top:7px;left:10px}
      .wide[data-scr="perform"] .fx .g{font-size:12px;top:8px;right:9px}
      .wide[data-scr="perform"] .banks .btn small{font-size:12px}
      /* a low window or a short phone: SOLO goes back beside the name */
      @media (max-height:760px){html:not(.wide) .mpad{grid-template-rows:none;grid-template-columns:minmax(0,1fr) 44px}html:not(.wide) .mute .ic{display:none}html:not(.wide) .mute{font-size:clamp(17px,3cqh,20px);border-radius:8px 3px 3px 8px}}
      @media (max-height:700px){.wide[data-scr="perform"] .mpad{grid-template-rows:none;grid-template-columns:minmax(0,1fr) 52px}
        .wide[data-scr="perform"] .mute .ic{display:none}.wide[data-scr="perform"] .mute{font-size:20px}}
      .wide[data-scr="perform"] .mbank{display:none}
    </style>`);
    fxPads();
  });
})();
