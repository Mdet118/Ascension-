(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const minimum={tap:44,body:16,caption:14};
  const pairs={body:['#F7EDD6','#122929'],accent:['#EDC783','#122929'],button:['#172E2C','#ECC57F']};
  const territories=['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#000000']
    .map((fill,i)=>({fill,pattern:['dots','slash','cross','rings','bars','checks','waves','solid'][i],
      ink:contrast(fill,'#000000')>contrast(fill,'#FFFFFF')?'#000000':'#FFFFFF'}));
  function luminance(hex){
    if(!/^#[a-f0-9]{6}$/i.test(hex)) throw Error('Expected six-digit hex');
    return hex.slice(1).match(/../g).reduce((v,h,i)=>{
      const x=parseInt(h,16)/255;
      return v+[0.2126,0.7152,0.0722][i]*(x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
    },0);
  }
  function contrast(a,b){
    const x=luminance(a),y=luminance(b);
    return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
  }
  function feedback({reduceMotion=false,haptics=false}={}){
    return {cameraShake:!reduceMotion,animate:!reduceMotion,haptics,visibleCue:true};
  }
  const api={minimum,pairs,territories,contrast,feedback};
  if(typeof window!=='undefined') window.A11y=api;
  if(typeof module!=='undefined') module.exports=api;
})();

