# 24 · Espionage and rumours

Load dialogue.js before game/spies.js. Browser global `Spies`. Node exports the same API.

send({kind,skill,target,topic},rng) requires a seeded stream, target {type,id,security,garrison,gold} and a Dialogue.gossip topic for rumour. Use party strength for a lord's garrison. Apply capture penalty from victim lord or place owner towards sender. Transfer gold atomically, delay supplies or post rumour on success only. GUESS skill/security scale 1–5, risks and effects.

