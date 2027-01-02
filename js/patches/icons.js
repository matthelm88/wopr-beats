/* Punch Deck · patch: thin line icons and the light / black switch (v61)
   With the hardware look on, the keys show one-weight line icons instead of words. The words stay as labels for screen readers
   and as tooltips under a mouse. The classic green look keeps its words.
   - IC is the icon set. Most are Lucide (ISC licence, css/fonts/LUCIDE-LICENSE.txt); the drums, swing, Riddim and follow are drawn to match.
   - KEYS says which button gets which icon. Buttons are redrawn all the time, so an observer puts the icons back right away.
   - The sun / moon key in the header switches html[data-tone]; the black colors are css/black.css.
   Loads before deck.js. All files share one global scope: anything defined in an earlier file can be used here. */
const IC = {
  lock0:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" />',
  lock1:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
  solo:'<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />',
  die:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="16" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.1" fill="currentColor" stroke="none"/>',
  tweak:'<path d="M10 8h4" /><path d="M12 21v-9" /><path d="M12 8V3" /><path d="M17 16h4" /><path d="M19 12V3" /><path d="M19 21v-5" /><path d="M3 14h4" /><path d="M5 10V3" /><path d="M5 21v-7" />',
  fill:'<path d="M4 21 18.500 4.500"/><path d="M20 21 5.500 4.500"/><circle cx="19.4" cy="3.5" r="1.4"/><circle cx="4.6" cy="3.5" r="1.4"/>',
  moves:'<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /><path d="M11 3H9" />',
  shl:'<path d="m12 19-7-7 7-7" /><path d="M19 12H5" />',
  shr:'<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />',
  flip:'<path d="M12 14v2" /><path d="M12 20v2" /><path d="M12 2v2" /><path d="M12 8v2" /><path d="M20.288 16.703A1 1 0 0 0 22 16V8a1 1 0 0 0-1.712-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z" /><path d="M3.712 16.703A1 1 0 0 1 2 16V8a1 1 0 0 1 1.712-.703l3.99 3.991a1 1 0 0 1 .001 1.424z" />',
  clr:'<path d="M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21" /><path d="m5.082 11.09 8.828 8.828" />',
  trash:'<path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />',
  kick:'<circle cx="12" cy="11.5" r="9"/><circle cx="12" cy="11.5" r="3"/><path d="M5.300 17.600 3.500 21.500"/><path d="M18.700 17.600 20.500 21.500"/>',
  snare:'<path d="m2 2 8 8" /><path d="m22 2-8 8" /><ellipse cx="12" cy="9" rx="10" ry="5" />    <path d="M2 9v6.500a10 5 0 0 0 20 0V9" />',
  chat:'<path d="M2 10.500c3.500-2.700 16.500-2.700 20 0z"/><path d="M2 10.500c3.500 2.700 16.500 2.700 20 0"/><path d="M12 4.500v4"/><path d="M12 12.500V21"/><path d="M8 21h8"/>',
  ohat:'<path d="M2 8c3.500-2.700 16.500-2.700 20 0z"/><path d="M2 13.500h20c-3.500 2.700-16.500 2.700-20 0z"/><path d="M12 2v4"/><path d="M12 8v5.500"/><path d="M12 15.500V21"/><path d="M8 21h8"/>',
  perc:'<g transform="rotate(14 12 12)"><path d="M8.500 7h7l3 11.500"/><path d="M8.500 7l-3 11.500"/><ellipse cx="12" cy="18.5" rx="6.5" ry="2.2"/><path d="M9.800 7V4.800A1.300 1.300 0 0 1 11.100 3.500h1.800a1.300 1.300 0 0 1 1.300 1.300V7"/></g>',
  tom:'<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.500 6v10c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6"/><path d="M4.500 11.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3"/><path d="M6 18.200V22"/><path d="M18 18.200V22"/>',
  crash:'<g transform="rotate(-20 12 9)"><path d="M1.500 9.500C5 6.300 19 6.300 22.500 9.500z"/></g><path d="M12 9.500V21"/><path d="M8 21h8"/><path d="M5 5 3.500 2.500"/><path d="M10.500 3.500V1"/>',
  kit:'<path d="m2 2 8 8" /><path d="m22 2-8 8" /><ellipse cx="12" cy="9" rx="10" ry="5" /><path d="M7 13.4v7.9" /><path d="M12 14v8" /><path d="M17 13.4v7.9" /><path d="M2 9v8a10 5 0 0 0 20 0V9" />',
  bass:'<path d="m11.9 12.1 4.514-4.514" /><path d="M20.1 2.3a1 1 0 0 0-1.4 0l-1.114 1.114A2 2 0 0 0 17 4.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 17.828 7h1.344a2 2 0 0 0 1.414-.586L21.7 5.3a1 1 0 0 0 0-1.4z" /><path d="m6 16 2 2" /><path d="M8.23 9.85A3 3 0 0 1 11 8a5 5 0 0 1 5 5 3 3 0 0 1-1.85 2.77l-.92.38A2 2 0 0 0 12 18a4 4 0 0 1-4 4 6 6 0 0 1-6-6 4 4 0 0 1 4-4 2 2 0 0 0 1.85-1.23z" />',
  note:'<path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19" /><circle cx="18" cy="16" r="3" /><circle cx="6" cy="19" r="3" />',
  dn:'<path d="M12 5v14" /><path d="m19 12-7 7-7-7" />',
  up:'<path d="m5 12 7-7 7 7" /><path d="M12 19V5" />',
  metro:'<path d="M12 11.4V9.1" /><path d="m12 17 6.59-6.59" /><path d="m15.05 5.7-.218-.691a3 3 0 0 0-5.663 0L4.418 19.695A1 1 0 0 0 5.37 21h13.253a1 1 0 0 0 .951-1.31L18.45 16.2" /><circle cx="20" cy="9" r="2" />',
  minus:'<path d="M5 12h14" />',
  plus:'<path d="M5 12h14" /><path d="M12 5v14" />',
  live:'<rect x="2.5" y="8" width="12" height="14" rx="1.5"/><rect x="5" y="10.5" width="7" height="3" rx="0.5"/><circle cx="5.7" cy="16.6" r="0.9" fill="currentColor" stroke="none"/><circle cx="5.7" cy="19.3" r="0.9" fill="currentColor" stroke="none"/><circle cx="8.5" cy="16.6" r="0.9" fill="currentColor" stroke="none"/><circle cx="8.5" cy="19.3" r="0.9" fill="currentColor" stroke="none"/><circle cx="11.3" cy="16.6" r="0.9" fill="currentColor" stroke="none"/><circle cx="11.3" cy="19.3" r="0.9" fill="currentColor" stroke="none"/><path d="M17 8.500a4 4 0 0 0-2.500-3.500"/><path d="M21 8.500A8.500 8.500 0 0 0 15 1.500"/>',
  snd1:'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" />',
  snd0:'<path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" /><path d="m16.5 14.5 5-5" /><path d="m16.5 9.5 5 5" />',
  padsin:'<path d="M22 14a8 8 0 0 1-8 8" /><path d="M18 11v-1a2 2 0 0 0-2-2 2 2 0 0 0-2 2" /><path d="M14 10V9a2 2 0 0 0-2-2 2 2 0 0 0-2 2v1" /><path d="M10 9.5V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v10" /><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />',
  follow:'<path d="M5 3v18"/><path d="M9.500 12H20"/><path d="m15.500 7.500 4.500 4.500-4.500 4.500"/>',
  back:'<path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" />',
  save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />',
  beat:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />',
  lib:'<path d="m16 6 4 14" /><path d="M12 6v14" /><path d="M8 8v12" /><path d="M4 4v16" />',
  samples:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.600 3.900A2 2 0 0 0 7.930 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><circle cx="9.700" cy="15.300" r="1.700"/><path d="M11.400 15.300V9.800l3.600 1.200"/>',
  song:'<path d="M16 5H3" /><path d="M11 12H3" /><path d="M11 19H3" /><path d="M21 16V5" /><circle cx="18" cy="16" r="3" />',
  perform:'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />',
  out:'<path d="M12 2v13" /><path d="m16 6-4-4-4 4" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />',
  play:'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
  prev:'<path d="m15 18-6-6 6-6" />',
  next:'<path d="m9 18 6-6-6-6" />',
  help:'<circle cx="12" cy="12" r="10" /><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" /><path d="M12 17h.01" />',
  all:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
  pads:'<path d="M12 3v18" /><path d="M3 12h18" /><rect x="3" y="3" width="18" height="18" rx="2" />',
  grid:'<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" />',
  po:'<rect width="16" height="20" x="4" y="2" rx="2" /><line x1="8" x2="16" y1="6" y2="6" /><line x1="16" x2="16" y1="14" y2="18" /><path d="M16 10h.01" /><path d="M12 10h.01" /><path d="M8 10h.01" /><path d="M12 14h.01" /><path d="M8 14h.01" /><path d="M12 18h.01" /><path d="M8 18h.01" />',
  style:'<circle cx="12" cy="12" r="10" /><path d="M6 12c0-1.7.7-3.2 1.8-4.2" /><circle cx="12" cy="12" r="2" /><path d="M18 12c0 1.7-.7 3.2-1.8 4.2" />',
  def:'<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />',
  swing:'<path d="M2.500 21.500 6 3h12l3.500 18.500"/><path d="M10 3 7 15.500"/><path d="M15 3l-3 13.500"/><path d="m5.800 15.200 7.600 1.800"/>',
  sun:'<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />',
  moon:'<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />',
  reset:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />',
  poly:'<path d="M3 4v6"/><path d="M12 4v6"/><path d="M21 4v6"/><path d="M3 14v6"/><path d="M9 14v6"/><path d="M15 14v6"/><path d="M21 14v6"/>',
  loop:'<path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />',
  even:'<path d="M3 5v14"/><path d="M21 5v14"/><path d="M9 9v6"/><path d="M15 9v6"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>'
};
const ICSVG = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
function setTone(t){                                          // 'light' or 'black'; index.html sets it before the first paint
  if (t === 'black') document.documentElement.dataset.tone = 'black'; else delete document.documentElement.dataset.tone;
  try { localStorage.setItem('punchdeck.tone', t); } catch(_){}
}
(() => {
  const root = document.documentElement;
  const hw = () => root.dataset.look === 'deck', black = () => root.dataset.tone === 'black', wide = () => root.classList.contains('wide');
  const isOn = b => b.classList.contains('on'), pressed = b => b.getAttribute('aria-pressed') === 'true';
  const lost = b => b.classList.contains('lvwait');
  const beatWide = () => wide() && root.dataset.scr === 'beat';

  /* [selector, icon names, size as a part of the key's height ([phone, wide]), label if the button has none of its own, words beside the icon] */
  const KEYS = [
    ['.top>[data-act="back"]', () => ['back'], [.56]],
    ['#tone', () => [black() ? 'moon' : 'sun'], [.62]],
    ['.hright [data-act="save"]', () => ['save'], [.6], 'Save this beat'],
    ['.qbtn', () => ['help'], [.6], 'Help'],
    ['#hPrev', () => ['prev'], [.6]], ['#hNext', () => ['next'], [.6]],
    ['#clearGrid', b => /GRID/.test(b.textContent) || b.querySelector('.ic') ? ['trash'] : null, [.6, .66]],     // it answers in words for a moment: CLEARED, EMPTY
    ['#gen', () => ['die'], [.6]],
    ['#bgen', () => ['die', 'bass'], [.62], 'Roll a new bass line'],
    ['#wPick .btn', b => [b.dataset.v], [.62, .56]],
    ['#actions [data-act="vary"]', () => ['tweak'], [.6]],
    ['#actions [data-act="mv"]', () => ['fill'], [.62]],
    ['#actions [data-act="reset"]', () => ['reset'], [.56]],
    ['#actions [data-act="moves"]', () => [ui.movesOpen ? 'pads' : 'moves'], [.76, .68], () => ui.movesOpen ? 'Back to the pads' : 'Moves: builds, breaks, drops and more'],
    ['#trackbar [data-act="lock"]', b => [isOn(b) ? 'lock1' : 'lock0'], [.64]],
    ['#trackbar [data-act="solo"]', () => ['solo'], [.6]],
    ...['shl', 'shr', 'flip', 'clr'].map(a => [`#trackbar [data-act="${a}"]`, () => [a], [.6]]),
    ['#bact [data-act="btweak"]', () => ['tweak'], [.6]],
    ['#bact [data-act="block"]', b => [isOn(b) ? 'lock1' : 'lock0'], [.64]],
    ['#bact [data-act="bclr"]', () => ['clr'], [.6]],
    ['#bact [data-v="-1"]', () => ['note', 'dn'], [.52]], ['#bact [data-v="1"]', () => ['note', 'up'], [.52]],
    ['#play', () => [playing ? 'stop' : 'play'], [.56, .5]],
    ['.runbar [data-act="tdn"]', () => beatWide() ? ['metro', 'minus'] : ['minus'], [.44]],
    ['.runbar [data-act="tup"]', () => beatWide() ? ['metro', 'plus'] : ['plus'], [.44]],
    ['#lvBar [data-act="live"]', () => ['live'], [.66], b => 'Riddim live: ' + (lost(b) ? 'not found' : isOn(b) ? 'on' : 'off'), b => lost(b) ? 'NOT FOUND' : ''],
    ['#lvBar [data-act="lvSound"]', b => [pressed(b) ? 'snd1' : 'snd0'], [.62], b => 'App sound: ' + (pressed(b) ? 'on' : 'off')],
    ['#lvBar [data-act="lvPads"]', () => ['padsin'], [.66], b => 'Pads in from the Riddim: ' + (pressed(b) ? 'on' : 'off')],
    ...[['beat', 'beat', 'Beat'], ['lib', 'lib', 'Library'], ['song', 'song', 'Song'], ['perform', 'perform', 'Perform'], ['samples', 'samples', 'Samples: put your sounds on the Riddim'], ['saved', 'out', 'Out: save, load and send']].map(([v, i, l]) => [`.navtabs [data-v="${v}"]`, () => [i], [.72], l]),
    ...[['all', 'all', 'Show drums and bass'], ['drums', 'kit', 'Show drums'], ['bass', 'bass', 'Show bass']].map(([v, i, l]) => [`#wCtr [data-v="${v}"]`, () => [i], [.76], l]),
    ...[['machine', 'pads', 'Pads'], ['steps', 'grid', 'Grid: every sound'], ['bass', 'bass', 'Bass'], ['po', 'po', 'Pocket Operator view'], ['poly', 'poly', 'Poly: drums with their own timing']].map(([v, i, l]) => [`.bviews [data-v="${v}"]`, () => [i], [.74], l]),
    ['#pyGo', () => ['poly'], [.66], 'Poly: drums with their own timing'],
    ['#pyMode [data-v="loop"]', () => ['loop'], [.56], 'Loop at its own length'], ['#pyMode [data-v="even"]', () => ['even'], [.56], 'Spread evenly over the bar'],
    ['#pyNum [data-v="-1"]', () => ['minus'], [.44], 'Fewer'], ['#pyNum [data-v="1"]', () => ['plus'], [.44], 'More'],
    ['#pyRoll', () => ['die'], [.62], 'Roll a poly loop'], ['#pyOff', () => ['clr'], [.58], 'Turn every poly drum off'],
    ['.pages [data-act="follow"]', () => ['follow'], [.7], 'Follow the playing pattern'],
  ];
  const words = new WeakMap();                                // what a button said before its icon, for the classic look

  function put(b, key, html, label){
    const had = b.querySelector('.ic,.pd');
    if (had && b.dataset.ic === key) return false;
    if (!had) words.set(b, b.innerHTML);
    const roll = b.querySelector('.die.roll');
    b.innerHTML = html; b.dataset.ic = key;
    if (roll) b.firstElementChild.classList.add('roll');      // the die still tumbles when it is rolled
    if (label) b.setAttribute('aria-label', label);
    b.title = b.getAttribute('aria-label') || '';
    return true;
  }
  function dress(){
    let n = 0;
    KEYS.forEach(([q, icons, f, label, extra]) => $$(q).forEach(b => {
      const ns = icons(b); if (!ns){ b.classList.remove('icb'); return; }
      const x = extra ? extra(b) : '', t = typeof label === 'function' ? label(b) : label;
      if (put(b, ns.join() + x + (t || ''), ns.map(i => ICSVG(i)).join('') + (x ? `<small>${x}</small>` : ''), t)) n++;
      b.classList.add('icb'); b._ic = [f, ns.length];
    }));
    $$('.pages [data-act="page"]').forEach(b => {             // pattern keys: the number in clock digits, sticks for a fill
      if (b.querySelector('.pd')) return;
      const s = b.querySelector('sup'), fill = S.roles[+b.dataset.v] === 'FILL';
      if (put(b, 'pat', `<b class="pd">${+b.dataset.v + 1}</b>${s ? `<sup>${fill ? ICSVG('fill') : s.textContent}</sup>` : ''}`)) n++;
    });
    $$('#svDrums .svl').forEach((b, i) => {                   // names beside the grid rows
      const id = IDS[i], s = b.querySelector('small'); if (!id) return;
      if (put(b, id, ICSVG(id) + (s ? s.outerHTML : ''), NAME[id])) n++;
      b.classList.add('rowic');
    });
    return n;
  }
  function undress(){
    $$('[data-ic]').forEach(b => {
      if (b.querySelector('.ic,.pd') && words.has(b)) b.innerHTML = words.get(b);
      b.classList.remove('icb', 'rowic'); b.removeAttribute('data-ic'); b.removeAttribute('title');
    });
  }
  function size(){                                            // read every key first, then write, so the page is laid out once
    const w = wide() ? 1 : 0;
    const all = [...$$('.icb')].filter(b => b._ic && b.offsetWidth).map(b => {
      const [f, n] = b._ic, r = b.getBoundingClientRect();
      return [b, Math.round(Math.min(r.height * (f[w] || f[0]), r.width * .86 / n))];
    });
    all.forEach(([b, h]) => { if (b._ih !== h){ b._ih = h; b.style.setProperty('--ih', h + 'px'); } });
  }
  addEventListener('resize', () => requestAnimationFrame(() => { if (hw()) size(); }));

  A.tone = () => { setTone(black() ? 'light' : 'black'); render(); log(black() ? 'BLACK' : 'LIGHT'); };
  on('render', () => {
    const b = $('#tone'); if (b) b.setAttribute('aria-label', black() ? 'Black is on. Switch to light' : 'Light is on. Switch to black');
    if (hw()){ dress(); size(); } else undress();
    if (b) b.title = b.getAttribute('aria-label');
    const m = $('meta[name="theme-color"]'); if (m) m.content = !hw() ? '#020b05' : black() ? '#606066' : '#e5e3df';
  });

  on('ready', () => {
    $('.hright').insertAdjacentHTML('afterbegin', '<button class="tbtn" id="tone" data-act="tone"></button>');
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>LIGHT AND BLACK</h2><p>The sun at the top means the light grey look is on. Tap it for the black one and it turns into a moon; tap the moon to go back. This device remembers your choice. The keys show icons: with a mouse, rest on a key to read its name, or tap ? and type what you want to do.</p></section>');
    /* labels are rewritten in many places (Riddim live, play, clear grid), so the icons go back before the next frame */
    new MutationObserver(() => { if (hw() && dress()) size(); }).observe($('.app'), {childList:true, subtree:true});
  });
})();
