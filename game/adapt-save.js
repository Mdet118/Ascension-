(function(SaveMigrate){
  "use strict";
  function check(raw,store,key,version,N){
    if(raw==null) return {ok:true,reason:null,backupKey:null};
    try{
      const d=JSON.parse(raw);
      SaveMigrate.forWorld(d,N);
      if(d.v!==version||version!==SaveMigrate.current||d.N!==N) throw Error('Version mismatch');
      if(!['food','wood','stone','iron','gold'].every(k=>Number.isFinite(d.K.res[k]))||
        !d.S.armies.every(a=>a&&a.id&&Number.isFinite(a.x)&&Number.isFinite(a.y))) throw Error('Invalid resources or army');
      return {ok:true,reason:null,backupKey:null};
    }catch(e){
      const reason=e instanceof SyntaxError?'Invalid JSON':e.message;
      try{
        for(let i=0;i<100;i++){
          const backupKey=key+'-backup-'+i;
          const existing=store.get(backupKey);
          if(existing===null&&!store.set(backupKey,raw)) break;
          if(store.get(backupKey)===raw) return {ok:false,reason,backupKey};
        }
      }catch{}
      return {ok:false,reason:reason+' (backup unavailable)',backupKey:null};
    }
  }
  const api={check};
  if(typeof window!=="undefined") window.AdaptSave=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./save-migrate"):window.SaveMigrate);
