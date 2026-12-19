# Development console

Use a disposable snapshot in a development build only. Keep the enable flag in the harness, never in user input, URL parameters or saves. Use a fixed menu with typed fields. No expression evaluation. Disable achievements, autosave and multiplayer in this sandbox. Reset by discarding the copy.

|Command|Fields|Only change|
|---|---|---|
|give-gold|value|Increase gold|
|spawn-army|unique id, x, y, value|Append count at map coordinates|
|jump-time|value|Advance tick counter without simulating events|
|reveal-map|none|Set all N squared seen cells|
|set-opinion|from, to, value|Replace one directed relationship|

Validate walkability separately. Use only existing lord ids. Limits are GUESS. No live console is installed.
