# 39 · Content lint

Load ../game/lore.js before ../game/dialogue.js before ../game/quests.js before ../game/descriptions.js before ../game/names.js before ../game/tips.js before tools/lint-content.js. Browser global `ContentLint`. Node exports the same API.

Run node tools/lint-content.js for JSON paths and samples. Scan exported content data, not Markdown layout. Unknown placeholders, missing ids and development markers fail the suite. Typography findings also fail the suite. GUESS per-group line budgets and British spelling dictionary.

