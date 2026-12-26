// Development devices only. Never select a production placement from a lab build.
(function(root){
const units={ios:'ca-app-pub-3940256099942544/1712485313',android:'ca-app-pub-3940256099942544/5224354917'}
function connect(cap){
 if(!cap?.isNativePlatform?.()||!cap.isPluginAvailable?.('AdMob'))return null
 const adId=units[cap.getPlatform()]
 if(!adId)return null
 const sdk=cap.Plugins.AdMob
 let ready=false,busy=false
 return async()=>{
 if(busy)return 'busy'
 busy=true
 try{
 if(!ready){await sdk.initialize({initializeForTesting:true});ready=true}
 const consent=await sdk.requestConsentInfo()
 let allowed=consent.canRequestAds===true
 if(!allowed&&consent.isConsentFormAvailable&&consent.status==='REQUIRED'){
 const after=await sdk.showConsentForm()
 allowed=after.canRequestAds===true
 }
 if(!allowed)return 'unavailable'
 await sdk.prepareRewardVideoAd({adId,isTesting:true})
 const reward=await sdk.showRewardVideoAd()
 return Number.isFinite(reward?.amount)&&reward.amount>0?'earned':'closed'
 }catch{return 'unavailable'}finally{busy=false}
 }
}
if(typeof module!=='undefined')module.exports=connect
else root.labRewardedVideo=connect(root.Capacitor)
})(globalThis)
