/* WOPR Beat Machine · patch: computer layout (v47) and the version number under the title (v48)
   A window at least 1100 px wide with a mouse or trackpad gets a widescreen layout. Anything else (every phone, and a
   small window on a computer) keeps the phone layout: all the CSS here sits under html.wide, which phones never get.
   - BEAT: controls and pads on the left, drums over bass in the middle, effects or the PO view on the right.
   - LIB: the list, the groove and its steps side by side. PERFORM: big effect pads beside the steps.
   - SONG, OUT and the guide spread out over the width.
   ui.wide is null on a phone; here it is the set of pages on screen together. stepview.js, grooves.js and perform.js check it.
   Any computer window, wide or narrow (html.desk), also gets a row of big sound buttons (KICK, SNARE...) above LOCK and SOLO (v48).
   Loads last, after every other patch.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const MQ = matchMedia('(min-width:1100px) and (min-height:560px) and (any-hover:hover) and (any-pointer:fine)');
  const MOUSE = matchMedia('(any-hover:hover) and (any-pointer:fine)');   // any computer window, wide or not; never an iPhone
  const root = document.documentElement;
  const BEAT = ['machine', 'steps', 'bass', 'po'];
  const screenOf = t => BEAT.includes(t) ? 'beat' : t;
  function pages(){
    const s = screenOf(ui.tab);
    if (ui.tab === 'po') ui.wideR = 'po';   // STEP LIST on OUT opens the PO view
    if (s === 'beat') return ['machine', 'steps', 'bass', ui.wideR === 'po' ? 'po' : 'perform'];
    if (s === 'lib' || s === 'perform') return [s, 'steps', 'bass'];
    return [s];
  }
  A.wright = v => { ui.wideR = v; if (ui.tab === 'po') ui.tab = 'machine'; render(); };

  /* the set has to be ready before the other patches draw, so work it out ahead of every render */
  const _render = render;
  render = function(){ ui.wide = MQ.matches ? new Set(pages()) : null; return _render.apply(this, arguments); };

  on('render', () => {
    root.classList.toggle('wide', !!ui.wide);
    root.classList.toggle('desk', MOUSE.matches);
    const pick = $('#wPick');
    pick.hidden = !MOUSE.matches || ui.movesOpen;
    if (!pick.hidden) pick.innerHTML = TRACKS.map(t => {
      const n = stepsOf(S.main, t.id, ui.page * 16).length, f = [S.locks[t.id] ? 'LOCK' : '', ui.solo[t.id] ? 'SOLO' : ''].filter(Boolean).join(' ');
      return `<button class="btn cyc${ui.sel === t.id ? ' on' : ''}" data-act="tsel" data-v="${t.id}" aria-pressed="${ui.sel === t.id}" aria-label="Edit ${t.name}, ${n} hits">${t.name}<small>${f || (n ? n + ' HIT' + (n > 1 ? 'S' : '') : '–')}</small></button>`;
    }).join('');
    const save = $('#outPanel [data-act="save"]');
    if (save) save.textContent = ui.wide ? 'SAVE ON THIS COMPUTER' : 'SAVE TO THIS PHONE';
    if (!ui.wide) return;
    root.dataset.scr = screenOf(ui.tab);
    $$('#mid > .tab').forEach(s => { s.hidden = !ui.wide.has(s.id.slice(4)); });
    $('#wPages').innerHTML = pageTabs() || '<span class="wone">PATTERN 1 / 1</span>';
    $$('.wsw .btn').forEach(b => b.classList.toggle('on', b.dataset.v === (ui.wideR === 'po' ? 'po' : 'perform')));
    /* the drum names pick the sound to edit, as the small overview does on a phone */
    $$('#svDrums .svl').forEach((l, i) => {
      const id = IDS[i]; if (!id) return;
      l.dataset.act = 'tsel'; l.dataset.v = id; l.setAttribute('role', 'button');
      l.classList.toggle('sel', ui.sel === id); l.classList.toggle('so', !!ui.solo[id]);
    });
    fitFxNames();
    mark();
  });

  on('ready', () => {
    /* the number comes from ?v= in index.html, so it shows the version the browser really loaded */
    $('.brand span').insertAdjacentHTML('beforeend', ` <b class="ver">V${PATCH_V}</b>`);
    const sw = '<div class="seg wsw" aria-label="Right side"><button class="btn" data-act="wright" data-v="perform">EFFECTS</button><button class="btn" data-act="wright" data-v="po">PO VIEW</button></div>';
    $('#tab-perform').insertAdjacentHTML('afterbegin', sw);
    $('#tab-po').insertAdjacentHTML('afterbegin', sw);
    $('#trackbar').insertAdjacentHTML('beforebegin', '<div id="wPick" role="group" aria-label="Sound to edit" hidden></div>');
    $('#svDrums').insertAdjacentHTML('beforebegin', '<div class="pages" id="wPages"></div>');
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section class="wideonly"><h2>ON A COMPUTER</h2><p>A wide window shows more at once. BEAT has the controls and pads on the left, the drums over the bass in the middle, and the effects on the right; EFFECTS and PO VIEW switch the right side. Click a big sound button (KICK, SNARE and so on) or a drum name to pick the sound that the pads, LOCK and SOLO work on. Drag along a row to paint steps. LIB and PERFORM keep the steps in view too. Make the window narrow and you get the phone layout.</p></section>');
    document.body.insertAdjacentHTML('beforeend', `<style>
      .brand{position:relative}
      .ver{position:absolute;left:calc(50% + 23px);top:1px;font-weight:400;font-size:10px;line-height:1;letter-spacing:0;color:var(--amber)}   /* takes no room, so the phone header stays put */
      .wsw,#wPages,.wideonly{display:none}
      .desk #wPick{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;height:max(44px,7.6cqh)}
      .desk #wPick .btn{padding:0 2px;font-size:clamp(17px,3cqh,22px)}
      .desk.wide #wPick{grid-template-columns:repeat(4,minmax(0,1fr));height:auto;grid-auto-rows:clamp(38px,6.6cqh,54px)}
      .wide .wideonly{display:block}
      .wide .app{max-width:none;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);padding-inline:16px;column-gap:24px}
      body:is(.wide *)::after{background:repeating-linear-gradient(to bottom,rgba(0,0,0,.16) 0 1px,transparent 1px 3px)}   /* no dark corners: there is content in them */
      .wide .top{border:0;gap:14px;padding-block:8px}
      .wide .brand{order:-1;align-items:flex-start}
      .wide .ver{left:46px;top:0;font-size:16px}
      .wide .tbtn,.wide .btn,.wide .big,.wide .pad,.wide .fx{transition:border-color .1s}
      .wide .tbtn:hover:not(:disabled),.wide .btn:hover:not(:disabled),.wide .pad:hover,.wide .fx:hover,.wide .cell:hover,.wide .bc:hover,.wide .scell:hover{border-color:var(--fg)}
      .wide .lrow:hover,.wide .ditem:not(.on):hover,.wide .witem:not(.on):hover{background:var(--faint)}
      .wide .nav{border:0;flex-direction:row;align-items:center;gap:24px;padding-block:8px;min-width:0}
      .wide .runbar{flex:1 1 auto;min-width:0;height:40px}
      .wide .navtabs{flex:0 1 460px;height:40px}
      .wide .navtabs .btn{font-size:18px!important;letter-spacing:.04em!important}
      .wide .mid{grid-column:1/-1;grid-row:2;display:grid;gap:14px 20px;grid-template-rows:minmax(0,1fr);border-top:1px solid var(--dim);padding-block:12px}
      .wide .mid>.tab{min-width:0;min-height:0;gap:8px}
      .wide .row{height:clamp(32px,6cqh,48px)}
      .wide .pages{height:clamp(30px,5cqh,40px)}
      .wide .big{height:clamp(44px,7.6cqh,64px)}
      .wide #actions .btn,.wide #setrow .btn{font-size:clamp(13px,1.2vw,19px);padding:0 2px;gap:.35em}
      .wide .moves .btn{font-size:clamp(13px,1.15vw,18px)}
      .wide .console{height:24px;font-size:20px}
      .wide .bviews,.wide #svNav,.wide .svbtn,.wide #svBassWrap,.wide #mini,.wide #tab-machine>#pages,.wide #pagesPo,.wide #pagesB,.wide #bHead,.wide .lback,.wide #tab-lib [data-act="svopen"],.wide #tab-po [data-act="svopen"]{display:none!important}
      .wide #wPages{display:flex}
      .wone{font-family:var(--f-display);font-size:19px;letter-spacing:.08em;color:var(--dim);align-self:center}

      /* drums over bass: the same 16 columns, so the hits line up */
      .wide[data-scr="beat"] .mid,.wide[data-scr="lib"] .mid,.wide[data-scr="perform"] .mid{grid-template-rows:minmax(0,43fr) minmax(0,57fr)}
      .wide[data-scr="beat"] .mid{grid-template-columns:clamp(300px,24vw,420px) minmax(0,1fr) clamp(300px,25vw,460px)}
      .wide[data-scr="lib"] .mid{grid-template-columns:clamp(620px,54vw,960px) minmax(0,1fr)}
      .wide[data-scr="perform"] .mid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
      .wide #tab-machine,.wide #tab-lib,.wide #tab-perform,.wide #tab-po{grid-row:1/-1;height:100%}
      .wide #tab-machine,.wide #tab-lib,.wide[data-scr="perform"] #tab-perform{grid-column:1}
      .wide #tab-steps,.wide #tab-bass{grid-column:2;height:100%}
      .wide #tab-steps{grid-row:1}
      .wide #tab-bass{grid-row:2;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);grid-template-rows:auto auto minmax(0,1fr) auto;border-top:1px dashed var(--line);padding-top:12px}
      .wide[data-scr="beat"] #tab-perform,.wide #tab-po{grid-column:3}
      .wide #bgen{height:clamp(36px,6.4cqh,52px);padding:0 6px;gap:8px;font-size:clamp(16px,3.4cqh,24px);white-space:nowrap;overflow:hidden}
      .wide #bgen .die{width:28px;height:28px}
      .wide #bact{height:clamp(36px,6.4cqh,52px)}
      .wide #bact .btn{font-size:clamp(13px,1.2vw,20px)}
      .wide #svHead{display:block;line-height:24px}
      .wide #monoNote{height:auto}
      .wide #bgen{grid-area:1/1}
      .wide #bact{grid-area:1/2}
      .wide #bset{grid-area:2/1/auto/-1}
      .wide #tab-bass>.bgrid{grid-area:3/1/auto/-1}
      .wide #tab-bass>#bnotes{grid-area:4/1/auto/-1;height:auto;max-height:36px}
      .wide #tab-steps>.svgrid,.wide #tab-bass>.bgrid{grid-template-columns:58px repeat(16,minmax(0,1fr));gap:3px}
      .wide .svl,.wide .bl{padding-inline:4px}
      .wide #svDrums .svl{cursor:pointer}
      .wide #svDrums .svl.sel{background:var(--fg);color:var(--bg);text-shadow:none}
      .wide #svDrums .svl.sel small{color:var(--bg)}
      .wide #svDrums .svl.so{box-shadow:inset 3px 0 0 var(--amber)}

      .wide[data-scr="beat"] .wsw{display:flex;flex:none;height:32px}
      .wide[data-scr="beat"] .wsw .btn{font-size:18px}
      .wide[data-scr="beat"] #tab-perform .btn,.wide[data-scr="beat"] #tab-po .btn{font-size:clamp(13px,2.4cqh,17px)}
      .wide .fx .nm{font-size:clamp(18px,3.6cqh,34px)}

      .wide #tab-lib{gap:8px}
      .wide #tab-lib:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:auto minmax(0,1fr);column-gap:20px}
      .wide #libHead{grid-column:1/-1}
      .wide .ltop{justify-content:flex-end}
      .wide #lplay{white-space:normal}

      .wide #tab-song:not([hidden]){display:grid;grid-template-columns:clamp(300px,26vw,420px) minmax(0,1fr);grid-template-rows:auto clamp(48px,8cqh,72px) auto auto auto minmax(0,1fr);gap:12px 20px}
      .wide #sHead,.wide #sstrip{grid-column:1/-1;height:auto}
      .wide #sgo{height:auto;flex-direction:column;gap:10px}
      .wide #sgo .big{flex:none;height:clamp(48px,9cqh,72px)}
      .wide #sctl{height:auto;flex-wrap:wrap}
      .wide #sctl .btn{flex:1 1 30%;height:44px}
      .wide #spages{flex-wrap:wrap;height:auto}
      .wide #spages .btn{flex:1 1 20%;height:36px}
      .wide #snote{height:auto;grid-column:1;grid-row:6}
      .wide #sgrid{grid-column:2;grid-row:3/-1}
      .wide #sgrid.drums,.wide #sgrid.bass{gap:4px;grid-template-columns:58px repeat(16,minmax(0,1fr))}
      .wide #sgrid.drums{max-height:560px}

      .wide #outPanel{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));align-items:start}
      .wide #outPanel>textarea,.wide #outPanel>.osaved{grid-column:1/-1}
      .wide .saveio{max-width:560px}
      .wide .saved{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr))}
      .wide #tab-guide:not([hidden]){display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));align-content:start;gap:20px 32px}
      .wide #tab-guide>.console{grid-column:1/-1}
    </style>`);
    const redraw = () => render();
    [MQ, MOUSE].forEach(m => m.addEventListener ? m.addEventListener('change', redraw) : m.addListener(redraw));
  });
})();
