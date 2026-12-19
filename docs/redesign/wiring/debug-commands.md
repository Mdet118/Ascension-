# 44 · Cheat and debug console spec

Load game/debug-commands.js. Browser global `DebugCommands`. Node exports the same API.

See debug-console.md. Call apply(snapshot,command,true) only from a development harness. No game or storage integration.

