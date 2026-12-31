/* Punch Deck · patch: LIVE MUTES and PAD SHUFFLE (v54)
   A fifth button beside the effect banks on PERFORM opens this panel. On the wide PERFORM page it is always there, under the effects.
   - MUTES: one pad per sound, plus DRUMS and BASS for the whole group. They act at once, here and on the Riddim.
     A group mute sits on top of the single ones, so lifting it brings back only what you had. In HOLD MODE a mute lasts while you hold it.
     BASS is the same switch as MUTE BASS on GRID and HEAR on the BASS tab.
   - PAD SHUFFLE: every drum moves to another pad of group A on the Riddim. PADS BACK puts them all back. Only live play is shuffled:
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
  const padNo = n => RIDDIM.PAD[RIDDIM.swap[n] || n][1];
  const padsOf = t => t.id === 'tom' ? [...TOM_NOTES].reverse().map(padNo).join(' ') : padNo(t.note);

  /* ---------- mutes ---------- */
  function set(id, off){
    if (id === 'bass'){ ui.bassHear = off ? 'mute' : 'mix'; if (off) RIDDIM.cutBass(); }
    else if (off) mutes[id] = true; else delete mutes[id];
    const n = id === 'drums' ? 'DRUMS' : id === 'bass' ? 'BASS' : NAME[id];
    perfSay(`${n} ${off ? 'MUTED' : 'BACK'}`);
    render();
  }
  A.mutesOff = () => { Object.keys(mutes).forEach(k => delete mutes[k]); if (ui.bassHear === 'mute') ui.bassHear = 'mix'; perfSay('EVERYTHING BACK'); render(); };

  /* ---------- pad shuffle ---------- */
  A.padShuffle = () => {
    const to = DN.slice();
    do for (let i = to.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [to[i], to[j]] = [to[j], to[i]]; }
    while (to.some((n, i) => n === DN[i]));                    // every drum moves
    RIDDIM.swap = Object.fromEntries(DN.map((n, i) => [n, to[i]]));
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
      b.classList.toggle('off', off); b.classList.toggle('under', !off && !!t && !!mutes.drums);
      b.setAttribute('aria-pressed', off);
      b.querySelector('small').textContent = off ? 'MUTED' : t ? 'PAD ' + padsOf(t) : 'GROUP';
    });
    el('padNormal').disabled = !shuffled(); el('padShuffle').classList.toggle('on', shuffled());
    el('mutesOff').disabled = !['bass', 'drums', ...IDS].some(isOff);
  }
  const _pads = fxPads;
  fxPads = function(){
    _pads.apply(this, arguments);
    $('#banks').insertAdjacentHTML('beforeend', `<button class="btn cyc mbank${ui.bank === PANEL ? ' on' : ''}" data-act="bank" data-v="${PANEL}" aria-pressed="${ui.bank === PANEL}"><small>PADS</small>MUTES</button>`);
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
    const pad = (id, n) => `<button class="mute${id === 'drums' || id === 'bass' ? ' grp' : ''}" data-mute="${id}" aria-label="Mute ${n}"><span>${n}</span><small></small></button>`;
    $('#fxgrid').insertAdjacentHTML('afterend', `<div id="mutePanel" role="group" aria-label="Live mutes and pad shuffle" hidden>
      <div id="muteGrid">${pad('drums', 'DRUMS')}${pad('bass', 'BASS')}${TRACKS.map(t => pad(t.id, t.name)).join('')}</div>
      <div id="padRow"><button class="btn" id="mutesOff" data-act="mutesOff">UNMUTE ALL</button><button class="btn" id="padShuffle" data-act="padShuffle">PAD SHUFFLE</button><button class="btn" id="padNormal" data-act="padNormal">PADS BACK</button></div></div>`);

    /* pointerdown, not click: a mute has to land with the finger, and several fingers can play at once */
    const grid = el('muteGrid'), held = new Map();
    grid.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-mute]'); if (!b || e.button > 0) return;
      e.preventDefault();
      const id = b.dataset.mute, was = isOff(id);
      if (!ui.latch){ try { b.setPointerCapture(e.pointerId); } catch(_){} held.set(e.pointerId, {id, was}); }
      set(id, !was);
    });
    const up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); set(h.id, h.was); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => grid.addEventListener(ev, up));
    grid.addEventListener('contextmenu', e => e.preventDefault());
    grid.addEventListener('keydown', e => {
      const b = e.target.closest('[data-mute]'); if (!b || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); set(b.dataset.mute, !isOff(b.dataset.mute));
    });

    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>PLAY THE RIDDIM LIVE</h2><p>Turn on RIDDIM LIVE, press play and open PERFORM. Bank 4, LIVE, has effects that change the notes themselves, so every one is heard on the Riddim. STUTTER 32, ROLL FASTER and ROLL SLOWER repeat the last hit. DOUBLE TIME runs the beat at twice the speed. BASS UP and BASS DOWN move the bass an octave; BASS JUMP hops between two octaves. BASS ONLY, DRUMS ONLY and KICK ONLY drop everything else. CHANCE leaves hits out at random. RANDOM FILL ends each pattern with a new fill. SWING, ACCENT, FADE IN and FADE OUT change the feel and how hard the notes hit. In HOLD MODE the bass and ONLY pads stop the moment you let go. In the other banks, OCTAVE UP and OCTAVE DOWN move the bass on the Riddim too. Its drums keep their pitch, because another note is another pad. Dimmed effects change only this app's sound.</p></section>
      <section><h2>MUTES AND PAD SHUFFLE</h2><p>MUTES sits beside the effect banks on PERFORM; on the wide PERFORM page the mutes are always under the effects. Tap a sound to drop it out, tap again to bring it back. DRUMS and BASS mute the whole group. In HOLD MODE a mute lasts while you hold it. PAD SHUFFLE sends every drum to another pad of group A on the Riddim, and the small numbers show which. PADS BACK returns them to normal.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>
      .lvon .fx.apponly:not(.on):not(.armed){opacity:.38}
      #banks .btn{flex:1 1 0;min-width:0;overflow:hidden}
      #mutePanel{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:1cqh}
      #muteGrid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:1cqh 5px}
      .mute{grid-column:span 2;border:2px solid var(--dim);border-radius:8px;background:var(--lit);color:var(--fg);padding:2px 4px;min-width:0;min-height:0;overflow:hidden;cursor:pointer;
        font-family:var(--f-display);font-size:clamp(20px,4.4cqh,32px);line-height:.9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;white-space:nowrap;
        touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
      .mute.grp{grid-column:span 3;color:var(--fg);border-color:var(--fg)}
      .mute:last-child{grid-column:1/-1}
      .mute small{font-size:.55em;letter-spacing:.06em;opacity:.8}
      .mute.off{background:none;border-style:dashed;border-color:var(--amber);color:var(--amber)}
      .mute.under{opacity:.4}
      #padRow{flex:none;display:flex;gap:6px;height:max(44px,6.6cqh)}
      #padRow .btn{flex:1 1 0;min-width:0;padding:0 2px}
      #padShuffle.on{background:var(--amber);border-color:var(--amber);color:var(--bg)}
      #mutePanel.slim{flex:none}
      #mutePanel.slim #muteGrid{flex:none;grid-template-columns:repeat(20,minmax(0,1fr));grid-auto-rows:clamp(44px,7.4cqh,64px)}
      #mutePanel.slim .mute{grid-column:span 5;font-size:clamp(17px,3cqh,24px)}
      #mutePanel.slim .mute:nth-child(n+5){grid-column:span 4}
      .wide[data-scr="perform"] .mbank{display:none}
    </style>`);
    fxPads();
  });
})();
