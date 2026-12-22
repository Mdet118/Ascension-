# 60 · Renown adapter

Load game/renown.js, game/adapt-renown.js in that order.

At battle creation and then inside finishBattle before the garrison and caravan early returns. Use one persistent id per outcome, including replays.

```js
battle.eventId=ids.make('battle');
const reward=AdaptRenown.award(K,AdaptRenown.battle(b.eventId,b));
if(reward) K.renownLedger=reward.renownLedger;
```

For a resolved player motion pass {id,kind:'council',confirmed:true,resolved:p.resolved,passed:result.passed,proposer:p.proposer} instead. Award and save in the same transition. No defence reward until finishDefence supplies the same outcome.
