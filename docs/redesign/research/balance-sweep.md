# Balance sweep · research only

Seed 7. GUESS scenario sizes and multipliers. The existing simulator's no-army scripted build leaves 5,636.5 food and 2,961.33 gold at hour 24. The sensitivity cases below deliberately hold construction constant at a starting castle with 200 fielded troops. Vary effective headcount to scale linear upkeep. Cells show hourly food / gold.

|Tax|Half upkeep|Current|Double|
|---|---|---|---|
|10%|85.4 / 15.6|60.4 / 3.6|10.4 / −20.4|
|30%|80 / 70.8|55 / 58.8|5 / 34.8|
|60%|63.8 / 153.6|38.8 / 141.6|−11.2 / 117.6|

Only low tax with double upkeep exhausts stock within 24 hours. High tax with double upkeep drains food more slowly. Morale reduces food production. No spending or expansion simulated in these nine cases.

|Infantry cost factor|Troops versus 100|Wins in 10|Mean seconds|
|---|---|---|---|
|0.5|200|10|16.11|
|1|100|4|32.41|
|2|50|0|16.10|

Fixed purchasing budget for one side. Sum resource costs with GUESS equal weights. No timeouts. Extreme prices made this matchup one-sided. This does not establish odds for mixed armies.

PROPOSED keep existing upkeep and test 0.9–1.1× recruitment costs next (GUESS). Use the one-off tutorial discount rather than lowering all troop costs. No production changes.
