# WOPR Beat Machine

A drum-pattern generator for phone and computer, for the Pocket Operator PO-35, with a WarGames look. It also plays into a Teenage Engineering EP-40 Riddim over USB.

**Open the app:** https://matthelm88.github.io/wopr-beats/

The version number sits next to the WOPR title. The current version is V52.

## What's new

- **V52:** search the help behind the **?** button, and the app lights up the buttons to press.
- **V51:** wide layout on an iPad held sideways.
- **V50:** RIDDIM SCENES turns a song into scenes in an EP-40 project file.
- **V49:** RIDDIM LIVE plays the beat on the EP-40 as you edit it, and PADS IN enters notes from its pads.

## Files

| File | What's in it | Edit it to... |
|---|---|---|
| `index.html` | The page layout (buttons, tabs, sections) and the list of scripts | add a new button or section, or bump the version |
| `css/style.css` | All colors, fonts and layout | change the look |
| `js/core.js` | Shared helpers, the five tracks, app state, dice, patch hooks | rarely |
| `js/styles.js` | Genre grooves (tempo, swing, step odds) | add or tune a style |
| `js/kits.js` | Synthesized drum kits, three per style | add or tune a kit |
| `js/audio.js` | Sound engine and pitch effects | change how sounds are made |
| `js/history.js` | Back/forward history | rarely |
| `js/generate.js` | NEW BEAT, TWEAK, FILL, length changes | change how beats are rolled |
| `js/moves.js` | Section moves, spices, ROLL A SONG | add or tune a move |
| `js/sequencer.js` | Playback clock and playhead | change timing |
| `js/perform.js` | PERFORM page punch-in effects | add or tune an effect |
| `js/po.js` | PO VIEW helpers, build order, chain, copy text, MIDI | change the PO instructions |
| `js/render.js` | Draws every screen | change what a screen shows |
| `js/actions.js` | What each button does | change a button's behaviour |
| `js/main.js` | Starts the app, loads patches | rarely |
| `js/patches/` | Add-on features (`save-file.js` EXPORT/LOAD, `bass.js` BASS tab, `arrange.js` SONG tab, `grooves.js` LIB tab: world groove library and CROSSBREED, `fills.js` TOMS and CRASH lanes for fills, `stepview.js` GRID view of one pattern's drum and bass steps, `riddim.js` SEND TO RIDDIM on the OUT tab: records the beat and bass into an EP-40 over USB MIDI, `live.js` LIVE ON RIDDIM: plays the running beat on an EP-40 over USB MIDI as you edit it, and lets its pads fill in steps, `scenes.js` RIDDIM SCENES on the SONG and OUT tabs: writes the song into an EP-40 project file as patterns, scenes and a song list, `cloud.js` KEEP BEATS ON GITHUB on the OUT tab: saved beats also live in a secret gist, `wide.js` the computer layout: a computer window at least 1100 px wide, or an iPad held sideways, shows controls, drums, bass and effects side by side, and phones never see it, `help.js` HELP behind the ?: search for a task and the buttons light up; its task list is at the top of the file, `layout.js` the five-tab layout: BEAT with PADS · GRID · BASS · PO views, LIB, SONG, PERFORM, OUT) | add something new without touching the files above |

All scripts share one global scope, so a later file can use anything an earlier file defines. The load order is the list of `<script>` tags at the bottom of `index.html`.

## Adding a feature as a patch

1. Copy `js/patches/example-patch.js` to a new file, for example `js/patches/my-idea.js`, and write the feature there.
2. Add `'my-idea.js',` to the `PATCHES` list in `js/patches/patches.js`.
3. Upload both files.

A patch can add button actions (`A.name = ...`), run after every redraw (`on('render', fn)`), run once at start (`on('ready', fn)`), add styles or kits, or wrap an existing function. The example file shows each one.

## Updating the site

Upload only the files that changed (GitHub: **Add file → Upload files**, drag them in, **Commit changes**). Keep the folder structure: files in `js/` go in the `js` folder.

Each script tag ends in `?v=52`. When you change any file, raise that number in `index.html` (all of them, for example to `?v=53`) and upload `index.html` too, so phones load the new files instead of old cached copies.

After you commit, GitHub publishes the site by itself. The **Actions** tab shows a green tick when it's done. If the app still shows the old version after that, refresh the page.
