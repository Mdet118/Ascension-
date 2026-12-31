// Small pictures of a Lord or a champion, taken on the page he stands on: used by My Lord (game/lord/) and the Store (game/store/)
// R renderer, S scene, land what is hidden for the picture, me() the figure, t() the clock, back() the look he goes back to
(function(root){'use strict';root.LordPhoto=({R,S,land,me,t,back})=>{const T=root.THREE,N=176,rt=new T.WebGLRenderTarget(N,N,{samples:4}),eye=new T.PerspectiveCamera(20,1,.1,50),buf=new Uint8Array(N*N*4),sky=S.background,paper=new T.Color().setStyle('#bfe0d2',T.LinearSRGBColorSpace);
// q the look, y how far he turns, h how far below the top of his head, d how far away, f which part, cv the canvas to fill
function shoot(q,y,h,d,f,cv){const c=cv.getContext('2d'),far={tall:7.9,body:6.6,back:6.2,chest:4.2}[f],tall=q.legs*.94+1.02+.34*(q.head-1),at=far?tall*h:tall-h*q.head/1.42;me().look(q);me().step(t(),0,y,2.05);land.visible=false;S.background=paper;eye.position.set(0,at+.05,far||d*(.6+.28*q.head));eye.lookAt(0,at,0);R.setRenderTarget(rt);R.render(S,eye);R.readRenderTargetPixels(rt,0,0,N,N,buf);R.setRenderTarget(null);land.visible=true;S.background=sky;me().look(back());
 const im=c.createImageData(N,N);for(let r=0;r<N;r++)im.data.set(buf.subarray((N-1-r)*N*4,(N-r)*N*4),r*N*4);c.putImageData(im,0,0)}
// the portrait that is kept with the saved Lord
const UP={none:.13,wizard:-.12,horns:-.02},face=L=>{const c=document.createElement('canvas');c.width=c.height=N;me().calm();shoot(L,.35,UP[L.hat]===undefined?.09:UP[L.hat],L.hat==='wizard'?3.1:2.45,'lord',c);const w=c.toDataURL('image/webp',.86);return w.length<60000?w:c.toDataURL('image/jpeg',.86)};
return{N,shoot,face}}})(window);
