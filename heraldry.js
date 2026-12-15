'use strict';

// The saved faction index is stable across diplomacy pages and map sites.
// Reserve 0 for the player's crown. Ten divisions × ten charges cover
// all one hundred rivals even when their field colors are identical.
const bannerCache=new Map();
function factionColor(i){return 'hsl('+((i*137+8)%360)+' 76% 59%)'}
function realmFlag(key,color=key?factionColor(key-1):s.kingdom?.color||'#ffcf6a'){
  const cached=bannerCache.get(key);
  if(cached?.color===color)return cached.canvas;
  const canvas=document.createElement('canvas');
  canvas.width=96;canvas.height=64;
  const c=canvas.getContext('2d'),ink='#152335',gold='#ffdf86',ivory='#fff5ce';
  const i=Math.max(0,key-1),division=i%10,charge=(Math.floor(i/10)+i*3)%10;
  const poly=(points,fill)=>{
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=fill;c.fill();
  };
  c.fillStyle=color;c.fillRect(0,0,96,64);
  const contrast=division%2?ivory:ink;
  c.fillStyle=contrast;
  if(!key){c.fillStyle=ink;c.fillRect(0,0,96,12);c.fillRect(0,52,96,12)}
  else switch(division){
    case 0:c.fillRect(0,0,96,32);break;
    case 1:c.fillRect(0,0,48,64);break;
    case 2:poly([[0,0],[30,0],[96,48],[96,64],[66,64],[0,16]],ink);break;
    case 3:c.fillRect(0,0,48,32);c.fillRect(48,32,48,32);break;
    case 4:poly([[0,0],[60,32],[0,64]],ink);break;
    case 5:c.fillRect(0,23,96,18);c.fillRect(39,0,18,64);break;
    case 6:for(const x of [10,41,72])c.fillRect(x,0,14,64);break;
    case 7:for(const y of [8,40])c.fillRect(0,y,96,16);break;
    case 8:poly([[0,0],[96,64],[96,0],[0,64]],ink);break;
    case 9:poly([[0,48],[48,8],[96,48],[96,64],[48,27],[0,64]],ivory);break;
  }
  c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(2,2,92,60);
  c.translate(48,32);c.fillStyle=ink;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.fill();
  c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  c.fillStyle=ivory;
  if(!key)poly([[-17,-10],[-8,-2],[0,-15],[8,-2],[17,-10],[12,10],[-12,10]],gold);
  else switch(charge){
    case 0:poly([[0,-17],[13,0],[0,17],[-13,0]],ivory);break;
    case 1:c.fillRect(-4,-15,8,30);c.fillRect(-14,-7,28,8);break;
    case 2:case 3:case 4:{
      const points=[4,5,8][charge-2];
      poly(Array.from({length:points*2},(_,j)=>{
        const angle=j*Math.PI/points,r=j%2?7:18;
        return [Math.sin(angle)*r,-Math.cos(angle)*r];
      }),gold);break;
    }
    case 5:poly([[-15,12],[0,-15],[15,12],[0,5]],ivory);break;
    case 6:c.beginPath();c.arc(0,0,14,0,Math.PI*2);c.fill();c.fillStyle=ink;
      c.beginPath();c.arc(6,-4,12,0,Math.PI*2);c.fill();break;
    case 7:for(const [x,y] of [[0,-9],[-9,7],[9,7]]){
      c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();
    }break;
    case 8:c.lineWidth=6;c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.stroke();break;
    case 9:c.fillRect(-12,-7,24,19);for(const x of [-12,-3,6])c.fillRect(x,-13,6,7);
      c.fillStyle=ink;c.fillRect(-4,2,8,11);break;
  }
  bannerCache.set(key,{canvas,color});
  return canvas;
}
