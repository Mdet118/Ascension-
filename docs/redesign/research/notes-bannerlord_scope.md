# Bannerlord campaign map and AI civilization scope (target numbers for Ascension)

Research date: 2026-12-19. The game is current through War Sails (Nov 2025) and patch v1.3.x. Ascension baseline for comparison: a 192×192-cell map, 4 AI kingdoms each with 1 capital and 4 villages, about 30 neutral places, 7 bandit dens, caravans and patrols, and 1–2 armies per kingdom.

## Campaign map size and settlement / faction counts

### Takeaway
The base game has about 300 settlements: 54 towns, 68 castles and 180 villages across 8 culture regions. War Sails adds a Nord kingdom with 4 towns and about 10 castles on a separate, expanded naval world map. That is roughly 15–20× Ascension's settlement count (about 50 places).

### Cited Findings
- Base map listing: **54 towns, 68 castles, 180 villages** across 8 faction groups. Per region (towns/castles/villages): N. Empire 6/9/10, S. Empire 8/8/12, W. Empire 6/8/28, Vlandia 8/9/25, Battania 5/8/32, Sturgia 7/8/28, Khuzait 6/9/16, Aserai 8/9/29. These are community wiki counts — [Fextralife wiki: Locations](https://mountandblade2bannerlord.wiki.fextralife.com/Locations)
- Official dev blog (pre-release): the Bannerlord map is "around three times larger" than earlier M&B maps — [TaleWorlds Dev Blog 12: The Passage of Time](https://www.taleworlds.com/en/Games/Bannerlord/Blog/14)
- War Sails (official): the new Nord kingdom controls **4 towns and 10 castles**, and the castle count "may change slightly" in balancing. War Sails uses a **separate world map** from the base game, and two major land crossings were removed to open two large seas — [TaleWorlds War Sails Q&A #3](https://www.taleworlds.com/en/News/579)
- The Nord towns are Hargard, Thronderlag, Gretysfjord and Hvalvik. Nord lands run from the Jumne River (east) to the isle of Beinland (west) — [TaleWorlds: Introducing the Nords](https://taleworlds.com/en/News/580)
- The map grows north (Nordvyg), west (Beinland island) and east (Jumne river). Some rivers were widened and some cities moved for new trade routes — [DBLTAP](https://www.dbltap.com/news/mount-and-blade-2-bannerlord-war-sails-map-expansion)
- War Sails adds 20 ships (15 warships, 4 trade ships, 1 fishing vessel) and was released on PC, PS5 and Xbox Series X|S alongside patch v1.3.4. Release date: Nov 26, 2025 — [TaleWorlds: War Sails & Patch v1.3.4](https://www.taleworlds.com/en/News/587); [Wccftech](https://wccftech.com/war-sails-naval-expansion-mount-blade-ii-bannerlord-out-november-26/amp/)
- War Sails is limited to current-gen consoles because its systems need newer hardware — [War Sails Q&A #3](https://www.taleworlds.com/en/News/579)

### Inferences
- Each culture region averages about 7 towns, 8–9 castles and about 22 villages. One Bannerlord region alone is about the size of all of Ascension (4 capitals, 16 villages, ~30 neutral places).
- In Bannerlord, villages are tied to a town or castle (typically 2–3 villages per bound settlement, per the counts above). This is a clean hierarchy to copy.

### Gaps
- I found no reliable source for the **hideout count**, for the total number of **clans, lords (heroes) and minor factions**, or for the real-world map area or dimensions in scene units. Commonly cited community figures (e.g. "~8 major kingdoms at start, dozens of minor factions, several hundred lords") are not verified here. The report should not quote them as fact.
- I found no settlement count for the **villages** War Sails added, and no total settlement count after War Sails.
- The **typical number of mobile parties** alive at once (lord parties, caravans, villagers, bandits) did not appear in any source I could retrieve. Mod/forum datamining exists but wasn't accessible. Treat it as unknown; it is likely in the high hundreds to ~1,000+, but that is **unverified**.

## How Bannerlord's AI civilizations work

### Takeaway
Politics is driven by clans. Clan leaders spend influence to propose kingdom decisions, which other clans vote on, and the ruler can overrule by paying influence. Patch v1.3.4 (with War Sails) reworked war, peace and tribute scoring to stop very short wars. It added alliances and trade agreements, and made army and party AI weigh strength, wounds and food.

### Cited Findings
- **Decision types:** Kingdom Laws/Policies, War/Peace, Annexation, Clan expulsion, and fief distribution — [GameBanshee: Dev Blog – Kingdom Decisions (Dec 7, 2019)](https://gamebanshee.com/3whda)
- **Proposal flow:** After a cooldown since the last vote, a clan leader picks a decision type at random, weighted by probability. They must have enough influence (cost varies by type), then weigh their interest against their chance of success and remaining influence. The proposer becomes the sponsor, and an opposition sponsor is chosen (the target clan for annexation or expulsion). Other clans vote, and voting changes relations with both sponsors — [GameBanshee: Kingdom Decisions](https://gamebanshee.com/3whda)
- **Ruler override:** The ruler can overrule by spending influence "equivalent to the difference between the majority and minority vote." This can anger vassals. In a tie, the ruler chooses freely — [GameBanshee: Kingdom Decisions](https://gamebanshee.com/3whda)
- **Patch v1.3.4 (Nov 2025)** added:
  - alliances and trade agreements between kingdoms
  - reworked war/peace/tribute scoring to reduce very short wars
  - an optional Fast Mode with shorter years and faster aging
  - deserter bands after battles
  - Guard House patrol parties in towns
  - reworked army and party AI that weighs strength, wounds and food before acting

  [TaleWorlds: War Sails & Patch v1.3.4](https://www.taleworlds.com/en/News/587)
- **Naval AI (War Sails):** Nobles compare a land route with a water route by travel time against ship damage, and sail only if their ships survive with a safety margin. They buy ships to carry more than their troop cap, keep a mix of light, medium and heavy ships, and keep crews small to avoid speed penalties. Parties without ships join armies by land or go to the army's last embark point. An army with a low ship-to-troop ratio moves slower — [War Sails Q&A #3](https://www.taleworlds.com/en/News/579)
- **Economy note:** Nords rely on fish more than grain, and several villages had their production changed for War Sails. This confirms that village production types feed the economy model — [War Sails Q&A #3](https://www.taleworlds.com/en/News/579)

### Inferences
- The political loop can be copied cheaply:
  - each AI kingdom holds a small set of "clans" (sub-leaders) with an influence currency
  - decisions are proposed on a timer and resolved by weighted vote
  - the ruler can override at a cost
  - this produces emergent war and peace without scripting
- Ascension's "one army per kingdom" is the opposite of Bannerlord's model. In Bannerlord, every lord is an independent party, and "armies" are temporary gatherings called by a marshal or leader. This difference is the main structural gap.
- TaleWorlds still needed a war/peace scoring rework in late 2025, about 5.5 years after early access. Diplomacy balance (wars that are too short or too long, snowballing) is an ongoing problem, even for them.

### Gaps
- I found no primary source detailing village→town prosperity formulas, caravan/workshop economics, notables and recruitment slot mechanics, or the specifics of snowball-mitigation patches before v1.3.4. These are widely described in community wikis, but I didn't retrieve them in this session.
- I found no official statement on whether v1.3.4 fully fixes snowballing.

## Campaign length, time scale, travel, and what feels alive vs. criticisms

### Takeaway
An in-game year is 84 days (4 seasons of 21 days, "shortened to twelve weeks"). The new Fast Mode can shorten years further. Critics say the sandbox is strong for roughly the first ~100 hours, then becomes repetitive: same-y NPCs, a thin economy and a constant battle loop.

### Cited Findings
- The year is "shortened to twelve weeks." Seasons move snow south and affect cavalry and ranged combat. Characters age — [TaleWorlds Dev Blog 12](https://www.taleworlds.com/en/Games/Bannerlord/Blog/14)
- Patch v1.3.4 adds an optional **Fast Mode** that shortens years and speeds up aging — [TaleWorlds News 587](https://www.taleworlds.com/en/News/587)
- **Criticism (Dec 2023):**
  - "Gameplay is so repetitive"; the loop is bandits → army → lords → fief → besieged → repeat
  - "sandbox mode can't really be described as a sandbox"
  - the economy "still feels thin"
  - "every NPC is essentially the same"
  - great "for the first hundred hours"
  - AI "almost always behaves in the same way"

  [Tom's Guide](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)
- Commercial context: Bannerlord passed 5 million sales as of March 2025 (headline) — [Gematsu](https://www.gematsu.com/2025/03/mount-blade-ii-bannerlord-sales-top-five-million-dlc-expansion-war-sails-announced)

### Inferences
- With an 84-day year, a "full campaign" of several in-game years is only a few hundred in-game days. Time compression is a design lever Ascension can copy, since short years make dynasties and aging visible.
- **Lessons for Ascension:**
  - Scale alone doesn't keep players; variety of AI behaviour and late-game goals does.
  - A smaller map with more distinctive kingdoms, and decisions players can see, may beat raw settlement count.

### Gaps
- I found no reliable figure for typical campaign length in real hours, or for cross-map travel time in in-game days. Community anecdotes vary, and none was retrieved.

## Performance techniques for the campaign map

### Takeaway
TaleWorlds has published little about campaign-map performance internals. The only official items found are v1.3.4's "distance cache" loading (said to help campaign map performance) and optimized ranged-AI visibility checks.

### Cited Findings
- v1.3.4 notes cite **distance cache loading**, which helps campaign-map performance (likely precomputed settlement-to-settlement distances), and optimized visibility checks for ranged AI — [TaleWorlds News 587](https://www.taleworlds.com/en/News/587)
- War Sails needs current-gen hardware — [War Sails Q&A #3](https://www.taleworlds.com/en/News/579)

### Inferences
- Precomputed settlement-distance tables are directly applicable to Ascension: the map is static, so a 50–300 node distance matrix is trivial in memory.
- The modding API is organized around hourly and daily campaign ticks (CampaignBehavior hourly/daily events). This is not verified by a retrieved source in this session. If true, it implies coarse-grained AI decisions (hourly or daily), separate from per-frame movement. That pattern also suits a browser game and an authoritative multiplayer server.

### Gaps
- I found no official dev blog on party-AI tick rate, update staggering, LOD, or party-count limits. The Performance Optimizer mod page and modding docs failed to load.

## Smaller comparable games (2D / browser / mobile)

### Takeaway
I found no established browser or mobile Bannerlord-scale clone. The nearest found is **Saddle & Sword** (TooLoo Studio, itch.io), an early headless C++ world simulation inspired by M&B's world map and the Prophecy of Pendor mod. It plans 2D visuals and a WebGL build, but has no published scale numbers.

### Cited Findings
- Saddle & Sword is built in C++ with raylib, with planned 2D visuals via Godot and a WebGL build "stay tuned." Planned features: settlements that grow, troop trees, heroes. Its goal is to keep M&B map-management fun while cutting grind. The current build lets players only inspect squads and cities — [itch.io: Saddle & Sword](https://tooloo.itch.io/saddleandsword)
- Kingdoms and Castles (a city builder) added AI factions in a free update. It is a different genre (a city builder, not a party sandbox) — [PC Gamer](https://www.pcgamer.com/au/city-builder-kingdoms-and-castles-gets-ai-factions-in-free-expansion-sized-update/)

### Inferences
- A browser-scale "Bannerlord-lite" with living AI kingdoms looks like an underserved niche. That is an opportunity, but also evidence that it is technically or commercially hard.

### Gaps
- I did not verify any official mobile port of M&B Warband/Bannerlord. I didn't research "Medieval Kingdom Wars" scale, or other indie clones' sizes and player counts.
