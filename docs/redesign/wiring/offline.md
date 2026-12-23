# 54 · Offline and caching plan

# Web offline proposal · no registration yet

Design game/sw.js as worker logic. A worker served from game/ cannot control the root launch by default. Serve a thin sw.js at the repository root importing ./game/sw.js. Register the root script with scope ./ from root before redirect, or ../sw.js with scope ../ from game/index.html. Resolve URLs against the registration scope including the GitHub Pages project prefix. Never cache another project or the development hub.

Use ascension-web- plus a build content revision. Precache the list below into a new version during install. Abort on any failed response and keep the previous active worker. Wait for a safe save and user acceptance before switching. Let old tabs close before activation, then remove only obsolete ascension-web caches. Reload once. Keep localStorage and unreadable save backups intact.

Cache-first for listed same-origin GETs. Map root and game/ directory navigation to their index files. Ignore hash and known launch query parameters for static cache lookups only. Bypass unknown assets and non-GETs. Offer a clear retry for missing assets. No classic fallback or native registration. Test interrupted installs, stale tabs, a cold offline launch after full installation, entry, map, city and battle with network disabled.

Inventory covers current entry scripts, conditional chooser, CSS background, dynamic game.js and both entire art folders including spare atlas files. It excludes developer tools. Update discovery for new loader patterns. Static inventory is not a network trace.

~~~
game/adapt-lord-decide.js
game/adapt-market.js
game/adapt-renown.js
game/adapt-treaties.js
game/army-manage.js
game/army-sheet.js
game/art-monsters.js
game/art-units.js
game/art/b-atlas.js
game/art/b-dmg.webp
game/art/b-ok.webp
game/art/b-ruin.webp
game/art/icons.woff2
game/art/realm-aldmere.webp
game/art/realm-emberfell.webp
game/art/realm-fenmoor.webp
game/art/realm-highcairn.webp
game/art/realm-kharaz.webp
game/art/realm-saltreach.webp
game/art/realm-thornwood.webp
game/art/realm-vellmark.webp
game/art/town-atlas.js
game/art/town-atlas.webp
game/audio/battle.mp3
game/banners.js
game/battle-fx.js
game/builder.js
game/building-sprites.js
game/city-art.js
game/city-plan.js
game/city-tabs.js
game/commanders.js
game/court-ui.js
game/court.js
game/crown-dawn.webp
game/deeds.js
game/discoveries.js
game/economy.js
game/entry-landscape.svg
game/fog.js
game/fort.js
game/game.js
game/gl3.js
game/goals.js
game/ground.js
game/home.js
game/index.html
game/kingdoms.js
game/landmarks.js
game/lands.js
game/life.js
game/lord-cues.js
game/lord-decide.js
game/lord-entry.css
game/lord-entry.js
game/lord-stage.js
game/lore.js
game/market.js
game/moot.js
game/opinions.js
game/portraits.js
game/quest-lines.js
game/quest-ui.js
game/quests.js
game/realm-life.js
game/renown.js
game/reports.js
game/reunion-ui.js
game/reunion.js
game/rival-lords.js
game/rival-lore.js
game/scouts.js
game/sfx.js
game/siege/campaign.js
game/siege/defense.js
game/siege/encounter.js
game/siege/field.js
game/siege/hero.js
game/siege/index.html
game/siege/rules.js
game/siege/settlement.js
game/siege/siege.js
game/siege/skills.js
game/siege/three.min.js
game/siege/veterans.js
game/siege/view.js
game/story-ui.js
game/story.js
game/town3d.js
game/trade-ui.js
game/trade.js
game/treaties.js
game/units.js
game/warband.js
game/warbook.js
game/world-plan.js
game/world3d-land.js
game/world3d.js
index.html
sim-core.js
slice/art/archer-mask.webp
slice/art/archer.webp
slice/art/cavalry-mask.webp
slice/art/cavalry.webp
slice/art/guard-mask.webp
slice/art/guard.webp
slice/art/manifest.js
slice/city.js
slice/places.js
slice/sprites.js
slice/squads.js
slice/terrain.js
~~~
