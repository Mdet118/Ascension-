// Only generates lab files. The lab cannot post tickets or award production currency.
const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const write=(f,s)=>fs.writeFileSync(path.join(__dirname,'lab-'+f),s)
const change=(s,a,b)=>{if(!s.includes(a))throw Error('Missing hook '+a);return s.replace(a,b)}
write('purse.js',change(read('../purse.js'),'ascension-hall','lab-hall'))
write('board.js',change(read('board.js').replaceAll('ascension-waves-','lab-waves-'),'if(local&&!window.WavesOnlineTest)','if(true)'))
let play=read('play.js').replaceAll('ascension-waves-','lab-waves-')
play=change(play,"'Endless Waves'","'Waves · Local lab'")
play=change(play,"const strip=el('div'",`s.append(el('p',{},purse.paid.legend10?'Legendary earned':'Reach night 11. A legendary joins when the run ends.'))
 const strip=el('div'`)
play=change(play,'for(const id of PU.change(p=>PU.friends(p,Bo.sum())))',`
 const legend=PU.change(p=>DynastyRewards.milestone(PU,p,W.night))
 if(legend)s.append(el('p',{},'Legendary joined · '+esc(nameOf(legend))))
 if(window.labRewardedVideo&&!W.fair){
 const accept=DynastyRewards.offer(PU,window.labRewardedVideo,PU.today())
 const bonus=btn('Optional video · 2 seals','b',async()=>{bonus.disabled=true;bonus.textContent=await accept('results',W.fair)?'2 seals earned':'Reward unavailable'})
 s.append(bonus)
 }
 for(const id of PU.change(p=>PU.friends(p,Bo.sum())))`)
write('play.js',play)
let html=read('index.html').replace(/<script src="\.\.\/cloud\.js[^"]*"><\/script>/g,'')
for(const f of ['../purse','board','play'])html=change(html,'src="'+f+'.js','src="lab-'+path.basename(f)+'.js')
write('index.html',change(html,'<script src="lab-play','<script src="dynasty-admob.js"></script><script src="dynasty-rewards.js"></script><script src="lab-play'))
