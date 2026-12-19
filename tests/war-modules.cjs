// Source text of the army modules that campaign battles need, for tests that run conquest code in a vm.
const fs=require('fs');
const html=fs.readFileSync('classic.html','utf8');
const a=html.indexOf('const unitStats=Object.freeze({'),b=html.indexOf('});',a)+3;
module.exports=()=>[html.slice(a,b),...['group-battle.js','ai-armies.js','clash.js'].map(f=>fs.readFileSync(f,'utf8'))].join('\n');
