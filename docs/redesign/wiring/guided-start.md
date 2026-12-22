# 67 · Guided start state machine

Load tutorial-script.js before adapt-tutorial.js. Use the same confirmed events as AdaptPlaylog without depending on log consent. Include city on castle entry and building:'Tavern' on completion. Invoke on load with an empty event. Only expose visible targets and filter the supplied S.armies for fog.

```js
const guide=AdaptTutorial.guide(S,K.guide,event);
K.guide=guide.state;
if(!guide.done) info(guide.hint);
```

Use guide.target for a map arrow, hide on null. A skip event persists. No suitable patrol can mean a wait.
