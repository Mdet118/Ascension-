(function(News){
  "use strict";
  function welcomeBack(summary){
    const {seconds=0,ev=[],gain=[]}=summary||{};
    const hours=Math.floor(seconds/3600);
    const headline=hours>=24?'A day or more away · review your realm':
      hours>=8?'Welcome back · check the watch':hours?'Back after '+hours+' h':'Welcome back';
    const stocks=gain.slice(0,2).map(([k,n])=>k+' '+(n>0?'+':'')+n).join(' · ');
    const line=ev[0]?.text||'Nothing finished.';
    const match=/^(Tavern|Watchtower) is built in (.+)$/.exec(line);
    const lead=match?News.pick(match[1]==='Tavern'?'tavern':'tower',{place:match[2]}):line;
    const short=s=>s.length>52?s.slice(0,51)+'…':s;
    return [headline,short(stocks||'Your stores did not change.'),
      short(lead)+(ev.length>1?' +'+(ev.length-1):'')];
  }
  const api={welcomeBack};
  if(typeof window!=="undefined") window.ReturnHooks=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./news"):window.News);
