/* Punch Deck · patch: save beats to GitHub
   Keeps every saved beat in one secret gist on your own GitHub account, so clearing the browser or changing phones doesn't lose them.
   It needs a GitHub key that can only touch gists. You paste it once per browser on the OUT tab; it stays in that browser and is sent only to api.github.com.
   Merging never drops a beat: beats from both sides are kept, and a beat you delete is remembered as deleted.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  /* FILE, DESC and the wopr. names keep the app's old name on purpose: saves made before the rename are found by them */
  const API = 'https://api.github.com', FILE = 'wopr-beats-saves.json', DESC = 'WOPR Beat Machine saves';
  const KEY = 'wopr.saved', CFG = 'wopr.cloud', GONE = 'wopr.gone', MAX = 300;
  const NEWKEY = 'https://github.com/settings/personal-access-tokens/new?name=Punch+Deck&description=Saves+my+beats&gists=write';
  let cfg = Object.assign({key:'', gist:'', dirty:false}, store.get(CFG, {}));
  let busy = null, again = false, timer = 0, note = '', bad = false;
  const el = id => document.getElementById(id);
  const keep = () => store.set(CFG, cfg);
  const beats = n => n + (n === 1 ? ' BEAT' : ' BEATS');
  const okId = x => /^\d+$/.test(String(x));
  const clean = s => String(s).replace(/[<>&"'`]/g, '').slice(0, 80);

  /* a beat is only accepted from the gist if the app could really load it */
  function okBeat(it){
    try {
      const o = JSON.parse(it.data);
      return okId(it.id) && GENRES[o.genre] && [16,32,48,64,80,96,112,128].includes(o.len)
        && ['kick','snare','chat','ohat','perc'].every(t => Array.isArray(o.main[t]) && o.main[t].length === o.len);
    } catch(_){ return false; }
  }
  const tidy = it => ({id:String(it.id), name:clean(it.name || 'BEAT'), date:clean(it.date || ''), data:it.data});

  class Oops extends Error {}
  async function call(path, method = 'GET', body){
    let r;
    try {
      r = await fetch(path.startsWith('http') ? path : API + path, {method, cache:'no-store', body:body && JSON.stringify(body),
        headers:{Accept:'application/vnd.github+json', Authorization:'Bearer ' + cfg.key}});
    } catch(_){ throw new Oops('NO CONNECTION. YOUR BEATS ARE SAFE HERE AND WILL GO UP LATER.'); }
    if (r.status === 401) throw new Oops('GITHUB SAYS THIS KEY IS WRONG OR HAS EXPIRED. MAKE A NEW ONE AND PASTE IT.');
    if (r.status === 403 || r.status === 429) throw new Oops(r.headers.get('x-ratelimit-remaining') === '0' ? 'GITHUB IS BUSY. TRY AGAIN IN AN HOUR.' : 'THIS KEY CAN\'T SAVE GISTS. SET GISTS TO READ AND WRITE.');
    if (r.status === 404){ const e = new Oops('NOT FOUND ON GITHUB.'); e.gone = true; throw e; }
    if (!r.ok) throw new Oops('GITHUB ERROR ' + r.status + '. TRY AGAIN.');
    return r.json();
  }

  async function findGist(){                                  // after a wiped browser the key alone is enough to find the beats
    for (let p = 1; p <= 10; p++){
      const l = await call(`/gists?per_page=100&page=${p}`);
      const g = l.find(x => x.files && x.files[FILE]);
      if (g) return g.id;
      if (l.length < 100) return '';
    }
    return '';
  }
  async function pull(){
    if (!cfg.gist) cfg.gist = await findGist();
    if (!cfg.gist) return null;
    let g;
    try { g = await call('/gists/' + cfg.gist); }
    catch(e){ if (!e.gone) throw e; cfg.gist = await findGist(); if (!cfg.gist) return null; g = await call('/gists/' + cfg.gist); }
    const f = g.files && g.files[FILE]; if (!f) return {saves:[], gone:[]};
    let text = f.content;
    if (f.truncated){                                         // the API cuts files over 1 MB: read the whole one
      const r = await fetch(f.raw_url, {cache:'no-store'}).catch(() => null);
      if (!r || !r.ok) throw new Oops('COULD NOT READ ALL YOUR BEATS FROM GITHUB. NOTHING WAS CHANGED.');
      text = await r.text();
    }
    let o; try { o = JSON.parse(text); } catch(_){ throw new Oops('THE FILE ON GITHUB IS DAMAGED. NOTHING WAS CHANGED.'); }
    if (!o || !Array.isArray(o.saves)) throw new Oops('THE FILE ON GITHUB IS DAMAGED. NOTHING WAS CHANGED.');
    return {saves:o.saves, gone:Array.isArray(o.gone) ? o.gone.filter(okId).map(String) : []};
  }

  async function run(){
    const far = await pull();
    // read this browser's beats only now, so one saved while GitHub was answering is included
    const here = store.get(KEY, []), gone = new Set([...store.get(GONE, []).map(String), ...(far ? far.gone : [])]);
    const all = new Map();
    (far ? far.saves : []).filter(it => it && okBeat(it)).forEach(it => all.set(String(it.id), tidy(it)));
    here.forEach(it => all.set(String(it.id), it));
    gone.forEach(id => all.delete(id));
    const list = [...all.values()].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, MAX);
    const had = new Set(here.map(x => String(x.id))), fresh = list.filter(x => !had.has(String(x.id))).length;
    if (!store.set(KEY, list)) throw new Oops('THIS BROWSER IS BLOCKING STORAGE.');
    const goneList = [...gone].sort((a, b) => Number(b) - Number(a)).slice(0, 1000); store.set(GONE, goneList);
    const same = far && far.saves.length === list.length && list.every((x, i) => String(far.saves[i].id) === String(x.id)) && far.gone.length === goneList.length;
    if (!same){
      const files = {[FILE]:{content:JSON.stringify({app:'Punch Deck', kind:'saves', format:1, exported:new Date().toISOString(), saves:list, gone:goneList})}};
      if (cfg.gist) await call('/gists/' + cfg.gist, 'PATCH', {files});
      else cfg.gist = (await call('/gists', 'POST', {description:DESC, public:false, files})).id;
    }
    return {n:list.length, fresh};
  }

  function sync(){                                            // one at a time; a request during a sync runs right after it
    if (!cfg.key) return Promise.resolve();
    if (busy){ again = true; return busy; }
    say('SAVING TO GITHUB...');
    busy = run().then(r => {
      cfg.dirty = again; cfg.at = Date.now(); keep();
      say(`${beats(r.n)} SAFE ON GITHUB · ${new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'})}` + (r.fresh ? ` · ${r.fresh} NEW HERE` : ''));
      if (r.fresh || ui.tab === 'saved') renderSaved();
    }).catch(e => { cfg.dirty = true; keep(); say(e instanceof Oops ? e.message : 'SOMETHING WENT WRONG. TRY AGAIN.', true); })
      .finally(() => { busy = null; if (again){ again = false; soon(); } });
    return busy;
  }
  const soon = () => { if (!cfg.key) return; cfg.dirty = true; keep(); clearTimeout(timer); timer = setTimeout(sync, 800); };

  function say(t, isBad){ note = t; bad = !!isBad; draw(); }
  function draw(){
    if (!el('clBox')) return;
    el('clOff').hidden = !!cfg.key; el('clOn').hidden = !cfg.key;
    el('clMsg').textContent = '> ' + (note || (cfg.key ? 'CONNECTED' : 'NOT CONNECTED. BEATS ARE ONLY IN THIS BROWSER.')); el('clMsg').classList.toggle('bad', bad);
  }

  /* ---------- buttons ---------- */
  A.clKey = async () => {
    const v = el('clIn').value.trim(); el('clIn').value = '';
    if (!/^(github_pat_|ghp_)\w{20,}$/.test(v)) return say('THAT DOESN\'T LOOK LIKE A GITHUB KEY. IT STARTS WITH github_pat_', true);
    cfg = {key:v, gist:'', dirty:true}; await sync();
    if (bad && /KEY/.test(note)){ cfg.key = ''; keep(); draw(); }          // a key GitHub refuses is not kept
  };
  A.clSync = () => sync();
  A.clOut = () => { clearTimeout(timer); again = false; cfg = {key:'', gist:'', dirty:false}; keep(); say('KEY REMOVED FROM THIS BROWSER. YOUR BEATS ARE STILL HERE AND ON GITHUB.'); };

  const _save = A.save, _del = A.del;
  A.save = function(){ _save.apply(this, arguments); soon(); };
  A.del = function(v){
    const n = store.get(KEY, []).length; _del.apply(this, arguments);
    if (store.get(KEY, []).length < n){ store.set(GONE, [String(v), ...store.get(GONE, [])].slice(0, 1000)); soon(); }
  };

  on('ready', () => {
    const out = document.querySelector('#outPanel'); if (!out) return;
    const at = out.querySelector('[data-act="save"]'), grp = at && at.closest('.ogrp');
    (grp || out.lastElementChild).insertAdjacentHTML('afterend', `<div class="ogrp" id="clBox"><h3>KEEP BEATS ON GITHUB</h3>
      <p id="clMsg" role="status"></p>
      <div id="clOff"><p class="note">1. Tap <a href="${NEWKEY}" target="_blank" rel="noopener">MAKE A KEY</a> and sign in to GitHub. Set Gists to "Read and write", leave everything else alone, and press Generate token.<br>2. Copy the key, paste it here and press CONNECT. Keep a copy in your password manager.</p>
        <div class="row"><input id="clIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_..." aria-label="GitHub key"><button class="btn" data-act="clKey">CONNECT</button></div></div>
      <div id="clOn"><div class="row"><button class="btn" data-act="clSync">SYNC NOW</button><button class="btn" data-act="clOut">REMOVE KEY</button></div>
        <p class="note">Every SAVE and DELETE goes to GitHub by itself. Open the app anywhere with a key to get the same beats.</p></div>
      </div><style>#clBox [hidden]{display:none!important}#clBox a{color:var(--amber)}#clMsg{margin:0 0 8px;font-size:14px;line-height:1.4;overflow-wrap:anywhere}#clMsg.bad{color:var(--amber)}
        #clIn{flex:2 1 0;min-width:0;min-height:44px;background:var(--panel);color:var(--fg);border:1px solid var(--line);font:inherit;font-size:16px;padding:0 10px}</style>`);
    document.querySelector('#loadFile')?.addEventListener('change', () => setTimeout(soon, 1500));
    draw(); if (cfg.key) sync();
    addEventListener('online', () => cfg.dirty && sync());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && cfg.key && Date.now() - (cfg.at || 0) > 60000) sync(); });
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch(_){}   // ask the browser not to clear this site
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>KEEP BEATS ON GITHUB</h2><p>On the OUT tab. Paste a GitHub key once and every saved beat is also kept in a secret gist on your GitHub account. If the browser is wiped, paste a key again and the beats come back. A secret gist is unlisted, but anyone given its link can open it.</p></section>');
  });
})();
