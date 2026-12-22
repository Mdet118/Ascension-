# 46 · Procedural heraldry for player custom banner

Load lore.js before game/banner-maker.js. Browser global `BannerMaker`. Node exports the same API.

Populate selectors from colours, divisions and shapes. Set second to null for plain and use three distinct colours otherwise. Validate before enabling save and render svg(config). Reserve named plain arms even if path geometry differs. This generator does not install an editor in the game.

