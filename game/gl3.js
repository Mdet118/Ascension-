// The one 3D picture shared by the town (town3d.js) and the world map (world3d.js). iPhones close pages that hold too many of them,
// so there is a single canvas and renderer; it is handed back while a 3D battle runs and made again afterwards.
(function(root){
'use strict';
let gl=null,cv=null,loading=false,losses=0,sharp=1,slow=0,seen=0,shown=performance.now();try{sharp=Math.max(.55,Math.min(1,(+localStorage.getItem('ascension-sharp')||1)+.07))}catch(e){}
// a phone takes the picture back while another app is open. That is not a weak phone, so it does not count as a loss
addEventListener('visibilitychange',()=>{shown=document.hidden?Infinity:performance.now()},true);
const wait=[],off=[];
function load(cb){if(root.THREE)return cb(true);wait.push(cb);if(loading)return;loading=true;const s=document.createElement('script'),end=ok=>{loading=false;for(const f of wait.splice(0))f(ok)};s.src='siege/three.min.js';s.onload=()=>end(true);s.onerror=()=>end(false);document.head.append(s)}
function open(){if(gl)return gl;const T=root.THREE;cv=document.createElement('canvas');cv.id='town3d';cv.style.display='none';document.getElementById('wrap').prepend(cv);
  try{gl=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:'high-performance'})}catch(e){cv.remove();cv=null;throw e}
  const mine=cv;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(gl&&cv===mine){if(performance.now()-shown>4000)losses++;close(true)}});gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.ACESFilmicToneMapping;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false;gl.debug.checkShaderErrors=!!root.__shaderCheck;return gl}
function close(lost){if(!gl)return;const g=gl,c=cv;gl=cv=null;for(const f of off)f(!!lost);g.dispose();if(!lost)g.forceContextLoss();c.remove()}
function size(){const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1.9e6/(w*h)))*Math.min(sharp,root.Ease&&root.Ease.light?.68:1);if(cv.width!==Math.floor(w*r)||cv.height!==Math.floor(h*r)){gl.setPixelRatio(r);gl.setSize(w,h,false)}return w/h}
// a phone that cannot keep up gets a slightly softer picture instead of a slow one (never below 55% sharpness), and the next visit starts with what worked
// It looks at the last second or so. If a softer picture does not make it faster (low power mode holds every game at 30), the sharpness comes back and it waits a minute
let trial=null,rest=0;function pace(now){const d=now-seen;seen=now;if(d>4&&d<250)slow=slow*.97+d*.03;if(trial&&now-trial.at>1800){if(slow>trial.was*.92){sharp=trial.from;rest=now+60000}else try{localStorage.setItem('ascension-sharp',sharp)}catch(e){}trial=null;return}if(!trial&&now>rest&&slow>21&&sharp>.56){trial={from:sharp,was:slow,at:now};sharp=Math.max(.55,sharp-.15);slow=slow*.5+10}}
root.GL3={pace,get sharp(){return sharp},load,open,close,size,onClose:f=>off.push(f),show(){if(cv&&cv.style.display!=='block')cv.style.display='block'},hide(){if(cv&&cv.style.display!=='none')cv.style.display='none'},get gl(){return gl},get losses(){return losses}};
})(window);
