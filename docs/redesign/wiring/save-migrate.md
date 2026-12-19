# 38 · Save format and migration tests

Load ../slice/places.js before game/save-migrate.js. Browser global `SaveMigrate`. Node exports the same API.

History of game/game.js shows v1 at 139f5ef and v2 at a19f3d0. Key ascension-redesign-save stores savedAt (ms), ids counters, S (time, speed, places, armies, cities by id, ruins, coolUntil), K (economy with cityIds replacing cities). Later fields include S.sites, nodes, life, kingdoms, scouts, N and run-length fog. Leave absent generated fields for the original loader to reconstruct.

Call forWorld(parsed,N) before replacing anything. Preserve raw bytes on error. migrate normalises schema only. A v1 128 world must stay 128. Never pretend its coordinates or fog describe a 192 world. The current game will still refuse it without a legacy world loader. Tests use synthetic minimal fixtures and JSON round trips, not actual localStorage or full gameplay.

