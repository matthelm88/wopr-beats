/* WOPR Beat Machine · patches
   Patch loader. To add a feature without touching the core files: put a .js file in js/patches/ and add its file name to PATCHES below. Patches load in order, after the app has started.
   All files share one global scope: anything defined in an earlier file can be used here.
   Load order is set in index.html. */
const PATCHES = [
  'save-file.js',        // EXPORT / LOAD buttons on the SAVED tab
  'bass.js',             // BASS tab: bass lines that match the style and follow the kick
  'arrange.js',          // SONG tab: intro, rise, main, outro, finish from the beat, with FM-1, PO and MIDI exports
  'grooves.js',          // LIB tab: world groove library, CROSSBREED into dance styles, triplet feel, ghost notes
  'fills.js',            // TOMS and CRASH lanes: fills move snare hits onto the toms and land on a crash
  'stepview.js',         // FULL VIEW: one pattern's drum and bass steps on a page of their own
  'layout.js',           // five tabs: BEAT (PADS · GRID · BASS · PO views), LIB, SONG, PERFORM, OUT; STYLE and KIT menus; ? guide
  'riddim.js',           // SEND TO RIDDIM on the OUT tab: records the beat and bass into an EP-40 over USB MIDI
  'cloud.js',            // KEEP BEATS ON GITHUB on the OUT tab: saved beats also live in a secret gist
  'wide.js',             // computer layout: a wide window with a mouse gets everything side by side; phones are untouched
  // 'example-patch.js',
];
const PATCH_V = (document.currentScript && new URL(document.currentScript.src, location.href).searchParams.get('v')) || WOPR_VERSION;
function loadPatches(done){
  let i = 0;
  const next = () => {
    if (i >= PATCHES.length) return done();
    const s = document.createElement('script');
    s.src = 'js/patches/' + PATCHES[i++] + '?v=' + PATCH_V;
    s.onload = next;
    s.onerror = () => { console.error('Patch failed to load:', s.src); next(); };
    document.body.appendChild(s);
  };
  next();
}
