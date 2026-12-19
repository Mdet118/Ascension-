# 48 · UI sound map

Load game/sound-map.js. Browser global `SoundMap`. Node exports the same API.

Start SFX on a user gesture. Use cue(action, settings) after a confirmed action. The actions table in game/sound-map.js is the mapping. All registered commands are checked in Node. Generic menu buttons use tap. Continuous panning and dragging stay silent until release. Emit one outcome cue per event, never one per soldier. Switch SFX.loop between map and battle and stop on exit. Respect SFX.mute. GUESS mix values are data only. SFX.play accepts effect and seed, so separate gain nodes are still needed to apply group levels without changing the global volume.

