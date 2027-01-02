/* Punch Deck · patch: streamlined layout (v42)
   Five tabs instead of eight: BEAT · LIB · SONG · PERFORM · OUT.
   - BEAT holds every view of the beat, switched in place at the top: PADS (the old MACHINE), GRID (the full step view),
     BASS (the bass editor) and PO (the PO-35 mono view). Switching views is not a BACK step.
   - OUT gathers saving, loading and every export: saved patterns, EXPORT / LOAD FILE, PO steps and build order,
     PO chain, FM-1 notes and song, and the beat, bass and song MIDI files. The export buttons leave the other tabs.
   - STYLE and KIT on PADS open dropdown menus instead of cycling.
   - The GUIDE moves to a ? button in the header.
   Loads last, after every other patch, and only rearranges what they built.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const BEAT = ['machine', 'steps', 'bass', 'po', 'poly'];
  const VIEWS = [['machine', 'PADS'], ['steps', 'GRID'], ['bass', 'BASS'], ['po', 'PO'], ['poly', 'POLY']];
  const isBeat = t => BEAT.includes(t);

  /* ---------- tabs ---------- */
  const _tab = A.tab;
  A.tab = function(v, b){ return _tab.call(this, v === 'beat' ? (ui.lastBeat || 'machine') : v, b); };
  A.beatv = v => { ui.lastBeat = v; ui.tab = v; render(); const m = $('#mid'); if (m) m.scrollTop = 0; };   // in-place view switch, no BACK step
  A.svopen = () => { ui.lastBeat = 'steps'; _tab('steps'); };

  /* ---------- dropdown menus for STYLE and KIT ---------- */
  let menu = null;
  function openMenu(btn, title, items){
    closeMenu();
    const r = btn.getBoundingClientRect(), app = document.querySelector('.app').getBoundingClientRect();
    const top = r.bottom + 4, w = Math.max(r.width, 230), left = Math.min(Math.max(app.left + 8, r.left), app.right - w - 8);
    const wrap = document.createElement('div');
    wrap.id = 'wmenu';
    wrap.innerHTML = `<button class="wmback" data-act="wmclose" aria-label="Close the menu"></button>`
      + `<div class="wmpanel" role="listbox" aria-label="${title}" style="top:${top}px;left:${left}px;width:${w}px;max-height:${Math.max(180, innerHeight - top - 12)}px">`
      + `<div class="wmhd">${title}</div>`
      + items.map((it, i) => `<button class="witem${it.on ? ' on' : ''}" data-act="wmpick" data-v="${i}"><span>${it.on ? '✓ ' : ''}${it.label}</span><small>${it.tag || ''}</small></button>`).join('')
      + `</div>`;
    document.body.appendChild(wrap);
    menu = {items};
    const on = wrap.querySelector('.witem.on'); if (on) on.scrollIntoView({block:'nearest'});
  }
  function closeMenu(){ const w = $('#wmenu'); if (w) w.remove(); menu = null; }
  A.wmclose = closeMenu;
  A.wmpick = v => { const it = menu && menu.items[+v]; closeMenu(); if (it) it.pick(); };
  A.cstyle = (v, b) => { const lib = !!(S.src && S.src.lib); openMenu(b, 'STYLE', [{label:'WORLD LIBRARY', tag:'RANDOM', on:lib, pick:() => A.librand()}].concat(Object.keys(GENRES).map(g => ({label:GENRES[g].name, tag:GENRES[g].tempo + ' BPM', on:!lib && g === S.genre, pick:() => A.genre(g)})))); };
  A.ckit = (v, b) => {
    const nat = S.genre === 'funk' ? KITS.funk.findIndex(k => k.name === 'JAZZ') : -1;   // world kits live in FUNK after its own
    openMenu(b, 'KIT · ' + GENRES[S.genre].name, KITS[S.genre].map((k, i) => ({label:k.name, tag:nat >= 0 && i >= nat ? 'WORLD' : '', on:i === S.kit,
      pick:() => { S.kit = i; touchHistory(); log(`KIT · ${kit().name}`); if (!playing) preview(); render(); }})));
  };

  /* LENGTH menu (v43): pick a length, or on a longer beat pick which bar becomes the 16-step loop */
  A.csteps = (v, b) => {
    const n = S.len / 16, items = [];
    if (n > 1) for (let k = 0; k < n; k++){
      const r = S.roles[k] && S.roles[k] !== 'GROOVE' ? (MOVE_NAME[S.roles[k]] || S.roles[k]) : '';
      items.push({label:`LOOP BAR ${k + 1}`, tag:r || '16 STEPS', on:false,
        pick:() => { keepBar(k); pushHistory(); log(`BAR ${k + 1} IS NOW THE 16-STEP LOOP`); render(); }});
    }
    [16, 32, 48, 64, 96, 128].forEach(L => {
      if (L === 16 && n > 1) return;
      items.push({label:`${L} STEPS`, tag:`${L / 16} BAR${L > 16 ? 'S' : ''}`, on:L === S.len, pick:() => A.len(String(L))});
    });
    openMenu(b, 'LENGTH', items);
  };

  /* ---------- OUT: saving and every export in one place ---------- */
  function renderOut(){
    const box = $('#outPanel'); if (!box) return;
    const hasBass = !!A.bmidi, hasSong = !!A.smidi;
    box.querySelector('[data-grp="fm"]').hidden = !hasBass && !hasSong;
    box.querySelectorAll('[data-need="bass"]').forEach(b => { b.hidden = !hasBass; });
    box.querySelectorAll('[data-need="song"]').forEach(b => { b.hidden = !hasSong; });
  }
  A.ostep = () => { ui.poInfo = true; ui.lastBeat = 'po'; _tab('po'); };
  /* The copy buttons' own fallbacks show the text on the tab they came from. From OUT, a blocked clipboard shows it here instead:
     the original action runs with a stand-in clipboard that catches the text. */
  ['copy', 'bcopy', 'sfm', 'spo'].forEach(act => {
    const orig = A[act]; if (!orig) return;
    A[act] = function(v, b){
      if (!b || !b.closest || !b.closest('#outPanel')) return orig.call(this, v, b);
      const label = b.textContent, clip = navigator.clipboard, real = clip && clip.writeText ? clip.writeText.bind(clip) : null;
      const shim = {writeText: txt => (real ? real(txt) : Promise.reject()).catch(() => {
        const out = $('#outText'); out.hidden = false; out.value = txt; out.focus(); out.select(); log('CLIPBOARD BLOCKED · SELECT THE TEXT BELOW AND COPY IT');
        setTimeout(() => { b.textContent = 'SEE BELOW'; }, 0);
      })};
      try { Object.defineProperty(navigator, 'clipboard', {value:shim, configurable:true}); orig.call(this, v, b); }
      finally { delete navigator.clipboard; }
      setTimeout(() => { b.textContent = label; }, 1600);
    };
  });

  /* ---------- render hook ---------- */
  on('render', () => {
    if (isBeat(ui.tab) && !(ui.wide && ui.tab === 'poly')) ui.lastBeat = ui.tab;
    $$('.navtabs .btn').forEach(b => b.classList.toggle('on', b.dataset.v === 'beat' ? isBeat(ui.tab) : b.dataset.v === ui.tab));
    $$('.bviews .btn').forEach(b => b.classList.toggle('on', b.dataset.v === ui.tab));
    renderOut();
    const em = $('#saved .empty'); if (em) em.textContent = 'No saved beats yet. Tap SAVE at the top when a beat grabs you.';
    if (menu && !document.body.contains($('#wmenu'))) menu = null;
  });

  on('ready', () => {
    /* tab bar */
    const nav = document.querySelector('.navtabs');
    nav.innerHTML = [['beat', 'BEAT'], ['lib', 'LIB'], ['song', 'SONG'], ['perform', 'PERFORM'], ['saved', 'OUT']]
      .filter(([v]) => v === 'beat' || v === 'saved' || v === 'perform' || document.getElementById('tab-' + v))
      .map(([v, n]) => `<button class="btn" data-act="tab" data-v="${v}">${n}</button>`).join('');
    /* view switch on each beat view, right under its console line */
    const sw = `<div class="seg bviews" role="tablist" aria-label="Beat views">${VIEWS.filter(([v]) => document.getElementById('tab-' + v))
      .map(([v, n]) => `<button class="btn" data-act="beatv" data-v="${v}" role="tab">${n}</button>`).join('')}</div>`;
    BEAT.forEach(t => { const s = document.getElementById('tab-' + t); if (!s) return; const c = s.querySelector('.console'); (c || s.firstElementChild).insertAdjacentHTML(c ? 'afterend' : 'beforebegin', sw); });
    /* guide behind a ? in the header */
    const hr = document.querySelector('.hright');
    if (hr) hr.insertAdjacentHTML('afterbegin', '<button class="tbtn qbtn" data-act="tab" data-v="guide" aria-label="Guide">?</button>');
    /* OUT page */
    const sv = document.getElementById('tab-saved');
    const con = sv.querySelector('.console'); if (con) con.textContent = '> OUT · SAVE, LOAD AND SEND';
    con.insertAdjacentHTML('afterend', `
      <div id="outPanel">
        <div class="ogrp"><h3>SAVE THIS BEAT</h3><div class="row"><button class="btn" data-act="save">SAVE TO THIS PHONE</button></div><p class="note">Saved beats are listed at the bottom. EXPORT and LOAD FILE move them to and from other devices.</p></div>
        <div class="ogrp"><h3>TO THE PO-35</h3><div class="row">
          <button class="btn" data-act="copy">COPY STEPS</button>
          <button class="btn" data-act="ostep">STEP LIST</button>
          <button class="btn" data-act="spo" data-need="song">PO CHAIN</button></div></div>
        <div class="ogrp" data-grp="fm"><h3>TO THE FM-1</h3><div class="row">
          <button class="btn" data-act="bcopy" data-need="bass">COPY NOTES</button>
          <button class="btn" data-act="sfm" data-need="song">FM-1 SONG</button></div></div>
        <div class="ogrp"><h3>MIDI FILES</h3><div class="row">
          <button class="btn" data-act="midi">BEAT MIDI</button>
          <button class="btn" data-act="bmidi" data-need="bass">BASS MIDI</button>
          <button class="btn" data-act="smidi" data-need="song">SONG MIDI</button></div></div>
        <textarea id="outText" readonly hidden aria-label="Copied text"></textarea>
        <h3 class="osaved">SAVED BEATS</h3>
      </div>`);
    /* the export buttons leave the other tabs (their hidden copy boxes stay, for browsers that block the clipboard) */
    [['#tab-po', ['copy', 'midi', 'svopen']], ['#tab-bass', ['bcopy', 'bmidi']], ['#tab-song', ['sfm', 'spo', 'smidi']], ['#padwrap', ['svopen']], ['#tab-steps', ['svback']]].forEach(([sel, acts]) => {
      const s = document.querySelector(sel); if (!s) return;
      acts.forEach(a => s.querySelectorAll(`[data-act="${a}"]`).forEach(b => { b.hidden = true; b.classList.add('moved'); }));
      s.querySelectorAll('.row').forEach(r => { if (r.querySelector('.moved') && ![...r.children].some(c => c.tagName === 'BUTTON' && !c.hidden)) r.hidden = true; });
    });
    /* guide: how the new layout works */
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', `<section><h2>FIVE TABS</h2><p>BEAT is the machine. At its top, PADS · GRID · BASS · PO switch between views of the same beat: PADS has the controls (STYLE, KIT, DEFCON, NEW BEAT, TWEAK, FILL, MOVES) and the 4×4 pads for one sound; GRID shows every sound and the bass on one page; BASS is the bass editor; PO is the PO-35 mono view. LIB is the groove library, SONG builds a song, PERFORM has the punch-in effects, and OUT holds saving, loading and every export: PO steps, PO chain, FM-1 notes, and MIDI for the beat, bass and song. This guide is behind the ? at the top. STYLE and KIT open menus.</p></section>`);
    document.body.insertAdjacentHTML('beforeend', `<style>   /* loads last, so these win over earlier patches */
      .navtabs{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:6px!important}
      .navtabs .btn{font-size:clamp(12px,2.1cqh,16px)!important;letter-spacing:.02em!important;padding:0 1px!important;overflow:hidden}
      @media (max-width:400px){.navtabs .btn{font-size:12px!important;letter-spacing:0!important}}
      .bviews{flex:none;height:max(30px,4.2cqh)}
      .bviews .btn{font-size:clamp(14px,2.4cqh,18px);letter-spacing:.1em;padding:0}
      .qbtn{min-width:34px;font-weight:700}
      #wmenu{position:fixed;inset:0;z-index:60}
      .wmback{position:absolute;inset:0;background:rgba(0,0,0,.55);border:0;padding:0;cursor:pointer}
      .wmpanel{position:absolute;overflow-y:auto;overscroll-behavior:contain;background:var(--bg);border:1px solid var(--fg);box-shadow:0 0 18px var(--glow);display:flex;flex-direction:column}
      .wmhd{position:sticky;top:0;background:var(--bg);color:var(--amber);font-family:var(--f-display);font-size:15px;letter-spacing:.16em;padding:8px 12px 4px;border-bottom:1px solid var(--line)}
      .witem{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;padding:0 12px;background:none;border:0;
        border-bottom:1px solid var(--faint);font-family:var(--f-display);font-size:20px;text-align:left;color:var(--fg);cursor:pointer}
      .witem small{color:var(--dim);font-size:.7em;letter-spacing:.06em;flex:none}
      .witem.on{background:var(--fg);color:var(--bg);text-shadow:none}
      .witem.on small{color:var(--bg)}
      #outPanel{display:flex;flex-direction:column;gap:12px;margin-bottom:12px}
      #outPanel h3{margin:0 0 6px;font-family:var(--f-display);font-weight:400;color:var(--amber);font-size:16px;letter-spacing:.16em}
      #outPanel .row{flex-wrap:wrap;gap:8px;height:auto}
      #outPanel .row .btn{flex:1 1 30%;min-height:46px;min-width:0;font-size:15px;letter-spacing:.04em;padding:4px 4px;white-space:normal;line-height:1.1;overflow:hidden}
      #outPanel .note{margin:6px 0 0;height:auto}
      .ogrp{border:1px solid var(--line);padding:10px}
      .ogrp[hidden],#outPanel .btn[hidden]{display:none}
      .osaved{border-top:1px dashed var(--line);padding-top:10px}
    </style>`);
  });
})();
