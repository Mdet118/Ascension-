// Run from a development checkout, serve the repository root, then visit game/dynasty-lab.html.
const fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8')
const html=read('index.html'),code=read('game.js')
if(!html.includes('src="game.js"')||!code.includes('ascension-redesign-save'))throw Error('Check campaign entry and save namespace')
fs.writeFileSync(path.join(__dirname,'dynasty-lab-game.js'),code.replaceAll('ascension-redesign-save','ascension-dynasty-lab-save'))
fs.writeFileSync(path.join(__dirname,'dynasty-lab.html'),html.replace('// Public launch',`window.ASCENSION_LORD='aveline-merrow';
// Public launch`).replace('src="game.js"','src="dynasty-lab-game.js"').replace('</body>',`
<link rel="stylesheet" href="dynasty-preview.css">
<script src="lore.js"></script><script src="dynasty.js"></script><script src="alliance.js"></script><script src="siege/three.min.js"></script><script src="dynasty-rig.js"></script><script src="dynasty-room.js"></script><script src="dynasty-preview.js"></script></body>`))
