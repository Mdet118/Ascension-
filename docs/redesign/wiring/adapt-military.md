# 64 · Spies, siege engines, veterancy, gear adapters

Load game/veterancy.js, game/gear.js, game/spies.js, game/siege-engines.js, game/adapt-military.js in that order.

Load commanders and dialogue before gear and spies. In finishBattle before removing the defeated army use the following for each actual army.

```js
const veteran=AdaptMilitary.veterans(b,'you');
if(veteran) Object.assign(b.me,veteran.patch);
```

equip(K,cm.id,itemId) gives a commander patch after inventory validation. Route strike(b,index,key,hp,counter).damage through the engine's structural damage path so breach geometry updates. spy(S,placeId,kind,skill,rng,topic) returns a realm and mission effects. GUESS one security level per 40 defenders. Apply transfers atomically. No automatic combat changes.
