# 65 · Achievements adapter

Load game/achievements.js, game/adapt-achievements.js in that order.

After each confirmed gameplay event, independent of playlog consent. Use the battle envelope from AdaptRenown or playlog hooks including place on capture and building name on completion.

```js
const badges=AdaptAchievements.watch(S,K,event);
Object.assign(K,badges.patch);
for(const a of badges.unlocked) toast(a.title);
```

For other confirmed outcomes the authoritative sim can emit {kind:'milestone',event:catalogueEventName,confirmed:true}. This is a trusted internal hook. Most future events have no live producer yet. Persist K.earned before replay.
