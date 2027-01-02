/* Punch Deck · history
   Undo/redo history for the arrows in the top bar.
   All files share one global scope: anything defined in an earlier file can be used here.
   Load order is set in index.html. */
/* ---------- history ---------- */
let H = [], hi = -1;
const snap = () => JSON.stringify({genre:S.genre, kit:S.kit, defcon:S.defcon, len:S.len, tempo:S.tempo, swing:S.swing, main:S.main, base:S.base, roles:S.roles, auto:S.auto || null, bass:S.bass || null, song:S.song || null, src:S.src || null, poly:S.poly || null});
const srcHash = () => { let h = 5381; for (const c of JSON.stringify(S.main)) h = (h * 33 + c.charCodeAt(0)) | 0; return h; };   // the drum steps, to tell when they were edited
const stampSrc = () => { if (S.src) S.src.h = srcHash(); };
function pushHistory(){ H = H.slice(0, hi + 1); H.push(snap()); if (H.length > 40) H.shift(); hi = H.length - 1; }
function touchHistory(){ if (hi >= 0) H[hi] = snap(); }
function restore(j){
  const o = JSON.parse(j);
  ['genre','kit','defcon','len','tempo','swing','main'].forEach(k => { if (o[k] !== undefined) S[k] = o[k]; });
  S.poly = polyClean(o.poly);   // drums on their own timing (poly.js)
  lanes(S.main, S.len);
  S.base = o.base || o.fills || {};
  Object.values(S.base).forEach(pg => lanes(pg, 16));
  S.roles = o.roles || Object.fromEntries(Object.keys(o.fills || {}).map(k => [k, 'FILL']));
  S.auto = Array.isArray(o.auto) && o.auto.length === S.len ? o.auto : null;   // recorded punch-in effects
  S.bass = o.bass && Array.isArray(o.bass.n) && o.bass.n.length === S.len ? o.bass : null;   // bass line (bass.js patch); none = a new one is rolled
  S.song = o.song && o.song.v === 1 && o.song.pat ? o.song : null;   // song arrangement (arrange.js patch); none = a new one is built
  S.src = o.src || null;   // which groove or style the beat came from (source.js)
  if (S.song) Object.values(S.song.pat).forEach(P => { if (P && P.d) lanes(P.d, P.len); });
  if (ui.page >= S.len / 16) ui.page = 0;
  render();
}
