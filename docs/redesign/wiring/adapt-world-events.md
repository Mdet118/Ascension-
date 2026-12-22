# 62 · Seasons and events adapter

Load game/economy.js, game/events.js, game/seasons.js, game/adapt-world-events.js in that order.

After each economy tick pass dt in seconds and day from the sim clock. For an accepted event call adjust with zero seconds, its kind and chosen index once. Use offer with a persistent Map only when an event is due.

```js
const seasonal=AdaptWorldEvents.adjust(K,Math.floor(K.t/86400),dt);
Object.assign(K,seasonal.patch);
```

GUESS one day per 86400 seconds. Base food is estimated from end-of-step production so use short ticks. Respect affordable. Leave pending garrison and renown to the place validator. Festival costs 10 gold for 5 morale points or decline. Plague offers infirmary payment or quarantine. Bandit raid maps to uprising. No automatic destruction.
