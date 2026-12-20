# 57 · Save safety

Load game/save-migrate.js, game/adapt-save.js in that order.

Inside loadGame immediately after reading raw, before parsing or deleting. Leave autosave disabled until the user explicitly resolves an incompatible save. Use a throwing read for backups since the game store masks read errors.

```js
const safety=AdaptSave.check(raw,{get:k=>localStorage.getItem(k),set:store.set},SAVE_KEY,SAVE_V,N);
if(!safety.ok){ window.__noSave=true; return {bad:true,...safety}; }
```

Display reason and backupKey. A null backup key means copying failed. Never resize legacy terrain.
