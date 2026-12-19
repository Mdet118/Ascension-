(function(){
  function scan(source){
    return source.split('\n').flatMap((line,i)=>[...line.matchAll(/(['"\x60])([^'"\x60\n]{3,}?)\1/g)]
      .filter(m=>/[A-Za-z]{2} [A-Za-z]|^[A-Z][a-z]+$/.test(m[2]))
      .map(m=>({line:i+1,text:m[2]})));
  }
  if(typeof window!=='undefined') window.Hardcoded={scan};
  if(typeof module!=='undefined'){
    module.exports={scan};
    if(require.main===module){
      const fs=require('fs'),path=require('path');
      for(const dir of ['game','slice']){
        const root=path.join(__dirname,'..',dir);
        for(const name of fs.readdirSync(root).sort().filter(n=>n.endsWith('.js')&&n!=='i18n.js'))
          for(const hit of scan(fs.readFileSync(path.join(root,name),'utf8')))
            console.log(dir+'/'+name+':'+hit.line,hit.text);
      }
    }
  }
})();

