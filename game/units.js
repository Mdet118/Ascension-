// Standalone unit cards. Multipliers apply to the base engine type.
// All balance multipliers, costs and counter coefficients below are GUESS values.
(function(){
  const profiles={
    spear:['infantry',{defence:1.10,speed:0.95},'Brace against riders. Avoid longbow fire.'],
    knight:['cavalry',{charge:1.22,armour:1.18,speed:0.9,cost:1.32},'Armoured charge. Avoid set spears.'],
    bow:['archers',{range:1.12,defence:0.88},'Thin distant ranks. Screen with foot troops.'],
    axe:['infantry',{attack:1.2,defence:0.88},'Break a line before it can close.'],
    wall:['infantry',{defence:1.2,morale:1.12,speed:0.82,cost:1.12},'Hold narrow ground under pressure.'],
    light:['cavalry',{speed:1.12,armour:0.8,cost:0.92},'Run down exposed archers.'],
    sling:['archers',{range:0.82,ammo:1.24,cost:0.82},'Cheap volleys at shorter range.'],
    ranger:['infantry',{speed:1.15,armour:0.85},'Fast foot troops for flanking.'],
    heavy:['infantry',{armour:1.35,defence:1.12,speed:0.78,cost:1.28},'Shrug off arrows. Slow to turn a flank.'],
    crossbow:['archers',{attack:1.2,ammo:0.85,speed:0.93,cost:1.12},'Heavy volleys. Conserve your bolts.'],
    mounted:['archers',{speed:1.65,range:0.85,defence:0.82,cost:1.26},'Mobile bow fire. Keep clear of chargers.'],
    poison:['archers',{attack:1.15,range:0.92,cost:1.1},'Deadly short volleys from behind spears.'],
    marine:['infantry',{attack:1.08,morale:1.1,cost:1.08},'Steady fighters for close quarters.']
  };
  const rosters={
    aldmere:{knight:'Crown Knights',spear:'River Spearmen',bow:'Keep Bowmen'},
    vellmark:{axe:'Oath Axes',wall:'Shieldwall',bow:'Pine Bows',light:'Snow Riders'},
    highcairn:{bow:'Hill Archers',sling:'Stone Slingers',spear:'Cairn Spears',light:'Hill Riders'},
    thornwood:{bow:'Pact Longbows',ranger:'Wood Rangers',light:'Trail Riders'},
    emberfell:{heavy:'Forge Guard',crossbow:'Iron Crossbows',knight:'Anvil Riders'},
    kharaz:{mounted:'Horse Archers',light:'Light Cavalry',spear:'Caravan Spears'},
    fenmoor:{spear:'Reed Spears',poison:'Poison Archers',light:'Causeway Riders'},
    saltreach:{marine:'Marines',crossbow:'Deck Crossbows',light:'Coast Riders'}
  };
  const units=[];
  for(const [empire,entries] of Object.entries(rosters)) for(const [role,name] of Object.entries(entries)){
    const [base,changes,card]=profiles[role];
    const stats={attack:1,defence:1,speed:1,range:1,morale:1,charge:1,ammo:1,armour:1,cost:1,...changes};
    units.push({id:empire+'-'+role,empire,role,base,name,stats,card});
  }
  // Use instead of the base counter, never stack both.
  const counters={infantry:{cavalry:1.12},cavalry:{archers:1.3},archers:{infantry:1.2}};
  function counter(a,b){
    if(a.role==='spear'&&b.base==='cavalry') return 1.35;
    if(a.base==='archers'&&b.stats.armour>=1.15) return 0.8;
    if(a.base==='archers'&&b.base==='infantry'&&b.stats.speed<1) return 1.3;
    return counters[a.base][b.base]??1;
  }
  const api={units,counters,counter};
  if(typeof window!=='undefined') window.Units=api;
  if(typeof module!=='undefined') module.exports=api;
})();
