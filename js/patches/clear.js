/* Punch Deck · patch: CLEAR GRID (v59)
   One button at the top right of every page. It empties every drum and bass step on every pattern, the recorded effects and
   the song's patterns, so you can put in your own steps. Style, kit, tempo, swing and length stay, and so do saved beats.
   It is a new entry in the history, so ◄ at the top brings the old beat back.
   S.bass.hand marks a beat that started empty: a longer length then repeats your steps instead of adding random ones
   (setLen in generate.js, fitBass in bass.js). NEW BEAT rolls a new bass, which takes the mark away.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const LABEL = 'CLEAR <span>GRID</span>';
  const noBass = n => ({n:Array(n).fill(null), g:Array(n).fill(1), a:Array(n).fill(0), s:Array(n).fill(0)});
  const hasHits = (d, b) => IDS.some(id => d[id].some(Boolean)) || !!b && b.n.some(v => v !== null && v !== undefined);
  let timer = null;
  function flash(txt){                                       // the message line is only on some pages, so the button answers too
    const b = $('#clearGrid'); b.textContent = txt;
    clearTimeout(timer); timer = setTimeout(() => { b.innerHTML = LABEL; }, 1400);
  }
  A.cleargrid = () => {
    const songPats = S.song && S.song.pat ? Object.values(S.song.pat) : [];
    if (!hasHits(S.main, S.bass) && !hasAuto() && !songPats.some(P => hasHits(P.d, P.b))){ log('THE GRID IS ALREADY EMPTY'); flash('EMPTY'); return; }
    touchHistory();                                          // the beat as it is now is what ◄ goes back to
    S.main = blank(S.len); S.base = {}; S.roles = {}; S.auto = null; S.locks = {};
    if (S.bass) Object.assign(S.bass, noBass(S.len), {ed:Array(S.len / 16).fill(1), hand:true});   // ed: marked as edited, so it is not rolled again to fit the kick
    songPats.forEach(P => { P.d = blank(P.len); P.b = noBass(P.len); P.lock = false; P.desc = 'EMPTY'; });
    if (S.song) S.song.src = '';
    S.src = {k:'own', cat:S.src && S.src.k !== 'cross' ? S.src.cat : undefined, lib:!!(S.src && S.src.lib)};
    ui.page = 0; ui.songPage = 0; ui.libFill = null; ui.libPlay = null; ui.libNow = null;
    pushHistory(); render();
    log('GRID CLEARED · ◄ AT THE TOP BRINGS IT BACK'); flash('CLEARED');
  };

  on('ready', () => {
    $('.top').insertAdjacentHTML('beforeend', `<button class="tbtn" id="clearGrid" data-act="cleargrid" aria-label="Clear grid: remove every step">${LABEL}</button>`);
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>START FROM AN EMPTY GRID</h2><p>CLEAR GRID, at the top right of every page, takes out every drum and bass step on every pattern, the recorded effects and the song, so you can tap in your own. Style, kit, tempo and length stay, and your saved beats are not touched. Changed your mind? Tap ◄ at the top and the old beat is back.</p></section>');
    document.body.insertAdjacentHTML('beforeend', `<style>
      #clearGrid{flex:none;order:10;white-space:nowrap;line-height:1.05}
      html:not([data-look]):not(.wide) .top{flex-wrap:wrap;gap:5px 8px}     /* the green look on a phone: name and CLEAR GRID on top, the other buttons under them */
      html:not([data-look]):not(.wide) .brand{order:0;flex:1 0 55%;align-items:flex-start}
      html:not([data-look]):not(.wide) #clearGrid{order:1}
      html:not([data-look]):not(.wide) #back{order:2}
      html:not([data-look]):not(.wide) .hright{order:3}
      html[data-look] .top #clearGrid{position:absolute;z-index:1;white-space:normal;padding:2px 4px;letter-spacing:.03em}
      html[data-look]:not(.wide) .top #clearGrid{right:7px;top:6px;width:calc(clamp(64px,17vw,200px) - 14px);max-width:110px;height:calc(clamp(32px,10.4vw,58px) - 6px);min-height:0;font-size:13px}
      html[data-look].wide .top{position:relative}
      html[data-look].wide .top #clearGrid{right:calc(clamp(90px,17vw,340px)/2);top:50%;transform:translate(50%,-50%);width:min(130px,calc(clamp(90px,17vw,340px) - 24px));height:44px;font-size:16px}
    </style>`);
  });
})();
