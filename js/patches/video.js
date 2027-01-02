/* Punch Deck · patch: VIDEO (Lost and Found inside Punch Deck)
   Watch a video, mark every part worth sampling, and get each part as a WAV.
   - The video comes from a file on this device, or from an Internet Archive link. The Archive lets a web page play its files but
     not read their sound (its file servers send no CORS header; only archive.org/metadata does). So a link can be watched and
     marked right away, and the sound is read once the downloaded file is opened with OPEN DOWNLOAD. The marks stay.
   - Sound is read in pieces with Mediabunny (js/lib/mediabunny.js, loaded on first use), so a long film never has to fit in memory.
     Browsers without WebCodecs AudioDecoder (iOS before 26) get each piece repacked as a small file and decoded by decodeAudioData.
   - Marks are kept per video in localStorage (punchdeck.video).
   - Ways in: PunchVideo.open(). Way out: PunchSamples.add(files, folder) and PunchSamples.show(), if that page is there.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const KEY = 'punchdeck.video', PPS = 200, PIECE = 20, MINLEN = .02, MAXPEND = 2;
  const ICX = {
    open:'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />',
    pause:'<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    down:'<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />'
  };
  const ico = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICX[n] || IC[n]}</svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const clock = (t, d = 1) => { t = Math.max(0, t); const k = 10 ** d, r = Math.round(t * k) / k, h = Math.floor(r / 3600), m = Math.floor(r / 60) % 60, s = (r % 60).toFixed(d).padStart(d ? d + 3 : 2, '0'); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + s; };
  const mb = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
  const clean = s => String(s).replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const touch = matchMedia('(pointer:coarse)');
  let V, M = null, clips = [], sel = 0, pend = null, busy = false, seq = 0, msgT, share = null, until = null;
  /* M: {key, title, dur, blob, url, sound, peaks, upto, ia} · sound: {rate, ch, read(a, b)} */

  const say = (t, keep) => { const e = $('#vdMsg'); e.textContent = '> ' + t; clearTimeout(msgT); if (!keep) msgT = setTimeout(hint, 7000); };
  const hint = () => { const e = $('#vdMsg'); if (!e) return; e.textContent = '> ' + (!M ? 'OPEN A VIDEO OR PASTE AN ARCHIVE LINK' : pend !== null ? 'IN AT ' + clock(pend) + ' · PRESS OUT WHERE IT ENDS' : !clips.length ? 'PLAY, PRESS IN WHERE A SOUND STARTS, OUT WHERE IT ENDS' : !M.blob ? 'MARKS ARE KEPT · NOW GET THE SOUND' : clips.length + (clips.length > 1 ? ' CLIPS' : ' CLIP') + ' READY'); };

  /* ---------- marks, kept per video ---------- */
  const book = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch(_){ return {}; } };
  function keep(){
    if (!M) return; share = null;
    const b = book(); delete b[M.key]; if (clips.length) b[M.key] = {t:M.title, c:clips.map(c => [c.name, +c.a.toFixed(4), +c.b.toFixed(4)])};
    const k = Object.keys(b); while (k.length > 40) delete b[k.shift()];
    try { localStorage.setItem(KEY, JSON.stringify(b)); } catch(_){}
  }
  const recall = key => (((book()[key] || {}).c) || []).map(([name, a, b]) => ({id:++seq, name, a, b}));
  function nextName(){ let n = clips.length + 1; const has = s => clips.some(c => c.name === s); let s; do s = M.title + ' ' + String(n++).padStart(2, '0'); while (has(s)); return s; }

  /* ---------- reading the sound ---------- */
  let lib = null;
  const loadLib = () => lib = lib || new Promise((ok, no) => { if (window.MediaBunny) return ok(MediaBunny); const s = document.createElement('script'); s.src = 'js/lib/mediabunny.js?v=' + PATCH_V; s.onload = () => ok(MediaBunny); s.onerror = () => { lib = null; no(new Error('lib')); }; document.body.appendChild(s); });
  /* puts pieces of sound that carry their own times into one stretch from a to b */
  function stretch(a, b, rate, ch){
    const n = Math.max(1, Math.round((b - a) * rate)), out = Array.from({length:ch}, () => new Float32Array(n));
    return {out, put(buf, at){
      let o = Math.round((at - a) * rate), from = 0, len = buf.length; if (o < 0){ from = -o; len += o; o = 0; } len = Math.min(len, n - o); if (len <= 0) return;
      for (let c = 0; c < ch; c++) out[c].set(buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)).subarray(from, from + len), o);
    }};
  }
  async function openSound(blob){
    const L = await loadLib(), input = new L.Input({source:new L.BlobSource(blob), formats:[L.MP4, L.QTFF, L.MATROSKA, L.WEBM, L.MP3, L.OGG, L.WAVE, L.ADTS, L.FLAC]});
    let track; try { track = await input.getPrimaryAudioTrack(); } catch(_){ throw new Error('format'); }
    if (!track) throw new Error('silent');
    const rate = await track.getSampleRate(), ch = Math.min(2, await track.getNumberOfChannels()), codec = await track.getCodec();
    if (!codec) throw new Error('format');
    const dur = await input.computeDuration([track]).catch(() => 0), snd = {rate, ch, dur, codec};
    if (await track.canDecode()){
      const sink = new L.AudioBufferSink(track);
      snd.way = 'direct';
      snd.read = async (a, b) => { const s = stretch(a, b, rate, ch); for await (const w of sink.buffers(Math.max(0, a - .2), b)) s.put(w.buffer, w.timestamp); return s.out; };   // the .2 s before lets the decoder settle
      return snd;
    }
    const F = {aac:L.AdtsOutputFormat, mp3:L.Mp3OutputFormat, opus:L.OggOutputFormat, vorbis:L.OggOutputFormat, flac:L.FlacOutputFormat}[codec] || L.Mp4OutputFormat;
    const packs = new L.EncodedPacketSink(track), cfg = await track.getDecoderConfig();
    snd.way = 'repack';
    snd.read = async (a, b) => {
      const s = stretch(a, b, rate, ch), first = await packs.getPacket(Math.max(0, a - .2)) || await packs.getFirstPacket(); if (!first) return s.out;
      const out = new L.Output({format:new F(codec === 'mp3' ? {xingHeader:false} : {}), target:new L.BufferTarget()}), src = new L.EncodedAudioPacketSource(codec); out.addAudioTrack(src); await out.start();
      let len = 0, meta = {decoderConfig:cfg};
      for await (const p of packs.packets(first)){ if (p.timestamp >= b + .1) break; await src.add(p.clone({timestamp:Math.max(0, p.timestamp - first.timestamp)}), meta); meta = undefined; len = p.timestamp - first.timestamp + p.duration; }
      await out.finalize();
      const buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(out.target.buffer);
      const cut = Math.min(.1, Math.max(0, len - buf.duration));   // some decoders drop their start-up samples; put the sound back where it was
      s.put(buf, first.timestamp + cut); return s.out;
    };
    await snd.read(0, Math.min(1, dur || 1));                       // fails here, not at the first clip, if this browser can't
    return snd;
  }
  /* the waveform of the whole video, made in the background */
  async function scan(m){
    m.peaks = new Uint8Array(Math.ceil(m.dur * PPS) + 1); m.upto = 0; let t = performance.now();
    for (let a = 0; a < m.dur && M === m; a += PIECE){
      const b = Math.min(m.dur, a + PIECE); let x; try { x = await m.sound.read(a, b); } catch(_){ m.upto = b; continue; }
      const st = m.sound.rate / PPS, at = Math.round(a * PPS), n = Math.ceil((b - a) * PPS);
      for (let i = 0; i < n; i++){ let p = 0; for (const c of x) for (let k = Math.floor(i * st), e = Math.min(c.length, Math.floor((i + 1) * st)); k < e; k += 2){ const v = Math.abs(c[k]); if (v > p) p = v; } if (at + i < m.peaks.length) m.peaks[at + i] = Math.min(255, Math.sqrt(p) * 255); }
      m.upto = b; if (performance.now() - t > 150){ t = performance.now(); over = null; paint(); await new Promise(r => setTimeout(r)); }
    }
    if (M === m){ over = null; paint(); }
  }

  /* ---------- opening ---------- */
  function start(m, src){
    if (M && M.url) URL.revokeObjectURL(M.url);
    V.pause(); M = m; M.dur = 0; pend = null; until = null; over = null; clips = recall(m.key); sel = clips.length ? clips[0].id : 0;
    V.src = src; V.load(); draw();
  }
  async function attach(blob){
    const m = M; say('READING THE SOUND…', true);
    try { const s = await openSound(blob); if (M !== m) return; m.blob = blob; m.sound = s; m.dur = m.dur || s.dur; }
    catch(e){ if (M !== m) return; draw(); return say(e.message === 'silent' ? 'THIS FILE HAS NO SOUND' : e.message === 'lib' ? 'COULD NOT LOAD THE SOUND READER · CHECK THE CONNECTION' : 'THIS BROWSER CAN’T READ THE SOUND OF THIS FILE · TRY AN MP4 VERSION', true); }
    draw(); hint(); if (m.ia && m.dur && Math.abs(m.sound.dur - m.dur) > 2) say('THIS FILE IS ' + clock(m.sound.dur, 0) + ' LONG, THE VIDEO ' + clock(m.dur, 0) + ' · IS IT THE SAME ONE?', true);
    scan(m);
  }
  function openFile(f){
    if (!f) return;
    const url = URL.createObjectURL(f);
    start({key:'f:' + f.name + '|' + f.size, title:clean(f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ')) || 'Video', url, name:f.name}, url); attach(f);
  }
  const ARC = 'https://archive.org/', PLAY = /\.(mp4|m4v|webm|ogv|mp3|m4a|ogg|flac|wav)$/i, PIC = /\.(mp4|m4v|webm|ogv)$/i;
  const arcLink = (id, n) => ARC + 'download/' + encodeURIComponent(id) + '/' + n.split('/').map(encodeURIComponent).join('/');
  async function openLink(txt){
    txt = txt.trim(); if (!txt) return;
    let id = '', file = ''; const m = txt.match(/archive\.org\/(?:details|download|embed|metadata|stream)\/([^/?#\s]+)(?:\/([^?#\s]+))?/i);
    if (m){ id = m[1]; try { file = decodeURIComponent(m[2] || ''); } catch(_){} } else if (/^[\w.-]{3,}$/.test(txt) && !/\.(com|org|net)$/i.test(txt)) id = txt;
    if (!id) return say(/youtu/i.test(txt) ? 'YOUTUBE WON’T WORK HERE · USE AN ARCHIVE.ORG LINK OR A FILE' : 'THAT IS NOT AN ARCHIVE.ORG LINK', true);
    say('LOOKING IT UP…', true); let d;
    try { d = await (await fetch(ARC + 'metadata/' + encodeURIComponent(id))).json(); } catch(_){ return say('CAN’T REACH THE INTERNET ARCHIVE · TRY AGAIN', true); }
    const all = ((d && d.files) || []).filter(f => PLAY.test(f.name) && f.private !== 'true'); if (!all.length) return say(d && d.files ? 'NOTHING IN THERE THAT A BROWSER CAN PLAY' : 'NO SUCH ITEM ON THE ARCHIVE', true);
    /* versions of one recording share their original; each group is one choice */
    const g = new Map(); for (const f of all){ const k = f.source === 'derivative' && typeof f.original === 'string' ? f.original : f.name; (g.get(k) || g.set(k, []).get(k)).push(f); }
    const rank = f => (PIC.test(f.name) ? 0 : 10) + (/\.mp4$/i.test(f.name) ? 0 : /\.(m4v|webm)$/i.test(f.name) ? 1 : 2) + (f.source === 'derivative' ? 0 : .5);
    const title = clean([].concat((d.metadata && d.metadata.title) || id)[0]);
    let parts = [...g].map(([k, fs]) => { fs.sort((a, b) => rank(a) - rank(b)); const v = fs[0], mp3 = fs.find(f => /\.mp3$/i.test(f.name)); return {name:k, v, get:[mp3, v].filter((f, i, l) => f && l.indexOf(f) === i), pic:PIC.test(v.name)}; });
    if (parts.some(p => p.pic)) parts = parts.filter(p => p.pic);
    parts.sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric:true}));
    const ia = {id, title, parts}; loadPart(ia, Math.max(0, file ? parts.findIndex(p => p.name === file || p.v.name === file || p.get.some(f => f.name === file)) : 0));
  }
  function loadPart(ia, i){
    const p = ia.parts[i]; say('LOADING…', true);
    start({key:'ia:' + ia.id + '/' + p.name, title:ia.parts.length > 1 ? clean((p.v.title && [].concat(p.v.title)[0]) || p.name.replace(/^.*\//, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ')) : ia.title, ia, part:i}, arcLink(ia.id, p.v.name));
  }

  /* ---------- marking ---------- */
  const now = () => V.currentTime || 0;
  function seek(t){ if (!M || !M.dur) return; until = null; stopTry(); V.currentTime = Math.max(0, Math.min(M.dur - .01, t)); paint(); }
  function add(a, b){ const c = {id:++seq, name:nextName(), a:Math.max(0, a), b:Math.min(M.dur, b)}; clips.push(c); clips.sort((x, y) => x.a - y.a); sel = c.id; keep(); draw(); hint(); }
  A.vdin = () => { if (!M || !M.dur) return hint(); pend = now(); draw(); hint(); };
  A.vdout = () => {
    if (!M || !M.dur) return hint(); const t = now(), a = pend !== null ? pend : Math.max(0, t - MAXPEND);
    if (t - a < MINLEN){ say('OUT HAS TO COME AFTER IN'); return; } pend = null; add(a, t);
  };
  const cur = () => clips.find(c => c.id === sel);
  function trim(c, side, t){ if (side === 'a') c.a = Math.max(0, Math.min(c.b - MINLEN, t)); else c.b = Math.min(M.dur, Math.max(c.a + MINLEN, t)); }
  A.vdnud = v => { const c = cur(); if (!c) return; const [s, d] = v.split(','); trim(c, s, c[s] + +d); keep(); drawList(); paint(); tryIt(c, s === 'b' ? Math.max(c.a, c.b - .6) : c.a); };
  A.vddel = v => { clips = clips.filter(c => c.id !== +v); if (sel === +v) sel = 0; keep(); draw(); hint(); };
  A.vdplay = () => { if (!M || !M.dur) return hint(); until = null; stopTry(); if (V.paused) V.play().catch(() => {}); else V.pause(); };
  A.vdskip = v => seek(now() + +v);
  A.vdpick = v => { if (sel !== +v){ sel = +v; drawList(); paint(); } };

  /* ---------- listening to a clip: the exact sound if it can be read, the video otherwise ---------- */
  let ac = null, node = null, tryAt = null, tryNo = 0;
  function stopTry(){ tryNo++; if (node){ node.onended = null; try { node.stop(); } catch(_){} node = null; } tryAt = null; }
  function pcm(c, x){ const n = x[0].length, f = Math.min(n >> 1, Math.round(M.sound.rate * .002)); for (const y of x) for (let i = 0; i < f; i++){ y[i] *= i / f; y[n - 1 - i] *= i / f; } return x; }   // 2 ms at each end, so a cut never clicks
  async function tryIt(c, from = c.a){
    stopTry(); V.pause(); const me = tryNo;
    if (!M.sound){ V.currentTime = from; until = c.b; V.play().catch(() => {}); return; }
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    let x; try { x = pcm(c, await M.sound.read(from, c.b)); } catch(_){ say('THIS PART COULD NOT BE READ'); return; }
    if (me !== tryNo) return;
    const b = ac.createBuffer(x.length, x[0].length, M.sound.rate); x.forEach((y, i) => b.copyToChannel(y, i));
    node = ac.createBufferSource(); node.buffer = b; node.connect(ac.destination); node.onended = () => { node = null; tryAt = null; drawList(); paint(); }; node.start(); tryAt = {t:ac.currentTime, a:from, id:c.id}; drawList(); tick();
  }
  A.vdtry = v => { const c = clips.find(k => k.id === +v); if (!c) return; sel = c.id; if (tryAt && tryAt.id === c.id){ stopTry(); drawList(); paint(); return; } drawList(); paint(); tryIt(c); };

  /* ---------- clips out ---------- */
  function wav(x, rate){
    const ch = x.length, n = x[0].length, v = new DataView(new ArrayBuffer(44 + n * ch * 2)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    t(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, rate, true); v.setUint32(28, rate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * ch * 2, true);
    for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(x[c][i] * 32767))), true);
    return v.buffer;
  }
  async function files(){
    const used = new Set(), out = [];
    for (const c of clips){
      say('MAKING CLIP ' + (out.length + 1) + ' OF ' + clips.length + '…', true);
      let n = clean(c.name) || 'Clip', k = 2, s = n; while (used.has(s.toLowerCase())) s = n + ' ' + k++; used.add(s.toLowerCase());
      out.push(new File([wav(pcm(c, await M.sound.read(c.a, c.b)), M.sound.rate)], s + '.wav', {type:'audio/wav'}));
    }
    return out;
  }
  /* a plain zip without compression */
  async function zip(list){
    const T = new Uint32Array(256).map((_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; }), enc = new TextEncoder(), body = [], dir = []; let at = 0, dl = 0;
    for (const f of list){
      const d = new Uint8Array(await f.arrayBuffer()), n = enc.encode(f.name); let c = -1; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ c >>> 8; c = ~c >>> 0;
      const h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true);
      for (const [v, o] of [[h, 4], [e, 6]]){ v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); }
      e.setUint32(42, at, true); body.push(h, n, d); dir.push(e, n); at += 30 + n.length + d.length; dl += 46 + n.length;
    }
    const z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, list.length, true); z.setUint16(10, list.length, true); z.setUint32(12, dl, true); z.setUint32(16, at, true);
    return new Blob([...body, ...dir, z], {type:'application/zip'});
  }
  function download(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  async function work(fn){ if (busy || !clips.length || !M.sound) return; busy = true; stopTry(); V.pause(); drawOut(); try { await fn(); } catch(e){ console.error('[video]', e); say('THE CLIPS COULD NOT BE MADE · TRY AGAIN', true); } busy = false; drawOut(); }
  const canShare = () => { try { return touch.matches && navigator.canShare && navigator.canShare({files:[new File(['x'], 'x.wav', {type:'audio/wav'})]}); } catch(_){ return false; } };
  A.vdsave = () => work(async () => {
    if (canShare()){                                          // iPhone and iPad: the share sheet, which offers Files, AudioShare and so on
      const list = share || await files(); share = null;
      try { await navigator.share({files:list}); hint(); } catch(e){ if (e.name === 'NotAllowedError'){ share = list; say('READY · TAP SHARE WAVS ONCE MORE', true); } else if (e.name === 'AbortError') hint(); else throw e; }
      return;
    }
    const list = await files(); if (list.length === 1) download(list[0], list[0].name); else download(await zip(list), M.title + ' clips.zip');
    say(list.length === 1 ? 'SAVED 1 WAV' : 'SAVED ' + list.length + ' WAVS IN ONE ZIP');
  });
  A.vdsend = () => work(async () => { const list = await files(); await PunchSamples.add(list, M.title); hint(); PunchSamples.show(); });
  A.vdopen = () => $('#vdFile').click();
  A.vdhave = () => $('#vdHave').click();
  A.vdlink = () => { const i = $('#vdUrl'); i.blur(); openLink(i.value); };

  /* ---------- pictures ---------- */
  let over = null, view = [0, 8];
  const fit = c => { const d = devicePixelRatio || 1, w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h){ c.width = w; c.height = h; return true; } return false; };
  const top = (a, b) => { let m = 0; for (let i = Math.max(0, Math.floor(a * PPS)), e = Math.min(M.peaks.length, Math.max(i + 1, Math.ceil(b * PPS))); i < e; i++) if (M.peaks[i] > m) m = M.peaks[i]; return (m / 255) ** 2; };
  function bars(x, w, h, a, b, col, step){ x.fillStyle = col; for (let p = 0; p < w; p += step){ const v = Math.max(1.5, top(a + (b - a) * p / w, a + (b - a) * (p + step) / w) * h * .92); x.fillRect(p, (h - v) / 2, Math.max(1, step * .7), v); } }
  const head = () => tryAt ? tryAt.a + ac.currentTime - tryAt.t : now();
  function paint(){
    const A1 = $('#vdAll'), Z = $('#vdZoom'); if (!A1 || !A1.clientWidth) return; const d = devicePixelRatio || 1, t = head();
    $('#vdNow').textContent = clock(t); $('#vdDur').textContent = M && M.dur ? '/ ' + clock(M.dur, 0) : '';
    const re = fit(A1); fit(Z); const x = A1.getContext('2d'), z = Z.getContext('2d'), W = A1.width, H = A1.height; x.clearRect(0, 0, W, H); z.clearRect(0, 0, Z.width, Z.height);
    if (!M || !M.dur) return;
    if (M.peaks){ if (!over || re){ over = document.createElement('canvas'); over.width = W; over.height = H; bars(over.getContext('2d'), W, H, 0, M.dur, '#77777d', Math.max(1, Math.round(2 * d))); } x.drawImage(over, 0, 0); }
    else { x.fillStyle = '#3a3a3f'; x.fillRect(0, H / 2 - d, W, 2 * d); }
    for (const c of clips){ x.fillStyle = c.id === sel ? '#ff5a1c' : 'rgba(255,179,26,.75)'; x.fillRect(c.a / M.dur * W, H - 5 * d, Math.max(3 * d, (c.b - c.a) / M.dur * W), 5 * d); }
    x.fillStyle = '#fff'; x.fillRect(Math.round(t / M.dur * W), 0, Math.max(1, 1.5 * d), H);
    /* close up: around the chosen clip while it is being trimmed, around the playhead while the video plays */
    const c = cur(); if (!drag) { if (c && (V.paused || until !== null) && pend === null && t >= c.a - .01 - (c.b - c.a) && t <= c.b + (c.b - c.a) + .01){ const p = Math.max(.25, (c.b - c.a) * .3); view = [c.a - p, c.b + p]; } else view = [t - 5, t + 3]; }
    const w = Z.width, h = Z.height, X = s => (s - view[0]) / (view[1] - view[0]) * w;
    for (const k of clips) if (k.b > view[0] && k.a < view[1]){ z.fillStyle = k.id === sel ? 'rgba(255,90,28,.28)' : 'rgba(255,179,26,.16)'; z.fillRect(X(k.a), 0, X(k.b) - X(k.a), h); }
    if (pend !== null){ z.fillStyle = 'rgba(255,90,28,.28)'; z.fillRect(X(pend), 0, Math.max(d, X(t) - X(pend)), h); }
    if (M.peaks) bars(z, w, h, view[0], view[1], '#f4f2ee', Math.max(1, Math.round(2 * d)));
    if (c){ z.fillStyle = '#ff5a1c'; for (const [s, q] of [[c.a, 0], [c.b, 1]]){ const p = X(s); z.fillRect(p - d, 0, 2 * d, h); z.fillRect(q ? p - 9 * d : p, h / 2 - 11 * d, 9 * d, 22 * d); } }
    z.fillStyle = '#fff'; z.fillRect(X(t) - d / 2, 0, Math.max(1, 1.5 * d), h);
  }
  let ticking = false;
  function tick(){ if (ticking) return; ticking = true; const f = () => { if (until !== null && now() >= until){ V.pause(); until = null; } paint(); if (!V.paused || tryAt) requestAnimationFrame(f); else ticking = false; }; requestAnimationFrame(f); }

  let drag = null;
  function pointers(){
    const A1 = $('#vdAll'), Z = $('#vdZoom'), at = (e, c) => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
    A1.onpointerdown = e => { if (!M) return; A1.setPointerCapture(e.pointerId); seek(at(e, A1) * M.dur); A1.onpointermove = k => seek(at(k, A1) * M.dur); };
    A1.onpointerup = A1.onpointercancel = () => { A1.onpointermove = null; };
    Z.onpointerdown = e => { if (!M || !M.dur) return; const r = Z.getBoundingClientRect(), T = k => view[0] + at(k, Z) * (view[1] - view[0]), near = (e.pointerType === 'mouse' ? 10 : 24) * (view[1] - view[0]) / r.width, t = T(e), c = cur();
      const da = c ? Math.abs(t - c.a) : 9e9, db = c ? Math.abs(t - c.b) : 9e9; Z.setPointerCapture(e.pointerId);
      if (c && Math.min(da, db) < near){ stopTry(); V.pause(); until = null; drag = {c, s:da < db || (da === db && t < c.a) ? 'a' : 'b'}; Z.onpointermove = k => { trim(drag.c, drag.s, T(k)); paint(); drawList(true); }; }
      else { const k = clips.find(k => t >= k.a && t <= k.b); if (k && k.id !== sel){ sel = k.id; drawList(); } seek(t); } };
    Z.onpointerup = Z.onpointercancel = () => { Z.onpointermove = null; if (drag){ const g = drag; drag = null; keep(); drawList(); paint(); tryIt(g.c, g.s === 'b' ? Math.max(g.c.a, g.c.b - .6) : g.c.a); } };
  }

  /* ---------- the page ---------- */
  function drawList(light){
    if (light){ const c = cur(), e = c && $(`#vdList [data-id="${c.id}"] .vdt`); if (e) e.textContent = clock(c.a, 2) + ' · ' + (c.b - c.a).toFixed(2) + ' S'; return; }
    const box = $('#vdList'); if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    const nud = (s, d, t) => `<button class="btn" data-act="vdnud" data-v="${s},${d}" aria-label="${s === 'a' ? 'Start' : 'End'} ${t}">${ico(d < 0 ? 'minus' : 'plus')}</button>`;
    box.innerHTML = clips.length ? clips.map(c => `<div class="vdc${c.id === sel ? ' on' : ''}" data-act="vdpick" data-v="${c.id}" data-id="${c.id}">
        <button class="btn vdp" data-act="vdtry" data-v="${c.id}" aria-label="Hear ${esc(c.name)}">${ico(tryAt && tryAt.id === c.id ? 'stop' : 'play')}</button>
        <div class="vdn"><input value="${esc(c.name)}" aria-label="Name of this clip" maxlength="80" autocomplete="off" spellcheck="false"><span class="vdt">${clock(c.a, 2)} · ${(c.b - c.a).toFixed(2)} S</span></div>
        <button class="btn vdx" data-act="vddel" data-v="${c.id}" aria-label="Delete ${esc(c.name)}">${ico('trash')}</button>
        ${c.id === sel ? `<div class="vdnud"><span>START</span>${nud('a', -.02, 'earlier')}${nud('a', .02, 'later')}<i></i><span>END</span>${nud('b', -.02, 'earlier')}${nud('b', .02, 'later')}</div>` : ''}</div>`).join('')
      : `<p class="note">${M ? 'No clips yet. Press IN where a sound starts and OUT where it ends. OUT on its own takes the last 2 seconds.' : 'Your clips will be listed here.'}</p>`;
  }
  function drawOut(){
    const n = clips.length, ok = !!(M && M.sound) && n && !busy, s = window.PunchSamples && PunchSamples.add;
    $('#vdOut').innerHTML = `${s ? `<button class="big" data-act="vdsend" ${ok ? '' : 'disabled'}>${n > 1 ? n + ' CLIPS' : 'CLIP'} TO SAMPLES</button>` : ''}<button class="${s ? 'btn' : 'big'}" data-act="vdsave" ${ok ? '' : 'disabled'}>${ico('down')} ${canShare() ? 'SHARE' : 'SAVE'} WAV${n === 1 ? '' : 'S'}</button>`;
  }
  function draw(){
    const ia = M && M.ia, p = ia && ia.parts[M.part];
    $('#vdPart').hidden = !(ia && ia.parts.length > 1);
    if (ia && ia.parts.length > 1) $('#vdPart').innerHTML = ia.parts.map((q, i) => `<option value="${i}"${i === M.part ? ' selected' : ''}>${esc(q.name.replace(/\.[^.]+$/, ''))}</option>`).join('');
    $('#vdGet').hidden = !(ia && !M.sound);
    if (ia && !M.sound) $('#vdGet').innerHTML = `<b>GET THE SOUND</b><p>The Archive lets this page play the video, not copy its sound. Mark as much as you like, then download one file and open it here. Your marks stay.</p><div class="row">${p.get.map(f => `<a class="btn" href="${esc(arcLink(ia.id, f.name))}" target="_blank" rel="noopener" download>${ico('down')} ${/\.mp3$/i.test(f.name) ? 'SOUND ONLY' : p.pic ? 'VIDEO' : 'FILE'} ${+f.size ? mb(+f.size) : ''}</a>`).join('')}<button class="btn" data-act="vdhave">${ico('open')} OPEN DOWNLOAD</button></div><p>${touch.matches ? 'Hold the button and choose Download Linked File.' : 'If it plays instead of downloading, right-click the button and choose Save link as.'}</p>`;
    $('#vdIn').classList.toggle('on', pend !== null); $('#tab-video').classList.toggle('has', !!M);
    drawList(); drawOut(); paint();
  }
  window.PunchVideo = {open(){ A.tab('video'); }, get clips(){ return clips; }, get media(){ return M; }};

  on('render', () => {
    const t = $('#tab-video'); if (!t) return; const was = t.hidden; t.hidden = ui.tab !== 'video';
    if (t.hidden){ if (!was && V){ V.pause(); stopTry(); } return; }
    const n = $(`.navtabs [data-v="${ui.wide ? 'samples' : 'saved'}"]`); if (n) n.classList.add('on');   // it belongs to SAMPLES, which a phone keeps under OUT
    if (was) draw();
  });
  const SKIP = [['-5', '−5 S'], ['-0.04', ico('prev')], ['0.04', ico('next')], ['5', '+5 S']];
  document.querySelector('#tab-perform').insertAdjacentHTML('afterend', `
    <section id="tab-video" class="tab" hidden>
      <p class="console" id="vdMsg"></p>
      <div class="vdl">
        <div class="row vdsrc"><button class="btn" data-act="vdopen">${ico('open')} OPEN VIDEO</button><input id="vdUrl" type="url" inputmode="url" placeholder="archive.org link" aria-label="Internet Archive link" autocomplete="off" spellcheck="false"><button class="btn" data-act="vdlink">LOAD</button></div>
        <select id="vdPart" aria-label="Which video of this item" hidden></select>
        <div class="vdscr"><video id="vdV" playsinline webkit-playsinline preload="auto"></video><canvas id="vdZoom" aria-label="Close up of the sound"></canvas><canvas id="vdAll" aria-label="The whole video. Press to jump"></canvas></div>
        <div class="row vdrun"><button class="btn" data-act="vdplay" id="vdPlay" aria-label="Play the video"></button>${SKIP.map(([v, t]) => `<button class="btn" data-act="vdskip" data-v="${v}" aria-label="${v > 0 ? 'Forward' : 'Back'} ${Math.abs(v)} seconds">${t}</button>`).join('')}<span class="vdtime"><b id="vdNow">0:00.0</b><small id="vdDur"></small></span></div>
        <div class="vdio"><button class="btn" id="vdIn" data-act="vdin">IN</button><button class="big" id="vdOutB" data-act="vdout">OUT</button></div>
      </div>
      <div class="vdr"><div id="vdGet" hidden></div><div id="vdList"></div><div id="vdOut"></div></div>
      <input id="vdFile" type="file" accept="video/*,audio/*,.mkv,.webm,.mp4,.m4v,.mov" hidden><input id="vdHave" type="file" accept="video/*,audio/*,.mp3,.mp4" hidden>
    </section>`);
  document.body.insertAdjacentHTML('beforeend', `<style>
    #tab-video:not([hidden]){display:flex;flex-direction:column;gap:8px;overflow-y:auto;min-height:0}
    #tab-video .vdl,#tab-video .vdr{display:flex;flex-direction:column;gap:8px;min-width:0;padding-inline:2px}
    #tab-video .row{height:44px;flex:none;display:flex;gap:6px}
    #tab-video .btn{display:flex;align-items:center;justify-content:center;gap:.4em;font-size:16px;padding:0 10px;text-decoration:none;white-space:nowrap}
    #tab-video .ic{width:19px;height:19px;stroke-width:1.8;flex:none}
    #tab-video .vdsrc .btn{flex:none}
    #tab-video :is(#vdUrl,#vdPart,.vdn input){font:16px var(--f-body);min-width:0;border:1px solid var(--line);border-radius:3px;background:#121213;color:#f4f2ee;padding:0 10px}
    #vdUrl{flex:1}#vdPart{height:40px;flex:none}#vdUrl::placeholder{color:#98989b}
    .vdscr{background:#060607;border-radius:4px;padding:6px;display:flex;flex-direction:column;gap:6px;min-height:0}
    #vdV{width:100%;height:min(20vh,56vw);object-fit:contain;background:#000;display:block}
    #tab-video:not(.has) :is(#vdV){opacity:.25}
    #vdZoom{width:100%;height:60px;display:block;touch-action:none;cursor:crosshair;background:#151517;border-radius:3px}
    #vdAll{width:100%;height:36px;display:block;touch-action:none;cursor:pointer}
    #tab-video .vdrun .btn{flex:1;padding:0 4px}
    #tab-video .vdrun #vdPlay{flex:1.6}
    .vdtime{flex:none;min-width:96px;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;background:#121213;color:#f4f2ee;border-radius:4px;padding:0 9px;font-variant-numeric:tabular-nums}
    .vdtime b{font:17px/1.1 var(--f-body)}.vdtime small{font:12px/1.1 var(--f-body);color:#98989b}
    .vdio{display:grid;grid-template-columns:1fr 1fr;gap:10px;height:64px;flex:none;padding:2px}
    #tab-video .vdio>*{height:100%;font-size:26px;letter-spacing:.06em}
    #vdIn.on{animation:vdb 1s steps(2) infinite}@keyframes vdb{50%{filter:brightness(1.25)}}
    #vdGet{background:var(--panel);border-radius:4px;padding:10px 12px;font-size:14px;line-height:1.4}#vdGet p{margin:4px 0 8px}#vdGet p:last-child{margin:8px 0 0}#vdGet .row{flex-wrap:wrap;height:auto!important}#vdGet .btn{flex:1;min-height:44px}
    #vdList{display:flex;flex-direction:column;gap:6px}
    .vdc{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px;align-items:center;padding:6px;border-radius:4px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer}
    .vdc.on{box-shadow:inset 0 0 0 2px #ff5a1c}
    #tab-video .vdc .btn{height:44px;padding:0}
    .vdn{display:flex;flex-direction:column;gap:3px;min-width:0}#tab-video .vdn input{height:28px;padding:0 7px}
    .vdt{font:13px/1.1 var(--f-body);color:var(--dim);font-variant-numeric:tabular-nums;padding-left:2px}
    .vdnud{grid-column:1/-1;display:flex;align-items:center;gap:6px;font-size:13px}.vdnud i{flex:1}#tab-video .vdnud .btn{width:44px;height:40px;font-size:22px}
    #vdOut{display:flex;gap:8px;padding:4px 2px 8px;flex:none}#tab-video #vdOut>*{flex:1;height:52px;display:flex;align-items:center;justify-content:center;gap:.4em;font-size:18px}
    #vdOut :disabled{opacity:.5!important}
    .wide #tab-video:not([hidden]){display:grid;grid-column:1/-1;grid-template-columns:minmax(0,1.7fr) minmax(300px,1fr);grid-template-rows:auto minmax(0,1fr);gap:10px 20px;overflow:hidden}
    .wide #vdMsg{grid-column:1/-1}.wide #tab-video .vdl,.wide #tab-video .vdr{min-height:0;height:100%}
    .wide .vdscr{flex:1}.wide #vdV{flex:1;height:0;min-height:60px}.wide #vdZoom{height:clamp(64px,13cqh,120px)}
    .wide #vdList{flex:1;overflow-y:auto;min-height:0;padding:2px}
    @media (prefers-reduced-motion:reduce){#vdIn.on{animation:none}}
  </style>`);
  V = $('#vdV'); pointers(); hint();
  const pl = () => { $('#vdPlay').innerHTML = ico(V.paused ? 'play' : 'pause'); $('#vdPlay').setAttribute('aria-label', V.paused ? 'Play the video' : 'Pause the video'); paint(); if (!V.paused) tick(); };
  for (const e of ['play', 'pause', 'ended']) V.addEventListener(e, pl); pl();
  V.addEventListener('seeked', paint); V.addEventListener('loadeddata', paint);
  V.addEventListener('durationchange', () => { if (M && Number.isFinite(V.duration) && V.duration > 0){ const first = !M.dur; M.dur = V.duration; over = null; if (first){ draw(); if (M.ia) hint(); } else paint(); } });
  V.addEventListener('error', () => { if (M && V.getAttribute('src')) say(M.ia ? 'THE ARCHIVE DID NOT SEND THIS VIDEO · TRY AGAIN, OR DOWNLOAD IT AND USE OPEN VIDEO' : 'THIS BROWSER CAN’T PLAY THIS VIDEO · TRY AN MP4', true); });
  $('#vdFile').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
  $('#vdHave').onchange = e => { if (e.target.files[0]) attach(e.target.files[0]); e.target.value = ''; };
  $('#vdPart').onchange = e => loadPart(M.ia, +e.target.value);
  $('#vdUrl').addEventListener('keydown', e => { if (e.key === 'Enter') A.vdlink(); });
  $('#vdList').addEventListener('change', e => { const b = e.target.closest('[data-id]'), c = b && clips.find(k => k.id === +b.dataset.id); if (c){ c.name = e.target.value.trim() || c.name; keep(); } });
  $('#tab-video').addEventListener('pointerup', () => setTimeout(() => { const f = document.activeElement; if (f && f.tagName === 'BUTTON' && f.closest('#tab-video')) f.blur(); }));   // so SPACE goes back to playing the video
  $('#tab-video').addEventListener('dragover', e => e.preventDefault()); $('#tab-video').addEventListener('drop', e => { e.preventDefault(); openFile(e.dataTransfer.files[0]); });
  addEventListener('resize', () => { if (ui.tab === 'video') paint(); });
  addEventListener('keydown', e => {
    if (ui.tab !== 'video' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), f = k === ' ' && e.target.tagName !== 'BUTTON' ? () => A.vdplay() : k === 'i' ? () => A.vdin() : k === 'o' ? () => A.vdout() : k === 'arrowleft' ? () => seek(now() - (e.shiftKey ? 5 : 1)) : k === 'arrowright' ? () => seek(now() + (e.shiftKey ? 5 : 1)) : null;
    if (f){ e.preventDefault(); f(); }
  });
  const g = $('#tab-guide section');
  if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>VIDEO</h2><p>Take samples out of a video. OPEN VIDEO picks a file from this device; or paste an Internet Archive link and press LOAD. While it plays, press IN where a sound starts and OUT where it ends, as often as you like. On a keyboard: I, O, SPACE and the arrows. Each clip can be renamed, heard, trimmed by dragging its orange edges, or deleted. CLIPS TO SAMPLES puts them in the sample list, ready for the Riddim; SAVE WAVS keeps them as files. An Archive video can be marked right away, but its sound can only be used after you download the file and open it with OPEN DOWNLOAD. Your marks are remembered for each video.</p></section>');
})();
