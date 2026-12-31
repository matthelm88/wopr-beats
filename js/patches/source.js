/* Punch Deck · patch: WHAT IS LOADED (v60)
   The display names the beat you are on: the rhythm, its category, its genre or home, and which version it is
   (ORIGINAL as written, VARIED below DEFCON 5, CROSSBREED into a dance style), plus EDITED once you change a step.
   It is kept in S.src, saved and undone with the beat by history.js:
     k    'lib' a library groove, 'cross' a crossbreed, 'style' rolled from a STYLE, 'own' started from CLEAR GRID
     n, cat, det, ver   the words shown; id the groove; h the steps as loaded, to spot edits
     lib  true = NEW BEAT picks another groove from the library (grooves.js); choosing a STYLE turns that off
   Tap the name to open the groove on the LIB tab.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const _song = rollSong;
  rollSong = function(){ S.src = {k:'style', ver:'ROLLED SONG'}; const r = _song.apply(this, arguments); stampSrc(); touchHistory(); render(); return r; };

  /* {n rhythm, d details, id groove or null} */
  function info(){
    const s = S.src, st = GENRES[S.genre].name;
    if (!s) return {n:st, d:''};
    if (s.k === 'own') return IDS.some(id => S.main[id].some(Boolean)) ? {n:'YOUR OWN BEAT', d:''} : {n:'EMPTY GRID', d:'TAP STEPS TO FILL IT'};
    const ed = s.h && s.h !== srcHash() ? 'EDITED' : '';
    if (s.k === 'style') return {n:`${st} BEAT`, d:[s.ver, ed].filter(Boolean).join(' · ')};
    return {n:s.n, d:[s.k === 'cross' ? s.cat : '', s.det, s.ver, ed].filter(Boolean).join(' · '), id:s.id};
  }
  const _log = log; let msgT = null;
  log = function(){ _log.apply(this, arguments); const c = $('#console'); c.classList.add('msg'); clearTimeout(msgT); msgT = setTimeout(() => c.classList.remove('msg'), 2600); };
  window.srcName = () => info().n;
  A.srcopen = () => { const s = S.src; if (!s || !s.id) return; ui.libSel = s.id; ui.libView = 'groove'; A.tab('lib'); };   // not lopen: that sets DEFCON to 5

  on('render', () => {
    if (!S.main) return;
    const i = info(), h = `<b>${esc(i.n)}</b>${i.d ? `<small>${esc(i.d)}</small>` : ''}`;
    ['#dkSrc', '#srcLine'].forEach(q => { const e = $(q); if (!e) return; if (e.innerHTML !== h) e.innerHTML = h; e.disabled = !i.id; e.title = `${i.n}${i.d ? ' · ' + i.d : ''}`; });
  });

  on('ready', () => {
    const b = id => `<button id="${id}" class="src" data-act="srcopen"></button>`;
    $('#dkKit').insertAdjacentHTML('afterend', b('dkSrc'));
    $('#tab-machine>.console').insertAdjacentHTML('afterend', b('srcLine'));
    document.body.insertAdjacentHTML('beforeend', `<style>
      .src{background:none;border:0;padding:0;margin:0;text-align:left;font-family:var(--f-display);color:var(--fg);cursor:pointer;display:flex;align-items:baseline;gap:8px;min-width:0;overflow:hidden;white-space:nowrap;letter-spacing:.04em}
      .src:disabled{cursor:default;opacity:1}
      .src b{font-weight:400;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis}
      .src small{flex:1 100 0;min-width:40%;overflow:hidden;text-overflow:ellipsis;font-size:.8em;color:var(--dim)}
      #srcLine{flex:none;font-size:16px;line-height:1.1;color:var(--amber)}
      html[data-look] #srcLine{display:none}
      html[data-look] #dkSrc{color:#f4f2ee}
      html[data-look] #dkSrc small{color:#b4b4b7}
      html[data-look]:not(.wide) #dkSrc{grid-area:3/1/4/-1;font-size:16px;line-height:19px}
      html[data-look]:not(.wide) #dkSrc small{font-size:13px}
      html[data-look].wide #dkSrc{grid-column:1/-1;display:block;white-space:normal;font-size:clamp(15px,2.1vh,20px);line-height:1.15;padding-top:2px}
      html[data-look].wide #dkSrc b,html[data-look].wide #dkSrc small{display:block}
      html[data-look].wide #dkSrc small{font-size:13px;line-height:1.25;margin-top:2px}
      html[data-look].wide[data-scr="beat"] #dkStat{grid-template-rows:auto auto auto auto minmax(0,1fr) auto}
      html[data-look] .runstat{text-overflow:ellipsis}
      /* iPhone Safari with its bars showing: messages take the name's line for a moment, so the pads keep their size */
      @media (max-height:760px){
        html[data-look]:not(.wide) #tab-machine>.console{grid-row:2;align-self:end;z-index:1;opacity:0;pointer-events:none;background:#111112;height:21px;padding:0 14px;box-shadow:none}
        html[data-look]:not(.wide) #tab-machine>.console.msg{opacity:1}
      }
    </style>`);
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>WHICH RHYTHM IS THIS?</h2><p>The app opens with a random groove from the library, and NEW BEAT brings another one. The display shows its category, its name, where it comes from and which version it is: ORIGINAL is as written, VARIED has random changes (NEW BEAT below DEFCON 5), CROSSBREED is mixed into a dance style, and EDITED means you changed some steps. Tap the name to open the groove on the LIB tab. Pick a STYLE and NEW BEAT rolls beats in that style instead; WORLD LIBRARY at the top of the STYLE menu goes back to library grooves.</p></section>');
  });
})();
