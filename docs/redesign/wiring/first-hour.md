# Tutorial affordability · proposed

Seed 7, using the scripted pacing bench and real Common cost of 500 gold. Baseline starts at 300 and spends 20 on a Tavern. With 200 fielded, net income is 58.8 per hour. The baseline bench records no second hire in 7,200 seconds.

PROPOSED GUESS reduce only the first eligible Common hire to 250 gold, using a single conditional 250-gold credit. In the matching ten-second sampling loop, the Tavern finishes and the command succeeds at 80 seconds, leaving about 31 gold. No change to starting gold or later prices. This measures earliest affordability, not actual tutorial completion. An offer without a Common remains a blocker. Test other seeds and reserve a Common before release.

Use the existing hire dispatch in place of a separate credit. The helper checks the current Tavern listing, starting commander, candidate rarity and funds, and refunds its temporary credit on failure. Display the discounted quote only in the tutorial.
