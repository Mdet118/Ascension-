# 73 · Music and ambience loops

Load game/sound-map.js, game/music.js in that order.

Load sound-map.js first. After a user gesture use Music.start(audioContext,scene,settings). Keep the controller to call mix or stop before changing scene. Use one shared context and avoid layering with SFX.loop. Proposed original procedural melodies. Render tests do not judge sound quality.
