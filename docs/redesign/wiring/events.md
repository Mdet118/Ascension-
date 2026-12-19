# 23 · Disasters and random events

Load game/events.js. Browser global `Events`. Node exports the same API.

After the sim decides an event is due, call draw(lastDay, place, day, season, rng) with persistent Map by place id and seeded [0,1) stream. Pass river or dry in tags. Null suppresses repeat draws. Validate affordability before applying one choice's signed effects. Weights and magnitudes GUESS.

