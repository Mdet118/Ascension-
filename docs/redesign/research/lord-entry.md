# Choosing a lord on a phone

The first decision is who leads the campaign. Show one portrait, one line of dialogue and one actionable benefit. Let players go straight into the world or open the story to discover a lord's seat, goals and relationships. Keep an existing save one tap away.

## What carries over from strategy games

| Reference and evidence | Decision for Ascension |
| --- | --- |
| [Rise of Kingdoms civilization guide](https://riseofkingdomshandbook.com/guides/riseofkingdoms-civilizations-guide-hub) describes starter commanders, civilization bonuses and unique units. | Show the starting commander skill beside the portrait. Give each new campaign one existing Common commander skill. Stacking permanent bonuses would make the choice harder to balance. |
| [Bannerlord sandbox](https://www.taleworlds.com/en/News/437) connects culture to the starting part of the map. | Group candidates by empire and clan and show their seat. Keep the current map spawn until faction starts have been tested for parity. |
| [Crusader Kings III start browser](https://ck3db.com/starts) groups notable rulers by scenario. | Show the four members of one house together. Global search lets returning players jump directly to a rival or a familiar name among 192. |
| [Total War Three Kingdoms](https://academy.totalwar.com/3k-credibility/) ties Cao Cao to a distinct political resource. | A lord's ambition should eventually connect to campaign goals. Today the quote and prop convey that ambition. The story screen separates personal goals from implemented skill effects. |

These comparisons use published guides and developer material. They are design inferences, without player conversion or retention data. Evaluate first-session time to enter, whether players can explain their starting skill, and whether returning players can resume without accidentally changing ruler.

## Interaction and sound

Use [Apple's controls guidance](https://developer.apple.com/design/human-interface-guidelines/game-controls) and [Android touch target guidance](https://developer.android.com/guide/topics/ui/accessibility/views/apps-views) as starting points. Aim for 48 CSS pixel controls and check physical sizes on device. Provide arrows alongside swipes. Leave captions visible when muted and disable motion for reduced-motion users.

[Autoplay rules](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) make a selection or replay tap the cue for music and dialogue. Only [device-local voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) qualify. Voice inventories and pronunciation vary. Test in airplane mode with and without an English voice, after backgrounding and during interruptions on real iOS and Android hardware.

## Save and account boundary

The public root and game directory open the chooser. The explicit game/index.html path without a fragment remains a direct simulation route for existing tools. Use game/index.html#choose for the player flow. Browsing never starts the simulation. A returning player can change the ruler identity without replacing veteran commanders or earning another starting bonus.

The current single-player save belongs to this browser and origin. Clearing site storage can erase it. Native packaging needs bundled game assets and device save migration testing. For optional cross-device accounts, configure [Apple sign-in](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple) and [Google identity verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) with a backend. Preserve guest play, preview both saves before linking, and require an explicit choice on conflicts. Keep credentials out of the client.
