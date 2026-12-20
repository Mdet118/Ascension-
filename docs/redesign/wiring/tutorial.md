# 66 · Tutorial hire fix

Load game/commanders.js, game/adapt-tutorial.js in that order.

See first-hour.md. On the tutorial hire button only use the current candidate name.

```js
const offer=AdaptTutorial.quote(K,name);
const result=offer?AdaptTutorial.hire(K,kcmds,name):kcmds.dispatch({type:'hire',name});
```
