/* Punch Deck · patch: groove library + crossbreed
   Adds a LIB tab: a library of documented grooves from around the world (jazz, blues, soul, Cuban, Caribbean,
   Brazilian, African, Middle Eastern, Indian, European, electronic), each written out on the 16-step grid.
   - LOAD ORIGINAL plays a groove as written, with a kit made for it (three new kits: JAZZ, SOUL, HAND).
   - CROSSBREED keeps a dance style's kick and backbeat and lays the groove's syncopation over it.
     DEFCON sets how much of the source groove carries over: 5 = mostly dance, 1 = mostly the source.
   - Adds TRIPLET feel (SWING TRI): the first three steps of each beat play as triplets, for shuffles,
     jazz ride and 6/8 or 12/8 grooves. Stored as S.swing = 67, so it saves with the beat.
   - Adds ghost notes: a hit stored as 0.4 plays quieter and shows dimmer. Tap it to clear it as usual.
   Pattern strings: x = hit, g = ghost, . = rest. 16 characters = one straight pattern, 32 = two.
   12 characters = one triplet-feel pattern (3 per beat), 24 = two.
   Tracks: k KICK, s SNARE, h C-HAT, o O-HAT, p METAL. c:1 marks an approximation.
   All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  const TRI = 67, TRI_OFF = [0, 1 / 3, 2 / 3, 1 / 3], GH = .4;

  /* ---------- world sound kits (rebuilt in v29 for a fuller sound) ----------
     Drums ring at several modes like a real drumhead (1, 1.59 and 2.14 times the pitch), with a stick or hand
     transient on top. Tabla and steel pan are harmonic; bells and gongs are inharmonic. They all live in FUNK after its own kits. */
  const ROOT0 = KITS.funk.length;
  const RIDE_FS = [313, 457, 621, 811, 1087, 1373];
  const head = (f, dec, v, drop = 1.25, w) => [            // a drumhead: main pitch with a small drop, plus two overtones
    T(f * drop, dec, v, {f1:f, sw:Math.min(.05, dec * .3), w}),
    T(f * 1.59, dec * .45, v * .32, {f1:f * 1.55, sw:.02}),
    T(f * 2.14, dec * .28, v * .16)];
  const kick = (f, dec, v, beater = .25, bf = 1500) => [T(f * 2.6, dec, v, {f1:f, sw:.035}), T(f * 1.5, dec * .35, v * .25, {f1:f, sw:.03}), N('lowpass', bf, .012, beater)];
  const wires = (f, dec, v) => [N('bandpass', f, dec, v, {q:.55}), N('highpass', f * 1.8, dec * .55, v * .45)];
  const slap = (f, v) => N('bandpass', f, .04, v, {q:1.1});
  const stick = (f, v) => N('bandpass', f, .01, v, {q:1.6});
  const bell = (f, dec, v, r = 1.41, idx = 2) => [{t:'fm', c:f, m:f * r, idx, dec, v}, T(f * 2.76, dec * .4, v * .18)];
  const ride = (dec, v, f = 6500, mul = 2.6) => [{t:'metal', fs:RIDE_FS, mul, ft:'bandpass', f, q:.5, dec, v}, T(3150, dec * .7, v * .22), N('highpass', 9000, dec * .9, v * .3)];
  /* the jazz ride (v33): built from filtered noise like a real cymbal, with a light stick ping.
     Stacked sine tones (v32) rang like a chord, so the cymbal is now noise-led. */
  const softRide = (dec, v, bright = 1) => [
    N('bandpass', 6000 * bright, dec, v * .55, {q:1.2}),
    N('bandpass', 9500 * bright, dec * .8, v * .32, {q:.8}),
    N('bandpass', 3400 * bright, dec * .25, v * .22, {q:2}),
    T(3100 * bright, .06, v * .1),
    stick(5000, v * .55)];
  const hat = (dec, v, f = 8000) => [N('highpass', f, dec, v * .9), N('bandpass', f + 3000, dec * .7, v * .4, {q:.9}), {t:'metal', w:'triangle', fs:M808, mul:1.6, ft:'highpass', f, dec:dec * .6, v:v * .25}];   // noise-led hi-hat with a little metal
  const harm = (f, dec, v, n = 4) => Array.from({length:n}, (_, i) => T(f * (i + 1), dec / (1 + i * .5), v / (1 + i * 1.3)));
  const TAMB = [{t:'metal', fs:[3900, 5100, 6400, 7700], ft:'highpass', f:5500, dec:.16, v:.15}, N('highpass', 8000, .12, .25)];
  const CLAVE = [T(2550, .06, .5), T(4900, .02, .08), stick(3500, .15)];
  KITS.funk.push(
    {name:'JAZZ',     kick:{L:kick(55, .4, .75, .2, 900)},
      snare:{L:[...head(300, .08, .28, 1.1, 'triangle'), ...wires(3200, .16, .42), stick(2500, .2)]},
      chat:{L:softRide(.8, .5)}, ohat:{L:[N('bandpass', 6500, .035, .3, {q:1.4}), T(410, .02, .08)]},
      perc:{L:[T(1650, .02, .3, {w:'sine'}), ...head(420, .05, .18), stick(2400, .14)]}},
    {name:'SOUL',     kick:{L:kick(55, .35, 1, .3, 1800)},
      snare:{drive:.15, L:[...head(190, .1, .42, 1.2, 'triangle'), ...wires(2100, .18, .62), stick(2500, .2)]},
      chat:{L:hat(.045, .32)}, ohat:{L:hat(.32, .26, 7000)}, perc:{L:TAMB}},
    {name:'HAND',     kick:{L:[...head(95, .45, .95, 1.15), N('lowpass', 500, .03, .15)]},
      snare:{L:[slap(2600, .75), ...head(420, .05, .3, 1.05, 'triangle')]},
      chat:{L:[N('bandpass', 6200, .06, .32, {q:1.3}), N('highpass', 9000, .04, .12)]},
      ohat:{L:[...head(310, .24, .65, 1.08), N('bandpass', 1500, .02, .15, {q:2})]}, perc:{L:CLAVE}},
    {name:'BEBOP',    kick:{L:kick(58, .3, .65, .25, 1000)},
      snare:{L:[...head(340, .06, .25, 1.1, 'triangle'), ...wires(4200, .12, .45), stick(3000, .3)]},
      chat:{L:softRide(.7, .52, 1.12)}, ohat:{L:[N('bandpass', 6800, .03, .3, {q:1.6})]},
      perc:{L:[T(1900, .02, .3, {w:'sine'}), ...head(450, .04, .14), stick(2600, .14)]}},
    {name:'BRUSHES',  kick:{L:kick(55, .4, .55, .08, 800)},
      snare:{L:[N('bandpass', 2400, .38, .32, {q:.45, f1:1500}), N('bandpass', 5200, .25, .14, {q:.7}), T(260, .08, .08)]},
      chat:{L:softRide(.9, .36, .85)}, ohat:{L:[N('bandpass', 5500, .05, .24, {q:1.2})]},
      perc:{L:[T(1500, .03, .32, {w:'triangle'}), N('bandpass', 2400, .18, .08, {q:.6})]}},
    {name:'VINTAGE',  kick:{L:kick(60, .45, .95, .25, 1100)},
      snare:{drive:.1, L:[...head(180, .13, .4, 1.2, 'triangle'), ...wires(1800, .28, .55), N('lowpass', 1200, .3, .08)]},
      chat:{L:hat(.06, .28, 6500)}, ohat:{L:hat(.45, .24, 5500)}, perc:{L:TAMB}},
    {name:'FUNK',     kick:{drive:.2, L:kick(58, .26, 1, .4, 3000)},
      snare:{drive:.25, L:[...head(240, .07, .42, 1.25, 'triangle'), ...wires(3300, .14, .7), stick(4500, .35)]},
      chat:{L:hat(.03, .36, 9000)}, ohat:{L:hat(.24, .28, 7500)}, perc:{L:bell(560, .2, .4, 1.51, 1.2)}},
    {name:'ROCK',     kick:{drive:.3, L:kick(56, .35, 1, .45, 2500)},
      snare:{drive:.4, L:[...head(195, .16, .5, 1.25, 'triangle'), ...wires(2200, .26, .8), stick(3500, .3)]},
      chat:{L:hat(.05, .34, 7000)}, ohat:{L:[N('highpass', 4500, 1, .28), {t:'metal', fs:M808, mul:.9, ft:'highpass', f:5000, dec:.9, v:.1}]},
      perc:{L:bell(1250, .6, .25, 1.48, 1.5)}},
    {name:'METAL',    kick:{L:[T(170, .16, 1, {f1:55, sw:.02}), T(85, .1, .3), N('highpass', 4000, .008, .6)]},
      snare:{drive:.5, L:[...head(225, .11, .5, 1.3, 'triangle'), ...wires(2600, .2, .85), stick(5000, .4)]},
      chat:{L:hat(.04, .34)}, ohat:{L:[N('bandpass', 3800, .7, .38, {q:.7}), {t:'metal', fs:[455, 692, 1033, 1420], mul:3, ft:'bandpass', f:4000, dec:.6, v:.14}]},
      perc:{L:bell(1400, .5, .25, 1.48, 1.5)}},
    {name:'CONGA',    kick:{L:[...head(165, .38, .85, 1.06), N('lowpass', 700, .02, .12)]},
      snare:{L:[slap(2700, .85), N('bandpass', 1100, .03, .25, {q:1.5}), T(390, .035, .25, {w:'triangle'})]},
      chat:{L:[N('bandpass', 4200, .14, .32, {q:2.2, f1:2400}), N('highpass', 7000, .1, .1)]},
      ohat:{L:[...head(340, .26, .65, 1.05), N('bandpass', 1500, .02, .14, {q:2})]}, perc:{L:CLAVE}},
    {name:'TIMBALE',  kick:{L:kick(60, .4, .85, .15, 800)},
      snare:{L:[...head(700, .28, .32, 1.04), T(1290, .12, .1), N('bandpass', 3500, .07, .6, {q:1}), stick(5000, .3)]},
      chat:{L:[N('bandpass', 3000, .03, .5, {q:2.5}), T(1800, .025, .22, {w:'triangle'})]},
      ohat:{L:[N('highpass', 4500, .9, .24)]}, perc:{L:bell(590, .24, .45, 1.5, 1.4)}},
    {name:'SAMBA',    kick:{L:[...head(56, 1, 1, 1.12), N('lowpass', 350, .06, .22)]},
      snare:{L:[N('highpass', 3200, .09, .55), N('bandpass', 6000, .06, .3, {q:1}), T(420, .03, .2, {w:'triangle'})]},
      chat:{L:[N('bandpass', 6000, .08, .32, {q:1}), N('highpass', 9500, .05, .12)]},
      ohat:{L:[...head(540, .16, .5, 1.06), stick(3500, .35)]}, perc:{L:bell(1250, .22, .32, 1.41, 1.6)}},
    {name:'REGGAE',   kick:{L:kick(52, .38, 1, .2, 900)},
      snare:{L:[T(1650, .025, .5, {w:'triangle'}), ...head(450, .05, .2, 1.05), stick(2800, .45)]},
      chat:{L:hat(.035, .34)}, ohat:{L:hat(.22, .26, 6500)}, perc:{L:head(480, .1, .5, 1.08)}},
    {name:'STEEL',    kick:{L:kick(56, .3, 1, .25, 1500)},
      snare:{L:[...head(230, .09, .38, 1.2, 'triangle'), ...wires(3000, .16, .6)]},
      chat:{L:hat(.03, .34, 8500)}, ohat:{L:hat(.2, .26, 7000)},
      perc:{L:[...harm(587, .7, .32, 4), {t:'fm', c:587, m:1174, idx:.8, dec:.4, v:.12}]}},
    {name:'DJEMBE',   kick:{L:[...head(78, .4, 1, 1.12), N('lowpass', 450, .03, .2)]},
      snare:{L:[slap(3200, .9), N('highpass', 5000, .04, .2), T(620, .03, .25, {w:'triangle'})]},
      chat:{L:[N('bandpass', 5200, .12, .34, {q:1.2}), N('highpass', 8500, .08, .1)]},
      ohat:{L:[...head(310, .2, .65, 1.06), N('bandpass', 1800, .02, .15, {q:2})]}, perc:{L:bell(1150, .32, .4, 1.5, 1.8)}},
    {name:'DARBUKA',  kick:{L:[...head(108, .5, 1, 1.1), N('lowpass', 800, .02, .18)]},
      snare:{L:[T(1750, .07, .28, {f1:1700}), T(2900, .04, .12), N('bandpass', 4800, .05, .65, {q:1.5})]},
      chat:{L:[{t:'metal', fs:[4300, 5600, 6900, 8100], ft:'highpass', f:5000, dec:.16, v:.13}, N('highpass', 8000, .1, .12)]},
      ohat:{L:head(150, .32, .55, 1.1)}, perc:{L:[T(1400, .045, .2, {w:'triangle'}), N('bandpass', 3600, .035, .38, {q:1.5})]}},
    {name:'TABLA',    kick:{L:[T(80, .7, 1, {f1:125, sw:.3}), T(160, .4, .25, {f1:245, sw:.3}), N('lowpass', 500, .02, .15)]},
      snare:{L:[...harm(700, .5, .42, 5), stick(3500, .3)]},
      chat:{L:[{t:'metal', w:'sine', fs:[2900, 4100, 5300, 6650], ft:'highpass', f:2500, dec:.9, v:.1}]},
      ohat:{L:harm(700, .9, .3, 3)}, perc:{L:[N('bandpass', 2600, .03, .48, {q:1.5}), T(900, .025, .18, {w:'triangle'})]}},
    {name:'TAIKO',    kick:{L:[...head(60, 1.3, 1, 1.25), N('lowpass', 280, .18, .35)]},
      snare:{L:[...head(470, .1, .5, 1.08), stick(3000, .45)]},
      chat:{L:[stick(3300, .55), T(2050, .015, .2, {w:'triangle'})]},
      ohat:{L:[...head(140, .6, .7, 1.12), N('lowpass', 700, .05, .18)]},
      perc:{L:[{t:'metal', w:'sine', fs:[1830, 2740, 3420, 4510, 5600], ft:'bandpass', f:3200, q:.6, dec:.4, v:.42}]}},
    {name:'JANGGU',   kick:{L:head(145, .4, .9, 1.1)},
      snare:{L:[slap(3600, .65), ...head(820, .05, .25, 1.05)]},
      chat:{L:[stick(4500, .45)]},
      ohat:{L:[T(180, 1.9, .24), T(183.5, 1.9, .2), T(415, 1.3, .1), T(662, 1, .06)]},
      perc:{L:[{t:'metal', fs:[2100, 2950, 3800], ft:'bandpass', f:3000, q:1, dec:.32, v:.28}, T(2100, .3, .08)]}},
    {name:'FLAMENCO', kick:{L:[...head(78, .24, 1, 1.15), N('lowpass', 600, .05, .3)]},
      snare:{L:[{t:'clap', f:1400, q:.9, dec:.11, v:.9}, N('highpass', 3000, .04, .2)]},
      chat:{L:[N('bandpass', 2900, .02, .5, {q:2}), T(2350, .018, .25, {w:'triangle'})]},
      ohat:{L:[N('bandpass', 1900, .09, .65, {q:.7}), N('bandpass', 4500, .12, .28, {q:.8}), T(320, .04, .25)]},
      perc:{L:[{t:'clap', f:800, q:.8, dec:.07, v:.6}]}},
    {name:'MARCHING', kick:{L:[...head(62, .5, 1, 1.2), N('lowpass', 400, .05, .25), N('lowpass', 1500, .01, .15)]},
      snare:{L:[...head(420, .06, .4, 1.15, 'triangle'), ...wires(5500, .1, .6), stick(6000, .45)]},
      chat:{L:[T(2600, .015, .35, {w:'triangle'}), stick(4200, .4)]},
      ohat:{L:[...head(300, .18, .6, 1.1), stick(3000, .25)]},
      perc:{L:[N('highpass', 4500, .18, .45), {t:'metal', w:'triangle', fs:RIDE_FS, mul:1.5, ft:'highpass', f:3000, dec:.15, v:.1}]}},
    {name:'FOLK',     kick:{L:[...head(96, .3, .9, 1.12), N('lowpass', 800, .03, .2)]},
      snare:{drive:.1, L:[...head(230, .09, .35, 1.15, 'triangle'), ...wires(3000, .22, .65)]},
      chat:{L:[{t:'metal', fs:[4000, 5200, 6600], ft:'highpass', f:5500, dec:.12, v:.15}]},
      ohat:{L:[N('highpass', 5000, .6, .24)]}, perc:{L:[T(1100, .055, .5), T(2350, .02, .1), stick(3000, .15)]}}
  );
  const JAZZ = 0, SOUL = 1, HAND = 2;
  /* tame the metal (v32): square-wave cymbals, jingles and bells in the world kits play as triangles, a little quieter,
     and FM bells are less bright. Kits that already chose their own wave keep it. */
  KITS.funk.slice(ROOT0).forEach(k => IDS.forEach(id => ((k[id] && k[id].L) || []).forEach(l => {
    if (l.t === 'metal' && !l.w){ l.w = 'triangle'; l.v *= .8; }
    if (l.t === 'fm'){ l.idx *= .6; l.v *= .85; }
  })));
  /* gentler C-HATs in every style (v34): square-wave metal hats become noise-led hats with a little metal, whistly narrow
     noise opens up, distortion comes off hats, and all C-HATs sit a bit lower. The jazz rides already got this treatment. */
  const RIDES = new Set(['JAZZ', 'BEBOP', 'BRUSHES']);
  Object.keys(KITS).forEach(g => KITS[g].forEach(k => {
    const c = k.chat; if (!c || !c.L || RIDES.has(k.name) || c.crush) return;   // bit-crushed hats go silent if turned down
    const L = [];
    c.L.forEach(l => {
      if (l.t === 'metal' && (!l.w || l.w === 'square')){
        const f = l.f || 8000;
        L.push(N('highpass', f, l.dec, l.v * .75), N('bandpass', Math.min(f + 3000, 14000), l.dec * .7, l.v * .32, {q:.9}), {...l, w:'triangle', v:l.v * .2});
      }
      else if (l.t === 'noise' && l.q >= 3) L.push({...l, q:1.5, v:l.v * .8});
      else if (l.t === 'tone' && l.w === 'square') L.push({...l, w:'triangle', v:l.v * .8});
      else L.push({...l});
    });
    L.forEach(l => { l.v *= .82; });
    c.L = L;
    if (c.drive) delete c.drive;   // distortion makes a hat as loud as a snare
  }));
  const WORLD = KITS.funk.slice(ROOT0).map(k => k.name);   // every world kit, in order
  const kitIdx = nm => KITS.funk.findIndex(k => k.name === nm);
  /* which world kits suit a groove, best first */
  const SOUND_FAM = {jazz:['JAZZ','BEBOP','BRUSHES','VINTAGE'], blues:['VINTAGE','SOUL','BRUSHES'], rock:['ROCK','VINTAGE','SOUL'],
    funk:['FUNK','SOUL','VINTAGE'], metal:['METAL','ROCK'], latin:['CONGA','TIMBALE','HAND'], carib:['REGGAE','STEEL','SOUL'],
    brazil:['SAMBA','HAND','CONGA'], africa:['DJEMBE','HAND','FUNK'], mideast:['DARBUKA','HAND'], tihai:['TABLA','HAND'],
    easia:['TAIKO','JANGGU'], indust:[], dance:[]};
  const SOUND_ID = {bodiddley:['CONGA','SOUL'], secondline:['FUNK','VINTAGE'], afrobeat:['FUNK','SOUL','DJEMBE'], afrobeats:['FUNK','DJEMBE'],
    highlife:['VINTAGE','DJEMBE'], amapiano:['DJEMBE','HAND'], afrohouse:['DJEMBE','CONGA'], gnawa:['DARBUKA','HAND'], gogo:['FUNK','CONGA'],
    calypso:['STEEL','SOUL'], soca:['STEEL','FUNK'], merengue:['CONGA','TIMBALE'], cumbia:['CONGA','HAND'], chacha:['TIMBALE','CONGA'],
    bembe:['DJEMBE','CONGA'], bell44:['DJEMBE','CONGA'], bell5:['DJEMBE','CONGA'], sesqui:['FLAMENCO','CONGA'],
    tangos:['FLAMENCO','HAND'], bulerias:['FLAMENCO','HAND'], seguiriya:['FLAMENCO','HAND'], jig:['FOLK','HAND'], tarantella:['FOLK','HAND'],
    polka:['FOLK','VINTAGE'], gallop:['METAL','ROCK'], motorik:['ROCK','VINTAGE'], gutgeori:['JANGGU','TAIKO'], jajinmori:['JANGGU','TAIKO'],
    taiko:['TAIKO','JANGGU'], onedrop:['REGGAE','SOUL'], rockers:['REGGAE','SOUL'], steppers:['REGGAE','SOUL'], ska:['REGGAE','VINTAGE'],
    dembow:['REGGAE','FUNK'], boombap:['FUNK','SOUL'], amen:['FUNK','VINTAGE'], funkydrummer:['FUNK','VINTAGE'], disco:['FUNK','SOUL'],
    motown:['VINTAGE','SOUL'], train:['BRUSHES','VINTAGE'], streetbeat:['MARCHING','FOLK'], hbcu:['MARCHING','FUNK'], corps:['MARCHING','FOLK'], shufflecad:['MARCHING','VINTAGE'],
    battle:['MARCHING','FUNK'], rolloff:['MARCHING','FOLK'], slowmarch:['MARCHING','FOLK'], quickmarch:['MARCHING','FOLK'], bayou:['MARCHING','FUNK'],
    standtune:['MARCHING','FUNK'], flamcad:['MARCHING','FOLK'], tenorbreak:['MARCHING','FOLK'], corps68:['MARCHING','FOLK'], callresp:['MARCHING','FUNK'],
    hiphopcad:['MARCHING','FUNK'], poppunk:['ROCK','METAL'], hardcore:['METAL','ROCK'], downstroke:['ROCK','VINTAGE']};
  const suggested = g => typeof g.kit === 'object' ? [] : (SOUND_ID[g.id] || SOUND_FAM[famOf(g)] || ['SOUL']);

  /* ---------- the dance styles a groove can be crossbred into (also in the library) ---------- */
  const HOSTS = [
    {id:'house',   n:'HOUSE',       t:124, g:'bigbeat',    kit:2, k:'x...x...x...x...', s:'....x.......x...', h:'x...x...x...x...', o:'..x...x...x...x.'},
    {id:'techno',  n:'TECHNO',      t:130, g:'industrial', kit:0, k:'x...x...x...x...', s:'....x.......x...', h:'..x...x...x...x.', p:'.x...x...x...x..'},
    {id:'bigbeat', n:'BIG BEAT',    t:110, g:'bigbeat',    kit:1, k:'x.........x.....', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.', o:'..............x.'},
    {id:'dnb',     n:'DRUM & BASS', t:172, g:'bigbeat',    kit:1, k:'x.........x.....', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.'},
    {id:'2step',   n:'2-STEP',      t:132, g:'funk',       kit:1, k:'x.........x.....', s:'....x.......x...', h:'x.xxx.xxx.xxx.xx', w:24, c:1},
    {id:'electro', n:'ELECTRO',     t:122, g:'funk',       kit:2, k:'x.....x...x.....', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.', c:1},
    {id:'ebm',     n:'EBM',         t:120, g:'industrial', kit:1, k:'x.x.x.x.x.x.x.x.', s:'....x.......x...', h:'..x...x...x...x.', reg:'INDUST'},
    {id:'industrial', n:'INDUSTRIAL', t:125, g:'industrial', kit:0, k:'x...x...x...x...', s:'....x.......x...', h:'xxxxxxxxxxxxxxxx', o:'..............x.', reg:'INDUST', c:1},
    {id:'idm',     n:'IDM',         t:112, g:'idm',        kit:0, k:'x.........x..x..', s:'....x.......x.x.', h:'x..x..x...x..x..', loose:1},
    {id:'dubstep', n:'DUBSTEP',     t:140, g:'bigbeat',    kit:0, k:'x.........x.....', s:'........x.......', h:'x.x.x.x.x.x.x.x.', half:1},
    {id:'punk',    n:'PUNK',        t:172, g:'punk',       kit:0, k:'x.....x.x.......', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.', reg:'USA', f:'PUNK', note:'Fast, driving punk beat: rock pattern at full speed with 8th hats. Also a CROSSBREED style.'},
    {id:'trap',    n:'TRAP',        t:140, g:'bigbeat',    kit:0, k:'x......x..x.....', s:'........x.......', h:'xxxxxxxxxxxxxxxx', half:1},
  ];

  /* ---------- the library ---------- */
  const REG = {USA:'USA', LATIN:'CUBA + LATIN AMERICA', CARIB:'CARIBBEAN', BRAZIL:'BRAZIL', AFRICA:'AFRICA', MIDEAST:'MIDDLE EAST',
               SASIA:'SOUTH ASIA', EASIA:'EAST ASIA', EUROPE:'EUROPE', INDUST:'INDUSTRIAL', ELEC:'ELECTRONIC'};
  const G = (id, n, r, f, t, kit, pat, note, o = {}) => ({id, n, r, f, t, kit, pat, note, ...o});
  const J = (...bars) => bars.join('');   // one string from several bars, written a bar at a time
  const RIDE = 'x..x.xx..x.x', FOOT = '...x.....x..', SHUF = 'x.xx.xx.xx.x', E8 = 'x.x.x.x.x.x.x.x.', S16 = 'xxxxxxxxxxxxxxxx';
  const CONGA = 'METAL clave or bell, O-HAT open conga, SNARE slap, KICK low drum or bass, C-HAT shaker';
  const DARBUKA = 'KICK doum (low), SNARE tek (high), METAL ka (soft)';
  const TABLA = 'KICK bayan (bass drum), SNARE open dayan, METAL closed dayan';
  const LIB = [
    /* USA: jazz, blues, New Orleans, soul, funk, rock, hip hop */
    G('swing', 'SWING RIDE', 'USA', 'JAZZ', 160, JAZZ, {k:'g..g..g..g..', h:RIDE, o:FOOT}, 'Ride on C-HAT, hi-hat foot on 2 and 4, feathered kick.', {sig:'chat'}),
    G('twofeel', 'JAZZ TWO-FEEL', 'USA', 'JAZZ', 120, JAZZ, {k:'x.....x.....', h:RIDE, o:FOOT}, 'Ride pattern with the kick on 1 and 3, like a bass player in two.', {sig:'chat'}),
    G('jshuf', 'JAZZ SHUFFLE', 'USA', 'JAZZ', 130, JAZZ, {k:'g..g..g..g..', s:'...g.....g..', h:SHUF, o:FOOT}, 'Big-band shuffle: every beat swung on the ride, soft backbeat.', {sig:'chat'}),
    G('bebop', 'BEBOP COMPING', 'USA', 'JAZZ', 200, JAZZ, {k:'.....x......', s:'..g.....g.x.', h:RIDE, o:FOOT}, 'Ride and hat foot with one snare and kick comping figure. Real comping is improvised.', {c:1, sig:'snare'}),
    G('bshuf', 'BLUES SHUFFLE', 'USA', 'BLUES', 118, SOUL, {k:'x.....x.....', s:'...x.....x..', h:SHUF}, 'The basic shuffle: swung hats, kick 1 and 3, backbeat 2 and 4.', {sig:'chat'}),
    G('slowblues', 'SLOW BLUES 12/8', 'USA', 'BLUES', 62, SOUL, {k:'x.....x.....', s:'...x.....x..', h:'xxxxxxxxxxxx'}, 'Twelve triplets a bar on the hats over a slow backbeat.', {sig:'chat'}),
    G('chishuf', 'CHICAGO SHUFFLE', 'USA', 'BLUES', 130, SOUL, {k:'x..x..x..x..', s:'..gx....gx..', h:SHUF}, 'Four on the kick, a ghost snare pushing into each backbeat.', {sig:'snare'}),
    G('dshuf', 'TEXAS DOUBLE SHUFFLE', 'USA', 'BLUES', 140, SOUL, {k:'x..x..x..x..', s:'g.gx.gg.gx.g', h:SHUF}, 'Snare and hats both play the shuffle, backbeat on top.', {sig:'snare'}),
    G('train', 'TRAIN BEAT', 'USA', 'COUNTRY + BLUES', 112, SOUL, {k:'x.......x.......', s:'ggggxgggggggxggg'}, 'Snare 16ths with accents on 2 and 4, like a locomotive.', {sig:'snare'}),
    G('bodiddley', 'BO DIDDLEY BEAT', 'USA', 'ROCK AND ROLL', 100, HAND, {k:'x..x..x.........', s:'..........x.x...', h:E8}, 'The 3-2 clave split between low drum (3) and high drum (2), with maracas.', {sig:'kick'}),
    G('secondline', 'SECOND LINE', 'USA', 'NEW ORLEANS', 100, SOUL, {k:'x......xx.......', s:'x.gxg.x.gxg.x.x.'}, 'New Orleans street-parade feel: clave-flavoured snare over a bass drum pickup into 3.', {c:1, w:24, sig:'snare'}),
    G('motown', 'MOTOWN BEAT', 'USA', 'SOUL', 120, SOUL, {k:'x...x...x...x...', s:'x...x...x...x...', h:E8, p:'....x.......x...'}, 'Snare on every beat, tambourine on the backbeat.', {sig:'snare'}),
    G('rock', 'ROCK BEAT', 'USA', 'ROCK', 116, SOUL, {k:'x.....x.x.......', s:'....x.......x...', h:E8}, 'The standard rock beat.'),
    G('funk16', 'FUNK 16THS', 'USA', 'FUNK', 100, SOUL, {k:'x..x......x..x..', s:'....x..g.g..x..g', h:'xxxxxxxxxxxxxx.x', o:'..............x.'}, 'Syncopated kick, ghost snares around the backbeat, 16th hats.', {sig:'snare'}),
    G('funkydrummer', 'FUNKY DRUMMER', 'USA', 'FUNK', 102, SOUL, {k:'x.x.......x..x..', s:'....x..g.g.gx..g', h:'xxxxxxx.xxxxx.xx', o:'.......x.....x..'}, 'Clyde Stubblefield\'s 1970 break for James Brown, from published breakdowns. The real feel is in his timing.', {c:1, sig:'snare'}),
    G('purdie', 'HALF-TIME SHUFFLE', 'USA', 'FUNK + ROCK', 84, SOUL, {k:'x....x...x..', s:'.g..g.x..g..', h:SHUF}, 'Bernard Purdie style: backbeat on 3, ghost notes in the middle triplets.', {c:1, sig:'snare'}),
    G('disco', 'DISCO', 'USA', 'DISCO', 120, SOUL, {k:'x...x...x...x...', s:'....x.......x...', h:'xx.xxx.xxx.xxx.x', o:'..x...x...x...x.'}, 'Philadelphia disco: four on the floor, open hat on every offbeat.', {sig:'ohat'}),
    G('boombap', 'BOOM BAP', 'USA', 'HIP HOP', 90, SOUL, {k:'x......x..x.....', s:'....x.......x...', h:E8}, 'Classic swung hip hop beat.', {w:24}),
    G('amen', 'AMEN BREAK', 'USA', 'FUNK BREAK', 136, SOUL, {k:'x.x.......xx....', s:'....x..x.x..x..x', h:E8}, 'Bar one of G.C. Coleman\'s break from "Amen, Brother" (1969), the root of jungle.', {c:1, sig:'snare'}),

    /* Cuba and Latin America */
    G('son32', 'SON CLAVE 3-2', 'LATIN', 'CUBA · SON', 100, HAND, {k:'......x.....x...', s:'....x...........', h:E8, o:'............x.x.', p:'x..x..x...x.x...'}, 'Clave with conga tumbao and the anticipated bass. ' + CONGA + '.', {sig:'perc'}),
    G('son23', 'SON CLAVE 2-3', 'LATIN', 'CUBA · SON', 100, HAND, {k:'......x.....x...', s:'....x...........', h:E8, o:'............x.x.', p:'..x.x...x..x..x.'}, 'The same clave starting on the two side. ' + CONGA + '.', {sig:'perc'}),
    G('rumba', 'RUMBA CLAVE 3-2', 'LATIN', 'CUBA · RUMBA', 110, HAND, {s:'....x...........', h:E8, o:'............x.x.', p:'x..x...x..x.x...'}, 'Like son clave, but the third stroke lands a 16th later. ' + CONGA + '.', {sig:'perc'}),
    G('tresillo', 'TRESILLO / MILONGA', 'LATIN', 'CUBA · ARGENTINA', 100, HAND, {k:'x..x..x.x..x..x.', h:E8}, 'The 3-3-2 figure under habanera, milonga, reggaeton and much of pop.', {sig:'kick'}),
    G('habanera', 'HABANERA', 'LATIN', 'CUBA · TANGO', 90, HAND, {k:'x..xx.x.x..xx.x.', h:E8}, 'Dotted 8th, 16th, two 8ths. The "Spanish tinge" in early jazz and tango.', {sig:'kick'}),
    G('cinquillo', 'CINQUILLO', 'LATIN', 'CUBA · DANZÓN', 104, HAND, {k:'x.......x.......', p:'x.xx.xx.x.xx.xx.'}, 'Five-stroke cell from danzón, also heard across the Caribbean.', {sig:'perc'}),
    G('chacha', 'CHA-CHA-CHÁ', 'LATIN', 'CUBA', 118, HAND, {k:'x.......x.......', s:'....x...........', h:'x.xxx.xxx.xxx.xx', o:'............x.x.', p:'x...x...x...x...'}, 'Cowbell on the beat, güiro long-short-short on C-HAT, conga "cha-cha" into 1.', {sig:'ohat'}),
    G('bembe', 'BEMBÉ 6/8 BELL', 'LATIN', 'CUBA · WEST AFRICA', 108, HAND, {k:'x.....x.....', h:'x..x..x..x..', p:'x.x.xx.x.x.x'}, 'The standard 12-pulse bell of Yoruba and Afro-Cuban music, in triplet feel.', {sig:'perc'}),
    G('cumbia', 'CUMBIA', 'LATIN', 'COLOMBIA', 92, HAND, {k:'x.......x.......', s:'..x...x...x...x.', h:'x.xxx.xxx.xxx.xx'}, 'Llamador drum on every offbeat (SNARE), guacharaca scrape on C-HAT.', {sig:'snare'}),

    /* Caribbean */
    G('onedrop', 'REGGAE ONE DROP', 'CARIB', 'JAMAICA', 76, SOUL, {k:'........x.......', s:'........x.......', h:E8}, 'Kick and rim together on beat 3 only, nothing on 1.', {w:24, sig:'kick'}),
    G('rockers', 'ROCKERS', 'CARIB', 'JAMAICA', 80, SOUL, {k:'x.......x.......', s:'........x.......', h:E8, o:'..............x.'}, 'Kick on 1 and 3 with the rim on 3, late-70s reggae.', {w:16, sig:'snare'}),
    G('steppers', 'STEPPERS', 'CARIB', 'JAMAICA', 76, SOUL, {k:'x...x...x...x...', s:'........x.......', h:'..x...x...x...x.'}, 'Four on the floor under the reggae rim on 3. Roots of dub techno.', {sig:'kick'}),
    G('ska', 'SKA', 'CARIB', 'JAMAICA', 140, SOUL, {k:'x.......x.......', s:'....x.......x...', h:'..x...x...x...x.'}, 'Fast offbeat hats over kick 1 and 3, snare 2 and 4.', {sig:'chat'}),
    G('dembow', 'DEMBOW', 'CARIB', 'JAMAICA · PUERTO RICO', 96, SOUL, {k:'x...x...x...x...', s:'...x..x....x..x.', h:E8}, 'The dancehall and reggaeton rhythm: tresillo snare over four on the floor.', {sig:'snare'}),

    /* Brazil */
    G('bossa', 'BOSSA NOVA', 'BRAZIL', 'BOSSA NOVA', 140, HAND,
      {k:'x.....x.x.....x.x.....x.x.....x.', h:E8 + E8, p:'x.....x.....x.......x.....x.....'},
      'Two bars: the bossa clave on METAL (rim), surdo-like kick, steady 8ths.', {sig:'perc'}),
    G('samba', 'SAMBA', 'BRAZIL', 'SAMBA', 100, HAND, {k:'x..xx..xx..xx..x', h:S16}, 'Bass drum in the surdo pattern under 16th ganzá shaker.', {sig:'kick'}),
    G('baiao', 'BAIÃO', 'BRAZIL', 'NORTHEAST', 100, HAND, {k:'x..x....x..x....', s:'....x.x.....x.x.', h:'xx.xxx.xxx.xxx.x', o:'..x...x...x...x.'}, 'Zabumba low and high strokes with triangle on the hats.', {c:1, sig:'kick'}),

    /* Africa */
    G('bell44', '7-STROKE BELL 4/4', 'AFRICA', 'WEST AFRICA', 110, HAND, {k:'x.......x.......', h:E8, p:'x..x..xx..x.x..x'}, 'The West African standard bell pattern in 4/4.', {sig:'perc'}),
    G('afrobeat', 'AFROBEAT', 'AFRICA', 'NIGERIA', 110, SOUL, {k:'x.....x...x..x..', s:'....x..g..g.x...', h:S16, o:'..x.......x.....', p:'x..x..x...x.x...'}, 'Tony Allen style: busy hats and ghost snares with a clave line.', {c:1, sig:'snare'}),
    G('amapiano', 'AMAPIANO', 'AFRICA', 'SOUTH AFRICA', 112, HAND, {k:'x...x...x...x...', s:'....x.......x...', h:S16, o:'x.....x...x..x..'}, 'Shaker 16ths with a syncopated "log drum" on O-HAT.', {c:1, sig:'ohat'}),
    G('gnawa', 'GNAWA', 'AFRICA', 'MOROCCO', 110, HAND, {k:'x.....x.....', h:'xx.xx.xx.xx.'}, 'The qraqeb castanet figure in triplet feel over a low drum.', {c:1, sig:'chat'}),

    /* Middle East */
    G('maqsum', 'MAQSUM', 'MIDEAST', 'EGYPT · LEVANT', 100, HAND, {k:'x.......x.......', s:'..x...x.....x...'}, 'D T - T D - T -. The most common Arabic pop rhythm. ' + DARBUKA + '.', {sig:'snare'}),
    G('baladi', 'BALADI', 'MIDEAST', 'EGYPT', 100, HAND, {k:'x.x.....x.......', s:'......x.....x...'}, 'D D - T D - T -. Also called masmoudi saghir. ' + DARBUKA + '.', {sig:'kick'}),
    G('saidi', 'SAIDI', 'MIDEAST', 'UPPER EGYPT', 104, HAND, {k:'x.....x.x.......', s:'..x.........x...'}, 'D T - D D - T -. The stick-dance rhythm. ' + DARBUKA + '.', {sig:'kick'}),
    G('malfuf', 'MALFUF', 'MIDEAST', 'EGYPT', 110, HAND, {k:'x.......x.......', s:'...x..x....x..x.'}, 'D - - T - - T -, a fast 2/4 entrance rhythm. ' + DARBUKA + '.', {sig:'snare'}),
    G('ayoub', 'AYOUB', 'MIDEAST', 'EGYPT · SUDAN', 110, HAND, {k:'x...x...x...x...', s:'......x.......x.', p:'...x.......x....'}, 'D - - k D - T -, the trance rhythm of zar. ' + DARBUKA + '.', {sig:'kick'}),

    /* South Asia */
    G('keherwa', 'KEHERWA', 'SASIA', 'NORTH INDIA', 96, HAND, {k:'x.x.........x...', s:'....x...x.....x.', p:'......x...x.....'}, 'Dha Ge Na Ti Na Ke Dhi Na, 8 beats. ' + TABLA + '.', {sig:'kick'}),
    G('dadra', 'DADRA', 'SASIA', 'NORTH INDIA', 80, HAND, {k:'xx.x..xx.x..', s:'..x..x..x..x', p:'....x.....x.'}, 'Dha Dhi Na Dha Ti Na, 6 beats, twice per pattern in triplet feel. ' + TABLA + '.', {sig:'kick'}),
    G('teentaal', 'TEENTAAL', 'SASIA', 'NORTH INDIA', 60, HAND, {k:'xxxxxxxxx....xxx', s:'x..xx..xx..xx..x', p:'.xx..xx..xx..xx.'}, 'The 16-beat cycle, one step per beat; the bass drops out in the khali section. ' + TABLA + '.', {sig:'kick'}),
    G('bhangra', 'BHANGRA DHOL', 'SASIA', 'PUNJAB', 96, HAND, {k:'x..x..x..x..', s:'..x..x..x..x'}, 'Dhol chaal: bass on the beat, treble on the swung offbeat.', {c:1, sig:'snare'}),

    /* Europe */
    G('polka', 'POLKA', 'EUROPE', 'CENTRAL EUROPE', 112, SOUL, {k:'x...x...x...x...', s:'..x...x...x...x.'}, 'Oom-pah: bass on the beat, snare on the offbeat.', {sig:'snare'}),
    G('motorik', 'MOTORIK', 'EUROPE', 'GERMANY · KRAUTROCK', 140, SOUL, {k:'x.......x.x.....', s:'....x.......x...', h:E8}, 'The steady Neu! beat (Klaus Dinger). Simple, relentless 8ths.', {c:1}),
    G('tarantella', 'TARANTELLA', 'EUROPE', 'SOUTHERN ITALY', 120, HAND, {k:'x.....x.....', s:'...x.....x..', h:'xxxxxxxxxxxx', p:'x..x..x..x..'}, 'Fast 6/8 tambourine dance in triplet feel.', {c:1, sig:'chat'}),
    G('tangos', 'TANGOS FLAMENCOS', 'EUROPE', 'SPAIN · FLAMENCO', 110, HAND, {k:'x.......x.....x.', s:'....x...x...x...', p:'..x...x...x...x.'}, 'Palmas on 2, 3 and 4 (SNARE), off-beat contratiempo claps (METAL), cajón bass.', {c:1, sig:'perc'}),

    /* Electronic: the crossbreed hosts, plus a few more */
    ...HOSTS.map(h => G(h.id, h.n, h.reg || 'ELEC', h.f || (h.reg ? 'INDUSTRIAL' : 'DANCE'), h.t, {g:h.g, k:h.kit}, {k:h.k, s:h.s, h:h.h, o:h.o, p:h.p}, h.note || 'Also a CROSSBREED style.', {w:h.w, c:h.c})),
    G('gabber', 'GABBER', 'ELEC', 'NETHERLANDS', 180, {g:'industrial', k:0}, {k:'x...x...x...x...', o:'..x...x...x...x.'}, 'Distorted four-on-the-floor at hardcore tempo.'),
    G('jersey', 'JERSEY CLUB', 'ELEC', 'NEW JERSEY', 140, {g:'bigbeat', k:0}, {k:'x...x...x.x...x.', s:'....x.......x...', h:E8}, 'The bouncing five-kick figure.', {c:1, sig:'kick'}),

    /* second dig (v20): more rock and metal, 12-count cycles, Korea, more Africa, Arabic and electronic */
    G('halfrock', 'HALF-TIME ROCK', 'USA', 'ROCK', 130, SOUL, {k:'x.........x.....', s:'........x.......', h:E8}, 'Backbeat only on 3, so the beat feels twice as slow.'),
    G('rock16', 'ROCK 16THS', 'USA', 'ROCK', 96, SOUL, {k:'x......xx.x.....', s:'....x.......x...', h:S16}, '16th hats with a kick that pushes into beat 3.'),
    G('skank', 'SKANK BEAT', 'USA', 'PUNK · HARDCORE', 180, SOUL, {k:'x...x...x...x...', s:'..x...x...x...x.'}, 'Kick on the beat, snare on every offbeat: the fast punk "polka".', {sig:'snare'}),
    G('blast', 'BLAST BEAT', 'USA', 'METAL · GRINDCORE', 190, SOUL, {k:'x.x.x.x.x.x.x.x.', s:'.x.x.x.x.x.x.x.x', h:E8}, 'Kick and cymbal together, snare in between, as fast as it goes.', {sig:'snare'}),
    G('dblkick', 'DOUBLE KICK', 'USA', 'METAL', 150, SOUL, {k:S16, s:'....x.......x...', h:'x...x...x...x...'}, 'Non-stop 16th kicks under a plain backbeat.', {sig:'kick'}),
    G('gallop', 'METAL GALLOP', 'EUROPE', 'UK · METAL', 160, SOUL, {k:'x.xxx.xxx.xxx.xx', s:'....x.......x...', h:'x...x...x...x...'}, 'An 8th and two 16ths on the kick: the galloping horse.', {sig:'kick'}),
    G('sesqui', 'SESQUIÁLTERA 6/8 + 3/4', 'LATIN', 'JOROPO · SON JAROCHO · GUAJIRA', 100, HAND, {k:'x.....x.....', h:'xxxxxxxxxxxx', p:'x..x..x.x.x.'}, 'Two bars of 6/8 felt against three of 3/4: accents on 1, 4, 7, 9 and 11 of 12.', {sig:'perc'}),
    G('bell5', '5-STROKE BELL 12/8', 'AFRICA', 'GHANA', 108, HAND, {k:'x.....x.....', h:'x..x..x..x..', p:'x.x.x..x.x..'}, 'The 2+2+3+2+3 bell (fume-fume), in triplet feel.', {sig:'perc'}),
    G('afrobeats', 'AFROBEATS', 'AFRICA', 'NIGERIA · GHANA POP', 106, SOUL, {k:'x..x..x...x.....', s:'....x.......x...', h:S16, p:'x..x..x...x.x...'}, 'Modern afro-pop: tresillo kick, shaker 16ths, a clave on top.', {c:1, sig:'kick'}),
    G('gqom', 'GQOM', 'AFRICA', 'SOUTH AFRICA · DURBAN', 126, {g:'industrial', k:0}, {k:'x..x..x...x..x..', o:'......x.......x.', h:'..x...x...x...x.'}, 'Broken tresillo kicks with no four on the floor, dark and sparse.', {c:1, sig:'kick'}),
    G('afrohouse', 'AFRO HOUSE', 'AFRICA', 'SOUTH AFRICA', 122, HAND, {k:'x...x...x...x...', h:S16, o:'..x...x...x...x.', p:'x..x..x...x.x...'}, 'Four on the floor under shaker, open conga offbeats and clave.', {c:1, sig:'perc'}),
    G('chiftetelli', 'CHIFTETELLI', 'MIDEAST', 'TURKEY · EGYPT', 100, HAND, {k:'x.........x.x...', s:'..x.x.x.x.....x.'}, 'D T T T T D D T with 3-3-2 accents (the fast 4/4 version). ' + DARBUKA + '.', {sig:'snare'}),
    G('zaffa', 'ZAFFA', 'MIDEAST', 'EGYPT', 96, HAND, {k:'x.........x.....', s:'..x...x.x...x.x.', p:'....x...........'}, 'D T k T T D T T, the Egyptian wedding procession. ' + DARBUKA + '.', {sig:'snare'}),
    G('ektaal', 'EKTAAL', 'SASIA', 'NORTH INDIA', 60, HAND, {k:'xxx.....x.x.', s:'....xx.x...x', p:'...x..x..x..'}, 'Dhin Dhin DhaGe TiRaKiTa Tu Na Kat Ta DhaGe TiRaKiTa Dhi Na: 12 beats, one per triplet. ' + TABLA + '.', {sig:'kick'}),
    G('bulerias', 'BULERÍAS / SOLEÁ', 'EUROPE', 'SPAIN · FLAMENCO', 74, HAND, {k:'.....x.....x', s:'ggxggxgxgxgx'}, 'Palmas on the 12-count compás, accents on 3, 6, 8, 10 and 12; each triplet is one count. Soleá is the same, slower.', {sig:'snare'}),
    G('seguiriya', 'SEGUIRIYA', 'EUROPE', 'SPAIN · FLAMENCO', 60, HAND, {k:'x......x....', s:'xgxgxggxggxg'}, 'Five uneven beats, 2+2+3+3+2, across 12 counts.', {sig:'snare'}),
    G('jig', 'IRISH JIG', 'EUROPE', 'IRELAND · BODHRÁN', 110, HAND, {k:'x..x..x..x..', h:'xxxxxxxxxxxx'}, 'Bodhrán 6/8: every triplet played, the beat on the low drum.', {c:1, sig:'chat'}),
    G('gutgeori', 'GUTGEORI', 'EASIA', 'KOREA · JANGGU', 80, HAND, {k:'x..x..x..x..', s:'x.x.....x...', p:'.....x.....x'}, 'Deong-gideok, kung, deoreoreo (roll on METAL), kung-gideok, kung, deoreoreo: the 12-count shaman rhythm.', {c:1, sig:'snare'}),
    G('jajinmori', 'JAJINMORI', 'EASIA', 'KOREA · JANGGU', 110, HAND, {k:'x..x..x..x..', s:'x.......x...'}, 'Deong, kung, kung-deok-kung: a faster 12-count jangdan.', {c:1, sig:'snare'}),
    G('jungle', 'JUNGLE', 'ELEC', 'UK', 170, {g:'bigbeat', k:1}, {k:'x.x.......x.....', s:'....x..x.x....x.', h:E8}, 'A chopped Amen at jungle tempo.', {c:1, sig:'snare'}),
    G('breaks', 'BREAKBEAT', 'ELEC', 'UK', 130, {g:'bigbeat', k:1}, {k:'x.x.......x.....', s:'....x.......x...', h:E8}, 'Funky breaks: the kick doubles on 1, then lands on the & of 3.'),
    G('juke', 'FOOTWORK / JUKE', 'ELEC', 'CHICAGO', 160, {g:'bigbeat', k:0}, {k:'x..x..x...x..x..', s:'....x.......x...', h:E8}, 'Tresillo kicks at 160 under a plain clap.', {c:1, sig:'kick'}),
    G('triphop', 'TRIP HOP', 'ELEC', 'UK · BRISTOL', 85, {g:'bigbeat', k:1}, {k:'x......x.x......', s:'....x.......x...', h:E8}, 'Slow, heavy, swung breakbeat.', {w:16}),
    G('speedgarage', 'SPEED GARAGE', 'ELEC', 'UK', 132, {g:'funk', k:1}, {k:'x...x...x...x...', s:'....x.......x...', h:'x..xx..xx..xx..x', o:'..x...x...x...x.'}, 'Four on the floor with shuffled UK garage hats.', {w:30, sig:'chat'}),
    G('drill', 'UK DRILL', 'ELEC', 'UK · LONDON', 142, {g:'bigbeat', k:0}, {k:'x.....x...x..x..', s:'........x....x..', h:E8}, 'Sliding 808 kicks and a late second snare.', {c:1, sig:'snare'}),
    /* third dig (v21): industrial subgenres and more dance subgenres */
    G('newbeat', 'NEW BEAT', 'INDUST', 'BELGIUM', 110, {g:'industrial', k:1}, {k:'x...x...x...x...', s:'....x.......x...', h:'..x...x...x...x.'}, 'Late-80s Belgian slowed-down EBM: heavy four on the floor at about 110.'),
    G('elind', 'ELECTRO-INDUSTRIAL', 'INDUST', 'CANADA · EUROPE', 118, {g:'industrial', k:2}, {k:'x..x......x..x..', s:'....x..g....x..g', h:'x.x.x.x.x.x.x.x.', p:'..x.....x..x....'}, 'Broken, mechanical kick and snare with metal hits, in the Skinny Puppy / Front Line Assembly vein.', {c:1, sig:'kick'}),
    G('aggrotech', 'AGGROTECH', 'INDUST', 'GERMANY · MEXICO', 135, {g:'industrial', k:1}, {k:'x...x...x...x.xx', s:'....x.......x...', h:'..x...x...x...x.'}, 'Hard four on the floor with kick rolls at the end of the bar.', {c:1}),
    G('ndh', 'INDUSTRIAL METAL', 'INDUST', 'GERMANY · USA', 115, {g:'industrial', k:0}, {k:'x.x.x.x.x.x.x.x.', s:'....x.......x...', h:'x...x...x...x...'}, 'Marching 8th-note kicks under a huge backbeat (Neue Deutsche Härte style).', {c:1, sig:'kick'}),
    G('rnoise', 'RHYTHMIC NOISE', 'INDUST', 'GERMANY · BELGIUM', 140, {g:'industrial', k:0}, {k:'x..x..x.x..x..x.', p:'x...x...x...x...'}, 'Distorted tresillo kicks against a steady metal pulse; power noise.', {c:1, sig:'kick'}),
    G('indtechno', 'INDUSTRIAL TECHNO', 'INDUST', 'BERLIN · UK', 135, {g:'industrial', k:2}, {k:'x...x...x...x...', h:'.xxx.xxx.xxx.xxx', p:'..x...x...x...x.'}, 'Pounding kick with rumbling 16ths and offbeat metal.', {c:1}),
    G('junkmetal', 'JUNKYARD METAL', 'INDUST', 'GERMANY · UK', 96, {g:'junk', k:0}, {k:'x..x..x...x.x...', p:'x.x.xx.x.xx.x.x.'}, 'Scrap-metal percussion over a clave-shaped kick, in the Einstürzende Neubauten / Test Dept spirit.', {c:1, sig:'perc'}),
    G('witchhouse', 'WITCH HOUSE', 'INDUST', 'USA', 70, {g:'industrial', k:0}, {k:'x.........x.....', s:'........x.......', h:'x..x..x.x..x..x.'}, 'Slow, dragging half-time with tresillo hats.', {c:1}),
    G('acidhouse', 'ACID HOUSE', 'ELEC', 'CHICAGO', 124, {g:'bigbeat', k:2}, {k:'x...x...x...x...', s:'....x.......x...', h:S16}, 'Four on the floor, clap on 2 and 4, straight 16th hats under the 303.'),
    G('dubtechno', 'DUB TECHNO', 'ELEC', 'BERLIN', 122, {g:'industrial', k:0}, {k:'x...x...x...x...', h:'..x...x...x...x.', p:'...x.....x.....x'}, 'Soft four on the floor with an echoing off-beat chord stab on METAL.', {c:1}),
    G('minimal', 'MINIMAL TECHNO', 'ELEC', 'GERMANY', 126, {g:'idm', k:1}, {k:'x...x...x...x...', h:'..x...x...x...x.', p:'x..x..x..x..x...'}, 'A rim click every 3 steps drifts against the four on the floor.', {c:1, sig:'perc'}),
    G('liquid', 'LIQUID DRUM & BASS', 'ELEC', 'UK', 174, {g:'bigbeat', k:1}, {k:'x.........x.....', s:'....x..g.g..x...', h:'x.xxx.xxx.xxx.xx'}, 'Two-step with ghost snares and shuffling hats.', {c:1, sig:'snare'}),
    G('breakcore', 'BREAKCORE', 'ELEC', 'UK · USA', 180, {g:'idm', k:2}, {k:'x.x.......xx.x..', s:'....x..xxx..xxxx', h:E8}, 'A chopped Amen with machine-gun snare rolls.', {c:1, sig:'snare'}),
    G('glitch', 'GLITCH', 'ELEC', 'IDM', 100, {g:'idm', k:0}, {k:'x....x.....x.x..', s:'....x..xx....x.x', h:'x..x.x..x...xx..'}, 'Stuttering, off-grid IDM hits.', {c:1}),
    G('drillnbass', 'DRILL \'N\' BASS', 'ELEC', 'UK · IDM', 180, {g:'idm', k:1}, {k:'x..x..x...x..x..', s:'....x.xx.x..xxxx', h:S16}, 'Hyperactive breakbeat programming in the Squarepusher vein.', {c:1, sig:'snare'}),
    /* fourth dig (v22): classic electro family */
    G('electro808', 'ELECTRO 808', 'ELEC', 'NEW YORK · 1982', 120, {g:'funk', k:2}, {k:'x......x..x.....', s:'....x.......x...', h:'xx.xxx.xxx.xxx..', o:'...............x', p:'..x..x....x..x..'}, 'Classic 808 electro: kick woven around a plain backbeat, holey 16th hats, open hat on the last step, busy cowbell on METAL.', {c:1, sig:'kick'}),
    G('electrofunk', 'ELECTRO-FUNK', 'ELEC', 'NEW YORK · MID-80s', 108, {g:'funk', k:2}, {k:'x..x..x...x..x..', s:'....x.......x..g', h:S16}, 'Mantronix-era drum-machine funk: tresillo kicks, 16th hats, a flam before the bar ends.', {c:1, sig:'kick'}),
    G('miamibass', 'MIAMI BASS', 'ELEC', 'MIAMI', 132, {g:'bigbeat', k:0}, {k:'x.....x...x...x.', s:'....x.......x...', h:'xx.xxx.xxx.xxx.x', o:'..x.......x.....', p:'..x...x...x...x.'}, 'Booming 808 kicks, snare and clap together, swung 16th hats, zaps on the 8ths.', {c:1, w:24, sig:'kick'}),
    G('detroitelectro', 'DETROIT ELECTRO', 'ELEC', 'DETROIT', 130, {g:'funk', k:2}, {k:'x..x..x...x..x..', s:'....x.......x...', h:S16, p:'...x.......x....'}, 'Fast, cold machine electro in the Drexciya and Aux 88 vein.', {c:1, sig:'kick'}),
    G('freestyle', 'FREESTYLE', 'ELEC', 'NEW YORK · MIAMI LATIN', 118, {g:'funk', k:2}, {k:'x..x..x...x.....', s:'....x.......x...', h:S16, p:'x..x..x...x.x...'}, '80s Latin freestyle: syncopated 808 kick, claps on 2 and 4, clave on top.', {c:1, sig:'perc'}),
    G('electroclash', 'ELECTROCLASH', 'ELEC', 'NEW YORK · BERLIN', 125, {g:'funk', k:2}, {k:'x...x...x...x...', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.', p:'..x...x...x...x.'}, 'Early-2000s retro drum machine: stiff four on the floor, 8th hats, offbeat cowbell.', {c:1}),
    /* fifth dig (v23): go-go, new jack swing, Caribbean, highlife, partido alto, taiko, more dance */
    G('gogo', 'GO-GO', 'USA', 'WASHINGTON DC', 96, SOUL, {k:'x......x..x.....', s:'....x.......x...', h:'x..xx..xx..xx..x', o:'......x.x.....x.', p:'x.x.x.x.x.x.x.x.'}, 'The DC "pocket": swung 16ths, cowbell on METAL, congas on O-HAT, in the Chuck Brown tradition.', {c:1, w:30, sig:'perc'}),
    G('newjack', 'NEW JACK SWING', 'USA', 'R&B · LATE 80s', 104, SOUL, {k:'x.....x...x..x..', s:'....x.......x...', h:'x.xxx.xxx.xxx.xx'}, 'Hard-swung drum machine R&B in the Teddy Riley mould.', {c:1, w:40, sig:'kick'}),
    G('calypso', 'CALYPSO', 'CARIB', 'TRINIDAD', 110, SOUL, {k:'x..x....x..x....', s:'..x...x...x...x.', h:E8}, 'Bouncy two-beat feel: kick pickups, snare on the offbeats.', {c:1, sig:'snare'}),
    G('soca', 'SOCA', 'CARIB', 'TRINIDAD', 156, SOUL, {k:'x...x...x...x...', s:'....x..x....x..x', h:S16, o:'..x...x...x...x.'}, 'Fast four on the floor with snare pickups into each backbeat.', {c:1, sig:'snare'}),
    G('merengue', 'MERENGUE', 'CARIB', 'DOMINICAN REPUBLIC', 150, HAND, {k:'x.......x.......', s:'.....x.x.....x.x', h:'x.xxx.xxx.xxx.xx'}, 'Güira scraping 16ths on C-HAT; tambora low on 1 with pickups back into it.', {c:1, sig:'chat'}),
    G('highlife', 'HIGHLIFE', 'AFRICA', 'GHANA', 110, SOUL, {k:'x.......x.......', s:'....x.......x...', h:E8, p:'x..x..x...x.x...'}, 'Ghana\'s dance-band music rides on the bell pattern Cubans call clave.', {c:1, sig:'perc'}),
    G('partidoalto', 'PARTIDO ALTO', 'BRAZIL', 'SAMBA', 100, HAND, {k:'....x.......x...', h:S16, p:'.x.x..x.x.x..x.x'}, 'Seven strokes over two beats of 2/4 each way, alternating on-beats and upbeats, over pandeiro 16ths.', {c:1, sig:'perc'}),
    G('taiko', 'TAIKO', 'EASIA', 'JAPAN', 100, HAND,
      {k:'x.......x.x.x...x.......x...x...x.x.x.......x...', s:'....g...............g...................g.......'},
      'Three bars of kuchi shōga: don (tsu) doko don, don (tsu) don kon, doko don (tsu) don. KICK is the drum centre, SNARE the soft tsu.', {sig:'kick'}),
    G('italo', 'ITALO DISCO', 'ELEC', 'ITALY', 120, {g:'funk', k:2}, {k:'x...x...x...x...', s:'....x.......x...', h:S16, p:'..........x.x.x.'}, 'Drum-machine disco with 16th hats and syndrum fills on METAL.', {c:1}),
    G('bmore', 'BALTIMORE CLUB', 'ELEC', 'BALTIMORE', 130, {g:'bigbeat', k:0}, {k:'x...x...x.x.x...', s:'....x.......x...', h:E8}, 'Chopped breaks over bouncing 808 kicks, the parent of Jersey club.', {c:1, sig:'kick'}),
    G('grime', 'GRIME', 'ELEC', 'UK · LONDON', 140, {g:'bigbeat', k:0}, {k:'x......x..x.....', s:'........x.......', h:E8}, 'Cold 140 beats with a half-time snare.', {c:1}),
    G('phonk', 'PHONK', 'ELEC', 'MEMPHIS · ONLINE', 130, {g:'bigbeat', k:0}, {k:'x..x......x.....', s:'....x.......x...', h:S16, p:'x..x..x...x.x...'}, 'Memphis-rap drums with a cowbell riff on METAL.', {c:1, w:20, sig:'perc'}),
    /* drumline (v37): marching percussion. KICK bass drums, SNARE snare line, C-HAT rim clicks, O-HAT tenors, METAL cymbals */
    G('streetbeat', 'STREET BEAT', 'USA', 'DRUMLINE', 116, SOUL, {k:'x.....x...x.....', s:'xggxggxgxggxggxg', h:'..x.......x.....', o:'.....x.......x..', p:'....x.......x...'}, 'A basic marching street beat: accented snare taps in a 3-3-2 shape, bass drums under it, cymbal crashes on 2 and 4.', {c:1, sig:'snare'}),
    G('hbcu', 'HBCU CADENCE', 'USA', 'DRUMLINE', 96, SOUL, {k:'x..x..x...x.x...', s:'....x..g.g..x.gg', h:'xx.xx.xx.xx.xx.x', o:'.x.x...x.x.x...x', p:'....x.......x...'}, 'A heavy, funky, swung stand cadence in the Southern HBCU style: split bass drums, a fat backbeat, tenors answering.', {c:1, w:30, sig:'kick'}),
    G('corps', 'CORPS CADENCE', 'USA', 'DRUMLINE', 120, SOUL, {k:'x.xx..x.x.xx..x.', s:'xgggxggxggxgxggg', o:'..x.xx....x.xx..', p:'x...............'}, 'Tight drum-corps 16ths: accented snare grid, bass drum split runs, tenor sweeps.', {c:1, sig:'snare'}),
    G('shufflecad', 'SHUFFLE CADENCE', 'USA', 'DRUMLINE', 108, SOUL, {k:'x..x..x..x..', s:'x.xg.xx.xg.x', o:'..x.....x...', p:'...x.....x..'}, 'A swung, triplet-feel cadence for stands and parades.', {c:1, sig:'snare'}),
    /* more drumline (v43): written-out phrases of two to four bars, each with its own variation and ending (ph = play as written) */
    G('battle', 'BATTLE CADENCE', 'USA', 'DRUMLINE', 150, SOUL, {
      k:J('x.....x...x.....', 'x..x..x...x..x..', 'x...x...x.x.x...', 'x...x...x...xxxx'),
      s:J('xgxxgxxgxgxgxxxx', 'xxxxgxxgxgxxxxxx', 'x...x...x.x.x...', 'xxxxxxxxxxxxxxxx'),
      o:J('....x.......x...', '..x.x.x...x.x.x.', 'x...x...x.x.x...', '........xxxxxxxx'),
      p:J('x...............', '................', 'x...x...........', '................')},
      'What drumlines play when they face off, as at HBCU games: fast snare runs and rimshots, a stop-start bar of unison hits, then a machine-gun roll back to the top.', {c:1, ph:1, sig:'snare'}),
    G('rolloff', 'ROLL-OFF', 'USA', 'DRUMLINE', 120, SOUL, {
      k:J('x.......x.......', 'x...x...x...x...'), s:J('x.x.x.x.xxxxxxxx', 'x...x...x...x...'),
      o:J('................', 'x...x...x...x...'), p:J('................', 'x...........x...')},
      'The two-bar call that starts the band: snare taps into a roll, then four unison hits from the whole line.', {c:1, ph:1, sig:'snare'}),
    G('slowmarch', 'SLOW MARCH', 'USA', 'DRUMLINE', 72, SOUL, {
      k:J('x.......x.......', 'x.......x.......', 'x.......x.......', 'x...x...x...x...'),
      s:J('....g.gxx...x...', '....g.gxx.x.x...', '....g.gxx...x...', 'xxxxxxxxx...x.x.'),
      o:J('................', '................', '................', '........x...x...'),
      p:J('x...............', '................', 'x...............', '................')},
      'A slow procession beat: bass drums on the steps, a drag into beat 3 on the snares, a long roll in bar 4.', {c:1, ph:1, sig:'snare'}),
    G('quickmarch', 'MILITARY MARCH', 'USA', 'DRUMLINE', 120, SOUL, {
      k:J('x.......x.......', 'x.......x.......', 'x.......x.......', 'x.......x...x...'),
      s:J('x.gxx.gxx.x.x.g.', 'x.gxx.gxx.xxx.x.', 'x.gxx.gxx.x.x.g.', 'xxxxxxxxx.x.xxx.'),
      o:J('................', '..........x.x...', '................', '........x.x.x...'),
      p:J('x...............', '........x.......', 'x...............', '............x...')},
      'A quick march in two: left-right bass drums, a busy snare part with taps between the accents.', {c:1, ph:1, sig:'snare'}),
    G('bayou', 'BAYOU STREET CADENCE', 'USA', 'DRUMLINE', 100, SOUL, {
      k:J('x......xx.......', 'x......xx.....x.', 'x......xx.......', 'x......x........'),
      s:J('x.gxg.x.gxg.x.x.', 'x.gxg.x.gxgxx.x.', 'x.gxg.x.gxg.x.x.', 'x.gxg.x.xxxxxxxx'),
      o:J('................', '..............x.', '................', '........x.x.x.x.'),
      p:J('....x.......x...', '....x.......x...', '....x.......x...', 'x...............')},
      'New Orleans second-line feel played by a marching line: clave-shaped snare, bass drum pickup into 3, cymbals on 2 and 4.', {c:1, ph:1, w:24, sig:'snare'}),
    G('standtune', 'HALFTIME STAND TUNE', 'USA', 'DRUMLINE', 76, SOUL, {
      k:J('x..x......x..x..', 'x..x......x..x.x', 'x..x......x..x..', 'x..x....x.x.x...'),
      s:J('........x.......', '........x.....g.', '........x.......', '........x...xxxx'),
      h:J('x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.........'),
      o:J('...x.....x.x....', '...x.....x.x..x.', '...x.....x.x....', '........x.xxx...'),
      p:J('x.......x.......', '........x.......', 'x.......x.......', '........x.......')},
      'A slow, heavy groove for the stands: rim clicks keep time, the snare lands on 3, bass drums and tenors fill the pocket.', {c:1, ph:1, w:30, sig:'kick'}),
    G('flamcad', 'FLAM CADENCE', 'USA', 'DRUMLINE', 116, SOUL, {
      k:J('x.....x.........', 'x...x...x...x...', 'x.....x.........', 'x...x...x...xxxx'),
      s:J('x.gx.gxgx.gx.gxg', 'xgxgxgxgxgxgxgxg', 'x.gx.gxgx.gx.gxg', 'x.gx.gxgxxxxxxxx'),
      o:J('...x.......x....', '................', '...x.......x....', '........xxxx....'),
      p:J('x...............', '................', 'x...............', '................')},
      'Rudiment workout: flam accents in a 3-3-2 shape, a bar of flam taps, then a roll out. Each flam\'s grace note is the soft hit just before the accent.', {c:1, ph:1, sig:'snare'}),
    G('tenorbreak', 'TENOR & BASS BREAK', 'USA', 'DRUMLINE', 110, SOUL, {
      k:J('..x...x..x...x..', 'x...x...x.x.....', '..x...x..x...x..', '........x.x.x.x.'),
      s:J('................', '................', '................', '............xxxx'),
      h:J('x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', 'x...x...........'),
      o:J('x.x.xx..x..x.x..', 'x.xx..x.x..xx.x.', 'x.x.xx..x..x.x..', 'xxxxxxxx........'),
      p:J('................', '................', '................', '............x...')},
      'The snares drop out to clicks while tenors (O-HAT) and bass drums trade lines; the snares crash back in at the end.', {c:1, ph:1, sig:'ohat'}),
    G('corps68', '6/8 CORPS CADENCE', 'USA', 'DRUMLINE', 100, SOUL, {
      k:J('x.....x.....', 'x.....x..x..', 'x.....x.....', 'x.....x..x.x'),
      s:J('x.gx.gx.gx.g', 'x.gxgxx.gxgx', 'x.gx.gx.gx.g', 'xxxxxxxxxx.x'),
      o:J('............', '......x.xx.x', '............', '......xxx...'),
      p:J('x...........', '............', 'x...........', '............')},
      'A rolling compound-time cadence in triplet feel: accents on each beat with taps between, tenors answering in bar 2.', {c:1, ph:1, tri1:1, sig:'snare'}),
    G('callresp', 'CALL AND RESPONSE', 'USA', 'DRUMLINE', 112, SOUL, {
      k:J('x...............', 'x...............', 'x.xxx.x.x.xxx...', 'x.xxx.x.xxxxx.x.'),
      s:J('x.xxx.x.x.xxx...', '................', '................', 'x.xxx.x.xxxxx.x.'),
      h:J('x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', '................'),
      o:J('................', 'x.xxx.x.x.xxx...', '................', 'x.xxx.x.xxxxx.x.'),
      p:J('................', '................', '................', 'x...........x...')},
      'Snares call in bar 1, tenors answer in bar 2, bass drums in bar 3, and the whole line plays it together in bar 4.', {c:1, ph:1, sig:'snare'}),
    G('hiphopcad', 'HIP HOP CADENCE', 'USA', 'DRUMLINE', 92, SOUL, {
      k:J('x......x..x.....', 'x......x..x..x..', 'x......x..x.....', 'x......x........'),
      s:J('....x.......x...', '....x.......x..g', '....x.......x...', '....x...x.xxxxxx'),
      h:J('x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.........'),
      o:J('.x.....x.x....x.', '.x.....x.x..x.x.', '.x.....x.x....x.', '........x.x.x.x.'),
      p:J('x...............', '................', 'x...............', '................')},
      'A boom-bap beat played by a marching line: rim clicks as the hats, tenors filling the gaps, a snare run into the top.', {c:1, ph:1, w:24, sig:'kick'}),
    /* more punk (v43): four-bar phrases with a fill in bar 4 */
    G('poppunk', 'POP-PUNK', 'USA', 'PUNK', 180, SOUL, {
      k:J('x.....x.x.x.....', 'x.....x.x.x...x.', 'x.....x.x.x.....', 'x.......x...x...'),
      s:J('....x.......x...', '....x.......x...', '....x.......x...', '....x...xxxxxxxx'),
      h:J('x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.........'),
      o:J('................', '..............x.', '................', '................')},
      'Fast, bouncy rock beat with an extra kick on the & of 3, an open hat into bar 3 and a snare roll in bar 4.', {c:1, ph:1}),
    G('hardcore', 'HARDCORE', 'USA', 'PUNK · HARDCORE', 190, SOUL, {
      k:J('x...x...x...x...', 'x...x...x...x...', 'x.......x.......', 'x.......x...x...'),
      s:J('..x...x...x...x.', '..x...x...x...x.', '........x.......', '........xxxxxxxx'),
      h:J('x...x...x...x...', 'x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.........'),
      o:J('................', '................', 'x...............', '................')},
      'Two bars of the fast skank beat, a half-time breakdown bar, then a snare roll back in.', {c:1, ph:1, sig:'snare'}),
    G('downstroke', 'DOWNSTROKE PUNK', 'USA', 'PUNK', 176, SOUL, {
      k:J('x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', 'x...x...x.x.x.x.'),
      s:J('....x.......x...', '....x.......x...', '....x.......x...', '....x...x.xxxxxx'),
      h:J('x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.........')},
      'Relentless early-punk drive: kick on every beat, backbeat on 2 and 4, straight 8th hats like guitar downstrokes.', {c:1, ph:1}),
  ];
  const ORDER = Object.keys(REG);
  LIB.sort((a, b) => ORDER.indexOf(a.r) - ORDER.indexOf(b.r));   // keeps each region together in the list

  /* style categories (v26): browse by what a groove is, not only where it is from */
  const CATS = {
    'JAZZ':                ['swing', 'twofeel', 'jshuf', 'bebop'],
    'BLUES & SHUFFLE':     ['bshuf', 'slowblues', 'chishuf', 'dshuf', 'train'],
    'FUNK & SOUL':         ['funk16', 'funkydrummer', 'purdie', 'motown', 'secondline', 'gogo', 'newjack'],
    'DRUMLINE':            ['streetbeat', 'hbcu', 'corps', 'shufflecad', 'battle', 'rolloff', 'slowmarch', 'quickmarch', 'bayou', 'standtune', 'flamcad', 'tenorbreak', 'corps68', 'callresp', 'hiphopcad'],
    'ROCK & POP':          ['rock', 'rock16', 'halfrock', 'motorik', 'bodiddley'],
    'PUNK & METAL':        ['punk', 'poppunk', 'downstroke', 'hardcore', 'skank', 'blast', 'dblkick', 'gallop'],
    'HIP HOP & TRAP':      ['boombap', 'trap', 'drill', 'phonk'],
    'AFRO-CUBAN & LATIN':  ['son32', 'son23', 'rumba', 'tresillo', 'habanera', 'cinquillo', 'chacha', 'bembe', 'cumbia', 'sesqui', 'merengue'],
    'BRAZILIAN':           ['bossa', 'samba', 'baiao', 'partidoalto'],
    'REGGAE & CARIBBEAN':  ['onedrop', 'rockers', 'steppers', 'ska', 'dembow', 'calypso', 'soca'],
    'AFRICAN':             ['bell44', 'bell5', 'afrobeat', 'afrobeats', 'highlife', 'gnawa', 'amapiano', 'gqom', 'afrohouse'],
    'ARABIC':              ['maqsum', 'baladi', 'saidi', 'malfuf', 'ayoub', 'chiftetelli', 'zaffa'],
    'INDIAN':              ['keherwa', 'dadra', 'teentaal', 'ektaal', 'bhangra'],
    'EAST ASIAN':          ['taiko', 'gutgeori', 'jajinmori'],
    'FOLK & FLAMENCO':     ['polka', 'tarantella', 'jig', 'tangos', 'bulerias', 'seguiriya'],
    'DISCO & HOUSE':       ['disco', 'house', 'acidhouse', 'italo', 'speedgarage'],
    'TECHNO':              ['techno', 'dubtechno', 'minimal'],
    'ELECTRO':             ['electro', 'electro808', 'electrofunk', 'miamibass', 'detroitelectro', 'freestyle', 'electroclash'],
    'BREAKS & BASS':       ['amen', 'bigbeat', 'breaks', 'triphop', 'jungle', 'dnb', 'liquid', 'dubstep', '2step', 'grime'],
    'CLUB & HARDCORE':     ['jersey', 'bmore', 'juke', 'gabber'],
    'INDUSTRIAL & EBM':    ['ebm', 'industrial', 'newbeat', 'elind', 'aggrotech', 'ndh', 'rnoise', 'indtechno', 'junkmetal', 'witchhouse'],
    'IDM & GLITCH':        ['idm', 'glitch', 'drillnbass', 'breakcore'],
  };
  const CAT_NAMES = Object.keys(CATS);
  LIB.forEach(g => { g.cat = CAT_NAMES.find(c => CATS[c].includes(g.id)) || 'OTHER'; });
  const BY_STYLE = LIB.slice().sort((a, b) => CAT_NAMES.indexOf(a.cat) - CAT_NAMES.indexOf(b.cat));

  /* ---------- turning strings into steps ---------- */
  const val = ch => ch === 'x' || ch === 'X' ? 1 : ch === 'g' ? GH : 0;
  function parse(str, tri){
    if (!str) return null;
    const a = [...str].map(val);
    if (!tri) return a;
    const out = [];
    for (let i = 0; i < a.length; i += 3) out.push(a[i], a[i + 1] || 0, a[i + 2] || 0, 0);   // 3 triplets, then the empty 4th step
    return out;
  }
  const TK = {kick:'k', snare:'s', chat:'h', ohat:'o', perc:'p', tom:'T', crash:'C'};   // T, C: capitals, as hosts already use t and c for other things
  function bars(g){
    const lens = Object.values(g.pat).filter(Boolean).map(s => s.length);
    const tri = !!g.tri1 || lens.every(n => n % 12 === 0 && n % 16 !== 0);   // tri1: a written-out triplet phrase whose length also divides by 16
    const tr = {};
    IDS.forEach(id => { tr[id] = parse(g.pat[TK[id]], tri); });
    const n = Math.max(...IDS.map(id => tr[id] ? tr[id].length : 16)), out = [];
    for (let b = 0; b < n / 16; b++) out.push(Object.fromEntries(IDS.map(id => [id, tr[id] ? fit(tr[id], n).slice(b * 16, b * 16 + 16) : Array(16).fill(0)])));
    return {tri, bars:out};
  }
  LIB.forEach(g => Object.assign(g, bars(g)));
  const byId = Object.fromEntries(LIB.map(g => [g.id, g]));
  const has = a => a.some(v => v);

  /* triplet grooves heard straight: the last triplet of each beat becomes the dotted 16th (step 4 of the beat) */
  function straighten(pg){
    const o = blank(16);
    IDS.forEach(id => pg[id].forEach((v, i) => { if (!v) return; const s = i % 4, j = i - s + (s === 2 ? 3 : s); o[id][j] = Math.max(o[id][j], v); }));
    return o;
  }
  /* straight dance parts heard in triplet feel: the 4th step of each beat moves onto the last triplet */
  function triify(pg){
    const o = blank(16);
    IDS.forEach(id => pg[id].forEach((v, i) => { if (!v) return; const j = i % 4 === 3 ? i - 1 : i; o[id][j] = Math.max(o[id][j], v); }));
    return o;
  }

  /* ---------- crossbreed one pattern ---------- */
  const CARRY = {5:.15, 4:.35, 3:.55, 2:.75, 1:.95};
  const CARRY_TXT = {5:'DANCE', 4:'A TASTE', 3:'HALF', 2:'DEEP', 1:'ALL IN'};
  const hostOf = () => HOSTS[(ui.libHost || 0) % HOSTS.length];
  const hostPage = h => Object.fromEntries(IDS.map(id => [id, parse(h[TK[id]], false) || Array(16).fill(0)]));
  function breed(src, h, c, tri){
    let H = hostPage(h);
    if (tri) H = triify(H);
    const P = x => rnd() < x, sig = src.sig, S2 = src.pg, o = {};
    /* kick: the dance floor stays; the source adds its own kicks as DEFCON drops */
    o.kick = H.kick.slice();
    S2.kick.forEach((v, i) => { if (v && !o.kick[i] && P(sig === 'kick' ? .3 + c * .7 : c * .85)) o.kick[i] = v; });
    if (h.loose && c > .5) o.kick = o.kick.map((v, i) => i === 0 || S2.kick[i] ? (v || S2.kick[i]) : (v && P(1 - c) ? v : 0));
    o.kick[0] = 1;
    /* snare: the backbeat stays (IDM can lose it), the source's syncopation and ghosts come in */
    o.snare = H.snare.slice();
    if (h.loose && c > .6) o.snare = o.snare.map(v => v && P(.5) ? v : 0);
    S2.snare.forEach((v, i) => { if (v && !o.snare[i] && (sig === 'snare' || P(.2 + c * .8))) o.snare[i] = v; });
    /* hats: the source's hat or ride line replaces the dance hats more often as DEFCON drops */
    const takeHat = has(S2.chat) && (sig === 'chat' || P(.15 + c * .85));
    o.chat = takeHat ? S2.chat.map((v, i) => v || (H.chat[i] && P(.5 - c * .5) ? H.chat[i] : 0)) : H.chat.slice();
    o.ohat = H.ohat.map((v, i) => v && !(takeHat && S2.chat[i] && c > .5) ? v : 0);
    S2.ohat.forEach((v, i) => { if (v && (sig === 'ohat' || P(c))) o.ohat[i] = v; });
    /* metal: the source's bell, clave or tambourine; it is often the signature */
    o.perc = S2.perc.map(v => v && (sig === 'perc' || P(.55 + c * .45)) ? v : 0);
    if (!has(o.perc)){
      if (has(S2.chat) && !takeHat) o.perc = S2.chat.map(v => v && P(.35 + c * .5) ? v : 0);   // the source's hat line moves to METAL
      else if (c < .5) o.perc = H.perc.slice();
    }
    o.chat = o.chat.map((v, i) => o.ohat[i] ? 0 : v);   // one hat at a time, like a real hi-hat
    return o;
  }
  function sourceOf(g, b, tri){
    const pg = g.bars[b % g.bars.length];
    return {pg: g.tri && !tri ? straighten(pg) : pg, sig: g.sig || (has(g.bars[0].perc) ? 'perc' : 'snare')};
  }

  /* ---------- putting a groove into the machine ----------
     Goes through generate() so the bass, the song and the history update exactly as they do for NEW BEAT. */
  function install(pages, vary, fill){
    pages.forEach(pg => lanes(pg, 16));   // crossbred bars are built lane by lane: give them TOMS and CRASH
    const n = S.len / 16, M = blank(S.len);
    for (let p = 0; p < n; p++){ const pg = pages[p % pages.length]; IDS.forEach(id => M[id].splice(p * 16, 16, ...pg[id])); }
    if (vary) for (let p = pages.length; p < n; p++) mutate(M, 1 + Math.round(chaos() * 2), p * 16, p * 16 + 16);
    const _ph = pushHistory;
    pushHistory = function(){
      pushHistory = _ph;
      IDS.forEach(id => { if (!S.locks[id]) S.main[id] = M[id].slice(); });
      if (fill){ S.roles[fill.p] = 'FILL'; S.base[fill.p] = fill.plain; }   // RESET on that pattern takes the fill back out
      return _ph.apply(this, arguments);
    };
    installing = true;
    try { generate(); } finally { pushHistory = _ph; installing = false; }
  }
  /* the original's sound: the kit made for the groove, or the one picked for it in step 1's SOUND (kept per groove) */
  const oKitOf = g => ((ui.libOKits || {})[g.id]) || (typeof g.kit === 'object' ? {g:g.kit.g, k:g.kit.k} : {g:'funk', k:Math.max(ROOT0, kitIdx(suggested(g)[0] || 'SOUL'))});
  function useKit(g){ const o = oKitOf(g); S.genre = o.g; S.kit = o.k; }
  function oKitList(g){
    const out = [], seen = new Set(), fits = new Set(suggested(g).map(kitIdx)), d = oKitOf({...g, id:'\u0000'});
    const add = (gg, k, tag) => { const key = gg + ':' + k; if (!seen.has(key) && KITS[gg][k]){ seen.add(key); out.push({g:gg, k, tag}); } };
    add(d.g, d.k, 'MADE FOR IT');
    suggested(g).forEach(nm => add('funk', kitIdx(nm), '★ FITS'));
    WORLD.forEach(nm => { const k = kitIdx(nm); add('funk', k, fits.has(k) ? '★ FITS' : 'WORLD'); });
    Object.keys(KITS).forEach(gg => KITS[gg].forEach((_, k) => { if (gg !== 'funk' || k < ROOT0) add(gg, k, GENRES[gg].name); }));
    return out;
  }
  /* the SOUND button: the kits that suit the last loaded groove, the style's own kits, then every other world kit */
  function soundList(){
    const g = byId[ui.libLast] || cur(), out = [], seen = new Set();
    const add = (gg, k) => { const key = gg + ':' + k; if (k >= 0 && !seen.has(key)){ seen.add(key); out.push({g:gg, k}); } };
    const home = ui.libHome || (S.genre !== 'funk' || S.kit < ROOT0 ? S.genre : null);   // a crossbreed's dance kits come first
    if (home) KITS[home].forEach((_, i) => add(home, i));
    suggested(g).forEach(nm => add('funk', kitIdx(nm)));
    WORLD.forEach(nm => add('funk', kitIdx(nm)));
    return out;
  }
  const clampT = t => Math.max(60, Math.min(200, t));
  const homeOf = g => [...new Set([g.f, g.r === 'USA' ? 'USA' : ''])].filter(x => x && x !== g.n && x !== g.cat).join(' · ');   // genre and place, without repeating the name or category
  const srcOf = (g, o) => Object.assign({id:g.id, n:g.n, cat:g.cat, det:homeOf(g)}, o);
  function loadOriginal(g, def = 5){
    S.defcon = def;   // originals load at DEFCON 5, as written; NEW BEAT may ask for a varied one
    useKit(g);
    S.tempo = clampT(g.t); S.swing = g.tri ? TRI : (g.w || 0);
    ui.libFill = famOf(g); ui.libLast = g.id; ui.libHome = typeof g.kit === 'object' ? g.kit.g : null;
    const P = phrase(g);
    S.len = P.pages.length * 16;   // the groove sets its own length (v43)
    if (def < 5) P.pages.forEach((pg, p) => { mutate(pg, Math.round(1 + chaos() * 5), 0, 16); if (g.tri) P.pages[p] = triify(pg); });
    S.src = srcOf(g, {k:'lib', lib:true, ver:def < 5 ? `VARIED · DEFCON ${def}` : 'ORIGINAL'});
    install(P.pages, false, P.fill); stampSrc(); touchHistory();
    ui.libNow = `${g.n} · ORIGINAL`; ui.libPlay = {id:g.id, mode:'orig'};
    log(`${g.n} · ${S.tempo} BPM · ${S.len / 16} BARS${g.tri ? ' · TRIPLET FEEL' : ''}`);
  }
  function crossbreed(g){
    const h = hostOf(), c = CARRY[S.defcon], tri = g.tri && c >= .75, xk = xKitOf(h);
    S.genre = xk.g; S.kit = xk.k;   // the dance style's kit, or the sound picked for it in CROSSBREED SOUND
    S.tempo = clampT(h.t);
    S.swing = tri ? TRI : Math.max(h.w || 0, Math.round((g.tri ? 0 : (g.w || 0)) * c));
    ui.libFill = S.defcon <= 3 ? famOf(g) : famOf(byId[h.id] || g); ui.libLast = g.id; ui.libHome = h.g;
    const bred = g.bars.map((_, b) => {
      const pg = breed(sourceOf(g, b, tri), h, c, tri);
      if (S.defcon <= 2) mutate(pg, S.defcon === 1 ? 3 : 1, 0, 16);
      pg.kick[0] = 1;
      return pg;
    });
    /* natural length (v43): the groove's phrase length, the bred bars repeating, a varied bar 2 below DEFCON 4 and a fill to close */
    const n = phraseBars(g), pages = Array.from({length:n}, (_, p) => clone(bred[p % bred.length]));
    if (S.defcon <= 3 && n > 2 && bred.length === 1) mutate(pages[1], 1 + Math.round(chaos() * 2), 0, 16);
    let fill = null;
    if (!g.ph && g.bars.length < 3){ const plain = clone(pages[n - 1]); pages[n - 1] = makeFill(clone(plain)); fill = {p:n - 1, plain}; }
    S.len = n * 16;
    S.src = srcOf(g, {k:'cross', n:`${g.n} × ${h.n}`, ver:`CROSSBREED · DEFCON ${S.defcon}`});
    install(pages, false, fill); stampSrc(); touchHistory();
    ui.libNow = `${g.n} × ${h.n}`; ui.libPlay = {id:g.id, mode:'cross', host:h.id, def:S.defcon};
    log(`${g.n} × ${h.n} · DEFCON ${S.defcon}${tri ? ' · TRIPLET FEEL' : ''}`);
  }


  /* ---------- style fills (v24) ----------
     Each family holds one-bar fill templates: full-bar strings, applied from step `from` to the end of the bar.
     st = straight 16-step templates, tri = 12-pulse triplet templates (from counts pulses).
     Hands on the drums stop the hats in the fill unless the template writes them. */
  const FILLS = {
    jazz:   {n:'JAZZ', tri:[
              {from:6, s:'......xxxxxx', k:'...........x'},
              {from:6, s:'......x.xx.x', k:'.......x..x.'},
              {from:3, s:'...x.xx.xx.x', k:'.....x.....x'},
              {from:9, s:'.........xxx'},
              {from:6, s:'......g.xg.x', k:'......x..x..'}]},
    blues:  {n:'SHUFFLE', tri:[
              {from:9, s:'.........xxx'},
              {from:6, s:'......xxxxxx'},
              {from:3, s:'...x..x..xxx'},
              {from:6, s:'......x.xx.x', k:'.......x..x.'}]},
    rock:   {n:'ROCK', st:[
              {from:12, s:'............xxxx'},
              {from:8, s:'........xxxxxxxx'},
              {from:8, s:'........x.x.xxxx'},
              {from:8, s:'........x.x.x.x.', k:'.........x.x.x.x'},
              {from:12, s:'............x.xx', k:'.............x..'}]},
    drumline:{n:'DRUMLINE', st:[
              {from:8, s:'........xxxxxxxx', k:'............x.x.'},
              {from:12, s:'............xxxx', o:'............x.x.'},
              {from:8, o:'........x.xxx.xx', k:'........x...x...'},
              {from:8, s:'........x..x..x.', k:'........x..x..x.', o:'........x..x..x.', clear:'h'}],
             tri:[{from:6, s:'......xxxxxx'}, {from:6, o:'......x.xx.x', s:'.........x.x'}]},
    funk:   {n:'FUNK', st:[
              {from:8, s:'........xg.xg.xx', k:'..........x..x..'},
              {from:12, s:'............x.xx', o:'..............x.'},
              {from:8, s:'........g.x.g.xx', k:'........x..x.x..'},
              {from:12, s:'............gxgx'}]},
    metal:  {n:'METAL', st:[
              {from:8, s:'........xxxxxxxx', k:'........xxxxxxxx'},
              {from:12, s:'............xxxx', k:'............xxxx'},
              {from:8, s:'........x.x.xxxx'}]},
    latin:  {n:'TIMBALE', st:[
              {from:12, s:'............xxxx'},
              {from:8, o:'........x.x.xxxx', s:'........x.......'},
              {from:0, s:'x..x..x...x.x...', k:'x..x..x...x.x...', clear:'hop'},
              {from:8, s:'........x..x..x.', k:'........x..x..x.'}],
             tri:[{from:6, s:'......x.xx.x'}, {from:6, o:'......xxxxxx'}]},
    brazil: {n:'SAMBA', st:[
              {from:8, s:'........xx.xx.x.', k:'..............x.'},
              {from:8, s:'........xxxxxxxx', k:'............x.xx'},
              {from:12, s:'............x.xx'}]},
    carib:  {n:'REGGAE', st:[
              {from:14, s:'..............xx'},
              {from:12, s:'............x.xx'},
              {from:8, s:'........x...x.xx'},
              {from:8, s:'........xxxxxxxx'}]},
    africa: {n:'LEAD DRUM', st:[
              {from:8, s:'........x.xx.xx.'},
              {from:12, s:'............xxxx'},
              {from:8, o:'........x..x..x.', s:'..........x..x.x'}],
             tri:[{from:6, s:'......x.xx.x'}, {from:0, s:'x..x..xx.xx.', clear:'ho'}, {from:6, o:'......xxx.xx'}]},
    mideast:{n:'DARBUKA', st:[
              {from:8, s:'........x.x.x.x.', p:'.........x.x.x.x'},
              {from:12, s:'............xxxx', k:'............x...'},
              {from:8, k:'........x..x..x.', s:'.........x..x..x'}]},
    tihai:  {n:'TIHAI', st:[
              {from:3, k:'...x....x....x..', s:'....xx...xx...xx', clear:'p'},
              {from:8, k:'........x..x..x.', s:'.........x..x..x', clear:'p'}],
             tri:[{from:4, k:'....x..x..x.', s:'.....x..x..x', clear:'p'}]},
    easia:  {n:'TAIKO', st:[
              {from:8, k:'........x.x.xxxx'},
              {from:12, k:'............xxxx'},
              {from:8, k:'........x.x.x.x.', s:'.........x.x.x.x'}],
             tri:[{from:6, p:'......x.x..x', s:'.........xxx'}, {from:9, k:'.........xxx'}]},
    indust: {n:'INDUSTRIAL', st:[
              {from:12, k:'............xxxx', s:'...............x'},
              {from:8, p:'........x.x.x.xx', s:'........x...x...'},
              {from:12, s:'...............x', clear:'khop'},
              {from:8, s:'........xxxxxxxx', k:'........x...x...'}]},
    dance:  {n:'DANCE', st:[
              {from:12, s:'............xxxx'},
              {from:8, s:'........x.x.xxxx'},
              {from:12, s:'...............x', clear:'kho'},
              {from:8, s:'........x.xx.xxx', k:'........x..x....'},
              {from:8, h:'........xxxxxxxx', s:'............x.xx'}]},
  };
  function famOf(g){
    const f = g.f;
    if (/DRUMLINE/.test(f)) return 'drumline';
    if (g.r === 'USA') return /JAZZ/.test(f) ? 'jazz' : /BLUES|COUNTRY/.test(f) ? (g.tri ? 'blues' : 'rock')
      : /METAL|PUNK/.test(f) ? 'metal' : /FUNK|HIP HOP|R&B|NEW ORLEANS|WASHINGTON/.test(f) ? 'funk' : 'rock';
    return {LATIN:'latin', CARIB:'carib', BRAZIL:'brazil', AFRICA:'africa', MIDEAST:'mideast', SASIA:'tihai', EASIA:'easia',
            EUROPE: /METAL/.test(f) ? 'metal' : 'rock', INDUST:'indust', ELEC:'dance'}[g.r] || 'rock';
  }
  const triStep = q => Math.floor(q / 3) * 4 + q % 3;
  const _makeFill = makeFill;
  makeFill = function(base){
    const fam = ui.libFill && FILLS[ui.libFill];
    if (!fam) return _makeFill(base);
    const tri = S.swing === TRI;
    const list = (tri ? fam.tri : fam.st) || (tri ? FILLS.blues.tri : FILLS.rock.st);
    const tp = list[Math.floor(rnd() * list.length)], from = tri ? triStep(tp.from) : tp.from, f = clone(base);
    const hands = ['s', 'o', 'p'].some(k => tp[k] !== undefined);
    IDS.forEach(id => {
      if (S.locks[id]) return;
      const k = TK[id], str = tp[k];
      if (str !== undefined){ const a = parse(str, tri); for (let i = from; i < 16; i++) f[id][i] = a[i]; }
      else if ((tp.clear || '').includes(k) || (hands && (k === 'h' || k === 'o'))) for (let i = from; i < 16; i++) f[id][i] = 0;
    });
    return f;
  };
  const _applyMove = applyMove;
  applyMove = function(name){
    _applyMove(name);
    if (name === 'FILL' && ui.libFill && FILLS[ui.libFill]) log(`${FILLS[ui.libFill].n} FILL ROLLED ON PATTERN ${ui.page + 1}`);
  };
  /* ---------- natural lengths (v43) ----------
     A groove plays as a phrase of the length that suits it, not one bar on repeat. Written-out phrases (ph) and
     grooves of three or more bars play as written. A one- or two-bar groove becomes four bars: as written, an answer
     (one small change on the last beat of bar 2), as written, then the groove's style fill. The same every time it loads. */
  const VALID = [16, 32, 48, 64, 96, 128];
  const phraseBars = g => (g.ph || g.bars.length >= 3) && VALID.includes(g.bars.length * 16) ? g.bars.length : 4;
  const hashId = str => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  function answer(pg, g){
    const o = clone(pg);
    if (o.chat[14] && !o.ohat.some(Boolean)){ o.chat[14] = 0; o.ohat[14] = 1; return o; }   // the hat opens into the next bar
    if (!o.kick[14] && !o.kick[15] && !o.snare[14]){ o.kick[14] = 1; return o; }   // a kick pickup
    if (!g.tri && !o.snare[15]) o.snare[15] = GH;   // a ghost snare pickup
    return o;
  }
  function fillBar(pg, g){
    const fam = FILLS[famOf(g)], tri = !!g.tri;
    const list = (tri ? fam.tri : fam.st) || (tri ? FILLS.blues.tri : FILLS.rock.st);
    const tp = list[hashId(g.id) % list.length], from = tri ? triStep(tp.from) : tp.from, f = clone(pg);
    const hands = ['s', 'o', 'p'].some(k => tp[k] !== undefined);
    IDS.forEach(id => {
      const k = TK[id], str = tp[k];
      if (str !== undefined){ const a = parse(str, tri); for (let i = from; i < 16; i++) f[id][i] = a[i]; }
      else if ((tp.clear || '').includes(k) || (hands && (k === 'h' || k === 'o'))) for (let i = from; i < 16; i++) f[id][i] = 0;
    });
    return typeof fillToms === 'function' ? fillToms(pg, f, famOf(g), seeded(hashId(g.id)), tri) : f;   // v44: toms (fills.js)
  }
  const seeded = n => () => ((n = (n * 1103515245 + 12345) >>> 0) / 4294967296);
  function phrase(g){
    const n = phraseBars(g), B = g.bars;
    if (n === B.length) return {pages:B.map(clone), fill:null};
    const pages = Array.from({length:n}, (_, i) => clone(B[i % B.length]));
    if (B.length === 1) pages[1] = answer(pages[1], g);
    const plain = pages[n - 1];
    pages[n - 1] = fillBar(plain, g);
    return {pages, fill:{p:n - 1, plain}};
  }

  let installing = false;
  const _generate = generate;
  generate = function(){ if (!installing){ ui.libFill = null; ui.libPlay = null; ui.libNow = null; S.src = {k:'style', ver:`DEFCON ${S.defcon}`}; } const r = _generate.apply(this, arguments); if (!installing){ stampSrc(); touchHistory(); render(); } return r; };   // NEW BEAT goes back to the general fill

  /* ---------- triplet feel in the sequencer (same as tick() in sequencer.js, with triplet timing) ---------- */
  const _tick = tick;
  tick = function(){
    if (S.swing !== TRI) return _tick();
    while (nextT < AC.currentTime + .1){
      const d = stepDur(), g = gstep;
      if (g % 16 === 0) fxBoundary(g, nextT);
      const base = g % S.len, sw = d * TRI_OFF[base % 4];
      const f = fxStep(g, base, nextT);
      plan(f, g, base, d).forEach(e => playEvent(e, nextT + e.off + (e.sw ? sw : 0)));
      fxAudio(f, nextT, d, g, sw);
      nextT += d; gstep++;
    }
    vq.sort((a, b) => a.t - b.t);
  };

  /* ---------- ghost notes: a step stored below 1 plays quieter ---------- */
  let gIdx = -1;
  const _ps = playStep;
  playStep = function(idx, t){ gIdx = idx; try { _ps(idx, t); } finally { gIdx = -1; } };
  IDS.forEach(id => {
    const v0 = VOICE[id];
    VOICE[id] = t => {
      const v = gIdx >= 0 && S.main ? S.main[id][gIdx] : 1;
      if (v > 0 && v < 1){ const o = fxLv; fxLv = o * v; try { v0(t); } finally { fxLv = o; } }
      else v0(t);
    };
  });

  /* MIDI: ghosts softer, triplet feel placed on the triplets */
  midiBytes = function(){
    const st = 24, ev = [], tri = S.swing === TRI, X = polyOut();   // poly.js: the whole cycle when a drum has its own timing
    for (let i = 0; i < X.len; i++) TRACKS.forEach(tr => {
      const v = X.d[tr.id][i]; if (!v) return;
      const tk = i * st + (tri ? Math.round(TRI_OFF[i % 4] * st) : 0);
      const note = tr.id === 'tom' ? TOM_NOTES[tomLevel(X.d.tom, i)] : tr.note;   // toms: high, mid, low tom notes
      ev.push({tick:tk, on:1, note, vel:v < 1 ? 45 : 100}, {tick:tk + 12, on:0, note});
    });
    X.px.forEach(e => { const tk = Math.round(e.at * st), note = polyNote(e); ev.push({tick:tk, on:1, note, vel:e.v < 1 ? 45 : 100}, {tick:tk + 12, on:0, note}); });
    ev.sort((a, b) => a.tick - b.tick || a.on - b.on);
    const mpq = Math.round(60000000 / S.tempo);
    const trk = [0, 0xFF, 0x51, 3, (mpq >> 16) & 255, (mpq >> 8) & 255, mpq & 255];
    let last = 0;
    ev.forEach(e => { trk.push(...vlq(e.tick - last), e.on ? 0x99 : 0x89, e.note, e.on ? e.vel : 0); last = e.tick; });
    trk.push(...vlq(Math.max(0, X.len * st - last)), 0xFF, 0x2F, 0);
    const n = trk.length;
    return new Uint8Array([0x4D,0x54,0x68,0x64, 0,0,0,6, 0,0, 0,1, 0,96, 0x4D,0x54,0x72,0x6B, (n>>>24)&255,(n>>16)&255,(n>>8)&255,n&255, ...trk]);
  };

  /* SWING button gets a TRI setting after 50% */
  A.cswing = () => {
    const W = [0, 8, 16, 24, 32, 40, 50, TRI];
    S.swing = W.find(w => w > S.swing) ?? 0; touchHistory();
    log(S.swing === TRI ? 'TRIPLET FEEL · 3 STEPS PER BEAT PLAY AS TRIPLETS' : `SWING ${S.swing}%`); render();
  };

  /* ---------- the LIB screen (v29: two views and real dropdown menus) ----------
     LIST view: BY STYLE / BY REGION, a dropdown to filter, and the full-height list of grooves.
     GROOVE view: one groove on its own page, with PLAY ORIGINAL, a SOUND dropdown and the CROSSBREED controls. */
  const REGS = ['ALL', ...Object.keys(REG)], STYLES = ['ALL', ...CAT_NAMES];
  const byStyle = () => (ui.libMode || 'style') === 'style';
  const filt = () => byStyle() ? (ui.libCat || 'ALL') : (ui.libReg || 'ALL');
  const list = () => {
    const f = filt();
    if (byStyle()) return f === 'ALL' ? BY_STYLE : BY_STYLE.filter(g => g.cat === f);
    return f === 'ALL' ? LIB : LIB.filter(g => g.r === f);
  };
  const cur = () => byId[ui.libSel] || list()[0] || LIB[0];
  const where = x => x.r === 'USA' ? 'USA' : x.f === 'DANCE' ? 'DANCE' : x.f;
  const filtName = v => v === 'ALL' ? (byStyle() ? 'ALL STYLES' : 'ALL REGIONS') : byStyle() ? v : REG[v];
  const filtCount = v => v === 'ALL' ? LIB.length : byStyle() ? CATS[v].length : LIB.filter(x => x.r === v).length;
  const kitLabel = x => KITS[x.g][x.k].name;

  /* the crossbreed sound: chosen per dance style, AUTO = that style's own kit */
  const xKitOf = h => ((ui.libXKits || {})[h.id]) || {g:h.g, k:h.kit};
  function xKitList(h){
    const out = [], seen = new Set(), fits = new Set(suggested(cur()).map(kitIdx));
    const add = (g, k, tag) => { const key = g + ':' + k; if (!seen.has(key) && KITS[g][k]){ seen.add(key); out.push({g, k, tag}); } };
    add(h.g, h.kit, 'AUTO');
    KITS[h.g].forEach((_, k) => add(h.g, k, GENRES[h.g].name));
    Object.keys(KITS).forEach(g => KITS[g].forEach((_, k) => { if (g !== 'funk' || k < ROOT0) add(g, k, GENRES[g].name); }));
    WORLD.forEach(nm => { const k = kitIdx(nm); add('funk', k, fits.has(k) ? '★ FITS GROOVE' : 'WORLD'); });
    return out;
  }
  /* the dropdown: a menu that drops down under its button, over the page; tap outside to close */
  let drop = null;   // {kind, items:[{label, tag, on, pick}]}
  function dropItems(kind){
    if (kind === 'filt') return (byStyle() ? STYLES : REGS).map(v => ({label:filtName(v), tag:String(filtCount(v)), on:v === filt(), pick:() => A.lfilt(v)}));
    if (kind === 'xkit'){
      const h = hostOf(), sel = xKitOf(h);
      return xKitList(h).map(x => ({label:kitLabel(x), tag:x.tag, on:x.g === sel.g && x.k === sel.k, pick:() => A.lxkit(x)}));
    }
    if (kind === 'host') return HOSTS.map((h, i) => ({label:h.n, tag:h.t + ' BPM', on:i === (ui.libHost || 0) % HOSTS.length, pick:() => { ui.libHost = i; render(); }}));
    const g = cur(), sel = oKitOf(g);
    return oKitList(g).map(x => ({label:kitLabel(x), tag:x.tag, on:x.g === sel.g && x.k === sel.k, pick:() => A.lokit(x)}));
  }
  function openDrop(kind, btn){
    const sec = $('#tab-lib'), wrap = $('#ldrop');
    if (drop && drop.kind === kind){ closeDrop(); return; }
    drop = {kind, items:dropItems(kind)};
    const sr = sec.getBoundingClientRect(), br = btn.getBoundingClientRect();
    const top = br.bottom - sr.top + 2, left = Math.max(0, br.left - sr.left), width = Math.max(br.width, Math.min(260, sr.width - left));
    const panel = wrap.querySelector('.ldpanel');
    panel.style.top = top + 'px'; panel.style.left = Math.min(left, sr.width - width) + 'px'; panel.style.width = width + 'px';
    panel.style.maxHeight = Math.max(160, sr.height - top - 6) + 'px';
    panel.innerHTML = drop.items.map((it, i) => `<button class="ditem${it.on ? ' on' : ''}" data-act="lpick" data-v="${i}"><span>${it.on ? '✓ ' : ''}${it.label}</span><small>${it.tag || ''}</small></button>`).join('');
    wrap.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const on = panel.querySelector('.ditem.on'); if (on) on.scrollIntoView({block:'nearest'});
  }
  function closeDrop(){
    drop = null; const w = $('#ldrop'); if (w) w.hidden = true;
    $$('#tab-lib .ldd').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }

  function renderLib(){
    const sec = $('#tab-lib'); if (!sec) return;
    sec.hidden = ui.tab !== 'lib';
    if (sec.hidden){ closeDrop(); return; }
    const view = ui.libView || 'list', g = cur(), h = hostOf(), L = list(), r = filt(), st = byStyle();
    ui.libSel = g.id;
    $('#lbrowse').hidden = view !== 'list' && !ui.wide;   // wide.js: on a computer the list and the groove show side by side
    $('#lgroove').hidden = view !== 'groove' && !ui.wide;
    $('#libHead').textContent = '> ' + (ui.libNow ? 'NOW: ' + ui.libNow : `GROOVE LIBRARY · ${LIB.length} GROOVES`);
    if (view === 'list' || ui.wide){
      $$('#lmode .btn').forEach(b => b.classList.toggle('on', (b.dataset.v === 'style') === st));
      $('#lfiltBtn').innerHTML = `<small>${st ? 'STYLE' : 'REGION'}</small><span>${filtName(r)}</span><b>${L.length} ▾</b>`;
      let rows = '', lastR = '';
      L.forEach(x => {
        const grp = st ? x.cat : REG[x.r];
        if (r === 'ALL' && grp !== lastR){ rows += `<div class="lhd">${grp}</div>`; lastR = grp; }
        rows += `<button class="lrow${x.id === g.id ? ' on' : ''}" data-act="lopen" data-v="${x.id}">`
              + `<span class="ln">${x.n}${x.c ? '<i class="ap" title="approximate">≈</i>' : ''}</span>`
              + `<span class="ls">${st ? where(x) : x.cat} · ${x.t} BPM · ${phraseBars(x)} BARS${x.tri ? ' · TRIPLETS' : ''}</span><i class="lgo">›</i></button>`;
      });
      $('#llist').innerHTML = rows;
      const on = $('#llist .lrow.on'); if (on && lScroll){ on.scrollIntoView({block:'center'}); lScroll = false; }
      if (!ui.wide) return;
    }
    /* groove page */
    const i = L.findIndex(x => x.id === g.id);
    $('#lpos').textContent = i >= 0 ? `${i + 1} / ${L.length}` : '';
    $('#lname').innerHTML = `${g.n}${g.c ? ' <i class="ap" title="approximate">≈</i>' : ''}`;
    $('#lmeta').textContent = `${g.cat} · ${where(g)} · ${g.t} BPM${g.tri ? ' · TRIPLET FEEL' : ''} · ${phraseBars(g)} BARS`;
    $('#lnote').innerHTML = `${g.note}${g.c ? ' <b class="am">≈ An approximation: the shape is right, the details vary.</b>' : ''} <b>Fills: ${FILLS[famOf(g)].n.toLowerCase()}.</b>`;
    const P = ui.libPlay && ui.libPlay.id === g.id ? ui.libPlay : null, ph = P && P.mode === 'cross' ? HOSTS.find(x => x.id === P.host) : null;
    const isOrig = P && P.mode === 'orig', isCross = !!ph && ph.id === h.id;
    $('#lnow').className = 'lnow' + (P ? ' live' : '');
    $('#lnow').innerHTML = !P ? 'NOT LOADED · PICK STEP 1 OR 2 BELOW'
      : isOrig ? `${playing ? '▶' : '■'} NOW: THE ORIGINAL, AS WRITTEN`
      : `${playing ? '▶' : '■'} NOW: ${ph.n} CROSSBREED · DEFCON ${P.def}`;
    $('#lplay').innerHTML = isOrig ? '● ORIGINAL LOADED · TAP TO RELOAD' : '▶ PLAY THE ORIGINAL';
    $('#lplay').classList.toggle('on', !!isOrig);
    const ok = oKitOf(g);
    $('#lsndBtn').innerHTML = `<small>SOUND</small><span>${KITS[ok.g][ok.k].name}</span><b>▾</b>`;
    $('#lhostBtn').innerHTML = `<small>INTO</small><span>${h.n}</span><b>▾</b>`;
    const xk = xKitOf(h), auto = !((ui.libXKits || {})[h.id]);
    $('#lxkitBtn').innerHTML = `<small>SOUND</small><span>${auto ? 'AUTO · ' : ''}${KITS[xk.g][xk.k].name}</span><b>▾</b>`;
    $('#ldefcon').innerHTML = [5,4,3,2,1].map(n => `<button class="btn${S.defcon === n ? ' on' : ''}${isCross && P.def === n ? ' cur' : ''}" data-act="lxdef" data-v="${n}" aria-label="Crossbreed at DEFCON ${n}: ${CARRY_TXT[n]}">${n}</button>`).join('');
    $('#lDef').textContent = CARRY_TXT[S.defcon];
    const rolled = ui.rolled; ui.rolled = lRolled;
    $('#lx').innerHTML = dieSVG('lx') + `<span class="bigtxt">${isCross ? 'ROLL A NEW MIX' : 'CROSSBREED'}<small>${g.n} × ${h.n} · DEFCON ${S.defcon}</small></span>`;
    ui.rolled = rolled; lRolled = null;
  }
  let lRolled = null, lScroll = true;
  const go = () => { if (!playing) start(); else render(); };
  /* a random groove from the whole library: when the app opens, and on NEW BEAT until you pick a STYLE */
  A.librand = () => {
    const L = LIB.filter(g => !S.src || g.id !== S.src.id), g = L[Math.floor(rnd() * L.length)];
    ui.libSel = g.id; loadOriginal(g, S.defcon); render();
  };
  A.gen = () => { if (S.src && S.src.lib) A.librand(); else generate(); };
  Object.assign(A, {
    lmode(v){ ui.libMode = v; closeDrop(); const L = list(); if (!L.some(g => g.id === ui.libSel)) ui.libSel = L[0].id; lScroll = true; $('#llist').scrollTop = 0; render(); },
    lfilt(v){
      if (byStyle()) ui.libCat = v; else ui.libReg = v;
      const L = list(); if (!L.some(g => g.id === ui.libSel)) ui.libSel = L[0].id; lScroll = true; $('#llist').scrollTop = 0; render();
    },
    ldrop(kind, btn){ openDrop(kind, btn); },
    lpick(v){ const it = drop && drop.items[+v]; closeDrop(); if (it) it.pick(); },
    ldclose(){ closeDrop(); },
    lxkit(x){
      const h = hostOf(); ui.libXKits = ui.libXKits || {};
      if (x.tag === 'AUTO') delete ui.libXKits[h.id]; else ui.libXKits[h.id] = {g:x.g, k:x.k};
      if (ui.libNow === `${cur().n} × ${h.n}`){ S.genre = x.g; S.kit = x.k; touchHistory(); }   // hear it on the crossbreed that is playing
      log(`CROSSBREED SOUND · ${KITS[x.g][x.k].name}`); if (!playing){ const g0 = S.genre, k0 = S.kit; S.genre = x.g; S.kit = x.k; preview(); S.genre = g0; S.kit = k0; }
      render();
    },
    lokit(x){
      const g = cur(); ui.libOKits = ui.libOKits || {};
      if (x.tag === 'MADE FOR IT') delete ui.libOKits[g.id]; else ui.libOKits[g.id] = {g:x.g, k:x.k};
      if (ui.libPlay && ui.libPlay.id === g.id && ui.libPlay.mode === 'orig'){ S.genre = x.g; S.kit = x.k; touchHistory(); }
      log(`ORIGINAL SOUND · ${KITS[x.g][x.k].name}`);
      if (!playing){ const g0 = S.genre, k0 = S.kit; S.genre = x.g; S.kit = x.k; preview(); S.genre = g0; S.kit = k0; }
      render();
    },
    lxdef(v){ S.defcon = +v; crossbreed(cur()); roll('lx'); lRolled = 'lx'; go(); },   // tapping a DEFCON number crossbreeds at that level
    lkit(x){ S.genre = x.g; S.kit = x.k; touchHistory(); log(`SOUND · ${kit().name}`); if (!playing) preview(); render(); },
    lopen(v){ ui.libSel = v; ui.libView = 'groove'; S.defcon = 5; closeDrop(); render(); },   // every groove opens at DEFCON 5
    lback(){ ui.libView = 'list'; lScroll = true; closeDrop(); render(); },
    lstep(v){ const L = list(), i = L.findIndex(g => g.id === cur().id); ui.libSel = L[(i + (+v) + L.length) % L.length].id; S.defcon = 5; closeDrop(); render(); },
    lload(){ loadOriginal(cur()); go(); },
    lcross(){ crossbreed(cur()); roll('lx'); lRolled = 'lx'; go(); },
    /* older names, kept so nothing that calls them breaks */
    lsel(v){ ui.libSel = v; render(); },
    lhost(){ ui.libHost = ((ui.libHost || 0) + 1) % HOSTS.length; render(); },
    lsound(){ const L = soundList(), i = L.findIndex(x => x.g === S.genre && x.k === S.kit); A.lkit(L[(i + 1) % L.length]); },
  });

  /* swing label, ghost notes shown dimmer on the MACHINE grids */
  function marks(){
    const sb = $('#setrow [data-act="cswing"]');
    if (sb && S.swing === TRI){ sb.innerHTML = '<small>SWING</small>TRI'; sb.setAttribute('aria-label', 'Triplet feel, tap to change swing'); }
    if (!S.main) return;
    $$('#mini .mc.on').forEach(e => { const v = S.main[e.dataset.v] && S.main[e.dataset.v][+e.dataset.idx]; e.classList.toggle('gh', v > 0 && v < 1); });
    $$('#pads .pad.on').forEach(e => { const v = S.main[e.dataset.t] && S.main[e.dataset.t][+e.dataset.idx]; e.classList.toggle('gh', v > 0 && v < 1); });
  }

  on('ready', () => {
    document.body.insertAdjacentHTML('beforeend', `<style>   /* after style.css, bass.js and arrange.js so these win */
      .navtabs{grid-template-columns:repeat(8,minmax(0,1fr))!important;gap:2px!important}
      .navtabs .btn{font-size:11px!important;letter-spacing:0!important;padding:0!important;overflow:hidden}
      @media (max-width:380px){.navtabs .btn{font-size:10px!important}}
      #tab-lib{position:relative}
      #lbrowse,#lgroove{display:flex;flex-direction:column;gap:1cqh;flex:1 1 auto;min-height:0}
      #lbrowse[hidden],#lgroove[hidden]{display:none}
      #lgroove{overflow-y:auto;overscroll-behavior:contain}
      #lgroove>*{flex:none}
      #lmode{height:max(36px,5.4cqh)}
      #lmode .btn{font-size:clamp(14px,2.7cqh,19px)}
      .ldd{flex:none;display:flex;align-items:center;gap:10px;width:100%;min-height:max(46px,7cqh);padding:0 12px;background:var(--panel);
        border:1px solid var(--fg);color:var(--fg);font-family:var(--f-display);font-size:clamp(17px,3.4cqh,24px);text-align:left;cursor:pointer}
      .ldd small{flex:none;color:var(--dim);font-size:.62em;letter-spacing:.1em;width:6.2em;white-space:nowrap}
      .ldd span{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ldd b{flex:none;font-weight:400;color:var(--dim);font-size:.8em}
      .ldd[aria-expanded="true"]{background:var(--fg);color:var(--bg);text-shadow:none}
      .ldd[aria-expanded="true"] small,.ldd[aria-expanded="true"] b{color:var(--bg)}
      .llist{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;border-top:1px solid var(--line);display:flex;flex-direction:column}
      .lhd{position:sticky;top:0;z-index:1;background:var(--bg);color:var(--amber);font-family:var(--f-display);font-size:clamp(14px,2.5cqh,17px);letter-spacing:.16em;padding:10px 4px 4px;border-bottom:1px solid var(--line)}
      .lrow{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:10px;align-items:center;
        background:none;border:0;border-bottom:1px solid var(--faint);padding:9px 4px;font-family:var(--f-display);text-align:left;cursor:pointer;color:var(--fg)}
      .lrow .ln{font-size:clamp(19px,3.5cqh,25px);line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lrow .ls{grid-row:2;color:var(--dim);font-size:clamp(13px,2.3cqh,16px);letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lrow .lgo{grid-row:1/3;grid-column:2;font-style:normal;color:var(--dim);font-size:clamp(22px,4cqh,30px)}
      .lrow.on{background:var(--faint);box-shadow:inset 3px 0 0 var(--fg)}
      .ap{font-style:normal;color:var(--amber);margin-left:5px}
      .ltop{height:max(40px,6cqh)}
      .ltop .btn{flex:0 0 auto;padding:0 12px}
      .ltop .lback{flex:0 0 auto;text-align:left;padding:0 10px}
      .ltop [data-act="svopen"]{flex:1 1 auto;padding:0 8px;white-space:nowrap;overflow:hidden}
      #lpos{flex:none;align-self:center;font-family:var(--f-display);color:var(--dim);font-size:clamp(14px,2.6cqh,18px);padding:0 4px}
      #lname{margin:0;font-family:var(--f-display);font-weight:400;font-size:clamp(28px,5.6cqh,40px);line-height:1;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #lmeta{margin:0;font-family:var(--f-display);color:var(--dim);font-size:clamp(14px,2.5cqh,18px);letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #lgroove .ldd{min-height:max(42px,6.4cqh)}
      .mc.on.gh{opacity:.45}
      .pad.on.gh{opacity:.55}
      #lgroove>#lnote{flex:1 1 auto;min-height:2.7em;max-height:12cqh;overflow-y:auto;margin:0;font-size:clamp(13px,2.3cqh,16px);line-height:1.35}
      #lnote b{font-weight:400;color:var(--fg)}
      #lnote b.am{color:var(--amber)}
      #lplay{flex:1.25 1 0;min-width:0;min-height:max(42px,6.4cqh);font-size:clamp(15px,2.9cqh,20px);line-height:1.05;padding:2px 6px}
      .lnow{margin:0;padding:5px 10px;border:1px dashed var(--line);font-family:var(--f-display);font-size:clamp(14px,2.6cqh,19px);letter-spacing:.04em;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lnow.live{border-style:solid;border-color:var(--amber);color:var(--amber)}
      .lcross h3{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lcross h3 i{font-style:normal;color:var(--dim);letter-spacing:.06em;margin-left:6px}
      .lhint{display:flex;justify-content:space-between;white-space:nowrap;margin:-2px 0 0 64px;font-family:var(--f-display);color:var(--dim);font-size:clamp(12px,2.1cqh,15px);letter-spacing:.06em}
      #ldefcon .btn.cur:not(.on){border-color:var(--amber);color:var(--amber)}
      .lpair{display:flex;gap:8px}
      .lpair .ldd{flex:1 1 0;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:6px;row-gap:1px;padding:5px 10px;align-content:center}
      .lpair .ldd small{grid-column:1;width:auto}
      .lpair .ldd span{grid-column:1;grid-row:2;font-size:.9em}
      .lpair .ldd b{grid-column:2;grid-row:1/3;align-self:center}
      .lcross{flex:none;display:flex;flex-direction:column;gap:1cqh;border-top:1px dashed var(--line);padding-top:1.2cqh}
      .lcross h3{margin:0;font-family:var(--f-display);font-weight:400;color:var(--amber);font-size:clamp(14px,2.5cqh,17px);letter-spacing:.16em}
      #ldrop{position:absolute;inset:0;z-index:40}
      #ldrop[hidden]{display:none}
      .ldback{position:absolute;inset:0;background:rgba(0,0,0,.55);border:0;padding:0;cursor:pointer}
      .ldpanel{position:absolute;overflow-y:auto;overscroll-behavior:contain;background:var(--bg);border:1px solid var(--fg);box-shadow:0 0 18px var(--glow);display:flex;flex-direction:column}
      .ditem{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;padding:0 12px;background:none;border:0;
        border-bottom:1px solid var(--faint);font-family:var(--f-display);font-size:clamp(17px,3.2cqh,22px);text-align:left;color:var(--fg);cursor:pointer}
      .ditem span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
      .ditem small{flex:none;color:var(--dim);font-size:.7em;letter-spacing:.06em}
      .ditem.on{background:var(--fg);color:var(--bg);text-shadow:none}
      .ditem.on small{color:var(--bg)}
    </style>`);
    document.querySelector('#tab-perform').insertAdjacentHTML('afterend', `
      <section id="tab-lib" class="tab" hidden>
        <p class="console" id="libHead">&gt; GROOVE LIBRARY</p>
        <div id="lbrowse">
          <div class="seg" id="lmode"><button class="btn" data-act="lmode" data-v="style">BY STYLE</button><button class="btn" data-act="lmode" data-v="region">BY REGION</button></div>
          <button class="ldd" id="lfiltBtn" data-act="ldrop" data-v="filt" aria-haspopup="listbox" aria-expanded="false"></button>
          <div class="llist" id="llist" aria-label="Grooves"></div>
        </div>
        <div id="lgroove" hidden>
          <div class="row ltop">
            <button class="btn lback" data-act="lback" aria-label="Back to the list">◄ LIST</button>
            <button class="btn" data-act="svopen" aria-label="Open the full step view of what is playing">FULL VIEW</button>
            <span id="lpos"></span>
            <button class="btn" data-act="lstep" data-v="-1" aria-label="Previous groove">▲</button>
            <button class="btn" data-act="lstep" data-v="1" aria-label="Next groove">▼</button>
          </div>
          <h2 id="lname"></h2>
          <p id="lmeta"></p>
          <p class="note" id="lnote"></p>
          <p id="lnow" class="lnow"></p>
          <div class="lcross">
            <h3>1 · THE ORIGINAL <i>as written</i></h3>
            <div class="lpair">
              <button class="btn" id="lplay" data-act="lload" aria-label="Load the groove as written and play it"></button>
              <button class="ldd" id="lsndBtn" data-act="ldrop" data-v="sound" aria-haspopup="listbox" aria-expanded="false"></button>
            </div>
          </div>
          <div class="lcross">
            <h3>2 · CROSSBREED <i>over a dance beat</i></h3>
            <div class="lpair">
              <button class="ldd" id="lhostBtn" data-act="ldrop" data-v="host" aria-haspopup="listbox" aria-expanded="false"></button>
              <button class="ldd" id="lxkitBtn" data-act="ldrop" data-v="xkit" aria-haspopup="listbox" aria-expanded="false"></button>
            </div>
            <div class="row"><span class="rl">DEFCON<b id="lDef"></b></span><div class="seg defcon" id="ldefcon"></div></div>
            <p class="lhint"><span>5 = A TOUCH OF GROOVE</span><span>1 = MOST OF IT</span></p>
            <button id="lx" class="big" data-act="lcross" aria-label="Crossbreed the groove into the dance style"></button>
          </div>
        </div>
        <div id="ldrop" hidden><button class="ldback" data-act="ldclose" aria-label="Close the menu"></button><div class="ldpanel" role="listbox"></div></div>
      </section>`);
    const nb = document.querySelector('.navtabs [data-v="song"]') || document.querySelector('.navtabs [data-v="bass"]') || document.querySelector('.navtabs [data-v="perform"]');
    nb.insertAdjacentHTML('afterend', '<button class="btn" data-act="tab" data-v="lib">LIB</button>');
    document.querySelector('#tab-guide section:last-of-type').insertAdjacentHTML('afterend', `
      <section><h2>GROOVE LIBRARY</h2><p>The LIB tab holds ${LIB.length} documented grooves from around the world: jazz and blues, New Orleans, soul and funk, Cuban clave rhythms, cumbia, reggae and dembow, bossa nova and samba, West African bells, afrobeat, amapiano, Arabic darbuka rhythms, Indian tabla thekas, Korean janggu rhythms, taiko, flamenco compás, polka, drumline cadences, rock, metal, industrial and electronic styles. The list groups them BY STYLE (22 categories) or BY REGION. The dropdown under that switch shows one category or region, with how many grooves each has; tap outside the menu to close it. Tap a groove to open its page. The amber NOW line says what is playing. Step 1 is THE ORIGINAL: play it exactly as written (its steps then show on MACHINE and PO VIEW) and pick its SOUND. Step 2 is CROSSBREED: pick the dance style and its sound, then tap a DEFCON number to crossbreed at that level (5 a touch of the groove, 1 almost all of it); the big button rolls a new mix at the same level. ◄ LIST goes back; ▲ ▼ step to the previous or next groove. A ≈ mark means the pattern is an approximation (one drummer's break, or a style that varies a lot); the rest are the standard written forms. The PO-35 has no triplets or soft hits, so for those grooves use its swing and leave ghost notes out or keep them quiet.</p></section>
      <section><h2>HOW EACH GROOVE MAPS TO THE FIVE SOUNDS</h2><p>Drum-kit grooves use the usual sounds; in jazz, C-HAT is the ride and O-HAT the hi-hat foot. Hand-drum grooves use the HAND kit: KICK is the low drum (surdo, doum, bayan, tumba), SNARE the high slap (tek, conga slap, open dayan), O-HAT an open conga tone, C-HAT a shaker or scraper and METAL the clave, bell or soft stroke. Originals load on the FUNK style, which now has three more kits: JAZZ, SOUL and HAND. The bass follows the beat as usual; mute it on the BASS tab if it fights the groove.</p></section>
      <section><h2>CROSSBREED</h2><p>On a groove's page, INTO picks the dance style and SOUND (next to it) picks the kit crossbreeds into that style use: AUTO is the style's own kit, or choose any kit in the app, dance or world (★ FITS GROOVE marks the groove's own sounds). The choice is kept for each dance style, and changing it while that crossbreed plays swaps the sound straight away. The styles: HOUSE, TECHNO, BIG BEAT, DRUM & BASS, 2-STEP, ELECTRO, EBM, INDUSTRIAL, IDM, DUBSTEP, PUNK or TRAP. CROSSBREED keeps that style's kick, backbeat and tempo, then lays the groove over it. DEFCON sets how much of the groove carries over; every groove opens at 5, and the app starts at 5. 5 DANCE: the groove's signature line (its clave, bell or ghost snares) over a clean dance beat. 4 and 3: its hats, syncopated snares and extra kicks come in. 2 and 1: most of the groove, with a few wild steps, and triplet grooves keep their triplet feel. Every tap rolls a new mix. Use NEW BEAT's history arrows to go back to one you liked, and SAVE the keepers.</p></section>
      <section><h2>WORLD SOUNDS</h2><p>The original plays on a kit made for the groove: JAZZ, BEBOP or BRUSHES for jazz; VINTAGE, SOUL, FUNK, ROCK or METAL for drum-kit styles; CONGA and TIMBALE for Cuban grooves; SAMBA; REGGAE and STEEL (a steel-pan METAL) for the Caribbean; DJEMBE with a West African bell; DARBUKA; TABLA; TAIKO and JANGGU (Korean drum with a gong on O-HAT); FLAMENCO (palmas, cajón, castanets), MARCHING (high-tension snare, bass drum, tenors, choked cymbals) and FOLK. The drums ring with real drumhead overtones and a stick or hand attack. The SOUND dropdown in step 1 picks the original's kit and remembers it for that groove: MADE FOR IT is the default, ★ FITS marks the others that suit it, and every other kit in the app follows. All world kits live in the FUNK style, so the KIT button on MACHINE steps through them too.</p></section>
      <section><h2>STYLE FILLS</h2><p>After you load or crossbreed a library groove, FILL on the MACHINE tab (and MOVES and ROLL A SONG) rolls fills in that groove's style instead of the general one: jazz snare-and-kick triplet fills, shuffle triplets, rock and metal 16th rolls, funk linear fills with ghost notes, Cuban timbale rolls, conga runs and clave ensemble breaks, samba caixa rolls and surdo rumbles, reggae flams, West African lead-drum calls, darbuka rolls, Indian tihais (a phrase played three times that lands on beat 1), drumline snare rolls, tenor runs and full-line unison hits, taiko doko rolls, industrial machine-gun kicks and drop-outs, and dance snare builds, drops and hat rolls. The note on LIB names each groove's fill style. A crossbreed at DEFCON 3 to 1 uses the groove's fills, at 5 and 4 the dance style's. Tap FILL again for another one. NEW BEAT or changing STYLE goes back to the general fill. There is no tom sound, so fills use snare, kick, open conga or metal instead.</p></section>
      <section><h2>TRIPLET FEEL AND GHOST NOTES</h2><p>SWING now goes past 50% to TRI. In triplet feel the first three steps of each beat play as triplets (step 4 lands just before the next beat), so a shuffle is steps 1 and 3 of each beat. Ghost notes are quiet hits: they show dimmer on the grids and export softer to MIDI. Tapping one clears it; tapping again adds a normal hit.</p></section>
      <section><h2>NATURAL LENGTHS</h2><p>Every groove now loads at the length that suits it, and STEPS changes to match. Written-out phrases, like the drumline cadences, play as written: two, three or four bars, each bar its own. A one- or two-bar groove becomes four bars: as written, then a small answer on the last beat of bar 2 (the hat opens, or a kick or ghost snare pickup), as written again, then the groove's style fill in bar 4, marked FILL. RESET on that pattern takes the fill back out. The list and each groove's page show how many bars it has. Crossbreeds take the same length and close with a fill. To loop one bar on its own, tap STEPS and pick LOOP BAR 1, 2, 3 or 4: that bar, its bass and its recorded effects become the 16-step loop.</p></section>`);
  });
  S.defcon = 5; touchHistory(); render();   // the app starts at DEFCON 5
  on('render', () => { renderLib(); marks(); });
})();
