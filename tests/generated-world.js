const T=require('../slice/terrain'),P=require('../slice/places'),R=require('../game/kingdoms');
const E=require('../game/economy'),C=require('../game/commanders'),City=require('../slice/city');
const Sim=require('../sim-core'),Fog=require('../game/fog');
module.exports=function world(seed=7,N=192){
 const w=T.generate(seed,N),ids=Sim.createIds();
 const places=[['castle',45,71],['village',76,61],['hub',25,41],['town',97,38],['village',74,90]]
   .map(([kind,x,y],i)=>P.init({...T.nearestWalkable(w,{x:x*N/128,y:y*N/128}),kind,id:ids.make('place'),owner:i?'neutral':'you'}));
 const home=places[0];
 for(const p of places.slice(1)) T.connect(w,home,p);
 const G=R.generate(w,T,home,places,seed),kingdoms=R.state();
 kingdoms.kingdoms=G.kingdoms;
 R.initRelations(kingdoms);
 places.push(...G.places.map(p=>P.init(p)));
 const army={id:ids.make('army'),owner:'you',x:home.x,y:home.y,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null};
 const armies=[army],K=E.newKingdom(),city=City.create('castle',seed);
 city.id=home.id;
 for(const t of city.tiles) if(t.building)t.level=1;
 K.seed=seed; K.cities.push(city); K.fielded=army.count;
 K.commanders=[C.make(C.POOL[0])]; K.commanders[0].army=army.id; K.hired=[C.POOL[0][0]];
 const S={time:0,speed:1,places,armies,cities:{[home.id]:city},kingdoms,life:require('../game/life').state(),
 scouts:require('../game/scouts').state(),ruins:[],sites:[],nodes:[],coolUntil:0};
 const env={T,w,places,armies,makeId:k=>ids.make(k),time:0,isHeld:()=>false,onEvent:()=>{}};
 for(const k of kingdoms.kingdoms){
  k.gold+=R.INCOME_PER_PLACE*R.heldBy(places,k).length*100; // GUESS funded muster fixture
  R.spawnArmy(k,env,places.find(p=>p.owner===k.id));
 }
 const cmds=Sim.createCommands(()=>K);
 E.install(cmds); C.install(cmds);
 const save=()=>JSON.stringify({v:2,N,savedAt:1000,ids:ids.save(),S,fog:Fog.encode(Fog.create(N)),K:{...K,cities:undefined,cityIds:K.cities.map(c=>c.id)}});
 return {S,K,w,env,home,army,cmds,save};
};
