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
    return {cloth,hat,skin,hair,age:l.age,beard:l.age>=26&&id.split('-').some(t=>bearded.has(t)),
      stern:l.personality.M<=2,scar:l.personality.B>=4,smile:/warm|kind|friendly|cheer|jok|gentle/i.test(l.voice),
      head:l.isHead,eyes:['#374838','#563722','#39485b'][pick(3)],width:23+pick(7),jaw:10+pick(9),
      chin:87+pick(8),tilt:pick(11)-5,nose:pick(6)+3,fringe:pick(16)+40,brow:pick(4)+49};
  }
  function portraitSVG(id,size=128){
    if(!Number.isFinite(size)||size<=0) throw new RangeError('Invalid size');
    const f=features(id),{cloth,hair,skin,jaw,chin,width,hat}=f;
    const ink='#271e20',gold='#e8bd68';
    const path=(d,c,opacity=1)=>'<path d="'+d+'" fill="'+c+'" opacity="'+opacity+'"/>';
    const oval=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>';
    const line=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
    const shade=(key,c,b)=>'<linearGradient id="'+id+key+'" x2="95%" y2="35%"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
    const paint=k=>'url(#'+id+k+')';
    const defs=shade('bg','#c59c5e','#40322c')+shade('robe',cloth,'#121b23')+
      shade('skin',skin,'#663828')+shade('metal','#e5d9be','#44515b')+shade('locks',hair,ink);
    const bust=path('M0 140V123Q4 109 38 99L60 93 82 99Q116 109 120 123V140Z',paint('robe'))+
      path('M41 100L44 75H76L79 100 60 119Z',paint('skin'))+
      path('M6 121L43 95 58 118 27 107Z',cloth)+path('M80 96L114 118 91 115 60 138Z',cloth)+
      line('M25 104L60 127 95 104',gold,1.8)+oval(60,125,7,7,gold)+oval(60,125,4,4,cloth);
    const hood=hat==='fur'||hat==='hood';
    let back=oval(60,56,34,42,paint('locks'));
    if(hood) back+=path('M13 109Q8 17 61 7Q111 18 106 109L79 98 41 98Z',paint('robe'))+
      oval(60,57,36,44,hat==='fur'?'#ac8e6f':ink)+oval(60,58,31,40,ink);
    else if(!f.beard) back+=path('M30 43Q14 85 31 106L50 97H76L95 107 88 41Z',paint('locks'));
    const edge=60-width;
    const face=oval(edge,62,5,10,skin)+oval(120-edge,62,5,10,skin)+
      path('M'+edge+' 50Q60 -6 '+(120-edge)+' 50L'+(60+jaw+5)+' 77 '+(60+jaw)+' 85 65 '+chin+'H55L'+(60-jaw)+' 85 '+(55-jaw)+' 77Z',paint('skin'))+
      path('M60 34L60 59 53 69 58 73 55 89 39 75 36 48Z',skin,0.5)+
      path('M64 46L78 43 82 62 69 70Z','#572822',0.23);
    function eye(x,sign){
      const y=f.brow+(f.stern?5:2);
      return path('M'+(x-7)+' 58q7 -6 14 0q-7 4 -14 0','#f3dbc1')+
        oval(x,57,2.8,3,f.eyes)+oval(x,57,1.4,2,ink)+oval(x-1,56,0.8,0.8,'#fff')+
        line('M'+(x-7)+' 57q7 -5 14 0',ink,1.35)+
        line('M'+(x+sign*7)+' '+(y-1)+'l'+(-sign*13)+' '+(f.stern?4:-1),ink,2.7);
    }
    const expression='<g class="gaze">'+eye(48,-1)+eye(72,1)+'</g>'+
      path('M59 56l-'+f.nose+' 15 7 2 5 -2Z','#793e2d',0.68)+line('M60 59L57 69','#ffdbaf',1.15)+
      (f.beard?path('M35 62L47 77 60 73 73 77 85 62 82 83 61 '+(chin+10)+' 38 83Z',paint('locks')):'')+
      '<g class="mouth">'+line('M51 79Q60 '+(f.smile?87:f.stern?75:80)+' 69 79',f.beard?'#ca9271':'#622e25',2)+'</g>'+
      (f.scar?line('M77 45L80 55M81 61L83 69','#e3a287',1.7):'')+
      (f.age>=48?line('M46 46q10 2 20 0M41 62l7 2M73 64l6 -2M51 72l-5 8','#764631',1):'');
    const hats={
      crown:path('M28 22L45 30 60 10 75 30 92 22 87 43Q60 35 33 43Z',gold)+oval(60,30,4,6,cloth),
      cap:path('M26 39Q17 15 60 11Q104 14 90 38L35 45Z',paint('robe'))+line('M29 41Q60 31 90 38',gold,3)+oval(80,30,5,5,gold),
      helm:path('M28 48Q26 11 60 9Q94 11 92 48L65 42 61 62 56 42Z',paint('metal'))+line('M60 11V40M29 44Q60 33 91 44',gold,3),
      turban:oval(60,29,36,21,cloth)+path('M22 25Q60 40 94 16Q102 37 65 47L28 40Z','#e8d5ae')+line('M30 17Q48 34 82 36','#f1deb7',5)+oval(73,35,5,7,gold),
      hood:line('M27 60Q30 16 60 15Q90 16 93 60',cloth,10),
      fur:line('M27 59Q26 17 60 15Q94 17 93 59','#c8af8b',8)
    };
    const locks=path('M31 57Q22 22 62 22Q95 19 89 60L'+f.fringe+' 37Q48 50 31 57Z',paint('locks'));
    return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+sitters.get(id).name+
      '" width="'+size+'" height="'+size*7/6+'" viewBox="0 0 120 140"><defs>'+defs+
      '</defs><rect width="120" height="140" fill="'+paint('bg')+'"/>'+oval(60,64,51,55,'#ffffff10')+bust+
      '<g class="sitter"><g transform="rotate('+f.tilt+' 60 65)">'+back+face+expression+locks+hats[hat]+'</g></g>'+
      '<rect x="3" y="3" width="114" height="134" fill="none" stroke="'+(f.head?gold:'#ffffff50')+'"/></svg>';
  }
  // people who are not in the lore (hired commanders) get a face of their own from their name
  const known=id=>sitters.has(id);
  function guest(id,name){
    const key='guest-'+id;
    if(!sitters.has(key)){
      let h=11;for(const c of key) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
      const p=k=>1+(h>>>k)%5,clans=lore.clans.concat(lore.freeClans);
      sitters.set(key,{id:key,name:name||id,clan:clans[h%clans.length].id,role:h%3?'Commander':'Steward',isHead:false,age:24+(h>>>5)%34,voice:h%4?'':'warm',personality:{B:p(2),M:p(6),G:p(9),H:p(12),L:p(15),A:p(18)}});
      if((h>>>8)%2) bearded.add(id.split('-')[0]);
    }
    return key;
  }
  const api={features,portraitSVG,known,guest};
  if(typeof window!=='undefined') window.Portraits=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);
