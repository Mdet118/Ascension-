const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs');
const [R,L,E,Sc]=['kingdoms','life','economy','scouts'].map(name=>{
 const path=require.resolve('../game/'+name);
 assert.doesNotMatch(fs.readFileSync(path,'utf8'),/Math\.random|Date\.now/);
 return require(path);
});
function replay(seed){
 const {S,K,cmds,army,env,save}=require('./generated-world.js')(seed);
 Object.assign(env,{seed,base:.9,hostile:a=>a.owner==='foe',attackYou:()=>null});
 const sums=[];
 for(let tick=1;tick<=240;tick++){
  if(tick===1) assert.ok(Sc.launch(S.scouts,army,S.places[1],env).ok);
  if(tick===20) assert.ok(cmds.dispatch({type:'setTax',value:.25}).ok);
  env.time=S.time=tick*.25;
  K.fielded=army.count;
  Sc.tick(S.scouts,env,.25);
  E.tick(K,.25);
  L.tick(env,S.life,.25,false);
  R.tick(env,S.kingdoms,.25,false);
  for(const a of S.armies) if(a.path&&a.prog&&!a.prog.done){
    const pos=env.T.advance(env.w,a.path,a.prog,.25,.9*(a.speed||1));
    a.x=pos.x;a.y=pos.y;
    assert.ok(Number.isFinite(a.x+a.y));
  }
  if(tick%40===0) sums.push(crypto.createHash('sha256').update(save()).digest('hex'));
 }
 assert.ok(S.life.n>0);
 return sums;
}
const first=replay(7);
assert.deepEqual(first,replay(7));
assert.notDeepEqual(first,replay(11));
console.log('Replay checkpoints',first);
