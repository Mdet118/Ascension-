const assert=require('node:assert/strict'),connect=require('../game/waves/dynasty-admob')
async function verify(){
 assert.equal(connect(null),null)
 for(const os of ['android','ios']){
 let enabled=false,prepared=0,result
 const AdMob={async initialize(){},async requestConsentInfo(){return {canRequestAds:enabled}},
 async prepareRewardVideoAd(o){assert(o.isTesting);assert(o.adId.endsWith(os==='ios'?'1712485313':'5224354917'));prepared++},
 async showRewardVideoAd(){return result}}
 const run=connect({isNativePlatform:()=>true,isPluginAvailable:()=>true,getPlatform:()=>os,Plugins:{AdMob}})
 assert.equal(await run(),'unavailable');assert.equal(prepared,0)
 enabled=true;assert.equal(await run(),'closed')
 result={amount:1};assert.deepEqual(await Promise.all([run(),run()]),['earned','busy'])
 }
 console.log('Both test placements passed consent, dismissal, duplicate and earned fixtures')
}
verify().catch(e=>{console.error(e);process.exitCode=1})
