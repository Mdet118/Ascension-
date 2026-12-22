# 43 · Telemetry-free playtest log

Load game/playlog.js. Browser global `Playlog`. Node exports the same API.

Opt in per session with create(). Call record(simTick,kind,value) only for the listed gameplay actions. Value is a unit or resource count, zero when unused. Never pass identifiers. GUESS last 256 events by default, in memory only. No network, account, clock, device or free text. Call download(document) only from the owner's export tap. Review the tab-separated text before sharing manually. clear() discards all records.

