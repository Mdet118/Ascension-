# Translation workflow

Keep English keys stable and group by screen. Add translations as locale-keyed tables with matching parameter names. Use one and other for the English plural source, then the target locale's Intl.PluralRules categories with a mandatory other. Supply numeric count. Missing locales and keys fall back to English. Interpolate whole sentences into textContent.

Run node tools/hardcoded.js for a candidate list in top-level game and slice scripts. Review manually for code, lore and comments. The heuristic misses escaped and concatenated strings. No automatic edits. Test long labels and right-to-left layout before enabling a language.
