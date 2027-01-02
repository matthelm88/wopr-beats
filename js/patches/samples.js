/* Punch Deck · patch: SAMPLES (v65)
   Opens a folder of sounds, sorts them by kind, and puts them into the EP-40 Riddim's sound slots and onto its pads over USB-C.
   It is a page of its own: on a wide screen from its key in the tab bar, on a phone or an upright iPad from OUT > SAMPLES.
   This file is BUILT from the Sample Deck source (build.js there), so change it there, not here.
   - It lives in a shadow root, so its styles and ids never mix with the rest of the app. It is set up the first time the page opens.
   - While it talks to the Riddim, live play sends nothing (RIDDIM.busy), so notes and sound files never cross.
   - Safety rules for the Riddim are at the top of the MIDI part below; do not loosen them.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const CSS = "\n:host{--ch:#bfbfbd;--plate:#e5e3df;--ink:#19191a;--ink2:#454547;--k1:#e9e7e3;--k2:#d2d0cc;--kT:#19191a;--rim:#8d8d8b;--sel:#262627;--selT:#fff;--p1:#333335;--p2:#262627;--pT:#fff;--pR:#0e0e0f;--sh:0 0 0 1px rgba(0,0,0,.45),0 4px 5px 1px rgba(0,0,0,.28);color-scheme:light}\n:host([data-tone=black]){--ch:#424246;--plate:#606066;--ink:#f7f6f3;--ink2:#dcdce0;--k1:#38383b;--k2:#232325;--kT:#f7f6f3;--rim:#0e0e0f;--sel:#efede8;--selT:#121214;--p1:#f7f5f1;--p2:#dedcd7;--pT:#121214;--pR:#96948f;--sh:0 0 0 1px rgba(0,0,0,.55),0 5px 7px 1px rgba(0,0,0,.5);color-scheme:dark}\n*{box-sizing:border-box;margin:0}[hidden]{display:none!important}\n#sd{background:var(--ch);color:var(--ink);font:400 16px/1.3 \"Deck Body\",system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;letter-spacing:.01em}\nbutton,select,input{font:inherit;color:inherit}b{font-weight:400;font-family:\"Deck\",system-ui,sans-serif;letter-spacing:.03em}\nsvg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}\n.sp{flex:1}:focus-visible{outline:3px solid #3d8bff;outline-offset:2px}\nheader{display:flex;align-items:center;gap:12px;padding:12px 20px;background:var(--plate);box-shadow:0 1px 0 rgba(0,0,0,.35),0 4px 8px rgba(0,0,0,.2);z-index:2}\nh1{font:400 42px/1 \"Deck Logo\",sans-serif;letter-spacing:.01em}header small{font-size:13px;color:var(--ink2);align-self:flex-end;padding-bottom:3px}\nbutton{cursor:pointer}header button,#tabs button,#opts button,#grp button,#grid button,#send,dialog button{border:1px solid transparent;border-radius:5px;min-height:44px;padding:0 16px;display:flex;align-items:center;justify-content:center;gap:9px;color:var(--kT);background:linear-gradient(165deg,var(--k1),var(--k2)) padding-box,var(--rim) border-box;box-shadow:var(--sh)}\nbutton:active{transform:translateY(1px)}button.sq{padding:0;width:44px}\nbutton.hot{--k1:#ff6a2b;--k2:#ee4a0c;--rim:#8f2a03;--kT:#140500}button.ok{--k1:#38383b;--k2:#232325;--rim:#0e0e0f;--kT:#f7f6f3}\n#opts .on,#tabs .on,#grp .on{--k1:var(--sel);--k2:var(--sel);--kT:var(--selT)}\nmain{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,420px)}\n.scr{background:#0b0b0c;color:#f4f2ee;color-scheme:dark}\n#lib{display:flex;flex-direction:column;min-height:0}\n#view{padding:12px 20px 6px;border-bottom:1px solid #2b2b2e}#vt{display:flex;gap:14px;align-items:baseline;white-space:nowrap}#vn{font-size:21px;overflow:hidden;text-overflow:ellipsis}#vi{color:#a9a9ad;font-size:15px}\n#wave{width:100%;height:96px;display:block;cursor:pointer}\n#tools{display:flex;gap:8px;padding:10px 20px 8px}#sbox{flex:1;display:flex;align-items:center;gap:8px;background:#1d1d20;border-radius:5px;padding:0 12px;min-height:42px;min-width:0}#sbox svg{color:#a9a9ad}#q{flex:1;min-width:0;background:none;border:0;outline:0;min-height:42px}#sbox:focus-within{box-shadow:0 0 0 2px #3d8bff}\n.k{background:#2b2b2f;color:#f4f2ee;border:0;border-radius:5px;min-height:42px;padding:0 13px;display:inline-flex;align-items:center;gap:7px}.k.sq{width:44px;justify-content:center}.k[aria-pressed=true]{background:#f4f2ee;color:#121213}.k.lit{background:#ff5a1c;color:#140500}.k:disabled{opacity:.45;cursor:default}\n#cats{display:flex;flex-wrap:wrap;gap:6px;padding:0 20px 10px}#cats button{border:0;border-radius:4px;background:#1d1d20;color:#f4f2ee;min-height:36px;padding:0 11px;display:flex;gap:7px;align-items:center;font-size:15px}#cats button i{font-style:normal;color:#a9a9ad}#cats button::before{content:\"\";width:9px;height:9px;border-radius:2px;background:var(--c)}#cats .on{background:#f4f2ee;color:#121213}#cats .on i{color:#4c4c50}\n#many{display:none}@media(any-pointer:coarse){#many{display:inline-flex}}.r,.sl{-webkit-touch-callout:none;-webkit-user-select:none}\n#list{flex:1;overflow:auto;position:relative;min-height:120px;outline-offset:-3px}#rows{position:relative}\n.r{position:absolute;left:0;right:0;height:46px;padding:0 20px;display:grid;grid-template-columns:5px 110px minmax(0,1.3fr) minmax(0,1fr) 22px 64px 44px;gap:13px;align-items:center;border-bottom:1px solid #1b1b1e;cursor:pointer;user-select:none}\n.r>i{height:28px;border-radius:2px;background:var(--c)}.r canvas{width:110px;height:32px}.r .n{font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.r .f{color:#a9a9ad;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:rtl;text-align:left}.r .l{text-align:right;color:#cfcfd2;font-size:15px;font-variant-numeric:tabular-nums}.r .s svg{width:17px;height:17px;fill:#ffb31a;stroke:#ffb31a}\n.r button{background:none;border:0;min-height:44px;width:44px;display:grid;place-items:center;border-radius:5px}.r button:hover{background:#3a3a3f}.r:hover{background:#171719}.r.sel{background:#303035}.r.cur{box-shadow:inset 3px 0 0 #ff5a1c;background:#3a3a40}.r.in button{color:#ff7a45}\n#empty{padding:48px 20px;max-width:520px;font-size:18px;color:#cfcfd2;display:grid;gap:12px}\n#bar{display:flex;align-items:center;gap:8px;padding:9px 20px;border-top:1px solid #2b2b2e;color:#cfcfd2}\n#dev{display:flex;flex-direction:column;gap:11px;padding:14px 16px;min-height:0;overflow:auto}\n#stat{border-radius:5px;padding:10px 13px}#stat>div:first-child{display:grid;gap:2px}#sinfo{color:#b9b9bd;font-size:15px}#mem{height:6px;border-radius:3px;background:#2b2b2f;margin-top:8px;overflow:hidden}#mem i{display:block;height:100%;width:0;background:#ff5a1c}\n#tabs,#opts,#grp,.seg{display:flex;gap:7px}#tabs button,#grp button{flex:1}.seg button{padding:0 6px;white-space:nowrap;flex:1;font-family:\"Deck\"}#opts{gap:9px 16px}#rate{flex:3}#mono{flex:2.3}\n#tabs button,#grp button{font-family:\"Deck\";min-height:40px}#tabs button,#grp button,.seg button,header b,.k b,#sname,#th b{font-size:18px}#pads{display:grid;gap:11px}\n#grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}#grid button{--k1:var(--p1);--k2:var(--p2);--kT:var(--pT);--rim:var(--pR);flex-direction:column;align-items:flex-start;justify-content:space-between;gap:2px;height:66px;padding:8px 9px;min-width:0;text-align:left}\n#grid em{font:400 17px/1 \"Deck Seg\",sans-serif;font-style:normal}#grid em.w{font:400 15px/1 \"Deck\"}#grid span{width:100%;font-size:14px;line-height:1.12;max-height:2.3em;overflow:hidden;overflow-wrap:anywhere}\n#grid .new{--k1:#ff6a2b;--k2:#ee4a0c;--rim:#8f2a03;--kT:#140500}#grid .tgt{box-shadow:0 0 0 3px var(--ch),0 0 0 6px #3d8bff}#grid .over{transform:scale(1.04)}\n#slots{border-radius:5px;height:352px;flex:none;display:flex;flex-direction:column}#slh{display:flex;gap:8px;padding:7px;border-bottom:1px solid #2b2b2e}#sls{overflow:auto;flex:1}#go,#first{background:#1d1d20;border:0;border-radius:5px;min-height:42px;width:78px;padding:0 9px}#th label{color:#b9b9bd;font-size:15px;white-space:nowrap}.sl i,.sl b{display:block;font-style:normal;overflow:hidden;text-overflow:ellipsis}.sl.inn b{color:#ff8450;font-size:17px}.sl.inn i,.sl.mt i{color:#a9a9ad;font-size:14px}.sl.inn{box-shadow:inset 3px 0 0 #ff5a1c}.sl.over{background:#7a2c0a}.sl .pd{color:#9be15d}.sl.mt{min-height:34px}.sl{cursor:pointer;user-select:none}.sl.on{background:#3a3a40;box-shadow:inset 3px 0 0 #ff5a1c}.sl{display:flex;align-items:center;gap:8px;padding-left:12px;border-bottom:1px solid #1f1f22;min-height:44px}.sl em{font:400 15px/1 \"Deck Seg\";color:#a9a9ad;width:40px}.sl span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sl small{font-size:14px;color:#a9a9ad}.sl button,.it button{background:none;border:0;color:#cfcfd2;width:40px;height:44px;display:grid;place-items:center;border-radius:5px}.sl button:hover,.it button:hover{background:#3a3a3f}.sl svg,.it svg{width:19px;height:19px}.sl p,#slots>p{padding:14px;color:#cfcfd2}\n#tray{border-radius:5px;flex:1;min-height:130px;display:flex;flex-direction:column}#th{display:flex;gap:10px;align-items:center;padding:6px 6px 6px 13px;border-bottom:1px solid #2b2b2e}#th b,#tsum{white-space:nowrap}#tsum{color:#b9b9bd;font-size:15px}#items{overflow:auto;flex:1}#items>p{padding:12px 13px;color:#b9b9bd}\n.it{display:grid;grid-template-columns:54px minmax(0,1fr) minmax(0,1fr) 40px;gap:8px;align-items:center;padding-left:13px;border-bottom:1px solid #1f1f22;min-height:44px;position:relative}.it b{color:#ff8450}.it input{background:none;border:0;border-bottom:1px solid #3a3a3f;min-height:32px;min-width:0;width:100%}.it small{color:#b9b9bd;font-size:14px;text-align:right}.it.bad small{color:#ff9c84}.it.done b{color:#9be15d}.it u{position:absolute;left:0;bottom:-1px;height:3px;background:#ff5a1c}\n#send{min-height:60px;font-size:20px;flex:none}#send svg{width:28px;height:28px}#send:disabled{--k1:#8b8b8b;--k2:#7b7b7b;--rim:#555;--kT:#1b1b1b;cursor:default}\n#say{position:fixed;left:20px;bottom:76px;background:#f4f2ee;color:#121213;border-radius:6px;padding:13px 18px;max-width:min(560px,calc(100vw - 40px));box-shadow:0 6px 24px rgba(0,0,0,.5);z-index:9;font-size:17px}#say:empty{display:none}#say.err{background:#ffd9cc}\ndialog{border:0;border-radius:8px;padding:22px;max-width:440px;margin:auto;background:var(--plate);color:var(--ink);font-size:18px}dialog::backdrop{background:rgba(0,0,0,.5)}dialog div{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px}\n.sl .pd b{display:inline;color:#ff8450}#grid .over{box-shadow:0 0 0 3px var(--ch),0 0 0 6px #ff5a1c}\n@container sd (min-width:1280px){#th{gap:7px}#first{width:66px;padding:0 6px}#clear{padding:0 9px}.seg{gap:5px}.seg button{padding:0 2px;min-width:0}#opts{gap:10px}main{grid-template-columns:minmax(0,1fr) min(54vw,760px)}#dev{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);grid-template-rows:auto auto minmax(130px,1fr) auto auto;grid-template-areas:\"slots stat\" \"slots pads\" \"slots tray\" \"slots opts\" \"slots send\";gap:11px 14px}#tabs{display:none}#slots{grid-area:slots;height:auto;min-height:0}#stat{grid-area:stat}#pads{grid-area:pads}#tray{grid-area:tray;min-height:0}#opts{grid-area:opts}#send{grid-area:send}.r{grid-template-columns:5px 90px minmax(0,1fr) 22px 60px 44px}.r canvas{width:90px}.r .f{display:none}}\n@container sd (min-width:1700px){.r{grid-template-columns:5px 110px minmax(0,1.3fr) minmax(0,1fr) 22px 64px 44px}.r .f{display:block}}\n@container sd (max-width:1180px){header small{display:none}h1{font-size:32px}.r{grid-template-columns:5px 90px minmax(0,1fr) 22px 58px 44px}.r canvas{width:90px}.r .f{display:none}main{grid-template-columns:minmax(0,1fr) 340px}#opts{flex-wrap:wrap}#opts .seg{flex:1 0 100%}#grid button{height:64px}}\n@container sd (max-width:800px){#sd{overflow:auto}header{flex-wrap:wrap;padding:10px 12px;gap:8px}header button{padding:0 12px}main{display:block}#lib{height:62vh}#dev{overflow:visible}#tools,#view,#cats,#bar{padding-inline:12px}#cats{flex-wrap:nowrap;overflow-x:auto;padding-bottom:10px}#cats button{flex:none}.r{padding:0 12px;grid-template-columns:5px 64px minmax(0,1fr) 20px 50px 44px;gap:9px}.r canvas{width:64px}#tray{min-height:200px}}\n\n/* inside Punch Deck */\n:host{display:block;container:sd/inline-size;text-shadow:none;text-transform:none;text-align:left;-webkit-text-size-adjust:100%}\n#sd{position:relative;height:100%}\n@container sd (min-width:801px){main{grid-template-rows:minmax(0,1fr)}}\n#grid button{padding:6px 8px}#grid span{white-space:nowrap;text-overflow:ellipsis;max-height:none}\n#link{border:1px solid transparent;border-radius:5px;width:100%;min-height:42px;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:9px;color:var(--kT);background:linear-gradient(165deg,var(--k1),var(--k2)) padding-box,var(--rim) border-box}\n#open,#again{white-space:nowrap;max-width:230px;overflow:hidden}\n#send{position:sticky;bottom:0;z-index:2}\n#say{position:absolute;bottom:70px}\n#vt{min-height:27px}#wave{height:64px}#view{padding-top:8px}\n#grid button{height:50px}#grid{gap:7px}#dev{gap:9px;padding-block:10px}#send{min-height:52px}\n@container sd (max-width:1279px){#open b{display:none}#opts{flex-wrap:nowrap;gap:8px}#opts .seg{flex:3 1 0;gap:4px;min-width:0}#opts #mono{flex:2.3 1 0}#opts .seg button{flex:1 1 auto}#opts .seg button{min-width:0;padding:0 1px;font-size:14px;letter-spacing:0}#th{gap:6px}#first{width:58px;padding:0 6px}#clear{padding:0 8px}#th b,#clear{font-size:15px}#tsum,#th label{font-size:14px}.seg button{padding:0 2px;min-width:0;font-size:15px}#grid button{height:48px}#slots{height:270px}}\n@container sd (max-width:800px){#sd{height:auto;overflow:visible}#tools{flex-wrap:wrap}#sbox{order:5;flex:1 0 100%}#open b{display:inline}#sort{flex:1}#send{position:static}#say{position:fixed;bottom:140px}#star{display:none}#setcat{min-width:0;flex:0 1 120px}#opts .seg button{font-size:16px}}\n", PAGE = "<main>\n  <section id=\"lib\" class=\"scr\" aria-label=\"Sounds on your drive\">\n    <div id=\"view\">\n      <div id=\"vt\"><b id=\"vn\">No sound picked</b><span id=\"vi\"></span></div>\n      <canvas id=\"wave\"></canvas>\n    </div>\n    <div id=\"tools\"><button id=\"open\" class=\"k\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.600 3.900A2 2 0 0 0 7.930 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\"/></svg><b>OPEN FOLDER</b></button><button id=\"video\" class=\"k\" hidden><b>VIDEO</b></button><button id=\"again\" class=\"k\" hidden></button>\n      <label id=\"sbox\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7.500\"/><path d=\"m21 21-4.500-4.500\"/></svg><input id=\"q\" type=\"search\" placeholder=\"Search names and folders\" autocomplete=\"off\" spellcheck=\"false\"></label>\n      <button id=\"fav\" class=\"k sq\" aria-pressed=\"false\" aria-label=\"Only favorites\" title=\"Only favorites\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m12 3 2.800 5.800 6.300.9-4.600 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L2.900 9.700l6.300-.9z\"/></svg></button>\n      <select id=\"sort\" class=\"k\" aria-label=\"Sort\"><option value=\"p\">BY FOLDER</option><option value=\"n\">BY NAME</option><option value=\"s\">SHORTEST FIRST</option><option value=\"l\">LONGEST FIRST</option></select>\n    </div>\n    <div id=\"cats\" role=\"group\" aria-label=\"Kinds of sound\"></div>\n    <div id=\"list\" tabindex=\"0\" role=\"listbox\" aria-label=\"Sounds\" aria-multiselectable=\"true\"><div id=\"rows\"></div>\n      <div id=\"empty\"><p>Open a folder from your drive. Every sound inside it, and inside its folders, shows up here sorted by kind.</p><p>Your files are only read. Nothing in the folder is moved or changed.</p></div></div>\n    <div id=\"bar\"><button id=\"many\" class=\"k\" aria-pressed=\"false\">SELECT</button><span id=\"cnt\"></span><i class=\"sp\"></i>\n      <button id=\"star\" class=\"k sq\" aria-label=\"Mark as favorite\" title=\"Favorite (F)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m12 3 2.800 5.800 6.300.9-4.600 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L2.900 9.700l6.300-.9z\"/></svg></button>\n      <select id=\"setcat\" class=\"k\" aria-label=\"Change the kind\"></select>\n      <button id=\"add\" class=\"k lit\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 12h14\" /><path d=\"M12 5v14\" /></svg><b>ADD</b></button></div>\n  </section>\n  <section id=\"dev\" aria-label=\"Riddim\">\n    <div id=\"stat\" class=\"scr\"><div><b id=\"sname\">RIDDIM NOT CONNECTED</b><span id=\"sinfo\">Plug it in by USB-C and press CONNECT RIDDIM.</span></div><button id=\"link\" class=\"hot\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"8\" y=\"2.500\" width=\"8\" height=\"6\" rx=\"1\"/><path d=\"M6.500 8.500h11V14a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4zM12 18v4\"/></svg><b>CONNECT RIDDIM</b></button><div id=\"mem\"><i></i></div></div>\n    <div id=\"tabs\"><button data-t=\"pads\" class=\"on\">PADS</button><button data-t=\"slots\">SLOTS</button></div>\n    <div id=\"pads\"><div id=\"grp\" role=\"group\" aria-label=\"Pad group\"></div><div id=\"grid\"></div></div>\n    <div id=\"slots\" class=\"scr\" hidden><div id=\"slh\"><input id=\"go\" type=\"number\" min=\"1\" max=\"999\" placeholder=\"GO TO\" aria-label=\"Go to slot\"><i class=\"sp\"></i><button id=\"topads\" class=\"k\" disabled>PUT ON PADS</button><button id=\"wipe\" data-a=\"wipe\" class=\"k\" disabled title=\"Delete the selected sounds\" aria-label=\"Delete the selected sounds\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 11v6\" /><path d=\"M14 11v6\" /><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /><path d=\"M3 6h18\" /><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" /></svg></button></div><div id=\"sls\"></div></div>\n    <div id=\"tray\" class=\"scr\"><div id=\"th\"><b>TO SEND</b><span id=\"tsum\"></span><i class=\"sp\"></i><label>1ST SLOT <input id=\"first\" type=\"number\" min=\"1\" max=\"999\" placeholder=\"empty\"></label><button id=\"clear\" class=\"k\">CLEAR</button></div><div id=\"items\"></div></div>\n    <div id=\"opts\"><div class=\"seg\" id=\"rate\" role=\"group\" aria-label=\"Sound quality\"><button data-r=\"46875\" class=\"on\">FULL</button><button data-r=\"22050\">HALF</button><button data-r=\"11025\">LO-FI</button></div>\n      <div class=\"seg\" id=\"mono\" role=\"group\" aria-label=\"Mono or stereo\"><button data-m=\"1\" class=\"on\">MONO</button><button data-m=\"0\">STEREO</button></div></div>\n    <button id=\"send\" class=\"hot\" disabled><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 15V4m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3\"/></svg><b>SEND TO RIDDIM</b></button>\n  </section>\n</main>\n<div id=\"say\" role=\"status\" aria-live=\"polite\"></div>\n<dialog id=\"ask\"><p></p><div><button value=\"no\">CANCEL</button><button value=\"other\" hidden></button><button value=\"yes\" class=\"hot\"></button></div></dialog>\n<input id=\"files\" type=\"file\" multiple hidden accept=\".wav,.aif,.aiff,.mp3,.m4a,.flac,.ogg\">\n<input id=\"dir\" type=\"file\" webkitdirectory hidden>\n";
  let host = null, root = null, app = null, talking = false;
  const WIDE = 1280, both = {matches:false, onchange:null};
  function mount(){
    host = $('#sdHost'); root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>${CSS}</style><div id="sd">${PAGE}</div>`;
    root.querySelector('#video').onclick = () => PunchVideo.open();
    ['keydown', 'keyup', 'keypress'].forEach(t => host.addEventListener(t, e => e.stopPropagation()));   // typing here is not a shortcut of the app
    both.matches = host.clientWidth >= WIDE;
    app = start1({root, both, busy, link:async () => { if (!RIDDIM.dev()) await RIDDIM.connect(); },
      playing:() => playing && document.documentElement.classList.contains('lvon')});
    new ResizeObserver(() => { if (!host.clientWidth) return; const m = host.clientWidth >= WIDE; if (m !== both.matches){ both.matches = m; if (both.onchange) both.onchange(); } app.redraw(); }).observe(host);
  }
  function busy(on){
    if (on && !talking && playing && document.documentElement.classList.contains('lvon')) stop();   // ends the notes that sound on the Riddim first
    talking = on;
  }
  const _busy = RIDDIM.busy; RIDDIM.busy = () => talking || _busy();
  ['rdGo', 'rdAgain', 'rdOnly', 'rdKick', 'rdBass', 'rdMatch'].forEach(k => { const f = A[k]; if (f) A[k] = function(){ if (talking){ $('#rdMsg') && ($('#rdMsg').textContent = 'WAIT: SAMPLES IS STILL SENDING TO THE RIDDIM'); return; } return f.apply(this, arguments); }; });
  window.SAMPLES = {$:q => root && root.querySelector(q)};     // for help.js

  /* for other patches: PunchSamples.add(files, folderName) puts sound files (File objects) in the list, selected, and answers how many; show() opens the page.
     A patch that defines window.PunchVideo.open() gets a VIDEO button beside OPEN FOLDER. */
  window.PunchSamples = {show:() => A.tab('samples'), add:(files, folder) => { if (!root) mount(); return app.add([...files], folder); }};

  let was = false;
  on('render', () => {
    const sec = $('#tab-samples'), here = ui.tab === 'samples'; if (!sec) return;
    sec.hidden = !here;
    if (here && !root) mount();
    if (root) host.dataset.tone = document.documentElement.dataset.tone === 'black' ? 'black' : 'light';
    if (root) root.querySelector('#video').hidden = !(window.PunchVideo && PunchVideo.open);
    if (was && !here) app.quiet();
    if (here && !was) requestAnimationFrame(() => app.redraw());
    if (here && !ui.wide){ const o = $('.navtabs [data-v="saved"]'); if (o) o.classList.add('on'); }
    was = here;
  });
  on('ready', () => {
    $('#tab-saved').insertAdjacentHTML('beforebegin', '<section id="tab-samples" class="tab" aria-label="Samples" hidden><div id="sdHost"></div></section>');
    $('.navtabs [data-v="saved"]').insertAdjacentHTML('beforebegin', '<button class="btn" data-act="tab" data-v="samples">SAMPLES</button>');
    const t = $('#outPanel [data-act="save"]').closest('.ogrp'); t.insertAdjacentHTML('beforebegin', '<div class="ogrp"><h3>SOUNDS ON THE RIDDIM</h3><div class="row"><button class="btn" data-act="tab" data-v="samples">SAMPLES</button></div><p class="note">Put your own sounds into the Riddim and onto its pads over USB-C. Works in Chrome on a computer, and in the MIDIWeb app on an iPad or iPhone.</p></div>');
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>SAMPLES</h2><p>Puts your own sounds into the Riddim over USB-C. Open a folder, pick sounds (SELECT lets a finger pick several), and drag them onto a slot; they fill the next slots too and stay lit. Drag the lit slots onto a pad and they fill the pads in order: dot, 0, ENTER, then 1 to 9. SEND TO RIDDIM does it all at once and asks before it replaces anything. Back up the Riddim with Teenage Engineering’s own tool before the first time. On a phone or an upright iPad, SAMPLES is on OUT.</p></section>');
    document.body.insertAdjacentHTML('beforeend', `<style>
      #tab-samples:not([hidden]){display:block;overflow:auto;-webkit-overflow-scrolling:touch}
      #sdHost{display:block}
      .wide #sdHost{height:100%}
      html:not(.wide) .navtabs [data-v="samples"]{display:none}
      html.wide .navtabs{grid-template-columns:repeat(6,minmax(0,1fr))!important}
      html.wide[data-scr="samples"] .mid{padding:0!important;gap:0}
      html.wide[data-scr="samples"] .mid>#tab-samples{height:100%}
      html.wide:not([data-look]) .navtabs .btn{font-size:14px!important}
      html:not(.wide) #tab-samples{flex:1;min-height:0;margin-inline:-12px;height:100%}
    </style>`);
  });

  function start1(SD){
/* Sample Deck. Fonts: Saira and DSEG7 (SIL Open Font License). Some icons: Lucide (ISC). Riddim protocol notes: ep-series-sysex (MIT, Kevin Morrill). */
const ICON = {"folder":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.600 3.900A2 2 0 0 0 7.930 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\"/></svg>","search":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7.500\"/><path d=\"m21 21-4.500-4.500\"/></svg>","star":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m12 3 2.800 5.800 6.300.9-4.600 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L2.900 9.700l6.300-.9z\"/></svg>","x":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>","play":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 4.500v15l12-7.500z\"/></svg>","down":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 4v11m-5-5 5 5 5-5M5 20h14\"/></svg>","send":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 15V4m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3\"/></svg>","usb":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"8\" y=\"2.500\" width=\"8\" height=\"6\" rx=\"1\"/><path d=\"M6.500 8.500h11V14a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4zM12 18v4\"/></svg>","sun":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400\"/></svg>","moon":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20.500 14.500A8.500 8.500 0 0 1 9.500 3.500a8.500 8.500 0 1 0 11 11z\"/></svg>","plus":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 12h14\" /><path d=\"M12 5v14\" /></svg>","trash":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 11v6\" /><path d=\"M14 11v6\" /><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /><path d=\"M3 6h18\" /><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" /></svg>"};
/* Talks to the EP-40 Riddim: Teenage Engineering's file commands inside MIDI SysEx.
   Protocol as documented by github.com/diegorv/ep-series-sysex (MIT, Copyright (c) 2026 Kevin Morrill), tested there on an EP-40 with OS 2.5.1.
   Rules that keep the Riddim safe, do not loosen them:
   - one command at a time, and each answer is awaited before the next command;
   - a debug message from the Riddim, or no answer, stops everything until it has been switched off and on;
   - this file never writes a project. It only adds or deletes sounds and sets which sound a pad uses. */
const pack7 = raw => { const o = [];
  for (let i = 0; i < raw.length; i += 7) { let f = 0; const at = o.push(0) - 1;
    for (let k = 0; k < 7 && i + k < raw.length; k++) { const b = raw[i + k]; if (b & 128) f |= 1 << k; o.push(b & 127); }
    o[at] = f; }
  return o; };
const unpack7 = enc => { const o = [];
  for (let i = 0; i < enc.length;) { const f = enc[i++]; for (let k = 0; k < 7 && i < enc.length; k++) o.push(enc[i++] | (f >> k & 1 ? 128 : 0)); }
  return o; };
const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
const r16 = (a, i) => a[i] << 8 | a[i + 1], r32 = (a, i) => (a[i] * 16777216) + (a[i + 1] << 16 | a[i + 2] << 8 | a[i + 3]);
const str = a => { const z = a.indexOf(0); return new TextDecoder().decode(new Uint8Array(z < 0 ? a : a.slice(0, z))); };
const bytes = s => [...new TextEncoder().encode(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const frame = (product, id, cmd, raw) => [0xF0, 0, 0x20, 0x76, product, 0x40, 0x60 | id >> 7 & 31, id & 127, cmd, ...pack7(raw), 0xF7];

class Stopped extends Error {}   // the connection is no longer safe to use
class Refused extends Error {}   // the Riddim said no and is fine

class Riddim {
  constructor(input, output, product = 0x3C) {
    this.in = input; this.out = output; this.product = product; this.id = 0x300; this.pending = null; this.dead = null;
    this.tail = Promise.resolve(); this.onevent = null; this.onstop = null; this.timeout = 4000;
    const was = input.onmidimessage; input.onmidimessage = e => { if (was) was.call(input, e); this.heard(e.data); };   // some browsers share one port between everything on the page
  }
  stop(why) { if (this.dead) return; this.dead = why; const p = this.pending; this.pending = null; if (p) p.no(new Stopped(why)); if (this.onstop) this.onstop(why); }
  heard(d) {
    if (d[0] !== 0xF0 || d[1] !== 0 || d[2] !== 0x20 || d[3] !== 0x76 || d.length < 7) return;
    if (d[5] === 0x33) return this.stop('The Riddim reported an error (' + String.fromCharCode(...d.slice(6, -1)).trim() + '). Switch it off and on, then connect again.');
    if (d[4] !== this.product || d[5] !== 0x40) return;
    if (d[6] & 0x40) { if (this.onevent && d[8] === 5) { const b = unpack7(d.slice(9, -1)); try { this.onevent(b); } catch (e) {} } return; }
    const p = this.pending;
    if (!p || d[6] !== (0x20 | p.id >> 7 & 31) || d[7] !== (p.id & 127) || d[8] !== p.cmd) return;
    this.pending = null; clearTimeout(p.t);
    const status = d[9], body = unpack7(d.slice(10, -1));
    status ? p.no(new Refused(str(body) || 'refused (' + status + ')')) : p.ok(body);
  }
  ask(raw, { cmd = 5, timeout = this.timeout } = {}) {
    if (this.dead) return Promise.reject(new Stopped(this.dead));
    if (this.pending) return Promise.reject(new Error('two commands at once'));
    const id = this.id = this.id + 1 & 0xFFF;
    return new Promise((ok, no) => {
      this.pending = { id, cmd, ok, no, t: setTimeout(() => this.stop('The Riddim stopped answering. Switch it off and on, then connect again.'), timeout) };
      try { this.out.send(frame(this.product, id, cmd, raw)); } catch (e) { clearTimeout(this.pending.t); this.stop('The USB connection was lost. Plug the Riddim in again, then connect.'); }
    });
  }
  /* whole jobs run one after the other */
  job(fn) { const run = this.tail.then(fn); this.tail = run.catch(() => {}); return run; }

  async init() { const p = await this.ask([1, 1, ...u32(4 << 20)]); const n = p.length >= 5 ? r32(p, 1) : 0; return n > 0 ? n : 512; }
  async getMeta(fid) { let s = '';
    for (let page = 0; page < 64; page++) { const p = await this.ask([7, 2, ...u16(fid), ...u16(page)]);
      if (p.length <= 2) break;
      if (r16(p, 0) !== page) throw new Error('unexpected page');
      s += str(p.slice(2)); if (p[p.length - 1] === 0) break; }
    try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; } }
  setMeta(fid, o) { return this.ask([7, 1, ...u16(fid), ...bytes(JSON.stringify(o)), 0]); }
  async list(fid) { const out = [];
    for (let page = 0; page < 1000; page++) { const p = await this.ask([4, ...u16(page), ...u16(fid)]);
      if (p.length <= 2) break;
      if (r16(p, 0) !== page) throw new Error('unexpected page');
      for (let i = 2; i + 7 <= p.length;) { const end = p.indexOf(0, i + 7), e = end < 0 ? p.length : end;
        out.push({ id: r16(p, i), flags: p[i + 2], size: r32(p, i + 3), name: str(p.slice(i + 7, e)) }); i = e + 1; } }
    return out; }
  async stat(fid) { const p = await this.ask([11, ...u16(fid)]); return { id: r16(p, 0), size: r32(p, 5) }; }
  async read(fid, onp) { await this.init();
    const h = await this.ask([3, 0, ...u16(fid), ...u32(0)]), size = r32(h, 3), out = new Uint8Array(size); let at = 0;
    for (let page = 0; at < size; page++) { const p = await this.ask([3, 1, ...u16(page)]);
      if (r16(p, 0) !== page || p.length <= 2) { await this.init(); throw new Error('the sound did not read back properly'); }
      const d = p.slice(2, 2 + size - at); out.set(d, at); at += d.length; if (onp) onp(at / size); }
    await this.init(); return out; }

  hello() { return this.job(async () => { const p = await this.ask([], { cmd: 1 }); return Object.fromEntries(str(p).split(';').map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; })); }); }
  sounds() { return this.job(async () => { await this.init(); return (await this.list(1000)).filter(n => n.id >= 1 && n.id <= 999); }); }
  space() { return this.job(async () => { const m = await this.getMeta(1000); return { total: m.max_capacity || 0, free: m.free_space_in_bytes }; }); }
  meta(fid) { return this.job(() => this.getMeta(fid)); }
  project() { return this.job(async () => { const a = (await this.getMeta(2000)).active; return a >= 3000 && a <= 11000 ? (a - 2000) / 1000 : 0; }); }
  readFile(fid, onp) { return this.job(() => this.read(fid, onp)); }
  play(slot) { return this.job(() => this.ask([5, 1, ...u16(slot)])); }
  /* deletes sounds, then checks the list; answers with the ones the Riddim kept */
  remove(slots, onp) { return this.job(async () => { await this.init(); let k = 0;
    for (const n of slots) { try { await this.ask([6, ...u16(n)]); } catch (e) { if (e instanceof Stopped) throw e; } if (onp) onp(++k); }
    const left = new Set((await this.list(1000)).map(n => n.id)); return slots.filter(n => left.has(n)); }); }
  /* which sounds the pads of every project use: { project: { 'group:pad': slot } } (read only) */
  async allPads(onp) { const out = {}, ids = (await this.job(async () => { await this.init(); return this.list(2000); })).map(n => n.id).filter(n => n >= 3000 && n <= 99000 && n % 1000 === 0);
    for (const [i, id] of ids.entries()) { if (onp) onp(i + 1, ids.length); out[(id - 2000) / 1000] = await this.pads((id - 2000) / 1000); } return out; }
  /* puts a new sound in an EMPTY slot; a slot in use is refused here, not in the page */
  upload(slot, pcm, { rate, channels, name }, onp) { return this.job(async () => {
    if (!(slot >= 1 && slot <= 999) || !pcm.length || pcm.length % (2 * channels)) throw new Error('bad sound');
    const chunk = await this.init();
    if ((await this.list(1000)).some(n => n.id === slot)) throw new Error('slot ' + slot + ' is in use');
    const room = chunk - 6 - 1 - 11, step = Math.max(1, room - (room >> 3));
    const r = await this.ask([2, 0, 5, ...u16(slot), ...u16(1000), ...u32(pcm.length), ...bytes(String(slot).padStart(3, '0') + '.pcm'), 0], { timeout: 15000 });
    if (r.length >= 2 && r16(r, 0) !== slot) { this.stop('The Riddim answered for another slot. Switch it off and on, then connect again.'); throw new Stopped(this.dead); }
    let page = 0;
    for (let at = 0; at < pcm.length; at += step, page++) { await this.ask([2, 1, ...u16(page), ...pcm.subarray(at, at + step)], { timeout: 15000 }); if (onp) onp(Math.min(1, (at + step) / pcm.length)); }
    await this.ask([2, 1, ...u16(page)], { timeout: 15000 });
    await wait(50); await this.init();
    await this.setMeta(slot, { samplerate: rate, channels, format: 's16', name });
    if ((await this.stat(slot)).size !== pcm.length) throw new Error('the sound arrived with the wrong length');
  }); }
  /* pad 1 to 12 counts like the keys are printed: 7 8 9, 4 5 6, 1 2 3, . 0 ENTER */
  assign(project, group, pad, slot, frames) { return this.job(async () => {
    const g = 2000 + project * 1000 + 200 + group * 100, fid = g + pad;
    await this.setMeta(g, { active: fid }); await this.setMeta(fid, { sym: slot });
    if (frames) await this.setMeta(fid, { 'sample.start': 0, 'sample.end': frames });   // same slot, new sound: drop the old sound's start and end
    return (await this.getMeta(fid)).sym === slot; }); }
  /* reads which sound each pad uses out of the project file (read only) */
  async pads(project) { const t = await this.readFile(2000 + project * 1000), out = {};
    for (let i = 0; i + 512 <= t.length;) { const name = str([...t.subarray(i, i + 100)]); if (!name) break;
      const size = parseInt(str([...t.subarray(i + 124, i + 136)]).trim() || '0', 8) || 0, m = /(?:^|\/)pads\/([a-d])\/p(\d\d)$/.exec(name);
      if (m && size >= 3) out['abcd'.indexOf(m[1]) + ':' + +m[2]] = t[i + 513] | t[i + 514] << 8;
      i += 512 + Math.ceil(size / 512) * 512; }
    return out; }
}
/* Reads sound files and turns them into what the Riddim stores: 16-bit PCM, 46875 Hz or lower, mono or stereo. */
const NATIVE = 46875;
const f80 = (v, o) => { const e = (v.getUint16(o) & 0x7fff) - 16383, hi = v.getUint32(o + 2), lo = v.getUint32(o + 6); return hi * 2 ** (e - 31) + lo * 2 ** (e - 63); };
function readPcm(v, off, len, ch, bits, little, kind) {  // kind: int, float, u8
  const B = Math.ceil(bits / 8), n = Math.floor(Math.min(len, v.byteLength - off) / (B * ch)), out = Array.from({ length: ch }, () => new Float32Array(n));
  for (let i = 0, o = off; i < n; i++) for (let c = 0; c < ch; c++, o += B) out[c][i] =
    kind === 'float' ? (B === 8 ? v.getFloat64(o, little) : v.getFloat32(o, little))
    : B === 1 ? (kind === 'u8' ? (v.getUint8(o) - 128) / 128 : v.getInt8(o) / 128)
    : B === 2 ? v.getInt16(o, little) / 32768
    : B === 3 ? (little ? v.getUint16(o, true) | v.getInt8(o + 2) << 16 : v.getInt8(o) << 16 | v.getUint16(o + 1)) / 8388608
    : v.getInt32(o, little) / 2147483648;
  return out;
}
function parseSound(buf) {  // WAV and AIFF by hand, so the file's own rate is kept; null means let the browser try
  const v = new DataView(buf), tag = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (buf.byteLength < 12) return null;
  const a = tag(0), b = tag(8), wav = a === 'RIFF' && b === 'WAVE', aif = a === 'FORM' && (b === 'AIFF' || b === 'AIFC');
  if (!wav && !aif) return null;
  let f = null, d = null;
  for (let o = 12; o + 8 <= buf.byteLength;) { const id = tag(o), n = v.getUint32(o + 4, wav), p = o + 8;
    if (wav && id === 'fmt ') { let k = v.getUint16(p, true); if (k === 0xFFFE && n >= 26) k = v.getUint16(p + 24, true);
      f = { ch: v.getUint16(p + 2, true), rate: v.getUint32(p + 4, true), bits: v.getUint16(p + 14, true), little: true, kind: k === 3 ? 'float' : k === 1 ? 'int' : 0 }; if (f.kind && f.bits === 8) f.kind = 'u8'; }
    if (aif && id === 'COMM') { const t = b === 'AIFC' ? tag(p + 18) : 'NONE';
      f = { ch: v.getUint16(p), rate: Math.round(f80(v, p + 8)), bits: v.getUint16(p + 6), little: t === 'sowt', kind: /^fl(32|64)$/i.test(t) ? 'float' : /^(NONE|twos|sowt|in24|in32)$/.test(t) ? 'int' : 0 }; }
    if (wav && id === 'data') d = [p, n]; if (aif && id === 'SSND') d = [p + 8 + v.getUint32(p), n - 8];
    if (f && d) break; o = p + n + (n & 1); }
  if (!f || !d || !f.kind || !f.ch || !f.rate) return null;
  return { rate: f.rate, bits: f.bits, chans: readPcm(v, d[0], d[1], f.ch, f.bits, f.little, f.kind) };
}
/* the length in seconds from the file's own header, without reading the sound; 0 if it can't be told */
async function quickLen(file) {
  let b = null, at = 0; const need = async (o, n) => { if (!b || o < at || o + n > at + b.byteLength) { at = o; b = new DataView(await file.slice(o, o + Math.max(n, 4096)).arrayBuffer()); } return o + n <= at + b.byteLength; };
  const tag = o => String.fromCharCode(...[0, 1, 2, 3].map(i => b.getUint8(o - at + i)));
  if (!await need(0, 12)) return 0; const wav = tag(0) === 'RIFF' && tag(8) === 'WAVE', aif = tag(0) === 'FORM' && /^AIF[FC]$/.test(tag(8));
  if (wav || aif) { let perSec = 0;
    for (let o = 12, k = 0; k < 200 && await need(o, 8); k++) { const id = tag(o), n = b.getUint32(o + 4 - at, wav), p = o + 8;
      if (aif && id === 'COMM' && await need(p, 18)) return b.getUint32(p + 2 - at) / (f80(b, p + 8 - at) || Infinity);
      if (wav && id === 'fmt ' && await need(p, 12)) perSec = b.getUint32(p + 8 - at, true);
      if (wav && id === 'data') return perSec ? Math.max(0, Math.min(n, file.size - p)) / perSec : 0;
      o = p + n + (n & 1); }
    return 0; }
  return new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(file), end = v => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(u); ok(Number.isFinite(v) ? v : 0); }, t = setTimeout(() => end(0), 8000);
    a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(0); a.src = u; });
}
async function decodeFile(file) {
  const buf = await file.arrayBuffer(); let s = parseSound(buf);
  if (!s) { const a = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(buf); s = { rate: a.sampleRate, bits: 0, chans: Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i)) }; }
  if (!s.chans[0].length) throw new Error('empty file');
  s.len = s.chans[0].length / s.rate; return s;
}
function resample(x, from, to) {  // windowed sinc; filters out what the lower rate cannot hold
  if (from === to) return x;
  const n = Math.max(1, Math.round(x.length * to / from)), y = new Float32Array(n), cut = Math.min(1, to / from) * .96, H = Math.ceil(16 / cut), st = from / to;
  for (let i = 0; i < n; i++) { const c = i * st, a = Math.max(0, Math.ceil(c - H)), b = Math.min(x.length - 1, Math.floor(c + H)); let s = 0, w = 0;
    for (let k = a; k <= b; k++) { const t = k - c, p = Math.PI * t * cut, h = (p ? Math.sin(p) / p : 1) * (.5 + .5 * Math.cos(Math.PI * t / (H + 1))); s += x[k] * h; w += h; }
    y[i] = Math.abs(w) > 1e-6 ? s / (a === 0 || b === x.length - 1 ? 1 / cut : w) : 0; }
  return y;
}
const plan = (s, max, mono) => { const rate = Math.min(Math.round(s.rate), max), ch = mono ? 1 : Math.min(2, s.chans.length); return { rate, channels: ch, size: Math.max(1, Math.round(s.chans[0].length * rate / s.rate)) * 2 * ch }; };
function toPcm(s, max, mono) {
  const p = plan(s, max, mono); let c = s.chans;
  if (p.channels === 1 && c.length > 1) { const m = new Float32Array(c[0].length); for (const x of c) for (let i = 0; i < m.length; i++) m[i] += x[i] / c.length; c = [m]; }
  c = c.slice(0, p.channels).map(x => resample(x, Math.round(s.rate), p.rate));
  const n = c[0].length, out = new Uint8Array(n * 2 * p.channels), v = new DataView(out.buffer);
  for (let i = 0, o = 0; i < n; i++) for (const x of c) { v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32768))), true); o += 2; }
  return { ...p, pcm: out };
}
function peaks(s, n) { const x = s.chans[0], o = new Float32Array(n), w = x.length / n;
  for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.floor(i * w), e = Math.max(k + 1, Math.floor((i + 1) * w)), st = Math.max(1, (e - k) >> 7); k < e && k < x.length; k += st) { const a = Math.abs(x[k]); if (a > m) m = a; } o[i] = m; }
  return o; }
function wavFile(pcm, rate, ch) { const h = new DataView(new ArrayBuffer(44)), t = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); t(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, ch, true); h.setUint32(24, rate, true); h.setUint32(28, rate * ch * 2, true); h.setUint16(32, ch * 2, true); h.setUint16(34, 16, true); t(36, 'data'); h.setUint32(40, pcm.length, true);
  return new Blob([h, pcm], { type: 'audio/wav' }); }

/* which kind of sound a file is, from its own name first and then from its folders, nearest first */
const CATS = [['kick', 'KICK'], ['snare', 'SNARE'], ['clap', 'CLAP & RIM'], ['hat', 'HATS'], ['cym', 'CYMBALS'], ['perc', 'PERC'], ['bass', 'BASS'], ['keys', 'KEYS & SKANK'], ['horn', 'HORNS'], ['vox', 'VOCALS'], ['fx', 'FX & SIRENS'], ['loop', 'LOOPS'], ['other', 'OTHER']];
const RULES = [['loop', /loops?|breaks?|breakbeat|\d{2,3} ?bpm|riddims?|stems?/], ['clap', /claps?|rim ?shots?|rims?|side ?sticks?|snaps?|cross ?sticks?/], ['snare', /snares?|snr|sd\d*|snaredrums?/], ['kick', /kicks?|kik|bd\d*|bass ?drums?|kickdrums?/],
  ['hat', /(hi|open|closed?)? ?hats?|hihats?|hh\d*|hho|hhc|[oc]hh?/], ['cym', /cymbals?|crash(es)?|rides?|splash|china/], ['perc', /percs?|percussions?|toms?|bongos?|congas?|shakers?|tambs?|tambourines?|cowbells?|timbales?|nyahbinghi|nyabinghi|djembe|claves?|guiro|triangle|woodblock|repeater|maracas?|drums?/],
  ['fx', /fx|sfx|sirens?|risers?|sweeps?|impacts?|noises?|lasers?|air ?horns?|zaps?|downlifters?|uplifters?|effects?|gunshots?|rewinds?|pull ?ups?/], ['bass', /bass(es)?|subs?|808s?|basslines?|reese/],
  ['horn', /horns?|trumpets?|trombones?|sax(es)?|saxophones?|brass|flutes?|melodicas?/], ['vox', /vocals?|vox|voices?|chants?|shouts?|toasts?|adlibs?|acapellas?|spoken/],
  ['keys', /keys?|pianos?|organs?|skanks?|chords?|stabs?|synths?|pads?|leads?|plucks?|guitars?|gtr|rhodes|clavs?|bubble|strings?|arps?|bells?|melod(y|ies)/]].map(([c, r]) => [c, new RegExp('(?:^| )(?:' + r.source + ')(?= |$)')]);
const words = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Za-z]{3,})(\d)/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function guess(path) { const parts = path.replace(/\.[^.\/]+$/, '').split('/').reverse();
  for (const p of parts) { const w = words(p); for (const [c, r] of RULES) if (r.test(w)) return c; } return 'other'; }
function shortName(file) { let n = file.replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/[_\s"\\]+/g, ' ').trim();
  while (n.length > 20 && /[ -]/.test(n)) { const m = n.replace(/^[^ -]*[ -]+/, ''); if (m.length < 3) break; n = m; }
  return n.slice(0, 20).trim() || 'sound'; }
/* The page: your folder on the left, the Riddim on the right, and the list of sounds to send. */
/* inside Punch Deck (js/patches/samples.js) SD is { root, both, busy(on), playing(), link() }; on its own there is no SD */
const PD = typeof SD === 'undefined' ? null : SD, ROOT = PD ? PD.root : document, $ = s => ROOT.querySelector(s), html = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const EXT = /\.(wav|aiff?|mp3|m4a|flac|ogg)$/i, H = 46, KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', 'ENTER'], NEXT = [10, 11, 12, 7, 8, 9, 4, 5, 6, 1, 2, 3];
const HUE = { kick: '#ff5a1c', snare: '#f4f2ee', clap: '#ff5f86', hat: '#3d8bff', cym: '#36c5e8', perc: '#ffb31a', bass: '#9be15d', keys: '#b48cff', horn: '#e0c080', vox: '#ff9ad5', fx: '#e23b2e', loop: '#2fd0a5', other: '#77777b' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sampledeck.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sampledeck.' + k, JSON.stringify(v)); } catch (e) {} } };
const mb = n => n < 1e5 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB', secs = s => s < 10 ? s.toFixed(2) + ' s' : s < 60 ? s.toFixed(1) + ' s' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
let sayT; const say = (t, err) => { const e = $('#say'); e.textContent = t; e.className = err ? 'err' : ''; clearTimeout(sayT); if (t) sayT = setTimeout(() => e.textContent = '', err ? 12000 : 5000); };
const ask = (text, yes, other) => new Promise(r => { const d = $('#ask'); d.querySelector('p').textContent = text; d.querySelector('.hot').textContent = yes; const o = d.querySelector('[value=other]'); o.hidden = !other; o.textContent = other || ''; d.returnValue = 'no'; d.onclose = () => r(d.returnValue === 'yes' ? 'yes' : d.returnValue === 'other' ? 'other' : ''); d.showModal(); });
$('#ask').onclick = e => { if (e.target.value) $('#ask').close(e.target.value); };

/* ---------- your folder ---------- */
let all = [], shown = [], cat = '', onlyFav = false, cur = -1, anchor = -1; const sel = new Set(), tags = store.get('tags', {});
const db = fn => new Promise((ok, no) => { const r = indexedDB.open('sampledeck', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = no; r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = no; }; });
function addFile(path, size, get) { const name = path.split('/').pop(); if (!EXT.test(name) || name.startsWith('.')) return;
  all.push({ path, name, dir: path.slice(0, -name.length - 1), size, get, kind: guess(path), low: path.toLowerCase(), id: all.length }); }
const key = r => r.name + '|' + r.size, tag = r => tags[r.name + '|' + (r.size ?? '')] || {}, catOf = r => tag(r).c || r.kind;
async function walk(dir, path, tick) { for await (const [n, h] of dir.entries()) { if (n.startsWith('.')) continue;
    if (h.kind === 'directory') await walk(h, path + n + '/', tick);
    else if (EXT.test(n)) { const f = await h.getFile(); addFile(path + n, f.size, () => h.getFile()); if (all.length % 200 === 0) tick(); } } }
function reset() { stopPlay(); all = all.filter(r => r.own); sel.clear(); cur = -1; cat = ''; }
/* sounds made elsewhere in the app, such as clips from a video: they join the list, selected, and stay when a folder is opened */
function addOwn(files, folder) { const dir = String(folder || 'My clips').replace(/^\/+|\/+$/g, ''), fresh = new Set();
  for (const f of files) { const path = dir + '/' + f.name; all = all.filter(r => !r.own || r.path !== path); const n = all.length; addFile(path, f.size, async () => f); if (all.length > n) { all[n].own = true; fresh.add(all[n]); } }
  if (!fresh.size) return 0; cat = ''; onlyFav = false; $('#fav').setAttribute('aria-pressed', false); $('#q').value = ''; measure(); filter(); fresh.forEach(r => sel.add(r)); anchor = cur = shown.findIndex(r => fresh.has(r)); $('#list').scrollTop = Math.max(0, cur) * H; draw();
  say(fresh.size === 1 ? '1 sound added and selected.' : fresh.size + ' sounds added and selected.'); return fresh.size; }
async function openDir(h) { reset(); say('Reading ' + h.name + '…');
  try { await walk(h, '', () => { say('Reading ' + h.name + '… ' + all.length + ' sounds so far'); filter(); }); } catch (e) { say('The folder could not be read to the end. Is the drive still plugged in?', 1); filter(); return; }
  done(h.name); db(s => s.put(h, 'dir')).catch(() => {}); $('#again').hidden = true; }
/* lengths of all files, read in the background from the file headers; the list is sorted again as they come in */
let measured = 0, measuring = false; const byLen = () => /[sl]/.test($('#sort').value);
async function measure() { const mine = all; let i = 0, t = Date.now(); measured = 0; measuring = true;
  const one = async () => { while (i < mine.length && all === mine) { if (busy) { await wait(300); continue; } const r = mine[i++]; if (!r.len) try { const n = await quickLen(await r.get()); r.len ||= n; } catch (e) {} measured++;
    if (all === mine && Date.now() - t > 1500) { t = Date.now(); byLen() ? filter(1) : draw(); } } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(one)); if (all === mine) { measuring = false; byLen() ? filter(1) : draw(); } }
function done(name) { measure(); filter(); all.length ? say(all.length + ' sounds in ' + name) : say('No sounds found in ' + name + '. It looks for WAV, AIFF, MP3, M4A, FLAC and OGG.', 1); }
$('#open').onclick = async () => { if (busy) return say('Wait until sending is finished.');
  if (!window.showDirectoryPicker) return ('webkitdirectory' in HTMLInputElement.prototype && !/iPad|iPhone/.test(navigator.userAgent) ? $('#dir') : $('#files')).click();
  let h; try { h = await showDirectoryPicker({ id: 'samples', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') $('#dir').click(); return; } openDir(h); };
for (const i of [$('#files'), $('#dir')]) i.onchange = () => { if (!i.files.length) return; reset(); for (const f of i.files) addFile((f.webkitRelativePath || f.name).replace(/^[^/]*\/(?=.)/, ''), f.size, async () => f); done('that folder'); i.value = ''; };
db(s => s.get('dir')).then(h => { if (!h) return; const b = $('#again'); b.innerHTML = '<b>' + html(h.name.length > 22 ? h.name.slice(0, 21) + '…' : h.name) + '</b>'; b.title = 'Open this folder again'; b.hidden = false;
  b.onclick = async () => { if (busy) return; try { if (await h.requestPermission({ mode: 'read' }) === 'granted') openDir(h); } catch (e) { say('That folder is not there. Is the drive plugged in?', 1); } }; }).catch(() => {});

/* ---------- the list ---------- */
function filter(keep) { const q = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean), was = keep && shown[cur], n = {};
  const base = all.filter(r => q.every(w => r.low.includes(w)) && (!onlyFav || tag(r).f)); for (const r of base) { const c = catOf(r); n[c] = (n[c] || 0) + 1; }
  shown = cat ? base.filter(r => catOf(r) === cat) : base; const s = $('#sort').value, by = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  shown.sort(s === 's' || s === 'l' ? (a, b) => !a.len - !b.len || (s === 's' ? a.len - b.len : b.len - a.len) || a.low.localeCompare(b.low, undefined, { numeric: true }) : s === 'n' ? (a, b) => by(a.name.toLowerCase(), b.name.toLowerCase()) : (a, b) => a.low.localeCompare(b.low, undefined, { numeric: true }));
  cur = was ? shown.indexOf(was) : -1; if (!keep) { sel.clear(); $('#list').scrollTop = 0; }
  $('#cats').innerHTML = all.length ? [['', 'ALL'], ...CATS].filter(([k]) => !k || n[k] || k === cat).map(([k, t]) => `<button data-c="${k}" aria-pressed="${k === cat}" class="${k === cat ? 'on' : ''}" style="--c:${HUE[k] || 'transparent'}">${html(t)} <i>${k ? n[k] || 0 : base.length}</i></button>`).join('') : '';
  $('#empty').hidden = all.length > 0; $('#rows').style.height = shown.length * H + 'px'; draw(); }
const rowEls = new Map();
function draw() { const L = $('#list'), a = Math.max(0, Math.floor(L.scrollTop / H) - 3), b = Math.min(shown.length, Math.ceil((L.scrollTop + L.clientHeight) / H) + 3), want = new Set(shown.slice(a, b));
  for (const [r, el] of rowEls) if (!want.has(r)) { el.remove(); rowEls.delete(r); }
  for (let i = a; i < b; i++) { const r = shown[i]; let el = rowEls.get(r);
    if (!el) { el = document.createElement('div'); el.setAttribute('role', 'option'); el.draggable = true; el.innerHTML = `<i></i><canvas width="220" height="64"></canvas><span class="n">${html(r.name.replace(EXT, ''))}</span><span class="f" title="${html(r.dir)}">&lrm;${html(r.dir)}</span><span class="s"></span><span class="l"></span><button tabindex="-1" aria-label="Add" title="Add to the send list">${ICON.plus}</button>`; el.rec = r; rowEls.set(r, el); $('#rows').append(el); }
    el.className = 'r' + (sel.has(r) ? ' sel' : '') + (i === cur ? ' cur' : '') + (tray.some(t => t.rec === r) ? ' in' : ''); el.setAttribute('aria-selected', sel.has(r));
    el.style.top = i * H + 'px'; el.style.setProperty('--c', HUE[catOf(r)]); const st = el.querySelector('.s'); if (!!st.firstChild !== !!tag(r).f) st.innerHTML = tag(r).f ? ICON.star : '';
    paint(r, el); }
  const k = sel.size, none = !k; $('#cnt').textContent = !all.length ? '' : (k > 1 ? k + ' picked' : shown.length + ' sounds') + (measuring && byLen() ? ` · reading lengths, ${measured} of ${all.length}` : ''); for (const q of ['#star', '#setcat', '#add']) $(q).disabled = none;
  $('#setcat').value = k ? (c => [...sel].every(r => catOf(r) === c) ? c : '')(catOf([...sel][0])) : ''; look(); }
function paint(r, el) { el.querySelector('.l').textContent = r.bad ? 'can’t read' : r.len ? secs(r.len) : ''; if (r.pk && !el.painted) { el.painted = 1; bars(el.querySelector('canvas'), r.pk, '#d8d8dc'); } }
function bars(c, pk, color, pos = -1) { const x = c.getContext('2d'), w = c.width, h = c.height; x.clearRect(0, 0, w, h); const n = pk.length, top = Math.max(.05, ...pk);
  for (let i = 0; i < n; i++) { const v = Math.max(2, pk[i] / top * h * .94); x.fillStyle = i / n < pos ? '#ff5a1c' : color; x.fillRect(i * w / n, (h - v) / 2, Math.max(1, w / n - 1), v); } }
/* small pictures are made one at a time, for the rows in view */
let reading = false; async function look() { if (reading) return; reading = true;
  try { for (;;) { const L = $('#list'), r = busy ? null : shown.slice(Math.floor(L.scrollTop / H), Math.ceil((L.scrollTop + L.clientHeight) / H)).find(r => !r.pk && !r.bad && r.size < 6e7); if (!r) break;
      try { note(r, await decodeFile(await r.get())); } catch (e) { r.bad = 1; } const el = rowEls.get(r); if (el) paint(r, el); await wait(0); } } finally { reading = false; } }
function note(r, s) { r.len = s.len; r.rate = Math.round(s.rate); r.ch = s.chans.length; r.frames = s.chans[0].length; r.pk ||= peaks(s, 110); return s; }
$('#list').onscroll = draw; addEventListener('resize', () => { draw(); big(); });

/* ---------- listening ---------- */
let ac, src, startAt = 0, now = null, ask1 = 0;
function stopPlay() { if (src) { src.onended = null; try { src.stop(); } catch (e) {} src = null; } }
async function play(r) { const me = ++ask1; stopPlay(); if (!ac || ac.state === 'closed') ac = new AudioContext(); ac.resume(); let s;
  try { s = note(r, await decodeFile(await r.get())); } catch (e) { r.bad = 1; if (me === ask1) say('“' + r.name + '” could not be read.', 1); draw(); return; }
  if (me !== ask1) return; now = { r, pk: peaks(s, 420), s }; const b = ac.createBuffer(Math.min(2, s.chans.length), s.chans[0].length, Math.min(768000, Math.max(3000, s.rate))); for (let c = 0; c < b.numberOfChannels; c++) b.copyToChannel(s.chans[c], c);
  src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.onended = () => { src = null; big(); }; src.start(); startAt = ac.currentTime; const el = rowEls.get(r); if (el) paint(r, el);
  $('#vn').textContent = r.name; big(); requestAnimationFrame(run); }
function run() { if (!src) return; big((ac.currentTime - startAt) / now.r.len); requestAnimationFrame(run); }
function big(pos) { const c = $('#wave'); const d = devicePixelRatio || 1, w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  if (!now) { c.getContext('2d').clearRect(0, 0, w, h); return; } bars(c, now.pk, '#f4f2ee', pos);
  const r = now.r, p = plan(now.s, rate, mono); $('#vi').textContent = `${secs(r.len)} · ${(r.rate / 1000).toFixed(1)} kHz · ${r.ch > 1 ? 'stereo' : 'mono'} · ${mb(p.size)} on the Riddim`; }
$('#wave').onclick = () => now && (src ? (stopPlay(), big()) : play(now.r));

/* ---------- picking ---------- */
let several = false;   // the SELECT key, on touch screens: a tap adds a sound or takes it out
function pick(i, e = {}) { if (i < 0 || i >= shown.length) return; const r = shown[i], off = several && sel.has(r);
  if (e.shiftKey && anchor >= 0) { if (!(e.metaKey || e.ctrlKey)) sel.clear(); for (let k = Math.min(anchor, i); k <= Math.max(anchor, i); k++) if (shown[k]) sel.add(shown[k]); }
  else if (several || e.metaKey || e.ctrlKey) { sel.has(r) ? sel.delete(r) : sel.add(r); anchor = i; } else { sel.clear(); sel.add(r); anchor = i; }
  cur = i; const L = $('#list'), y = i * H; if (y < L.scrollTop) L.scrollTop = y; else if (y + H > L.scrollTop + L.clientHeight) L.scrollTop = y + H - L.clientHeight; draw(); if (!busy && !off) play(r); }
$('#many').onclick = () => { several = !several; $('#many').setAttribute('aria-pressed', several); if (several) say('Tap every sound you want. Tap one again to take it out.'); };
$('#rows').onclick = e => { const el = e.target.closest('.r'); if (!el) return; if (e.target.closest('button')) return add([el.rec]); $('#list').focus({ preventScroll: true }); pick(shown.indexOf(el.rec), e); };
$('#rows').ondragstart = e => { const r = e.target.closest('.r').rec; drag = { recs: sel.has(r) ? shown.filter(x => sel.has(x)) : [r] }; e.dataTransfer.setData('text/plain', r.name); e.dataTransfer.effectAllowed = 'copy'; };
$('#list').onkeydown = e => { const k = e.key; if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); pick(cur < 0 ? 0 : Math.max(0, Math.min(shown.length - 1, cur + (k === 'ArrowDown' ? 1 : -1))), { shiftKey: e.shiftKey }); }
  else if (k === ' ') { e.preventDefault(); if (shown[cur]) src ? (stopPlay(), big()) : play(shown[cur]); } else if (k === 'Enter') { e.preventDefault(); add(shown.filter(r => sel.has(r))); }
  else if (k === 'f') favor(); else if (k === 'a' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); shown.forEach(r => sel.add(r)); draw(); } };
function retag(fn) { for (const r of sel) { const t = { ...tag(r) }; fn(t, r); Object.keys(t).length ? tags[key(r)] = t : delete tags[key(r)]; } store.set('tags', tags); }
function favor() { const on = [...sel].some(r => !tag(r).f); retag(t => on ? t.f = 1 : delete t.f); onlyFav ? filter(1) : draw(); }
$('#star').onclick = favor; $('#setcat').innerHTML = '<option value="" disabled hidden>KIND</option>' + CATS.map(([k, t]) => `<option value="${k}">${html(t)}</option>`).join('');
$('#setcat').onchange = e => { const c = e.target.value; retag((t, r) => r.kind === c ? delete t.c : t.c = c); filter(1); };
$('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; filter(); } };
$('#q').oninput = () => filter(); $('#sort').onchange = () => filter(); $('#fav').onclick = e => { onlyFav = !onlyFav; $('#fav').setAttribute('aria-pressed', onlyFav); filter(); };
$('#add').onclick = () => add(shown.filter(r => sel.has(r)));

/* ---------- the send list ---------- */
let tray = [], from = 0, hold = null, drag = null, busy = false, rate = store.get('rate', 46875), mono = store.get('mono', true), grp = 0, tgt = 0;
const at = (g, p) => tray.find(t => t.pad && t.pad.g === g && t.pad.p === p && !t.done);
/* from the chosen pad on, each sound takes the next pad in the Riddim's own order: . 0 ENTER, 1 to 9, then the next group */
const after = (g, p) => { const n = NEXT[NEXT.indexOf(p) + 1]; return n ? { g, p: n } : g < 3 ? { g: g + 1, p: NEXT[0] } : null; };
function add(recs, pad = tgt) { if (busy) return say('One moment, the Riddim is busy.'); if (!recs.length) return; tray = tray.filter(t => !t.done); const aimed = pad && pad === tgt; let to = pad ? { g: grp, p: pad } : null, left = 0;
  for (const rec of recs) { let it = tray.find(t => t.rec === rec && !t.pad); if (!it) { tray.push(it = { rec, name: shortName(rec.name) }); if (from) it.want = nextWant(); }
    if (to) { const was = at(to.g, to.p); if (was) was.pad = null; it.pad = to; to = after(to.g, to.p); } else if (pad) left++; }
  if (aimed) { if (to) { grp = to.g; tgt = to.p; } else tgt = 0; }
  if (left) say(left + ' sounds had no pad left. They go to the Riddim without a pad.'); all1(); drawSlots(); }
const wanted = n => tray.find(t => t.want === n && !t.done);
const nextWant = () => { while (wanted(from)) from++; return from > 999 ? 0 : from++; };
/* lays sounds into slot n, n + 1, n + 2 and on */
function lay(recs, n) { if (busy) return; tray = tray.filter(t => !t.done && !(recs.includes(t.rec) && !t.pad)); let left = 0; marked.clear();
  for (const rec of recs) { if (n > 999) { left++; continue; } const was = wanted(n); if (was) tray.splice(tray.indexOf(was), 1); marked.add(n); tray.push({ rec, name: shortName(rec.name), want: n++ }); }
  if (left) say(left + ' sounds did not fit. Slot 999 is the last one.', 1); all1(); drawSlots(); }
function startAt1(n) { from = n >= 1 && n <= 999 ? n : 0; const go = tray.filter(t => !t.done && !t.slotOnly && !t.slot); for (const t of go) delete t.want; if (from) for (const t of go) t.want = nextWant(); drawTray(); drawSlots(); }
/* puts slots onto pads, from one pad on. A slot that is still waiting for its new sound counts as that new sound. */
function addSlots(ns, pad) { if (busy) return; tray = tray.filter(t => !t.done); let to = { g: grp, p: pad }, left = 0; const go = ns.map(n => [n, wanted(n)]);
  for (const [, t] of go) if (t) t.pad = null;
  for (const [n, t] of go) { if (!to) { left++; continue; } const was = at(to.g, to.p); if (was) { was.pad = null; if (was.slotOnly) tray.splice(tray.indexOf(was), 1); }
    if (t) t.pad = to; else tray.push({ slotOnly: n, name: names[n] || 'sound ' + n, pad: to }); to = after(to.g, to.p); }
  tgt = 0; if (left) say(left + ' sounds had no pad left.', 1); all1(); drawSlots(); }
const sizeOf = t => t.slotOnly ? 0 : t.rec.frames ? Math.round(t.rec.frames * Math.min(1, rate / t.rec.rate)) * 2 * (mono ? 1 : Math.min(2, t.rec.ch)) : 0;
function drawTray() { const todo = tray.filter(t => !t.done), sz = todo.reduce((a, t) => a + sizeOf(t), 0); $('#tsum').textContent = todo.length ? todo.length + (sz ? ' · ' + mb(sz) : '') : ''; $('#clear').hidden = !tray.length; $('#clear').disabled = busy;
  $('#items').innerHTML = tray.length ? tray.map((t, i) => `<div class="it${t.done ? ' done' : ''}${t.err ? ' bad' : ''}"><b>${t.pad ? 'ABCD'[t.pad.g] + ' ' + (KEYS[t.pad.p - 1] === 'ENTER' ? 'ENT' : KEYS[t.pad.p - 1]) : 'NO PAD'}</b>${t.slotOnly || t.done || busy ? `<span>${html(t.name)}</span>` : `<input maxlength="20" value="${html(t.name)}" data-i="${i}" aria-label="Name on the Riddim">`}<small>${html(t.err || (t.done || t.slot ? 'slot ' + t.slot : t.slotOnly ? 'slot ' + t.slotOnly : t.want ? 'slot ' + t.want + (hasSlot(t.want) ? ', replaces ' + (names[t.want] || 'a sound') : '') : 'next empty slot'))}</small>${busy ? '<i></i>' : `<button data-x="${i}" aria-label="Remove" title="Remove">${ICON.x}</button>`}<u style="width:${t.p ? t.p * 100 : 0}%"></u></div>`).join('') : '<p>Drag sounds onto a slot or a pad. They fill the next ones too.</p>';
  const b = $('#send'); b.disabled = busy || !dev || !todo.length; b.querySelector('b').textContent = busy ? 'SENDING…' : 'SEND TO RIDDIM'; }
$('#items').oninput = e => { const t = tray[e.target.dataset.i]; if (t) { e.target.value = t.name = e.target.value.replace(/[^\x20-\x7e]|["\\]/g, ''); drawPads(); } };
$('#items').onclick = e => { const b = e.target.closest('button'); if (b) { tray.splice(+b.dataset.x, 1); all1(); drawSlots(); } };
$('#clear').onclick = () => { tray = []; all1(); drawSlots(); };
$('#first').oninput = e => { if (!busy) startAt1(+e.target.value); };
const all1 = () => { drawTray(); drawPads(); draw(); };
function optsDraw() { for (const b of $('#rate').children) b.classList.toggle('on', +b.dataset.r === rate); for (const b of $('#mono').children) b.classList.toggle('on', !!+b.dataset.m === mono); }
$('#opts').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; if (b.dataset.r) store.set('rate', rate = +b.dataset.r); else store.set('mono', mono = !!+b.dataset.m); optsDraw(); drawTray(); big(); };

/* ---------- the Riddim ---------- */
let dev = null, info = {}, proj = 0, slots = [], names = {}, lens = {}, padMap = {}, space = {};
const padName = n => !n ? '' : n > 999 ? 'SYNTH ' + (n - 1000) : names[n] || 'sound ' + n;
function drawDev() { const b = $('#link'); b.className = dev ? 'ok' : 'hot'; b.querySelector('b').textContent = dev ? 'RIDDIM CONNECTED' : 'CONNECT RIDDIM';
  if (PD) b.hidden = !!dev; $('#sname').textContent = dev ? 'PROJECT ' + (proj || '?') : 'RIDDIM NOT CONNECTED';
  $('#sinfo').textContent = dev ? `${slots.length} sounds${space.free != null ? ' · ' + mb(space.free) + ' free' : ''}${info.os_version ? ' · system ' + info.os_version : ''}` : 'Plug it in by USB-C and press CONNECT RIDDIM.';
  $('#mem i').style.width = dev && space.total ? 100 - space.free / space.total * 100 + '%' : 0; drawPads(); drawSlots(); drawTray(); }
function drawPads() { $('#grp').innerHTML = [0, 1, 2, 3].map(g => `<button data-g="${g}" class="${g === grp ? 'on' : ''}" aria-pressed="${g === grp}">${'ABCD'[g]}${tray.some(t => t.pad && t.pad.g === g && !t.done) ? ' •' : ''}</button>`).join('');
  $('#grid').innerHTML = KEYS.map((k, i) => { const t = at(grp, i + 1), n = padMap[grp + ':' + (i + 1)]; return `<button data-p="${i + 1}" class="${t ? 'new' : ''}${tgt === i + 1 ? ' tgt' : ''}" aria-label="Pad ${k}"><em class="${k.length > 1 ? 'w' : ''}">${k}</em><span>${html(t ? t.name : padName(n))}</span></button>`; }).join(''); }
const marked = new Set(); let lastMark = 0;
const hasSlot = n => slots.some(s => s.id === n), padLabel = k => { const [g, p] = k.split(':'); return 'ABCD'[g] + (KEYS[p - 1] === 'ENTER' ? ' ENT' : KEYS[p - 1]); };
/* all 999 slots: what is in each one now, and what is about to go in */
function drawSlots() { if ($('#slots').hidden) return; const by = new Map(slots.map(s => [s.id, s])), on = {}; for (const n of marked) if (!by.has(n) && !wanted(n)) marked.delete(n); for (const k in padMap) if (!at(+k[0], +k.slice(2))) (on[padMap[k]] ||= []).push(padLabel(k)); for (const t of tray) if (t.pad && !t.done && (t.want || t.slotOnly)) (on[t.want || t.slotOnly] ||= []).push('<b>' + padLabel(t.pad.g + ':' + t.pad.p) + '</b>');
  const inn = new Map(tray.filter(t => t.want && !t.done).map(t => [t.want, t])); let h = '';
  for (let n = 1; n < 1000; n++) { const s = by.get(n), t = inn.get(n); h += `<div class="sl${marked.has(n) ? ' on' : ''}${s ? '' : ' mt'}${t ? ' inn' : ''}" data-n="${n}"${s || t ? ' draggable="true"' : ''}><em>${n}</em><span>${t ? '<b>' + html(t.name) + '</b>' : ''}${s ? `<i>${t ? 'replaces ' : ''}${html(names[n] || '…')}</i>` : t ? '' : '<i>empty</i>'}</span>${on[n] ? '<small class="pd">' + on[n].join(' ') + '</small>' : ''}<small>${s ? lens[n] ? secs(lens[n]) : mb(s.size) : ''}</small>${s ? `<button data-a="play" title="Play on the Riddim" aria-label="Play on the Riddim">${ICON.play}</button><button data-a="save" title="Save a copy as WAV" aria-label="Save a copy as WAV">${ICON.down}</button>` : ''}</div>`; }
  const L = $('#sls'), y = L.scrollTop; L.innerHTML = h; L.scrollTop = y; headSlots(); }
const wipeable = () => [...marked].filter(n => hasSlot(n) && !wanted(n));
function headSlots() { const k = wipeable().length; $('#topads').disabled = !marked.size || busy; $('#wipe').disabled = !k || busy || !dev; $('#wipe').innerHTML = ICON.trash + (k || ''); }
const goTo = n => { const r = $('#sls').children[n - 1]; if (r) $('#sls').scrollTop = r.offsetTop - $('#sls').offsetTop; };
$('#go').oninput = e => goTo(+e.target.value);
$('#topads').onclick = () => { hold = [...marked].sort((a, b) => a - b); tab($('#tabs [data-t=pads]')); say(`Now click the pad for the first one. ${hold.length > 1 ? 'The others follow on the next pads.' : ''}`); };
const overSlot = e => { const r = e.target.closest && e.target.closest('.sl'); return r && drag && drag.recs ? r : null; }, unOver = () => ROOT.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
$('#sls').ondragover = e => { const r = overSlot(e); if (!r) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; const n = +r.dataset.n, k = drag.recs.length; if (drag.n === n) return; drag.n = n; unOver(); for (let i = n; i < n + k && i < 1000; i++) $('#sls').children[i - 1].classList.add('over'); };
$('#sls').ondrop = e => { const r = overSlot(e); if (!r) return; e.preventDefault(); lay(drag.recs, +r.dataset.n); drag = null; };
$('#grp').onclick = e => { const b = e.target.closest('button'); if (b) { grp = +b.dataset.g; tgt = 0; drawPads(); } };
$('#grid').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (hold) { const h = hold; hold = null; say(''); return addSlots(h, +b.dataset.p); } const p = +b.dataset.p, n = padMap[grp + ':' + p]; tgt = tgt === p ? 0 : p; drawPads(); const t = at(grp, p); if (t && t.rec) play(t.rec); else if (tgt && dev && !busy && n && n < 1000) dev.play(n).catch(() => {}); };
const overPad = e => e.target.closest && e.target.closest('#grid button');
$('#grid').ondragover = e => { const b = overPad(e); if (!b || !drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; unOver(); let to = { g: grp, p: +b.dataset.p };
  for (let k = (drag.slots || drag.recs).length; k-- && to && to.g === grp; to = after(to.g, to.p)) $('#grid').children[to.p - 1].classList.add('over'); };
$('#grp').ondragover = e => { const b = e.target.closest('button'); if (b && drag && +b.dataset.g !== grp) { grp = +b.dataset.g; tgt = 0; drawPads(); } };
$('#grid').ondragleave = e => { if (!$('#grid').contains(e.relatedTarget)) unOver(); };
$('#grid').ondrop = e => { const b = overPad(e); if (!b || !drag) return; e.preventDefault(); const p = +b.dataset.p; drag.slots ? addSlots(drag.slots, p) : add(drag.recs, p); drag = null; };
addEventListener('dragend', () => { drag = null; ROOT.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
$('#slots').ondragstart = e => { const n = +e.target.closest('.sl').dataset.n; if (!marked.has(n)) { marked.clear(); marked.add(n); } drag = { slots: [...marked].sort((a, b) => a - b) }; e.dataTransfer.setData('text/plain', names[n] || n); e.dataTransfer.effectAllowed = 'copy'; $('#tabs [data-t=pads]').classList.add('hot'); };
$('#tabs').onclick = e => tab(e.target.closest('button')); $('#tabs').ondragover = e => { const b = e.target.closest('button'); if (b && drag && b.dataset.t !== tabNow) tab(b); };
const both = PD ? PD.both : matchMedia('(min-width:1280px)'); let tabNow = 'pads';
function tab(b) { if (!b) return; tabNow = b.dataset.t; if (tabNow !== 'pads') hold = null; for (const x of $('#tabs').children) { x.classList.toggle('on', x === b); x.classList.remove('hot'); } panels(); }
function panels() { $('#pads').hidden = !both.matches && tabNow !== 'pads'; $('#slots').hidden = !both.matches && tabNow !== 'slots'; drawSlots(); }
both.onchange = panels;
const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), listOf = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const usage = d => d.allPads((i, n) => say(`Checking which sounds your projects use… ${i} of ${n}`));
$('#slots').onclick = async e => { const b = e.target.closest('button'), row = e.target.closest('.sl'); if (busy) return; const d = dev, n = row ? +row.dataset.n : 0, nm = names[n] || 'sound ' + n, a = b && b.dataset.a;
  if (row && !b) { if (e.shiftKey && lastMark) { for (let x = Math.min(n, lastMark); x <= Math.max(n, lastMark); x++) if (hasSlot(x) || wanted(x)) marked.add(x); } else if (hasSlot(n) || wanted(n)) { marked.has(n) ? marked.delete(n) : marked.add(n); } lastMark = n; return drawSlots(); }
  if (!a || !d) return;
  try { if (a === 'play') return await d.play(n); lock(1); headSlots();
    if (a === 'save') { say('Copying ' + nm + '…'); const m = await d.meta(n), x = await d.readFile(n); const l = document.createElement('a'); l.href = URL.createObjectURL(wavFile(x, m.samplerate || NATIVE, m.channels || 1)); l.download = String(n).padStart(3, '0') + ' ' + nm.replace(/[\/:*?"<>|\\]/g, '-') + '.wav'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 6e4); say('Saved ' + l.download); }
    if (a === 'wipe') { const go = wipeable(), set = new Set(go), all = await usage(d), hit = Object.keys(all).filter(p => Object.values(all[p]).some(x => set.has(x))), pads = hit.reduce((t, p) => t + Object.values(all[p]).filter(x => set.has(x)).length, 0);
      if (await ask(`Delete ${many(go.length, 'sound')} from the Riddim? ${pads ? `${many(pads, 'pad')} in project ${listOf(hit)} will go silent. ` : 'No pad uses them. '}This can’t be undone here.`, 'DELETE ' + go.length)) {
        const kept = await d.remove(go, k => say(`Deleting… ${k} of ${go.length}`)), k = new Set(kept); for (const x of go) if (!k.has(x)) { delete names[x]; delete lens[x]; marked.delete(x); } slots = slots.filter(s => !set.has(s.id) || k.has(s.id)); space = await d.space(); await readPads();
        say(kept.length ? `Deleted ${go.length - kept.length}. The Riddim kept ${kept.length}; they may be built in.` : 'Deleted ' + many(go.length, 'sound') + '.', kept.length); } else say(''); }
  } catch (err) { say(err.message, 1); } finally { lock(0); drawDev(); } };
function lock(b) { busy = !!b; if (PD) PD.busy(busy); }

$('#link').onclick = async () => { if (busy) return; if (dev) { return say('The Riddim is connected.'); }
  if (!navigator.requestMIDIAccess) return say('This browser can’t reach the Riddim. Use Chrome on a computer, or the MIDIWeb app on an iPad or iPhone.', 1);
  let m; try { m = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { return say('Chrome needs your OK to use MIDI devices. Click the icon left of the address, allow MIDI, then press CONNECT again.', 1); }
  if (PD) await PD.link();   // Punch Deck's own connection, which needs no second question now
  const find = map => [...map.values()].find(p => p.state !== 'disconnected' && /ep.?40|riddim/i.test(p.name || '')), i = find(m.inputs), o = find(m.outputs);
  if (!i || !o) return say('No Riddim found. Check that it’s on, and that the USB-C cable carries data, not only power.', 1);
  await connect(i, o); const was = m.onstatechange; m.onstatechange = e => { if (was) was.call(m, e); if (dev && e.port.state === 'disconnected' && (e.port.id === i.id || e.port.id === o.id)) dev.stop('The Riddim was unplugged.'); }; };
async function connect(i, o) { lock(1); say('Talking to the Riddim…'); const d = new Riddim(i, o); d.onstop = why => { if (dev === d) dev = null; drawDev(); say(why, 1); };
  try { await i.open(); await o.open(); info = await d.hello(); if (info.product && !/40/.test(info.product)) throw new Error('This is a ' + info.product + '. Sample Deck is made for the EP-40.');
    slots = (await d.sounds()).sort((a, b) => a.id - b.id); names = {}; for (const s of slots) if (s.name && !/^\d+\.pcm$/i.test(s.name)) names[s.id] = s.name; space = await d.space(); proj = await d.project(); dev = d; await readPads();
    say(info.os_version && !/^2\.5/.test(info.os_version) ? `Connected. Your Riddim runs system ${info.os_version}; this was worked out on 2.5.1. Back up with Teenage Engineering’s tool before the first send.` : 'Connected.');
    d.onevent = heardPad; } catch (e) { d.stop(e.message); say(e.message, 1); } finally { lock(0); drawDev(); } if (dev) getNames(d); }
async function readPads() { try { padMap = proj ? await dev.pads(proj) : {}; } catch (e) { if (e instanceof Stopped) throw e; padMap = {}; } }
async function getNames(d) { const first = new Set(Object.values(padMap)), todo = [...slots].sort((a, b) => first.has(b.id) - first.has(a.id)); let k = 0;
  for (const s of todo) { if (dev !== d) return; while (busy || PD && PD.playing()) await wait(200); if (dev !== d) return; if (names[s.id] && lens[s.id] || !hasSlot(s.id)) continue;
    try { const m = await d.meta(s.id); if (busy) continue; names[s.id] ||= m.name || 'sound ' + s.id; if (m.samplerate) lens[s.id] = s.size / (2 * (m.channels || 1) * m.samplerate); } catch (e) { if (e instanceof Stopped) return; names[s.id] ||= 'sound ' + s.id; } if (++k % 40 === 0) { drawPads(); drawSlots(); } }
  drawPads(); drawSlots(); }
/* a pad tapped on the Riddim becomes the chosen pad here; a project change there reloads the pads */
function heardPad(b) { if (b[0] !== 3 || busy) return; const fid = r16(b, 1), m = JSON.parse(str(b.slice(3))); if (m.active == null) return;
  if (fid === 2000) { const p = (m.active - 2000) / 1000, d = dev; if (p !== proj) { proj = p; readPads().then(drawDev).catch(() => {}); } return; }
  const base = 2000 + proj * 1000 + 200, g = (fid - base) / 100, p = m.active - fid; if ([0, 1, 2, 3].includes(g) && p >= 1 && p <= 12) { grp = g; tgt = p; drawPads(); } }

/* A pad that has a sound gets the new one, and the old sound is deleted to free its slot, unless another pad or project still uses it.
   The new sound goes to a fresh slot and onto the pad first, so the pad takes the new sound's own start and end, and a failed send leaves the old sound alone.
   Only when the Riddim is full is the old one deleted first. */
$('#send').onclick = async () => { const d = dev, todo = tray.filter(t => !t.done); if (!d || busy || !todo.length) return; lock(1); stopPlay(); drawTray(); let ok = 0, unsure = 0, gone = 0, stuck = 0, lastDraw = 0; const drop = new Set();
  try { const p = await d.project(); if (p !== proj) { proj = p; await readPads(); return say('The Riddim is on project ' + p + ' now. Check the pads, then send again.', 1); }
    await readPads(); slots = (await d.sounds()).sort((a, b) => a.id - b.id); const wants = new Set(todo.filter(t => t.want && !t.slot).map(t => t.want)), hitS = [...wants].filter(hasSlot);
    const at2 = t => t.pad.g + ':' + t.pad.p, over = todo.filter(t => t.pad && padMap[at2(t)]);
    if (over.length || hitS.length) { const mine = new Set(over.map(at2)), olds = new Set(over.map(t => padMap[at2(t)]).filter(n => n < 1000)), all = await usage(d), still = new Set(todo.map(t => t.slotOnly));
      for (const q in all) for (const k in all[q]) if (!(+q === proj && mine.has(k))) still.add(all[q][k]);
      const free = [...olds].filter(n => !still.has(n) && !wants.has(n)), keep = [...olds].filter(n => still.has(n) && !wants.has(n)).length; say('');
      const hp = []; let pads = 0; for (const q in all) { const k = Object.keys(all[q]).filter(k => wants.has(all[q][k]) && !(+q === proj && mine.has(k))).length; if (k) { hp.push(q); pads += k; } }
      const a = await ask((hitS.length ? `${many(hitS.length, 'slot')} already ${hitS.length === 1 ? 'has' : 'have'} a sound (${hitS.sort((a, b) => a - b).slice(0, 4).map(n => n + ' ' + (names[n] || '')).join(', ')}${hitS.length > 4 ? ' and more' : ''}). Replace deletes ${hitS.length === 1 ? 'it' : 'them'} and puts the new ${hitS.length === 1 ? 'sound' : 'sounds'} there. This can’t be undone here. ${pads ? `${many(pads, 'pad')} in project ${listOf(hp)} will play the new sounds. ` : ''}` : '') + (!over.length ? '' : `${many(over.length, 'pad')} in project ${proj} already ${over.length === 1 ? 'has' : 'have'} a sound. ` + (free.length ? `Replace puts in the new ${over.length === 1 ? 'sound' : 'sounds'} and deletes ${many(free.length, 'old sound')} from the Riddim. This can’t be undone here.` : 'Replace puts in the new sounds.') + (keep ? ` ${many(keep, 'old sound')} will stay, because other pads use ${keep === 1 ? 'it' : 'them'}.` : '')), 'REPLACE', free.length ? 'KEEP OLD SOUNDS' : '');
      if (!a) return; if (a === 'yes') free.forEach(n => drop.add(n)); }
    todo.forEach(t => { t.err = ''; t.p = 0; }); all1();
    space = await d.space(); const used = new Set(slots.map(s => s.id)), freed = new Set();
    const clear = async (n, must) => { if (!drop.delete(n) && !must) return; if ((await d.remove([n])).length) { if (must) throw new Error('the Riddim kept the old sound'); stuck++; return; } gone++; const s = slots.find(s => s.id === n); slots = slots.filter(s => s.id !== n); used.delete(n); freed.add(n); delete names[n]; delete lens[n]; if (space.free != null && s) space.free += s.size; };
    const empty = () => { for (let n = 1; n < 1000; n++) if (!used.has(n) && !freed.has(n) && !wants.has(n)) return n; return [...freed].find(n => !used.has(n) && !wants.has(n)) || 0; };
    const last = n => !todo.some(t => !t.done && !t.err && t.pad && padMap[at2(t)] === n);   // no pad still waiting uses it
    for (const t of todo) { const old = t.pad ? padMap[at2(t)] : 0; try {
        if (t.slotOnly) t.slot = t.slotOnly;
        else if (!t.slot) { const s = toPcm(note(t.rec, await decodeFile(await t.rec.get())), rate, mono), swap = t.want && used.has(t.want), full = () => space.free != null && s.size + 20000 > space.free;
          if (swap && space.free != null && s.size + 20000 > space.free + (slots.find(x => x.id === t.want) || { size: 0 }).size) throw new Error('no room left'); if (swap) await clear(t.want, 1);
          for (const n of [old, ...drop]) if (full() || !t.want && !empty()) await clear(n);
          if (full()) throw new Error('no room left'); const next = t.want || empty(); if (!next) throw new Error('all 999 slots are full'); const name = t.name.trim() || 'sound';
          used.add(next);   // also after a failure, so that the next sound does not run into it
          await d.upload(next, s.pcm, { rate: s.rate, channels: s.channels, name }, q => { t.p = q; if (Date.now() - lastDraw > 120) { lastDraw = Date.now(); drawTray(); } });
          t.slot = next; names[next] = name; lens[next] = s.size / (2 * s.channels * s.rate); t.frames = s.size / (2 * s.channels); slots.push({ id: next, size: s.size }); if (space.free != null) space.free -= s.size;
          if (swap) for (const k in padMap) if (padMap[k] === next && !todo.some(x => x.pad && !x.done && at2(x) === k)) { const [g, p] = k.split(':'); if (!await d.assign(proj, +g, +p, next, t.frames)) unsure++; } }
        if (t.pad) { const good = await d.assign(proj, t.pad.g, t.pad.p, t.slot, old === t.slot ? t.frames : 0); padMap[at2(t)] = t.slot; if (!good) unsure++; }
        t.done = true; t.p = 0; ok++; if (old && old !== t.slot && last(old)) await clear(old); } catch (e) { t.p = 0; if (e instanceof Stopped) { if (!t.done) t.err = 'not sent'; throw e; } t.err = e.message; }
      drawTray(); drawPads(); }
    slots = (await d.sounds()).sort((a, b) => a.id - b.id); space = await d.space(); const bad = todo.length - ok; marked.clear(); todo.forEach(t => { if (t.done) marked.add(t.slot); });
    say(bad ? `${ok} sent, ${bad} not sent. The list shows why.` : unsure ? `${ok} sent, but the Riddim didn’t confirm ${unsure} of the pads. Tap them to check.` : (ok === 1 ? 'Sent.' : `All ${ok} sent.`) + (gone ? ` ${many(gone, 'old sound')} deleted.` : '') + (stuck ? ` The Riddim kept ${many(stuck, 'old sound')}.` : ''), bad || unsure);
  } catch (e) { say(e.message, 1); } finally { lock(0); drawDev(); draw(); } };
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });

/* ---------- start ---------- */
if (!PD) { const el = document.documentElement, tone = t => { el.dataset.tone = t; store.set('tone', t); $('#tone').innerHTML = t === 'black' ? ICON.moon : ICON.sun; };
  $('#tone').onclick = () => tone(el.dataset.tone === 'black' ? 'light' : 'black'); tone(store.get('tone', 'light')); }
optsDraw(); filter(); panels(); drawDev(); big();

    return {add:addOwn, redraw(){ draw(); big(); }, quiet(){ stopPlay(); big(); }};
  }
})();
