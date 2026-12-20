# Ascension · Batch 3 handoff

19 December 2026 · redesign only. No changes to main or Claude's reserved files. No task skipped. Implemented means a module, asset, tool or document exists. Tests exercise the scope shown below. No new system is verified in a live campaign.

## Five integration priorities for Claude

1. Put a non-destructive save check before new campaign state. Preserve incompatible raw saves and add a 128-world loader or explicit conversion before promising restoration.
2. Feed visible, legal choices to LordDecide. Compare reasons for the same scenario across different lords. Filter illegal attacks before acting.
3. Connect Treaties to the council and opinions. Apply a breach once. Test refusal, expiry and save/resume across a truce.
4. Connect Renown to confirmed battle and council outcomes. Ensure replay cannot grant a second award.
5. Attach the opt-in Playlog to first movement, victory, contact and hire. Use it to tune a short playable start before adding more content.

## Sweep and unresolved issues

All 111 pre-report Node scripts passed. The final PR result on issue #1 records the full run including the new report test. The four new command-line tools ran. Economy returned 720 rows. Pacing measured a seeded rush at 131 seconds to combat, 142 to town and 173 to a rival location, with a starting commander but no additional hire within two hours. This optimistic field-battle model ignores walls and player delays. The tutorial needs a cheaper available candidate or a different objective. Gold reached 83,871 in the separate no-army economy run. Test with upkeep before changing rates. GUESS tuning throughout.

Content lint returned zero findings within its rules. The hard-coded text scanner printed 5,330 candidate lines including false positives. Manual localisation review remains. The sweep exposed incorrect browser global names in pacing-bench.js. Corrected and reran the browser model and CLI. Browser regression now loads actual window exports.

Local Chromium passed tests/go-live.py and tests/lord-entry.py, including mocked speech, returning saves and a missing lord association. That last check is not a v1 map migration. Performance and icon pages ran at 390×844, 844×390 and 1280×800. Both art galleries loaded at 390 px. Reviewed contact sheets. No physical device, native packaging, listening test, privacy audit, offline installation, live deployment or store submission. Proposed store claims require owner review. Storage, balance, new gameplay wiring and final art remain open.

## Evidence by task

|Task|Deliverable|PR|Status|Scope|
|---|---|---|---|---|
|17|Lord decisions|#262|Implemented / tested|Trait preferences, goals, opinion, ties|
|18|Treaties|#263|Implemented / tested|Seven kinds, expiry and breach|
|19|Dynasty|#264|Implemented / tested|Aging, kinship and succession|
|20|Renown|#265|Implemented / tested|Awards and rank transitions|
|21|Market|#266|Implemented / tested|Quotes, stock and reverse trades|
|22|Seasons|#267|Implemented / tested|360-day food balance and hunger|
|23|Events|#268|Implemented / tested|Weights, daily deduplication and effects|
|24|Spies|#269|Implemented / tested|Capture and rumour outcomes|
|25|Siege tools|#270|Implemented / tested|Counter matrix only|
|26|Veterancy|#271|Implemented / tested|Sharing and caps|
|27|Gear|#272|Implemented / tested|Slots and rarity|
|28|Achievements|#273|Implemented / tested|60 synthetic triggers|
|29|Tutorial|#274|Proposed / reviewed|Proposed script, prerequisites and length|
|30|Side contracts|#275|Proposed / reviewed|Proposed text, 40 IDs checked|
|31|Descriptions|#276|Implemented / tested|Catalogue coverage|
|32|News|#277|Implemented / tested|40 template pairs|
|33|Tips|#278|Implemented / tested|150 lines and keyword guard|
|34|Names|#279|Implemented / tested|500 per kind per empire|
|35|Barks|#280|Implemented / tested|448 combinations|
|36|Economy simulator|#281|Implemented / tested|CLI, 720 hourly rows|
|37|Pacing bench|#282|Implemented / tested|CLI and Chromium, scripted proxies|
|38|Save migration|#283|Implemented / tested|Synthetic fixtures only|
|39|Content lint|#284|Implemented / tested|CLI, no findings under current checks|
|40|Performance page|#285|Implemented / tested|Chromium load and rerun|
|41|Accessibility|#286|Implemented / tested|Contrast math and proposed guidance|
|42|Localisation|#287|Implemented / tested|Plural tests and CLI scan|
|43|Playtest log|#288|Implemented / tested|Buffer and export text only|
|44|Debug commands|#289|Implemented / tested|Isolated snapshots|
|45|Gallery polish|#290|Implemented / tested|Chromium review, 10 banner adjustments|
|46|Banner maker|#291|Implemented / tested|1,079 distinct SVG outputs|
|47|Icons|#292|Implemented / tested|60 designs at two sizes, Chromium|
|48|Sound mapping|#293|Implemented / tested|Effect keys and groups only|
|49|Store mock-ups|#294|Proposed / reviewed|12 SVGs parsed, sample visual review|
|50|Atmosphere|#295|Implemented / tested|Bounds and continuity|
|51|Capacitor plan|#296|Proposed / reviewed|Proposed, pins and document checks|
|52|Store copy|#297|Proposed / reviewed|Proposed, text and metadata limits|
|53|Privacy and terms|#298|Proposed / reviewed|Drafts, disclosure presence only|
|54|Offline plan|#299|Proposed / reviewed|Proposed, 41-file inventory|
|55|Monetisation research|#300|Proposed / reviewed|Research only, source and scope checks|
|56|Wrap-up|This PR|Implemented / tested|Sweep and browser binding regression|

