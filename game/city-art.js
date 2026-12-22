// City art: the painted 2.5D look of a city (the inside view and siege battles). Pure drawing, no game state.
// Technique (oblique "cabinet" projection, as in classic 2.5D strategy maps): every building has a footprint on the ground
// (the tile it stands on) and a height. Its front (south) face is drawn standing up from the footprint's bottom edge, its roof
// or walkway is the footprint lifted by that height, and a soft shadow falls to the lower right (light from the upper left).
// Things are drawn back to front by their bottom edge (painter's order), so a tall keep correctly overlaps the tiles behind it.
// Tiers change material, not just size: 1 wattle and thatch, 2 timber frame and shingles, 3 stone and red tile,
// 4 dressed stone, slate and chimney smoke, 5 white stone, blue roof and gold trim. Palette: muted teal-greens and warm earth.
(function(root){
'use strict';
const TIER=[null,
  {wall:'#b39a73',wallD:'#8a7353',roof:'#c9a65b',roofD:'#a1803d',roofL:'#e0c27a',mat:'thatch'},
  {wall:'#ddcfae',wallD:'#b5a580',roof:'#93603e',roofD:'#6e4630',roofL:'#b07a52',mat:'shingle',beams:true},
  {wall:'#aba698',wallD:'#858072',roof:'#b2593c',roofD:'#87402b',roofL:'#cf7856',mat:'tile',stone:true,chimney:true},
  {wall:'#bcb7a9',wallD:'#938e80',roof:'#5b6882',roofD:'#455068',roofL:'#7a88a3',mat:'slate',stone:true,chimney:true,smoke:true},
  {wall:'#ded7c6',wallD:'#b5ad99',roof:'#3f5f95',roofD:'#2f4874',roofL:'#5f80b6',mat:'slate',stone:true,chimney:true,smoke:true,gold:true}];
const pal=l=>TIER[Math.max(1,Math.min(5,l||1))];
const h01=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};
function poly(ctx,pts,fill){ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}}
function rr(ctx,x,y,w,h,r,fill){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);if(fill){ctx.fillStyle=fill;ctx.fill()}}
// a soft shadow cast to the lower right of a footprint, longer for taller things
function shadow(ctx,px,py,w,h,H){ctx.fillStyle='rgba(18,26,16,.26)';poly(ctx,[px+w*.05,py,px+w,py,px+w+H*.55,py-h*.25,px+w+H*.55,py-h*.85,px+w,py-h*.6]);ctx.fill();
  ctx.fillStyle='rgba(18,26,16,.18)';rr(ctx,px-w*.04,py-h*.12,w*1.08,h*.2,h*.1);ctx.fill()}
// the standing front face of a building, with its material
function face(ctx,x,y,w,H,p,u,seed){ctx.fillStyle=p.wall;ctx.fillRect(x,y-H,w,H);
  const g=ctx.createLinearGradient(0,y-H,0,y);g.addColorStop(0,'rgba(255,240,210,.10)');g.addColorStop(.75,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.22)');ctx.fillStyle=g;ctx.fillRect(x,y-H,w,H);
  ctx.strokeStyle=p.wallD;ctx.lineWidth=Math.max(1,u*.05);
  if(p.stone){const row=Math.max(3,u*.22);for(let yy=y-row,i=0;yy>y-H+1;yy-=row,i++){ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();
      for(let xx=x+((i%2)?row*.9:row*1.8);xx<x+w-2;xx+=row*1.8){ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx,yy+row);ctx.stroke()}}}
  else if(p.beams){ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1.5,u*.09);ctx.strokeRect(x+1,y-H+1,w-2,H-2);ctx.beginPath();ctx.moveTo(x,y-H*.52);ctx.lineTo(x+w,y-H*.52);
    for(let k=1;k<4;k++){const xx=x+w*k/4;ctx.moveTo(xx,y-H);ctx.lineTo(xx,y)}ctx.moveTo(x,y-H);ctx.lineTo(x+w/4,y-H*.52);ctx.moveTo(x+w,y-H);ctx.lineTo(x+w*.75,y-H*.52);ctx.stroke()}
  else{ctx.strokeStyle='rgba(90,66,40,.45)';for(let i=0;i<7;i++){const xx=x+w*(.08+.84*h01(seed+i,3)),yy=y-H*(.2+.6*h01(seed,i));ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+u*.25,yy+u*.06);ctx.stroke()}}}
function door(ctx,cx,y,dw,dh,u){ctx.fillStyle='#3a2616';rr(ctx,cx-dw/2,y-dh,dw,dh,[dw/2,dw/2,0,0]);ctx.fill();ctx.strokeStyle='rgba(255,220,160,.25)';ctx.lineWidth=Math.max(1,u*.04);ctx.beginPath();ctx.moveTo(cx,y-dh+dw*.4);ctx.lineTo(cx,y);ctx.stroke()}
function win(ctx,x,y,s,lit){ctx.fillStyle='#4a3a26';ctx.fillRect(x-1,y-1,s+2,s+2);ctx.fillStyle=lit?'#f0cf7c':'#2c3a44';ctx.fillRect(x,y,s,s);ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(x,y,s*.45,s*.45)}
// a gable roof seen from above at a tilt: back slope dark, front slope lit, ridge raised, eaves overhanging; texture by material
function gable(ctx,x,yTop,w,h,u,p,t,seed){const o=u*.16,rh=Math.min(h*.35,u*.55),ry=yTop+h*.42;
  poly(ctx,[x-o,yTop,x+w+o,yTop,x+w+o,ry-rh,x-o,ry-rh],p.roofD);
  poly(ctx,[x-o,ry-rh,x+w+o,ry-rh,x+w+o,yTop+h+o*.6,x-o,yTop+h+o*.6],p.roof);
  const y0=ry-rh,y1=yTop+h+o*.6;ctx.save();ctx.beginPath();ctx.rect(x-o,y0,w+2*o,y1-y0);ctx.clip();ctx.lineWidth=Math.max(1,u*.05);
  if(p.mat==='thatch'){ctx.strokeStyle=p.roofL;for(let i=0;i<w*1.6/Math.max(1,u*.1);i++){const xx=x-o+h01(seed+i,5)*(w+2*o),yy=y0+h01(i,seed+9)*(y1-y0);ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+u*.03,yy+u*.22);ctx.stroke()}
    ctx.strokeStyle=p.roofD;for(let yy=y0+(y1-y0)*.33;yy<y1;yy+=(y1-y0)*.33){ctx.beginPath();ctx.moveTo(x-o,yy);ctx.quadraticCurveTo(x+w/2,yy+u*.06,x+w+o,yy);ctx.stroke()}}
  else{const row=Math.max(3,u*(p.mat==='tile'?.2:.17));ctx.strokeStyle=p.roofD;
    for(let yy=y0+row,i=0;yy<y1;yy+=row,i++){ctx.beginPath();ctx.moveTo(x-o,yy);ctx.lineTo(x+w+o,yy);ctx.stroke();
      if(p.mat==='tile'){ctx.fillStyle=p.roofL;for(let xx=x-o+((i%2)?row*.5:0);xx<x+w+o;xx+=row){ctx.beginPath();ctx.arc(xx+row/2,yy-row*.15,row*.38,Math.PI,0);ctx.fill()}}
      else for(let xx=x-o+((i%2)?row*.6:0);xx<x+w+o;xx+=row*1.2){ctx.beginPath();ctx.moveTo(xx,yy-row);ctx.lineTo(xx,yy);ctx.stroke()}}}
  ctx.restore();
  ctx.fillStyle=p.gold?'#d9b24a':'rgba(40,24,12,.55)';ctx.fillRect(x-o,ry-rh-Math.max(1,u*.05),w+2*o,Math.max(2,u*.1));   // ridge cap
  ctx.fillStyle='rgba(30,18,8,.45)';ctx.fillRect(x-o,y1-Math.max(1,u*.05),w+2*o,Math.max(1.5,u*.07));                  // eave line
  return{ry:ry-rh,y1}}
// while a city is being baked (CityArt.collect is a list) smoke is recorded instead of drawn, so it can be animated on top
function smoke(ctx,x,y,u,t){if(CityArt.collect&&ctx!==CityArt.live){CityArt.collect.push({x,y,u});return}for(let i=0;i<4;i++){const f=((t*.35+i*.25)%1),r=u*(.12+f*.3);ctx.fillStyle='rgba(225,225,220,'+(.45*(1-f))+')';ctx.beginPath();ctx.arc(x+Math.sin(t*1.3+i)*u*.15+f*u*.3,y-f*u*1.6,r,0,7);ctx.fill()}}
function banner(ctx,x,y,u,col,t){ctx.fillStyle='#5a3a24';ctx.fillRect(x-u*.03,y-u*1.3,Math.max(1.5,u*.06),u*1.3);const wv=Math.sin((t||0)*3+x)*u*.06;
  poly(ctx,[x,y-u*1.3,x+u*.55,y-u*1.18+wv,x,y-u*.95],col||'#c9a24a')}
// ---- houses and generic buildings
function house(ctx,px,py,w,h,u,lvl,seed,t,opt){const p=Object.assign({},pal(lvl),opt&&opt.pal||{}),H=u*(.55+.13*((lvl||1)-1))*(opt&&opt.tall||1);
  shadow(ctx,px,py,w,h,H+u*.6);face(ctx,px,py,w,H,p,u,seed);
  const dw=Math.min(w*.24,u*.42);door(ctx,px+w*(opt&&opt.doorAt||.5),py,dw,Math.min(H*.7,u*.62),u);
  if(lvl>=2){const s=Math.max(3,Math.min(u*.22,H*.28));win(ctx,px+w*.14,py-H*.72,s,lvl>=4);if(w>u*1.1)win(ctx,px+w*.86-s,py-H*.72,s,lvl>=4)}
  const r=gable(ctx,px,py-H-h,w,h,u,p,t,seed);
  if(p.chimney){const cx=px+w*.74,cy=r.ry+u*.05;ctx.fillStyle=p.wallD;ctx.fillRect(cx,cy-u*.38,u*.2,u*.42);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(cx,cy-u*.38,u*.2,u*.06);if(p.smoke)smoke(ctx,cx+u*.1,cy-u*.4,u,t)}
  return{H,top:r.ry}}
// the keep (town hall): wooden great hall at tier 1; stone keep from tier 2, turrets from 3, banners from 4, spires at 5
function keep(ctx,px,py,w,h,u,lvl,t){lvl=lvl||1;const p=pal(lvl);
  if(lvl===1){house(ctx,px,py,w,h,u,1,77,t,{tall:1.5});banner(ctx,px+w*.5,py-h-u*1.2,u,'#c9a24a',t);return}
  const tw=w*.62,tx=px+(w-tw)/2,TH=u*(1.9+.4*(lvl-2)),annexH=u*(.8+.1*lvl);
  shadow(ctx,px,py,w,h,TH+u);
  // front annex hall with a roof, then the tall keep tower behind it
  const ty0=py-h*.38;face(ctx,tx,ty0,tw,TH,p,u,91);
  const topY=ty0-TH-h*.62;ctx.fillStyle=p.wallD;ctx.fillRect(tx,topY,tw,h*.62);ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(tx+u*.12,topY+u*.12,tw-u*.24,h*.62-u*.24);
  const m=Math.max(3,u*.2);for(let xx=tx;xx<tx+tw-1;xx+=m*2){ctx.fillStyle=p.wall;ctx.fillRect(xx,ty0-TH-m,m,m);ctx.fillStyle=p.wallD;ctx.fillRect(xx,ty0-TH-m*.2,m,m*.2)}
  for(let i=0;i<Math.min(3,lvl-1);i++)win(ctx,tx+tw*(.2+.3*i),ty0-TH*.62,Math.max(3,u*.2),lvl>=4);
  if(lvl>=5){const sp=(x2)=>{poly(ctx,[x2-u*.35,topY+u*.2,x2,topY-u*1.4,x2+u*.35,topY+u*.2],p.roof);ctx.fillStyle='#d9b24a';ctx.fillRect(x2-1,topY-u*1.7,2,u*.35)};sp(tx+tw*.25);sp(tx+tw*.75)}
  if(lvl>=4)banner(ctx,tx+tw*.5,topY+u*.1,u,lvl>=5?'#2f4874':'#8a2f2f',t);else banner(ctx,tx+tw*.5,topY+u*.1,u,'#c9a24a',t);
  house(ctx,px,py,w,h*.38,u,lvl,55,t,{tall:annexH/(u*(.55+.13*(lvl-1)))});
  if(lvl>=3)for(const cx of[px+u*.15,px+w-u*.15])turret(ctx,cx,py-h*.1,u*.42,u*(1.3+.2*lvl),p,u,t)}
function turret(ctx,cx,by,r,H,p,u,t){const g=ctx.createLinearGradient(cx-r,0,cx+r,0);g.addColorStop(0,p.wall);g.addColorStop(1,p.wallD);ctx.fillStyle=g;ctx.fillRect(cx-r,by-H,r*2,H);
  ctx.fillStyle=p.wallD;ctx.beginPath();ctx.ellipse(cx,by,r,r*.4,0,0,Math.PI);ctx.fill();
  poly(ctx,[cx-r*1.2,by-H,cx,by-H-r*2.6,cx+r*1.2,by-H],p.roof);poly(ctx,[cx,by-H-r*2.6,cx+r*1.2,by-H,cx+r*.2,by-H],p.roofD)}
// ---- walls, towers and the gate
function wall(ctx,px,py,w,h,u,stone){const horiz=w>=h,H=u*(stone?1.25:1.1);
  if(!stone){palisade(ctx,px,py,w,h,u,H,horiz);return}
  const top='#c6c1b4',front='#9a958a',dark='#6f6b62';
  ctx.fillStyle='rgba(18,26,16,.25)';ctx.fillRect(px+u*.15,py-h*.5,w+H*.4,h*.7);
  if(horiz){ctx.fillStyle=front;ctx.fillRect(px,py-H,w,H);face(ctx,px,py,w,H,{wall:front,wallD:dark,stone:true},u,1);
    ctx.fillStyle=top;ctx.fillRect(px,py-H-h,w,h);ctx.fillStyle='rgba(0,0,0,.08)';ctx.fillRect(px,py-H-h,w,h*.35);
    merlons(ctx,px,py-H,w,u,top,dark);merlons(ctx,px,py-H-h+Math.max(3,u*.24)*.9,w,u,'#b3aea1',dark)}
  else{ctx.fillStyle=top;ctx.fillRect(px,py-h-H,w,h);ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(px+w*.62,py-h-H,w*.38,h);
    const m=Math.max(3,u*.22);for(let yy=py-h-H;yy<py-H-m;yy+=m*2){ctx.fillStyle=top;ctx.fillRect(px-1,yy-m*.6,w*.28,m*.9);ctx.fillRect(px+w*.72+1,yy-m*.6,w*.28,m*.9);ctx.fillStyle=dark;ctx.fillRect(px-1,yy+m*.2,w*.28,m*.12);ctx.fillRect(px+w*.72+1,yy+m*.2,w*.28,m*.12)}
    face(ctx,px,py,w,H,{wall:front,wallD:dark,stone:true},u,2)}}
function merlons(ctx,x,y,w,u,c1,c2){const m=Math.max(3,u*.24);for(let xx=x;xx<x+w-m*.5;xx+=m*2){ctx.fillStyle=c1;ctx.fillRect(xx,y-m*.9,m,m*.9);ctx.fillStyle=c2;ctx.fillRect(xx,y-m*.15,m,m*.15)}}
function palisade(ctx,px,py,w,h,u,H,horiz){ctx.fillStyle='rgba(18,26,16,.22)';ctx.fillRect(px+u*.1,py-h*.4,w+H*.35,h*.6);
  const lw=Math.max(3,u*.26),log=(x,y,hh,i)=>{ctx.fillStyle=i%2?'#7a5638':'#6a4a30';ctx.fillRect(x,y-hh,lw,hh);poly(ctx,[x,y-hh,x+lw/2,y-hh-lw*.9,x+lw,y-hh],'#8a6646');ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+lw*.7,y-hh,lw*.3,hh)};
  if(horiz){for(let x=px,i=0;x<px+w-1;x+=lw,i++)log(x,py,H,i);ctx.fillStyle='rgba(40,26,14,.6)';ctx.fillRect(px,py-H*.55,w,Math.max(1.5,u*.07));ctx.fillRect(px,py-H*.2,w,Math.max(1.5,u*.07))}
  else{for(let y=py-h,i=0;y<py;y+=lw*.8,i++){ctx.fillStyle=i%2?'#7a5638':'#6a4a30';ctx.beginPath();ctx.ellipse(px+w/2,y-H+lw*.4,w*.42,lw*.45,0,0,7);ctx.fill();ctx.strokeStyle='rgba(40,26,14,.5)';ctx.lineWidth=1;ctx.stroke()}
    for(let x=px,i=0;x<px+w-1;x+=lw,i++)log(x,py,H,i)}}
function tower(ctx,px,py,w,h,u,lvl,t,stone){lvl=lvl||1;const cx=px+w/2,by=py-h*.35,r=Math.min(w,h)*.46,H=u*(2.1+.3*(lvl-1)),p=pal(Math.max(lvl,stone?3:1));
  ctx.fillStyle='rgba(18,26,16,.28)';ctx.beginPath();ctx.ellipse(cx+H*.3,by+r*.1,r*1.2+H*.25,r*.55,0,0,7);ctx.fill();
  const wallC=stone?'#a9a497':'#7a5638',wallD2=stone?'#77736a':'#553a24',g=ctx.createLinearGradient(cx-r,0,cx+r,0);g.addColorStop(0,wallC);g.addColorStop(.55,wallC);g.addColorStop(1,wallD2);
  ctx.fillStyle=g;ctx.fillRect(cx-r,by-H,r*2,H);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,by,r,r*.42,0,0,Math.PI);ctx.fill();
  if(stone){ctx.strokeStyle='rgba(60,56,48,.5)';ctx.lineWidth=1;for(let yy=by-u*.3;yy>by-H;yy-=u*.3){ctx.beginPath();ctx.ellipse(cx,yy,r,r*.42,0,0,Math.PI);ctx.stroke()}}
  win(ctx,cx-u*.08,by-H*.6,Math.max(3,u*.16),lvl>=4);
  // crenellated top ring and a cone roof in the tier's roof colour
  ctx.fillStyle=stone?'#c6c1b4':'#8a6646';ctx.beginPath();ctx.ellipse(cx,by-H,r*1.12,r*.5,0,0,7);ctx.fill();
  for(let i=0;i<6;i++){const a=Math.PI*(i/5),mx=cx-Math.cos(a)*r*1.02;ctx.fillStyle=stone?'#b3aea1':'#7a5638';ctx.fillRect(mx-u*.09,by-H+Math.sin(a)*r*.42-u*.22,u*.18,u*.24)}
  poly(ctx,[cx-r*1.15,by-H-u*.1,cx,by-H-r*2.4-u*.2,cx+r*1.15,by-H-u*.1],p.roof);poly(ctx,[cx,by-H-r*2.4-u*.2,cx+r*1.15,by-H-u*.1,cx+r*.25,by-H-u*.1],p.roofD);
  banner(ctx,cx,by-H-r*2.3,u,lvl>=5?'#2f4874':'#c9a24a',t)}
// the gatehouse: an arch in a block a little taller than the walls; open in peace, barred doors when shut for a siege
function gate(ctx,px,py,w,h,u,lvl,stone,state){const H=u*(stone?1.65:1.35),front=stone?'#9a958a':'#6a4a30',dark=stone?'#6f6b62':'#4a3220',top=stone?'#c6c1b4':'#8a6646';
  ctx.fillStyle='rgba(18,26,16,.26)';ctx.fillRect(px+u*.2,py-h*.5,w+H*.45,h*.7);
  if(stone)face(ctx,px,py,w,H,{wall:front,wallD:dark,stone:true},u,4);else{for(let x=px,i=0;x<px+w-1;x+=u*.26,i++){ctx.fillStyle=i%2?'#7a5638':'#6a4a30';ctx.fillRect(x,py-H,u*.26,H)}}
  ctx.fillStyle=top;ctx.fillRect(px,py-H-h,w,h);ctx.fillStyle='rgba(0,0,0,.1)';ctx.fillRect(px,py-H-h,w,h*.3);merlons(ctx,px,py-H,w,u,top,dark);
  const aw=Math.min(w*.62,u*1.1),ah=H*.78,ax=px+(w-aw)/2;ctx.fillStyle='#22180f';rr(ctx,ax,py-ah,aw,ah,[aw/2,aw/2,0,0]);ctx.fill();
  if(state==='shut'){ctx.fillStyle='#5a3c22';rr(ctx,ax+2,py-ah+2,aw-4,ah-2,[aw/2,aw/2,0,0]);ctx.fill();ctx.strokeStyle='#3a2616';ctx.lineWidth=Math.max(1,u*.05);
    for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(ax+aw*i/4,py-ah*.95);ctx.lineTo(ax+aw*i/4,py);ctx.stroke()}ctx.strokeStyle='#3a3f48';ctx.lineWidth=Math.max(2,u*.1);
    for(const f of[.35,.7]){ctx.beginPath();ctx.moveTo(ax+2,py-ah*f);ctx.lineTo(ax+aw-2,py-ah*f);ctx.stroke()}}
  else{ctx.fillStyle='rgba(160,140,100,.35)';ctx.fillRect(ax+aw*.15,py-u*.08,aw*.7,u*.08)}}
// ---- work buildings: each reads as what it is
function work(ctx,name,px,py,w,h,u,lvl,t){lvl=lvl||1;
  if(name==='Quarry'){quarry(ctx,px,py,w,h,u,lvl);return}
  if(name==='Mine'){mine(ctx,px,py,w,h,u,lvl);return}
  if(name==='Lumbermill'){house(ctx,px,py,w*.72,h*.8,u,lvl,13,t);logs(ctx,px+w*.62,py,w*.4,u);return}
  if(name==='Academy'){house(ctx,px,py,w,h,u,Math.max(lvl,3),21,t,{pal:{roof:'#4e5f94',roofD:'#3a4874',roofL:'#6f80b6',mat:'slate'},tall:1.25});return}
  if(name==='Tavern'){const r=house(ctx,px,py,w,h,u,Math.max(2,lvl),33,t,{doorAt:.35});sign(ctx,px+w*.78,py-r.H*.75,u,'#c98a2a');return}
  if(name==='Barracks'){house(ctx,px,py,w,h,u,Math.max(2,lvl),41,t,{pal:{roof:'#8a2f2f',roofD:'#6a2222',roofL:'#a84444',mat:'tile'}});shield(ctx,px+w*.5,py-h*.02-u*.75,u);return}
  if(name==='Warehouse'){house(ctx,px,py,w,h,u,lvl,53,t,{pal:{roof:'#7a5a36',roofD:'#5a4026',roofL:'#94704a',mat:'shingle'}});crates(ctx,px+w*.7,py+u*.05,u);return}
  house(ctx,px,py,w,h,u,lvl,61,t)}
function sign(ctx,x,y,u,col){ctx.strokeStyle='#3a2616';ctx.lineWidth=Math.max(1,u*.05);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u*.35,y);ctx.stroke();ctx.fillStyle=col;rr(ctx,x+u*.12,y+u*.04,u*.28,u*.24,u*.05);ctx.fill()}
function shield(ctx,x,y,u){poly(ctx,[x-u*.18,y,x+u*.18,y,x+u*.18,y+u*.2,x,y+u*.36,x-u*.18,y+u*.2],'#c9a24a');poly(ctx,[x-u*.1,y+u*.05,x+u*.1,y+u*.05,x+u*.1,y+u*.18,x,y+u*.27,x-u*.1,y+u*.18],'#8a2f2f')}
function crates(ctx,x,y,u){for(const[dx,dy,c]of[[0,0,'#9a7448'],[u*.3,0,'#8a6640'],[u*.15,-u*.28,'#a8804f']]){ctx.fillStyle=c;ctx.fillRect(x+dx,y+dy-u*.28,u*.28,u*.28);ctx.strokeStyle='rgba(50,30,15,.6)';ctx.lineWidth=1;ctx.strokeRect(x+dx,y+dy-u*.28,u*.28,u*.28)}}
function logs(ctx,x,y,w,u){for(let r=0;r<3;r++)for(let i=0;i<3-r;i++){const cx=x+i*u*.26+r*u*.13,cy=y-u*.14-r*u*.22;ctx.fillStyle='#7a5638';ctx.beginPath();ctx.arc(cx,cy,u*.13,0,7);ctx.fill();ctx.fillStyle='#c9a274';ctx.beginPath();ctx.arc(cx,cy,u*.08,0,7);ctx.fill()}}
function quarry(ctx,px,py,w,h,u,lvl){ctx.fillStyle='#7d786c';rr(ctx,px+w*.05,py-h*.92,w*.9,h*.85,u*.3);ctx.fill();ctx.fillStyle='#5f5b52';rr(ctx,px+w*.18,py-h*.75,w*.64,h*.5,u*.2);ctx.fill();
  for(let i=0;i<3+lvl;i++){const x=px+w*(.12+.7*h01(i,7)),y=py-h*(.15+.65*h01(i,11)),s=u*(.22+.1*h01(i,13));ctx.fillStyle='#b8b3a6';ctx.fillRect(x,y-s,s*1.3,s);ctx.fillStyle='#8f8a7e';ctx.fillRect(x,y-s*.3,s*1.3,s*.3)}
  ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1.5,u*.07);ctx.beginPath();ctx.moveTo(px+w*.75,py-h*.1);ctx.lineTo(px+w*.85,py-h-u*.6);ctx.lineTo(px+w*.45,py-h*.6);ctx.stroke()}
function mine(ctx,px,py,w,h,u,lvl){poly(ctx,[px,py,px+w*.1,py-h*.7,px+w*.45,py-h-u*.5,px+w*.85,py-h*.6,px+w,py],'#7a6a58');poly(ctx,[px+w*.45,py-h-u*.5,px+w*.85,py-h*.6,px+w,py,px+w*.55,py],'#5e5244');
  ctx.fillStyle='#1d1610';rr(ctx,px+w*.32,py-u*.75,w*.32,u*.75,[u*.3,u*.3,0,0]);ctx.fill();ctx.strokeStyle='#6a4a30';ctx.lineWidth=Math.max(2,u*.09);ctx.strokeRect(px+w*.32,py-u*.75,w*.32,u*.75);
  ctx.fillStyle='#5a5a62';ctx.fillRect(px+w*.68,py-u*.3,u*.4,u*.22);ctx.fillStyle='#3a3a40';ctx.beginPath();ctx.arc(px+w*.72,py-u*.06,u*.07,0,7);ctx.arc(px+w*.68+u*.34,py-u*.06,u*.07,0,7);ctx.fill();
  if(lvl>=3){ctx.fillStyle='#d9b24a';ctx.fillRect(px+w*.7,py-u*.38,u*.32,u*.1)}}
// ---- ground things
function farm(ctx,x,y,w,h,u,lvl,t){ctx.fillStyle='#7d6a3e';rr(ctx,x,y,w,h,u*.15);ctx.fill();const rows=Math.max(4,Math.round(w/(u*.42)));
  for(let i=0;i<rows;i++){const xx=x+w*(i+.5)/rows;ctx.strokeStyle='#5e4e2c';ctx.lineWidth=Math.max(1,u*.08);ctx.beginPath();ctx.moveTo(xx,y+h*.06);ctx.lineTo(xx,y+h*.94);ctx.stroke();
    ctx.strokeStyle=lvl>=2?'#d8bd5a':'#7fa04e';ctx.lineWidth=Math.max(1.5,u*.14);ctx.setLineDash([u*.12,u*.1]);ctx.beginPath();ctx.moveTo(xx+u*.08,y+h*.08);ctx.lineTo(xx+u*.08,y+h*.92);ctx.stroke();ctx.setLineDash([])}
  if(lvl>=3){ctx.strokeStyle='#6a4a30';ctx.lineWidth=Math.max(1,u*.06);ctx.strokeRect(x+1,y+1,w-2,h-2)}
  if(lvl>=4){ctx.fillStyle='#d8bd5a';ctx.beginPath();ctx.ellipse(x+w*.85,y+h*.82,u*.25,u*.18,0,0,7);ctx.fill();ctx.fillStyle='#b89a40';ctx.beginPath();ctx.ellipse(x+w*.85,y+h*.86,u*.25,u*.1,0,0,Math.PI);ctx.fill()}}
function garden(ctx,x,y,w,h,u){ctx.fillStyle='#6f9a4e';rr(ctx,x+u*.08,y+u*.08,w-u*.16,h-u*.16,u*.2);ctx.fill();ctx.strokeStyle='#4f7a3a';ctx.lineWidth=Math.max(2,u*.12);rr(ctx,x+u*.08,y+u*.08,w-u*.16,h-u*.16,u*.2);ctx.stroke();
  const cols=['#e3a1c2','#f1e3a0','#d96b6b','#b9a0e3'];for(let i=0;i<9;i++){ctx.fillStyle=cols[i%4];ctx.beginPath();ctx.arc(x+w*(.2+.6*h01(i,21)),y+h*(.2+.6*h01(i,23)),Math.max(2,u*.1),0,7);ctx.fill()}}
function well(ctx,px,py,u,lvl){const cx=px+u*.75,cy=py-u*.5;ctx.fillStyle='rgba(18,26,16,.25)';ctx.beginPath();ctx.ellipse(cx+u*.3,py,u*.9,u*.35,0,0,7);ctx.fill();
  ctx.fillStyle='#8f8a7e';ctx.fillRect(cx-u*.6,cy-u*.15,u*1.2,u*.45);ctx.beginPath();ctx.ellipse(cx,cy+u*.3,u*.6,u*.25,0,0,Math.PI);ctx.fill();ctx.fillStyle='#a9a497';ctx.beginPath();ctx.ellipse(cx,cy-u*.15,u*.6,u*.28,0,0,7);ctx.fill();
  ctx.fillStyle='#2f5a6e';ctx.beginPath();ctx.ellipse(cx,cy-u*.15,u*.4,u*.17,0,0,7);ctx.fill();
  if((lvl||1)>=2){ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1.5,u*.08);ctx.beginPath();ctx.moveTo(cx-u*.55,cy);ctx.lineTo(cx-u*.55,cy-u*.9);ctx.moveTo(cx+u*.55,cy);ctx.lineTo(cx+u*.55,cy-u*.9);ctx.stroke();poly(ctx,[cx-u*.75,cy-u*.85,cx,cy-u*1.3,cx+u*.75,cy-u*.85],'#93603e')}}
function tree(ctx,cx,py,u,s,seed,kind){s=s||1;ctx.fillStyle='rgba(18,26,16,.28)';ctx.beginPath();ctx.ellipse(cx+u*.45*s,py,u*.85*s,u*.3*s,0,0,7);ctx.fill();
  if(kind==='pine'){ctx.fillStyle='#4a3424';ctx.fillRect(cx-u*.06*s,py-u*.45*s,u*.12*s,u*.45*s);
    for(let k=0;k<3;k++){const bw=u*(.85-k*.2)*s,by=py-u*(.35+k*.65)*s,top=by-u*.95*s;poly(ctx,[cx-bw,by,cx,top,cx+bw,by],['#2f5a45','#36664c','#3d7253'][k]);poly(ctx,[cx,top,cx+bw,by,cx+bw*.15,by],['#22453a','#284e3f','#2d5744'][k])}}
  else{ctx.fillStyle='#4a3424';ctx.fillRect(cx-u*.07*s,py-u*.6*s,u*.14*s,u*.6*s);const c=[['#3f7050',-.3,-.95,.5],['#4a7d55',.28,-1.0,.48],['#55895c',0,-1.35,.55],['#6a9a64',-.12,-1.5,.25]];
    for(const[col,dx,dy,r]of c){ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx+u*dx*s,py+u*dy*s,u*r*s,0,7);ctx.fill()}}}
function rock(ctx,px,py,w,h,u){const cx=px+w/2,s=Math.min(w,h)*.42;ctx.fillStyle='rgba(18,26,16,.25)';ctx.beginPath();ctx.ellipse(cx+s*.4,py-h*.3,s*1.2,s*.45,0,0,7);ctx.fill();
  poly(ctx,[cx-s,py-h*.3,cx-s*.7,py-h*.3-s*.9,cx+s*.1,py-h*.3-s*1.15,cx+s*.9,py-h*.3-s*.6,cx+s,py-h*.3],'#8d897f');poly(ctx,[cx+s*.1,py-h*.3-s*1.15,cx+s*.9,py-h*.3-s*.6,cx+s,py-h*.3,cx+s*.15,py-h*.3],'#6f6b62');
  poly(ctx,[cx-s*.7,py-h*.3-s*.9,cx+s*.1,py-h*.3-s*1.15,cx-s*.05,py-h*.3-s*.75],'#aaa699')}
function site(ctx,px,py,w,h,u,label){ctx.fillStyle='rgba(140,112,72,.55)';rr(ctx,px,py-h,w,h,u*.15);ctx.fill();
  ctx.strokeStyle='#8a6646';ctx.lineWidth=Math.max(1.5,u*.08);const H=u*.9;for(const x of[px+w*.12,px+w*.88]){ctx.beginPath();ctx.moveTo(x,py-h*.2);ctx.lineTo(x,py-h*.2-H);ctx.stroke()}
  ctx.beginPath();ctx.moveTo(px+w*.12,py-h*.2-H);ctx.lineTo(px+w*.88,py-h*.2-H);ctx.moveTo(px+w*.12,py-h*.2-H*.5);ctx.lineTo(px+w*.88,py-h*.2-H*.5);ctx.moveTo(px+w*.12,py-h*.2);ctx.lineTo(px+w*.88,py-h*.2-H);ctx.stroke();
  for(let i=0;i<3;i++){ctx.fillStyle=i%2?'#c9a274':'#b48a5c';ctx.fillRect(px+w*.2,py-u*.12-i*u*.1,w*.5,u*.09)}
  if(label){ctx.font='bold '+Math.max(10,u*.5)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(30,20,10,.85)';ctx.strokeText(label,px+w/2,py-h*.2-H-u*.15);ctx.fillStyle='#ffe9a8';ctx.fillText(label,px+w/2,py-h*.2-H-u*.15)}}
function siteLabel(ctx,px,py,w,h,u,label){if(!label)return;ctx.font='bold '+Math.max(10,u*.5)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(30,20,10,.85)';ctx.strokeText(label,px+w/2,py-h*.75);ctx.fillStyle='#ffe9a8';ctx.fillText(label,px+w/2,py-h*.75)}
// ---- the painted ground, baked once per layout and size: muted teal-green fields, a packed-earth town inside the walls, roads from the gates to the keep
function ground(cv0,W,H,sx,sy,blocks,roads,stone){const c=cv0||document.createElement('canvas');c.width=Math.max(1,Math.round(W*sx));c.height=Math.max(1,Math.round(H*sy));const g=c.getContext('2d');
  const bg=g.createLinearGradient(0,0,c.width,c.height);bg.addColorStop(0,'#5e7f57');bg.addColorStop(1,'#4f7056');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  const N=Math.round(c.width*c.height/900);const cols=['rgba(38,62,44,.10)','rgba(120,150,95,.10)','rgba(70,110,95,.10)','rgba(150,150,90,.07)'];
  for(let i=0;i<N;i++){const x=h01(i,3)*c.width,y=h01(i,7)*c.height,r=sx*(.4+h01(i,1)*1.6);g.fillStyle=cols[i%4];g.beginPath();g.ellipse(x,y,r,r*(.5+h01(i,2)*.4),0,0,7);g.fill()}
  // the town floor inside the walls
  const fort=blocks.filter(r=>r.t==='wall'||r.t==='palisade'||r.t==='tower'||r.t==='gate');
  if(fort.length){const x0=Math.min(...fort.map(r=>r.x)),y0=Math.min(...fort.map(r=>r.y)),x1=Math.max(...fort.map(r=>r.x+r.w)),y1=Math.max(...fort.map(r=>r.y+r.h));
    g.fillStyle='rgba(140,122,86,.42)';rr(g,(x0+.5)*sx,(y0+.5)*sy,(x1-x0-1)*sx,(y1-y0-1)*sy,sx*.8);g.fill();
    for(let i=0;i<N/3;i++){const x=(x0+h01(i,31)*(x1-x0))*sx,y=(y0+h01(i,37)*(y1-y0))*sy;g.fillStyle=i%2?'rgba(90,70,45,.10)':'rgba(190,170,130,.10)';g.beginPath();g.arc(x,y,sx*(.15+h01(i,41)*.35),0,7);g.fill()}
    const kp=!roads&&blocks.find(r=>r.t==='keep');if(kp){const kx=(kp.x+kp.w/2)*sx,ky=(kp.y+kp.h/2)*sy;
      for(const gt of blocks.filter(r=>r.t==='gate')){const gx=(gt.x+gt.w/2)*sx,gy=(gt.y+gt.h/2)*sy;
        // outward road beyond the gate, then a bending road in to the keep
        const ox=gx-(kx-gx)*.9,oy=gy-(ky-gy)*.9;for(const[wid,col]of[[sx*1.25,'rgba(120,98,66,.75)'],[sx*.95,'rgba(170,146,104,.85)']]){g.strokeStyle=col;g.lineWidth=wid;g.lineCap='round';g.beginPath();g.moveTo(ox,oy);g.lineTo(gx,gy);g.quadraticCurveTo((gx+kx)/2+(ky-gy)*.12,(gy+ky)/2,kx,ky);g.stroke()}
        for(let i=0;i<40;i++){const f=i/40,x=gx+(kx-gx)*f+(h01(i,51)-.5)*sx*.6,y=gy+(ky-gy)*f+(h01(i,53)-.5)*sx*.6;g.fillStyle='rgba(205,188,150,.55)';g.beginPath();g.arc(x,y,sx*.09,0,7);g.fill()}}}}
  // winding roads given as smoothed polylines in field units: main streets wider (cobbled in a stone town), lanes narrower
  if(roads)for(const pass of[0,1,2])for(const rd of roads){const pts=rd.pts;if(pts.length<2)continue;const wid=(rd.main?.95:.55)*sx;
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=pass===0?'rgba(96,78,52,.55)':pass===1?(rd.main&&stone?'rgba(168,156,132,.95)':'rgba(170,146,104,.92)'):'rgba(0,0,0,0)';g.lineWidth=pass===0?wid*1.3:wid;
    if(pass<2){g.beginPath();g.moveTo(pts[0].x*sx,pts[0].y*sy);for(let i=1;i<pts.length-1;i++){const mx=(pts[i].x+pts[i+1].x)/2,my=(pts[i].y+pts[i+1].y)/2;g.quadraticCurveTo(pts[i].x*sx,pts[i].y*sy,mx*sx,my*sy)}const L=pts[pts.length-1];g.lineTo(L.x*sx,L.y*sy);g.stroke()}
    else{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*(rd.main&&stone?4:2.2));for(let j=0;j<n;j++){const f=j/n,x=(a.x+(b.x-a.x)*f)*sx+(h01(i*31+j,71)-.5)*wid*.7,y=(a.y+(b.y-a.y)*f)*sy+(h01(i*37+j,73)-.5)*wid*.7;
      g.fillStyle=rd.main&&stone?'rgba(120,112,98,.55)':'rgba(205,188,150,.5)';g.beginPath();g.ellipse(x,y,sx*(rd.main&&stone?.11:.07),sx*(rd.main&&stone?.08:.05),0,0,7);g.fill()}}}}
  // grass tufts
  g.strokeStyle='rgba(30,52,34,.35)';g.lineWidth=Math.max(1,sx*.05);for(let i=0;i<N/2;i++){const x=h01(i,61)*c.width,y=h01(i,67)*c.height;g.beginPath();g.moveTo(x,y);g.lineTo(x-sx*.08,y-sx*.22);g.moveTo(x,y);g.lineTo(x+sx*.06,y-sx*.25);g.stroke()}
  return c}
// a fenced vegetable plot or kitchen garden beside a house
function yard(ctx,x,y,w,h,u,seed){ctx.fillStyle='rgba(96,74,44,.55)';rr(ctx,x,y,w,h,u*.12);ctx.fill();const rows=3+Math.floor(h01(seed,3)*2);
  for(let i=0;i<rows;i++){const yy=y+h*(i+.5)/rows;ctx.strokeStyle=h01(seed,i)<.5?'#7fa04e':'#98b45a';ctx.lineWidth=Math.max(1.5,u*.12);ctx.setLineDash([u*.1,u*.08]);ctx.beginPath();ctx.moveTo(x+w*.1,yy);ctx.lineTo(x+w*.9,yy);ctx.stroke();ctx.setLineDash([])}
  ctx.strokeStyle='#7a5a3a';ctx.lineWidth=Math.max(1,u*.05);ctx.strokeRect(x,y,w,h);for(let xx=x;xx<=x+w;xx+=u*.35){ctx.fillStyle='#6a4a30';ctx.fillRect(xx-1,y+h-u*.18,Math.max(2,u*.06),u*.2)}}
// small life beside work buildings: hay, logs, stone blocks, crates and a cart, barrels and a bench, training posts
function props(ctx,kind,cx,by,u,seed){ctx.fillStyle='rgba(18,26,16,.22)';ctx.beginPath();ctx.ellipse(cx+u*.2,by,u*.75,u*.22,0,0,7);ctx.fill();
  if(kind==='hay'){for(const[dx,s2]of[[-.3,.8],[.35,.65]]){ctx.fillStyle='#d8bd5a';ctx.beginPath();ctx.ellipse(cx+dx*u,by-u*.25*s2,u*.32*s2,u*.3*s2,0,0,7);ctx.fill();ctx.fillStyle='#b89a40';ctx.beginPath();ctx.ellipse(cx+dx*u,by-u*.12*s2,u*.32*s2,u*.14*s2,0,0,Math.PI);ctx.fill()}}
  else if(kind==='logs')logs(ctx,cx-u*.4,by,u,u);
  else if(kind==='stone'){for(let i=0;i<4;i++){const x=cx+(i%2-.5)*u*.45,y=by-Math.floor(i/2)*u*.25;ctx.fillStyle=i%2?'#b8b3a6':'#a9a497';ctx.fillRect(x-u*.2,y-u*.22,u*.4,u*.22);ctx.fillStyle='#8f8a7e';ctx.fillRect(x-u*.2,y-u*.05,u*.4,u*.05)}}
  else if(kind==='cart'){ctx.fillStyle='#8a6646';ctx.fillRect(cx-u*.45,by-u*.42,u*.8,u*.25);ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1.5,u*.06);ctx.beginPath();ctx.moveTo(cx+u*.35,by-u*.3);ctx.lineTo(cx+u*.75,by-u*.18);ctx.stroke();
    ctx.fillStyle='#4a3424';for(const dx of[-.28,.2]){ctx.beginPath();ctx.arc(cx+dx*u,by-u*.12,u*.13,0,7);ctx.fill()}ctx.fillStyle='#d8bd5a';ctx.fillRect(cx-u*.38,by-u*.55,u*.6,u*.14)}
  else if(kind==='barrels'){for(const dx of[-.3,.05,.4]){ctx.fillStyle='#7a5638';rr(ctx,cx+dx*u-u*.15,by-u*.42,u*.3,u*.4,u*.08);ctx.fill();ctx.strokeStyle='#3a3f48';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+dx*u-u*.15,by-u*.3);ctx.lineTo(cx+dx*u+u*.15,by-u*.3);ctx.moveTo(cx+dx*u-u*.15,by-u*.12);ctx.lineTo(cx+dx*u+u*.15,by-u*.12);ctx.stroke()}}
  else if(kind==='dummies'){for(const dx of[-.35,.35]){ctx.fillStyle='#6a4a30';ctx.fillRect(cx+dx*u-u*.03,by-u*.75,u*.06,u*.75);ctx.fillRect(cx+dx*u-u*.25,by-u*.6,u*.5,u*.06);ctx.fillStyle='#c9a274';ctx.beginPath();ctx.arc(cx+dx*u,by-u*.8,u*.11,0,7);ctx.fill();ctx.fillStyle='#b48a5c';ctx.fillRect(cx+dx*u-u*.12,by-u*.68,u*.24,u*.3)}}
  else crates(ctx,cx-u*.4,by,u)}
// animals around the town: drawn live each frame (deer graze and wander, rabbits hop)
function deer(ctx,x,y,u,face,t,moving){const s=u*.55,f=face<0?-1:1,leg=moving?Math.sin(t*9)*s*.12:0;ctx.fillStyle='rgba(18,26,16,.25)';ctx.beginPath();ctx.ellipse(x,y,s*.75,s*.2,0,0,7);ctx.fill();
  ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1.2,s*.09);ctx.beginPath();for(const lx of[-.35,-.15,.2,.4]){ctx.moveTo(x+lx*s*f,y-s*.55);ctx.lineTo(x+lx*s*f+(lx<0?leg:-leg),y)}ctx.stroke();
  ctx.fillStyle='#9a6a3e';ctx.beginPath();ctx.ellipse(x,y-s*.62,s*.55,s*.22,0,0,7);ctx.fill();ctx.fillStyle='#e8d8c0';ctx.beginPath();ctx.ellipse(x-s*.5*f,y-s*.64,s*.08,s*.08,0,0,7);ctx.fill();
  ctx.fillStyle='#9a6a3e';ctx.beginPath();ctx.ellipse(x+s*.55*f,y-s*.95,s*.14,s*.12,0,0,7);ctx.fill();ctx.fillRect(x+s*.38*f-(f<0?s*.12:0),y-s*.95,s*.12,s*.35);
  ctx.strokeStyle='#5a3a24';ctx.lineWidth=Math.max(1,s*.05);ctx.beginPath();ctx.moveTo(x+s*.55*f,y-s*1.05);ctx.lineTo(x+s*.5*f,y-s*1.3);ctx.moveTo(x+s*.6*f,y-s*1.05);ctx.lineTo(x+s*.72*f,y-s*1.28);ctx.stroke()}
function rabbit(ctx,x,y,u,face,hop){const s=u*.28,f=face<0?-1:1,yy=y-Math.max(0,hop)*u*.25;ctx.fillStyle='rgba(18,26,16,.22)';ctx.beginPath();ctx.ellipse(x,y,s*.6,s*.18,0,0,7);ctx.fill();
  ctx.fillStyle='#8a7a68';ctx.beginPath();ctx.ellipse(x,yy-s*.4,s*.55,s*.38,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(x+s*.45*f,yy-s*.75,s*.22,s*.2,0,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(x+s*.4*f,yy-s*1.1,s*.07,s*.26,-.2*f,0,7);ctx.fill();ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(x-s*.55*f,yy-s*.45,s*.13,0,7);ctx.fill()}
function walker(ctx,x,y,u,hue,t,moving){const s=u*.42,bob=moving?Math.abs(Math.sin(t*8))*s*.1:0;ctx.fillStyle='rgba(18,26,16,.25)';ctx.beginPath();ctx.ellipse(x,y,s*.35,s*.12,0,0,7);ctx.fill();
  ctx.fillStyle=['#7a5a3a','#5a7a4a','#8a4a4a','#4a5a8a'][hue%4];rr(ctx,x-s*.22,y-s*1.05-bob,s*.44,s*.8,s*.12);ctx.fill();ctx.fillStyle='#e0b890';ctx.beginPath();ctx.arc(x,y-s*1.2-bob,s*.18,0,7);ctx.fill();
  if(hue%3===0){ctx.fillStyle='#a08050';ctx.beginPath();ctx.ellipse(x,y-s*1.32-bob,s*.25,s*.08,0,0,7);ctx.fill()}}
// a soft glow under a selected building or spot (no squares)
function glow(ctx,cx,cy,rx,ry,t){const a=.55+.25*Math.sin(t*4);ctx.save();ctx.strokeStyle='rgba(255,226,138,'+a+')';ctx.lineWidth=Math.max(2,rx*.08);ctx.shadowColor='rgba(255,226,138,.9)';ctx.shadowBlur=rx*.35;
  ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,7);ctx.stroke();ctx.fillStyle='rgba(255,226,138,.12)';ctx.fill();ctx.restore()}
const CityArt={yard,props,deer,rabbit,walker,glow,collect:null,live:null,TIER,pal,shadow,face,gable,house,keep,wall,tower,gate,work,farm,garden,well,tree,rock,site,siteLabel,ground,banner,smoke};
if(typeof module!=='undefined'&&module.exports)module.exports=CityArt;else root.CityArt=CityArt;
})(typeof globalThis!=='undefined'?globalThis:this);
