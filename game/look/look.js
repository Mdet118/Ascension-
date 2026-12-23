// The storybook look, shared by the map, the towns and the battles: one set of pictures, one light and one way to turn a drawing into colour.
// All light here is painted, not calculated: the pictures already hold it. Sun from the west and a little south, so shadows fall to the north-east.
(function(root){
'use strict';
const HERE=(document.currentScript&&document.currentScript.src||'').replace(/look\.js.*$/,'')||'look/',REL=root.__rel||'';
const FILES={flora:'flora.webp',florapen:'florapen.webp',critters:'critters.webp',critterspen:'critterspen.webp',atlas:'atlas.webp',grass:'grass.webp',hatch:'hatch.webp'},tex={},data={};let state='none';const wait=[];
// kinds of plants, in the order of the picture: [size of the frame in map cells, where the ground is in the frame, stands tall]
const BIG=[1.8,.268,1],SM=[.95,.365,0],MD=[.95,.331,0];
const FLORA=[BIG,BIG,BIG,BIG,SM,SM,SM,SM,[2.5,.268,1],[2.3,.268,1],MD,[2.3,.268,1],[2,.268,1],[1.25,.331,0],[2,.268,1],[1.2,.331,0],[1.7,.268,1],[2.1,.268,1],[1.9,.268,1],MD,[2.1,.268,1],[1.35,.331,0],MD,[1.4,.331,0]];
function load(cb){if(state==='ready')return cb(true);wait.push(cb);if(state==='loading')return;state='loading';const T=root.THREE,L=new T.TextureLoader(),end=ok=>{state=ok?'ready':'none';for(const f of wait.splice(0))f(ok)};
  const one=k=>new Promise((ok,no)=>L.load(HERE+FILES[k]+REL,t=>{t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=k==='grass'?4:2;if(k==='grass'||k==='hatch')t.wrapS=t.wrapT=T.RepeatWrapping;tex[k]=t;ok()},undefined,no)),js=n=>fetch(HERE+n+'.json'+REL).then(r=>{if(!r.ok)throw new Error(n);return r.json()}).then(d=>{data[n]=d});
  Promise.all([...Object.keys(FILES).map(one),js('props'),js('troops')]).then(()=>end(true),e=>{console.warn('storybook pictures missing',e&&e.message||e);end(false)})}
const U={mist:{value:null},hatch:{value:null},blade:{value:null},mistOn:{value:0},N:{value:384},tm:{value:0},px:{value:1},day:{value:null},night:{value:0},seas:{value:null}};
function uniforms(){const T=root.THREE;if(!U.day.value){U.day.value=new T.Vector3(1,1,1);U.seas.value=new T.Vector2()}U.hatch.value=tex.hatch;U.blade.value=tex.grass;return U}
// wash(place): x 0 drawing .. 1 colour, y the darker rim where the wet paint stopped, z how far out of sight the place is now
const GLSL=`uniform sampler2D mist,hatch,blade;uniform float mistOn,N,tm,px,night;uniform vec3 day;uniform vec2 seas;
vec3 wash(vec2 w){if(mistOn<.5)return vec3(1.,0.,0.);float a=texture2D(mist,w/N).r,m=clamp((.94-a)/.47,0.,1.),n=texture2D(hatch,w*.084).b*.62+texture2D(hatch,w*.328).b*.38,f=m-.12-n*.62;return vec3(smoothstep(0.,.05,f),exp(-pow((f-.06)/.055,2.))*step(0.,f)*step(m,.985),clamp(a/.45,0.,1.));}
vec3 lit(vec3 c){float l=dot(c,vec3(.3,.59,.11));vec3 n=mix(c,vec3(l),.35)*vec3(.44,.52,.86);return mix(c*day,n,night);}
vec3 join(vec3 pen,vec3 c,vec3 w){float l=dot(c,vec3(.3,.59,.11));c=mix(c,mix(c,vec3(l),.30)*.86,w.z);return mix(pen,c*(1.-.34*w.y*vec3(.6,.85,.75)),w.x);}
vec3 paper(){return vec3(.965,.95,.905)*(.96+.05*texture2D(hatch,gl_FragCoord.xy/(px*230.)).a)*mix(1.,.74,night);}
`;
const mat=(v,f,u,o)=>new root.THREE.ShaderMaterial(Object.assign({vertexShader:v,fragmentShader:GLSL+f,uniforms:Object.assign({},uniforms(),u),toneMapped:false},o));
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
// a shape from the pictures' data file, turned from "z up" to "y up" and measured in map cells (8 units to a cell)
const geo={};function shape(kind,name,div){const id=kind+name;if(geo[id])return geo[id];const T=root.THREE,d=data[kind][name];if(!d)return null;const p=new Int16Array(bytes(d.p)),n=p.length/3,f=new Float32Array(n*3);for(let i=0;i<n;i++){f[i*3]=p[i*3]/div;f[i*3+1]=p[i*3+2]/div;f[i*3+2]=-p[i*3+1]/div}
  const a={position:new T.BufferAttribute(f,3)};if(d.u)a.uv=new T.BufferAttribute(new Uint16Array(bytes(d.u)),2,true);if(d.m)a.own=new T.BufferAttribute(new Uint8Array(bytes(d.m)),1,true);if(d.i)a.index=new T.BufferAttribute(d.big?new Uint32Array(bytes(d.i)):new Uint16Array(bytes(d.i)),1);
  if(d.n){const q=new Int8Array(bytes(d.n)),m=new Float32Array(n*3);for(let i=0;i<n;i++){m[i*3]=q[i*3]/127;m[i*3+1]=q[i*3+2]/127;m[i*3+2]=-q[i*3+1]/127}a.normal=new T.BufferAttribute(m,3)}if(d.c)a.tint=new T.BufferAttribute(new Uint8Array(bytes(d.c)),3,true);if(d.g)a.limb=new T.BufferAttribute(Float32Array.from(new Uint8Array(bytes(d.g))),1);return geo[id]=a}
function inst(a,extra){const T=root.THREE,g=new T.InstancedBufferGeometry();for(const k in a)if(k==='index')g.setIndex(a[k]);else g.setAttribute(k,a[k]);for(const k in extra)g.setAttribute(k,extra[k]);g.instanceCount=0;return g}
const live=(n,s)=>new root.THREE.InstancedBufferAttribute(new Float32Array(n*s),s).setUsage(root.THREE.DynamicDrawUsage);

// ---- buildings from the picture book. at: x y z size, own: the holder's colour, pop: 1 standing .. 0 not there yet
const PROP_V='attribute vec4 at;attribute vec3 col;attribute vec2 how;attribute float own;varying vec2 vU,vW;varying vec3 vP,vC;varying float vO;void main(){vP=position*8.;vO=own;vC=col;vU=vec2(uv.x,1.-uv.y);float c=cos(how.y),s=sin(how.y);vec3 q=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);q.y*=how.x;q.xz*=2.-how.x;vec3 p=at.xyz+q*at.w;vW=at.xz+position.xz*at.w+vec2(.2,-.3)*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
const PROP_F=`uniform sampler2D map;varying vec2 vU,vW;varying vec3 vP,vC;varying float vO;void main(){vec3 c=texture2D(map,vU).rgb;vec3 w=wash(vW);
 vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/(hi+.01),side=abs(n.x)>abs(n.z)?vP.z:vP.x,l=dot(c,vec3(.3,.59,.11));
 c=mix(c,vec3(.52,.44,.34)*(.6+.4*n.y),step(l,.05)*smoothstep(60.,90.,1./gl_FragCoord.w));l=dot(c,vec3(.3,.59,.11));
 float slate=max(vO,smoothstep(.34,.46,sat)*smoothstep(.12,.3,abs(n.y))*step(3.,vP.y)*(1.-smoothstep(.62,.72,c.g))*(1.-step(c.g*1.02,c.r)*step(c.r,c.g*1.9)*step(c.b*2.2,c.r)));
 if(vO>.5){float g=l*2.05;c=mix(vec3(l)*1.25,vC*g,.86)+vec3(.10,.08,.05)*g*g*.35;}
 c*=1.+slate*(texture2D(blade,vec2(side*.11,-vP.y*.16)).g-.62)*.75;c*=1.+(texture2D(hatch,vec2(side,vP.y)*.06).b-.5)*.34;
 float glow=(1.-vO)*smoothstep(.75,.95,c.r)*smoothstep(.62,.8,c.g)*(1.-smoothstep(.45,.7,c.b)),d=(1.-l)*(1.-glow);vec4 h=texture2D(hatch,gl_FragCoord.xy/(px*150.));float ink=max(h.r*smoothstep(.38,.62,d),h.g*smoothstep(.62,.8,d));
 c=mix(c,vec3(.93,.96,1.),seas.y*smoothstep(.45,.8,n.y)*.8);c=mix(lit(c),c*1.25+vec3(.12,.06,0.),glow*(.45+.55*night));c+=glow*vec3(.16,.09,0.)*(.8+.35*sin(tm*2.+vW.x*8.));
 gl_FragColor=vec4(join(paper()*(1.-.62*ink)*(1.-.12*d),c,w),1.);}`;
const LINE_F='varying vec2 vW;void main(){vec3 w=wash(vW);float a=(1.-w.x)*.78;if(a<.03)discard;gl_FragColor=vec4(.20,.19,.22,a);}';
const LINE_V='attribute vec4 at;attribute vec2 how;varying vec2 vW;void main(){vec3 p=at.xyz+position*at.w;vW=at.xz+position.xz*at.w+vec2(.2,-.3)*position.y;vec4 q=projectionMatrix*viewMatrix*vec4(p,1.);q.z-=.0006*q.w;gl_Position=q;}';
let mProp,mLine;const mats=()=>{if(!mProp){mProp=mat(PROP_V,PROP_F,{map:{value:tex.atlas}},{side:2});mLine=mat(LINE_V,LINE_F,{},{transparent:true,depthWrite:false})}};
class Props{constructor(scene,cap,lines){mats();this.s=scene;this.cap=cap;this.k={};this.lines=lines}
  of(name,lo){const id=name+(lo?'_lo':'');if(this.k[id])return this.k[id];const T=root.THREE,a=shape('props',id,2048)||shape('props',name,2048);if(!a)return null;const x={at:live(this.cap,4),col:live(this.cap,3),how:live(this.cap,2)},g=inst(a,x),m=new T.Mesh(g,mProp);m.frustumCulled=false;this.s.add(m);const o={g,m,x,n:0};
    if(this.lines&&!lo){const b=new T.BufferGeometry();b.setAttribute('position',a.position);if(a.index)b.setIndex(a.index);const e=new T.EdgesGeometry(b,38),y={at:live(this.cap,4),how:live(this.cap,2)},q=inst({position:e.attributes.position},y),l=new T.LineSegments(q,mLine);l.frustumCulled=false;this.s.add(l);o.l={g:q,x:y,n:0}}return this.k[id]=o}
  clear(){for(const k in this.k){const o=this.k[k];o.n=0;if(o.l)o.l.n=0}}
  add(name,lo,x,y,z,s,c,pop,yaw,drawn){const o=this.of(name,lo);if(!o||o.n>=this.cap)return;const i=o.n++;o.x.at.setXYZW(i,x,y,z,s);o.x.col.setXYZ(i,c[0]/255,c[1]/255,c[2]/255);o.x.how.setXY(i,pop,yaw||0);if(drawn){const b=o.l||(o.l=this.of(name,false).l);if(b&&b.n<this.cap){const j=b.n++;b.x.at.setXYZW(j,x,y,z,s);b.x.how.setXY(j,1,0)}}}
  done(){for(const k in this.k){const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true;if(o.l){o.l.g.instanceCount=o.l.n;for(const a in o.l.x)o.l.x[a].needsUpdate=true}}}}

// ---- plants and creatures: flat pictures that face the eye
const FLORA_V=`attribute vec4 at;attribute vec2 kind;varying vec2 vU,vW;varying float vK;void main(){float k=floor(kind.x+.5);vK=k;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 bool stone=k==5.||k==13.||k==15.||k==19.||k==21.||k==23.;float sw=stone?0.:sin(tm*1.3+at.x*.9+at.z*.56)*.013*position.y;vec3 p=at.xyz+(r*(position.x+sw)+u*(position.y-kind.y))*at.w;vec4 e=viewMatrix*vec4(p,1.),c=projectionMatrix*e;e.z+=at.w*.34*position.y;vec4 c2=projectionMatrix*e;c.z=c2.z/c2.w*c.w;vW=at.xz+vec2(position.x*.6,-(position.y-kind.y)*.6)*at.w;
 vU=vec2((mod(k,6.)+clamp(position.x+.5,.004,.996))/6.,(floor(k/6.)+clamp(1.-position.y,.004,.996))/4.);gl_Position=c;}`;
const FLORA_F=`uniform sampler2D map,pen;varying vec2 vU,vW;varying float vK;void main(){vec4 c=texture2D(map,vU);if(c.a<.40)discard;vec3 w=wash(vW);float p=texture2D(pen,vU).r;vec3 q=c.rgb;
 float g=step(q.r*1.08,q.g)*step(q.b*1.25,q.g);q=mix(q,mix(vec3(.92,.50,.12),vec3(.95,.74,.2),fract(vW.x*3.1))*(.35+q.g*.8),seas.x*.85*g);q=mix(q,vec3(.93,.96,1.),seas.y*.55*g);
 bool glow=vK==9.||vK==10.||vK==11.||vK==14.||vK==15.||vK==21.||vK==22.||vK==23.;float hot=glow?smoothstep(.72,.95,max(q.r,max(q.g,q.b)))*smoothstep(.12,.4,max(q.r,max(q.g,q.b))-min(q.r,min(q.g,q.b))):0.;q=mix(lit(q),q*(1.05+.12*sin(tm*1.7+vW.x*5.)),hot);
 gl_FragColor=vec4(join(paper()*p,q,w),1.);}`;
let quad=null,mFlora=null;const card=()=>quad||(quad={position:new root.THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3),index:new root.THREE.BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1)});
// list: Float32Array of [x, height, z, size, kind], the tall ones first
function flora(list,n){if(!mFlora)mFlora=mat('uniform float tm;'+FLORA_V,FLORA_F,{map:{value:tex.flora},pen:{value:tex.florapen}});const T=root.THREE,A=new Float32Array(n*4),K=new Float32Array(n*2);for(let i=0;i<n;i++){const k=list[i*5+4]|0,F=FLORA[k];A.set([list[i*5],list[i*5+1],list[i*5+2],list[i*5+3]*F[0]],i*4);K[i*2]=k;K[i*2+1]=F[1]}
  const g=inst(card(),{at:new T.InstancedBufferAttribute(A,4),kind:new T.InstancedBufferAttribute(K,2)});g.instanceCount=n;const m=new T.Mesh(g,mFlora);m.frustumCulled=false;return m}
// the same plants, but changing: set() each one, then done(). Used by the town, where trees are cut down
class Garden{constructor(scene,cap){const m0=flora(new Float32Array(5),1);this.x={at:live(cap,4),kind:live(cap,2)};this.cap=cap;this.g=inst(card(),this.x);this.m=new root.THREE.Mesh(this.g,m0.material);this.m.frustumCulled=false;scene.add(this.m);this.n=0}
  clear(){this.n=0}add(x,y,z,s,k){if(this.n<this.cap){const i=this.n++,F=FLORA[k];this.x.at.setXYZW(i,x,y,z,s*F[0]);this.x.kind.setXY(i,k,F[1])}}done(){this.g.instanceCount=this.n;this.m.visible=this.n>0;this.x.at.needsUpdate=this.x.kind.needsUpdate=true}}
// creatures: at x y z size, how: kind, which way (1 or -1), squash
const CRIT_V='attribute vec4 at;attribute vec3 how;varying vec2 vU,vW;void main(){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 p=at.xyz+(r*position.x*(2.-how.z)+u*(position.y-.24)*how.z)*at.w;vec4 e=viewMatrix*vec4(p,1.),c=projectionMatrix*e;e.z+=at.w*.4;vec4 c2=projectionMatrix*e;c.z=c2.z/c2.w*c.w;vW=at.xz;float k=how.x;vU=vec2((mod(k,4.)+clamp(position.x*how.y+.5,.01,.99))/4.,(floor(k/4.)+clamp(1.-position.y,.01,.99))/3.);gl_Position=c;}';
const CRIT_F='uniform sampler2D map,pen;varying vec2 vU,vW;void main(){vec4 c=texture2D(map,vU);if(c.a<.4)discard;vec3 w=wash(vW);gl_FragColor=vec4(join(paper()*texture2D(pen,vU).r,lit(c.rgb),w),1.);}';
class Critters{constructor(scene,cap){this.x={at:live(cap,4),how:live(cap,3)};this.cap=cap;this.g=inst(card(),this.x);this.m=new root.THREE.Mesh(this.g,mat(CRIT_V,CRIT_F,{map:{value:tex.critters},pen:{value:tex.critterspen}}));this.m.frustumCulled=false;scene.add(this.m);this.n=0}
  clear(){this.n=0}add(x,y,z,s,k,dir,sq){if(this.n<this.cap){const i=this.n++;this.x.at.setXYZW(i,x,y,z,s);this.x.how.setXYZ(i,k,dir,sq)}}done(){this.g.instanceCount=this.n;this.m.visible=this.n>0;if(this.n){this.x.at.needsUpdate=true;this.x.how.needsUpdate=true}}}

// ---- soldiers: the walk and the sword are worked out by the graphics chip. how: step, walking, fighting. Cloth takes the lord's colour
const MAN_V=`attribute vec4 at;attribute vec3 how,col,tint;attribute float limb;uniform float tm;uniform vec3 day;uniform float night;varying vec3 vC;varying vec2 vW;vec3 turn(vec3 p,float y,float h,float a){float c=cos(a),s=sin(a);p.z-=y;p.y-=h;return vec3(p.x,p.z*s+p.y*c+h,p.z*c-p.y*s+y);}
 void main(){vec3 p=position,n=normal;float l=mod(limb,16.),cl=step(15.5,limb),w=how.y,ph=tm*8.5+how.x,s=sin(ph)*w,f=how.z,hit=f*max(0.,sin(tm*7.+how.x*1.7));
 if(l>.5&&l<1.5)p=turn(p,0.,.95,s*.62);else if(l<2.5&&l>1.5)p=turn(p,0.,.95,-s*.62);else if(l>2.5&&l<3.5)p=turn(p,0.,1.55,-s*.22+hit*1.15-f*.35);else if(l>3.5&&l<4.5)p=turn(p,0.,1.55,s*.10);
 else if(l>4.5){float o=l<5.5||l>7.5?1.:-1.;p=turn(p,l<6.5?.62:-.68,1.1,s*.55*o);}
 p.y+=abs(cos(ph))*.10*w;p.x+=sin(ph)*.035*p.y*w;float c=cos(at.w),k=sin(at.w);vec3 g=vec3(p.x*c+p.z*k,p.y,p.z*c-p.x*k)*SZ,N=vec3(n.x*c+n.z*k,n.y,n.z*c-n.x*k);
 vec3 b=mix(tint,col*(.72+dot(tint,vec3(.5))),cl);float sun=max(0.,dot(N,normalize(vec3(-.62,.66,.42)))),sky=.5+.5*N.y;vC=b*(vec3(.40,.43,.56)*(.55+.6*sky)+vec3(1.02,.84,.60)*sun*1.02);vC=pow(vC,vec3(.92))*mix(day,vec3(.5,.58,.9),night);vW=at.xz;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+g,1.);}`;
const MAN_F='varying vec3 vC;varying vec2 vW;void main(){vec3 w=wash(vW);float d=1.-dot(vC,vec3(.33));vec4 h=texture2D(hatch,gl_FragCoord.xy/(px*110.));vec3 p=paper()*(1.-.6*h.r*smoothstep(.35,.7,d))*(.62+.42*smoothstep(.1,.6,1.-d));gl_FragColor=vec4(mix(p,vC,w.x),1.);}';
class Crowd{constructor(scene,cap){this.s=scene;this.cap=cap;this.k={};this.size={value:.27};this.mm=mat(MAN_V.replace('uniform float tm;uniform vec3 day;uniform float night;','uniform float tm,night,SZ;uniform vec3 day;'),MAN_F,{SZ:this.size});
    const T=root.THREE,a={position:new T.Float32BufferAttribute([-1,0,1,1,0,1,1,0,-1,-1,0,-1],3),index:new T.BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1)};this.sh={at:live(cap,4)};this.sg=inst(a,this.sh);const m=new T.Mesh(this.sg,mat('attribute vec4 at;varying vec2 v,vW;void main(){v=position.xz;vW=at.xz;gl_Position=projectionMatrix*viewMatrix*vec4(at.x+(position.x*1.25+.35)*at.w,at.y+.03+at.w*.04,at.z+(position.z*.8-.22)*at.w,1.);}','varying vec2 v,vW;void main(){float a=smoothstep(1.,.15,length(v))*.38;gl_FragColor=vec4(.10,.13,.10,a*wash(vW).x);}',{},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.frustumCulled=false;m.renderOrder=1;scene.add(m);this.sn=0}
  of(id){if(this.k[id])return this.k[id];const a=shape('troops',id,4096);if(!a)return null;const x={at:live(this.cap,4),how:live(this.cap,3),col:live(this.cap,3)},g=inst(a,x),m=new root.THREE.Mesh(g,this.mm);m.frustumCulled=false;this.s.add(m);return this.k[id]={g,m,x,n:0}}
  clear(){for(const k in this.k)this.k[k].n=0;this.sn=0}
  add(id,x,y,z,yaw,step,walk,fight,c,shade){const o=this.of(id);if(!o||o.n>=this.cap)return;const i=o.n++;o.x.at.setXYZW(i,x,y,z,yaw);o.x.how.setXYZ(i,step,walk,fight);o.x.col.setXYZ(i,c[0]/255,c[1]/255,c[2]/255);if(shade&&this.sn<this.cap)this.sh.at.setXYZW(this.sn++,x,y,z,shade)}
  done(){for(const k in this.k){const o=this.k[k];o.g.instanceCount=o.n;o.m.visible=o.n>0;if(o.n)for(const a in o.x)o.x[a].needsUpdate=true}this.sg.instanceCount=this.sn;this.sh.at.needsUpdate=true}}
// flags on poles. at: x y z size, col, how: phase
class Flags{constructor(scene,cap){const T=root.THREE,p=new T.PlaneGeometry(1,.66,8,1);p.translate(.5,0,0);const a={position:p.attributes.position,uv:p.attributes.uv,index:p.index};this.cap=cap;this.x={at:live(cap,4),col:live(cap,3)};this.g=inst(a,this.x);const pole=new T.CylinderGeometry(.03,.035,2,5).translate(0,1,0);this.pg=inst({position:pole.attributes.position,index:pole.index},{at:this.x.at});
    const f=new T.Mesh(this.g,mat('uniform float tm;attribute vec4 at;attribute vec3 col;varying vec3 vC;varying vec2 v,vW;varying float s;void main(){v=uv;vC=col;vW=at.xz;float a=tm*5.+position.x*6.+at.x;vec3 p=vec3(position.x,position.y+1.66-uv.x*uv.x*.12,sin(a)*.08*uv.x);s=cos(a)*uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+p*at.w,1.);}','varying vec3 vC;varying vec2 v,vW;varying float s;void main(){if(v.x>.80+abs(v.y-.5)*.4)discard;vec3 c=vC;if(abs(v.y-.5)>.40||v.x<.06)c=vec3(.95,.76,.32);if(length((v-vec2(.42,.5))*vec2(1.5,1.))<.2)c=vec3(.97,.94,.85);gl_FragColor=vec4(join(paper(),lit(c*(.86+.24*s)),wash(vW)),1.);}',{},{side:2})),q=new T.Mesh(this.pg,mat('attribute vec4 at;varying vec2 vW;void main(){vW=at.xz;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+position*at.w,1.);}','varying vec2 vW;void main(){gl_FragColor=vec4(join(paper()*.6,lit(vec3(.36,.22,.13)),wash(vW)),1.);}'));f.frustumCulled=q.frustumCulled=false;scene.add(f,q);this.n=0}
  clear(){this.n=0}add(x,y,z,s,c){if(this.n<this.cap){const i=this.n++;this.x.at.setXYZW(i,x,y,z,s);this.x.col.setXYZ(i,c[0]/255,c[1]/255,c[2]/255)}}done(){this.g.instanceCount=this.pg.instanceCount=this.n;this.x.at.needsUpdate=this.x.col.needsUpdate=true}}
// time of day: p 0..1 through the day
function hour(time){const p=((time/720)+.18)%1,n=p>.72?Math.min(1,Math.min(p-.72,1-p)/.05):0,dusk=Math.max(0,1-Math.abs(p-.7)/.06,1-Math.abs(p-.01)/.05)*(1-n);U.night.value=n*.62;U.day.value.set(1.02+dusk*.08,1-dusk*.10,.96-dusk*.22);return{night:n,dusk}}
root.Look={load,tex,data,GLSL,U,uniforms,mat,bytes,shape,inst,live,card,flora,FLORA,Props,Critters,Garden,Crowd,Flags,hour,state:()=>state,HERE};
})(window);
