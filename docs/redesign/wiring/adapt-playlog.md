# 61 · Playlog adapter

Load game/playlog.js, game/adapt-playlog.js in that order.

Create once per session using the player's explicit opt-in flag. At each confirmed hook pass its event. The exported second is floored S.time. Only first occurrences and stage names leave the adapter. Use clear on revocation and discard the session.

```js
const sessionLog=AdaptPlaylog.create(K.playtestOptIn===true);
sessionLog.record(S,{kind:'start',confirmed:true});
sessionLog.record(S,{kind:'order',confirmed:true,army:army()});
```

Replace order at the other hooks with move (actual displacement), contact (first rival), win, capture, build (finished), hire or end. Optional army, place, building and commander objects remain local to the caller for achievements and tutorial. summary() reports reached and missing stages independent of order. exportText() is local TSV.
