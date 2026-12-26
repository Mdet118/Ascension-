# The road tune

Original music for Ascension, written 2026-12-22. The owner asked for the folk feel of a small medieval road story (whistle, guitar, fiddle, hand drums) with an orchestra behind it. No tune is taken from any show or game. menu, battle, victory and defeat share one melody.

| File | Length | Use |
| --- | ---: | --- |
| menu.mp3 | 76 s, loops | title and lord selection |
| map.mp3 | 63 s, loops | travel |
| city.mp3 | 67 s, loops | towns |
| battle.mp3 | 77 s, loops | combat |
| victory.mp3 | 26 s, once | after a battle you watched and won |
| defeat.mp3 | 26 s, once | after a battle you watched and lost |

Stereo MP3, 44.1 kHz, 128 kbps. Changes of scene are made by `soundtrack` in `game/sfx.js`: on the next beat, 1.8 s blend (0.7 s into and out of fights), and a piece you return to goes on from the bar where you left. `TRACKS` there holds tempo and length: change it together with a file, and raise `?v=road1`. Pieces are stored in the `ascension-road` cache; only the last two stay unpacked in memory.

## How it was made
`tools/music/compose.py` holds the notes, `tools/music/engine.py` the instruments. Run `VSCO=path/to/VSCO-2-CE python3 tools/music/compose.py`, then encode with ffmpeg. Needs numpy, scipy, soundfile, mido, pyloudnorm, fluidsynth and FluidR3_GM.sf2.

- Orchestra and drums: VSCO 2 Community Edition by Versilian Studios, CC0.
- Guitars: Fluid R3 GM by Frank Wen, MIT licence.
- Whistle: made in code.

# The nobles' voices
`voice-<clan>.mp3`: every noble's own line, 192 in all, recorded 2026-12-24 with the open voice model Kokoro-82M (Apache-2.0). Each noble has a blend of voices chosen by sex, age, realm and the `voice` note in the lore; no real person is imitated. `tools/voice/cast.py` casts, `record.py` records three takes and keeps the best, `pack.py` makes these files and `game/lord-voices.js`. A new or changed line in the lore needs a new recording. Mono MP3, 24 kHz, 48 kbps, about 4 MB together; only the clan you look at is loaded.

# The storyteller of the opening film
`voice-teller.mp3`: recorded by the owner with ElevenLabs (an artificial voice, not a real person) on 2026-12-26 from our own script, cut and given a little room by `tools/voice/film.py`. ElevenLabs lets only paid plans use a recording commercially; one made on a free plan needs their name beside it and may not be used to earn money. The owner confirmed on 2026-12-26 that this one was made on the FREE plan: the credit on the title of the film must stay, and the recording must be made again on a paid plan before the game sells anything or goes to a store.
