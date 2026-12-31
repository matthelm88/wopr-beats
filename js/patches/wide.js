/* Punch Deck · patch: widescreen layout for computers (v47) and iPads held sideways (v51), and the version number by the title (v48)
   A landscape screen at least 1000 px wide and 560 px high gets a widescreen layout, by mouse or by finger. Phones never
   reach that height sideways, so they, an upright iPad and a small window keep the phone layout: the CSS sits under html.wide.
   - html.two: an iPad (up to 1299 px wide), or a computer window under 1100 px. Two columns, so steps stay big enough
     for a finger; CONTROLS, EFFECTS and PO VIEW share the left one, and LIB goes list, then groove, as on a phone.
   - html.touch: bigger buttons, and ALL · DRUMS · BASS over the steps gives one of them the full height.
   - BEAT: controls and pads on the left, drums over bass in the middle, effects or the PO view on the right.
   - LIB: the list, the groove and its steps side by side. PERFORM: big effect pads beside the steps.
   - SONG, OUT and the guide spread out over the width.
   ui.wide is null on a phone; here it is the set of pages on screen together. stepview.js, grooves.js and perform.js check it.
   Any computer window, wide or narrow (html.desk), also gets a row of big sound buttons (KICK, SNARE...) above LOCK and SOLO (v48).
   Loads last, after every other patch.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const MQ = matchMedia('(min-width:1000px) and (min-height:560px) and (orientation:landscape), (min-width:1100px) and (min-height:560px) and (any-hover:hover) and (any-pointer:fine)');
  const TOUCH = matchMedia('(pointer:coarse)');
  const TWO = matchMedia('(max-width:1099px), (max-width:1299px) and (pointer:coarse)');
  const MOUSE = matchMedia('(any-hover:hover) and (any-pointer:fine)');   // any computer window, wide or not; never an iPhone
  const root = document.documentElement;
  const BEAT = ['machine', 'steps', 'bass', 'po'];
  const screenOf = t => BEAT.includes(t) ? 'beat' : t;
  function pages(){
    const s = screenOf(ui.tab);
    if (ui.tab === 'po') ui.wideR = ui.wideL = 'po';   // STEP LIST on OUT opens the PO view
    if (s === 'beat' && root.dataset.look === 'deck') return ui.tab === 'po' ? ['po'] : ['machine', 'steps', 'bass'];   // deck.js: one unit, effects stay on PERFORM
    if (s === 'beat' && TWO.matches) return [ui.wideL === 'po' || ui.wideL === 'perform' ? ui.wideL : 'machine', 'steps', 'bass'];
    if (s === 'beat') return ['machine', 'steps', 'bass', ui.wideR === 'po' ? 'po' : 'perform'];
    if (s === 'lib' || s === 'perform') return [s, 'steps', 'bass'];
    return [s];
  }
  A.wctr = v => { ui.wideC = v; render(); };
  A.wright = v => { if (TWO.matches) ui.wideL = v; else ui.wideR = v; if (ui.tab === 'po') ui.tab = 'machine'; render(); };

  /* the set has to be ready before the other patches draw, so work it out ahead of every render */
  const _render = render;
  render = function(){ ui.wide = MQ.matches ? new Set(pages()) : null; return _render.apply(this, arguments); };

  on('render', () => {
    root.classList.toggle('wide', !!ui.wide);
    root.classList.toggle('desk', MOUSE.matches);
    const pick = $('#wPick');
    pick.hidden = root.dataset.look === 'deck' ? false : !(MOUSE.matches || ui.wide) || ui.movesOpen;
    if (!pick.hidden) pick.innerHTML = TRACKS.map(t => {
      const n = stepsOf(S.main, t.id, ui.page * 16).length, f = [S.locks[t.id] ? 'LOCK' : '', ui.solo[t.id] ? 'SOLO' : ''].filter(Boolean).join(' ');
      return `<button class="btn cyc${ui.sel === t.id ? ' on' : ''}" data-act="tsel" data-v="${t.id}" aria-pressed="${ui.sel === t.id}" aria-label="Edit ${t.name}, ${n} hits">${t.name}<small>${f || (n ? n + ' HIT' + (n > 1 ? 'S' : '') : '–')}</small></button>`;
    }).join('');
    const save = $('#outPanel [data-act="save"]');
    if (save) save.textContent = !ui.wide ? 'SAVE TO THIS PHONE' : TOUCH.matches ? 'SAVE ON THIS DEVICE' : 'SAVE ON THIS COMPUTER';
    const two = !!ui.wide && TWO.matches, touch = !!ui.wide && TOUCH.matches;
    root.classList.toggle('two', two); root.classList.toggle('touch', touch);
    if (!ui.wide) return;
    root.dataset.scr = ui.tab === 'po' && root.dataset.look === 'deck' ? 'po' : screenOf(ui.tab);
    root.dataset.lib = ui.libView || 'list';
    const hw = root.dataset.look === 'deck';
    root.dataset.ctr = touch || (hw && screenOf(ui.tab) === 'beat') ? ui.wideC || 'all' : 'all';
    $$('#wCtr .btn').forEach(b => b.classList.toggle('on', b.dataset.v === root.dataset.ctr));
    $$('#mid > .tab').forEach(s => { s.hidden = !ui.wide.has(s.id.slice(4)); });
    $('#wPages').innerHTML = pageTabs() || '<span class="wone">PATTERN 1 / 1</span>';
    $$('.wsw .btn').forEach(b => b.classList.toggle('on', b.dataset.v === (two ? ui.wideL || 'machine' : ui.wideR === 'po' ? 'po' : 'perform')));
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
    const sw = '<div class="seg wsw" aria-label="Panel"><button class="btn twoonly" data-act="wright" data-v="machine">CONTROLS</button><button class="btn" data-act="wright" data-v="perform">EFFECTS</button><button class="btn" data-act="wright" data-v="po">PO VIEW</button></div>';
    $('#tab-machine').insertAdjacentHTML('afterbegin', sw);
    $('#tab-perform').insertAdjacentHTML('afterbegin', sw);
    $('#tab-po').insertAdjacentHTML('afterbegin', sw);
    $('#trackbar').insertAdjacentHTML('beforebegin', '<div id="wPick" class="wp" role="group" aria-label="Sound to edit" hidden></div>');
    $('#svDrums').insertAdjacentHTML('beforebegin', '<div id="wTop"><div class="pages" id="wPages"></div><div class="seg" id="wCtr" aria-label="Steps to show"><button class="btn" data-act="wctr" data-v="all">ALL</button><button class="btn" data-act="wctr" data-v="drums">DRUMS</button><button class="btn" data-act="wctr" data-v="bass">BASS</button></div></div>');
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section class="wideonly"><h2>ON A WIDE SCREEN</h2><p>A wide window shows more at once. BEAT has the controls and pads on the left, the drums over the bass in the middle, and the effects on the right; EFFECTS and PO VIEW switch the right side. Click a big sound button (KICK, SNARE and so on) or a drum name to pick the sound that the pads, LOCK and SOLO work on. Drag along a row to paint steps. LIB and PERFORM keep the steps in view too. On an iPad held sideways, CONTROLS, EFFECTS and PO VIEW switch the left side, and ALL, DRUMS and BASS above the steps choose what to show, so one of them can fill the height. Turn the iPad upright, or make the window narrow, and you get the phone layout.</p></section>');
    document.body.insertAdjacentHTML('beforeend', `<style>
      .brand{position:relative}
      .ver{font-weight:400;font-size:10px;line-height:1;letter-spacing:0;color:var(--amber)}
      .wsw,#wTop,.wideonly{display:none}
      .desk #wPick,.wide #wPick{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;height:max(44px,7.6cqh)}
      .desk #wPick .btn,.wide #wPick .btn{padding:0 2px;font-size:clamp(17px,3cqh,22px)}
      .wide #wPick.wp{grid-template-columns:repeat(4,minmax(0,1fr));height:auto;grid-auto-rows:clamp(38px,6.6cqh,54px)}
      .wide .wideonly{display:block}
      .wide .app{max-width:none;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);padding-inline:16px;column-gap:24px}
      body:is(.wide *)::after{background:repeating-linear-gradient(to bottom,rgba(0,0,0,.16) 0 1px,transparent 1px 3px)}   /* no dark corners: there is content in them */
      .wide .top{border:0;gap:14px;padding-block:8px}
      .wide .brand{order:-1;align-items:flex-start;padding-right:30px}
      .wide .brand span{letter-spacing:.3em}
      .wide .ver{position:absolute;right:0;top:0;font-size:16px}
      .wide .tbtn,.wide .btn,.wide .big,.wide .pad,.wide .fx{transition:border-color .1s}
      @media (hover:hover){
      .wide .tbtn:hover:not(:disabled),.wide .btn:hover:not(:disabled),.wide .pad:hover,.wide .fx:hover,.wide .cell:hover,.wide .bc:hover,.wide .scell:hover{border-color:var(--fg)}
      .wide .lrow:hover,.wide .ditem:not(.on):hover,.wide .witem:not(.on):hover{background:var(--faint)}
      }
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
      .wide #wTop{display:flex;gap:14px}
      .wide #wPages{display:flex;flex:1 1 auto;min-width:0}
      #wCtr,.twoonly{display:none!important}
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

      .wide:not(.two)[data-scr="beat"] #tab-machine .wsw{display:none}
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

      /* two columns: iPads, and computer windows under 1100 px */
      .wide:not(.two) .twoonly+.btn{border-left:1px solid var(--dim)}
      .wide.two .twoonly{display:inline-flex!important}
      .wide.two .app{column-gap:14px}
      .wide.two .top{gap:10px}
      .wide.two .brand span{font-size:0}
      .wide.two .brand .ver{font-size:15px}
      .wide.two .brand{padding-right:28px;font-size:22px}
            .wide.two .hright{gap:5px}
      .wide.two .nav{gap:12px}
      .wide.two .runbar{justify-content:space-between}
      .wide.two .runstat{display:none}
      .wide.two .play{min-width:64px}
      .wide.two .navtabs{flex:0 0 330px;gap:4px!important}
      .wide.two .navtabs .btn{font-size:16px!important;letter-spacing:0!important}
      .wide.two #lvBar{flex:0 1 210px}
      .wide.two #lvBar .btn{font-size:15px;white-space:normal;line-height:1}
      @media (max-width:1129px){.wide.two #lvBar{display:none}}
      .wide.two[data-scr="beat"] .mid{grid-template-columns:clamp(290px,29vw,360px) minmax(0,1fr)}
      .wide.two[data-scr="beat"] #tab-perform,.wide.two #tab-po{grid-column:1}
      .wide.two[data-scr="lib"] .mid{grid-template-columns:clamp(320px,34vw,430px) minmax(0,1fr)}
      .wide.two[data-scr="perform"] .mid{grid-template-columns:minmax(0,1fr) minmax(0,1.35fr)}
      .wide.two #tab-lib:not([hidden]){grid-template-columns:minmax(0,1fr)}
      .wide.two[data-lib="list"] #lgroove,.wide.two[data-lib="groove"] #lbrowse{display:none}
      .wide.two .lback{display:inline-flex!important}
      .wide.two .ltop{justify-content:space-between}

      /* fingers */
      .wide.touch #wCtr{display:flex!important;flex:0 0 200px}
      .wide.touch #wCtr .btn{font-size:17px;padding:0}
      .wide.touch #svHead,.wide.touch #bnotes{display:none}
      .wide.touch .pages{height:40px}
      .wide.touch .tbtn{min-height:40px;min-width:36px}
      .wide.touch .wsw{height:40px!important}
      .wide.touch .row{height:clamp(38px,6cqh,48px)}
      .wide #lmode{flex:none}
      .wide.touch #lmode{height:44px}
      .wide.touch #bgen,.wide.touch #bact{height:clamp(38px,6cqh,52px)}
      .wide.touch #bset{height:38px}
      .wide.touch .mid{gap:10px 16px;padding-block:8px}
      .wide.touch #tab-bass{padding-top:10px}
      .wide.touch[data-ctr="drums"] .mid>#tab-bass{display:none}
      .wide.touch[data-ctr="drums"] #tab-steps{grid-row:1/-1}
      .wide.touch[data-ctr="bass"]:is([data-scr="beat"],[data-scr="lib"],[data-scr="perform"]) .mid{grid-template-rows:auto minmax(0,1fr)}
      .wide.touch[data-ctr="bass"] #tab-steps{height:auto}
      .wide.touch[data-ctr="bass"] #svDrums{display:none}
      .wide.touch[data-ctr="bass"] #tab-bass{border:0;padding:0}
    </style>`);
    const redraw = () => render();
    [MQ, MOUSE, TOUCH, TWO].forEach(m => m.addEventListener ? m.addEventListener('change', redraw) : m.addListener(redraw));
  });
})();
