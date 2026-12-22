# 27 · Hero skills and equipment

Load commanders.js before game/gear.js. Browser global `Gear`. Node exports the same API.

Use drop(source,rng) after a rewarded encounter and equip(loadout,id) to replace one slot. Validate inventory ownership before equipping. Convert active commander modifiers to fractional attack, armour, speed and morale first. Apply bonuses(loadout,skillBonus) once instead of adding skills twice. GUESS 25% combined cap and item values. Source keys loot, ruins, dens, quests.

