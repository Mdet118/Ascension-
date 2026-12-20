(function(Lore,Units,Portraits){
  "use strict";
  const commanders=Lore.lords.filter(l=>/commander/i.test(l.role)).slice(0,12);
  const colours=['#597ab6','#8299ac','#5f9067','#728f42','#b44d38','#d39249','#409278','#3f9aa6'];
  function draw(id,size){
    const u=Units.units.find(x=>x.id===id);
    if(!u||![24,48,96].includes(size)) throw Error('Unknown unit or size');
    const cloth=colours[Lore.empires.findIndex(e=>e.id===u.empire)];
    const mounted=u.base==='cavalry'||u.role==='mounted';
    const weapon={
      axe:'M15 77L23 14M14 9Q5 16 11 28L30 17 27 12Z',
      bow:'M12 19Q40 43 12 72Z M4 44H33',
      crossbow:'M17 72V22M3 42Q18 17 33 42L17 53Z',
      sling:'M18 62L8 21Q17 7 23 20L18 62',
      spear:'M16 90V18L11 20 16 3 21 20H16'
    };
    const shape=weapon[u.role]||(u.base==='archers'?weapon.bow:mounted?weapon.spear:'M20 75L11 23 15 12 21 22 23 74M12 61L29 58');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 100 100"><title>'+u.name+'</title>'+
      '<ellipse cx="52" cy="92" rx="38" ry="5" fill="#130e0b88"/><g stroke="#271e19" stroke-width="2" stroke-linejoin="round">'+
      (mounted?'<path fill="#815035" d="M12 88L18 52Q44 44 66 51L73 25 80 32 90 30 87 38 97 53 87 58 79 51 75 70 86 90H76L63 73H35L29 92H19L23 65Z"/><path fill="#d9ac74" d="M70 46L79 33 64 36 56 58Z"/>':'')+
      '<g transform="'+(mounted?'translate(9 -1) scale(.76)':'translate(0 0)')+'">'+
      '<path fill="#382b26" d="M32 59H68L76 92H58L50 69 44 92H26Z"/>'+
      '<path fill="'+cloth+'" d="M18 80L30 29 48 23 69 31 82 79 50 69Z"/>'+
      '<path fill="#0004" stroke="none" d="M48 26L32 74 70 70 64 33Z"/>'+
      '<path fill="#935d40" d="M39 13H62V29L51 37 39 29Z"/>'+
      '<path fill="#abb6b5" d="M33 21Q50 -9 68 21L53 23 50 30 47 23Z"/>'+
      '<path fill="#fff1c9" stroke="none" d="M38 18Q45 8 51 10L46 18Z"/>'+
      '<path stroke="#d4b272" stroke-width="3" fill="#e3dcc6" d="'+shape+'"/>'+
      '<path fill="#ad8261" d="M11 49L23 45 25 55 15 59Z"/>'+
      (u.base==='archers'?'<path fill="#deb778" d="M32 33L60 70 69 65 38 30Z"/>':
      '<path fill="'+cloth+'" stroke="#e6bd71" stroke-width="3" d="M47 39L66 35 84 40Q85 68 66 78Q48 69 47 39Z"/><path fill="#eed18c" d="M66 41L75 55 66 70 57 55Z"/>')+
      '</g></g></svg>';
  }
  const api={draw,commanders};
  if(typeof window!=="undefined") window.UnitArt=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./lore"):window.Lore, typeof module!=="undefined"?require("./units"):window.Units, typeof module!=="undefined"?require("./portraits"):window.Portraits);
