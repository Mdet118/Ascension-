# 22 · Food, hunger and seasons

Load game/seasons.js. Browser global `Seasons`. Node exports the same API.

Use zero-based sim days. Apply climate(day,north).speed to base march speed. Replace the food ledger with feed(ledger,day) once daily. Risk below two days, famine begins on third shortfall, handle starvation events separately. GUESS standard village starts with 100, produces and consumes 10/day before seasons. Target surplus 170–190 after 360 days. All tuning provisional.

