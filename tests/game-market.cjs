// Trade wiring: hub access rules, quotes in the Economy tab rows, buy/sell round trips conserve goods, persistence of books in K.
const assert=require('assert'),CT=require('../game/city-tabs.js'),E=require('../game/economy.js'),M=require('../game/market.js'),AM=require('../game/adapt-market.js');
let n=0;const ok=(c,m)=>{n++;assert(c,m)};
const K=E.newKingdom();K.cities=[{tiles:[{building:'Warehouse',remaining:0,level:1}]}];
const hub={id:'place-9',kind:'hub',x:10,y:10,owner:'neutral'},far={id:'place-8',kind:'hub',x:50,y:50,owner:'neutral'},vil={id:'p3',kind:'village',x:10,y:10,owner:'you'};
const arm=[{owner:'you',x:12,y:11},{owner:'rival',x:50,y:50}];
let a=CT.hubAccess([hub,far,vil],arm);ok(a.length===1&&a[0].hub===hub&&a[0].why==='army','army beside a hub opens it, a village or far hub does not');
ok(CT.hubAccess([{...hub,owner:'you'}],[]).length===1,'owned hub opens');
ok(CT.hubAccess([hub],[{owner:'rival',x:10,y:10}]).length===0,'foreign army does not open it');
let t=CT.tradeRows(AM,M,E,K,hub);ok(t.warehouse&&t.rows.length===4&&t.rows[0].cells.length===4,'4 goods x (buy/sell x 2 lots)');
ok(t.rows.every(r=>r.price>0),'prices positive');
const buy10=t.rows[1].cells[0];ok(buy10.ok&&buy10.net<0,'buy 10 wood costs gold');
// round trip: buy then sell the same lot loses only fees and rounding
const g0=K.res.gold,w0=K.res.wood,q=AM.quote(K,hub,'buy','wood',10,false);Object.assign(K,q.patch);
ok(K.res.wood===w0+10&&K.res.gold<g0&&Math.abs(K.res.gold-(g0-q.gross-q.fee))<1e-9,'buy applies');
const q2=AM.quote(K,hub,'sell','wood',10,false);Object.assign(K,q2.patch);
ok(K.res.wood===w0,'goods conserved after round trip');ok(K.res.gold<g0&&g0-K.res.gold<q.fee+q2.fee+q.gross-q2.gross+1e-6,'only fees and rounding lost');
ok(K.marketBooks['place-9'].stock.wood===100,'book restored to original stock');
ok(JSON.parse(JSON.stringify(K)).marketBooks['place-9'].gold>0,'books survive JSON (the save)');
// no warehouse: nothing tradable
const K2=E.newKingdom();K2.cities=[{tiles:[]}];t=CT.tradeRows(AM,M,E,K2,hub);ok(!t.warehouse&&t.rows.every(r=>r.cells.every(c=>!c.ok)),'no Warehouse blocks all trades');
// cannot sell what you do not have, cannot buy beyond gold
K.res.iron=0;ok(!CT.tradeRows(AM,M,E,K,hub).rows[3].cells[2].ok,'cannot sell iron you lack');
K.res.gold=1;ok(CT.tradeRows(AM,M,E,K,hub).rows.every(r=>!r.cells[0].ok),'cannot buy with no gold');
console.log('game-market: '+n+' checks passed');
