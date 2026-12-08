/* WOPR Beat Machine · kits
   Synthesized drum kits, three per style. Each sound is a list of layers (tone, noise, metal, clap, fm) played by audio.js.
   All files share one global scope: anything defined in an earlier file can be used here.
   Load order is set in index.html. */
/* synthesized kits: every sound is built from layers, no sample files */
const M808 = [205.3, 304.4, 369.6, 522.7, 540, 800];
const T = (f0, dec, v, o = {}) => ({t:'tone', f0, dec, v, ...o});
const N = (ft, f, dec, v, o = {}) => ({t:'noise', ft, f, dec, v, ...o});
const KITS = {
  bigbeat: [
    {name:'808 BOOM',
     kick: {drive:.15, L:[T(120, .75, 1, {f1:48, sw:.06}), N('lowpass', 2500, .01, .25)]},
     snare:{L:[T(240, .12, .45, {w:'triangle', f1:180, sw:.05}), T(470, .08, .25, {w:'triangle', f1:330, sw:.05}), N('highpass', 1800, .2, .55)]},
     chat: {L:[{t:'metal', fs:M808, ft:'highpass', f:7000, dec:.05, v:.35}]},
     ohat: {L:[{t:'metal', fs:M808, ft:'highpass', f:6500, dec:.35, v:.3}]},
     perc: {L:[{t:'metal', fs:[540, 800], ft:'bandpass', f:900, q:1.5, dec:.25, v:.5}]}},
    {name:'BREAKS',
     kick: {drive:.45, L:[T(160, .28, 1, {f1:55, sw:.03}), N('bandpass', 1500, .02, .35, {q:1})]},
     snare:{drive:.35, L:[T(210, .09, .5, {w:'triangle', f1:170, sw:.03}), N('bandpass', 2400, .17, .75, {q:.7})]},
     chat: {L:[N('highpass', 8500, .04, .4)]},
     ohat: {L:[N('highpass', 7000, .26, .32)]},
     perc: {L:[N('bandpass', 9000, .12, .5, {q:2}), {t:'metal', fs:[2300, 3200, 4100], ft:'highpass', f:5000, dec:.1, v:.15}]}},
    {name:'909 ACID',
     kick: {drive:.25, L:[T(230, .4, 1, {f1:52, sw:.04}), N('highpass', 3000, .008, .35)]},
     snare:{L:[T(185, .1, .4, {w:'triangle', f1:175}), T(330, .07, .25, {w:'triangle', f1:320}), N('highpass', 3000, .18, .6)]},
     chat: {L:[{t:'metal', fs:M808, mul:1.3, ft:'highpass', f:9000, dec:.045, v:.35}]},
     ohat: {L:[{t:'metal', fs:M808, mul:1.3, ft:'highpass', f:8000, dec:.3, v:.3}]},
     perc: {L:[{t:'clap', f:1200, q:1.2, dec:.18, v:.8}]}},
  ],
  idm: [
    {name:'GLITCH',
     kick: {crush:5, L:[T(180, .16, 1, {f1:45, sw:.02})]},
     snare:{crush:4, L:[N('bandpass', 3000, .06, .8, {q:.8}), T(900, .03, .2, {w:'square', f1:300, sw:.02})]},
     chat: {L:[N('highpass', 10000, .012, .45)]},
     ohat: {crush:3, L:[N('highpass', 6000, .12, .25)]},
     perc: {L:[{t:'fm', c:1200, m:860, idx:3, dec:.07, v:.4}]}},
    {name:'MICRO',
     kick: {L:[T(110, .13, 1, {f1:42, sw:.025}), N('highpass', 4000, .004, .3)]},
     snare:{L:[T(820, .03, .45, {w:'triangle', f1:800}), N('bandpass', 5000, .03, .5, {q:1.5})]},
     chat: {L:[T(6200, .008, .15, {w:'square'}), N('highpass', 11000, .01, .35)]},
     ohat: {L:[N('bandpass', 8000, .09, .35, {q:3})]},
     perc: {L:[T(1760, .09, .35), T(2637, .05, .15)]}},
    {name:'CRUSHED',
     kick: {crush:3, drive:.4, L:[T(140, .3, .9, {f1:50, sw:.05})]},
     snare:{crush:3, L:[N('highpass', 1200, .15, .7), T(220, .07, .3, {w:'square', f1:110, sw:.04})]},
     chat: {crush:2, L:[N('highpass', 7000, .03, .35)]},
     ohat: {crush:2, L:[N('highpass', 5000, .2, .25)]},
     perc: {crush:3, L:[{t:'fm', c:300, m:470, idx:6, dec:.15, v:.45}]}},
  ],
  industrial: [
    {name:'FACTORY',
     kick: {drive:.85, L:[T(150, .35, .9, {f1:45, sw:.05}), N('lowpass', 1500, .03, .4)]},
     snare:{drive:.8, L:[N('bandpass', 1500, .22, .8, {q:.6}), T(190, .1, .3, {w:'square', f1:150, sw:.03})]},
     chat: {drive:.5, L:[N('highpass', 6000, .05, .35)]},
     ohat: {drive:.5, L:[N('highpass', 4500, .3, .25)]},
     perc: {drive:.3, L:[{t:'metal', fs:[330, 521, 827, 1130], ft:'bandpass', f:2200, q:4, dec:.35, v:.55}]}},
    {name:'EBM',
     kick: {drive:.5, L:[T(200, .22, 1, {f1:50, sw:.03}), N('highpass', 2500, .006, .4)]},
     snare:{drive:.4, L:[{t:'clap', f:1500, q:1, dec:.14, v:.75}, N('highpass', 2500, .1, .35)]},
     chat: {L:[{t:'metal', fs:M808, mul:1.6, ft:'highpass', f:9500, dec:.035, v:.35}]},
     ohat: {L:[{t:'metal', fs:M808, mul:1.6, ft:'highpass', f:8000, dec:.2, v:.3}]},
     perc: {drive:.4, L:[T(1700, .04, .3, {w:'square', f1:1600}), N('bandpass', 3500, .05, .4, {q:3})]}},
    {name:'PISTON',
     kick: {drive:.9, L:[T(95, .5, .9, {f1:38, sw:.08})]},
     snare:{drive:.6, L:[N('highpass', 2500, .35, .55), T(120, .12, .3, {w:'sawtooth', f1:80, sw:.05})]},
     chat: {L:[N('bandpass', 5000, .06, .4, {q:4})]},
     ohat: {L:[N('highpass', 3500, .45, .25, {f1:9000})]},
     perc: {drive:.5, L:[{t:'metal', fs:[211, 377, 605, 894], ft:'bandpass', f:1600, q:3, dec:.2, v:.55}, N('lowpass', 800, .04, .3)]}},
  ],
  junk: [
    {name:'SCRAP',
     kick: {L:[T(90, .22, .9, {f1:50, sw:.04}), N('lowpass', 400, .08, .5)]},
     snare:{L:[N('bandpass', 2800, .25, .6, {q:2}), {t:'metal', fs:[437, 689, 1013, 1597], ft:'bandpass', f:3000, q:2, dec:.3, v:.3}]},
     chat: {L:[{t:'clap', f:6000, q:2, dec:.04, v:.45}]},
     ohat: {L:[{t:'metal', fs:[1530, 2210, 3170], ft:'highpass', f:4000, dec:.4, v:.18}]},
     perc: {L:[T(523, .6, .25), T(1414, .4, .15), T(2760, .25, .1), N('bandpass', 4000, .02, .3, {q:2})]}},
    {name:'PIPES',
     kick: {L:[T(70, .35, .9, {f1:60, sw:.1}), N('bandpass', 200, .05, .4, {q:1})]},
     snare:{L:[T(392, .35, .25), T(1063, .25, .15), N('highpass', 2000, .06, .4)]},
     chat: {L:[T(3520, .05, .12), N('highpass', 9000, .02, .3)]},
     ohat: {L:[T(2349, .4, .1), T(3956, .3, .07), N('highpass', 7000, .15, .15)]},
     perc: {L:[T(659, .8, .25), T(1806, .5, .12), T(3541, .3, .07)]}},
    {name:'OIL DRUM',
     kick: {drive:.3, L:[T(110, .45, .9, {f1:65, sw:.06}), N('bandpass', 300, .12, .4, {q:2})]},
     snare:{L:[N('bandpass', 1800, .3, .6, {q:3}), T(280, .25, .3, {f1:250})]},
     chat: {L:[N('bandpass', 7000, .05, .45, {q:5})]},
     ohat: {L:[N('bandpass', 5500, .35, .3, {q:6})]},
     perc: {drive:.2, L:[{t:'metal', w:'triangle', fs:[290, 431, 688, 1027], ft:'bandpass', f:900, q:2, dec:.5, v:.6}]}},
  ],
  punk: [
    {name:'GARAGE',
     kick: {L:[T(95, .25, 1, {f1:55, sw:.03}), N('lowpass', 3000, .012, .35)]},
     snare:{L:[N('bandpass', 2200, .22, .8, {q:.5}), T(200, .12, .4, {w:'triangle', f1:180}), N('highpass', 4500, .15, .3)]},
     chat: {L:[{t:'metal', fs:M808, mul:1.1, ft:'highpass', f:7500, dec:.06, v:.3}, N('highpass', 9000, .03, .2)]},
     ohat: {L:[N('highpass', 5000, .5, .3)]},
     perc: {L:[N('highpass', 3500, .9, .3), {t:'metal', fs:[1530, 2210, 3170, 4100], ft:'highpass', f:5000, dec:.7, v:.1}]}},
    {name:'D-BEAT',
     kick: {drive:.5, L:[T(130, .18, 1, {f1:50, sw:.025}), N('highpass', 3000, .006, .35)]},
     snare:{drive:.5, L:[N('bandpass', 2600, .15, .8, {q:.7}), T(230, .07, .4, {w:'triangle', f1:200})]},
     chat: {L:[N('highpass', 8000, .035, .35)]},
     ohat: {L:[N('highpass', 6000, .3, .28)]},
     perc: {drive:.3, L:[{t:'metal', fs:[1047, 1480, 2093, 2960], ft:'highpass', f:3000, dec:.5, v:.15}, N('highpass', 6000, .4, .2)]}},
    {name:'HARDCORE',
     kick: {drive:.8, L:[T(110, .22, .95, {f1:45, sw:.04})]},
     snare:{drive:.7, crush:5, L:[N('highpass', 1500, .2, .75), T(180, .08, .35, {w:'square', f1:150})]},
     chat: {crush:4, L:[N('highpass', 7000, .04, .35)]},
     ohat: {crush:4, L:[N('highpass', 4000, .35, .25)]},
     perc: {drive:.6, L:[N('highpass', 3000, .6, .35)]}},
  ],
  funk: [
    {name:'BREAKBEAT',
     kick: {L:[T(85, .2, 1, {f1:52, sw:.025}), N('lowpass', 2000, .015, .4)]},
     snare:{L:[T(220, .09, .4, {w:'triangle', f1:195}), N('bandpass', 3000, .14, .65, {q:.9}), N('highpass', 6000, .05, .2)]},
     chat: {L:[N('highpass', 9000, .03, .3), {t:'metal', fs:M808, mul:1.2, ft:'highpass', f:9000, dec:.025, v:.12}]},
     ohat: {L:[{t:'metal', fs:M808, mul:1.2, ft:'highpass', f:7500, dec:.22, v:.25}]},
     perc: {L:[{t:'metal', fs:[587, 845], ft:'bandpass', f:1000, q:2, dec:.18, v:.45}]}},
    {name:'DISCO',
     kick: {L:[T(140, .3, 1, {f1:50, sw:.035}), N('highpass', 4000, .006, .3)]},
     snare:{L:[{t:'clap', f:1300, q:1.1, dec:.16, v:.75}, N('highpass', 3000, .12, .3)]},
     chat: {L:[N('highpass', 10000, .035, .3)]},
     ohat: {L:[N('highpass', 8000, .32, .3)]},
     perc: {L:[N('bandpass', 9000, .1, .45, {q:2}), {t:'metal', fs:[2300, 3200, 4100], ft:'highpass', f:5000, dec:.08, v:.12}]}},
    {name:'ELECTRO',
     kick: {drive:.2, L:[T(150, .5, 1, {f1:45, sw:.05})]},
     snare:{L:[N('highpass', 1500, .15, .6), T(300, .08, .35, {w:'square', f1:250})]},
     chat: {L:[{t:'metal', fs:M808, ft:'highpass', f:8000, dec:.04, v:.33}]},
     ohat: {L:[{t:'metal', fs:M808, ft:'highpass', f:7000, dec:.28, v:.28}]},
     perc: {L:[{t:'fm', c:880, m:440, idx:2, dec:.15, v:.4}]}},
  ],
};
/* toms and crash (v44), built for any kit that has none, voiced from its kick and hats: driven kits get driven toms,
   bit-crushed kits crushed ones. Toms are one drum played at three pitches (TOM_PITCH). */
const FILL_VOICE = {
  bigbeat:{f:150, dec:.42, sub:1}, idm:{f:190, dec:.2, crushK:1}, industrial:{f:135, dec:.38, metal:1},
  junk:{f:120, dec:.5, pipe:1}, punk:{f:160, dec:.32}, funk:{f:175, dec:.28},
};
function fillDrums(k, g){
  if (k.tom && k.crash) return k;
  const nm = k.name || '', jazz = /JAZZ|BEBOP|BRUSHES|VINTAGE|SOUL/.test(nm), march = /MARCH/.test(nm), hand = /HAND|CONGA|DJEMBE|DARBUKA|TABLA|TIMBALE|SAMBA/.test(nm);
  const fv = FILL_VOICE[g] || {f:170, dec:.32}, kd = k.kick || {}, hd = k.chat || {};
  let f = fv.f, dec = fv.dec;
  if (jazz){ f = 185; dec = .45; } if (march){ f = 290; dec = .2; } if (hand){ f = 210; dec = .25; }
  const L = [T(f, dec, .85, {f1:f * .72, sw:dec * .3}), N('lowpass', 1400, .035, .16)];
  if (fv.sub || /808/.test(nm)) L[0] = T(f * .9, dec * 1.3, .95, {f1:f * .55, sw:dec * .5});
  if (fv.metal) L.push({t:'metal', fs:[f * 2.1, f * 3.3, f * 4.7], w:'triangle', ft:'bandpass', f:f * 4, q:2, dec:dec * .4, v:.08});
  if (fv.pipe) L.push(T(f * 2.76, dec * .6, .2), T(f * 5.4, dec * .35, .08));
  if (march || hand) L.push(N('bandpass', 3000, .02, .2, {q:1.2}));
  k.tom = k.tom || {drive:(kd.drive || 0) * .5, crush:fv.crushK ? kd.crush : 0, L};
  const cd = jazz ? 1.1 : march ? .9 : 1.5;
  k.crash = k.crash || {crush:hd.crush || 0, L:[
    {t:'metal', fs:[340, 477, 612, 815, 1043, 1311], mul:jazz ? 2.4 : 3.1, w:'triangle', ft:'highpass', f:jazz ? 3500 : 4500, dec:cd, v:jazz ? .07 : .1},
    N('highpass', jazz ? 4500 : 5500, cd * 1.1, jazz ? .14 : .2, {f1:3200}), N('bandpass', 7500, cd * .5, .08, {q:.8})]};
  return k;
}
Object.keys(KITS).forEach(g => KITS[g].forEach(k => fillDrums(k, g)));
const kit = () => { const ks = KITS[S.genre]; return fillDrums(ks[(S.kit || 0) % ks.length], S.genre); };
