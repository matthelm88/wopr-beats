/* Punch Deck · patch: fills with toms and crash (v44)
   Two new lanes, TOMS and CRASH (added to TRACKS in core.js), used by fills:
   - Every fill (the FILL button, the LIB style fills, crossbreeds, song fills) moves some of its snare hits onto the toms,
     in one of six shapes: falling, all toms, roll then toms, alternating, half and half, or floor tom with kick.
     At most nine tom hits, so no tom plays more than three times; ghost notes stay on the snare.
   - Toms are one drum at three pitches: the tom hits in each bar go high, mid, low in order, so every run falls (tomLevel in core.js).
   - The crash lands on the downbeat after the fill. RESET on the fill takes the toms and that crash back out.
   - Hand-drum and drumline styles keep their own fills: no toms or crash there.
   NEW BEAT and TWEAK leave both lanes empty; you can still tap them in by hand, lock them and solo them like any sound.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const NO_TOMS = new Set(['africa', 'mideast', 'tihai', 'easia', 'brazil', 'drumline']);   // these fills already speak in their own drums
  const FLOOR_OK = new Set(['rock', 'metal', 'indust', 'punk', 'industrial', 'bigbeat', 'junk']);
  const SHAPES = ['FALLING', 'ALL TOMS', 'ROLL TO TOMS', 'ALTERNATING', 'HALF AND HALF', 'FLOOR AND KICK'];
  let lastShape = null, tapIdx = -1;
  const famNow = () => ui.libFill || S.genre;

  /* move part of a fill's snare onto the toms. base: the bar before the fill was written, f: the fill bar, R: random 0..1 */
  window.fillToms = function(base, f, fam, R, tri){
    R = R || rnd; lastShape = null;
    if (!f.tom || S.locks.tom || NO_TOMS.has(fam)) return f;
    let from = 12;
    for (let i = 0; i < 16; i++) if (IDS.some(id => base[id] && (base[id][i] || 0) !== (f[id][i] || 0))){ from = Math.min(i, 12); break; }
    for (let i = from; i < 16; i++) f.tom[i] = 0;
    const sn = [];
    for (let i = from; i < 16; i++) if (f.snare[i] >= 1) sn.push(i);
    let tm, shape;
    if (sn.length < 2){ tm = [12, 14]; shape = 'TWO TOMS'; }   // a sparse fill: two toms on the last beat (triplets 1 and 3 in triplet feel)
    else {
      const opts = FLOOR_OK.has(fam) ? 6 : 5;
      shape = SHAPES[Math.floor(R() * opts)];
      const n = sn.length, mid = from + (16 - from) / 2;
      tm = shape === 'FALLING' ? sn.slice(Math.ceil(n / 3))
        : shape === 'ALL TOMS' ? sn.slice(1)
        : shape === 'ROLL TO TOMS' || shape === 'FLOOR AND KICK' ? sn.slice(-2)
        : shape === 'ALTERNATING' ? sn.filter((_, r) => r % 2)
        : sn.filter(i => i >= mid);
      if (!tm.length) tm = sn.slice(-1);
    }
    tm = tm.slice(-9);   // at most nine: three per tom
    tm.forEach(i => {
      f.tom[i] = 1;
      if (!S.locks.snare) f.snare[i] = 0;
      if (shape === 'FLOOR AND KICK' && !S.locks.kick) f.kick[i] = 1;
    });
    lastShape = shape;
    return f;
  };

  /* the fill makers: FILL button, crossbreeds and song sections go through makeFill; LIB phrases call fillToms themselves */
  const _makeFill = makeFill;
  makeFill = function(base){ lanes(base, 16); const f = lanes(_makeFill(base), 16); return fillToms(base, f, famNow(), rnd, S.swing === 67); };

  /* the crash lands on the downbeat after a fill */
  function landCrash(p){
    const n = S.len / 16;
    if (n < 2 || S.locks.crash || NO_TOMS.has(famNow()) || !S.main.crash) return null;
    const q = (p + 1) % n;
    S.main.crash[q * 16] = 1;
    return q;
  }
  const landAll = () => Object.keys(S.roles).forEach(p => { if (S.roles[p] === 'FILL') landCrash(+p); });

  const _applyMove = applyMove;
  applyMove = function(name){
    _applyMove(name);
    if (name !== 'FILL') return;
    const p = ui.page;   // applyMove leaves the page on the fill (on a 16-step loop it adds pattern 2 and moves there)
    const q = landCrash(p);
    if (lastShape || q !== null){
      touchHistory();
      log(`FILL ON PATTERN ${p + 1}${lastShape ? ' · ' + lastShape : ''}${q !== null ? ` · CRASH ON ${q + 1}` : ''}`);
      render();
    }
  };
  ['lload', 'lcross', 'librand'].forEach(a => {
    const o = A[a]; if (!o) return;
    A[a] = function(){ const r = o.apply(this, arguments); landAll(); stampSrc(); touchHistory(); render(); return r; };
  });
  const _reset = A.reset;
  A.reset = function(){
    const p = ui.page, n = S.len / 16, wasFill = S.roles[p] === 'FILL';
    const r = _reset.apply(this, arguments);
    if (wasFill && S.roles[p] !== 'FILL' && n > 1 && !S.locks.crash && S.main.crash){ S.main.crash[((p + 1) % n) * 16] = 0; touchHistory(); render(); }
    return r;
  };

  /* toms sound at their pitch: high, mid or low by their place in the bar */
  const _tom = VOICE.tom;
  VOICE.tom = t => {
    const i = hitIdx >= 0 ? hitIdx : tapIdx, L = fxTom !== null ? fxTom : i >= 0 && S.main && S.main.tom ? tomLevel(S.main.tom, i) : 1;
    const o = fxPm; fxPm = o * TOM_PITCH[L];
    try { _tom(t); } finally { fxPm = o; }
  };
  const _cell = A.cell;
  A.cell = function(v){ tapIdx = +v; try { return _cell.apply(this, arguments); } finally { tapIdx = -1; } };

  /* on the pads, a tom shows its pitch */
  on('render', () => {
    if (ui.sel !== 'tom' || !S.main || !S.main.tom) return;
    $$('#pads .pad.on').forEach(b => { const s = b.querySelector('.s'); if (s){ s.textContent = ['T HI', 'T MID', 'T LO'][tomLevel(S.main.tom, +b.dataset.v)]; s.classList.add('tp'); } });
  });

  on('ready', () => {
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('afterend', `<section><h2>TOMS AND CRASH</h2><p>Two more sounds sit under METAL: TOMS and CRASH. Fills use them. Tap FILL (or load a LIB groove, whose fourth bar is its fill) and some of the fill's snare hits move to the toms, in one of six shapes: FALLING, ALL TOMS, ROLL TO TOMS, ALTERNATING, HALF AND HALF, or FLOOR AND KICK (floor tom and kick together, in rock, metal, punk and industrial). The console says which one you got; tap FILL again for another. Toms are one drum at three pitches: in each bar the tom hits go high, mid, low in order, so a run always falls, and no fill puts more than three hits on one tom. The pads show HI, MID or LO on each tom. The crash lands on the downbeat after the fill. RESET on the fill pattern takes the toms and that crash back out. NEW BEAT and TWEAK leave toms and crash empty, but you can tap them in, lock them and solo them like any sound. Hand-drum and drumline grooves keep their own fills, with no toms or crash. MIDI puts toms on notes 50, 47 and 43 (high, mid, low) and the crash on 49.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>
      .mini{height:13cqh!important;grid-template-rows:repeat(7,minmax(0,1fr))!important;gap:1px 2px!important}
      .mini .mlabel{font-size:clamp(9px,1.55cqh,13px)!important;line-height:1;padding:0 2px}
      .pad .s.tp{font-size:.6em;letter-spacing:.04em;white-space:nowrap}
      #svDrums{grid-template-rows:auto repeat(7,minmax(0,1fr))!important}
      #sgrid.drums{grid-template-rows:repeat(7,minmax(0,1fr))!important;gap:.6cqh 2px!important}
      .grid{grid-template-rows:auto repeat(7,minmax(0,1fr))}
    </style>`);
  });
})();
