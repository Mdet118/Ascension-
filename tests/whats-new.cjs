// The list of updates: in order, readable, and never "new" for a player who has just begun.
const A=require('node:assert/strict'),W=require('../game/whats-new');
W.NEWS.forEach((e,i)=>{A.equal(e.n,W.NEWS.length-i,'numbers go down one by one');A.match(e.day,/^\d{4}-\d\d-\d\d$/);A(!i||e.day<=W.NEWS[i-1].day,'newest first');A(e.icon&&e.title&&e.title.length<=40);A(e.lines.length>=1&&e.lines.length<=6);for(const l of e.lines)A(l.length<=120&&/[.]$/.test(l),l)});
const a={};W.begin(a,0);A.equal(W.unseen(a),0);const b={};W.begin(b,5000);A.equal(W.unseen(b),2);W.see(b);A.equal(W.unseen(b),0);W.begin(b,0);A.equal(b.newsSeen,W.latest);
A.equal(W.unseen({newsSeen:W.latest-1}),1);A.equal(W.date('2026-12-24'),'December 24, 2026');console.log('what is new: OK');
