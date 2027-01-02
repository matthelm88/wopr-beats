/* Punch Deck · patches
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
  'poly.js',             // POLY: a drum loops at its own length (polymeter) or spreads evenly over the bar (polyrhythm); the timing is in js/poly.js
  'layout.js',           // five tabs: BEAT (PADS · GRID · BASS · PO views), LIB, SONG, PERFORM, OUT; STYLE and KIT menus; ? guide
  'riddim.js',           // SEND TO RIDDIM on the OUT tab: records the beat and bass into an EP-40 over USB MIDI
  'live.js',             // LIVE ON RIDDIM: the running beat plays on the EP-40 as you edit it, and its pads can fill in steps
  'liveplay.js',         // MUTES and PAD SHUFFLE on PERFORM, for playing the Riddim live
  'cloud.js',            // KEEP BEATS ON GITHUB on the OUT tab: saved beats also live in a secret gist
  'scenes.js',           // RIDDIM SCENES on the SONG and OUT tabs: writes the song into an EP-40 project file as patterns, scenes and a song list
  'wide.js',             // computer layout: a wide window with a mouse gets everything side by side; phones are untouched
  'icons.js',            // line icons on the keys instead of words, and the sun / moon key that switches light and black (css/black.css)
  'deck.js',             // the hardware look: display, knobs and the LOOK switch on the OUT tab (css/deck.css)
  'source.js',           // names the rhythm on the display: category, genre, rhythm and version
  'clear.js',            // CLEAR GRID at the top right of every page: an empty beat to fill in by hand
  'samples.js',          // SAMPLES: opens a folder of sounds and puts them into the EP-40's slots and onto its pads (built from the Sample Deck source)
  'video.js',            // VIDEO: mark parts of a video and get them as WAV clips, for SAMPLES or as files (loads js/lib/mediabunny.js when needed)
  'help.js',             // HELP behind the ?: search for a task and the buttons to press light up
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
