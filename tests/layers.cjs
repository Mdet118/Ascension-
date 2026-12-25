// Safari on the iPhone paints nothing of a scrolling page that has a picture below it with a negative z-index (the owner saw a kingdom page
// with shields and no words, 25 December 2026). So the start pages keep the picture at 0 and themselves above it.
const fs=require('fs'),assert=require('assert'),css=f=>fs.readFileSync(__dirname+'/../game/'+f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const hall=css('lord-entry.css');
for(const [,sel,body] of hall.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if(/#hall|\.scenery|\.motes/.test(sel)) assert(!/z-index:\s*-/.test(body),'a picture below the scrolling start pages: '+sel.trim());
assert(/#hall>:is\(#landing,#nav,#picker,#lords\)\{[^}]*position:relative;z-index:1/.test(hall),'the start pages have a layer of their own');
assert(/#hub\{[^}]*z-index:2/.test(css('hub.css')),'the hub stays above them');
console.log('PASS layers of the start pages');
