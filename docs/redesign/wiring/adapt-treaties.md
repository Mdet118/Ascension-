# 59 · Treaties adapter

Load game/kingdoms.js, game/treaties.js, game/adapt-treaties.js in that order.

Load Goals and Opinions before Treaties. Player–realm scope, one pact per realm. GUESS acceptance floors. Use k.pact=AdaptTreaties.propose(k,kind,day) for an authorised player proposal. For day ticks or confirmed actions use the following with the existing sim day, event and actor id.

```js
const effect=AdaptTreaties.step(k,day,event,actor);
Object.assign(k,effect.patch);
```

Dispatch envoy only after paying its cost. Replace duplicate relation updates. Use effect.canTrade and effect.status for UI. Breach cost is in patch.relation already. Read rival relations via partner(k,other).
