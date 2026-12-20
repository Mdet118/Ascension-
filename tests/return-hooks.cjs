const assert=require('node:assert/strict');
const X=require('../game/return-hooks');
const place=require('../game/lore').places[0].name;
for(const sum of [null,{}, {seconds:3600,ev:[],gain:[]},{seconds:28800,ev:[{text:'Research done: Mining 1'}],gain:[['gold',-2]]}]){
 const lines=X.welcomeBack(sum);
 assert.equal(lines.length,3);
 assert.ok(lines.every(l=>l.length>0&&l.length<=60));
}
const busy=X.welcomeBack({seconds:86400,gain:[['gold',20]],ev:[{text:'Tavern is built in '+place},{text:'New commanders at the Tavern'}]});
assert.ok(busy[2].includes(place)&&busy[2].endsWith('+1'));
assert.match(busy[1],/gold \+20/);
