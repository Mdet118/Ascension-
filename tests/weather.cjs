// the weather only follows the clock: same moment, same weather; it fades in and out, never in the first minutes, snow only in winter, storms only with rain
const ok=require('node:assert/strict'),W=require('../game/weather.js'),fs=require('fs');let n=0,seen={dry:0,rain:0,snow:0,storm:0};
for(let t=0;t<3600*30;t+=3){const p=(t%3600)/3600,a=W.at(t,p),b=W.at(t,p);ok.deepEqual(a,b);ok(a.k>=0&&a.k<=1);seen[a.kind]++;if(a.storm){seen.storm++;ok.equal(a.kind,'rain')}if(a.kind==='snow')ok(p>=.75);if(a.kind==='rain')ok(p<.75);if(t<W.SPELL)ok.equal(a.kind,'dry');n+=6}
for(const k in seen)ok(seen[k]>0,k);ok(seen.dry>seen.rain+seen.snow,'mostly dry');
for(let i=1;i<200;i++)ok(W.at(i*W.SPELL,.3).k<.01,'a spell starts softly');
const S=require('../game/sfx.js');for(const e of ['thunder','drizzle'])ok(S.effects.includes(e));
ok(/'weather',('look\/beasts',)?'storymap'/.test(fs.readFileSync(__dirname+'/../game/lord-entry.js','utf8')),'loaded before the map');
ok(!/S\.(armies|K|time)\s*[+\-]?=/.test(fs.readFileSync(__dirname+'/../game/weather.js','utf8')),'changes no rule');console.log('weather OK',n,seen);
