const assert=require('node:assert/strict');
const X=require('../game/i18n');
const t=X.load('fr',{fr:{'army.size':{one:'{count} soldat',other:'{count} soldats'}}});
assert.equal(t('army.size',{count:0}),'0 soldat');
assert.equal(t('menu.resume'),'Continue');
assert.equal(X.load('de')('army.size',{count:2}),'2 soldiers');
assert.throws(()=>X.load('fr',{fr:{'map.move':'{where}'}}));
assert.throws(()=>t('map.move'));
assert.ok(require('../tools/hardcoded').scan("info('Move the army')").length);

