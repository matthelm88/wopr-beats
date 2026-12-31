/* Punch Deck · patch: the hardware look
   Turns the app into a grey unit with square keys, knobs and a black display. The styling is css/deck.css.
   The buttons are the app's own, moved with CSS, so HELP and every other patch still find them. This file adds:
   - the display's left side (style, kit, tempo, length and a ring of the picked sound's hits) and the drum icons
   - four knobs: STYLE, KIT, DEFCON, SWING. Tap for a menu or the next value, drag up or down to turn
   - LOOK on the OUT tab: LIGHT or BLACK hardware, or CLASSIC GREEN for the terminal
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const root = document.documentElement, KEYL = 'punchdeck.look';
  const hw = () => root.dataset.look === 'deck';
  const ICON = {kick:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/>', snare:'<rect x="3" y="8" width="18" height="9"/><path d="M3 11h18M7 17l2-6M13 17l2-6"/>',
    chat:'<path d="M3 11h18M3 14h18M12 5v15"/>', ohat:'<path d="M3 8l18-2M3 15h18M12 3v18"/>', perc:'<path d="M8 4h8l3 15H5z"/>',
    tom:'<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 4 16 4 16 0V8"/>', crash:'<path d="M3 12c4-6 14-6 18 0M12 8v13M8 21h8"/>'};
  const COL = {kick:'--c1', snare:'--c2', chat:'--c3', ohat:'--c4', perc:'--c5', tom:'--c6', crash:'--c7'};
  const icon = id => `<svg class="dki" viewBox="0 0 24 24" fill="none" stroke="var(${COL[id]})" stroke-width="2" aria-hidden="true">${ICON[id]}</svg>`;

  /* ---------- knobs ---------- */
  const SW = [0, 8, 16, 24, 32, 40, 50], GK = Object.keys(GENRES);
  const KN = {
    style:{name:'STYLE', c:'w', n:() => GK.length, i:() => GK.indexOf(S.genre), txt:i => GENRES[GK[i]].name, set:i => A.genre(GK[i]), tap:b => A.cstyle(null, b)},
    kit:{name:'KIT', c:'g', n:() => KITS[S.genre].length, i:() => S.kit % KITS[S.genre].length, txt:i => KITS[S.genre][i].name,
      set:i => { S.kit = i; touchHistory(); log(`KIT · ${kit().name}`); if (!playing) preview(); render(); }, tap:b => A.ckit(null, b)},
    def:{name:'DEFCON', c:'o', n:() => 5, i:() => 5 - S.defcon, txt:i => `DEFCON ${5 - i}`, set:i => A.defcon(String(5 - i)), tap:() => A.defcon(String(S.defcon === 1 ? 5 : S.defcon - 1))},
    swing:{name:'SWING', c:'b', n:() => SW.length, i:() => { let k = 0; SW.forEach((w, j) => { if (Math.abs(w - S.swing) < Math.abs(SW[k] - S.swing)) k = j; }); return k; }, txt:i => `SWING ${SW[i]}%`,
      set:i => { S.swing = SW[i]; touchHistory(); log(`SWING ${S.swing}%`); render(); }, tap:() => A.cswing()},
  };
  const ang = (i, n) => -135 + (n > 1 ? i / (n - 1) : 0) * 270;
  function paint(k, i, live){
    const b = $(`[data-knob="${k}"]`), d = KN[k]; if (!b) return;
    b.style.setProperty('--r', ang(i, d.n()) + 'deg');
    if (live) b.lastElementChild.textContent = d.txt(i);       // while you turn it, the name of what you would get
    else b.lastElementChild.innerHTML = ICSVG(k) + (k === 'def' ? 5 - i : k === 'swing' ? S.swing + '%' : '');
    b.title = d.name;
    b.setAttribute('aria-label', `${d.name}: ${d.txt(i)}. Tap to change, or drag up and down`);
  }
  A.knob = (v, b) => { if (!turned) KN[v].tap(b); };
  let drag = null, turned = false;
  document.addEventListener('pointerdown', e => {
    turned = false;
    const b = e.target.closest('[data-knob]'); if (!b || e.button > 0) return;
    const k = b.dataset.knob; drag = {k, b, id:e.pointerId, x:e.clientX, y:e.clientY, from:KN[k].i(), at:KN[k].i()};
    try { b.setPointerCapture(e.pointerId); } catch(_){}
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = (drag.y - e.clientY) + (e.clientX - drag.x);
    if (Math.abs(d) > 8) turned = true;
    if (!turned) return;
    const i = Math.max(0, Math.min(KN[drag.k].n() - 1, drag.from + Math.round(d / 22)));
    if (i !== drag.at){ drag.at = i; paint(drag.k, i, true); }
  });
  const drop = ok => e => {
    if (!drag || e.pointerId !== drag.id) return;
    const g = drag; drag = null;
    if (ok && turned && g.at !== g.from) KN[g.k].set(g.at); else paint(g.k, KN[g.k].i());   // it changes when you let go, so passing a style does not roll a beat
  };
  document.addEventListener('pointerup', drop(true)); document.addEventListener('pointercancel', drop(false));
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('[data-knob]'), s = {ArrowUp:1, ArrowRight:1, ArrowDown:-1, ArrowLeft:-1}[e.key];
    if (!b || !s) return; e.preventDefault(); turned = false;
    const d = KN[b.dataset.knob], i = Math.max(0, Math.min(d.n() - 1, d.i() + s)); if (i !== d.i()) d.set(i);
  });

  /* ---------- the display ---------- */
  const arc = i => { const r = Math.PI / 180, a = i * 22.5 - 88, z = a + 18.5, p = (R, t) => (24 + R * Math.cos(t * r)).toFixed(2) + ' ' + (24 + R * Math.sin(t * r)).toFixed(2);
    return `<path d="M${p(23, a)}A23 23 0 0 1 ${p(23, z)}L${p(14, z)}A14 14 0 0 0 ${p(14, a)}z"/>`; };
  const bpm = () => { const t = $('#dkBpm'); if (t) t.innerHTML = `${S.tempo}<small>BPM</small>`; };
  const _bar = renderBar; renderBar = function(){ _bar.apply(this, arguments); bpm(); };
  const _mark = mark; mark = function(){ _mark.apply(this, arguments); if (hw()) $$('#dkRing path').forEach((p, i) => p.classList.toggle('now', !!cur && cur.idx % 16 === i)); };

  on('render', () => {
    document.querySelectorAll('#lookRow .btn').forEach(b => { const o = b.dataset.v === (!hw() ? 'classic' : root.dataset.tone === 'black' ? 'black' : 'deck'); b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
    if (!hw()) return;
    $('#tab-machine').classList.toggle('dkmoves', !!ui.movesOpen); $('#mid').classList.toggle('dkmoves', !!ui.movesOpen);
    const g = $('#actions [data-act="reset"]'); if (g) g.tabIndex = ui.movesOpen ? 0 : -1;
    $('#dkStyle').textContent = styleName(); $('#dkKit').textContent = kit().name;
    $('#dkSteps').textContent = `${S.len} STEPS`; $('#dkHear').textContent = ui.mono ? 'MONO' : 'FULL KIT';
    bpm();
    $$('#dkRing path').forEach((p, i) => p.classList.toggle('on', !!S.main[ui.sel][ui.page * 16 + i]));
    Object.keys(KN).forEach(k => { if (!drag || drag.k !== k) paint(k, KN[k].i()); });
    $$('#mini .mlabel').forEach(l => { const f = l.querySelector('i'), t = NAME[l.dataset.v]; l.setAttribute('aria-label', t + (f ? ', ' + f.textContent.replace('L', 'locked ').replace('S', 'solo') : '')); l.innerHTML = icon(l.dataset.v); });
  });

  const _tab = A.tab;
  A.tab = function(v, b){ if (v === 'beat' && hw() && ui.wide) ui.lastBeat = 'machine'; return _tab.call(this, v, b); };   // BEAT leaves the PO steps, which OUT opens here

  A.look = v => {                                             // 'deck' is the light hardware, 'black' the black one, 'classic' the green terminal
    if (v !== 'classic') setTone(v === 'black' ? 'black' : 'light');
    v = v === 'classic' ? v : 'deck';
    if (v === 'deck') root.dataset.look = 'deck'; else delete root.dataset.look;
    try { localStorage.setItem(KEYL, v); } catch(_){}
    render();
  };

  on('ready', () => {
    $('.top').insertAdjacentHTML('beforeend', '<div id="dkGrille" aria-hidden="true"></div>');
    $('#tab-machine>.console').insertAdjacentHTML('beforebegin', `<div id="dkStat">
      <button class="dks" id="dkStyle" data-act="cstyle" aria-label="Style"></button><button class="dks k" id="dkKit" data-act="ckit" aria-label="Kit"></button>
      <b id="dkBpm"></b><svg id="dkRing" viewBox="0 0 48 48" aria-hidden="true">${Array.from({length:16}, (_, i) => arc(i)).join('')}</svg>
      <button class="dks d" id="dkSteps" data-act="csteps"></button><button class="dks d" id="dkHear" data-act="chear"></button></div>`);
    ['dkStyle', 'dkKit'].forEach(i => $('#' + i).removeAttribute('aria-label'));
    $('#padwrap').insertAdjacentHTML('afterend', `<div id="dkKnobs">${Object.keys(KN).map(k => `<button class="knob ${KN[k].c}" data-act="knob" data-v="${k}" data-knob="${k}"><i></i><span></span></button>`).join('')}</div>`);
    $('#outPanel').insertAdjacentHTML('beforeend', '<div class="ogrp" id="lookRow"><h3>LOOK</h3><div class="row"><button class="btn" data-act="look" data-v="deck">LIGHT</button><button class="btn" data-act="look" data-v="black">BLACK</button><button class="btn" data-act="look" data-v="classic">CLASSIC GREEN</button></div></div>');
    $('#outPanel').append($('#outPanel .osaved'));      // SAVED BEATS stays last, right above its list
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>THE HARDWARE LOOK</h2><p>The black display shows the beat; the keys under it change the beat. Pick a sound on the drum keys, then tap the 16 numbered keys to add or remove its hits. Tap the STYLE or KIT knob for a list, or drag any knob up or down to turn it; it changes when you let go. MOVES swaps the 16 keys for section moves and spices, and shows RESET. On a wide screen, ALL, DRUMS and BASS above the display choose what it shows; BASS also brings up the key, scale and tone. Effects are on the PERFORM tab. To get the green screen back, open OUT and tap CLASSIC GREEN under LOOK.</p></section>');
  });
})();
