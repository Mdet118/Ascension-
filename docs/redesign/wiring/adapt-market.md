# 63 · Market adapter

Load game/market.js, game/economy.js, game/adapt-market.js in that order.

Inside a validated trade command after checking access to the selected hub. Use current K at settlement and discard stale previews. The current building is Warehouse. The hub provides the market.

```js
const trade=AdaptMarket.quote(K,hub,side,key,count,embargo);
if(trade) Object.assign(K,trade.patch);
```

A null quote blocks execution. The same marginal stock price applies on either side of a reversal. Round against the trader and charge 5% GUESS. Persist K.marketBooks.
