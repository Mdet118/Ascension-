# Ascension development review

**Decision: development only.** The two opt-in builds use the campaign and Waves engines on this branch. They are separate from the private Siege of Varnholt demo. The production entry pages have not changed.

## Reproduce

Use Node 24. From the repository root, run these commands on a local test origin.

```sh
node game/dynasty-build.cjs
node game/waves/dynasty-build.cjs
node tests/dynasty-preview.cjs
node tests/dynasty-board.cjs
node tests/dynasty-quality.cjs
node tests/dynasty-rewards.cjs
node tests/alliance.cjs
node tests/waves.cjs
python3 -m http.server 8080 --bind 127.0.0.1
```

Open /game/dynasty-lab.html or /game/waves/lab-index.html. Generated lab files are disposable. Do not ship them in the mobile bundles. Use a fresh browser profile. Campaign saves and the Waves purse, run and scores have separate keys. Other preferences can be shared.

## Findings and release criteria

1. **Campaign.** Eight real empire rosters passed the alliance and claim fixtures. The route in the fixture is a straight line. Explore a realm, gain support, marry an available noble and swear a held village to the successor. Test both reconciliation and an attack after 120 simulation seconds. Verify the campaign's own defenders, capture, recapture and save restoration on actual terrain. The claimant uses a foreign kingdom's army. Independent rebel states, children and full succession of the playable commander are unfinished. The current title transfer changes the household leader only. The age clock starts at 35 and advances once per 480 simulation seconds.
2. **Presentation.** The prototype draws projected geometry with simple breathing, torch motion and age-based hair color. The renderer produced finite coordinates for 300 simulated frames. This is a logic check only. Replace the placeholder figure with rigged character art and verify camera, text size, touch conflict with the map HUD, scrolling and reduced motion on hardware.
3. **Economy.** The existing first legendary guarantee is 90 noble cards and subsequent guarantees are 150. The seeded 10,000-player test averaged 72.324 cards. 6,333 reached the cap. Test the additional one-time reward at the end of a run that reaches night 11 against new-player difficulty. It leaves the card counter unchanged. Optional video is absent without an injected labRewardedVideo provider. The adapter accepts only an earned result, once per local day. Add a trusted reward ledger before production. Never use this lab callback as authority for paid currency.
4. **Ranking.** The final comment in tools/waves/board.sql describes a deployed combined query, but its executable body omits the full table for all. Apply tools/waves/dynasty-board.sql only after comparing the staged function with the existing migration. The fixture checks the query with SQLite substitutions. Verify PostgreSQL types, permissions, ticket reuse, offline retries, UTC rollover and tie ranks in staging. This migration changes reads only. The combined board does not ensure equal gear or replay verification.
5. **Performance.** Dynasty offers a 300-frame browser interval sample. Record device, OS, build, battery state and repeat cold start, dense map movement and largest siege after a 20-minute warmup. Compare with the same scenarios on redesign. Check Waves separately using native tools. Record p50, p95, slow frames, memory, thermal state, interruptions and resume after backgrounding. No physical device data was available.
6. **Scope.** Run the complete repository test suite, browser checks and physical device matrix before public release. No live writes, public deployment or store submission are part of these experiments.

## References

- [Apple game performance profiling](https://developer.apple.com/documentation/xcode/analyzing-the-performance-of-your-metal-app/)
- [Android frame pacing](https://developer.android.com/games/sdk/frame-pacing/)
- [Android leaderboard protections](https://developer.android.com/games/pgs/leaderboards)
- [AdMob natural breaks](https://support.google.com/admob/answer/7311435?hl=en)
- [Player discussion of succession expectations](https://www.reddit.com/r/CrusaderKings/comments/1xs6uth/)
