import shutil
S='/home/claude/ascension-/game/';D='/home/claude/kingsward/game/'
def ed(f,rs):
    s=open(S+f).read()
    for a,b in rs:
        assert s.count(a)>=1,(f,a[:90]);s=s.replace(a,b)
    open(D+f,'w').write(s)
SH='gl_FragColor=vec4(.07,.13,.10,.40*wash(vW).x*(1.-.6*night));'
ed('look/look.js',[
 # real shadows: the same shapes laid flat on the ground along the sun, drawn once however many overlap
 ("// ---- buildings from the picture book.",r"""// ---- shadows thrown on the ground: the shape itself, pressed flat along the sunlight. The ground's height comes from a small picture
const groundU={value:null},gN={value:1};
const FLAT='uniform sampler2D ground;uniform float gN;vec3 flat3(vec3 w,float base){float h=max(0.,w.y-base);vec2 q=w.xz+vec2(.62,-.42)/.66*h*.80;float g=texture2D(ground,(q*3.+.5)/gN).r;return vec3(q.x,g+.05,q.y);}';
const shadeMat=(v,sk)=>mat(v,'varying vec2 vW;void main(){SHF}',{ground:groundU,gN},{transparent:true,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12,stencilWrite:true,stencilRef:1,stencilFunc:root.THREE.NotEqualStencilFunc,stencilZPass:root.THREE.ReplaceStencilOp});
const setGround=(FH,w)=>{const T=root.THREE,t=new T.DataTexture(FH,w,w,T.RedFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;groundU.value=t;gN.value=w};
// ---- buildings from the picture book.""".replace('SHF',SH)),
 ("const g=inst(a,x),m=new T.Mesh(g,mProp);" if False else "g=inst(a,x),m=new T.Mesh(g,mProp);m.frustumCulled=false;this.s.add(m);","g=inst(a,x),m=new T.Mesh(g,mProp);m.frustumCulled=false;this.s.add(m);if(!lo&&groundU.value){const q=new T.Mesh(g,this.sm||(this.sm=shadeMat('attribute vec4 at;attribute vec2 how;varying vec2 vW;'+FLAT+'void main(){float c=cos(how.y),s=sin(how.y);vec3 q=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);vec3 p=flat3(at.xyz+q*at.w,at.y);vW=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}')));q.frustumCulled=false;q.renderOrder=1;this.s.add(q);m.userData.sh=q}"),
 ("const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true;if(o.l)","const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.m.userData.sh)o.m.userData.sh.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true;if(o.l)"),
 # castle: tiles and stone a little crisper, windows warmer
 ("c*=1.+(texture2D(hatch,vec2(side,vP.y)*.06).b-.5)*.34;","{float or=smoothstep(.42,.58,sat)*step(c.b*1.5,c.r)*step(c.g*1.12,c.r)*(1.-vO)*step(3.,vP.y)*smoothstep(.10,.24,abs(n.y))*(1.-smoothstep(.90,.99,abs(n.y)))*smoothstep(.22,.32,l)*smoothstep(.80,.70,c.g);c=mix(c,vec3(1.02,.43,.17)*(.34+1.05*l)*(1.+(texture2D(blade,vec2(side*.11,-vP.y*.16)).g-.62)*.9),or*.86);}c*=1.+(texture2D(hatch,vec2(side,vP.y)*.06).b-.5)*.26;{float st=(1.-smoothstep(.20,.36,sat))*(1.-smoothstep(.35,.7,abs(n.y)))*(1.-vO)*smoothstep(.25,.45,l);vec2 k=vec2(side*.62,vP.y*.95);k.x+=.5*mod(floor(k.y),2.);vec2 f=abs(fract(k)-.5),fw=vec2(fwidth(side)*.62,fwidth(vP.y)*.95);float r=texture2D(hatch,floor(k)*.137+.03).b,on=smoothstep(.40,.62,r)*(1.-smoothstep(.25,.6,fw.y));float ed=smoothstep(.36,.47,max(f.x,f.y));c*=1.+st*on*(.10*(r-.45)*2.-.20*ed);c=mix(c,c*vec3(1.08,1.03,.92),st);c*=mix(.80,1.,smoothstep(0.,2.2,vP.y)*st+1.-st);}"),
 # soldiers: a darker edge, so every man reads on his own
 ("vC=pow(vC,vec3(.92))*mix(","{vec3 E=normalize(cameraPosition-(at.xyz+g));float r=1.-max(0.,dot(N,E));vC*=1.-.55*smoothstep(.45,.95,r);vC+=b*.35*pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.62,.66,.42)))),10.);}vC=pow(vC,vec3(.92))*mix("),
 ("m=new root.THREE.Mesh(g,this.mm);m.frustumCulled=false;this.s.add(m);return this.k[id]={g,m,x,n:0}","m=new root.THREE.Mesh(g,this.mm);m.frustumCulled=false;this.s.add(m);let s=null;if(groundU.value){s=new root.THREE.Mesh(g,this.msh||(this.msh=shadeMat((MAN_V.replace('uniform float tm;uniform vec3 day;uniform float night;','uniform float tm,night,SZ;uniform vec3 day;')).replace('vec3 turn(',FLAT+'vec3 turn(').replace('gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+g,1.);','vec3 F3=flat3(at.xyz+g,at.y);vW=F3.xz;gl_Position=projectionMatrix*viewMatrix*vec4(F3,1.);'))));this.msh.uniforms.SZ=this.size;s.frustumCulled=false;s.renderOrder=1;this.s.add(s)}return this.k[id]={g,m,x,n:0,s}"),
 ("for(const k in this.k){const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true}this.sg.instanceCount=this.sn","for(const k in this.k){const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.s)o.s.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true}this.sg.instanceCount=groundU.value?0:this.sn"),
 # lamps: thicker, standing straight, with a lantern you can see
 ("tube([[0,.1,.042],[.03,.36,.036],[-.035,.68,.032],[.015,.98,.028],[.10,1.13,.024],[.21,1.15,.020],[.285,1.09,.014]],wood,0,6);","tube([[0,.1,.052],[0,.40,.044],[0,.80,.040],[.01,1.10,.036],[.06,1.25,.032],[.16,1.31,.028],[.26,1.26,.024],[.285,1.17,.018]],wood,0,8);"),
 ("lamp(.285,1.09,1.15,1);","lamp(.285,1.17,1.75,1);"),(".replace('PIN',pin)",".replace('PIN',k==='post'?'.285,1.17':pin)"),
 ("smoothstep(.05,.9,c.a)*mix(.34,.94,smoothstep(.35,1.0,length(vS*vec2(.9,.8))))","smoothstep(.15,1.,c.a)*mix(.10,.80,smoothstep(.45,1.15,length(vS*vec2(.9,.8))))"),
 ("root.Look={","root.Look={setGround,shadeMat,FLAT,"),
])
ed('world3d-land.js',[("""  const hAt=(x,y)=>grid(FH,W,x*FN,y*FN),mAt=""","""  // the storybook's hills roll softly: only true rock keeps its edges
  {const t=new Float32Array(W);for(let k=0;k<7;k++){for(let j=1;j<W-1;j++){const o=j*W;for(let i=1;i<W-1;i++)t[i]=FM[o+i]>.5||FH[o+i]<.22?FH[o+i]:FH[o+i]*.34+(FH[o+i-1]+FH[o+i+1]+FH[o+i-W]+FH[o+i+W])*.165;for(let i=1;i<W-1;i++)FH[o+i]=t[i]}}}
  const hAt=(x,y)=>grid(FH,W,x*FN,y*FN),mAt=""")])
ed('gl3.js',[("canvas:cv,antialias:true","canvas:cv,antialias:true,stencil:true")])
ed('storymap-land.js',[
 # shores: a wide, soft step the graphics chip can draw as a clean line
 ("(.5-w)*620+128","(.5-w)*300+128"),
 ("COL={ocean:[52,140,160],coast:[240,217,156],plains:[164,194,72],forest:[112,164,60]","COL={ocean:[52,140,160],coast:[244,222,164],plains:[156,190,66],forest:[106,166,54]"),
 ("r+=d*70;e+=d*24;","r+=d*52;e+=d*20;"),("{const m=Math.max(0,Math.min(1,(p-.60)*4));r+=24*m;e-=2*m;f-=6*m}","{const m=Math.max(0,Math.min(1,(p-.60)*4));r+=16*m;e+=5*m;f+=2*m}"),
 # what grows: nothing grows into anything else, and small things are small
 ("const out=[],near=" if False else "NM=D.names,out=[],near=new Uint8Array(N*N);","NM=D.names,out=[],near=new Uint8Array(N*N),bed=new Map(),SIZE={0:1.28,1:1.22,2:1.24,3:1.12,4:.62,5:.86,6:.92,7:.74,18:1.15},ROOM={0:.78,1:.66,2:.72,3:.62,18:.6,20:.7},free=(X,Y,r)=>{for(let j=(Y|0)-2;j<=(Y|0)+2;j++)for(let i=(X|0)-2;i<=(X|0)+2;i++){const L=bed.get(j*N+i);if(L)for(const q of L)if(Math.hypot(q[0]-X,q[1]-Y)<q[2]+r)return false}return true},grow=(X,Y,r)=>{const k=(Y|0)*N+(X|0),L=bed.get(k);L?L.push([X,Y,r]):bed.set(k,[[X,Y,r]])};"),
 ("const s=.82+hash(x+q,y+9)*.5;(FL[k]?tall:low).push(X,hAt(X,Y),Y,s,k);if(FL[k])shade(N,X+.42*s,Y-.22*s,.62*s,.40*s,.58)",
  "const s=(.86+hash(x+q,y+9)*.34)*(SIZE[k]||1),room=(ROOM[k]||(k===6||k===7?.16:.3))*s*(b==='forest'||b==='grove'?.62:1);if(!free(X,Y,room))continue;if((FL[k]||k===4)&&near[i]===2)continue;grow(X,Y,room);const put=(x2,y2,s2)=>(FL[k]?tall:low).push(x2,hAt(x2,y2),y2,s2,k);put(X,Y,s);if(k===6)for(let c=0;c<2;c++){const x2=X+(hash(x+c*9,y+q)-.5)*1.1,y2=Y+(hash(x+q,y+c*7)-.5)*.9;if(free(x2,y2,.1)&&wet(x2,y2)<.2)put(x2,y2,s*.8)}if(FL[k]){shade(N,X+.72*s,Y-.42*s,.80*s,.50*s,.80);shade(N,X+.36*s,Y-.20*s,.5*s,.34*s,.80);shade(N,X+.04*s,Y-.02*s,.40*s,.26*s,.72)}else if(k===4||k===5)shade(N,X+.10*s,Y-.06*s,.42*s,.26*s,.5)"),
 # the castle's shadow is thrown by its own shape now
 ("shade(N,p.x+.5+1.7*s,p.y+.5-.9*s,2.6*s,1.5*s,.62)","shade(N,p.x+.5,p.y+.35,(p.big?4.4:3.4)*s*.74,(p.big?3.2:2.5)*s*.74,.46)"),
])
ed('storymap.js',[
 ("FH=land.FH;land=null","land=null"),("function models(){","function models(){FH=land.FH;K.setGround(FH,N*FN+1);"),
 # softer grass, brighter light, a border that does not look like a river
 ("c*=1.+blades*mix(.20,.62,green)*mix(.35,1.,nr);","c*=1.+blades*mix(.16,.62,green)*mix(.18,1.,nr);c=mix(c,c*vec3(1.10,1.07,.84),green*smoothstep(.42,.75,mid)*.40);c=mix(c,c*vec3(.86,.97,.90),green*smoothstep(.52,.32,big)*.6);"),
 ("smoothstep(.40,.56,g0.a)","smoothstep(.46,.54,g0.a+(ns(wp*.23)-.5)*.10)"),
 ("b=mix(b,vec3(.92,.98,.95),smoothstep(.20,.36,g0.a+sin(tm*.9+mid*9.)*.05)*step(.46,ns(wp*.33+tm*.01))*.65);","{float ed=g0.a+(ns(wp*.23)-.5)*.10,lap=.035*sin(tm*.9+mid*9.);b=mix(b,vec3(.55,.90,.88),smoothstep(.10,.44,ed)*.55);b=mix(b,vec3(.95,1.,.97),smoothstep(.385,.43,ed+lap)*.85);b=mix(b,vec3(.95,1.,.97),smoothstep(.02,.0,abs(ed+lap-.29))*.35*nr);b+=vec3(.9,1.,.95)*smoothstep(.62,.72,ns(wp*vec2(.16,.42)+vec2(tm*.012,0.)))*.16*nr;}"),
 ("float path=smoothstep(.70,.76,a0.r+","float path=smoothstep(.70,.75,a0.r+"),("vec3(.80,.68,.50)*(.86+.34*ns(wp*.27))","vec3(.90,.72,.47)*(.84+.32*ns(wp*.27))"),
 ("lum=clamp(sun*1.18,0.,1.)","lum=clamp(sun*1.24,0.,1.)"),("vec3(.50,.53,.74),vec3(.62,.70,.92)","vec3(.52,.60,.66),vec3(.62,.70,.92)"),("vec3(1.05,1.,.90)","vec3(1.10,1.03,.88)"),
 ("wd=clamp(dz*.0062,.18,.46)","wd=clamp(dz*.012,.30,.62)"),("c=mix(c,o0.rgb*1.05+.06,line*.80);c=mix(c,vec3(1.,.95,.80),edge*.75);","{float st=smoothstep(.30,.40,abs(fract(ns(ow*.031)*9.+(ow.x-ow.y)*.23+(ow.x+ow.y)*.41)-.5)+.12);c=mix(c,o0.rgb*1.02+.05,line*.30*smoothstep(.98,.55,os));c=mix(c,vec3(1.,.96,.84),edge*st*.80);}"),
 # men stand further apart
 (")*.46,v=.5-r*.48;",")*.70+((i*7)%5-2)*.014,v=.62-r*.78+((i*3)%4-1.5)*.02;"),("wide:cols*.23","wide:cols*.35"),("crowd.size.value=.29*s","crowd.size.value=.30*s"),
 # small animals are small
 ("run:0,vx:0,vy:0,s:.42});","run:0,vx:0,vy:0,s:.29});"),("s:.21+hash(q,i)*.03","s:.145+hash(q,i)*.02"),("s:.34+hash(q+i,j)*.07","s:.24+hash(q+i,j)*.04"),(".40,dx=m.x-p.x",".28,dx=m.x-p.x"),("m.baby?.26:","m.baby?.18:"),
 ("D.places.some(p=>Math.hypot(p.x-x,p.y-y)<4)","D.places.some(p=>Math.hypot(p.x-x,p.y-y)<4)||woodAt(x,y)"),
 ("function addWood(t){","const trunks=new Map(),woodAt=(x,y)=>{for(let j=(y|0)-1;j<=(y|0)+1;j++)for(let i=(x|0)-1;i<=(x|0)+1;i++)for(const q of trunks.get(j*N+i)||[])if(Math.hypot(q[0]-x,q[1]-y)<1.25)return true;return false};\nfunction addWood(t){for(let i=0;i<t.tall;i++){const x=t.A[i*5],y=t.A[i*5+2],k=(y|0)*N+(x|0);trunks.has(k)?trunks.get(k).push([x,y]):trunks.set(k,[[x,y]])}"),
 # lamps lean neither way
 ("posts.push([x,y,Math.atan2(ny,-nx)])","posts.push([x,y,nx>0?Math.PI:0])"),("x=x1+nx*.42,y=y1+ny*.42","x=x1+nx*.62,y=y1+ny*.62"),
 # Lord Ulric
 ("  gl.render(scene,cam);return true}","  lordStep(o,now,dt);gl.render(scene,cam);return true}\nlet lord=null,lordOn=0;const lordAt={x:0,y:0};function lordStep(o,now,dt){const W=root.__ulric;if(!W)return;if(!lordOn){lordOn=1;const s=document.createElement('script');s.src='look/ulric.js'+(root.__rel||'');s.onload=()=>root.Ulric.make(scene,K.shadeMat('#include <common>\\n#include <skinning_pars_vertex>\\nvarying vec2 vW;uniform float baseY;'+K.FLAT+'void main(){vec3 transformed=position;\\n#include <skinbase_vertex>\\n#include <skinning_vertex>\\nvec4 w=modelMatrix*vec4(transformed,1.);vec3 p=flat3(w.xyz,(modelMatrix*vec4(0.,0.,0.,1.)).y);vW=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'.replace('uniform float baseY;',''))).then(l=>{lord=l;root.__lord=l},e=>console.warn('Ulric',e.message));document.head.append(s)}if(lord)lord.place(W.x,hAt(W.x,W.y),W.y,(W.size||1.9)*size(),W.yaw==null?.25:W.yaw,now/1000,dt,W.go)}"),
])
ed('index.html',[("</head>","<style>/* one line instead of a box: the castle stays in view */#goal{max-width:calc(100vw - 118px)!important;border-radius:22px!important}#goal .ch{display:none!important}#goal br{display:none}#goal button{display:flex!important;align-items:center;gap:8px;padding:6px 14px!important;min-height:44px}#goal b{white-space:nowrap}#goal small{font-size:0!important}#goal small u{font-size:14px!important}#goal i{display:none!important}#season,#worldbtn{transform:scale(.9);transform-origin:right center}</style></head>")])
