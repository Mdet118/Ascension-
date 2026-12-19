// The prop is individually cast from each story. The performance derives from
// the lord's particular goal, temperament and delivery, independent of roster order.
(function(lore){
  const props={
    'aveline-merrow':'law', 'roland-merrow':'shield', 'tomas-merrow':'crown', 'gareth-holm':'sword',
    'bastian-greyhall':'crown', 'celia-greyhall':'key', 'corwin-greyhall':'sword', 'malden-rook':'fire',
    'garrick-odric':'sword', 'bryn-odric':'bow', 'hal-odric':'axe', 'maud-odric':'grain',
    'osric-fenn':'coin', 'elinor-fenn':'law', 'pell-fenn':'ship', 'wendel-ayre':'coin',
    'ulric-varn':'fire', 'sigrun-varn':'axe', 'edda-varn':'grain', 'kael-varn':'sword',
    'margery-lisle':'law', 'simon-lisle':'quill', 'isolde-lisle':'key', 'aldous-wren':'shield',
    'asta-hrafn':'lantern', 'leif-hrafn':'crown', 'orm-the-grey':'law', 'ingrid-hrafn':'shield',
    'bjarki-brannoc':'axe', 'hilda-brannoc':'key', 'thrain-brannoc':'axe', 'ulla-brannoc':'grain',
    'sigvald-skeld':'ship', 'ragna-skeld':'ship', 'einar-skeld':'law', 'brenna-skeld':'grain',
    'halvard-thorvald':'bow', 'saga-thorvald':'falcon', 'vidar-thorvald':'shield', 'ketil-thorvald':'coin',
    'freydis-eira':'shield', 'solveig-eira':'leaf', 'torunn-eira':'shield', 'aud-eira':'law',
    'gorm-the-elder':'crown', 'hakon-gorm':'axe', 'sten-gorm':'sword', 'ylva-gorm':'key',
    'rhonwen-dunmaer':'stone', 'owain-dunmaer':'quill', 'gwenllian-dunmaer':'shield', 'old-idris':'stone',
    'seren-corvane':'key', 'cadoc-corvane':'law', 'ffion-corvane':'falcon', 'madoc-rhys':'sword',
    'bran-brannagh':'axe', 'elin-brannagh':'bow', 'gruffyd-brannagh':'sword', 'nia-brannagh':'grain',
    'master-emrys-talgarth':'hammer', 'dilys-talgarth':'hammer', 'iorwerth-talgarth':'shield', 'tegid-talgarth':'law',
    'hywel-ewyn':'grain', 'mererid-ewyn':'grain', 'cai-ewyn':'sword', 'branwen-ewyn':'coin',
    'morcant-the-black':'coin', 'angharad-morcant':'fire', 'rhodri-morcant':'axe', 'tangwen-morcant':'key',
    'wenna-ashgrove':'law', 'arlen-ashgrove':'sword', 'old-hobb':'bow', 'tamsin-ashgrove':'quill',
    'mother-elsbeth-morrow':'grain', 'jory-morrow':'leaf', 'linnet-morrow':'coin', 'garth-morrow':'shield',
    'silas-vey':'bow', 'merrin-vey':'falcon', 'corrie-vey':'bow', 'ewan-vey':'key',
    'rowan-briar':'fire', 'thorne-briar':'axe', 'hester-briar':'bow', 'kit-briar':'sword',
    'wise-agnes-fernhallow':'leaf', 'bryony-fernhallow':'leaf', 'tobin-fernhallow':'shield', 'sorrel-fernhallow':'leaf',
    'corvin-rook':'fire', 'magda-rook':'coin', 'fenwick-rook':'ship', 'ottilie-rook':'quill',
    'master-hadrik-kaldar':'hammer', 'ilse-kaldar':'hammer', 'joren-kaldar':'fire', 'ottar-kaldar':'shield',
    'greta-tallow':'hammer', 'bram-tallow':'hammer', 'wynn-tallow':'hammer', 'dagny-tallow':'grain',
    'varek-vorne':'hammer', 'kara-vorne':'sword', 'torvin-vorne':'shield', 'sela-vorne':'coin',
    'cassius-ashbourne':'sword', 'livia-ashbourne':'hammer', 'marek-ashbourne':'shield', 'petra-ashbourne':'coin',
    'old-gunnar-brask':'lantern', 'hilde-brask':'axe', 'dorran-brask':'shield', 'mira-brask':'leaf',
    'aurel-pyreth':'crown', 'sabine-pyreth':'key', 'corran-pyreth':'sword', 'esk-the-ashen':'fire',
    'sultana-leyla-idrani':'key', 'karim-idrani':'crown', 'vizier-omar-haddad':'quill', 'yasmin-idrani':'law',
    'emir-tariq-saffar':'sword', 'zahra-saffar':'bow', 'jalal-saffar':'axe', 'nadia-saffar':'key',
    'master-hassan-mazar':'coin', 'samira-mazar':'law', 'faris-mazar':'ship', 'rashid-kassar':'sword',
    'high-priest-anwar-tahl':'crown', 'amira-tahl':'fire', 'malik-tahl':'sword', 'huda':'leaf',
    'khan-batu-riven':'bow', 'altan-riven':'crown', 'sora-riven':'bow', 'temur-riven':'law',
    'sheikh-yusuf-qadim':'falcon', 'layla-qadim':'falcon', 'idris-qadim':'sword', 'noor-qadim':'grain',
    'elder-maelis-heron':'lantern', 'wren-heron':'leaf', 'coll-heron':'shield', 'old-ambrose':'leaf',
    'grimwald-murk':'fire', 'brina-murk':'ship', 'tench-murk':'axe', 'yarrow-murk':'key',
    'elder-hamm-wade':'coin', 'petra-wade':'grain', 'dace-wade':'ship', 'marl-wade':'shield',
    'elder-rush-sedge':'hammer', 'bulrush-sedge':'hammer', 'kesh-sedge':'shield', 'thatch-sedge':'coin',
    'vipera-adder':'vial', 'sloane-adder':'bow', 'hask-adder':'vial', 'moss-adder':'vial',
    'lantern-keeper-orla':'lantern', 'finn-lantern':'lantern', 'gilly-lantern':'falcon', 'brom-lantern':'sword',
    'admiral-edmund-calloway':'law', 'rosalind-calloway':'quill', 'hugh-calloway':'ship', 'beatrix-calloway':'key',
    'mistress-joan-ashford':'coin', 'lionel-ashford':'grain', 'clem-ashford':'ship', 'percy-gale':'sword',
    'silas-vantor':'coin', 'mara-vantor':'shield', 'dorian-vantor':'sword', 'ottoline-vantor':'quill',
    'admiral-bryce-drake':'sword', 'nell-drake':'ship', 'garrett-drake':'hammer', 'wyn-drake':'axe',
    'agatha-pellam':'lantern', 'tobias-pellam':'law', 'iris-pellam':'falcon', 'ned-pellam':'shield',
    'jack-marlowe':'ship', 'molly-marlowe':'grain', 'davy-marlowe':'sword', 'annie-marlowe':'key',
  };
  const skills={
    law:'Inspiring',shield:'Shieldwall Captain',crown:'Inspiring',sword:'Guard Master',
    key:'Scout',fire:'Siege Engineer',bow:'Bowmaster',axe:'Guard Master',grain:'Quartermaster',
    coin:'Quartermaster',ship:'Pathfinder',quill:'Scout',lantern:'Scout',leaf:'Quartermaster',
    falcon:'Scout',stone:'Shieldwall Captain',hammer:'Siege Engineer',vial:'Scout'
  };
  function cue(l){
    const prop=props[l.id],p=l.personality;
    if(!prop) throw new RangeError('Choose a playable lord');
    let seed=7;
    for(const c of l.wants[0]+' '+l.voice) seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    const line=l.says.reduce((a,b)=>a.length<=b.length?a:b);
    // High honour bows deeper. Bold lords present their emblem faster and higher.
    const bow=p.H*1.4+(l.age>55?2:0);
    const turn=(seed%2?1:-1)*(p.C+seed%31/10);
    const reach=7+p.B*2+(seed>>>8)%9;
    const speed=1650-p.B*115+(seed>>>16)%210;
    const pitch=Math.max(.65,1.18-l.age/185+((seed>>>6)%11)/50);
    const rate=/slow|measured|quiet|careful/.test(l.voice)?.82:/fast|quick|eager/.test(l.voice)?1.06:.94;
    return {prop,line,skill:skills[prop],bow,turn,reach,speed,pitch,rate,seed};
  }
  function bind(game,lord,existing=false){
    const k=game.K;
    if(k.playerLordId&&!existing) return;
    const clan=lore.clans.find(c=>c.id===lord.clan);
    k.playerLordId=lord.id;
    k.playerClanId=clan.id;
    k.playerEmpireId=clan.empire;
    // Only a fresh campaign receives a new commander. Never reset a veteran's XP or orders.
    if(existing) return;
    const first=k.commanders[0];
    const starter=game.Commanders.make([lord.name,'Common',[cue(lord).skill]]);
    starter.army=first.army;
    starter.id=lord.id;
    k.commanders[0]=starter;
    k.hired=k.hired.filter(n=>n!==first.name).concat(lord.name);
  }
  const api={cue,bind};
  if(typeof module!=='undefined') module.exports=api;
  if(typeof window!=='undefined') window.LordCues=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);
