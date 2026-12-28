# Official art direction and redesign (owner, 2026-12-27)

**Every person or AI who touches the look of Ascension reads this first.** The owner's text stands below, word for word. What he decided afterwards comes first and wins.

## Decided by the owner after the text (2026-12-27)
Section 2 ("Remove the noble system") is replaced by this:
- **One Lord for each player.** Face, hair, beard, body, colours, banner and name are chosen by the player. The same Lord stands in the Campaign, in Endless Waves and in the menus. The store sells looks for him, never strength.
- **Champions.** A small cast of real characters, earned by playing or bought in the store.

## Proposed by Claude, not yet confirmed one by one
He agreed to the idea as a whole ("Yeah that sounds good"). Check these with him when each is built:
- 6 to 8 champions to start, each with a story, a voice and one special ability. The first three: Lord Ulric Varn, the queen and the wizard of his reference picture (the last two still need names from `docs/lore/`).
- A champion leads an army in the Campaign and fights beside the Lord in Endless Waves. No gear, skill tree or marriage for champions.
- Never sold in a random pack. The buyer sees exactly what he gets. Every champion can also be earned. A new one is different, not stronger.
- Everyone begins with one champion: Ulric.
- Players keep the worth of what they own: nobles, gear, skills and seals turn into crowns or a matching champion.
- The other nobles stay in the world as rival lords and kings with their painted portraits. Lord duels stay.
- Real money waits for the developer accounts and for a new storyteller recording on a paid plan (`game/audio/README.md`).

## The master pictures
- The two screenshots and a picture of three characters arrived on 2026-12-27. They are the owner's and are kept outside this public repository; `STYLE-GUIDE.md` is drawn from them.
- The repo is public: ask him before any reference picture is added to it.

## The owner's text
~~~
ASCENSION — OFFICIAL ART DIRECTION AND GAMEPLAY REDESIGN

This is the new development direction for Ascension. Update the master development plan to reflect these requirements. Apply them across the entire game, including Campaign and Endless Wave.

Use the two supplied screenshots as the primary visual references for all future artwork and development.

==================================================
1. CORE DEVELOPMENT OBJECTIVE
==================================================

Ascension must feel like one complete, cohesive game. Campaign and Endless Wave must share the same visual identity, artwork, combat mechanics, interface, animations and overall atmosphere.

The official art style is colorful, stylized, storybook medieval fantasy with a miniature 3D appearance.

Preserve the charm of the supplied screenshots while improving graphical quality, environmental detail, animation and mobile performance.

Avoid dark, gritty, photorealistic or overly realistic medieval artwork. Avoid mixing unrelated art styles.

==================================================
2. REMOVE THE NOBLE SYSTEM
==================================================

- Remove recruitable nobles.
- Remove noble recruitment and management.
- Remove individual noble inventories and equipment.
- Remove noble leveling, attributes and skill trees.
- Remove noble marriage, inheritance and dynasty mechanics.
- Remove noble-specific combat abilities.
- Remove noble requirements for army creation.
- Remove noble requirements for buildings and research.
- Remove noble-specific quests and progression requirements.
- Remove obsolete noble menus and notifications.
- Remove mandatory 3D character selection and voice acting.
- Remove noble dependencies from Endless Wave.
- Archive existing noble artwork and assets before removal.
- Preserve kingdom and clan lore.
- Preserve the player's personal Lord identity.
- Maintain compatibility with existing saves wherever possible.

==================================================
3. PLAYER IDENTITY
==================================================

- Retain Kingdom and Clan selection.
- Allow players to create their own Lord.
- Allow customizable names, portraits, banners and colors.
- Replace noble bonuses with balanced kingdom and clan bonuses.
- Use the same player identity across Campaign and Endless Wave.
- Maintain separate gameplay progression between modes.

==================================================
4. ARMY MANAGEMENT
==================================================

- Armies operate independently of nobles.
- Automatically assign generic commanders.
- Allow every player to maintain at least three armies.
- Allow players to name their armies.
- Allow customizable army banners.
- Introduce army experience and veteran ranks.
- Introduce army battle history and statistics.
- Reduce veteran experience proportionally when replacing troops.
- Prevent experience farming.
- Ensure AI kingdoms function independently of nobles.

Proposed veteran ranks:

Recruits     0% bonus
Trained      2% bonus
Regulars     4% bonus
Veterans     6% bonus
Elite        8% bonus
Legendary   10% bonus

Maintain tactical balance so superior strategy can defeat more experienced armies.

==================================================
5. OFFICIAL VISUAL STYLE
==================================================

TERRAIN
- Vibrant green grass.
- Detailed natural ground textures.
- Colorful flowers and vegetation.
- Natural winding dirt roads.
- Smooth transitions between terrain types.
- Distinct forests, deserts, mountains and grasslands.

BUILDINGS
- Charming stylized medieval architecture.
- Rounded castle towers.
- Colorful tiled rooftops.
- Warm glowing windows.
- Detailed stonework and wooden structures.
- Exaggerated but consistent proportions.
- Consistent perspective and scale.

TREES AND VEGETATION
- Rounded, detailed foliage.
- Natural variations in size and shape.
- Seasonal colors.
- Animated grass and trees.
- Flowers, bushes, mushrooms and decorative details.

WATER
- Rich turquoise water.
- Soft natural shorelines.
- Animated rivers and lakes.
- Subtle reflections and movement.

TROOPS
- Miniature stylized medieval soldiers.
- Recognizable weapons and armor.
- Consistent character proportions.
- Clear faction colors.
- Detailed but mobile-optimized models.
- Readable formations at every zoom level.

LIGHTING
- Bright, warm daylight.
- Soft directional shadows.
- Consistent material rendering.
- Gentle environmental shading.
- Natural cloud shadows.

FOG OF WAR
- Illustrated parchment appearance.
- Hand-drawn environmental details.
- Smooth transitions into discovered territory.
- Preserve the storybook atmosphere.

==================================================
6. UNIFIED USER INTERFACE
==================================================

Use the supplied screenshots as the primary UI reference.

- Cream parchment backgrounds.
- Rounded brown borders.
- Warm brown text.
- Decorative medieval headings.
- Highly readable body text.
- Soft raised buttons.
- Illustrated medieval icons.
- Subtle shadows and depth.
- Consistent spacing and sizing.
- Mobile-friendly touch controls.
- Consistent menus and navigation.
- Minimal screen obstruction.
- Consistent faction-colored indicators.
- Matching resource and troop icons.

Create a centralized UI component library.

All screens must use the same design standards, including:

- Login
- Main menu
- Player creation
- Campaign
- Endless Wave
- World map
- City management
- Construction
- Research
- Army management
- Recruitment
- Combat HUD
- Reinforcement panels
- Victory and defeat screens
- Loading screens
- Settings
- Notifications
- Tutorials

==================================================
7. SHARED ARTWORK LIBRARY
==================================================

Create a centralized artwork library used by every game mode.

Campaign and Endless Wave must use the same underlying assets wherever applicable.

Shared assets include:

- Swordsmen
- Archers
- Cavalry
- Axemen
- Ballista
- Catapults
- Commanders
- Castles
- Villages
- Forts
- Walls
- Gates
- Towers
- Buildings
- Trees
- Grass
- Terrain textures
- Water
- Roads
- Wildlife
- Resource nodes
- Projectiles
- Combat effects
- Banners
- Equipment
- Resource icons
- Interface artwork

Do not independently recreate an asset for each game mode.

When an asset is improved, every applicable game mode should automatically receive the improvement.

==================================================
8. ENDLESS WAVE INTEGRATION
==================================================

Endless Wave must feel like another way to experience Ascension.

- Use the same artwork as Campaign.
- Use the same combat engine.
- Use the same troop statistics.
- Use the same animation system.
- Use the same combat HUD.
- Use the same camera controls.
- Use the same formation mechanics.
- Use the same siege mechanics.
- Use the same defensive structures.
- Use the same reinforcement mechanics.
- Use the same visual effects.
- Use the same sound effects.
- Use the same player identity.

Endless Wave-specific features:

- Increasingly difficult enemy waves.
- Increasingly complex army compositions.
- Milestone siege waves.
- Between-wave recruitment.
- Between-wave repairs.
- Defensive upgrades.
- Army veteran progression within each run.
- Personal best records.
- Detailed survival statistics.
- Separate progression from Campaign.

Use Endless Wave as a combat testing environment for improvements that will eventually benefit both modes.

==================================================
9. UNIFIED COMBAT SYSTEM
==================================================

Maintain one shared combat system across Campaign and Endless Wave.

Preserve and improve:

- Pre-battle deployment.
- Automatic battle countdown.
- Individual army selection.
- Movement commands.
- Target selection.
- Hold and Engage commands.
- All Hold and All Engage commands.
- Formation movement.
- Archer volleys.
- Ranged unit range indicators.
- Cavalry charges.
- Flanking.
- Surrounding.
- Shield blocking.
- Routing and retreating.
- Reinforcements.
- Multiple battle rounds.
- Wall defensive bonuses.
- Destructible gates.
- Catapult wall targeting.
- Siege platforms.
- Health bars.
- Battle summaries.
- Casualty reporting.

Ensure this system works in:

- City battles.
- Village battles.
- Fort battles.
- Open-field battles.
- Endless Wave.

Battle environments must reflect their actual terrain and location.

==================================================
10. ENVIRONMENTAL ANIMATION
==================================================

Introduce consistent environmental life throughout the game.

- Animated flags and banners.
- Moving clouds.
- Moving cloud shadows.
- Swaying trees.
- Animated grass.
- Flowing rivers.
- Animated wildlife.
- Chimney smoke.
- Flickering windows.
- Birds flying overhead.
- Seasonal environmental changes.
- Animated resource collection.
- Building construction animations.
- Smooth camera and zoom transitions.
- Consistent combat impact effects.

All environmental animations must be optimized for mobile devices.

==================================================
11. MUSIC AND SOUND
==================================================

Establish one recognizable musical identity for Ascension.

- Original medieval fantasy soundtrack.
- Consistent musical themes across modes.
- Peaceful city music.
- Exploration music.
- Battle music.
- Siege music.
- Increasingly intense Endless Wave music.
- Matching victory and defeat music.
- Consistent interface sounds.
- Consistent troop and weapon sounds.
- Environmental ambience.
- Smooth audio transitions.
- Shared audio settings.

==================================================
12. MAIN MENU
==================================================

Create one unified main menu with matching artwork and animation.

- Continue Campaign
- New Campaign
- Endless Wave
- Settings
- Credits

Both modes should be accessible from the same menu and share the same visual presentation.

==================================================
13. ARTWORK QUALITY CONTROL
==================================================

Audit every existing visual asset before creating replacements.

Every new asset must pass the following checks:

- Matches the supplied visual references.
- Matches the established color palette.
- Matches existing materials and textures.
- Matches lighting and shadow direction.
- Matches surrounding objects in scale.
- Matches the established camera perspective.
- Remains recognizable when zoomed out.
- Looks polished at actual gameplay size.
- Contains no unintended visual artifacts.
- Is optimized for mobile performance.
- Works in every applicable game mode.
- Uses the centralized artwork library.

Do not approve artwork simply because it is individually attractive. It must visually belong in Ascension.

==================================================
14. TECHNICAL DEVELOPMENT RULES
==================================================

- Audit existing code before implementation.
- Preserve existing working gameplay.
- Archive removed assets and systems.
- Protect existing player saves.
- Maintain offline single-player functionality.
- Maintain deterministic simulation logic.
- Avoid duplicate systems and assets.
- Optimize for iPhone, iPad and Android.
- Support portrait and landscape layouts.
- Test performance at multiple zoom levels.
- Test both game modes after shared changes.
- Work through the redesign branch.
- Coordinate development between Claude and ChatGPT.
- Document all completed changes.
- Distinguish planned, implemented, tested and live features.
- Do not mark work complete without verification.
- Complete regression testing before merging into the live game.

==================================================
15. DEVELOPMENT PRIORITIES
==================================================

P0 — CRITICAL
- Establish the official visual style guide.
- Preserve the supplied screenshots as master references.
- Audit existing artwork and code.
- Identify shared systems and dependencies.
- Protect existing saves.

P1 — HIGH
- Remove individual noble systems.
- Establish the shared artwork library.
- Establish the shared UI library.
- Unify Campaign and Endless Wave.
- Establish a shared combat engine.

P2 — HIGH
- Replace inconsistent artwork.
- Improve troops and buildings.
- Improve world map environments.
- Improve battle presentation.
- Improve army management.

P3 — MEDIUM
- Introduce army veteran progression.
- Improve environmental animations.
- Improve music and sound.
- Improve interface transitions.

P4 — FINAL POLISH
- Mobile optimization.
- Visual consistency review.
- Extended gameplay testing.
- Balance testing.
- Regression testing.
- Final release preparation.

==================================================
PERMANENT DEVELOPMENT RULE
==================================================

Every future developer, AI assistant and artist working on Ascension must follow this visual direction.

Before creating or replacing artwork, review the approved visual references and existing asset library.

Every building, soldier, tree, weapon, interface element and environment must look as though it belongs to the same world and was created by the same professional game studio.

Preserve the colorful storybook medieval fantasy appearance demonstrated in the supplied screenshots.

Improve quality without losing the original identity.

ONE GAME.
ONE WORLD.
ONE ART STYLE.
ONE COMBAT ENGINE.
TWO WAYS TO PLAY.
~~~
