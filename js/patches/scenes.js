/* Punch Deck · patch: RIDDIM SCENES
   Writes the song (or the beat) into a Teenage Engineering EP-40 project file as real patterns, scenes and a song list.
   You open a project file (.ppak) saved with TE's EP Sample Tool, add scenes to it, save a new file and load that with the same tool.
   Everything already in the project stays: pads, sounds, patterns and scenes. The file you opened is never changed.
   Drums go to group A and bass to group B, pad 1, on the same pads riddim.js uses. Groups C and D are left empty in the new scenes.
   The file layout is not documented by TE. It follows notes other people published after testing on an EP-40
   (RosettaGM's ep-file-formats.md); this code is our own and only touches the parts described below.
   Uses songParts() from arrange.js.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  /* ---------- EP-40 facts ---------- */
  const TICK = 24;                                            // 96 ticks a beat, so 24 a step
  const PADS = ['7','8','9','4','5','6','1','2','3','.','0','ENTER'];   // pad files p01 to p12, by the label printed on the pad
  const padNo = label => PADS.indexOf(String(label));
  const DRUM = {kick:1, snare:2, chat:3, ohat:4, perc:5, crash:6}, TOMPAD = {43:7, 47:8, 50:9};   // same pads as riddim.js
  const SCENES = 712, REC = n => 7 + (n - 1) * 6, SONGLEN = 612, MAX = 99;
  const G = ['a','b','c','d'], two = n => String(n).padStart(2, '0'), pname = (g, n) => `patterns/${g}${two(n)}`;
  const TRI3 = [0, 1/3, 2/3, 1/3];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bad = m => { throw new Error(m); };

  /* ---------- zip ---------- */
  const CRC = Array.from({length:256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; });
  const crc32 = d => { let c = ~0; for (const b of d) c = CRC[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0; };
  const pipe = async (d, s) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
  function readZip(d){                                        // every entry keeps its packed bytes, so sounds are copied across untouched
    const v = new DataView(d.buffer, d.byteOffset, d.length); let e = d.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) bad('THAT IS NOT A RIDDIM PROJECT FILE.');
    const out = []; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--){
      if (p + 46 > d.length || v.getUint32(p, true) !== 0x02014b50) bad('THAT FILE IS DAMAGED.');
      const nl = v.getUint16(p + 28, true), lo = v.getUint32(p + 42, true), size = v.getUint32(p + 20, true);
      const at = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
      if (at + size > d.length) bad('THAT FILE IS DAMAGED.');
      out.push({name:dec.decode(d.subarray(p + 46, p + 46 + nl)), flag:v.getUint16(p + 8, true) & 0x800, method:v.getUint16(p + 10, true), time:v.getUint32(p + 12, true),
        crc:v.getUint32(p + 16, true), raw:v.getUint32(p + 24, true), data:d.subarray(at, at + size)});
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  async function unpack(e){
    const d = e.method === 0 ? e.data.slice() : e.method === 8 ? await pipe(e.data, new DecompressionStream('deflate-raw')) : bad('THAT FILE IS PACKED IN A WAY THIS APP CAN\'T READ.');
    if (crc32(d) !== e.crc) bad('THAT FILE IS DAMAGED.');
    return d;
  }
  async function pack(e, d){ return Object.assign({}, e, {method:8, crc:crc32(d), raw:d.length, data:await pipe(d, new CompressionStream('deflate-raw'))}); }
  function writeZip(list){
    const parts = [], dir = []; let off = 0;
    list.forEach(e => {
      const n = enc.encode(e.name), h = new Uint8Array(30 + n.length), c = new Uint8Array(46 + n.length), a = new DataView(h.buffer), b = new DataView(c.buffer);
      const same = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, e.flag, true); v.setUint16(o + 4, e.method, true); v.setUint32(o + 6, e.time, true); v.setUint32(o + 10, e.crc, true); v.setUint32(o + 14, e.data.length, true); v.setUint32(o + 18, e.raw, true); v.setUint16(o + 22, n.length, true); };
      a.setUint32(0, 0x04034b50, true); same(a, 4); h.set(n, 30);
      b.setUint32(0, 0x02014b50, true); b.setUint16(4, 20, true); same(b, 6); b.setUint32(42, off, true); c.set(n, 46);
      parts.push(h, e.data); dir.push(c); off += h.length + e.data.length;
    });
    const end = new Uint8Array(22), v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, list.length, true); v.setUint16(10, list.length, true);
    v.setUint32(12, dir.reduce((n, c) => n + c.length, 0), true); v.setUint32(16, off, true);
    return new Blob([...parts, ...dir, end], {type:'application/octet-stream'});
  }

  /* ---------- the project archive (tar) ---------- */
  const field = (h, o, n) => dec.decode(h.subarray(o, o + n)).split('\0')[0].trim();
  const sum = h => h.reduce((s, b, i) => s + (i >= 148 && i < 156 ? 32 : b), 0);
  function readTar(d){
    const files = []; let o = 0;
    while (o + 512 <= d.length && d.subarray(o, o + 512).some(Boolean)){
      const head = d.slice(o, o + 512), size = parseInt(field(head, 124, 12) || '0', 8);
      if (parseInt(field(head, 148, 8), 8) !== sum(head) || !(size >= 0) || o + 512 + size > d.length) bad('THE PROJECT IN THAT FILE IS DAMAGED.');
      files.push({name:field(head, 0, 100).replace(/\/$/, ''), dir:head[156] === 53, head, data:d.slice(o + 512, o + 512 + size)});
      o += 512 + Math.ceil(size / 512) * 512;
    }
    return {files, tail:d.slice(o)};
  }
  function writeTar(t){
    const pad = f => Math.ceil(f.data.length / 512) * 512, out = new Uint8Array(t.files.reduce((n, f) => n + 512 + pad(f), Math.max(1024, t.tail.length)));
    let o = 0; t.files.forEach(f => { out.set(f.head, o); out.set(f.data, o + 512); o += 512 + pad(f); });
    return out;
  }
  function tarFile(name, data){                               // the same plain header the device writes
    const h = new Uint8Array(512); h.set(enc.encode(name)); h.set(enc.encode('0000644'), 100); h.set(enc.encode(data.length.toString(8)), 124); h[156] = 48;
    const s = sum(h).toString(8); h.set(enc.encode(s), 148); h[149 + s.length] = 32;
    return {name, dir:false, head:h, data};
  }

  /* ---------- Punch Deck pattern -> EP pattern files ---------- */
  const has = v => v !== null && v !== undefined;
  const late = i => S.swing === 67 ? TRI3[i % 4] : i % 2 ? S.swing / 100 * .6 : 0;     // swing and triplet feel, as the app plays them
  function drums(P){
    const ev = [];
    for (let i = 0; i < P.len; i++) TRACKS.forEach(t => {
      const v = P.d[t.id] && P.d[t.id][i]; if (!v) return;
      const pad = t.id === 'tom' ? TOMPAD[TOM_NOTES[tomLevel(P.d.tom, i)]] : DRUM[t.id];
      if (pad) ev.push({at:Math.round((i + late(i)) * TICK), pad:padNo(pad), note:60, vel:v < 1 ? 45 : 100, dur:TICK});
    });
    (P.px || []).forEach(x => ev.push({at:Math.round(x.at * TICK), pad:padNo(x.id === 'tom' ? TOMPAD[polyNote(x)] : DRUM[x.id]), note:60, vel:x.v < 1 ? 45 : 100, dur:TICK}));   // even hits between the steps (poly.js)
    return ev;
  }
  function bass(P){                                           // same notes, octave and lengths as riddim.js sends
    const B = S.bass, b = P.b, ev = []; if (!B || !b) return ev;
    const root = 28 + ((B.key - 4 + 12) % 12) + 12 * (B.oct || 0), oct = 12 * (Math.round((60 - root + 12 * (B.oct || 0)) / 12) + (store.get('wopr.riddim', {}).oct || 0));
    for (let i = 0; i < P.len; i++){
      if (!has(b.n[i])) continue;
      const at = i + late(i); let end = Math.min(P.len, at + Math.max(.25, (b.g[i] || 1) * .9));
      for (let j = i + 1; j < P.len; j++) if (has(b.n[j])){ end = Math.min(end, j + late(j) - .05); break; }
      ev.push({at:Math.round(at * TICK), pad:padNo(1), note:Math.max(0, Math.min(127, root + oct + b.n[i])), vel:b.a[i] > 0 ? 120 : b.a[i] < 0 ? 50 : 96, dur:Math.max(1, Math.round((end - at) * TICK))});
    }
    return ev;
  }
  function patternFile(bars, ev){
    const d = new Uint8Array(4 + ev.length * 8), v = new DataView(d.buffer);
    d[1] = bars; v.setUint16(2, ev.length, true);
    ev.sort((a, b) => a.at - b.at || a.pad - b.pad).forEach((e, k) => { const o = 4 + k * 8; v.setUint16(o, e.at, true); d[o + 2] = e.pad * 8; d[o + 3] = e.note; d[o + 4] = e.vel; v.setUint16(o + 5, e.dur, true); });
    return d;
  }

  /* ---------- the open project ---------- */
  let pj = null;                                              // {zip, slot, name, tar, was, added:[], notes:Set}
  const get = n => pj.tar.files.find(f => f.name === n);
  const filled = f => !!f && f.data.length > (f.data[0] === 1 && f.data[2] === 255 && f.data[3] === 255 ? 6 : 4);
  const patOf = f => { const m = /^patterns\/[abcd](\d+)$/.exec(f.name); return m && !f.dir ? +m[1] : 0; };
  const songOf = d => [...d.subarray(SONGLEN + 1, SONGLEN + 1 + Math.min(MAX, d[SONGLEN]))];
  function lastScene(){                                       // the last scene that plays anything, or that a real song list uses
    const d = get('scenes').data, song = songOf(d); let last = song.length > 1 ? Math.max(...song) : 0;
    for (let n = 1; n <= MAX; n++) if (G.some((g, k) => d[REC(n) + k] && filled(get(pname(g, d[REC(n) + k]))))) last = Math.max(last, n);
    return last;
  }
  function lastPattern(upTo){                                 // the last pattern number with notes in it, or that a scene in use points at
    const d = get('scenes').data; let last = 0;
    pj.tar.files.forEach(f => { if (patOf(f) && filled(f)) last = Math.max(last, patOf(f)); });
    for (let n = 1; n <= upTo; n++) for (let k = 0; k < 4; k++) last = Math.max(last, d[REC(n) + k]);
    return last;
  }
  function put(name, data){
    const f = tarFile(name, data), l = pj.tar.files, i = l.findIndex(x => x.name === name);
    if (i >= 0){ l[i] = f; return; }
    let at = l.findIndex(x => patOf(x) && x.name > name);
    if (at < 0) at = l.reduce((r, x, k) => patOf(x) || x.name === 'patterns' ? k + 1 : r, -1);
    l.splice(at, 0, f);
  }
  async function openFile(file){
    const zip = readZip(new Uint8Array(await file.arrayBuffer())), tars = zip.filter(e => /^\/?projects\/P\d+\.tar$/i.test(e.name));
    if (tars.length > 1) bad('THAT IS A BACKUP OF THE WHOLE RIDDIM. SAVE JUST ONE PROJECT AND OPEN THAT.');
    if (!tars.length) bad('THERE IS NO PROJECT IN THAT FILE.');
    const tar = readTar(await unpack(tars[0])), f = n => tar.files.find(x => x.name === n);
    if (!f('scenes') || f('scenes').data.length !== SCENES || !f('settings') || f('settings').data.length < 220) bad('THIS PROJECT IS LAID OUT IN A WAY THE APP DOESN\'T KNOW. NOTHING WAS CHANGED.');
    if (!f('patterns')) bad('THIS PROJECT HAS NO PATTERNS YET. RECORD ONE NOTE ON THE RIDDIM, THEN SAVE IT AGAIN.');
    const next = {zip, slot:tars[0], name:file.name.replace(/\.[^.]*$/, ''), tar, was:0, added:[], notes:new Set()};
    pj = next; pj.was = lastScene();
  }
  function warn(parts, bassOn){                               // pads the new patterns play that have no sound on them
    const empty = (g, label) => { const f = get(`pads/${g}/p${two(padNo(label) + 1)}`); return !f || !(f.data[1] | f.data[2] << 8); };
    const need = new Set(); parts.forEach(p => drums(p.P).forEach(e => need.add(PADS[e.pad])));
    const miss = [...need].filter(l => empty('a', l)).sort();
    if (miss.length) pj.notes.add(`Group A has no sound on pad ${miss.join(', ')}. Those hits will be silent until you put one there.`);
    if (!bassOn) return;
    if (empty('b', 1)){ pj.notes.add('Group B has no sound on pad 1. Put a bass sound there to hear the bass.'); return; }
    const d = get(`pads/b/p${two(padNo(1) + 1)}`).data;
    if (d[23] === 0){ d[23] = 1; d[20] = 15; pj.notes.add('Group B, pad 1 was set to play its whole sound every time. In the new file it is set to KEYS, so the bass plays notes.'); }
  }
  function add(parts){                                        // parts: [{name, pat, P, reps}]
    const d = get('scenes').data, first = lastScene() + 1, start = lastPattern(first - 1) + 1, num = {}, B = {};
    parts.forEach(p => { if (!(p.pat in num)) num[p.pat] = start + Object.keys(num).length; });
    if (first + parts.length - 1 > MAX || start + Object.keys(num).length - 1 > MAX) bad('NOT ENOUGH ROOM: A PROJECT HOLDS 99 SCENES AND 99 PATTERNS.');
    const old = songOf(d), base = old.length > 1 ? old : [], list = parts.flatMap((p, k) => Array(p.reps).fill(first + k));
    if (base.length + list.length > MAX) bad('NOT ENOUGH ROOM: A RIDDIM SONG HOLDS 99 STEPS. SHORTEN SECTIONS WITH LEN ON THE SONG TAB.');
    let bassOn = false;
    parts.forEach(p => {
      if (B[p.pat]) return; B[p.pat] = true;
      const bars = p.P.len / 16, b = bass(p.P); bassOn = bassOn || b.length > 0;
      [drums(p.P), b, [], []].forEach((ev, k) => put(pname(G[k], num[p.pat]), patternFile(bars, ev)));
    });
    parts.forEach((p, k) => {
      const n = num[p.pat]; d.set([n, n, n, n, 4, 4], REC(first + k));
      pj.added.push({scene:first + k, name:p.name, bars:p.P.len / 16, reps:p.reps, pat:n});
    });
    const song = [...base, ...list]; d.fill(0, SONGLEN, SONGLEN + 1 + MAX); d[SONGLEN] = song.length; d.set(song, SONGLEN + 1);
    const st = get('settings').data; new DataView(st.buffer, st.byteOffset).setFloat32(4, S.tempo, true); pj.tempo = S.tempo;
    warn(parts, bassOn);
  }
  async function build(){
    const zip = [];
    for (const e of pj.zip){
      if (e === pj.slot) zip.push(await pack(e, writeTar(pj.tar)));
      else if (/^\/?meta\.json$/.test(e.name)){
        let m = null; try { m = JSON.parse(dec.decode(await unpack(e))); } catch(_){}
        zip.push(m ? await pack(e, enc.encode(JSON.stringify(Object.assign(m, {generated_at:new Date().toISOString()})))) : e);
      } else zip.push(e);
    }
    return writeZip(zip);
  }

  /* ---------- screen ---------- */
  const el = id => document.getElementById(id);
  const say = t => { el('scMsg').textContent = '> ' + t; };
  const beatPart = () => ({name:GENRES[S.genre].name, pat:'beat', reps:1, P:polyOut()});   // poly.js: the whole cycle when a drum has its own timing
  const tempoOf = () => { const d = get('settings').data; return Math.round(new DataView(d.buffer, d.byteOffset).getFloat32(4, true) * 10) / 10; };
  function draw(){
    const parts = songParts(), n = parts.length;
    el('scSong').textContent = `ADD THIS SONG · ${n} SCENES`; el('scSong').disabled = !pj || !n;
    el('scBeat').disabled = !pj; el('scSave').disabled = !pj || !pj.added.length;
    el('scOpen').textContent = pj ? 'OPEN A DIFFERENT FILE' : 'OPEN PROJECT FILE'; el('scOpen').classList.toggle('on', !!pj);
    el('scInfo').textContent = pj ? `${pj.name} · ${tempoOf()} BPM · ${pj.was ? pj.was + ' SCENE' + (pj.was > 1 ? 'S' : '') + ' ALREADY IN IT' : 'NO SCENES IN IT YET'}` : '';
    el('scList').hidden = !pj || !pj.added.length;
    if (pj) el('scList').replaceChildren(...pj.added.map(a => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i');
      b.textContent = two(a.scene); s.textContent = a.name; i.textContent = `${a.bars} BAR${a.bars > 1 ? 'S' : ''}${a.reps > 1 ? ' × ' + a.reps : ''} · PATTERN ${two(a.pat)}`; li.append(b, s, i); return li;
    }));
    el('scWarn').textContent = pj ? [...pj.notes].join(' ') : '';
  }
  async function take(file){
    if (!file) return;
    try {
      if (typeof DecompressionStream === 'undefined') bad('THIS BROWSER IS TOO OLD FOR THIS. USE CHROME ON A COMPUTER.');
      await openFile(file); say('PROJECT OPEN. NOW ADD SCENES.');
    } catch(e){ say(e.message || 'THAT FILE COULD NOT BE READ.'); }
    draw();
  }
  const tryAdd = parts => {
    if (!pj) return;
    try { const n = pj.added.length; add(parts); const k = pj.added.length - n; say(k > 1 ? `ADDED ${k} SCENES. SAVE THE FILE, OR LOAD ANOTHER BEAT AND ADD MORE.` : 'ADDED 1 SCENE. SAVE THE FILE, OR LOAD ANOTHER BEAT AND ADD MORE.'); }
    catch(e){ say(e.message); }
    draw();
  };
  A.scenes = () => { el('scPanel').hidden = false; if (!pj) say('START WITH A PROJECT THAT HAS YOUR SOUNDS IN IT.'); draw(); };
  A.scClose = () => { el('scPanel').hidden = true; };
  A.scOpen = () => el('scFile').click();
  A.scSong = () => tryAdd(songParts());
  A.scBeat = () => { if (pj && polyCut()) pj.notes.add(polyCut()); tryAdd([beatPart()]); };
  A.scSave = async () => {
    try {
      const url = URL.createObjectURL(await build()), a = document.createElement('a');
      a.href = url; a.download = `${pj.name.replace(/ \+ (WOPR|PUNCH DECK)$/, '')} + PUNCH DECK.ppak`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      say('SAVED TO DOWNLOADS. LOAD IT WITH THE EP SAMPLE TOOL.');
    } catch(_){ say('THE FILE COULD NOT BE SAVED IN THIS BROWSER.'); }
  };

  on('ready', () => {
    const btn = c => `<button class="btn ${c}" data-act="scenes">RIDDIM SCENES</button>`;
    const out = document.querySelector('#outPanel');
    if (out){
      const rd = out.querySelector('[data-act="riddim"]'), html = `<div class="ogrp"><h3>SONG TO RIDDIM SCENES</h3><div class="row">${btn('')}</div><p class="note">Puts the song's sections into an EP-40 project as scenes, all at once. Needs a computer.</p></div>`;
      if (rd) rd.closest('.ogrp').insertAdjacentHTML('afterend', html); else out.insertAdjacentHTML('afterbegin', html);
    }
    const note = document.querySelector('#snote'); if (note) note.insertAdjacentHTML('afterend', btn('scgo'));
    document.body.insertAdjacentHTML('beforeend', `
      <div id="scPanel" role="dialog" aria-label="Riddim scenes" hidden><div class="scin">
        <div class="schd"><b>RIDDIM SCENES</b><button class="btn" data-act="scClose">CLOSE</button></div>
        <p id="scMsg" role="status"></p>
        <h3>1. OPEN YOUR PROJECT</h3>
        <p>In the <a href="https://teenage.engineering/apps/ep-sample-tool" target="_blank" rel="noopener">EP Sample Tool</a>, save a backup of the project that has your drums and bass sounds. Then open that file here, or drop it on this page.</p>
        <button class="btn" id="scOpen" data-act="scOpen">OPEN PROJECT FILE</button><input type="file" id="scFile" hidden><p id="scInfo"></p>
        <h3>2. ADD SCENES</h3>
        <div class="scrow"><button class="btn" id="scSong" data-act="scSong"></button><button class="btn" id="scBeat" data-act="scBeat">ADD JUST THIS BEAT · 1 SCENE</button></div>
        <ol id="scList" hidden></ol><p id="scWarn"></p>
        <h3>3. SAVE AND LOAD IT</h3>
        <button class="btn" id="scSave" data-act="scSave">SAVE PROJECT FILE</button>
        <p>Drag the new file onto an empty project in the EP Sample Tool. Loading it onto a project that is in use replaces that project.</p>
        <details><summary>ON THE RIDDIM</summary>
          <p><b>SCENES:</b> hold MAIN and press + or − to step through them.</p><p><b>WHOLE SONG:</b> hold MAIN and press PLAY.</p>
          <p><b>WON'T START?</b> Hold SHIFT and press ERASE. Type 100, press ENTER, then MAIN. That stops it waiting for this app's tempo.</p></details>
        <details><summary>WHICH PADS IT USES</summary>
          <p>Group A: 1 kick, 2 snare, 3 closed hat, 4 open hat, 5 metal, 6 crash, 7 to 9 low, mid and high tom. Group B: bass on pad 1. Groups C and D are empty in the new scenes, for your own parts.</p></details>
      </div></div>
      <style>
        #scPanel{position:fixed;inset:0;z-index:62;background:var(--bg);color:var(--fg);overflow-y:auto}#scPanel[hidden],#scPanel [hidden]{display:none!important}
        .scin{max-width:620px;margin:0 auto;padding:12px 14px 40px;display:flex;flex-direction:column;gap:10px}
        .schd{display:flex;justify-content:space-between;align-items:center;font-family:var(--f-display);font-size:26px;letter-spacing:.08em}
        #scPanel p{margin:0;font-size:15px;line-height:1.45}#scPanel a{color:var(--amber)}
        #scPanel h3{margin:10px 0 0;font-family:var(--f-display);font-weight:400;font-size:19px;letter-spacing:.12em;color:var(--amber)}
        #scPanel .btn{height:auto;flex:0 0 auto;min-height:52px;font-size:18px;line-height:1.1;padding:4px 14px;white-space:normal}#scPanel .btn:disabled{opacity:.35}
        .scrow{display:flex;gap:8px;flex-wrap:wrap}#scPanel .scrow .btn{flex:1 1 220px}
        #scPanel #scMsg{color:var(--amber);min-height:1.45em}#scPanel p:empty:not(#scMsg){display:none}
        #scPanel #scSave:not(:disabled){background:var(--fg);color:var(--bg);text-shadow:none}
        #scPanel #scWarn{border-left:3px solid var(--amber);padding-left:10px}
        #scList{list-style:none;margin:0;padding:0;border:1px solid var(--line)}#scList li{display:flex;gap:14px;align-items:baseline;padding:7px 12px;font-size:15px}#scList li+li{border-top:1px solid var(--line)}
        #scList b,#scList span{font-family:var(--f-display);font-weight:400;font-size:21px;line-height:1}#scList b{color:var(--amber)}#scList i{font-style:normal;margin-left:auto;color:var(--dim);font-size:13px}
        #scPanel summary{cursor:pointer;min-height:44px;padding-top:12px;font-family:var(--f-display);font-size:19px;letter-spacing:.06em}#scPanel details p{margin-bottom:8px}
        #scPanel.drop .scin{outline:2px dashed var(--amber);outline-offset:-6px}
        .scgo{display:none}.wide .scgo{display:flex;grid-column:1;grid-row:6;align-self:end;height:48px}
      </style>`);
    el('scFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; take(f); });
    const pn = el('scPanel');
    pn.addEventListener('dragover', e => { e.preventDefault(); pn.classList.add('drop'); });
    pn.addEventListener('dragleave', e => { if (!pn.contains(e.relatedTarget)) pn.classList.remove('drop'); });
    pn.addEventListener('drop', e => { e.preventDefault(); pn.classList.remove('drop'); take(e.dataTransfer.files[0]); });
    const g = document.querySelector('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>RIDDIM SCENES</h2><p>On the SONG and OUT tabs. Puts your song into a Teenage Engineering EP-40 project: each section becomes a scene with its drums in group A and bass in group B, and the song list plays them in order. You open a project saved with the EP Sample Tool, add scenes, save a new file and load it with the same tool. Add as many songs or single beats as you like before saving. The project keeps its sounds, patterns and scenes, and takes the tempo of the last beat you added.</p></section>');
  });
})();
