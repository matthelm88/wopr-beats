/* Punch Deck · patch: LIVE MUTES, SOLOS (v57) and PAD SHUFFLE (v54, all four groups since v62)
   A fifth button beside the effect banks on PERFORM opens this panel. On the wide PERFORM page it is always there, under the effects.
   - MUTES: one pad per sound, plus DRUMS and BASS for the whole group. They act at once, here and on the Riddim.
     A group mute sits on top of the single ones, so lifting it brings back only what you had. In HOLD MODE a mute lasts while you hold it.
     BASS is the same switch as MUTE BASS on GRID and HEAR on the BASS tab.
   - SOLOS: a SOLO key beside each mute. Solos add up, and a soloed sound is heard even if it is muted. The drum ones are the same
     switches as SOLO on PADS; BASS is HEAR: SOLO on the BASS tab.
   - PAD SHUFFLE: every drum moves to a random pad on the Riddim, in any group that is lit under SHUFFLE INTO. Each press deals new pads.
     The bass pad (group B, pad 1) is never used. The app can't see which pads are empty: a drum that lands on one is silent.
     PADS BACK puts them all back. Only live play is shuffled:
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
    const n = id === 'drums' ? 'DRUMS' : id === 'bass' ? 'BASS' : NAME[id];
    perfSay(`${n} ${off ? 'MUTED' : 'BACK'}`);
    render();
  }
  const isSolo = id => id === 'bass' ? ui.bassHear === 'solo' : !!ui.solo[id];
  let bassWas = 'mix';                                        // a bass that was muted before its solo is muted again after it
  function solo(id, on){
    if (id === 'bass'){ if (on){ bassWas = ui.bassHear === 'mute' ? 'mute' : 'mix'; ui.bassHear = 'solo'; } else ui.bassHear = bassWas; }
    else if (on) ui.solo[id] = true; else delete ui.solo[id];
    if (on && shutOut('bass')) RIDDIM.cutBass();
    perfSay(`${id === 'drums' ? 'DRUMS' : id === 'bass' ? 'BASS' : NAME[id]} SOLO ${on ? 'ON' : 'OFF'}`);
    render();
  }
  A.mutesOff = () => { Object.keys(mutes).forEach(k => delete mutes[k]); Object.keys(ui.solo).forEach(k => delete ui.solo[k]); ui.bassHear = 'mix'; perfSay('EVERYTHING BACK'); render(); };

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
    if (shuffled()) RIDDIM.swap = RIDDIM.shuffle();           // so a group you switch off goes quiet at once
    perfSay(`SHUFFLE USES GROUP ${into.join(' + ')}`); paint();
  };
  A.padShuffle = () => {
    RIDDIM.swap = RIDDIM.shuffle();
    perfSay(document.documentElement.classList.contains('lvon') ? 'PADS SHUFFLED · PADS BACK UNDOES IT' : 'PADS SHUFFLED · TURN ON RIDDIM LIVE TO HEAR IT'); paint();
  };
  A.padNormal = () => { RIDDIM.swap = {}; perfSay('PADS BACK TO NORMAL'); paint(); };

  /* ---------- screen ---------- */
  function paint(){
    const p = el('mutePanel'); if (!p) return;
    const show = wideHere() || ui.bank === PANEL;
    p.hidden = !show; p.classList.toggle('slim', wideHere());
    $('#fxgrid').hidden = ui.bank === PANEL;
    p.querySelectorAll('[data-mute]').forEach(b => {
      const id = b.dataset.mute, off = isOff(id), t = TRACKS.find(x => x.id === id);
      b.classList.toggle('off', off); b.classList.toggle('under', !off && (id === 'drums' ? IDS.every(shutOut) : shutOut(id) || muted(id)));
      b.setAttribute('aria-pressed', off);
      b.querySelector('small').textContent = off ? 'MUTED' : t ? (shuffled() && id === 'tom' ? '' : 'PAD ') + padsOf(t) : 'GROUP';
    });
    p.querySelectorAll('[data-solo]').forEach(b => { const on = isSolo(b.dataset.solo); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    p.querySelectorAll('[data-act="shufInto"]').forEach(b => { const on = into.includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    el('padNormal').disabled = !shuffled(); el('padShuffle').classList.toggle('on', shuffled());
    el('mutesOff').disabled = !['bass', 'drums', ...IDS].some(id => isOff(id) || isSolo(id));
  }
  const _pads = fxPads;
  fxPads = function(){
    _pads.apply(this, arguments);
    $('#banks').insertAdjacentHTML('beforeend', `<button class="btn cyc mbank${ui.bank === PANEL ? ' on' : ''}" data-act="bank" data-v="${PANEL}" aria-pressed="${ui.bank === PANEL}"><small>+ SOLO</small>MUTES</button>`);
    paint();
  };
  on('render', () => {
    if (wideHere() && ui.bank === PANEL){ ui.bank = PANEL - 1; fxPads(); }   // the wide page shows this panel anyway, so give the pads an effect bank
    paint();
  });
  const _rb = renderBar;                                      // a muted sound says so under PLAY, on every tab
  renderBar = function(){
    _rb.apply(this, arguments);
    const m = (mutes.drums ? ['DRUMS'] : []).concat(IDS.filter(id => mutes[id]).map(id => NAME[id]));
    if (m.length) $('#runStat').insertAdjacentHTML('beforeend', ` · <b>MUTED ${m.length > 3 ? m.length + ' SOUNDS' : m.join('+')}</b>`);
  };

  on('ready', () => {
    const pad = (id, n) => `<div class="mpad"><button class="mute${id === 'drums' || id === 'bass' ? ' grp' : ''}" data-mute="${id}" aria-label="Mute ${n}"><span>${n}</span><small></small></button><button class="solo" data-solo="${id}" aria-label="Solo ${n}">SOLO</button></div>`;
    $('#fxgrid').insertAdjacentHTML('afterend', `<div id="mutePanel" role="group" aria-label="Live mutes, solos and pad shuffle" hidden>
      <div id="muteGrid">${pad('drums', 'DRUMS')}${pad('bass', 'BASS')}${TRACKS.map(t => pad(t.id, t.name)).join('')}</div>
      <div id="padRow"><button class="btn" id="mutesOff" data-act="mutesOff">ALL BACK</button><button class="btn" id="padShuffle" data-act="padShuffle">PAD SHUFFLE</button><button class="btn" id="padNormal" data-act="padNormal">PADS BACK</button></div>
      <div id="intoRow" role="group" aria-label="Groups that pad shuffle uses"><span>SHUFFLE INTO</span>${GROUPS.map(g => `<button class="btn" data-act="shufInto" data-v="${g}" aria-label="Group ${g}">${g}</button>`).join('')}</div></div>`);

    /* pointerdown, not click: a mute has to land with the finger, and several fingers can play at once */
    const grid = el('muteGrid'), held = new Map();
    grid.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-mute],[data-solo]'); if (!b || e.button > 0) return;
      e.preventDefault();
      const sl = 'solo' in b.dataset, id = sl ? b.dataset.solo : b.dataset.mute, was = sl ? isSolo(id) : isOff(id), fn = sl ? solo : set;
      if (!ui.latch){ try { b.setPointerCapture(e.pointerId); } catch(_){} held.set(e.pointerId, {id, was, fn}); }
      fn(id, !was);
    });
    const up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.fn(h.id, h.was); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => grid.addEventListener(ev, up));
    grid.addEventListener('contextmenu', e => e.preventDefault());
    grid.addEventListener('keydown', e => {
      const b = e.target.closest('[data-mute],[data-solo]'); if (!b || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); if ('solo' in b.dataset) solo(b.dataset.solo, !isSolo(b.dataset.solo)); else set(b.dataset.mute, !isOff(b.dataset.mute));
    });

    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>PLAY THE RIDDIM LIVE</h2><p>Turn on RIDDIM LIVE, press play and open PERFORM. Bank 4, LIVE, has effects that change the notes themselves, so every one is heard on the Riddim. BASS UP and BASS DOWN move the bass an octave; BASS JUMP hops between two octaves in time with the beat, and BASS BOUNCE flips the octave on every note. BASS ONLY, DRUMS ONLY, KICK ONLY, KICK + SNARE and HATS ONLY drop everything else. DROPOUT takes random sounds away on every beat and ends by itself after a bar. CHANCE leaves single hits out at random. REPEAT FADE loops the beat you punch in on, quieter each time. PAD BURST shuffles the Riddim's pads only while you hold it, even in TAP MODE, and works on top of another effect. RANDOM FILL ends each pattern with a new fill. FADE IN and FADE OUT change how hard the notes hit, up to the end of the pattern. In HOLD MODE the bass and ONLY pads stop the moment you let go. In the other banks, OCTAVE UP and OCTAVE DOWN move the bass on the Riddim too. Its drums keep their pitch, because another note is another pad. Dimmed effects change only this app's sound.</p></section>
      <section><h2>MUTES, SOLOS AND PAD SHUFFLE</h2><p>MUTES sits beside the effect banks on PERFORM; on the wide PERFORM page the mutes are always under the effects. Tap a sound to drop it out, tap again to bring it back. DRUMS and BASS mute the whole group. SOLO beside a name plays only that sound; solo several to hear them together. A soloed sound is heard even if it is muted. In HOLD MODE a mute or solo lasts while you hold it. ALL BACK clears every mute and solo. PAD SHUFFLE sends every drum to a random pad on the Riddim, and every press deals new ones. SHUFFLE INTO picks the groups it uses: A, B, C and D. The small print shows where each drum went, such as C7. The bass pad (group B, pad 1) is left alone. A drum that lands on an empty pad is silent, so switch off a group that is mostly empty, or shuffle again. PADS BACK returns them to normal.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>
      .lvon .fx.apponly:not(.on):not(.armed){opacity:.38}
      #banks .btn{flex:1 1 0;min-width:0;overflow:hidden}
      #mutePanel{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:1cqh}
      #muteGrid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:1cqh 8px}
      .mpad{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:3px;min-width:0;min-height:0}
      .mute,.solo{border:2px solid var(--dim);border-radius:8px 3px 3px 8px;background:var(--lit);color:var(--fg);padding:2px;min-width:0;min-height:0;overflow:hidden;cursor:pointer;
        font-family:var(--f-display);font-size:clamp(20px,3.8cqh,30px);line-height:.9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;white-space:nowrap;
        touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
      .solo{border-radius:3px 8px 8px 3px;background:none;border-color:var(--line);font-size:17px}
      .mute.grp{border-color:var(--fg)}
      .mute small{font-size:max(11px,.55em);letter-spacing:.02em;opacity:.8}
      .mute.off{background:none;border-style:dashed;border-color:var(--amber);color:var(--amber)}
      .mute.under{opacity:.4}
      .solo.on{background:var(--fg);border-color:var(--fg);color:var(--bg);text-shadow:none}
      #padRow{flex:none;display:flex;gap:6px;height:max(44px,6.6cqh)}
      #padRow .btn,#intoRow .btn{flex:1 1 0;min-width:0;padding:0 2px}
      #intoRow{flex:none;display:flex;gap:6px;align-items:center;height:44px}
      #intoRow .btn{height:100%}
      #intoRow span{flex:none;font-size:13px;letter-spacing:.04em}
      #padShuffle.on{background:var(--amber);border-color:var(--amber);color:var(--bg)}
      #mutePanel.slim{flex:none}
      #mutePanel.slim #muteGrid{flex:none;grid-auto-rows:clamp(44px,7cqh,60px)}
      #mutePanel.slim .mute{font-size:clamp(17px,3cqh,24px);gap:1px}
      .wide[data-scr="perform"] .mbank{display:none}
    </style>`);
    fxPads();
  });
})();
