(function(){
  "use strict";
  function skipCost(remaining,tokens,{battle=false,kind='build'}={}){
    if(!Number.isSafeInteger(remaining)||remaining<0||!Number.isSafeInteger(tokens)||tokens<0)
      throw Error('Use whole nonnegative seconds and tokens');
    if(battle||!['build','train','research'].includes(kind)||!remaining)
      return {cost:0,skip:0};
    if(remaining<=60) return {cost:0,skip:remaining};
    return tokens?{cost:1,skip:Math.min(300,remaining)}:{cost:0,skip:0};
  }
  const api={skipCost};
  if(typeof window!=="undefined") window.TimeSkip=api;
  if(typeof module!=="undefined") module.exports=api;
})();
