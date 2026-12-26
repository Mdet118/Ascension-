const assert=require('node:assert/strict'),T=require('../game/siege/three.min'),make=require('../game/dynasty-rig')
for(const age of [35,45,60]){
 const m=make(T,age,age===45?'Lady Aveline Merrow':'Sir Roland Merrow')
 let n=0
 for(let i=0;i<100;i++){
 m.pose(i/15);m.scene.updateMatrixWorld();m.cam.updateMatrixWorld()
 m.scene.traverse(o=>{if(o.isMesh){assert(o.matrixWorld.elements.every(Number.isFinite));n++}})
 }
 assert(n>7000);m.dispose();console.log(age,n,'mesh transforms')
}
