# 33 · Loading tips and lore snippets

Load lore.js before game/tips.js. Browser global `Tips`. Node exports the same API.

Call pick(phase,rng) with first, mid or late and a seeded UI stream. Each phase combines ten gameplay hints and forty geographical or clan facts derived from Lore. Only show world facts where the full lore is appropriate. They describe the setting, not current ownership.

