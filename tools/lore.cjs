// Run node tools/lore.cjs after editing the numbered master files.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'docs/lore');
const books = fs.readdirSync(dir).filter(f => /^0\d-.*\.md$/.test(f)).sort();
const docs = books.map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
const slug = s => s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
function tables(doc) {
  return doc.match(/(?:^\|.*\|\n?)+/gm).map(t => t.trim().split('\n').slice(2)
    .map(row => row.slice(1,-1).split('|').map(s => s.trim())));
}
const [,realms,events,,families] = tables(docs[0]);
const timeline = events.map(([year,event]) => ({year,event}));
const attributeFamilies = families.map(([name,strength,flaw]) => ({name,strength,flaw}));
const [groups,chiefs,bands,profiles] = tables(docs[9]);
const freeClans = groups.map(([name,region,holds,banner,strength,recruitment,story]) =>
  ({id:slug(name),name,empire:slug(region),holds:holds.split(', ').map(s=>slug(s.split(' (')[0])),banner,strength,recruitment,story}));
const bandits = bands.map(([name,where,holds,leader]) => ({id:slug(name),name,where,holds,leader}));
const places=[], clans=[], lords=[], freeLeaders=[];
function people(out, roster, details, affiliations) {
  for (const [name,group,role,trait,story] of roster) {
    const [,years,code,goals,ties,voice,quotes] = details.find(r=>r[0]===name);
    const id=slug(name.replace(/^(Lady|Lord|Sir|Captain|Prince|Princess|Commander|Speaker|Keeper|Brother|Sister) /,''));
    const personality=Object.fromEntries(code.split(' ').map(s=>[s[0],Number(s.slice(1))]));
    const clan=affiliations.find(c=>c.name.includes(group)).id;
    out.push({id,name,clan,role,trait,story,age:Number(years),personality,wants:goals.split('; '),
      ties,bonds:[],voice,says:quotes.split(' / ').map(s=>s.replace(/[“”]/g,'')),isHead:role.startsWith('Head')});
  }
}
people(freeLeaders,chiefs,profiles,freeClans);
// The seventeenth independent profile is a bandit, never a recruitable clan.
people(freeLeaders,[[profiles.at(-1)[0],bands[0][0],'Head','Deserter',bands[0][3]]],profiles,bandits);
const empires=realms.map(([name,peopleText,government,fightingStyle,banner,motto],i)=>{
  const doc=docs[i+1], id=books[i+1].slice(3,-3);
  const section=key=>doc.split('**'+key+'**')[1].split('\n')[0].trim();
  const [sites,houses,roster,details]=tables(doc);
  const local=houses.map(([name,banner,seat,style,strength,flaw,story])=>
    ({id:slug(name),name,empire:id,banner,seat:slug(seat.split(' (')[0]),style,strength,flaw,story}));
  clans.push(...local);
  people(lords,roster,details,local);
  const villages=doc.match(/Villages: ([^.]+)/)[1].split(', ');
  const ruins=doc.match(/Ruins: ([^,]+)/)?.[1].split(' and ') || [];
  for(const [name,type,tenure] of [...sites,...villages.map(v=>[v,'Village','']),...ruins.map(v=>[v,'Ruin',''])]){
    const placeId=name==='Aldmere'?'aldmere-city':slug(name);
    const kind=type.split(' ')[0].toLowerCase();
    places.push({id:placeId,name,empire:id,kind,tenure,capital:type.includes('capital')});
  }
  return {id,name,zone:['centre','N','NE','E','SE','S','SW','W'][i],people:peopleText,government,
    fightingStyle,banner,motto,history:section('History.'),howItBroke:section('How it broke.'),reunitedWhen:section('Reunited when')};
});
for(const c of clans) if(c.seat==='aldmere') c.seat='aldmere-city';
for(const p of places){
  const group=freeClans.find(c=>c.holds.includes(p.id)) || bandits.find(b=>b.holds.startsWith(p.name+' ')) ||
    clans.find(c=>p.tenure.includes(c.name) || (p.kind==='village' && p.id===c.seat));
  p.holder=group?.id ?? null; // Unspecified villages and buried ruins have no named holder.
  if(p.id==='aldmere-city') p.holders=['house-merrow','house-greyhall','house-lisle'];
}
const all=[...lords,...freeLeaders];
function kind(text){
  if(/Killed Lord|scorns Bjarki|wants .* out of the forest|driven from|drove .*Ravenhost|lost men|crossed blades|ra[i]d her walls/i.test(text)) return 'enemy';
  if(/nursed the last|her father’s last|rides with .* against|lives to Sister|sent by Esk|sister-in-arms/.test(text)) return 'friend';
  if(/^(brother of|son of|daughter of|child of)|’s (son|daughter|sister|nephew)\b/i.test(text)) return 'family';
  if(/old foe|sworn foe|blood enemy|has sworn to|oathbreaker|hanged|apostate/i.test(text)) return 'enemy';
  if(/owes his father|sneers|at odds|jealous|argues|rivalry|resents|spars|contempt|grudges|apostate|distrust|trusts .* little/i.test(text)) return 'rival';
  if(/\b(child|youngest|son|daughter|father|mother|sister|brother|cousin|nephew|niece|uncle|aunt|grand\w+|wife|husband|widow|kin|twin)\b/i.test(text.replace(/Mire Mother|like a younger brother|sister-in-arms|shield-brother|Sister Huda|Brother Cadfael|Sister Morwen|Old Mother Sloe/g,''))) return 'family';
  if(/kill|hat(es|ed)|hunt|enemy|sworn against|despis|blood feud|burned|venge|murder|hang|raids|shot|oath-breaker/i.test(text)) return 'enemy';
  if(/rival|wary|distrust|suspect|scorn|fear|oppos|quarrel|resent|envy|envies|blame|compete|mock|against|doubt|dislike|refus|cheat|owes|spies/i.test(text)) return 'rival';
  return 'friend';
}
// Keep the complete prose, including historical figures without playable IDs.
const aliases=all.map(other=>{
  const short=other.name.replace(/^(Lord Admiral|Lady|Lord|Sir|Captain|Prince|Princess|Commander|Speaker|Keeper|Master|Mistress|Mother|Admiral|Emir|Elder|Sultana|Sheikh|High Priest|Vizier|Khan|Wise) /,'');
  const first=short.split(' ')[0];
  return {other,short,first};
});
for(const person of all){
  for(const text of person.ties.split('; ')){
    for(const {other,short,first} of aliases){
      if(other===person) continue;
      // Bare given names occur within families, especially in Saltreach.
      const local=other.clan===person.clan && !['Brother','Old','Sister'].includes(first);
      const match=new RegExp('\\b'+short+'\\b').test(text) ||
        (local && new RegExp('\\b'+first+'\\b(?! [A-Z])').test(text));
      if(match) {
        const relation=kind(text);
        person.bonds.push({lord:other.id,kind:relation,text});
      }
    }
  }
}
// Family is a fact in either direction. Opinions and secrets stay directional.
// Backlinks point at the author of the original text, never at a fabricated opinion.
const byId=new Map(all.map(p=>[p.id,p]));
for(const p of all) p.mentionedBy=[];
for(const p of all) for(const b of p.bonds){
  if(b.source) continue;
  const target=byId.get(b.lord);
  if(!target.mentionedBy.includes(p.id)) target.mentionedBy.push(p.id);
  if(b.kind==='family' && !target.bonds.some(r=>r.lord===p.id && r.kind==='family'))
    target.bonds.push({lord:p.id,kind:'family',source:p.id,text:p.name+' — '+b.text});
}
// Resolve by canonical name so moving an entry never changes its owner.
const biographies=fs.readFileSync(path.join(dir,'biographies.md'),'utf8').split(/^## /m).slice(1);
const heads=new Map(all.filter(p=>p.isHead&&!bandits.some(b=>b.id===p.clan)).map(p=>[p.name,p]));
for(const section of biographies){
  const [name,...paragraphs]=section.trim().split(/\r?\n\r?\n/);
  const person=heads.get(name);
  if(!person||person.biography) throw new Error('Unknown or duplicate biography: '+name);
  person.biography=paragraphs.join('\n\n');
}
for(const p of heads.values()) if(!p.biography) throw new Error('Missing biography: '+p.name);
const data={empires,places,clans,lords,freeClans,freeLeaders,bandits,attributeFamilies,timeline};
const output='// Generated by tools/lore.cjs from docs/lore. Edit the masters and regenerate.\n(function(){\nconst lore = {\n'+
  Object.entries(data).map(([key,rows])=>'  '+key+': [\n    '+rows.map(r=>JSON.stringify(r)).join(',\n    ')+'\n  ]').join(',\n')+
  '\n};\nif(typeof window!=="undefined") window.Lore=lore;\nif(typeof module!=="undefined") module.exports=lore;\n})();\n';
if(require.main===module) fs.writeFileSync(path.join(root,'game/lore.js'),output);
module.exports=output;
