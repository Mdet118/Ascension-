// Small perspective renderer for the lab. Painter-sorted faces, ambient torch light.
window.dynastyRoom=function(canvas,age,name){
 canvas.width=760;canvas.height=350
 const stillMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
 const gl=window.THREE&&canvas.getContext('webgl2',{antialias:true})
 if(gl){
 const model=makeCourt(THREE,age,name),renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true})
 const dialog=canvas.closest('dialog')
 let id,ended=false
 const observer=new MutationObserver(()=>{if(!canvas.isConnected)stop()})
 function stop(){
 if(ended)return
 ended=true;observer.disconnect();cancelAnimationFrame(id);dialog.removeEventListener('close',stop)
 renderer.dispose();model.dispose();renderer.forceContextLoss()
 }
 observer.observe(dialog,{childList:true})
 dialog.addEventListener('close',stop)
 function draw(ms){
 if(!canvas.isConnected||!dialog.open){stop();return}
 model.pose(stillMotion?0:ms/1000);renderer.render(model.scene,model.cam)
 if(!stillMotion)id=requestAnimationFrame(draw)
 }
 id=requestAnimationFrame(draw);return
 }
 const g=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!g)return
 function frame(ms){
 if(!canvas.isConnected||!canvas.closest('dialog').open)return
 const t=still?0:ms/1000,eye=Math.sin(t*.46)*.4,faces=[]
 function face(color,...points){
 const depth=points.reduce((n,p)=>n+p[2],0)/points.length
 faces.push({color,depth,points})
 }
 function box(x,y,z,w,h,d,c,s){
 const a=x-w/2,b=x+w/2,f=z-d/2,r=z+d/2,u=y+h
 face(c,[a,y,f],[b,y,f],[b,u,f],[a,u,f])
 const e=x<eye?b:a
 face(s,[e,y,f],[e,y,r],[e,u,r],[e,u,f])
 if(u<2.5)face(s,[a,u,f],[b,u,f],[b,u,r],[a,u,r])
 }
 g.fillStyle='#111726';g.fillRect(0,0,760,350)
 for(let z=5;z<18;z++){
 for(let x=-6;x<6;x++)face(Math.abs(x+.5)<1?'#883043':(z+x)%2?'#433944':'#393742',[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1])
 }
 for(let i=-2;i<=2;i++)box(i*1.55,1,17,1.2,6,.25,i?'#44617a':'#d1974f','#192b45')
 for(let side of [-1,1])for(let z of [6,10,14]){
 const x=side*3.5
 box(x,0,z,.7,8,.7,'#302531','#815b48')
 box(x,0,z,1,1,1,'#685345','#45353a')
 box(x-side*.52,2,z,.15,1,.2,'#bc7e38','#513839')
 box(x-side*.52,3,z,.21,.46+.13*Math.sin(t*5+z),.22,'#ffd07b','#f88430')
 box(x-side*.8,3.8,z,1.1,2,.18,'#923044','#582437')
 }
 box(0,0,12,4,.42,2,'#795335','#b88748')
 box(0,.4,12,2.2,4,.5,'#a66e32','#643721')
 box(0,.5,11.5,1.75,3.6,.3,'#722535','#411b2a')
 const breathe=Math.sin(t*2)*.035
 box(0,.45,10.6,1.32,1.64+breathe,.8,'#2c595c','#152e39')
 box(0,1.95+breathe,10,.82,.92,.72,'#de9967','#925744')
 for(let side of [-1,1]){
 box(side*.41,2.28+breathe,9.8,.15,.64,.5,age>=60?'#d4d1bf':age>=45?'#928279':'#422c29','#594134')
 box(side*.18,2.44+breathe,9.56,.1,.065,.05,'#272332','#382d2d')
 box(side*.59,1,10,.26,1.1,.42,'#bd803a','#664732')
 }
 box(0,2.85+breathe,9.72,1,.2,.7,'#ebbe5e','#8c502d')
 for(let i=-2;i<=2;i++)box(i*.21,3+breathe,9.5,.12,.32-.06*Math.abs(i),.1,'#f9d575','#b07938')
 for(const f of faces.sort((a,b)=>b.depth-a.depth)){
 g.beginPath();for(const [x,y,z] of f.points)g.lineTo(380+640*((x-eye)/z+eye/11),177-640*(y-2.5)/z)
 g.closePath();g.fillStyle=f.color;g.fill()
 }
 if(!still)requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
