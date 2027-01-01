const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const d0=fs.readFileSync(path.join(__dirname,'../docs/redesign/store/privacy.md'),'utf8');
assert.ok(d0.startsWith('# ')&&d0.length>350);
const d1=fs.readFileSync(path.join(__dirname,'../docs/redesign/store/terms.md'),'utf8');
assert.ok(d1.startsWith('# ')&&d1.length>350);
for(const draft of [d0,d1]){
 assert.match(draft,/owner review/);
 assert.match(draft,/Not legal advice/);
}
assert.match(d0,/Data safety/);
// the game stores scores, messages and counts online since December 2026: the page may not say that nothing is collected
assert.doesNotMatch(d0,/Data Not Collected|do not receive/i);
for(const w of [/Supabase/,/leaderboard/i,/message/i,/Delete my messages and scores/])assert.match(d0,w);
assert.ok(fs.readFileSync(path.join(__dirname,'../game/support.js'),'utf8').includes('Delete my messages and scores'));

