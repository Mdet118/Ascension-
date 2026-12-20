# Siege defense planner v9

Implemented for the standalone trial. Load defense.js before siege.js. After creating trial state, loading city geometry and applying platforms, call Siege.defend(state, plan). No plan uses starter gate and keep guards and splits both archer squads across the threatened outer face. State.pins stores only manual assignments. Auto clears placements for this deployment. Save plan replaces the local device preset for this city label and attack direction. Both testing roles load it. No writes to campaign storage.

Trial assumptions (GUESS): one squad per marked archer post. Tower fighting decks use existing elevated archery bonuses. The outer shell remains trial geometry. Inner posts follow the read-only settlement layout. Deployment locks at battle start. Ground deployments remain in the two courtyard lanes. No new force is created.

Proposed campaign integration after approval: expose Defense plan from the city garrison. Bind assignments to stable city, structure and squad IDs. Keep unassigned squads on Auto. On each attack validate the available garrison, damage, changed walls and approach. Apply valid manual pins first, assign remaining archers to the threatened frontage, infantry to gates and reserve troops near the keep. Fall back to ground reserve if no safe post exists. Snapshot the plan at battle start even if the player never enters the battle. Keep siege engines on dedicated platforms. Persist casualties through the campaign controller only.

## Trial v10

Use Siege.loadDefense(state, saved) instead of calling defend directly after city initialization. Save Siege.saveDefense(state) under the existing trial key. Legacy pins open as Hybrid. Automatic uses the starter formation for the chosen front. Hybrid applies pins before filling available posts. Custom starts with a snapshot of the current formation and keeps all eight positions. Automatic preserves both manual presets. The mode and plans persist on Save plan. Pins affect initial placement only.

After the approach is chosen, a 15-second deployment clock starts. It uses a monotonic deadline. Expiry closes open dialogs and begins combat. Reinforcement times remain relative to combat start. No campaign wiring. The portrait defense test exercises the actual countdown. The longer smoke test advances the deployment deadline from test code only.
