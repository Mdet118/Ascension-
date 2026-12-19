# 34 · Place and region names

Load lore.js before game/names.js. Browser global `Names`. Node exports the same API.

Create one generator(empireId,seed) per region. Call next(kind) on that returned function in stable order. Camp means bandit camp. Per-kind pool of 544 candidates with step 137 coprime to 544. Rebuild by replaying saved calls. Only for new procedural sites. Never rename lore locations.

