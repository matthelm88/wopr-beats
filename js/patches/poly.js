/* Punch Deck · patch: POLY (v67)
   The page where a drum gets its own timing, one of the BEAT views. How it plays is in js/poly.js.
   - The display shows all seven drums over one bar. A loop shows its steps bright and its repeats dim; even hits are wide blocks.
   - Tap a drum, then: the loop key = a loop of its own length, the even key = hits spread over the bar, − and + = how many.
     Tap the lit key again and the drum goes back to its steps in the beat.
   - 3:4, 5:4, 7:4 and 3, 5, 7, 5+7 are ready-made; the die rolls one; the eraser turns everything off.
   Other parts of the app: TWEAK, FILL, MOVES and ROLL leave these drums alone. NEW BEAT, a library groove and CLEAR GRID drop them,
   unless the drum is locked. A step changed on PADS or GRID changes the loop itself.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const el = id => document.getElementById(id);
  const lane = id => S.poly && S.poly[id];
  const full = (...on) => Array.from({length:16}, (_, i) => on.includes(i) ? 1 : 0), ones = () => Array(16).fill(1);
  const even = n => ({m:'even', n, p:ones()}), loop = (n, ...on) => ({m:'loop', n, p:full(...on)});
  const RECIPES = {
    '3:4':() => ({kick:even(4), perc:even(3)}), '5:4':() => ({kick:even(4), perc:even(5)}), '7:4':() => ({kick:even(4), chat:even(7)}),
    '3':() => ({perc:loop(3, 0)}), '5':() => ({chat:loop(5, 0, 2, 3)}), '7':() => ({perc:loop(7, 0, 3, 5)}), '5+7':() => ({chat:loop(5, 0, 2, 3), perc:loop(7, 0, 3, 5)}),
  };
  const same = r => { const ids = polyIds(r); return ids.length === polyIds(S.poly).length && ids.every(id => { const l = lane(id), x = r[id]; return l && l.m === x.m && l.n === x.n && x.p.slice(0, x.n).every((v, i) => !v === !l.p[i]); }); };

  /* ---------- changing lanes ---------- */
  let tri = polyTri();
  const sync = () => { tri = polyTri(); polyIds(S.poly).forEach(id => { S.main[id] = polyFlat(lane(id), S.len); }); };
  function set(id, l){
    if (l){ l.o = lane(id) ? lane(id).o : S.main[id].slice(); S.poly = Object.assign({}, S.poly, {[id]:l}); S.main[id] = polyFlat(l, S.len); }
    else if (lane(id)){ S.main[id] = fit(lane(id).o, S.len); drop(id); }
  }
  function drop(id){ delete S.poly[id]; if (!polyIds(S.poly).length) S.poly = null; }
  /* the sound's own first steps, so a loop starts from what was already playing */
  function start16(id){
    const a = lane(id) ? lane(id).o : S.main[id], p = [];
    for (let i = 0; i < 16; i++) if (polyUnit(i) >= 0) p.push(a[i] || 0);
    while (p.length < 16) p.push(0);
    return p;
  }
  function makeLoop(id, n){ const p = start16(id); if (!p.slice(0, n).some(Boolean)) p[0] = 1; return {m:'loop', n, p}; }
  const free = (list, m) => list.find(n => !polyIds(S.poly).some(id => lane(id).m === m && lane(id).n === n)) || list[0];
  const done = (msg, keep) => { keep ? touchHistory() : pushHistory(); render(); tell(msg); };

  /* ---------- keeping lanes and steps in agreement with the rest of the app ---------- */
  let holding = 0, fresh = 0;
  const hold = fn => function(){                              // moves and tweaks work around the poly drums
    const ids = polyIds(S.poly).filter(id => !S.locks[id]); if (!ids.length) return fn.apply(this, arguments);
    holding++; ids.forEach(id => { S.locks[id] = true; });
    try { return fn.apply(this, arguments); } finally { holding--; ids.forEach(id => { S.locks[id] = false; }); sync(); touchHistory(); render(); }
  };
  function settle(){                                          // a whole new beat or a loaded groove: its steps win
    polyIds(S.poly).forEach(id => {
      if (S.locks[id] || holding) return;
      if (fresh || JSON.stringify(S.main[id]) !== JSON.stringify(polyFlat(lane(id), S.len))) drop(id);
    });
    if (S.poly){ polyIds(S.poly).forEach(id => { if (lane(id).o.length !== S.len) lane(id).o = fit(lane(id).o, S.len); }); sync(); }
  }
  function byHand(){                                          // steps tapped on PADS, GRID or the Riddim change the loop itself
    let n = null;
    polyIds(S.poly).forEach(id => {
      const l = lane(id), a = S.main[id], f = polyFlat(l, S.len); if (a.length !== f.length) return;
      for (let i = 0; i < f.length; i++){
        if (!a[i] === !f[i]) continue;
        let c = -1;
        if (l.m === 'loop'){ const u = polyUnit(i); if (u >= 0) c = u % l.n; }
        else for (let k = 0; k < l.n; k++) if (polyNear(l, k) === i % 16) c = k;
        if (c >= 0) l.p[c] = a[i];
        n = c >= 0 ? what(id) : `${NAME[id]} HAS NO HIT THERE · CHANGE IT ON POLY`;
      }
    });
    sync(); if (n) setTimeout(() => log(n), 0);
  }

  /* ---------- words ---------- */
  const what = id => { const l = lane(id); return !l ? `${NAME[id]} PLAYS WITH THE BEAT` : l.m === 'loop' ? `${NAME[id]} LOOPS EVERY ${l.n} STEP${l.n > 1 ? 'S' : ''}` : `${NAME[id]} SPREADS ${l.n} OVER EACH BAR`; };
  function status(){
    if (!S.poly) return 'TAP A DRUM, THEN GIVE IT ITS OWN TIMING';
    const b = polyBars(S.poly, S.len);
    if (!polyIds(S.poly).some(id => lane(id).m === 'loop')) return 'ALL MEET AGAIN ON EVERY BAR';
    return b === 1 ? 'STARTS TOGETHER AGAIN EVERY BAR' : `STARTS TOGETHER AGAIN AFTER ${b} BARS`;
  }
  let said = null, saidT = 0;
  function tell(t){ log(t); said = t; clearTimeout(saidT); saidT = setTimeout(() => { said = null; head(); }, 2600); head(); }
  function head(){
    const h = el('pyHead'); if (!h) return;
    const b = polyIds(S.poly).some(id => lane(id).m === 'loop') ? polyBars(S.poly, S.len) : 1, at = playing && cur && cur.pos !== undefined && !songOn() && b > 1 ? ` · BAR ${Math.floor(cur.pos / 16) % b + 1}` : '';
    const t = '> ' + (said || status() + at); if (h.textContent !== t) h.textContent = t;
  }

  /* ---------- the page ---------- */
  const shown = () => { const s = el('tab-poly'); return s && !s.hidden; };
  function cells(id, pg){
    const l = lane(id), U = polyUnits(), out = [], c = (v, k, o) => out.push(`<button class="cell${v ? ' on' : ''}${v && v < 1 ? ' gh' : ''}${o.rep ? ' rep' : ''}${o.beat ? ' q' : ''}" data-act="${l ? 'pycell' : 'tsel'}" data-t="${id}" data-v="${l ? k : id}" data-k="${o.at}" aria-label="${NAME[id]} ${k + 1}${v ? ', on' : ''}"${o.rep || !l ? ' tabindex="-1"' : ''}></button>`);
    if (!l) for (let i = 0; i < 16; i++){ const u = polyUnit(i); if (u >= 0) c(S.main[id][pg * 16 + i], u, {at:u, beat:u && i % 4 === 0}); }
    if (l && l.m === 'loop') for (let i = 0; i < U; i++) c(l.p[i % l.n], i % l.n, {at:i, rep:i >= l.n, beat:i && i % l.n === 0});
    if (l && l.m === 'even') for (let i = 0; i < l.n; i++) c(l.p[i], i, {at:i});
    return out.join('');
  }
  let drawnPage = 0;
  function draw(){
    const sec = el('tab-poly'); if (!sec) return;
    sec.hidden = ui.tab !== 'poly';
    const go = el('pyGo'); if (go) go.classList.toggle('on', !!S.poly);
    if (sec.hidden) return;
    drawnPage = playing && cur && !songOn() ? Math.floor(cur.idx / 16) : Math.min(ui.page, S.len / 16 - 1);
    el('pyLanes').innerHTML = IDS.map(id => {
      const l = lane(id);
      return `<button class="pyn${ui.sel === id ? ' sel' : ''}" data-act="tsel" data-v="${id}" aria-pressed="${ui.sel === id}" aria-label="${what(id)}">${document.documentElement.dataset.look ? ICSVG(id) : NAME[id]}</button>`
        + `<div class="pys ${l ? l.m : 'plain'}"${l ? ` style="--w:${l.n * 6.25}%"` : ''}>${cells(id, drawnPage)}</div><span class="pyc" aria-hidden="true">${l ? l.n : ''}</span>`;
    }).join('');
    const l = lane(ui.sel);
    document.querySelectorAll('#pyMode .btn').forEach(b => { const on = !!l && l.m === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    el('pyN').textContent = l ? l.n : '–'; el('pySay').textContent = what(ui.sel);
    el('pyNum').querySelectorAll('.btn').forEach(b => { b.disabled = !l || (b.dataset.v === '1' ? l.n >= 16 : l.n <= (l.m === 'loop' ? 1 : 2)); });
    document.querySelectorAll('.pyrec .btn[data-v]').forEach(b => { const on = !!S.poly && same(RECIPES[b.dataset.v]()); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    el('pyOff').disabled = !S.poly;
    head(); play();
  }
  function play(){                                            // each drum has its own place in its own loop
    if (!shown()) return;
    head();
    const on = playing && cur && cur.pos !== undefined && !songOn();
    if (on && S.len > 16 && Math.floor(cur.idx / 16) !== drawnPage) return draw();
    document.querySelectorAll('#pyLanes .pys').forEach((row, i) => {
      const l = lane(IDS[i]); let k = -1;
      if (on){
        const s = cur.pos % 16, u = polyUnit(cur.pos);
        k = !l ? polyUnit(s) : l.m === 'loop' ? (u < 0 ? -1 : u % l.n) : Math.floor((s + .999) * l.n / 16);
      }
      for (const c of row.children) c.classList.toggle('ph', +c.dataset.k === k);
    });
  }

  Object.assign(A, {
    pymode(m){
      const id = ui.sel, l = lane(id);
      if (l && l.m === m) set(id, null);
      else set(id, m === 'even' ? even(l ? Math.max(2, l.n) : free([3, 5, 7], m)) : makeLoop(id, l ? l.n : free([5, 7, 3, 6], m)));
      done(what(id));
    },
    pynum(v){ const l = lane(ui.sel); if (!l) return; l.n = Math.max(l.m === 'loop' ? 1 : 2, Math.min(16, l.n + +v)); if (!l.p.slice(0, l.n).some(Boolean)) l.p[0] = 1; sync(); done(what(ui.sel), true); },
    pycell(v, b){
      const id = b.dataset.t, l = lane(id), k = +v; if (!l) return;
      ui.sel = id; l.p[k] = l.p[k] ? 0 : 1; sync();
      if (l.p[k]) try { audio(); VOICE[id](AC.currentTime + .01); } catch(_){}
      touchHistory(); render();
    },
    pyrec(v){
      const r = RECIPES[v](), off = !!S.poly && same(r);
      polyIds(S.poly).forEach(id => set(id, null));
      if (!off){ IDS.forEach(id => { if (r[id]) set(id, r[id]); }); if (!r[ui.sel]) ui.sel = polyIds(r).pop(); }
      done(off ? 'ALL DRUMS PLAY WITH THE BEAT' : polyIds(r).map(id => `${NAME[id]} ${r[id].n}`).join(' · '));
    },
    pyroll(){
      polyIds(S.poly).forEach(id => set(id, null));
      const ids = ['chat', 'perc', 'ohat', 'tom', 'kick'].filter(id => !S.locks[id]), nums = [3, 5, 7, 6, 9, 10, 11]; if (!ids.length) return done('EVERY DRUM IS LOCKED', true);
      const many = rnd() < .6 ? 2 : 1, got = [];
      for (let q = 0; q < many && ids.length; q++){
        const id = ids.splice(Math.floor(rnd() * Math.min(ids.length, 3)), 1)[0];
        if (rnd() < .4){ set(id, even(ch([3, 5, 6, 7].filter(n => !got.includes(n))))); }
        else {
          const n = ch(nums.filter(x => !got.includes(x))), hits = Math.max(1, Math.round(n * (.3 + rnd() * .3)));
          set(id, {m:'loop', n, p:Array.from({length:16}, (_, i) => (i * hits) % n < hits ? 1 : 0)});
        }
        got.push(lane(id).n); ui.sel = id;
      }
      done(polyIds(S.poly).map(id => `${NAME[id]} ${lane(id).n}`).join(' · '));
    },
    pyoff(){ polyIds(S.poly).forEach(id => set(id, null)); done('ALL DRUMS PLAY WITH THE BEAT'); },
  });

  on('render', draw);
  const _mark = mark; mark = function(){ _mark.apply(this, arguments); play(); };

  on('ready', () => {                                         // after every other patch, so these see the finished functions
    const _push = pushHistory, _touch = touchHistory;
    pushHistory = function(){ if (S.poly) settle(); return _push.apply(this, arguments); };
    touchHistory = function(){ if (S.poly){ if (holding || tri !== polyTri()) sync(); else byHand(); } return _touch.apply(this, arguments); };
    const anew = f => function(){ fresh++; try { return f.apply(this, arguments); } finally { fresh--; } };
    generate = anew(generate); rollSong = anew(rollSong);
    const _clear = A.cleargrid; A.cleargrid = anew(_clear);
    applyMove = hold(applyMove); resetPage = hold(resetPage); A.vary = hold(A.vary);
    const resized = f => function(){ const r = f.apply(this, arguments); if (S.poly){ polyIds(S.poly).forEach(id => { lane(id).o = fit(lane(id).o, S.len); }); sync(); } return r; };
    setLen = resized(setLen); keepBar = resized(keepBar);
    const _spice = hold(applySpice);
    applySpice = function(v){
      const id = ui.sel;
      if (v === 'POLY'){                                      // the old spice copied a loop onto the steps; now it is a real one
        if (S.locks[id]){ log(`UNLOCK ${NAME[id]} FIRST`); return; }
        const n = ch([3, 5, 6, 7].filter(x => !lane(id) || lane(id).n !== x));
        set(id, loop(n, 0, ...(n > 3 && rnd() < .4 + chaos() * .4 ? [1 + Math.floor(rnd() * (n - 1))] : [])));
        roll('sp_POLY'); pushHistory(); log(`${what(id)} · ${status()}`); render(); return;
      }
      if ((v === 'RATCHET' || v === 'EUCLID') && lane(id)){ log(`${what(id)} · CHANGE IT ON POLY`); return; }
      return _spice.apply(this, arguments);
    };
    /* the keys beside the pads work on the loop, not on the bar */
    const own = (a, fn) => { const f = A[a]; A[a] = function(){ const l = lane(ui.sel); if (!l) return f.apply(this, arguments); fn(l); if (lane(ui.sel)) sync(); touchHistory(); log(what(ui.sel)); render(); }; };
    const turn = fn => l => { l.p.splice(0, l.n, ...fn(l.p.slice(0, l.n))); };
    own('shl', turn(a => [...a.slice(1), a[0]])); own('shr', turn(a => [a[a.length - 1], ...a.slice(0, -1)])); own('flip', turn(a => a.reverse()));
    own('clr', () => { const id = ui.sel; drop(id); S.main[id].fill(0); });

    el('monoNote').insertAdjacentHTML('afterend', '<p class="note" id="pyPo" hidden>Drums from POLY are moved to the nearest PO step here, and their loops start over with the beat.</p>');
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>POLY: POLYRHYTHM AND POLYMETER</h2><p>The last view on BEAT, or the POLY key above the display on a wide screen. POLYRHYTHM: two drums share a bar but divide it differently, such as 3 hits against 4. POLYMETER: a drum loops after its own number of steps, such as 5, so it drifts against the 16-step beat and comes back around later. Tap 3:4, 5:4 or 7:4, or 3, 5, 7 or 5+7, to hear one at once. Then make it yours: tap a drum, pick the loop or the even marks, set the number with − and +, and tap its lit steps to take hits out. The display says after how many bars everything starts together again. Tap a lit key to go back to the plain beat. TWEAK, FILL and MOVES leave these drums alone; NEW BEAT drops them unless the drum is locked.</p></section>
      <section><h2>POLY ON THE RIDDIM</h2><p>RIDDIM LIVE plays it as you hear it. SEND TO RIDDIM and RIDDIM SCENES write the whole cycle, up to the 99 bars one Riddim pattern holds. For even hits, set the Riddim to free time before recording: press TIMING, then +. With quantize on, it pulls them onto its steps. RIDDIM SCENES needs no recording, so it suits long cycles. BEAT MIDI and SONG MIDI hold the whole cycle too. The PO only has 16 steps, so its steps are the nearest match.</p></section>`);
  });
  on('render', () => { const n = el('pyPo'); if (n) n.hidden = !S.poly || ui.poInfo; });

  /* the section has to exist before layout.js puts the view switch on every BEAT view */
  document.getElementById('tab-po').insertAdjacentHTML('afterend', `<section id="tab-poly" class="tab" aria-label="Poly" hidden>
    <p class="console" id="pyHead"></p>
    <div id="pyLanes"></div>
    <div id="pyEdit"><p id="pySay" role="status"></p>
      <div id="pyMode"><button class="btn dkk" data-act="pymode" data-v="loop">LOOP</button><button class="btn dkk" data-act="pymode" data-v="even">EVEN</button></div>
      <div id="pyNum"><button class="btn dkk" data-act="pynum" data-v="-1">−</button><b id="pyN"></b><button class="btn dkk" data-act="pynum" data-v="1">+</button></div></div>
    <div id="pyRecs">
      <div class="pyrec" id="pyR"><h3>POLYRHYTHM<small>SAME BAR, DIFFERENT COUNTS</small></h3>${['3:4','5:4','7:4'].map(v => `<button class="btn dkk" data-act="pyrec" data-v="${v}" aria-label="${v[0]} against 4">${v}</button>`).join('')}<button class="btn dkk" id="pyRoll" data-act="pyroll">ROLL</button></div>
      <div class="pyrec" id="pyM"><h3>POLYMETER<small>LOOPS OF DIFFERENT LENGTHS</small></h3>${['3','5','7','5+7'].map(v => `<button class="btn dkk" data-act="pyrec" data-v="${v}" aria-label="${v.replace('+', ' and ')} step loop">${v}</button>`).join('')}<button class="btn dkk" id="pyOff" data-act="pyoff">OFF</button></div>
    </div></section>`);
  document.body.insertAdjacentHTML('beforeend', `<style>
    #tab-poly:not([hidden]){display:flex;flex-direction:column;gap:10px;min-height:0;height:100%}
    #pyLanes{flex:1 1 0;min-height:150px;display:grid;grid-template-columns:40px minmax(0,1fr) 26px;grid-auto-rows:minmax(0,1fr);gap:5px 8px;align-items:stretch}
    .pyn{background:none;border:0;padding:0;margin:0;color:inherit;font-family:var(--f-display);font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:3px;min-height:0;min-width:0}
    .pyn.sel{background:var(--fg);color:var(--bg)}
    .pyn .ic{height:min(24px,80%);width:auto}
    .pys{display:flex;gap:3px;min-width:0}
    .pys .cell{flex:1 1 0;min-width:0;min-height:0;height:100%;margin:0}
    .pys .cell.q{margin-left:4px}
    .pys .cell.rep{opacity:.38}.pys.plain .cell{opacity:.5}.pys .cell.gh{opacity:.55}.pys .cell.ph{opacity:1}
    .pys.even .cell.on:not(.ph){background:linear-gradient(90deg,var(--lc,var(--c1,var(--fg))) var(--w),color-mix(in srgb,var(--lc,var(--c1,var(--fg))) 34%,var(--off,#111)) var(--w))!important}   /* the hit is at the start of its share of the bar */
    .pyc{align-self:center;text-align:center;font-family:var(--f-display);font-size:18px;color:var(--amber)}
    #pyEdit{flex:none;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:8px 14px}
    #pySay{grid-column:1/-1;margin:0;font-family:var(--f-display);font-size:16px;letter-spacing:.05em}
    #pyMode,#pyNum{display:flex;gap:10px;height:clamp(44px,7.5cqh,64px)}
    #tab-poly .btn.dkk{flex:1 1 0;min-width:0;height:100%;padding:0;font-size:18px}
    #pyN{flex:0 0 62px;align-self:stretch;display:flex;align-items:center;justify-content:center;font-family:var(--f-display);font-weight:400;font-size:30px}
    #pyRecs{flex:none;display:flex;flex-direction:column;gap:10px}
    .pyrec{display:flex;flex-wrap:wrap;gap:6px 9px}
    .pyrec h3{flex:1 0 100%;margin:0;font-family:var(--f-display);font-weight:400;font-size:15px;letter-spacing:.06em;display:flex;align-items:baseline;gap:10px}
    .pyrec h3 small{font-size:12px;letter-spacing:.04em;opacity:.8}
    #tab-poly .pyrec .btn.dkk{height:clamp(40px,6.6cqh,64px)}
    #pyGo{flex:0 0 64px;height:100%;padding:0;font-size:15px}
    .wide[data-scr="poly"] #tab-poly:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);grid-template-rows:auto minmax(0,1fr) auto;gap:14px 32px;grid-column:1/-1}
    .wide[data-scr="poly"] :is(#pyHead,#pyLanes){grid-column:1/-1}
    .wide[data-scr="poly"] .mid{grid-template-columns:minmax(0,1fr)}
    .wide #pyLanes{grid-template-columns:56px minmax(0,1fr) 40px}
    .wide #pyEdit{align-content:space-between}
    .wide :is(#pyMode,#pyNum){height:clamp(64px,13vh,120px);align-self:end}
    .wide #pySay,.wide .pyrec h3{font-size:18px}.wide .pyrec h3 small{font-size:14px}
    .wide #pyRecs{gap:14px}
    html[data-look] #tab-poly{--k:#3b3b3d}
    html[data-look] #pyLanes{background:#111112;color:#f4f2ee;border-radius:4px;padding:10px 10px 10px 8px}
    html[data-look]:not(.wide) #pyLanes{margin-inline:-12px;border-radius:0;padding-inline:12px 8px}
    html[data-look] .pyn.sel{background:#f4f2ee;color:#121213}
    html[data-look] .pyc{font-family:"Deck Seg";font-size:15px;color:#ff8a55}.wide .pyc{font-size:20px!important}
    html[data-look] #pyN{font-family:"Deck Seg";background:#111112;color:#f4f2ee;border-radius:4px;font-size:26px}.wide #pyN{flex-basis:100px!important;font-size:40px!important}
    html[data-look] #tab-poly .btn.dkk{--k:#f3f1ed;--k2:#dddbd7;--kT:#19191a;--rim:#8b8a87}
    html[data-look] #tab-poly .pyrec .btn.dkk{--k:#3b3b3d;--k2:#29292b;--kT:#fff;--rim:#19191a}
    html[data-look] #tab-poly .pyrec .btn[data-v]{font-family:"Deck Seg",var(--f-display);font-size:clamp(17px,2.6cqh,26px)}
    html[data-look] #tab-poly .btn.dkk.on,html[data-look] #tab-poly #pyRoll{--k:#ff6a2b;--k2:#ee4a0c;--rim:#8f2a03;--kT:#170700}
    html[data-look] #tab-poly .btn.dkk:disabled{opacity:.45}
    html[data-look][data-tone="black"] #tab-poly .pyrec .btn.dkk:not(.on,#pyRoll){--k:#f7f5f1;--k2:#dedcd7;--kT:#121214;--rim:#96948f}
    html[data-look][data-tone="black"] #tab-poly #pyEdit .btn.dkk:not(.on){--k:#66666c;--k2:#525257;--kT:#fff;--rim:#2b2b2e}
    html[data-look][data-tone="black"] #pyLanes,html[data-look][data-tone="black"] #pyN{background:#060607}
  </style>`);
})();
