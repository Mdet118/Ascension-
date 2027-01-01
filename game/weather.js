// Weather over the 3D map: rain in spring and autumn, now and then a storm with lightning, snow in winter. Only to look at and to hear: it changes no rule.
// The same moment of a game always has the same weather, so nothing needs to be saved. storymap.js draws it last, straight on the screen.
(function(root){
'use strict';
// GUESS: a spell lasts SPELL seconds of the game, with FADE seconds to come and go; how often it rains by season, and how many rains are storms
const SPELL=150,FADE=14,WET={spring:.26,summer:.10,autumn:.32,winter:.42},STORM=.35,SEASONS=['spring','summer','autumn','winter'];
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
// time: seconds of the game; part: how far the year is, 0 to 1. The first spell of a campaign is always dry
function at(time,part,seed=7){const n=Math.floor(time/SPELL),t=time-n*SPELL,s=SEASONS[Math.min(3,Math.floor(part*4))];if(!(time>=SPELL)||hash(n+seed*31,5)>=WET[s])return{kind:'dry',k:0,storm:false};const k=Math.max(0,Math.min(1,t/FADE,(SPELL-t)/FADE));return{kind:s==='winter'?'snow':'rain',k,storm:s!=='winter'&&hash(n+seed*31,9)<STORM}}
let force=null;
// ---- the picture: streaks and flakes that fall across the screen, a grey veil, and the light of a bolt
function layer(scene,hear){const T=root.THREE,N=320,g=new T.InstancedBufferGeometry(),q=new Float32Array(N*4);for(let i=0;i<N;i++)q.set([hash(i,1),hash(i,2),hash(i,3),hash(i,4)],i*4);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('q',new T.InstancedBufferAttribute(q,4));
 const U={t:{value:0},k:{value:0},snow:{value:0},wide:{value:1},move:{value:new T.Vector2()},night:{value:0}},on={transparent:true,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide};
 const drops=new T.Mesh(g,new T.ShaderMaterial({...on,uniforms:U,vertexShader:`attribute vec4 q;uniform float t,k,snow,wide;uniform vec2 move;varying float a;varying vec2 u;void main(){u=vec2(position.x,position.y*2.-1.);float near=.45+.55*q.z,v=mix(2.6,.22,snow)*near;vec2 p=vec2(fract(q.x+move.x*near-t*v*mix(.10,.0,snow)+snow*.03*sin(t*.9+q.w*40.)),fract(q.y+move.y*near-t*v+q.w));p=p*2.4-1.2;
  vec2 s=mix(vec2(.0036,.13),vec2(.013,.026),snow)*near;vec2 o=vec2(position.x*s.x,(position.y-.5)*s.y);if(snow<.5)o.x+=(position.y-.5)*s.y*.10;else o=vec2(position.x,(position.y*2.-1.)*wide)*s.x;o.x/=max(wide,.6)*.75;a=near*step(q.w,k)*mix(.62,.95,snow);gl_Position=vec4(p+o,0.,1.);}`,
  fragmentShader:'uniform float snow,night;varying float a;varying vec2 u;void main(){float s=mix(1.-u.y*u.y,smoothstep(1.,.35,length(u)),snow);gl_FragColor=vec4(mix(vec3(.90,.95,1.),vec3(.62,.72,.92),night*(1.-snow)),a*s);}'}));drops.frustumCulled=false;drops.renderOrder=91;
 const V={c:{value:new T.Vector4()}},veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...on,uniforms:V,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec4 c;void main(){gl_FragColor=c;}'}));veil.frustumCulled=false;veil.renderOrder=90;scene.add(veil,drops);
 let k=0,snow=0,dark=.2,bolt=0,next=0,sound=0,last=null;const calm=()=>root.matchMedia&&root.matchMedia('(prefers-reduced-motion:reduce)').matches,play=(n,v)=>{if(hear)return hear(n,v);try{root.SFX&&root.SFX.play(n,Math.random()*1e6|0,v)}catch(e){}};
 // view: the spot looked at and how far away; aspect: height of the screen by its width
 function frame(o,now,dt,view,aspect){const w=force||o.now||at(o.time||0,o.part||0),plain=o.plain;k+=((plain?0:w.k)-k)*Math.min(1,dt*(force?8:1.5));if(w.kind!=='dry')snow=w.kind==='snow'?1:0;if(last&&Math.hypot(view.x-last.x,view.z-last.z)<view.d*.5){U.move.value.x=(U.move.value.x-(view.x-last.x)/(view.d*1.6))%1;U.move.value.y=(U.move.value.y+(view.z-last.z)/(view.d*1.6))%1}last={x:view.x,z:view.z};
  drops.visible=k>.01;veil.visible=k>.01||bolt>0;if(!veil.visible)return;U.t.value=now/1000%600;U.k.value=k;U.snow.value=snow;U.wide.value=1/aspect;U.night.value=o.night||0;
  if(w.storm&&k>.6&&now>next){if(next){bolt=1;const far=.3+Math.random()*.7;setTimeout(()=>play('thunder',far),350+(1-far)*2200)}next=now+9000+Math.random()*16000}
  bolt=Math.max(0,bolt-dt*2.2);if(!snow&&k>.3&&now>sound){sound=now+420;play('drizzle',.16*k*(view.d<60?1:.5))}
  let f=calm()?0:Math.max(0,Math.sin(bolt*9))*bolt*.55;dark+=((w.storm?.40:.20)-dark)*Math.min(1,dt*2);const d=(snow?.16:dark)*k,c=snow?[.86,.91,1]:[.16,.20,.31];V.c.value.set(c[0]+(1-c[0])*f,c[1]+(1-c[1])*f,c[2]+(1-c[2])*f,Math.max(d*(1-f),f))}
 return{frame,get k(){return k},get bolt(){return bolt},drops,veil}}
const API={SPELL,FADE,WET,at,layer,set(w){force=w}};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Weather=API;
})(typeof window!=='undefined'?window:globalThis);
