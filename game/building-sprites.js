// Pre-rendered building sprites (tools/art/buildings.py -> game/art/b-*.webp): 16 kinds x tiers 1-5 (+ fields, yards, construction sites, props) x intact / damaged / ruin.
// BSprite.draw returns false until the atlas has loaded, so the caller can fall back to the hand-drawn art in city-art.js for a moment.
// Damaged and ruin atlases are fetched the first time something is damaged. BSprite.version() changes when an atlas arrives (baked towns re-bake).
(function(root){
  const A=root.B_ATLAS,PATH=root.ASCENSION_BART||'art/',img={},st={ok:0,dmg:0,ruin:0};let ver=0;const stats={};
  function load(k){if(!A||st[k])return;st[k]=1;const i=new Image();i.onload=()=>{img[k]=i;st[k]=2;ver++};i.onerror=()=>{st[k]=3};i.src=PATH+A[k].image}
  const NAME={Lumbermill:'lumbermill',Quarry:'quarry',Mine:'mine',Tavern:'tavern',Academy:'academy',Farm:'farm',Barracks:'barracks',Warehouse:'warehouse',Well:'well',Garden:'garden',House:'house',Hall:'hall',Watchtower:'watchtower'};
  // block type (city layout) -> sprite kind
  const KIND={house:'house',keep:'hall',barracks:'barracks',warehouse:'warehouse',well:'well',garden:'garden',farm:'farm',tower:'watchtower',platform:'watchtower',gate:'gate',field:'field',yard:'yard'};
  // footprint width of each kind in sprite units (tiles); used to size sprites to the block they stand on
  const NOM={house:1.0,hall:1.5,farm:1.1,lumbermill:1.1,quarry:1.2,mine:1.0,warehouse:1.2,well:.5,garden:1.0,barracks:1.25,academy:1.0,tavern:1.1,watchtower:.55,wall:1,wallv:1,gate:1.5,gatev:1.5,field:1.2,yard:1.2,site1:1.3,site2:1.3,site3:1.4,prop_hay:.9,prop_logs:1.1,prop_stone:.9,prop_cart:1.1,prop_barrels:.8,prop_dummies:1.1};
  const RATIO={field:.52,yard:.5};   // footprint depth / width of the flat kinds, so they can be stretched to a plot
  const tier=l=>Math.max(1,Math.min(5,l||1));
  function sprite(kind,t,state){const a=A&&A[state];return a&&a.sprites[kind+'_t'+tier(t)]}
  function ready(state){load(state||'ok');return st[state||'ok']===2}
  // state of a block: broken -> ruin; hit points below two thirds -> damaged; an explicit r.state wins
  function stateOf(r){if(r.state)return r.state;if(r.broken)return'ruin';if(r.max>0&&r.hp<r.max*.65)return'dmg';return'ok'}
  function kindOf(r){return r.t==='work'?NAME[r.name]:KIND[r.t]}
  // draw one sprite with its ground anchor at (cx,cy); k = pixels per tile; sx,sy optional stretch (walls). smoke: pass a collector fn
  function draw(ctx,kind,t,state,cx,cy,k,o){o=o||{};if(!kind||!A)return false;let s=state||'ok';if(!ready('ok'))return false;
    if(s!=='ok'&&!ready(s))s='ok';            // the damaged atlas is still arriving: show it whole for a moment
    let sp=sprite(kind,t,s);if(!sp&&s!=='ok'){s='ok';sp=sprite(kind,t,s)}if(!sp)return false;   // intact-only kinds (sites, yards, props) stay whole
    const kk=k/sp.ppu,xs=kk*(o.xs||1),ys=kk*(o.ys||1);
    stats[s]=(stats[s]||0)+1;ctx.drawImage(img[s],sp.x,sp.y,sp.w,sp.h,cx-sp.ox*xs,cy-sp.oy*ys,sp.w*xs,sp.h*ys);
    if(o.smoke&&sp.smoke.length)for(const p of sp.smoke)o.smoke(cx+p[0]*xs,cy+p[1]*ys);
    return true}
  if(typeof setTimeout==='function')setTimeout(()=>{let flat=!root.WebGL2RenderingContext;try{flat=flat||['map','town'].some(k=>root.localStorage.getItem('ascension-'+k)==='flat')}catch{}if(flat)load('ok')},12000);root.BSprite={draw,ready,sprite,stateOf,kindOf,NOM,RATIO,NAME,tier,version:()=>ver,stats,preload:()=>{load('ok')},loaded:s=>st[s||'ok']===2};
})(typeof window!=='undefined'?window:globalThis);
