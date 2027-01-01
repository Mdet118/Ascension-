// The people of Endless Waves in the storybook look: soldiers from look/troops.json, the dead from look/undead.json, and your own Lord or Lord Ulric (look/lord.js).
// Until the files are there, and where they cannot come, the plain models of models.js stand in.
(function(){const T=THREE,HERE='../look/',REL=window.__rel||'',K=.625,made={};
const by=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
// the files face -y with z up; here everybody faces +x with y up. Limbs: 1 and 2 legs, 3 the hand with the weapon (4 here), 4 the other
function shape(d,team){const p=new Int16Array(by(d.p)),n=new Int8Array(by(d.n)),c=new Uint8Array(by(d.c)),l=new Uint8Array(by(d.g)),w=d.w?new Uint8Array(by(d.w)):null,I=d.i?new Uint16Array(by(d.i)):null,V=d.v||{},N=p.length/3,P=new Float32Array(N*3),Q=new Float32Array(N*3),C=new Float32Array(N*3),G=new Float32Array(N),L=new Float32Array(N*3),q=new T.Color();
 for(let i=0;i<N;i++){const j=i*3;P[j]=-p[j+1]/4096*K;P[j+1]=p[j+2]/4096*K;P[j+2]=-p[j]/4096*K;Q[j]=-n[j+1]/127;Q[j+1]=n[j+2]/127;Q[j+2]=-n[j]/127;let r=c[j]/255,g=c[j+1]/255,b=c[j+2]/255;const m=l[i]&15;if(l[i]>15&&team){const k=(r+g+b)/3/.40;r=team[0]*k;g=team[1]*k;b=team[2]*k}q.setRGB(Math.min(1,r),Math.min(1,g),Math.min(1,b),T.SRGBColorSpace);C[j]=q.r;C[j+1]=q.g;C[j+2]=q.b;G[i]=w?w[i]/60:0;L[j]=m===3?4:m===4?3:m;const at=V[L[j]]||[0,m>4?0:m>2?1.50:.95];L[j+1]=at[0]*K;L[j+2]=at[1]*K}
 const o=new T.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',Q,3],['color',C,3],['aG',G,1],['aP',L,3]])o.setAttribute(k,new T.BufferAttribute(a,s));if(I)o.setIndex(new T.BufferAttribute(I,1));if(d.e)o.userData.e=[d.e[0]*K,d.e[1]*K];o.computeBoundingSphere();return o}
const get=n=>fetch(HERE+n+'.json'+REL).then(r=>{if(!r.ok)throw new Error(n);return r.json()});
const BLUE=[.24,.45,.92];
// done(kind, name, geometry): 'Z' the dead, 'P' the living
function load(done){get('undead').then(D=>{for(const k in D)done('Z',k,shape(D[k]))}).catch(e=>console.warn('the dead keep their old look',e&&e.message));
 get('troops').then(D=>{done('P','archer',shape(D.archer_blue_hi,BLUE));done('P','guard',shape(D.guard_blue_hi,BLUE))}).catch(e=>console.warn('soldiers keep their old look',e&&e.message))}
// your own Lord, or Ulric: one of him, so he may be drawn finer than the crowd. In a fight he shows his fierce face
const people={};let file=null;const who=id=>{const L=window.MyLord;const c=window.Champions&&Champions.of(id);return Object.assign({},id==='mine'&&L.load()||c&&c.look||L.ULRIC,{face:'fierce'})};
function hero(sc,id){if(people[id]!==undefined||!window.Look||!window.MyLord)return;people[id]=null;file=file||new Promise((ok,no)=>{const s=document.createElement('script');s.src=HERE+'lord.js'+REL;s.onload=ok;s.onerror=no;document.head.append(s)});file.then(()=>window.LordMaker.make(sc,{world:true,look:who(id)})).then(l=>{l.hide();people[id]=l},e=>console.warn('the Lord stays away',e&&e.message))}
window.WavesCrew={shape,load,hero,lord:id=>people[id]||null,hide(){for(const k in people)if(people[k])people[k].hide()}}})();
