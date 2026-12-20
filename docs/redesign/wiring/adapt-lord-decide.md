# 58 · Lord decisions adapter

Load game/../slice/terrain.js, game/kingdoms.js, game/lord-decide.js, game/adapt-lord-decide.js in that order.

After goals.js and opinions.js, at a strategic decision boundary with k the current realm. Maintain active counterpart ids on k. The returned order is a proposal for the existing command validator. Recheck fog, nearby units and funds before executing.

```js
const order=AdaptLord.decide(S,w,k,k.truces||[]);
if(order) k.pendingOrder=order;
```

Seed 7 example after a funded muster and player war for the first kingdom. Aggressive favours attacking a weaker garrison, Defensive protects a holding, Expansionist seeks a neutral village and Economic invests gold. Style weights GUESS.
