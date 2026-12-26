// Joint hierarchy and procedural court. The host owns animation and renderer lifetime.
(function(root){
function build(T,age,name=''){
 const lady=/^(Lady|Dame|Queen|Princess|Sultana|Mistress) /.test(name)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,2.17,.1,60)
 scene.background=new T.Color(0x15192a)
 scene.fog=new T.FogExp2(0x182035,.047)
 const gold=0xe3b45e,red=0x862338,stone=0x454254,ink=0x211923,skin=0xc47b50
 const hair=age>=60?0xdad2be:age>=45?0x766260:0x402225
 const materials=new Map(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,10),cylinder=new T.CylinderGeometry(1,1,1,14)
 function put(g,o,x,y,z){g.add(o);o.position.set(x,y,z);return o}
 function part(g,geo,c,x,y,z,w,h,d){
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,metalness:c===gold?.55:.06,roughness:c===gold?.36:.8}))
 const o=put(g,new T.Mesh(geo,materials.get(c)),x,y,z)
 o.scale.set(w,h,d);return o
 }
 const box=(g,...v)=>part(g,cube,...v),orb=(g,...v)=>part(g,ball,...v),joint=(g,...v)=>put(g,new T.Group(),...v)
 const body=joint(scene,0,0,0),torso=joint(body,0,1,0),head=joint(torso,0,1.21,0)
 const arms=[],lights=[]
 part(body,new T.CylinderGeometry(.41,.64,1.5,16),red,0,.82,-.24,1,1,1)
 orb(torso,0x234856,0,.50,.02,.44,.59,.31)
 part(torso,cylinder,0x512e27,0,.16,0,.46,.14,.33)
 box(torso,gold,0,.16,.34,.22,.13,.06)
 orb(head,skin,0,.14,0,.35,.44,.33)
 orb(head,hair,0,.32,-.09,.39,.4,.35)
 orb(head,skin,0,.07,.317,.065,.098,.073)
 if(!lady)orb(head,hair,0,-.125,.112,.29,.27,.229)
 orb(head,0x742e29,0,-.065,.302,.089,.02,.015)
 if(lady){
 orb(head,hair,0,.07,-.24,.402,.66,.26)
 for(const side of [-1,1]){
 orb(head,hair,side*.33,.04,.012,.108,.402,.166)
 orb(head,gold,side*.354,-.04,.18,.026,.069,.025)
 orb(head,0x19acaa,side*.354,-.112,.18,.035,.05,.035)
 for(let i=0;i<6;i++)orb(head,i===4?gold:hair,side*(.355+.02*(i%2)),-.19-.084*i,.09+.05*i,.072,.08,.081)
 }
 }
 for(let s of [-1,1]){
 orb(head,hair,s*.323,.09,-.068,.08,.3,.21)
 orb(head,ink,s*.126,.158,.306,.036,.035,.025)
 orb(head,hair,s*.134,.232,.314,.095,.014,.027).rotation.z=s*(lady?-.07:.12)
 orb(head,skin,s*.344,.116,0,.059,.1,.06)
 orb(body,ink,s*.215,.5,0,.17,.49,.178)
 orb(body,0x312127,s*.215,.12,.06,.19,.12,.27)
 const shoulder=joint(torso,s*.455,.83,0)
 arms.push(shoulder)
 orb(shoulder,0x293547,0,-.23,0,.15,.325,.16)
 orb(shoulder,gold,0,0,0,.237,.18,.247)
 orb(shoulder,0x50586a,0,.048,0,.219,.167,.236)
 const elbow=joint(shoulder,0,-.49,0)
 elbow.rotation.x=-.65
 orb(elbow,0x4d5361,0,-.185,0,.135,.27,.15)
 part(elbow,cylinder,gold,0,-.34,0,.132,.064,.145)
 orb(elbow,0x4e2920,0,-.465,0,.104,.138,.112)
 box(torso,gold,s*.18,.835,.31,.032,.5,.03).rotation.z=-s*.78
 }
 orb(torso,gold,0,.658,.363,.104,.122,.052)
 orb(torso,0x17a4a6,0,.665,.4,.062,.08,.041)
 part(head,cylinder,gold,0,.46,-.017,.412,.136,.399)
 const tip=new T.ConeGeometry(.077,.258,5)
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6,x=.36*Math.sin(a),z=.36*Math.cos(a)-.012
 part(head,tip,gold,x,.62,z,1,i%2?.7:1,1)
 if(!(i%2))orb(head,red,x*1.11,.47,z*1.09,.038,.044,.04)
 }
 box(scene,stone,0,-.11,0,22,.2,22)
 box(scene,red,0,.002,0,2.4,.016,12)
 box(scene,0x231c2a,0,2,-6,20,10,.3)
 for(let s of [-1,1]){
 box(scene,gold,s*1.12,.016,0,.04,.01,12)
 box(scene,red,s*1.28,3,-5,1.55,6,.22)
 box(scene,gold,s*1.28,2.75,-4.84,.66,.66,.06).rotation.z=Math.PI/4
 for(let z of [-4,-1,2]){
 const x=s*(3.95+z*.32)
 part(scene,cylinder,stone,x,2.7,z,.42,5.4,.42)
 for(let y of [.32,1.1,3.7])part(scene,cylinder,gold,x,y,z,.46,.09,.46)
 }
 const x=s*2.24
 part(scene,cylinder,gold,x,.8,-1,.08,1.6,.08)
 orb(scene,gold,x,1.54,-1,.24,.12,.24)
 const fire=orb(scene,0xffa133,x,1.8,-1,.112,.29,.112)
 fire.material.emissive.setHex(0xff6e15)
 lights.push(put(scene,new T.PointLight(0xff9344,8,7),x,2,-.84))
 }
 scene.add(new T.HemisphereLight(0xffeee0,0x71829f,1.7))
 put(scene,new T.DirectionalLight(0xffe0b1,2.1),3,5,4)
 put(scene,new T.DirectionalLight(0xaddaff,2),-2,3,-4)
 function pose(t){
 torso.rotation.x=.021*Math.sin(t*1.65)
 head.rotation.y=.165*Math.sin(t*.78);head.rotation.x=.05*Math.sin(t*1.6)
 arms.forEach((a,i)=>{a.rotation.z=(i?1:-1)*(.162+.042*Math.sin(t*1.65));a.rotation.x=-.12+.04*Math.cos(t+i)})
 lights.forEach((l,i)=>l.intensity=8+Math.sin(t*9+i)+.71*Math.sin(t*13))
 cam.position.set(.48*Math.sin(t*.3),1.78,4.94);cam.lookAt(0,1.6,0)
 }
 pose(0)
 return {scene,cam,pose,dispose(){for(const m of materials.values())m.dispose();for(const g of [cube,ball,cylinder,tip])g.dispose();scene.traverse(x=>x.geometry?.dispose())}}
}
if(typeof module!=='undefined')module.exports=build
else root.makeCourt=build
})(globalThis)
