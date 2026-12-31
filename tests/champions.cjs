// The champions: everybody can be earned by playing or called with crowns, an old noble of the same name stays with his player, and the purse keeps them
const A=require('node:assert/strict'),fs=require('fs'),C=require('../game/look/champions.js'),P=require('../game/purse.js'),R=require('../game/waves/rules.js');
const all=()=>({games:9,far:99,own:99,kills:1e6,giant:1,bones:1,witch:1});
A.equal(C.length,6);A.equal(C.filter(c=>!c.how).length,1,'one is free for everybody');A.equal(C[0].id,'ulric');
for(const c of C){A(R.NC[c.arm].arm&&R.ULT[c.ult],c.id);for(const k in c.boon)A(P.say(k,c.boon[k]),c.id+' '+k);A(c.story&&c.way&&c.realm&&c.weapon);A(fs.existsSync(__dirname+'/../game/look/lords/'+(c.how?'c-':'')+c.id+'.webp'));if(!c.how)continue;
 A(require('../game/lore.js').lords.some(l=>l.id===c.lore&&l.name===c.look.name));const p=P.fresh();A(!C.got(c,p,{}));A(!C.got(c,p,null));A(C.got(c,p,all()),c.id+' can be earned');A.equal(C.at(c,all()),c.how[1]);
 A.equal(C.buy(c,p,{}),'Not enough crowns');p.crowns=C.PRICE+7;A.equal(C.buy(c,p,{}),'');A.equal(p.crowns,7);A(C.got(c,p,{}));A(C.buy(c,p,{}),'nobody pays twice');A.equal(p.crowns,7);
 const q=P.read(JSON.parse(JSON.stringify(p)));A(C.got(c,q,{}),'the purse keeps him');A(C.got(c,P.join(P.fresh(),p),{}),'a kept copy brings him back');
 A(C.got(c,P.read({nobles:{[c.id]:{l:1,n:0}}}),{}),'who had the noble keeps him')}
A.deepEqual(P.read({champs:{dragon:1,elin:1}}).champs,{elin:1});A.deepEqual(P.read({crowns:5}).champs,{});
A.equal(C.at(C.of('bjarki'),{giant:9,bones:0}),1);
console.log('champions OK');
