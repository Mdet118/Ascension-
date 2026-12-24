// Original miniature paintings. No external assets. The id seeds the sitter's features.
(function(lore){
  const wardrobe={
    aldmere:['#274879','crown'],vellmark:['#485967','fur'],highcairn:['#326044','cap'],
    thornwood:['#486033','hood'],emberfell:['#94382b','helm'],kharaz:['#aa6528','turban'],
    fenmoor:['#235348','hood'],saltreach:['#236272','cap']
  };
  const sitters=new Map(lore.lords.concat(lore.freeLeaders).map(l=>[l.id,l]));
  const regions=new Map(lore.clans.concat(lore.freeClans).map(c=>[c.id,c.empire]));
  const bearded=new Set(('roland gareth bastian malden garrick osric ulric aldous orm bjarki sigvald halvard gorm hakon cadoc madoc bran emrys hywel morcant hobb garth silas ewan rowan corvin hadrik ottar varek cassius marek gunnar dorran corran esk omar tariq hassan rashid anwar malik batu temur yusuf ambrose grimwald hamm rush thatch hask edmund percy bryce garrett ned jack hawin orrin cadfael dorn tharn darius corbin').split(' '));
  function features(id){
    const l=sitters.get(id);
    if(!l) throw new RangeError('Unknown lord');
    let seed=7;
    for(const ch of id) seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    const pick=n=>(seed=Math.imul(seed,1664525)+1013904223>>>0)%n;
    const [cloth,regional]=wardrobe[regions.get(l.clan)||'aldmere'];
    let hat=regional;
    if(!l.isHead&&regional==='crown') hat='cap';
    if(/commander|champion|sworn sword/i.test(l.role)&&regional!=='turban') hat='helm';
    if(/healer|keeper/i.test(l.role)&&!l.isHead) hat='hood';
    const skin=['#e1a47a','#c48155','#edbd94','#a56749','#d99164','#935740'][pick(6)];
    const hair=l.age>=60?'#d5c8ae':l.age>=50?'#928172':['#302321','#643d29','#a6572b','#523425','#bc884a'][pick(5)];
    return {cloth,hat,skin,hair,age:l.age,beard:l.age>=26&&!['ylva-gorm','angharad-morcant','tangwen-morcant'].includes(id)&&id.split('-').some(t=>bearded.has(t)),
      stern:l.personality.M<=2,scar:l.personality.B>=4,smile:/warm|kind|friendly|cheer|jok|gentle/i.test(l.voice),
      head:l.isHead,eyes:['#374838','#563722','#39485b'][pick(3)],width:23+pick(7),jaw:10+pick(9),
      chin:87+pick(8),tilt:pick(11)-5,nose:pick(6)+3,fringe:pick(16)+40,brow:pick(4)+49};
  }
  // The painted heads live in look/lords, one small picture each (modelled for this game, tools/art/realtime/bake4.py). Behind them: a warm sky in the
  // colour of the realm, with rays like the ones in old story books.
  const here=typeof document!=='undefined'&&document.currentScript?document.currentScript.src.replace(/portraits\.js.*$/,''):'',rel=typeof window!=='undefined'&&window.__rel||'';
  const sky={aldmere:['#ffe9b8','#8fb4e0'],vellmark:['#eef6fb','#8fa9c4'],highcairn:['#f3f0c4','#8dbb8a'],thornwood:['#eef2b0','#7fa562'],emberfell:['#ffdf9e','#d9774a'],kharaz:['#fff0bd','#e8a95a'],fenmoor:['#d9f2dc','#5fa392'],saltreach:['#e6f8f2','#5fb0bf']};
  function portraitSVG(id,size=128){
    if(!Number.isFinite(size)||size<=0) throw new RangeError('Invalid size');
    const l=sitters.get(id);if(!l) throw new RangeError('Unknown lord');
    const [a,b]=sky[regions.get(l.clan)||'aldmere'],pic=l.pic||id;let rays='';
    for(let i=0;i<9;i++){const t=(-162+i*18)*Math.PI/180,u=t+.13;rays+='<path d="M60 62L'+(60+150*Math.cos(t)).toFixed(1)+' '+(62+150*Math.sin(t)).toFixed(1)+' '+(60+150*Math.cos(u)).toFixed(1)+' '+(62+150*Math.sin(u)).toFixed(1)+'Z" fill="#fffaf0" opacity=".26"/>'}
    return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+l.name+'" width="'+size+'" height="'+size*7/6+'" viewBox="0 0 120 140"><defs><radialGradient id="'+id+'bg" cy="42%" r="78%"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></radialGradient></defs>'+
      '<rect width="120" height="140" fill="url(#'+id+'bg)"/>'+rays+'<g class="sitter"><image class="mouth" href="'+here+'look/lords/'+pic+'.webp'+rel+'" x="0" y="0" width="120" height="140"/></g>'+
      '<rect x="2" y="2" width="116" height="136" rx="5" fill="none" stroke="'+(l.isHead?'#e2a93a':'#8a6a48')+'" stroke-width="'+(l.isHead?3:2)+'"/></svg>';
  }
  // people who are not in the lore (hired commanders) get a face of their own from their name
  const known=id=>sitters.has(id);
  function guest(id,name){
    const key='guest-'+id;
    if(!sitters.has(key)){
      let h=11;for(const c of key) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
      const p=k=>1+(h>>>k)%5,clans=lore.clans.concat(lore.freeClans);
      sitters.set(key,{id:key,name:name||id,clan:clans[h%clans.length].id,role:h%3?'Commander':'Steward',isHead:false,age:24+(h>>>5)%34,voice:h%4?'':'warm',personality:{B:p(2),M:p(6),G:p(9),H:p(12),L:p(15),A:p(18)}});
      const she=/(a|e|y|wyn|wen|ith|een|ild|run|is)$/i.test(String(name||id).trim().split(' ')[0]);sitters.get(key).pic='g'+String(((h>>>8)%20)*2+(she?1:0)).padStart(2,'0');
    }
    return key;
  }
  const api={features,portraitSVG,known,guest,pic:id=>(sitters.get(id)||{}).pic||id,clan:id=>(sitters.get(id)||{}).clan};
  if(typeof window!=='undefined') window.Portraits=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);
