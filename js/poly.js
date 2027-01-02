/* Punch Deck · poly (v67)
   Polymeter and polyrhythm: a drum can leave the 16-step bar and run on its own timing.
     S.poly = null, or {kick: lane, chat: lane, ...} with lane = {m, n, p, o}
       m 'loop'  polymeter: its first n steps go round and round and do not start over at the bar line
         'even'  polyrhythm: n hits spread evenly over every bar, between the steps where they have to be
       p  its n hits (16 kept, so making it longer brings steps back): 1 a hit, below 1 a ghost, 0 a rest
       o  the sound's steps in the plain beat, for when it goes back
   S.main always holds the nearest thing that fits on the steps, so every screen and the PO still have something to show.
   The true timing is worked out here: polyPlay for the sequencer, polyExpand for MIDI files, the song and the Riddim.
   In triplet feel a beat has three steps, so a loop counts 12 to a bar and skips every fourth step.
   The page is js/patches/poly.js.
   All files share one global scope: anything defined in an earlier file can be used here. */
const POLY_MAXBARS = 99;                                       // the longest pattern the EP-40 holds
const polyTri = () => S.swing === 67;
const polyUnits = () => polyTri() ? 12 : 16;                   // steps in a bar, as a loop counts them
const polyUnit = i => !polyTri() ? i : i % 4 === 3 ? -1 : Math.floor(i / 4) * 3 + i % 4;
const polyIds = P => P ? IDS.filter(id => P[id]) : [];
const polyLate = i => polyTri() ? [0, 1 / 3, 2 / 3, 1 / 3][i % 4] : i % 2 ? S.swing / 100 * .6 : 0;   // how late swing plays a step, in steps
const polyAt = (l, i) => { const u = polyUnit(i); return u < 0 ? 0 : l.p[u % l.n] || 0; };            // a loop's hit at step i, counted from the start

/* a lane written on the steps: a loop starts over with the beat, even hits go to the nearest step */
function polyFlat(l, len){
  if (l.m === 'loop') return Array.from({length:len}, (_, i) => polyAt(l, i));
  const a = Array(len).fill(0);
  for (let b = 0; b < len; b += 16) for (let c = 0; c < l.n; c++) if (l.p[c]) a[b + polyNear(l, c)] = l.p[c];
  return a;
}
function polyNear(l, c){
  const x = c * 16 / l.n; let best = 0, bd = 99;
  for (let i = 0; i < 16; i++){ if (polyUnit(i) < 0) continue; const d = Math.abs(i + (polyTri() ? polyLate(i) : 0) - x); if (d < bd - 1e-9){ bd = d; best = i; } }
  return best;
}
/* a saved beat may come from a file: keep only lanes that make sense */
function polyClean(P){
  if (!P || typeof P !== 'object') return null;
  const out = {};
  IDS.forEach(id => {
    const l = P[id]; if (!l || (l.m !== 'loop' && l.m !== 'even') || !(l.n >= 1 && l.n <= 16) || l.n % 1 || !Array.isArray(l.p)) return;
    const num = v => v > 0 && v <= 1 ? v : 0;
    out[id] = {m:l.m, n:l.n, p:Array.from({length:16}, (_, i) => num(l.p[i])), o:Array.isArray(l.o) && l.o.length ? l.o.map(num) : Array(16).fill(0)};
  });
  return polyIds(out).length ? out : null;
}

/* bars until every loop and the beat start together again */
function polyBars(P, len){
  const U = polyUnits(); let n = len / 16 * U;
  polyIds(P).forEach(id => { if (P[id].m === 'loop') n = lcm(n, P[id].n); });
  return n / U;
}
/* the same, cut to whole beats that fit in one Riddim pattern */
function polyOutBars(P, len){ const b = polyBars(P, len), one = len / 16; return b <= POLY_MAXBARS ? b : Math.floor(POLY_MAXBARS / one) * one; }

const polyCut = () => { const b = S.poly ? polyBars(S.poly, S.len) : 0; return b > POLY_MAXBARS ? `The drums only start together again after ${b} bars, and a Riddim pattern holds ${POLY_MAXBARS}. This sends ${polyOutBars(S.poly, S.len)}, so the loops jump when it repeats. Fewer STEPS makes the cycle shorter.` : ''; };

/* ---------- playing ---------- */
/* the beat for one moment: loops show the bar they are really in, and even hits step aside (polyEvens plays them) */
function polyView(main, P, idx, pos, flat){
  const M = Object.assign({}, main), lo = idx - idx % 16, bar = pos - idx % 16;
  polyIds(P).forEach(id => {
    const a = main[id].slice(), l = P[id]; M[id] = a;
    if (l.m === 'loop') for (let i = 0; i < 16; i++) a[lo + i] = polyAt(l, bar + i);
    else if (!flat) for (let i = 0; i < 16; i++) a[lo + i] = 0;
  });
  return M;
}
/* the even hits that fall within step pos; t is when that step starts, without swing */
function polyEvens(P, pos, t){
  const s = pos % 16;
  polyIds(P).forEach(id => {
    const l = P[id]; if (l.m !== 'even') return;
    const on = []; for (let c = 0; c < l.n; c++) if (l.p[c]) on.push(c);
    on.forEach((c, k) => {
      const x = c * 16 / l.n - s; if (x < -1e-9 || x >= 1 - 1e-9 || shutOut(id) || !heard(id)) return;
      const lv = fxLv, tm = fxTom;
      fxLv = lv * l.p[c]; if (id === 'tom' && tm === null) fxTom = polyTom(k, on.length);
      try { VOICE[id](t + x * stepDur()); } finally { fxLv = lv; fxTom = tm; }
    });
  });
}
const polyTom = (k, n) => n <= 1 ? 1 : Math.round(k * 2 / (n - 1));   // toms fall across the bar, as tomLevel does
/* effects that go back over the same steps keep hearing the bar they were started in */
const POLY_HELD = new Set(['L16','L12','LS','LSS','ST4','ST3','SWP','RTG','REV','HALF','SCR','SCRF','B16','BNC','TAPE','RPTF']);
/* one step of the beat. Returns the step counted from the start of play. The song does the same in arrange.js */
function polyPlay(idx, t, swung){
  const f = fxEff, pos = (f && POLY_HELD.has(f.id) ? f.g0 - f.i0 : gstep - gstep % S.len) + idx;
  if (!S.poly || (typeof songOn === 'function' && songOn())){ playStep(idx, t); return pos; }
  const m = S.main, flat = ui.mono || !!ui.poSolo;             // the PO's one-sound-per-step view has no room between the steps
  S.main = polyView(m, S.poly, idx, pos, flat);
  try { playStep(idx, t); } finally { S.main = m; }
  if (!flat) polyEvens(S.poly, pos, t - (swung ? polyLate(gstep % S.len) * stepDur() : 0));
  return pos;
}

/* ---------- writing it out ----------
   P = {len, d (drums), b (bass), poly}. Gives a plain pattern of the asked length with the loops written out in full and the
   beat repeated under them, plus px: the even hits as {id, at (in steps), v, lv (which tom)}. */
function polyExpand(P, steps){
  const X = Object.assign({}, P, {len:steps, d:{}, poly:null, px:[]}), rep = a => Array.from({length:steps}, (_, i) => a[i % a.length]);
  IDS.forEach(id => {
    const l = P.poly && P.poly[id];
    X.d[id] = !l ? rep(P.d[id]) : l.m === 'loop' ? polyFlat(l, steps) : Array(steps).fill(0);
    if (!l || l.m !== 'even') return;
    const on = []; for (let c = 0; c < l.n; c++) if (l.p[c]) on.push(c);
    for (let b = 0; b < steps; b += 16) on.forEach((c, k) => X.px.push({id, at:b + c * 16 / l.n, v:l.p[c], lv:polyTom(k, on.length)}));
  });
  if (P.b) X.b = Object.assign({}, P.b, Object.fromEntries(['n','g','a','s'].map(k => [k, rep(P.b[k])])));
  return X;
}
const polyNote = e => e.id === 'tom' ? TOM_NOTES[e.lv] : TRACKS.find(t => t.id === e.id).note;
/* the beat as it goes out to a MIDI file or the Riddim: the whole cycle, or the beat itself when nothing is poly */
const polyOutLen = () => S.poly ? polyOutBars(S.poly, S.len) * 16 : S.len;
const polyOut = () => { const P = {len:S.len, d:S.main, b:S.bass && S.bass.n && S.bass.n.length === S.len ? S.bass : null, poly:S.poly}; return S.poly ? polyExpand(P, polyOutLen()) : Object.assign(P, {px:[]}); };
