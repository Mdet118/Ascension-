# City defense trial

Run game/siege/ independently. The planner, side selector, free platform menu, wave controls and manual ally checkboxes are test tools. Keep them out of the campaign. No save writes. All new dimensions, stats, armor, firing speeds, ranges and costs are GUESS.

The trial reads the v2 campaign save on the current origin through Settlement.sources. It filters K.cityIds, copies S.cities by JSON parsing, and falls back to City.create. The real City.toLayout supplies the inner city, completed wall runs, towers, gate wear and building types. The outer curtain, central objective, ramp positions and approach road are test geometry. The renderer shifts buildings that block the test assault lane. Building collision and unrestricted pathfinding around arbitrary player walls remain open.

Once Matthew approves integration, derive the player side from the actual city owner and attacking army. Pass the city directly to Settlement.initialize and populate s.platforms from owned construction. Map saved armies to rosters, relief and world arrivals. Persist results only through the campaign's normal battle resolution. No automatic campaign integration in this change.
