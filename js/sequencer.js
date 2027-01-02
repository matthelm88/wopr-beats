/* Punch Deck · sequencer
   Playback clock: plays steps, applies punch-in effects, moves the playhead.
   All files share one global scope: anything defined in an earlier file can be used here.
   Load order is set in index.html. */
let playing = false, timer = null, nextT = 0, gstep = 0, vq = [], cur = null, hitIdx = -1;   // hitIdx: the step being played, in the S.main being played
const stepDur = () => 60 / S.tempo / 4;
/* live mutes (liveplay.js draws the buttons): one flag per drum sound, plus 'drums' for the whole group. The bass has its own switch, ui.bassHear */
const mutes = {};
/* solos: ui.solo has one flag per drum sound plus 'drums' for the group; the bass solo is ui.bassHear. A solo beats a mute while it lasts */
const drumSolo = () => !!ui.solo.drums || IDS.some(id => ui.solo[id]);
const soloed = id => id === 'bass' ? ui.bassHear === 'solo' : !!(ui.solo[id] || ui.solo.drums);
const shutOut = id => (drumSolo() || ui.bassHear === 'solo') && !soloed(id);   // something else is soloed
const muted = id => id === 'bass' ? ui.bassHear === 'mute' : !ui.solo[id] && !!(mutes[id] || (mutes.drums && !ui.solo.drums));
const heard = id => !muted(id) && (!fxOnly || fxOnly.includes(id)) && (fxCh >= 1 || rnd() < fxCh);   // asked once per hit
/* one event from plan(), with its effect settings in place while it sounds */
function playEvent(e, t){
  fxPm = e.pm || 1; fxLv = e.lv || 1; fxBs = e.bs || 0; fxTom = e.tom ?? null; fxOnly = e.only || null; fxCh = e.ch ?? 1; fxFlip = e.flip || null;
  try {
    if (e.voice){ if (heard(e.voice) && !shutOut(e.voice)) VOICE[e.voice](t); }
    else if (e.noise) noiseHit(t);
    else { const pos = polyPlay(e.idx, t, e.sw); vq.push({t, idx:e.idx, pos}); }   // poly.js: drums with their own timing
  } finally { fxPm = 1; fxLv = 1; fxBs = 0; fxTom = null; fxOnly = null; fxCh = 1; fxFlip = null; }
}
function playStep(idx, t){
  const P = S.main;
  if (ui.poSolo){ if (monoAt(P, idx) === ui.poSolo){ hitIdx = idx; try { VOICE[ui.poSolo](t); } finally { hitIdx = -1; } } return; }
  let hits = IDS.filter(id => P[id][idx]);
  if (drumSolo()) hits = hits.filter(soloed);
  if (ui.mono && hits.length) hits = hits.filter(id => !muted(id));
  if (ui.mono && hits.length) hits = [MONO_ORDER.find(m => hits.includes(m))];
  hits = hits.filter(heard);
  hitIdx = idx; try { hits.forEach(id => VOICE[id](t)); } finally { hitIdx = -1; }
}

function tick(){
  while (nextT < AC.currentTime + .1){
    const d = stepDur(), g = gstep;
    if (g % 16 === 0) fxBoundary(g, nextT);          // queued effect changes and RESET land on the downbeat
    const base = g % S.len, sw = base % 2 ? d * S.swing / 100 * .6 : 0;
    const f = fxStep(g, base, nextT);                  // live pad, else the effect recorded on this step
    plan(f, g, base, d).forEach(e => playEvent(e, nextT + e.off + (e.sw ? sw : 0)));
    fxAudio(f, nextT, d, g, sw);
    nextT += d; gstep++;
  }
  vq.sort((a, b) => a.t - b.t);
}
function draw(){
  if (!playing) return;
  let changed = false;
  while (vq.length && vq[0].t <= AC.currentTime){ cur = vq.shift(); changed = true; }
  if (changed && ui.follow && Math.floor(cur.idx / 16) !== ui.page){ ui.page = Math.floor(cur.idx / 16); render(); }
  else if (changed) mark();
  requestAnimationFrame(draw);
}
function mark(){
  $$('.ph').forEach(e => e.classList.remove('ph'));
  perfMark();
  if (!cur) return;
  $$(`[data-idx="${cur.idx}"]`).forEach(e => e.classList.add('ph'));
  $$(`[data-act="page"][data-v="${Math.floor(cur.idx / 16)}"]`).forEach(e => e.classList.add('ph'));
  $$(`#pstrip [data-pstep="${cur.idx % 16}"]`).forEach(e => e.classList.add('ph'));
  $('#perfPat').textContent = `PAT ${Math.floor(cur.idx / 16) + 1}/${S.len / 16}`;
}
function start(){
  audio(); playing = true; gstep = 0; vq = []; nextT = AC.currentTime + .06;
  timer = setInterval(tick, 25); tick(); requestAnimationFrame(draw);
  log('PLAYING'); render();
}
function stop(){ fxClear(); playing = false; clearInterval(timer); vq = []; gstep = 0; cur = null; mark(); log('STOPPED'); render(); }
