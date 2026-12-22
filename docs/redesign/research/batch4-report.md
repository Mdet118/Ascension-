# Batch 4 · integration handoff

Scope is redesign only. Each PR targets redesign. No live integration or physical-device verification is claimed. Node results refer to scripts that exited successfully, not a count of individual assertions. The final PR and issue #1 carry the final test count. Claude's concurrent PRs #314 and #321 were included in combined reruns.

## Wiring order for Claude

Follow the snippets in [wiring](../wiring/). Load the underlying scripts before their adapters, once, before game.js. Keep the existing save format and add optional fields. Extend the offline manifest and its discovery test as scripts are enabled.

1. Load slice/places, save-migrate and adapt-save. Guard loadGame before the old invalid-save branch. Verify backup and block autosave on rejection. Provide explicit recovery UI.
2. Load lore, goals, opinions, treaties and adapt-treaties. Persist pact, truce ids and relation patches before processing orders. Use the sim day.
3. Load lord-decide and adapt-lord-decide. Feed visible holdings and available armies, then validate one pending order at the existing command boundary. Avoid a second independent AI loop.
4. Load renown and adapt-renown. Allocate a battle id on creation. Feed confirmed outcomes before finishBattle returns. Use separate stable motion ids.
5. Load achievements and adapt-achievements. Apply unlocks to K once. Then load playlog and adapt-playlog. Give the same confirmed events to the opt-in session independently of unlocks.
6. Load tutorial-script and adapt-tutorial after commanders. Reserve a Common, display its price, persist guide state and hide unavailable arrows. Connect news and return-hooks to awayPanel. Leave time-skip disabled pending approval.
7. After economy load seasons, events and adapt-world-events. Apply the seasonal adjustment once after each tick. Then load market and adapt-market for validated trades. Do not double-charge upkeep.
8. Load dialogue, spies, siege-engines, veterancy, gear and adapt-military. Capture actual survivors before army removal. Route damage through the existing breach path and validate inventory and spy transfers.
9. Review the art and kit separately. Do not load gallery HTML in gameplay. Load sound-map then music for a gesture-started trial after the current audio loop is stopped. Recheck touch, sound, saves and offline behaviour on devices.

## Sweep

- Ran all Batch 4 tools, the repository Node test loop and all top-level tools/*.js CLIs. Lore generator output matched game/lore.js in memory. Content lint returned zero findings. The heuristic scanner printed 5,496 candidate lines including false positives. Legacy Blender asset production and unrelated Python suites were outside the Batch 4 tool sweep.
- Chromium gallery and kit reviews at 390×844, 844×390 and 1280×800. The layout run used programmatic controls in the direct simulation entry, 25 screenshots and JSON. Small controls in 25 views, fixed intersections in 20, zero detected clipping or horizontal overflow and no page errors. At 360×640 the armies target measured 35×18 and three top buttons 44×40. Inspect info against tilepanel before changing stacking. These are candidates, not 20 confirmed bugs.
- Final idle smoke on headless Chromium at 390×844 reached a safe save after 318.65 simulated seconds. 2,343 frames, mean 18.55 ms and p95 16.8 ms. Finite values and reload passed. The earlier run reached 179.19 seconds. Neither verifies a full day, native performance or long-term stability.
- [Replay audit](determinism.md) identifies random enemy movement in the game loop. Do not claim multiplayer determinism. [Balance table](balance-sweep.md) flags low tax with doubled upkeep, plus one-sided outcomes at extreme cost factors.
- [Store checklist](../store/checklist.md) remains open. No device, listening, storefront, network privacy or native build certification. No paid services.

## Task evidence

|Task|Work|PR|Status|Scope|
|---|---|---|---|---|
|57|Save safety|#306|Implemented / tested|Generated v1/v2 shapes and incompatible backup tests. No actual v1 terrain conversion.|
|58|Lord decisions|#307|Implemented / tested|Four styles and legal target filters. Economic and envoy orders need command handlers.|
|59|Treaties|#308|Implemented / tested|Player pact lifecycle and reload. Rival relation lookup only.|
|60|Renown|#309|Implemented / tested|Confirmed win and motion replay tests. Defence still needs an outcome hook.|
|61|Playlog|#310|Implemented / tested|Nine milestones, explicit opt-in and anonymised TSV. Local only.|
|62|Seasons and events|#311|Implemented / tested|8,640 hourly economy ticks, limits and selected outcomes. Pending effects need validation.|
|63|Market|#312|Implemented / tested|Warehouse plus trade hub. Reverse trades and funds. No live market UI.|
|64|Military|#313|Implemented / tested|Generated armies, actual squad result and siege HP, spy and gear effects. No automatic application.|
|65|Achievements|#315|Implemented / tested|Saved deduplication and 60 synthetic signals. Future producers remain.|
|66|Tutorial hire|#316|Proposed / tested scope|Proposed GUESS 250 gold first Common. Baseline no additional hire in two hours, available at 80 seconds on seed 7. No guaranteed Common.|
|67|Guided start|#317|Implemented / tested|Step replay, skip, missing target and completion checks. No timed playthrough.|
|68|Return hooks|#318|Implemented / tested|Three lines for empty, quiet and busy summaries. No real day wait.|
|69|Time skip|#319|Proposed / tested scope|Proposal and tested helper only. No queue changes.|
|70|Unit art|#320|Implemented / tested|26 units and 12 lore commander portraits at three sizes.|
|71|Monster art|#322|Implemented / tested|Eight concept silhouettes at three sizes.|
|72|UI kit|#323|Implemented / tested|Example actions, contrast and touch sizes only.|
|73|Music|#324|Implemented / tested|Four generated loops. Chromium rendered one second each. No listening test.|
|74|Layout|#325|Implemented / tested|Five sizes by five panels. Heuristic findings below.|
|75|Soak|#326|Implemented / tested|Configurable 8× script. Short idle runs only.|
|76|Determinism|#327|Implemented / tested|Six matching checkpoints on seed 7, different seed 11. One runtime.|
|77|Balance|#328|Proposed / tested scope|Research only. Nine economy cases and 30 field fights. No changes to rules.|
|78|Store readiness|#329|Proposed / tested scope|Proposed checklist with open dependencies. No submission.|
|79|Wrap-up|This PR|Implemented / tested|This report, tool sweep and report coverage test.|
