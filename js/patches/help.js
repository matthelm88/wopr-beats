/* Punch Deck · patch: HELP (v52)
   The ? in the header opens a search: type what you want to do ("delete sound") and pick a result.
   - APP tasks close the search and light up the real buttons one after another. You press them yourself; each press moves on.
     If the button is on another tab or view, that tab lights up first, in the phone, iPad and computer layouts alike.
   - RIDDIM tasks show the EP-40's panel with the keys to hold and press; WITH_RIDDIM switches them on. Steps follow Teenage Engineering's EP-40 guide.
   - Matching sections of the written guide are listed under the tasks. READ THE GUIDE opens all of it.
   To add a task, add an entry to APP or RID below.
   Loads last. All files share one global scope: anything defined in an earlier file can be used here. */
(() => {
  /* ---------- tasks in this app ----------
     [title, extra search words, steps, closing words]
     step: at   the page it is on: machine, steps, bass, po, lib, song, perform, saved; none = always on screen
           sel  the button, a list to try in order, or a function that finds it
           press  when sel is a whole list: the button in it that moves on
           menu true = it opens from the step before, so go back a step if it was closed
           say  what to do
           need 'moves' or 'pads': which panel has to be open on PADS
           next true = there may be several presses, so NEXT moves on
           via  a button that leads there when it is hidden (the LIB list)
           none what to say when there is nothing to point at */
  const WITH_RIDDIM = false;     // true also lists the tasks on the Riddim's own buttons (RID below). Off for now: Paolo wants the app's help first
  const PICK = {at:'machine', sel:['#wPick', '#mini'], say:'Pick the sound: tap its key.', need:'pads'};
  const PADS = {at:'machine', sel:'#pads', need:'pads', next:true};
  const SAVED = () => $('#saved .sitem') && $('#saved');
  const act = (a, v) => `[data-act="${a}"]` + (v === undefined ? '' : `[data-v="${v}"]`);
  const OUT = (sel, say, more) => Object.assign({at:'saved', sel:'#outPanel ' + sel, say}, more);
  const VID = (sel, say, more) => Object.assign({at:'video', sel, say, next:true}, more);      // video.js, opened from SAMPLES
  const SMP = (q, say, more) => Object.assign({at:'samples', sel:() => { for (const x of [].concat(q)){ const e = SAMPLES.$(x); if (e && e.getClientRects().length) return e; } return null; }, say, next:true}, more);
  const APP = [
    ['Delete all steps of one sound', 'delete sound clear drum kick snare hat remove empty silence erase', [PICK, {at:'machine', sel:act('clr'), need:'pads', say:'Tap CLR. It clears this sound on the pattern you are looking at.'}], 'That sound is empty on this pattern. On a longer beat, do the same on each pattern.'],
    ['Clear the whole grid', 'empty delete all everything start from scratch blank new own beat manual reset erase wipe', [{sel:'#clearGrid', say:'Tap CLEAR GRID. It takes out every drum and bass step.'}], 'The grid is empty. Tap steps to build your own beat, or tap ◄ at the top to bring the old one back.'],
    ['Delete one hit', 'delete sound remove step note erase wrong', [PICK, Object.assign({}, PADS, {say:'Lit pads are hits. Tap a lit pad to take it out.'})], ''],
    ['Add a hit', 'add step note sound program write draw put kick snare', [PICK, Object.assign({}, PADS, {say:'Tap an empty pad to add a hit on that step. Drag to paint several.'})], ''],
    ['Delete a saved beat', 'remove erase saves pattern', [{at:'saved', sel:SAVED, press:act('del'), say:'Tap DELETE next to the beat you want to remove.', scope:'#saved', none:'There are no saved beats on this device, so there is nothing to delete.'}, {sel:() => ui.confirmDel && $(`#saved [data-act="del"][data-v="${ui.confirmDel}"]`), say:'It now says CONFIRM. Tap it again to delete the beat for good.', menu:true}], ''],
    ['See which rhythm is loaded', 'name genre category version groove library what is this playing source', [{at:'machine', sel:['#dkSrc', '#srcLine'], say:'The name, its genre and its version are here. Tap it to open the groove on the LIB tab.', next:true}], ''],
    ['Make a new beat', 'generate roll random start fresh pattern add rhythm', [{at:'machine', sel:'#gen', say:'Tap NEW BEAT. It brings another groove from the library, or rolls one in the STYLE you picked.'}], 'The arrows at the top bring earlier beats back.'],
    ['Make a polyrhythm, like 3 against 4', 'poly polyrhythm cross rhythm 3:4 5:4 7:4 even triplet against over uneven', [{at:'poly', sel:'#pyR', press:'.btn', say:'Tap 3:4, 5:4 or 7:4. The kick plays 4 to the bar and another drum plays 3, 5 or 7 in the same time.'}], 'To change it, tap a drum and use − and +. Tap the lit key again to go back.'],
    ['Make a polymeter loop', 'poly polymeter odd loop length steps different lengths 5 7 phase evolving drift', [{at:'poly', sel:'#pyM', press:'.btn', say:'Tap 3, 5, 7 or 5+7. That drum goes round every 3, 5 or 7 steps while the beat stays in 16.'}], 'The display says after how many bars everything starts together again.'],
    ['Give one drum its own loop length', 'poly polymeter polyrhythm length steps sound custom own', [{at:'poly', sel:'#pyLanes', say:'Tap the drum you want to change.', next:true}, {at:'poly', sel:'#pyMode', press:'.btn', say:'Tap the loop for a loop of its own length, or the even marks to spread hits over the bar.'}, {at:'poly', sel:'#pyNum', say:'Set the number with − and +. Tap the lit steps above to take hits out.', next:true}], ''],
    ['Go back to an earlier beat', 'undo history previous restore mistake revert', [{sel:'#hPrev', say:'Tap ◄ at the top to step back, and ► to come forward. When it is dim, there is nothing earlier.', next:true}], ''],
    ['Change a beat a little', 'tweak vary variation', [{at:'machine', sel:act('vary'), say:'Tap TWEAK. It changes a few steps on this pattern and keeps the rest.'}], ''],
    ['Put a pattern back to its original groove', 'reset undo moves original restore', [{at:'machine', sel:'#actions ' + act('reset'), need:document.documentElement.dataset.look === 'deck' ? 'moves' : undefined, say:'Tap RESET. When it is dim, this pattern has not been changed by TWEAK or MOVES.', next:true}], ''],
    ['Switch between light and black', 'dark mode night day theme color colour look sun moon grey white', [{sel:['#tone', '#lookRow'], at:document.documentElement.dataset.look === 'deck' ? undefined : 'saved', say:'Tap the sun for the black look. It turns into a moon; tap that to go back to light.', next:true}], ''],
    ['Play or stop', 'start pause listen hear', [{sel:'#play', say:'Tap play. Tap it again to stop.'}], ''],
    ['Change the tempo', 'speed bpm faster slower', [{sel:'.runbar .tempo', say:'Tap − for slower or + for faster.', next:true}], ''],
    ['Change the style', 'genre music type big beat idm industrial punk funk', [{at:'machine', sel:act('cstyle'), say:'Tap STYLE. A new style rolls a new beat.'}, {sel:'#wmenu .wmpanel', say:'Pick a style.', menu:true}], ''],
    ['Change the drum kit', 'sounds sound swap different samples', [{at:'machine', sel:act('ckit'), say:'Tap KIT.'}, {sel:'#wmenu .wmpanel', say:'Pick a kit. The beat stays the same.', menu:true}], ''],
    ['Make the beat longer or shorter', 'length steps bars patterns loop 16 32 64', [{at:'machine', sel:act('csteps'), say:'Tap STEPS. 16 steps is 1 bar.'}, {sel:'#wmenu .wmpanel', say:'Pick a length.', menu:true}], ''],
    ['Add swing', 'groove shuffle feel timing', [{at:'machine', sel:['#setrow ' + act('cswing'), '[data-knob="swing"]'], say:'Tap SWING until it feels right.', next:true}], ''],
    ['Make beats wilder or calmer', 'defcon chaos complex simple random', [{at:'machine', sel:['#defcon', '[data-knob="def"]'], say:'Pick a DEFCON number. 5 is a classic groove, 1 goes wild.'}, {at:'machine', sel:'#gen', say:'Tap NEW BEAT to use it.'}], ''],
    ['Keep a sound through new beats', 'lock protect hold save drum', [PICK, {at:'machine', sel:'#trackbar ' + act('lock'), need:'pads', say:'Tap LOCK. NEW BEAT now leaves this sound alone. Tap it again to unlock.'}], ''],
    ['Hear one sound alone', 'solo isolate mute others only', [PICK, {at:'machine', sel:'#trackbar ' + act('solo'), need:'pads', say:'Tap SOLO. Tap it again to hear everything.'}], ''],
    ['Move a sound earlier or later', 'shift nudge offset rotate left right', [PICK, {at:'machine', sel:'#trackbar ' + act('shl'), also:'#trackbar ' + act('shr'), need:'pads', say:'Tap ◄ or ► to move all its hits one step.', next:true}], ''],
    ['Add a fill', 'drum roll toms crash transition', [{at:'machine', sel:'#actions ' + act('mv', 'FILL'), say:'Tap FILL. Tap it again for a different one.'}], ''],
    ['Add a build, break or drop', 'moves section breakdown rise gap half time spices ghost ratchet euclid', [{at:'machine', sel:'#moves', need:'moves', say:'Tap a move for this pattern. SPICES at the bottom are small tweaks that stack.', next:true}, {at:'machine', sel:'#actions ' + act('moves'), say:'Tap PADS to get the pads back.'}], ''],
    ['See all sounds at once', 'grid full view overview steps', [{at:'steps', sel:'#svDrums', say:'Every sound has its own row. Tap a box to add or remove a hit.', next:true}], ''],
    ['Roll a new bass line', 'bass generate random notes', [{at:'bass', sel:'#bgen', say:'Tap ROLL BASS. The drums stay as they are.'}], ''],
    ['Edit bass notes', 'bass add delete remove note change melody', [{at:'bass', sel:'#bgrid', say:'Rows are notes, columns are steps. Tap an empty box to add a note, or a lit one to remove it.', next:true}], ''],
    ['Delete the bass line', 'bass clear remove erase empty', [{at:'bass', sel:'#bact ' + act('bclr'), say:'Tap CLR. It clears the bass on this pattern.'}], ''],
    ['Mute the bass', 'bass silence off turn hear volume quiet', [{at:'bass', sel:'#bset ' + act('bhear'), say:'Tap HEAR until it says MUTE. Tap on for MIX to bring it back.', next:true}], ''],
    ['Change the key or scale', 'bass pitch notes minor major tune', [{at:'bass', sel:'#bset ' + act('bkey'), also:'#bset ' + act('bscale'), say:'Tap KEY or SCALE until you reach the one you want.', next:true}], ''],
    ['Move the bass up or down an octave', 'bass low high pitch octave', [{at:'bass', sel:'#bact ' + act('boct', '-1'), also:'#bact ' + act('boct', '1'), say:'Tap OCT▼ or OCT▲.', next:true}], ''],
    ['Keep the bass and change the drums', 'bass lock protect', [{at:'bass', sel:'#bact ' + act('block'), say:'Tap LOCK. NEW BEAT now leaves the bass alone.'}], ''],
    ['Load a real groove', 'library lib add world reggae dub dancehall afrobeat rhythm genre browse', [{at:'lib', sel:'#llist', via:'.lback', say:'Scroll the list and tap a groove.'}, {at:'lib', sel:'#lplay', say:'Tap here to load it as written and play it.'}], ''],
    ['Mix a groove with a dance beat', 'crossbreed blend combine library', [{at:'lib', sel:'#llist', via:'.lback', say:'Tap a groove.'}, {at:'lib', sel:'#lhostBtn', say:'Tap to choose the dance style.'}, {at:'lib', sel:'#ldrop .ldpanel', say:'Pick one.', menu:true}, {at:'lib', sel:'#lx', say:'Tap CROSSBREED.'}], ''],
    ['Turn the beat into a song', 'arrange intro outro structure sections', [{at:'song', sel:act('sbuild'), say:'Tap BUILD to make an intro, rise, main part, outro and finish from your beat.'}, {at:'song', sel:act('splay'), say:'Tap to play the whole song.'}], ''],
    ['Change one section of the song', 'arrange intro rise main outro length repeat edit', [{at:'song', sel:'#sstrip', say:'Tap the section.'}, {at:'song', sel:'#sctl', say:'LEN sets its length, ROLL makes a new version and LOOP plays only this section.', next:true}, {at:'song', sel:'#sgrid', say:'Tap the grid to edit its steps.', next:true}], ''],
    ['Play live effects', 'punch in fx perform stutter filter delay echo glitch', [{at:'perform', sel:'#banks', say:'Pick a bank of effects.', next:true}, {at:'perform', sel:'#fxgrid', say:'Tap a pad to start an effect. Tap it again to end it.', next:true}, {at:'perform', sel:'#allOffBtn', say:'ALL OFF ends every effect, mute, solo and pad shuffle at the end of the pattern.', next:true}], ''],
    ['Record effects into the beat', 'punch in fx perform capture rec', [{at:'perform', sel:'#recBtn', say:'Tap REC so it turns red.'}, {at:'perform', sel:'#fxgrid', say:'Play the effect pads. They are written into the pattern.', next:true}, {at:'perform', sel:'#recBtn', say:'Tap REC again when you are done.'}], ''],
    ['Delete recorded effects', 'fx clear remove erase punch wipe', [{at:'perform', sel:'#wipeBtn', say:'Tap CLEAR FX. It removes every recorded effect from the beat.'}], ''],
    ['Save a beat', 'keep store', [{sel:'.hright ' + act('save'), say:'Tap SAVE. The beat goes on the list on the OUT tab.'}], ''],
    ['Open a saved beat', 'load find saves', [{at:'saved', sel:SAVED, press:act('load'), scope:'#saved', say:'Tap LOAD next to the beat.', none:'There are no saved beats on this device yet. Tap SAVE at the top to make one.'}], ''],
    ['Move saved beats to another device', 'export import backup file transfer copy phone computer', [{at:'saved', sel:act('exportSaves'), say:'Tap EXPORT here to make a file, and send that file to the other device.', next:true}, {at:'saved', sel:act('loadSaves'), say:'On the other device, open OUT and tap LOAD FILE.', next:true}], ''],
    ['Back up beats to GitHub', 'cloud sync keep safe', [OUT('#clIn, #outPanel ' + act('clSync'), 'Paste your GitHub key here and tap CONNECT. Once connected, SYNC NOW is here instead.', {next:true})], ''],
    ['Play the beat live on the Riddim', 'ep-40 ep40 midi connect usb sync', [{at:'saved', sel:['#lvBar ' + act('live'), '#outPanel ' + act('live')], say:'Plug the Riddim in by USB, then tap RIDDIM LIVE.', next:true}, {sel:'#play', say:'Press play. The beat plays on the Riddim’s own sounds.'}], ''],
    ['Play effects on the Riddim', 'ep-40 ep40 midi punch in fx perform stutter glitch reverse half time dropout hats repeat burst chance fade fill live', [{at:'perform', sel:'#banks [data-v="3"]', say:'Turn RIDDIM LIVE on first. Then tap bank 4, LIVE.'}, {at:'perform', sel:'#fxgrid', say:'Tap a pad to start an effect. Tap it again to end it at the end of the pattern.', next:true}], 'Effects in the other banks that repeat or move steps work on the Riddim too. Dimmed ones do not.'],
    ['Move the Riddim’s bass up or down while playing', 'ep-40 ep40 octave pitch live jump', [{at:'perform', sel:'#banks [data-v="3"]', say:'Tap bank 4, LIVE.'}, {at:'perform', sel:'#fxgrid [data-fx="BUP"]', also:'#fxgrid [data-fx="BJMP"]', say:'Tap BASS UP, BASS DOWN or BASS JUMP.', next:true}], ''],
    ['Mute sounds while playing', 'live mute drop out silence drums bass group kick unmute riddim', [{at:'perform', sel:['#muteGrid', '#banks .mbank'], say:'MUTES is on PERFORM. Tap a sound to drop it out. Tap it again and it comes back at the end of the pattern. DRUMS and BASS mute the whole group.', next:true}], ''],
    ['Solo a sound while playing', 'live solo only one drum bass kick isolate hear alone riddim', [{at:'perform', sel:['#muteGrid', '#banks .mbank'], say:'MUTES is on PERFORM. Tap SOLO under a sound to hear only that one. Solo more to add them. ALL OFF ends every solo and mute at the end of the pattern.', next:true}], ''],
    ['Shuffle the Riddim’s pads', 'ep-40 ep40 swap random mix drum pads normal reset live', [{at:'perform', sel:['#padShuffle', '#banks .mbank'], say:'Tap PAD SHUFFLE, under MUTES on PERFORM. Every drum moves to a random pad.', next:true}, {at:'perform', sel:['#intoRow', '#banks .mbank'], say:'Pick the groups it uses. Empty pads are silent, so switch off a group with few sounds.', next:true}, {at:'perform', sel:['#padShuffle', '#banks .mbank'], say:'Tap PAD SHUFFLE again to go back at the end of the pattern. NEW MIX deals other pads.', next:true}], ''],
    ['Fix wrong or high-pitched sounds on the Riddim', 'ep-40 ep40 bass pitch octave tune match channel keys drums setup live', [OUT(act('rdSetup'), 'Plug the Riddim in, then tap SETUP + SOUND CHECK.'), {sel:'#rdCheck', say:'Turn KEYS off on the Riddim, then tap MATCH BASS PAD and tap the bass pad.', menu:true, next:true}], ''],
    ['Fill in steps with the Riddim’s pads', 'ep-40 ep40 pads in midi record input tap', [{at:'saved', sel:['#lvBar ' + act('lvPads'), '#outPanel ' + act('lvPads')], say:'Tap PADS IN, then tap the Riddim’s pads in time with the beat.', next:true}], ''],
    ['Record the beat into the Riddim', 'ep-40 ep40 send midi transfer export', [OUT(act('riddim'), 'Tap SEND TO RIDDIM.'), {sel:['#rdCon', '#rdPanel'], say:'Tap CONNECT, then follow the page. It says when to hold RECORD.', menu:true}], ''],
    ['Put your own sounds on the Riddim', 'ep-40 ep40 samples sample load folder drive wav upload transfer usb pads slots import', [SMP('#open', 'Open the folder with your sounds.'), SMP('#link', 'Plug the Riddim in by USB-C and press CONNECT RIDDIM.', {none:'The Riddim is connected.'}), SMP('#list', 'Pick sounds. On a touch screen, press SELECT first to pick several.'), SMP(['#slots', '#pads'], 'Drag them onto a slot or a pad. They fill the next ones too.'), SMP('#send', 'Press SEND TO RIDDIM. It asks before it replaces anything.')], ''],
    ['Take samples from a video', 'video film movie clip extract lost found internet archive org record sound wav chop mark', [VID(() => SAMPLES.$('#video'), 'Press VIDEO.', {at:'samples'}), VID('.vdsrc', 'Open a video from this device, or paste an Internet Archive link and press LOAD.'), VID('.vdio', 'Play it. Press IN where a sound starts and OUT where it ends, as often as you like.'), VID('#vdList', 'Your clips are here. Hear, rename or delete them, and trim with − and +.'), VID('#vdOut', 'Send the clips to SAMPLES, or save them as WAV files.')], ''],
    ['Delete sounds from the Riddim', 'ep-40 ep40 samples slots clear free space memory wipe', [SMP(['#slots', '#tabs'], 'Connect the Riddim. In SLOTS, click the sounds you want to delete.'), SMP(['#wipe', '#tabs'], 'Press the bin. It tells you which pads use them before it deletes.')], ''],
    ['Put the song on the Riddim as scenes', 'ep-40 ep40 project export send transfer', [OUT(act('scenes'), 'Tap RIDDIM SCENES. This one needs a computer.'), {sel:['#scOpen', '#scPanel'], say:'Open a project file saved with the EP Sample Tool, then follow the page.', menu:true, next:true}], ''],
    ['Save a MIDI file', 'export mid download daw', [OUT(act('midi'), 'Tap BEAT MIDI for the drums. BASS MIDI and SONG MIDI are next to it.', {next:true})], ''],
    ['Program the beat into the PO-35', 'pocket operator po copy steps mono', [{at:'po', sel:['#po', '#steps'], say:'This grid is laid out like the PO’s buttons. Enter the lit steps.', next:true}, {at:'po', sel:'#infoBtn', say:'STEP LIST shows the same thing as text, with a build order.', next:true}], ''],
  ];

  /* ---------- tasks on the Riddim (EP-40) ----------
     [title, extra search words, steps, note]   step: [what to do, 'keys']   ~KEY = hold it, KEY = press it; KX and KY are the knobs */
  const SYS = (code, say) => [['Hold SHIFT and press ERASE to open the settings.', '~SHIFT ERASE'], [say + ' Then press ENTER.', [...new Set(code)].join(' ') + ' ENTER'], ['Press MAIN to leave.', 'MAIN']];
  const PADN = '1 2 3 4 5 6 7 8 9';
  const RID = [
    ['Delete a sound for good', 'delete sound sample remove erase memory free space', [['Press SOUND.', 'SOUND'], ['Press the group, then the pad with the sound.', 'A B C D ' + PADN], ['Hold ERASE and SOUND together until SND blinks.', '~ERASE ~SOUND']], 'This removes the sound from the Riddim’s memory and can’t be undone. To keep the sound and only clear the pad, use “Take a sound off a pad”.'],
    ['Take a sound off a pad', 'delete sound remove empty unassign clear', [['Press SOUND.', 'SOUND'], ['Press the group, then the pad.', 'A B C D ' + PADN], ['Hold SOUND and type 000.', '~SOUND 0']], 'The sound stays in the library, so you can load it again.'],
    ['Delete all hits of one sound', 'delete sound notes track erase remove pad pattern', [['Press PLAY if it is running, so it stops.', 'PLAY'], ['Press the group.', 'A B C D'], ['Hold ERASE and the sound’s pad until TRK blinks.', '~ERASE ~1']], 'Pad 1 is only the example. This clears the pad’s notes in this pattern; the sound stays.'],
    ['Delete one hit', 'delete sound note step remove erase wrong', [['While stopped, press − or + to reach the step.', '- +'], ['Hold ERASE and tap the lit pad.', '~ERASE 1']], 'Pad 1 is only the example.'],
    ['Delete hits while it plays', 'delete sound erase live remove', [['Press PLAY.', 'PLAY'], ['Hold ERASE and the pad. Hits go as they pass.', '~ERASE ~1']], 'Pad 1 is only the example.'],
    ['Delete a pattern', 'clear erase remove group notes', [['Stop playback.', 'PLAY'], ['Hold ERASE and the group button until PTN blinks.', '~ERASE ~A']], 'Group A is only the example. The sounds stay on their pads.'],
    ['Delete a scene', 'clear erase remove', [['Go to the scene: hold MAIN and press − or +.', '~MAIN - +'], ['Hold ERASE and MAIN for two seconds.', '~ERASE ~MAIN']], 'This empties the scene’s patterns. If another scene uses the same patterns, it goes quiet too.'],
    ['Delete fader moves', 'automation erase remove clear', [['Stop playback.', 'PLAY'], ['Hold ERASE and FADER until FDR blinks.', '~ERASE ~FADER']], ''],
    ['Undo', 'mistake back restore revert', [['Hold SHIFT and press B.', '~SHIFT B']], 'It works while the little house on the screen is lit.'],
    ['Choose a sound for a pad', 'change load swap sample browse pick assign', [['Press SOUND.', 'SOUND'], ['Press the group, then the pad.', 'A B C D ' + PADN], ['Press − or + to browse, or hold SOUND and type the sound’s number.', '- +']], ''],
    ['Change a sound’s volume or pitch', 'louder quieter level tune', [['Press SOUND, then the pad.', 'SOUND 1'], ['Knob X is volume and knob Y is pitch.', 'KX KY'], ['Press MAIN to go back.', 'MAIN']], 'Pad 1 is only the example.'],
    ['Trim a sound', 'start end cut length edit sample', [['Press the pad, then hold SHIFT and press SOUND.', '~SHIFT SOUND'], ['Press + until the screen says TRI.', '+'], ['Knob X moves the start and knob Y sets the length.', 'KX KY']], ''],
    ['Copy a sound to another pad', 'paste duplicate', [['Press SOUND, then the pad to copy.', 'SOUND'], ['Hold SHIFT and press C to copy.', '~SHIFT C'], ['Press the new pad.', PADN], ['Hold SHIFT and press D to paste.', '~SHIFT D']], ''],
    ['Record a beat live', 'rec capture play start', [['Press the group.', 'A B C D'], ['Press RECORD, let go, then press PLAY.', 'RECORD PLAY'], ['After four clicks, play the pads.', PADN], ['Press PLAY to stop.', 'PLAY']], ''],
    ['Add a hit step by step', 'sequence program note write', [['While stopped, press − or + to reach the step.', '- +'], ['Hold RECORD and press the pad.', '~RECORD 1']], 'Pad 1 is only the example.'],
    ['Make a pattern longer', 'length bars shorter', [['Press the group.', 'A B C D'], ['Hold RECORD and press + for longer or − for shorter.', '~RECORD - +']], ''],
    ['Start a new, empty pattern', 'blank create fresh', [['Press the group.', 'A B C D'], ['Hold SHIFT and press A.', '~SHIFT A']], 'The old pattern is kept.'],
    ['Copy a pattern', 'paste duplicate', [['Press the group.', 'A B C D'], ['Hold SHIFT and press C twice. Once copies only a bar.', '~SHIFT C'], ['Go where you want it, then hold SHIFT and press D.', '~SHIFT D']], ''],
    ['Fix sloppy timing', 'quantize snap late early correct', [['While stopped, hold SHIFT and press TIMING.', '~SHIFT TIMING'], ['Press the pad to snap its hits to the grid.', PADN], ['Press MAIN to go back.', 'MAIN']], ''],
    ['Add swing', 'groove shuffle feel timing', [['Press TIMING.', 'TIMING'], ['Turn knob Y. Swing works on the 1/8 and 1/16 intervals, which knob X picks.', 'KY']], ''],
    ['Repeat a sound fast', 'note repeat roll hats arpeggio', [['Hold TIMING and a pad.', '~TIMING ~3']], 'Pad 3 is only the example.'],
    ['Play a sound as notes', 'keys melody bass keyboard pitch', [['Press the pad.', '1'], ['Press KEYS. The 12 pads now play that sound at different pitches.', 'KEYS'], ['Hold KEYS and press − or + to change the octave.', '~KEYS - +']], 'Pad 1 is only the example.'],
    ['Change the tempo', 'speed bpm faster slower', [['Press TEMPO.', 'TEMPO'], ['Turn knob X.', 'KX'], ['Press MAIN to go back.', 'MAIN']], 'If the Riddim follows this app’s clock, change the tempo here in the app instead.'],
    ['Make a new scene', 'duplicate copy commit section', [['Hold SHIFT and press MAIN. You are now on a copy, and the scene before it is kept.', '~SHIFT MAIN']], ''],
    ['Go to another scene', 'switch change select', [['Hold MAIN and press − or +.', '~MAIN - +']], ''],
    ['Put scenes in a song', 'arrange list order structure song mode', [['Hold MAIN and press ENTER to open the song list.', '~MAIN ENTER'], ['Hold SHIFT and press A to add a position.', '~SHIFT A'], ['Hold SHIFT and press − or + to choose its scene.', '~SHIFT - +'], ['Hold SHIFT and press PLAY to hear it from the start.', '~SHIFT PLAY']], ''],
    ['Take a scene out of the song', 'delete remove cut position list', [['Hold MAIN and press ENTER to open the song list.', '~MAIN ENTER'], ['Press − or + to reach the position.', '- +'], ['Hold SHIFT and press C to cut it.', '~SHIFT C']], 'The scene itself is not deleted.'],
    ['Change project', 'switch open select new', [['Hold MAIN, then hold a number from 1 to 9.', '~MAIN ' + PADN]], 'If that changes the scene, quick select is on. Hold MAIN, press the dot pad, then hold the number.'],
    ['Sample a sound', 'record mic microphone line usb capture', [['Press the group.', 'A B C D'], ['Press SAMPLE.', 'SAMPLE'], ['Press − or + to pick the source: mic, line in, resample or USB.', '- +'], ['Hold a pad while the sound plays, then let go.', '~1'], ['Press MAIN when you are done.', 'MAIN']], 'Use an empty pad: a new take replaces what is on it. Pad 1 is only the example.'],
    ['Chop a sample', 'slice cut split', [['Press the pad, then hold SHIFT and press SAMPLE.', '~SHIFT SAMPLE'], ['Press an empty group. It replaces every pad in that group.', 'A B C D'], ['Press − or + to set the number of slices.', '- +']], ''],
    ['Play punch-in effects', 'fx live stutter', [['Press PLAY.', 'PLAY'], ['Hold FX and press the pads. Press harder for more.', '~FX ' + PADN]], ''],
    ['Add an effect to a group', 'fx delay reverb echo', [['Press the group, then FX.', 'A FX'], ['Press − or + to choose the effect.', '- +'], ['Slide the fader up to add it.', 'SLIDER'], ['Press MAIN to go back.', 'MAIN']], 'Group A is only the example.'],
    ['Change what the fader does', 'filter volume level pan', [['Press the group.', 'A B C D'], ['Hold FADER and press a pad. The job is printed above each pad.', '~FADER 7 8 9 4 5 6 1 2 3 . 0 ENTER']], ''],
    ['Load a Supertone', 'synth siren', [['Press SOUND, the group, then the pad.', 'SOUND'], ['Hold SOUND and press the dot pad.', '~SOUND .'], ['Keep holding and press a number from 0 to 9.', '~SOUND 0 ' + PADN]], ''],
    ['Set a pad’s MIDI channel', 'bass channel 2 setup app', [['Press the pad, then hold SHIFT and press SOUND.', '~SHIFT SOUND'], ['Press + until the screen says MIDI.', '+'], ['Turn knob X to the channel. This app sends bass on channel 2.', 'KX'], ['Press MAIN to go back.', 'MAIN']], ''],
    ['Follow this app’s tempo', 'midi clock sync', SYS('101', 'Type 101.'), 'To run on its own again, do the same with 100.'],
    ['Run without the app again', 'midi clock sync off play not start won’t', SYS('100', 'Type 100.'), ''],
    ['Turn quick select off or on', 'main number changes scene project', SYS('420', 'Type 420 for off, or 421 for on.'), ''],
  ];
  /* the panel: [key, column, row]; the words printed under or over a key are its SHIFT or FADER job */
  const PANEL = [['VOL',0,0],['SOUND',1,0,'EDIT'],['MAIN',2,0,'COMMIT'],['TEMPO',3,0,'LOOP'],['KX',5,0],['KY',6,0],
    ['KEYS',0,1],['A',1,1,'NEW'],['7',2,1],['8',3,1],['9',4,1],['SAMPLE',5,1,'CHOP'],['TIMING',6,1,'CORRECT'],
    ['FADER',0,2],['B',1,2,'UNDO'],['4',2,2],['5',3,2],['6',4,2],['FX',5,2,'OUTPUT'],['ERASE',6,2,'SYSTEM'],
    ['SLIDER',0,3],['C',1,3,'COPY'],['1',2,3],['2',3,3],['3',4,3],['-',5,3],['+',6,3],
    ['SHIFT',0,4],['D',1,4,'PASTE'],['.',2,4],['0',3,4],['ENTER',4,4],['RECORD',5,4],['PLAY',6,4]];
  const SHOW = {KX:'X', KY:'Y', '-':'−', '.':'•', SLIDER:'▮', VOL:'VOL'};

  const all = [...APP.map(t => ({kind:'app', title:t[0], words:t[1], steps:t[2], end:t[3]})),
               ...(WITH_RIDDIM ? RID : []).map(t => ({kind:'rid', title:t[0], words:t[1], steps:t[2], end:t[3]}))];

  /* ---------- search ---------- */
  const STOP = new Set('a an the to of on in my me i is it how do does can you want with for and or this that what where show please get up all some it make our them'.split(' '));
  const SAME = [['delete','remove','erase','clear','wipe','empty','trash'], ['sound','sample','drum','instrument','sounds','samples','drums'], ['hit','step','note','hits','steps','notes'],
    ['volume','louder','quieter','level','loud','quiet'], ['tempo','speed','bpm','faster','slower'], ['undo','revert','mistake'], ['effect','effects','fx'], ['copy','duplicate','clone'],
    ['riddim','ep40','ep-40','ep'], ['save','store','keep'], ['open','load'], ['new','create','generate','make','roll'], ['beat','beats','pattern','groove','loop','rhythm','rhythms'], ['song','arrange','arrangement'], ['timing','quantize','quantise'], ['long','longer','length','short','shorter']];
  const split = s => s.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9-]+/).filter(Boolean);
  function near(a, b){                                        // one typo in a word of four letters or more: missing, extra, wrong or swapped
    if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
      || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const hit = (q, ws) => ws.some(w => w === q) ? 1 : ws.some(w => w.startsWith(q)) ? .85 : 0;
  function word(q, ws){                                       // 0 to 1: how well one typed word fits a list of words
    const d = hit(q, ws); if (d) return d;
    const g = SAME.filter(s => s.some(w => w === q || (q.length > 3 && near(q, w))));
    if (g.some(s => s.some(w => ws.includes(w)))) return .6;
    return ws.some(w => near(q, w)) ? .55 : 0;
  }
  all.forEach(t => { t.tw = split(t.title); t.ww = split(t.words); t.sw = split(t.steps.map(s => s.say || s[0]).join(' ')); });
  function find(text, kind){
    const qs = split(text), use = qs.filter(q => !STOP.has(q)), q = use.length ? use : qs;
    const found = all.filter(t => kind === 'all' || t.kind === kind).map((t, i) => {
      let got = 0, sc = 0;
      q.forEach(w => { const s = Math.max(word(w, t.tw) * 3, word(w, t.ww) * 2, hit(w, t.sw)); if (s){ got++; sc += s; } });
      return {t, i, got, sc};
    }).filter(r => r.got).sort((a, b) => b.got - a.got || b.sc - a.sc || a.i - b.i), best = found.length ? found[0].got : 0;
    return found.filter(r => r.got === best).map(r => r.t);          // every word fits, or failing that the closest
  }
  function guideHits(text){
    const q = split(text).filter(w => !STOP.has(w) && w.length > 2); if (!q.length) return [];
    return [...$$('#tab-guide section')].map(s => {
      const h = s.querySelector('h2').textContent, hw = split(h), bw = split(s.textContent);
      return {s, h, sc:q.every(w => hit(w, bw)) ? 1 + q.filter(w => hit(w, hw)).length * 2 : 0};
    }).filter(r => r.sc).sort((a, b) => b.sc - a.sc).slice(0, 3);
  }

  /* ---------- the search page ---------- */
  let kind = 'all', shown = [], guides = [], from = null;
  const sheet = () => $('#hpSheet');
  const row = (t, i) => `<button class="hprow" data-act="hpGo" data-v="${i}"><span>${t.title}</span>${WITH_RIDDIM ? `<small class="${t.kind}">${t.kind === 'app' ? 'APP' : 'RIDDIM'}</small>` : ''}</button>`;
  function list(){
    const text = $('#hpIn').value.trim(), box = $('#hpList');
    $$('#hpKind .btn').forEach(b => { b.classList.toggle('on', b.dataset.v === kind); b.setAttribute('aria-pressed', b.dataset.v === kind); });
    $('#hpClr').hidden = !text;
    guides = text && kind !== 'rid' ? guideHits(text) : [];
    if (text) shown = find(text, kind); else shown = all.filter(t => kind === 'all' || t.kind === kind);
    let h = '', last = '';
    shown.forEach((t, i) => {
      if (WITH_RIDDIM && !text && t.kind !== last){ last = t.kind; h += `<h3>${last === 'app' ? 'IN THIS APP' : 'ON THE RIDDIM'}</h3>`; }
      h += row(t, i);
    });
    if (text && !shown.length) h = '<p class="hpnone">Nothing matches that. Try one or two plain words, such as “delete”, “tempo” or “bass”.</p>';
    if (guides.length) h += '<h3>IN THE WRITTEN GUIDE</h3>' + guides.map((g, i) => `<button class="hprow" data-act="hpRead" data-v="${i}"><span>${g.h}</span><small>READ</small></button>`).join('');
    box.innerHTML = h; box.scrollTop = 0;
  }
  function view(v){ $('#hpFind').hidden = v !== 'find'; $('#hpDev').hidden = v !== 'dev'; }
  A.help = () => {
    endTour(); from = document.activeElement; if (A.wmclose) A.wmclose();
    sheet().hidden = false; view('find'); $('#hpIn').value = ''; list();
    if (matchMedia('(any-hover:hover) and (any-pointer:fine)').matches) $('#hpIn').focus(); else $('#hpClose').focus({preventScroll:true});   // on a phone the keyboard waits for a tap
  };
  A.hpClose = () => { sheet().hidden = true; if (from && document.contains(from)) from.focus({preventScroll:true}); from = null; };
  A.hpKind = v => { kind = v; list(); };
  A.hpClr = () => { $('#hpIn').value = ''; list(); $('#hpIn').focus(); };
  A.hpGuide = () => { A.hpClose(); A.tab('guide'); };
  A.hpRead = v => { const g = guides[+v]; A.hpGuide(); if (g) g.s.scrollIntoView({block:'start'}); };
  A.hpBack = () => { view('find'); };
  A.hpGo = v => {
    const t = shown[+v]; if (!t) return;
    if (t.kind === 'rid'){ dev = t; di = 0; view('dev'); drawDev(); $('#hpDev').scrollTop = 0; return; }
    A.hpClose(); startTour(t);
  };

  /* ---------- a Riddim task: the panel with its keys lit ---------- */
  let dev = null, di = 0;
  const name = k => k === 'KX' ? 'KNOB X' : k === 'KY' ? 'KNOB Y' : k === 'SLIDER' ? 'THE FADER' : SHOW[k] || k;
  function drawDev(){
    const [say, keys] = dev.steps[di], ks = keys.split(' '), n = dev.steps.length;
    const held = ks.filter(k => k[0] === '~').map(k => k.slice(1)), tap = ks.filter(k => k[0] !== '~');
    $('#hpDTitle').textContent = dev.title;
    $('#hpPanel').innerHTML = PANEL.map(([k, c, r, sub]) => {
      const cls = (held.includes(k) ? ' hold' : tap.includes(k) ? ' tap' : '') + (/^(VOL|KX|KY)$/.test(k) ? ' knob' : /^([0-9.]|ENTER)$/.test(k) ? ' num' : /^[A-D]$/.test(k) ? ' grp' : '');
      return `<div class="hpk${cls}" style="grid-area:${r + 1}/${c + 1}"><b class="${k.length > 5 && !SHOW[k] ? 'l' : ''}">${SHOW[k] || k}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    }).join('');
    $('#hpPanel').setAttribute('aria-label', [held.length ? 'Hold ' + held.map(name).join(' and ') : '', tap.length ? 'Press ' + tap.map(name).join(', ') : ''].filter(Boolean).join('. '));
    $('#hpDN').textContent = n > 1 ? `STEP ${di + 1} OF ${n}` : '';
    $('#hpDSay').textContent = say;
    $('#hpDNote').textContent = dev.end || ''; $('#hpDNote').hidden = !dev.end;
    $('#hpDPrev').disabled = di === 0;
    $('#hpDNext').textContent = di === n - 1 ? 'DONE' : 'NEXT';
  }
  A.hpDPrev = () => { if (di) di--; drawDev(); };
  A.hpDNext = () => { if (di < dev.steps.length - 1){ di++; drawDev(); } else A.hpClose(); };

  /* ---------- an app task: light up the real buttons ---------- */
  let tour = null, timer = 0;
  const seen = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
  const firstSeen = sel => { if (typeof sel === 'function'){ const el = sel(); return seen(el) ? el : null; } for (const s of [].concat(sel)) for (const el of $$(s)) if (seen(el)) return el; return null; };
  const label = b => b.textContent.trim();
  function way(s){                                            // the target is not on screen: which button leads there
    const beat = ['machine', 'steps', 'bass', 'po'].includes(s.at), nav = v => { const b = firstSeen(`.navtabs [data-v="${v}"]`); return b && {el:b, say:`First tap ${label(b)}.`}; };
    if (s.via){ const b = firstSeen(s.via); if (b) return {el:b, say:`First tap ${label(b)}.`}; }
    if (!s.at) return null;
    const onBeat = ['machine', 'steps', 'bass', 'po'].includes(ui.tab);
    if (s.at === 'samples' && ui.tab !== 'samples' && !firstSeen('.navtabs [data-v="samples"]')){   // a phone opens SAMPLES from OUT
      const b = ui.tab === 'saved' && firstSeen('#outPanel [data-v="samples"]'); return b ? {el:b, say:`First tap ${label(b)}.`} : nav('saved');
    }
    if (s.at === 'video' && ui.tab !== 'video') return ui.tab === 'samples' ? {el:SAMPLES.$('#video'), say:'First press VIDEO.'} : way({at:'samples'}) || nav('samples');
    if (s.at === 'poly' && ui.tab !== 'poly'){ const b = firstSeen(['#pyGo', '.bviews [data-v="poly"]']); return b ? {el:b, say:'First tap POLY.'} : nav('beat'); }
    if (!beat) return ui.tab === s.at ? null : nav(s.at);
    if (s.at === 'po' && ui.wide && document.documentElement.dataset.look === 'deck' && ui.tab !== 'po'){   // the hardware look opens the PO steps from OUT
      const b = ui.tab === 'saved' && firstSeen('#outPanel [data-act="ostep"]'); return b ? {el:b, say:`First tap ${label(b)}.`} : nav('saved');
    }
    if (!onBeat) return nav('beat');
    const home = $('#tab-' + s.at);
    if (!seen(home) && !(home && !home.hidden && getComputedStyle(home).display === 'contents')){
      const b = ui.wide ? firstSeen(s.at === 'steps' || s.at === 'bass' ? '#wCtr [data-v="all"]' : `.wsw [data-v="${s.at}"]`) : firstSeen(`.bviews [data-v="${s.at}"]`);
      return b && {el:b, say:`First tap ${label(b)}.`};
    }
    if (s.need && (s.need === 'moves') !== !!ui.movesOpen){ const b = firstSeen('#actions [data-act="moves"]'); return b && {el:b, say:`First tap ${label(b)}.`}; }
    return null;
  }
  function startTour(t){
    tour = {t, i:0, since:performance.now(), key:''};
    $('#hpTour').hidden = false; clearInterval(timer); timer = setInterval(place, 120); place();
    $('#hpTip').focus({preventScroll:true});
  }
  function endTour(){ if (!tour) return; tour = null; clearInterval(timer); $('#hpTour').hidden = true; }
  A.hpEnd = endTour;
  function move(d){
    const n = tour.t.steps.length; tour.i = Math.max(0, tour.i + d); tour.since = performance.now(); tour.key = '';
    if (tour.i >= n && !tour.t.end) endTour(); else place();
  }
  A.hpNext = () => { if (!tour) return; if (tour.miss || tour.i >= tour.t.steps.length) endTour(); else move(1); };
  A.hpAgain = () => A.help();
  function place(){
    if (!tour) return;
    const steps = tour.t.steps, s = steps[tour.i], ring = $('#hpRing'), tip = $('#hpTip');
    let el = null, say = '', note = '', miss = false;
    if (!s) say = tour.t.end;
    else {
      el = firstSeen(s.sel); say = s.say; tour.lead = false;
      if (!el){
        const w = way(s);
        if (w){ el = w.el; say = w.say; tour.lead = true; }
        else if (performance.now() - tour.since < 500) return;      // the page may still be drawing
        else if (s.menu && tour.i > 0){ tour.i--; tour.since = performance.now(); return place(); }   // the menu was closed: back to the button that opens it
        else { miss = true; el = s.scope ? firstSeen(s.scope) : null; say = s.none || 'That button isn’t on this screen right now. ' + s.say; }
      }
    }
    tour.miss = miss;
    const key = [tour.i, say].join('|');
    if (key !== tour.key){
      tour.key = key;
      $('#hpTTitle').textContent = tour.t.title + (steps.length > 1 && s ? ` · ${tour.i + 1} OF ${steps.length}` : '');
      $('#hpTSay').textContent = say;
      const ic = typeof ICSVG === 'function' && document.documentElement.dataset.look === 'deck' && el && el.matches('.icb,.knob') && el.querySelector('.ic');   // the key shows an icon, so the tip does too
      if (ic){ $('#hpTSay').prepend(ic.cloneNode(true)); }
      $('#hpNext').hidden = !!tour.lead; $('#hpNext').textContent = !s || miss || tour.i === steps.length - 1 ? 'DONE' : 'NEXT';
      if (el){ const r = el.getBoundingClientRect(), m = el.closest('#mid,#rdPanel,#scPanel'), b = m ? m.getBoundingClientRect() : {top:0, bottom:innerHeight};
        if (r.top < b.top || r.bottom > b.bottom) el.scrollIntoView({block:r.height > b.bottom - b.top ? 'start' : 'center'}); }
    }
    ring.hidden = !el;
    const W = innerWidth, H = innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = (W - tw) / 2, y = H - th - 90;
    if (el){
      let {left, top, right, bottom} = el.getBoundingClientRect();
      if (s && s.also && !tour.lead && !miss){ const o = firstSeen(s.also); if (o){ const r = o.getBoundingClientRect(); left = Math.min(left, r.left); top = Math.min(top, r.top); right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom); } }
      const p = 4; left = Math.max(2, left - p); top = Math.max(2, top - p); right = Math.min(W - 2, right + p); bottom = Math.min(H - 2, bottom + p);
      ring.style.cssText = `left:${left}px;top:${top}px;width:${right - left}px;height:${bottom - top}px`;
      x = Math.min(Math.max(8, (left + right) / 2 - tw / 2), W - tw - 8);
      if (bottom + 12 + th < H - 8) y = bottom + 12;
      else if (top - 12 - th > 8) y = top - 12 - th;
      else if (left - 12 - tw > 8){ x = left - 12 - tw; y = Math.max(8, Math.min(top, H - th - 8)); }
      else if (right + 12 + tw < W - 8){ x = right + 12; y = Math.max(8, Math.min(top, H - th - 8)); }
      else y = top > H - bottom ? 8 : H - th - 8;             // a target that fills the screen: cover the smaller loss
    }
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  /* pressing the lit button moves on; the press itself does its normal job */
  document.addEventListener('click', e => {
    if (!tour || tour.lead || !e.target.closest || e.target.closest('#hpTour')) return;
    const s = tour.t.steps[tour.i]; if (!s || s.next) return;
    const el = firstSeen(s.sel); if (!el || !el.contains(e.target)) return;
    if (s.press && !e.target.closest(s.press)) return;
    const inner = e.target.closest('button,[data-act]'); if (!inner || inner.disabled || (inner === el) !== el.matches('button')) return;
    tour.since = performance.now();                           // the press may take the button away: do not go looking for it
    setTimeout(() => { if (tour && tour.t.steps[tour.i] === s) move(1); }, 60);
  }, true);

  on('ready', () => {
    const q = $('.hright .qbtn');
    if (q){ q.dataset.act = 'help'; delete q.dataset.v; q.setAttribute('aria-label', 'Help: search for what you want to do'); }
    document.body.insertAdjacentHTML('beforeend', `
      <div id="hpSheet" role="dialog" aria-modal="true" aria-label="Help" hidden>
        <div class="hpbox" id="hpFind">
          <div class="hphd"><b>HELP</b><button class="btn" data-act="hpGuide">READ THE GUIDE</button><button class="btn" id="hpClose" data-act="hpClose">CLOSE</button></div>
          <div class="hpin"><input id="hpIn" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="What do you want to do?" aria-label="What do you want to do?"><button class="btn" id="hpClr" data-act="hpClr" hidden>CLEAR</button></div>
          <div class="seg" id="hpKind"${WITH_RIDDIM ? '' : ' hidden'} role="group" aria-label="Show help for"><button class="btn" data-act="hpKind" data-v="all">ALL</button><button class="btn" data-act="hpKind" data-v="app">THIS APP</button><button class="btn" data-act="hpKind" data-v="rid">THE RIDDIM</button></div>
          <div id="hpList" aria-live="polite"></div>
        </div>
        <div class="hpbox" id="hpDev" hidden>
          <div class="hphd"><button class="btn" data-act="hpBack">◄ SEARCH</button><span></span><button class="btn" data-act="hpClose">CLOSE</button></div>
          <h2 id="hpDTitle"></h2>
          <div id="hpPanel" role="img"></div>
          <p class="hpkey"><i class="hold"></i>HOLD <i class="tap"></i>PRESS OR TURN</p>
          <div aria-live="polite"><p id="hpDN"></p><p id="hpDSay"></p></div>
          <div class="hpnav"><button class="btn" id="hpDPrev" data-act="hpDPrev">BACK</button><button class="btn on" id="hpDNext" data-act="hpDNext">NEXT</button></div>
          <p id="hpDNote"></p>
        </div>
      </div>
      <div id="hpTour" hidden><div id="hpRing"></div>
        <div id="hpTip" role="status" tabindex="-1"><small id="hpTTitle"></small><p id="hpTSay"></p>
          <div><button class="btn" data-act="hpAgain">SEARCH</button><button class="btn" data-act="hpEnd">CLOSE</button><button class="btn on" id="hpNext" data-act="hpNext">NEXT</button></div></div></div>
      <style>
        #hpSheet[hidden],#hpSheet [hidden],#hpTour[hidden],#hpTour [hidden]{display:none!important}
        #hpSheet{position:fixed;inset:0;z-index:64;background:var(--bg);color:var(--fg);padding:calc(8px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) env(safe-area-inset-bottom,0px) max(12px,env(safe-area-inset-left,0px))}
        .hpbox{height:100%;max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
        #hpSheet .btn{height:44px;font-size:18px;padding:0 12px;flex:none}
        .hphd{display:flex;gap:8px;align-items:center;flex:none}
        .hphd b,.hphd span{flex:1 1 auto;font:400 24px/1 var(--f-display);letter-spacing:.06em}
        .hpin{display:flex;gap:8px;flex:none}
        #hpIn{flex:1 1 auto;min-width:0;height:50px;border:2px solid var(--fg);border-radius:0;background:var(--panel);color:var(--fg);font:400 24px/1 var(--f-display);padding:0 12px;-webkit-user-select:text;user-select:text;-webkit-appearance:none;appearance:none}
        #hpIn::placeholder{color:var(--dim);opacity:1}
        #hpIn+.btn{height:50px}
        #hpKind{flex:none;height:44px}#hpKind .btn{flex:1 1 0;padding:0}
        #hpList{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:16px}
        #hpList h3{margin:0;padding:12px 0 4px;font:400 17px/1.2 var(--f-display);letter-spacing:.1em;color:var(--amber)}
        .hprow{display:flex;width:100%;min-height:48px;align-items:center;justify-content:space-between;gap:12px;padding:6px 4px;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;font:400 15px/1.3 var(--f-body);cursor:pointer}
        .hprow:active{background:var(--lit)}
        .hprow small{flex:none;font:400 16px/1 var(--f-display);letter-spacing:.06em;color:#7fe89b}.hprow small.rid{color:var(--amber)}
        .hpnone{font-size:15px;color:#9dffb8}
        #hpDev{overflow-y:auto}
        #hpDev>*{flex:none}
        #hpDev h2{margin:4px 0 0;font:400 26px/1.1 var(--f-display);letter-spacing:.03em}
        #hpPanel{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-auto-rows:clamp(44px,7.6vh,60px);gap:5px;border:1px solid var(--line);padding:8px;background:var(--panel);text-shadow:none}
        .hpk{display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px solid var(--line);color:#7fe89b;min-width:0;overflow:hidden}
        .hpk b{font:400 clamp(13px,3.7vw,20px)/1 var(--f-display)}.hpk b.l{font-size:clamp(12px,3.3vw,18px)}
        .hpk small{font:400 clamp(10px,2.7vw,13px)/1.1 var(--f-display);color:var(--dim)}
        .hpk.num,.hpk.grp{border-color:var(--dim)}.hpk.num b,.hpk.grp b{font-size:20px}.hpk.num b.l,.hpk.num b:not(:empty){letter-spacing:0}
        .hpk.knob{border-radius:50%;aspect-ratio:1;height:100%;max-width:100%;justify-self:center}
        .hpk.tap,.hpk.hold{color:#021006;border-color:transparent}.hpk.tap small,.hpk.hold small{color:#021006}
        .hpk.tap{background:var(--fg);animation:hppulse 1s ease-in-out infinite}.hpk.hold{background:var(--amber)}
        .hpkey{display:flex;gap:8px;align-items:center;margin:0;font:400 17px/1 var(--f-display);color:#7fe89b}
        .hpkey i{width:16px;height:16px;background:var(--fg)}.hpkey i.hold{background:var(--amber)}.hpkey i.tap{margin-left:14px}
        #hpDN{margin:0;font:400 17px/1.2 var(--f-display);color:var(--amber);letter-spacing:.06em}
        #hpDSay{margin:2px 0 0;font-size:18px;line-height:1.4;min-height:2.8em}
        #hpDNote{margin:4px 0 16px;font-size:14px;line-height:1.45;color:#9dffb8}
        .hpnav{display:flex;gap:8px}.hpnav .btn{flex:1 1 0!important;height:50px!important;font-size:22px!important}
        #hpTour{position:fixed;inset:0;z-index:66;pointer-events:none}
        #hpRing{position:absolute;border:3px solid var(--amber);box-shadow:0 0 0 200vmax rgba(0,0,0,.5),0 0 18px var(--amber);animation:hpring 1.1s ease-in-out infinite}
        #hpTip{position:absolute;width:min(330px,calc(100vw - 16px));background:var(--bg);border:2px solid var(--amber);padding:10px 12px;pointer-events:auto;outline:0;color:var(--fg)}
        #hpTip small{display:block;font:400 16px/1.15 var(--f-display);color:var(--amber);letter-spacing:.03em}
        #hpTip p{margin:4px 0 10px;font-size:15px;line-height:1.4}
        #hpTip div{display:flex;gap:6px}#hpTip .btn{flex:1 1 0;height:44px;font-size:18px}
        @keyframes hpring{50%{border-color:#fff3d6}}
        @keyframes hppulse{50%{background:#b6ffc8}}
        @media (max-height:520px) and (orientation:landscape){#hpPanel{grid-auto-rows:32px}#hpSheet .hpk small{display:none}}
        @media (prefers-reduced-motion:reduce){#hpRing,.hpk.tap{animation:none}}
      </style>`);
    $('#hpIn').addEventListener('input', list);
    $('#hpIn').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); if (matchMedia('(pointer:coarse)').matches) e.target.blur(); else if (e.target.value.trim() && shown.length) A.hpGo(0); } });
    addEventListener('keydown', e => {
      if (e.key === 'Escape'){ if (!sheet().hidden) A.hpClose(); else endTour(); }
      else if ((e.key === '?' || e.key === '/') && sheet().hidden && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){ e.preventDefault(); A.help(); }
      else if (e.key === 'Tab' && !sheet().hidden){           // keep the keyboard inside the page that is open
        const f = [...sheet().querySelectorAll('button,input')].filter(b => !b.disabled && seen(b)), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
      }
    });
    const g = $('#tab-guide section');
    if (g) g.insertAdjacentHTML('beforebegin', '<section><h2>HELP</h2><p>The ? at the top opens a search. Type what you want to do, such as “delete sound”, and pick a result. The search closes and the buttons to press light up, one after another. On a computer, the / key opens it too.</p></section>');
  });
})();
