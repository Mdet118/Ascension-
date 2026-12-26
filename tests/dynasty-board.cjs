// Run the select against in-memory fixtures. PostgreSQL permissions and RPC still need staging.
const assert=require('node:assert/strict'),fs=require('node:fs')
if(+process.versions.node.split('.')[0]<22){console.log('Board fixture needs node:sqlite');return}
const db=new (require('node:sqlite').DatabaseSync)(':memory:')
const sql=fs.readFileSync(__dirname+'/../tools/waves/dynasty-board.sql','utf8').split('$$')[1]
.replaceAll('public.','').replace("date_trunc('week',now() at time zone 'utc')::date",'2')
.replaceAll('least(','min(').replaceAll('greatest(','max(').replace(/\bp_(week|board|player|limit)\b/g,':$1')
for(const n of ['waves_scores','waves_scores_full'])db.exec('CREATE TABLE '+n+'(player,week,name,score,nights,castle,noble,at)')
db.exec(`INSERT INTO waves_scores VALUES(1,2,'a',400,3,'','',1),(2,1,'b',900,4,'','',1);
INSERT INTO waves_scores_full VALUES(1,2,'a',400,5,'','',2),(3,2,'c',300,3,'','',1)`)
const get=(board,week=0,limit=50,player=4)=>db.prepare(sql).all({board,week,limit,player}).map(x=>[x.name,x.nights,x.pos])
assert.deepEqual(get('all'),[['b',4,1],['a',5,2],['c',3,3]])
assert.deepEqual(get('all',1),[['a',5,1],['c',3,2]])
assert.deepEqual(get('all',0,1,3),[['b',4,1],['c',3,3]])
assert.deepEqual(get('full'),[['a',5,1],['c',3,2]])
assert.deepEqual(get('fair'),[['b',4,1],['a',3,2]])
console.log('Board fixture passed')
