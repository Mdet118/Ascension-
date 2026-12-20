(function(){
  "use strict";
  const kinds=[
   ['Wolf','medium','#95aabc','M2 8L8 12 15 10 16 4 19 8 21 6 21 10 24 12 19 14 18 21 16 21 14 15 9 16 6 21 4 21 6 14Z',20,10],
   ['Bear','large','#a27955','M2 19Q0 7 10 6L14 5 16 7Q18 2 20 7L20 10 23 12 22 15 18 15 17 21H13L12 16H9L7 21H3Z',18,10],
   ['Stone troll','huge','#898f83','M1 17L3 7 8 6 9 2H15L16 6 21 7 23 17 19 18 16 12 18 22H13L12 17 10 22H5L8 12 5 18Z',13,5],
   ['Bog creature','medium','#6aa778','M1 21Q8 19 4 12L1 6 8 10 6 2 12 7 18 2 16 10 23 6 20 14Q16 19 23 21L15 20 12 23 8 20Z',14,11],
   ['Scorpion','small','#d58a46','M3 18L1 13 6 15 10 12 14 14Q23 3 11 5L13 9 6 6Q8 0 17 2Q26 5 18 16L23 15 20 21 14 18 10 21 7 18Z',10,15],
   ['Boar','medium','#bc7b57','M2 13L5 8 4 5 10 6 14 4 17 8 20 7 19 11 22 13 23 10 23 16 18 17 17 21H14L13 17 8 16 6 21H4Z',18,12],
   ['Drake','huge','#ca6044','M1 20L7 14 2 3 11 6 14 13 18 4 22 2 20 7 24 9 18 10 16 17 20 21H15L12 18 9 22H6L8 17Z',20,7],
   ['Wyrm','large','#729eaa','M2 20Q2 11 12 14Q21 17 14 10L10 11 7 8 11 6 10 2 15 4 19 2 18 7Q28 19 14 21L8 18 5 22Z',13,7]
  ];
  function draw(index,size){
    if(!kinds[index]||![24,48,96].includes(size)) throw Error('Invalid specimen');
    const [name,,colour,path,x,y]=kinds[index];
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><title>'+name+'</title>'+
      '<ellipse cx="12" cy="21" rx="10" ry="1.5" fill="#100e0b77"/>'+
      '<path d="'+path+'" stroke="#231c16" stroke-linejoin="round" stroke-width=".7" fill="'+colour+'"/>'+
      '<path d="M6 13L11 9 14 14 11 12Z" fill="#fff2bd66"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="1.1" stroke="#482415" stroke-width=".5" fill="#ffdc76"/></svg>';
  }
  const api={kinds,draw};
  if(typeof window!=="undefined") window.MonsterArt=api;
  if(typeof module!=="undefined") module.exports=api;
})();
