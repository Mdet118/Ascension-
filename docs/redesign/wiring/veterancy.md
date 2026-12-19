# 26 · Veteran troops and promotions

Load game/veterancy.js. Browser global `Veterancy`. Node exports the same API.

Run award(squad,{victory,objectives}) once after combat. Supply per-battle kills. Survivors share their kills and objectives equally, dropping the remainder, plus participation XP. Store returned xp. Multiply base stats by stats(xp) factors only once. GUESS thresholds, XP and upkeep.

