const assert=require('node:assert/strict');
const A=require('../game/a11y'),I=require('../game/icons');
const html=require('fs').readFileSync(require.resolve('../game/ui-kit.html'),'utf8');
for(const [fg,bg] of [['#ffedc8','#38291e'],['#eec477','#38291e'],['#291c14','#eec477']]){
 assert.ok(html.includes(fg)&&html.includes(bg));
 assert.ok(A.contrast(fg,bg)>=4.5);
}
for(const id of ['infantry','archers','march','scout']) assert.ok(I.svg(id));
assert.ok(html.includes('min-height:'+A.minimum.tap+'px'));
