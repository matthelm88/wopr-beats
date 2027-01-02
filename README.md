# Punch Deck

A drum-pattern generator for phone and computer, for the Pocket Operator PO-35, with a WarGames look. It also plays into a Teenage Engineering EP-40 Riddim over USB.

**Open the app:** https://matthelm88.github.io/wopr-beats/

The version number sits next to the title. The current version is V67.

## What's new

- **V67:** POLY, a new BEAT view for polyrhythm and polymeter. A drum can loop after its own number of steps (5 against the 16-step beat) or spread its hits evenly over the bar (3 against 4). One-tap starts, a die, and − / + for any drum. It plays live on the EP-40, and SEND TO RIDDIM, RIDDIM SCENES and the MIDI files write the whole cycle until everything starts together again.
- **V66:** VIDEO, opened from SAMPLES: watch a video, mark the parts worth sampling with IN and OUT, trim them, and send them to SAMPLES or save them as WAV files. Opens a video from the device, or an Internet Archive link (its sound can be read after downloading the file).
- **V65:** SAMPLES, a new page that puts your own sounds on the EP-40 over USB-C: open a folder, sort by kind or length, listen, drag sounds onto slots and from there onto pads, and delete what you don't need. It has its own key on a wide screen and sits under OUT on a phone.
- **V64:** the black look has separate greys for the top and bottom plates, the body, the screen and the keys, so every part stands out. Its keys and dials have soft shadows and shading again, as in the light look.
- **V63:** PERFORM has the whole page on a wide screen: big square effect pads on the left, mutes and solos with their own icons on the right. Effects, mutes, solos and PAD SHUFFLE follow one rule: they start at once and switch back at the end of the pattern. ALL OFF ends all of them together and replaces ALL BACK and PADS BACK. NEW MIX deals other shuffled pads.
- **V62:** the bass OCT keys now move the bass on the EP-40 too: live, in SEND TO RIDDIM and in RIDDIM SCENES. Before, the app cancelled the change out on the way to the EP-40. PAD SHUFFLE now reaches pads in groups A, B, C and D; SHUFFLE INTO picks which groups.
- **V61:** a sun / moon key at the top switches between the light grey hardware and a flat black one, thin line icons replace the words on the keys, the pads have clock-style numbers, and the lettering is bigger.
- **V60:** the app opens with a random groove from the library, NEW BEAT brings another one until you pick a STYLE, and the display names the rhythm: category, genre, name and version.
- **V59:** CLEAR GRID at the top right of every page empties the beat, bass and song so you can put in your own steps (◄ brings them back), and the app opens with a different random beat every time.
- **V58:** the hardware look: a grey unit with square keys, knobs and a black display, on phone, iPad and computer. OUT > LOOK brings back the green screen.
- **V57:** six new LIVE pads: BASS BOUNCE, KICK + SNARE, HATS ONLY, DROPOUT, REPEAT FADE and PAD BURST, and a SOLO key beside every mute.
- **V56:** the LIVE bank drops STUTTER 32, ROLL FASTER, ROLL SLOWER, DOUBLE TIME, SWING and ACCENT.
- **V55:** the app is now called Punch Deck (it was WOPR Beats). The web address and the saved data keep the old name, so links and saves still work.
- **V54:** play the EP-40 live: a LIVE bank of 16 effects that change the notes, octave effects that move its bass, mutes for single sounds and whole groups, and PAD SHUFFLE.
- **V53:** SETUP + SOUND CHECK keeps the drums and bass on their own sounds on the EP-40, MATCH BASS PAD sets the bass pitch, and drums or bass can be sent alone.
- **V52:** search the help behind the **?** button, and the app lights up the buttons to press.
- **V51:** wide layout on an iPad held sideways.
- **V50:** RIDDIM SCENES turns a song into scenes in an EP-40 project file.
- **V49:** RIDDIM LIVE plays the beat on the EP-40 as you edit it, and PADS IN enters notes from its pads.

## Files

| File | What's in it | Edit it to... |
|---|---|---|
| `index.html` | The page layout (buttons, tabs, sections) and the list of scripts | add a new button or section, or bump the version |
| `css/style.css` | Colors, fonts and layout of the classic green look, and the base for both | change the green look |
| `css/deck.css` | The hardware look, on top of `style.css`; its fonts are in `css/fonts/` | change the hardware look |
| `css/black.css` | The black colors, on top of `deck.css` | change the black look |
| `js/core.js` | Shared helpers, the five tracks, app state, dice, patch hooks | rarely |
| `js/styles.js` | Genre grooves (tempo, swing, step odds) | add or tune a style |
| `js/kits.js` | Synthesized drum kits, three per style | add or tune a kit |
| `js/audio.js` | Sound engine and pitch effects | change how sounds are made |
| `js/history.js` | Back/forward history | rarely |
| `js/generate.js` | NEW BEAT, TWEAK, FILL, length changes | change how beats are rolled |
| `js/moves.js` | Section moves, spices, ROLL A SONG | add or tune a move |
| `js/poly.js` | Timing for drums on their own loop length or even spacing, and writing the whole cycle out | change how polymeter and polyrhythm play |
| `js/sequencer.js` | Playback clock and playhead | change timing |
| `js/perform.js` | PERFORM page punch-in effects | add or tune an effect |
| `js/po.js` | PO VIEW helpers, build order, chain, copy text, MIDI | change the PO instructions |
| `js/render.js` | Draws every screen | change what a screen shows |
| `js/actions.js` | What each button does | change a button's behaviour |
| `js/main.js` | Starts the app, loads patches | rarely |
| `js/patches/` | Add-on features (`save-file.js` EXPORT/LOAD, `bass.js` BASS tab, `arrange.js` SONG tab, `grooves.js` LIB tab: world groove library and CROSSBREED, `fills.js` TOMS and CRASH lanes for fills, `stepview.js` GRID view of one pattern's drum and bass steps, `riddim.js` SEND TO RIDDIM on the OUT tab: records the beat and bass into an EP-40 over USB MIDI, `live.js` LIVE ON RIDDIM: plays the running beat on an EP-40 over USB MIDI as you edit it, and lets its pads fill in steps, `liveplay.js` MUTES and PAD SHUFFLE on PERFORM, `scenes.js` RIDDIM SCENES on the SONG and OUT tabs: writes the song into an EP-40 project file as patterns, scenes and a song list, `cloud.js` KEEP BEATS ON GITHUB on the OUT tab: saved beats also live in a secret gist, `wide.js` the computer layout: a computer window at least 1100 px wide, or an iPad held sideways, shows controls, drums, bass and effects side by side, and phones never see it, `icons.js` the line icons and the light / black key, `deck.js` the hardware look: display, knobs and the LOOK switch, `source.js` the rhythm's name on the display, `clear.js` CLEAR GRID at the top right of every page, `samples.js` SAMPLES: puts sounds on the EP-40 (a built file, its source is the Sample Deck project), `video.js` VIDEO: clips from a video, using `js/lib/mediabunny.js` (MPL 2.0) to read the sound, `help.js` HELP behind the ?: search for a task and the buttons light up; its task list is at the top of the file, `poly.js` the POLY view, `layout.js` the five-tab layout: BEAT with PADS · GRID · BASS · PO · POLY views, LIB, SONG, PERFORM, OUT) | add something new without touching the files above |

All scripts share one global scope, so a later file can use anything an earlier file defines. The load order is the list of `<script>` tags at the bottom of `index.html`.

## Adding a feature as a patch

1. Copy `js/patches/example-patch.js` to a new file, for example `js/patches/my-idea.js`, and write the feature there.
2. Add `'my-idea.js',` to the `PATCHES` list in `js/patches/patches.js`.
3. Upload both files.

A patch can add button actions (`A.name = ...`), run after every redraw (`on('render', fn)`), run once at start (`on('ready', fn)`), add styles or kits, or wrap an existing function. The example file shows each one.

## Updating the site

Upload only the files that changed (GitHub: **Add file → Upload files**, drag them in, **Commit changes**). Keep the folder structure: files in `js/` go in the `js` folder.

Each script tag ends in `?v=67`. When you change any file, raise that number in `index.html` (all of them, for example to `?v=68`) and upload `index.html` too, so phones load the new files instead of old cached copies.

After you commit, GitHub publishes the site by itself. The **Actions** tab shows a green tick when it's done. If the app still shows the old version after that, refresh the page.
