// Branches are campaign possibilities, never master-lore assertions.
// Each investigation visits four steps of a six-node graph, then an ending.
(function(){
  function chain(id,title,lords,origin,site,opening,left,right,decision,endA,endB){
    const step=(id,trigger,clue,choices)=>({id,trigger,clue,choices});
    const choice=(text,next)=>({text,next});
    return {id,title,lords,start:'rumour',steps:[
      step('rumour',{when:'talk',lord:lords[0]},opening,[choice('Investigate the report','call')]),
      step('call',{when:'visit',place:origin},'Witnesses and traces offer different leads.',[choice('Hear '+left[0],'witness'),choice('Search '+right[0],'trace')]),
      step('witness',{when:'talk',lord:lords[1]},left[1],[choice(left[2],'hearing')]),
      step('trace',{when:'scout',place:site},right[1],[choice(right[2],'field')]),
      step('hearing',{when:'talk',lord:lords[0]},decision,[choice(endA[0],'accord'),choice(endB[0],'reckoning')]),
      step('field',{when:'visit',place:site},decision,[choice(endB[0],'reckoning'),choice(endA[0],'accord')])
    ],endings:[
      {id:'accord',text:endA[1],rewards:{influence:12,opinion:8}}, // GUESS with first named lord
      {id:'reckoning',text:endB[1],rewards:{renown:18,opinion:-4}} // GUESS
    ]};
  }
  // The first decision and the verdict are distinct playable steps.
  const chains=[
    chain('varnholt','Ashes of Varnholt',['ulric-varn','sigrun-varn','corbin-blackfeather'],'kingsward','varnholt',
      'A charred hinge arrives at Kingsward wrapped in a strip of red wool.',
      ['Sigrun Varn','The hinge belongs to the postern. Her brother barred it from within.','Bring the watch list to Ulric'],
      ['the postern','Fresh cart ruts lead to a breach beneath the old stair.','Mark the breach'],
      'Blackfeather holds the hall. Families shelter in the undercroft.',
      ['Lead the families out','The breach becomes an escape road. Varn gains guides for a later siege.'],
      ['Challenge Blackfeather','A sortie empties the yard. Sigrun takes back her brother’s banner.']),
    chain('cup','The last cup',['sultana-leyla-idrani','vizier-omar-haddad','nadia-saffar','karim-idrani'],'zahrabad','qasir',
      'Rahim’s cup has two stamps beneath the foot. Only one appears on the palace roll.',
      ['the Vizier','The kitchen list was recopied on the night of the feast.','Request the original'],
      ['the silversmiths’ stalls','A receipt for a twin cup bears a caravan mark.','Follow the payment'],
      'One sealed deposition can be opened before the others are destroyed.',
      ['Open the kitchen testimony','In this telling a palace servant poisoned the rim to settle a private debt. The houses lose their pretext for war.'],
      ['Open the merchant testimony','In this telling a caravan agent switched the cup for a patron whose seal was cut away. Karim pursues the buyer.']),
    chain('mist','A light beneath the reeds',['wren-heron','coll-heron','elder-maelis-heron','old-mother-sloe'],'stillwater','reedholm',
      'A lamp from Ysmay’s walkway drifts back upstream.',
      ['Coll Heron','He remembers a second light answering from the fog.','Ask Wren about the signal'],
      ['the ferry landing','Reeds tied under a skiff hold a healer’s satchel.','Follow the skiff'],
      'Two channels divide. The ebb will erase one trail.',
      ['Follow the lamp','Ysmay is found alive tending an isolated sick camp. She sends Wren home with her blessing.'],
      ['Follow the satchel','The ferrymen show where Ysmay drowned saving their children. The elders receive her last message.']),
    chain('host','The silent horn',['asta-hrafn','leif-hrafn','ingrid-hrafn'],'hrimhold','frostgate',
      'A trader carries a horn bound in the lost host’s colours.',
      ['Leif Hrafn','A notch in the mouthpiece matches the one Leif cut as a boy.','Ask Asta for the muster roll'],
      ['the southern trail','A row of shields marks two trails beyond the pass.','Track the last shield'],
      'The thaw leaves time for one expedition before the pass floods.',
      ['Search the high camp','Ragnvald lives among the stranded survivors. Asta summons the Moot to hear him.'],
      ['Excavate the cairn','The High Jarl’s remains and signet lie beneath the stones. The Moot can choose again.']),
    chain('stones','The tenth carving',['rhonwen-dunmaer','elin-brannagh','cadfael-the-hollow','morwen'],'nine-barrows','dun-eilis',
      'A tenth mark has appeared beside the nine sacred stones.',
      ['Elin Brannagh','She saw Morwen’s riders carrying stone dust in sacks.','Lay the dust before the Keeper'],
      ['the hill fort','A fresh chisel fits the grooves of the new mark.','Take a rubbing'],
      'The carving calls for blood at sunrise. The Brothers gather.',
      ['Expose the new work','The Keeper dates the cuts. Doubters leave the cult and bring the captives home.'],
      ['Ambush the escort','Elin breaks the escort and frees its prisoners. The faithful call the skirmish a sign.']),
    chain('crown','Iron without a king',['aurel-pyreth','sabine-pyreth','master-hadrik-kaldar'],'kingsash','forgehold',
      'A mould for the old Ember crown survives under a forge floor.',
      ['Sabine Pyreth','A family tally names the last king’s smith.','Put the tally to Aurel'],
      ['the forge archive','An anvil bears the same stamp as the royal mould.','Call the smiths'],
      'The clans will witness one casting before the iron cools.',
      ['Cast a council seal','Aurel lends his claim to the new Council in return for a hearing.'],
      ['Cast the crown','The royal party gains a visible standard. The iron masters demand a vote.']),
    chain('debt','A fleet’s wages',['morra-vane','rosalind-calloway','admiral-edmund-calloway','silver-tom'],'port-argent','tidewatch',
      'A salt-stained payroll lists crews that the Council denies hiring.',
      ['Rosalind Calloway','The ledger has a torn leaf just before the final payment.','Show Morra the gap'],
      ['the harbour stores','Tally sticks in a powder chest match the missing sum.','Bring the sticks to the quay'],
      'The crews want wages. The Council fears admitting the debt.',
      ['Broker repayment','The crews receive a first instalment. Morra grants safe passage while talks last.'],
      ['Read the ledger aloud','The unpaid crews acclaim Morra. The Council must defend its books in public.'])
  ];
  const api={chains};
  if(typeof window!=='undefined') window.Quests=api;
  if(typeof module!=='undefined') module.exports=api;
})();
