/* Punch Deck · patch: full step view
   A page that shows one 16-step pattern as big as the screen allows:
   - every drum sound named on the left, its hits across 16 numbered steps (tap a step to add or remove it)
   - under it the bass line as a step sequencer: one row per note it uses, with holds, accents and slides
     (tap to add or remove a bass note), and the notes written out
   Open it with FULL VIEW on the MACHINE tab (next to EDITING), on PO VIEW, or on a groove's page in LIB. MUTE BASS silences the bass (v41). ◄ ► step through the patterns.
   The playhead runs across it while the beat plays. It is a page of its own (ui.tab = 'steps') with no tab button.
   Drag to paint (v40): on any step grid (FULL VIEW, the MACHINE pads, the BASS grid) press a step and drag along the row.
   If the first step was empty, every step you pass turns on; if it was on, they turn off.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const NOTE = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const nn = m => NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);   // MIDI 60 = C4, same as the BASS tab
  const bassBase = B => 28 + ((B.key - 4 + 12) % 12) + 12 * (B.oct || 0);
  const has = v => v !== null && v !== undefined;

  function renderSteps(){
    const sec = $('#tab-steps'); if (!sec) return;
    sec.hidden = ui.tab !== 'steps' && !(ui.wide && ui.wide.has('steps'));   // wide.js: on a computer this sits beside other pages
    if (sec.hidden) return;
    const n = S.len / 16, p = Math.min(ui.page, n - 1), off = p * 16;
    const k = kit(), role = S.roles && S.roles[p] ? ' · ' + String(S.roles[p]).toUpperCase() : '';
    $('#svHead').textContent = `> STEP VIEW · PATTERN ${p + 1} OF ${n}${role} · ${typeof srcName === 'function' ? srcName() : styleName()} · ${k.name} · ${S.tempo} BPM${S.swing === 67 ? ' · TRIPLET FEEL' : S.swing ? ' · SWING ' + S.swing + '%' : ''}`;
    $('#svPat').textContent = `PATTERN ${p + 1} / ${n}`;
    $$('#svNav [data-act="svpage"]').forEach(b => { b.disabled = n === 1; });
    const fl = $('#svNav [data-act="follow"]'); if (fl){ fl.classList.toggle('on', !!ui.follow); fl.hidden = n === 1; }

    /* drums */
    let h = '<div></div>';
    for (let i = 0; i < 16; i++) h += `<div class="hdr${i % 4 === 0 ? ' beat' : ''}${i % 4 === 0 && i ? ' q' : ''}">${i + 1}</div>`;
    for (const t of TRACKS){
      const row = S.main[t.id], hits = row.slice(off, off + 16).filter(Boolean).length;
      h += `<div class="svl${S.locks[t.id] ? ' lk' : ''}">${t.name}<small>${hits || ''}</small></div>`;
      for (let i = 0; i < 16; i++){
        const j = off + i, v = row[j];
        h += `<button class="cell${i % 4 === 0 && i ? ' q' : ''}${v ? ' on' : ''}${v && v < 1 ? ' gh' : ''}" data-act="cell" data-t="${t.id}" data-v="${j}" data-idx="${j}" aria-label="${t.name} step ${i + 1}${v ? ', on' : ''}"></button>`;
      }
    }
    $('#svDrums').innerHTML = h;

    /* bass */
    const B = S.bass, bw = $('#svBassWrap');
    bw.hidden = !B || !B.n || B.n.length !== S.len;
    if (bw.hidden) return;
    const b = bassBase(B), used = new Set([0]);
    for (let i = 0; i < 16; i++){ const o = B.n[off + i]; if (has(o)) used.add(o); }
    const R = [...used].sort((x, y) => y - x);
    const tails = {};
    for (let i = 0; i < 16; i++){
      const j = off + i, o = B.n[j]; if (!has(o)) continue;
      for (let q = 1; q < Math.ceil(B.g[j] || 1) && i + q < 16; q++){ const jj = j + q; if (has(B.n[jj])) break; tails[jj] = o; }
    }
    let g = '<div></div>';
    for (let i = 0; i < 16; i++) g += `<div class="hdr${i % 4 === 0 ? ' beat' : ''}${i % 4 === 0 && i ? ' q' : ''}">${i + 1}</div>`;
    for (const r of R){
      const root = ((r % 12) + 12) % 12 === 0;
      g += `<div class="svl${root ? ' root' : ''}">${nn(b + r)}</div>`;
      for (let i = 0; i < 16; i++){
        const j = off + i, on = B.n[j] === r;
        g += `<button class="bc${root ? ' root' : ''}${i % 4 === 0 && i ? ' q' : ''}${on ? ' on' : ''}${on && B.a[j] > 0 ? ' acc' : ''}${on && B.a[j] < 0 ? ' gh' : ''}${on && B.s[j] ? ' sl' : ''}${!on && tails[j] === r ? ' tail' : ''}" data-act="bcell" data-v="${j}" data-o="${r}" data-idx="${j}" aria-label="Bass ${nn(b + r)} step ${i + 1}${on ? ', on' : ''}"></button>`;
      }
    }
    const grid = $('#svBass');
    grid.style.gridTemplateRows = `auto repeat(${R.length}, minmax(0, 1fr))`;
    grid.innerHTML = g;
    const notes = [];
    for (let i = 0; i < 16; i++){
      const j = off + i, o = B.n[j]; if (!has(o)) continue;
      notes.push(`<b>${i + 1}</b> ${nn(b + o)}${B.a[j] > 0 ? '!' : ''}${B.a[j] < 0 ? '(soft)' : ''}${B.g[j] > 1 ? ' ×' + B.g[j] : ''}${has(B.n[j + 1]) && B.s[j + 1] && j + 1 < off + 16 ? '~' : ''}`);
    }
    $('#svBassHead').innerHTML = `BASS · ${NOTE[B.key]} · ${notes.length} NOTE${notes.length === 1 ? '' : 'S'}${S.locks.bass ? ' · LOCKED' : ''}`;
    const muted = (ui.bassHear || 'mix') === 'mute';
    const mb = $('#svMute'); mb.classList.toggle('on', muted); mb.setAttribute('aria-pressed', String(muted));
    mb.textContent = muted ? 'BASS MUTED' : 'MUTE BASS';
    bw.classList.toggle('muted', muted);
    $('#svNotes').innerHTML = notes.length ? notes.join(' · ') + '<br><i>! accent · (soft) ghost · ×2 hold 2 steps · ~ slide into the next note</i>' : 'NO BASS NOTES ON THIS PATTERN · TAP A STEP TO ADD ONE ON THE ROOT, OR USE THE BASS TAB FOR OTHER NOTES';
  }

  Object.assign(A, {
    svopen(){ A.tab('steps'); },
    svmute(){ ui.bassHear = (ui.bassHear || 'mix') === 'mute' ? 'mix' : 'mute'; log(ui.bassHear === 'mute' ? 'BASS MUTED' : 'BASS ON'); render(); },   // same switch as HEAR on the BASS tab
    svback(){ const t = ui.stack && ui.stack.length ? ui.stack.pop() : 'machine'; ui.tab = t === 'steps' ? 'machine' : t; render(); },
    svpage(v){
      const n = S.len / 16; ui.page = (ui.page + (+v) + n) % n;
      if (ui.follow && playing){ ui.follow = false; log('FOLLOW OFF'); }
      render();
    },
  });

  /* ---------- drag to paint steps ---------- */
  let paint = null, swallowClick = 0;
  const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-act="cell"],[data-act="bcell"]'); };
  const rowKey = el => el.dataset.act === 'cell' ? 'd:' + el.dataset.t : 'b:' + el.dataset.o;
  function setStep(el, val){
    const j = +el.dataset.v;
    if (el.dataset.act === 'cell'){
      const id = el.dataset.t; if (!!S.main[id][j] === val) return false;
      S.main[id][j] = val ? 1 : 0;
      if (val){ try { audio(); VOICE[id](AC.currentTime + .01); } catch(_){} }
      return true;
    }
    const B = S.bass, o = +el.dataset.o; if (!B) return false;
    const isOn = B.n[j] === o; if (isOn === val) return false;
    if (val){ B.n[j] = o; B.g[j] = 1; B.a[j] = 0; B.s[j] = 0; } else { B.n[j] = null; B.s[j] = 0; B.a[j] = 0; }
    if (B.ed) B.ed[Math.floor(j / 16)] = 1;   // marks the pattern as hand-edited, like the BASS tab does
    return true;
  }
  document.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const el = e.target.closest('[data-act="cell"],[data-act="bcell"]'); if (!el || el.disabled) return;
    if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);   // touch: let moves reach other steps
    const j = +el.dataset.v, on = el.dataset.act === 'cell' ? !!S.main[el.dataset.t][j] : (S.bass && S.bass.n[j] === +el.dataset.o);
    paint = {key:rowKey(el), val:!on, done:new Set([el.dataset.v]), changed:false, id:e.pointerId};
    paint.changed = setStep(el, paint.val) || paint.changed;
    swallowClick = 1;   // this press already toggled the step, so the click that follows must not toggle it back
    render();
  }, true);
  document.addEventListener('pointermove', e => {
    if (!paint || e.pointerId !== paint.id) return;
    const el = cellAt(e.clientX, e.clientY);
    if (!el || rowKey(el) !== paint.key || paint.done.has(el.dataset.v)) return;
    paint.done.add(el.dataset.v);
    if (setStep(el, paint.val)){ paint.changed = true; render(); }
  }, true);
  const endPaint = e => {
    if (!paint || (e && e.pointerId !== paint.id)) return;
    if (paint.changed) touchHistory();
    paint = null; render();
    setTimeout(() => { swallowClick = 0; }, 350);
  };
  document.addEventListener('pointerup', endPaint, true);
  document.addEventListener('pointercancel', endPaint, true);
  window.addEventListener('click', e => {
    if (!swallowClick) return;
    if (e.target.closest && e.target.closest('[data-act="cell"],[data-act="bcell"]')){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  on('ready', () => {
    document.body.insertAdjacentHTML('beforeend', `<style>
      #tab-steps{gap:1cqh}
      #svNav{height:max(40px,6cqh)}
      #svNav .btn{flex:0 0 auto;padding:0 12px}
      #svNav .svback{flex:1 1 auto;text-align:left}
      #svPat{flex:none;align-self:center;font-family:var(--f-display);font-size:clamp(16px,3cqh,21px);letter-spacing:.06em;padding:0 6px}
      .svgrid{display:grid;grid-template-columns:62px repeat(16,minmax(0,1fr));gap:3px}
      #svDrums{flex:1 1 52%;min-height:0;grid-template-rows:auto repeat(5,minmax(0,1fr))}
      .svgrid .hdr{padding:2px 0}
      .svgrid .hdr.beat{color:var(--fg)}
      .svgrid .hdr.q,.svgrid .bc.q{margin-left:3px}
      .svl{font-family:var(--f-display);font-size:clamp(13px,2.5cqh,18px);color:var(--fg);display:flex;align-items:center;justify-content:space-between;gap:2px;line-height:1;white-space:nowrap;min-height:0;overflow:hidden;padding-right:3px}
      .svl small{color:var(--dim);font-size:.75em}
      .svl.lk{color:var(--amber)}
      .svl.root{color:var(--amber)}
      .cell.on.gh{opacity:.5}
      #svBassWrap{flex:1 1 42%;min-height:0;display:flex;flex-direction:column;gap:.6cqh;border-top:1px dashed var(--line);padding-top:.8cqh}
      #svBassWrap[hidden]{display:none}
      .svbh{display:flex;align-items:center;justify-content:space-between;gap:8px}
      #svMute{flex:none;padding:2px 10px;min-height:0;font-size:clamp(13px,2.3cqh,16px);letter-spacing:.06em}
      #svBassWrap.muted #svBass{opacity:.35}
      #svBassHead{margin:0;font-family:var(--f-display);color:var(--amber);font-size:clamp(14px,2.5cqh,17px);letter-spacing:.14em}
      #svBass{flex:1 1 auto;min-height:0}
      #svNotes{margin:0;flex:none;max-height:9cqh;overflow-y:auto;font-size:clamp(12px,2.2cqh,15px);line-height:1.35}
      #svNotes b{font-weight:400;color:var(--fg)}
      #svNotes i{font-style:normal;color:var(--dim)}
      .svbtn{flex:none;padding:0 8px;min-height:0;height:auto;font-size:inherit;letter-spacing:.06em;line-height:1.4;margin-left:8px}
      .padhead{align-items:center}
      [data-act="cell"],[data-act="bcell"]{touch-action:none;-webkit-user-select:none;user-select:none}
    </style>`);
    document.querySelector('#tab-po').insertAdjacentHTML('afterend', `
      <section id="tab-steps" class="tab" hidden>
        <p class="console" id="svHead">&gt; STEP VIEW</p>
        <div class="row" id="svNav">
          <button class="btn svback" data-act="svback" aria-label="Back">◄ BACK</button>
          <button class="btn" data-act="svpage" data-v="-1" aria-label="Previous pattern">◄</button>
          <span id="svPat"></span>
          <button class="btn" data-act="svpage" data-v="1" aria-label="Next pattern">►</button>
          <button class="btn follow" data-act="follow" aria-label="Follow the playing pattern">FOLLOW</button>
        </div>
        <div class="svgrid" id="svDrums" aria-label="Drum steps"></div>
        <div id="svBassWrap">
          <div class="svbh"><p id="svBassHead"></p><button class="btn" id="svMute" data-act="svmute" aria-pressed="false">MUTE BASS</button></div>
          <div class="svgrid" id="svBass" aria-label="Bass steps"></div>
          <p class="note" id="svNotes"></p>
        </div>
      </section>`);
    /* the FULL VIEW buttons: on MACHINE beside EDITING, and on PO VIEW beside STEP LIST */
    const ph = document.querySelector('#padwrap .padhead');
    if (ph) ph.insertAdjacentHTML('beforeend', '<button class="btn svbtn" data-act="svopen" aria-label="Open the full step view of this pattern">⛶ FULL VIEW</button>');
    const ib = document.querySelector('#infoBtn');
    if (ib) ib.insertAdjacentHTML('afterend', '<button class="btn" data-act="svopen" aria-label="Open the full step view of this pattern">FULL VIEW</button>');
  });
  on('render', renderSteps);
})();
