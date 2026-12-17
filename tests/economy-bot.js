// A simple player used by tests/economy-bot.py: builds, upgrades and researches greedily and
// reports when it finishes. Runs inside the page, against the real game code.
// Economy bot: plays the real game hour by hour with simple greedy rules.
({days,seed})=>{
 s=fresh(seed||'Bot');TEST_UNLIMITED=false;speed=0;draw();
 realm().last='';
 const log=[],say0=say;
 const hall=hallSite();
 const dist=i=>Math.abs(tileColumn(i)-tileColumn(hall))+Math.abs(tileRow(i)-tileRow(hall));
 const cands=()=>s.tiles.map((t,i)=>i).filter(i=>!s.tiles[i].building&&s.tiles[i].terrain==='grass'&&!battlefieldEdge(i,s.tiles.length,cityWidth)).sort((a,b)=>dist(a)-dist(b));
 const count=n=>s.tiles.filter(t=>t.building===n).length;
 const done=n=>s.tiles.filter(t=>t.building===n&&!t.remaining).length;
 const pending=()=>s.tiles.filter(t=>t.remaining>0).length;
 function build(name){
  const d=defs[name];if(shortage(d.cost))return false;
  placing=true;selected=name;let tries=0;
  for(const i of cands()){
   if(++tries>40)break;
   const b=count(name);place(i,true);
   if(count(name)>b)return true;
  }
  return false;
 }
 // Target counts as the capital grows with its population.
 const target=()=>{
  const pop=s.pop;
  const t={House:Math.ceil((pop+4)/ (4*1.0)),Farm:Math.ceil(pop/9),Lumbermill:Math.ceil(pop/14)+2,Quarry:Math.ceil(pop/16)+2,Mine:Math.ceil(pop/12)+2,'Trade Post':Math.ceil(pop/25),Inn:Math.ceil(pop/40),Warehouse:2+Math.floor(pop/30),Academy:1,Barracks:2+Math.floor(pop/40),Well:Math.ceil((pop*.7-16)/24)+1,Clinic:Math.ceil((pop*.7-16)/30)+1};
  return t;
 };
 const fixed=new Set(['House','Farm','Lumbermill','Quarry','Academy','Mine','Warehouse','Trade Post','Inn','Barracks','Well','Clinic','Road','Wall','Gate','Hall']);
 const once=activeBuildings.filter(n=>!fixed.has(n)&&!['Demolish','Upgrade'].includes(n)&&defs[n]);
 const techs=Object.keys(technologies);
const FILL=false,FILLER=['House','Farm','Lumbermill','House','Quarry','Mine','House','Warehouse','Barracks','Trade Post'];let fillN=0;
 let complete={buildings:null,tech:null,upgrades:null};
 const marks=[];
 for(let h=1;h<=days*24;h++){
  step();
  // research
  if(count('Academy')&&done('Academy')&&!s.research?.active){
   for(const n of techs)if(techQuote(n)){if(startResearch(n))break;else break}
  }
  // build up to a few sites at a time
  let guard=0;
  while(pending()<Math.max(3,builders()+2)&&guard++<6){
   const t=target();let did=false;
   const order=[['House',t.House],['Farm',t.Farm],['Lumbermill',t.Lumbermill],['Quarry',t.Quarry],['Academy',1],['Mine',t.Mine],['Warehouse',t.Warehouse],['Trade Post',t['Trade Post']],['Inn',t.Inn],['Barracks',t.Barracks],['Well',t.Well],['Clinic',t.Clinic]];
   for(const [n,c] of order){if(count(n)<c&&build(n)){did=true;break}}
   if(!did)for(const n of once){if(!count(n)&&build(n)){did=true;break}}
   if(!did&&FILL){
    if(cands().length<8&&cityRows()<maxRows&&!shortage(districtPrice)){expandCapital();did=true}
    else{const f=FILLER[(fillN++)%FILLER.length];if(cands().length&&build(f))did=true}
   }
   if(!did)break;
  }
  // upgrades: cheapest first, whenever affordable, but keep a small reserve for building
  for(let i=0;i<s.tiles.length;i++){
   const c=buildingUpgradeCost(s.tiles[i]);
   if(c&&!shortage(c)&&spend(c))s.tiles[i].level=tier(s.tiles[i])+1;
  }
  const techsDone=techs.every(n=>techLevel(n)>=3);
  const need=Object.keys(target()).concat(once);
  const allBuilt=once.every(n=>done(n)>0)&&['Academy','Mine','Warehouse','Trade Post','Inn','Lumbermill','Quarry'].every(n=>done(n)>0)&&pending()===0;
  const allUp=s.tiles.every(t=>!t.building||!upgradeable.has(t.building)||t.remaining||Object.hasOwn(districtNames,t.building)||tier(t)>=3);
  if(allBuilt&&complete.buildings==null)complete.buildings=h;
  if(allBuilt&&allUp&&complete.upgrades==null)complete.upgrades=h;
  if(techsDone&&complete.tech==null)complete.tech=h;
  if(h%120===0)marks.push({day:h/24,pop:s.pop,house:housing(),buildings:s.tiles.filter(t=>t.building).length,pending:pending(),r:Object.fromEntries(Object.entries(s.r).map(([k,v])=>[k,Math.round(v)])),net:Object.fromEntries(Object.entries(economy().net).map(([k,v])=>[k,+v.toFixed(1)])),techs:techs.map(n=>techLevel(n)).join(''),army:realm().army,rows:cityRows(),free:cands().length});
  if(complete.tech!=null&&complete.upgrades!=null)break;
 }
 const why={};for(const n of once.concat(['House','Farm'])){if(!count(n)){placing=true;selected=n;const before=count(n);let msg='';for(const i of cands().slice(0,12)){place(i,true);msg=$('status').textContent;if(count(n)>before)break}why[n]=count(n)>before?'built':msg.slice(0,70)}}
 const stuck=s.tiles.map((t,i)=>[t,i]).filter(([t])=>t.building&&upgradeable.has(t.building)&&!Object.hasOwn(districtNames,t.building)&&!t.remaining&&tier(t)<3).map(([t])=>t.building+tier(t)+JSON.stringify(buildingUpgradeCost(t)));
 return JSON.stringify({stuck,why,complete,marks,tiles:s.tiles.filter(t=>t.building).length,types:[...new Set(s.tiles.map(t=>t.building).filter(Boolean))].length});
}
