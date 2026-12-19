// Original heraldry in a 100-unit field. The description is the lookup key so
// changes to the lore cannot silently shift a design onto another clan.
(function(lore){
  const palette={
    'deep blue':'#17376a',blue:'#24538a','night blue':'#14233f',grey:'#798288',
    green:'#215c43',brown:'#69402d','ember red':'#df5029',sand:'#e4c284',
    'green-black':'#0b312b',teal:'#116365',black:'#171923',red:'#aa2436',
    white:'#fff8e9',ochre:'#cc8837',cream:'#f6dfb1',gold:'#d79920',ash:'#aba59e'
  };
  const inks={silver:'#e0e9f2',gold:'#ffd364',golden:'#ffd364',yellow:'#ffe361',
    black:'#111520',white:'#fffbed',iron:'#a8bed2',grey:'#bcc3c8',green:'#56b977',
    red:'#f1463b',brown:'#542c1b'};
  const path=d=>'<path fill-rule="evenodd" d="'+d+'"/>';
  const disk=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const turn=(a,shape)=>'<g transform="rotate('+a+' 50 48)">'+shape+'</g>';
  const ring=(n,shape)=>Array.from({length:n},(_,i)=>turn(360*i/n,shape)).join('');
  const cross=d=>turn(-43,path(d))+turn(43,path(d));
  const crown=path('M23 31L38 45 50 23 62 45 77 31 69 61H31Z M31 64H69V71H31Z')+disk(50,22,3);
  const anvil=path('M18 30H80L70 43H60Q53 55 70 61V68H30V61Q46 55 39 43Q24 42 18 30Z');
  const sun=ring(12,path('M45 31L50 17 55 31Z'))+disk(50,48,16);
  const ship=path('M18 54L30 58H70L82 51 72 68H32Z M48 21H52V56H48Z M45 24L24 51H45Z M55 26Q72 37 72 51H55Z');
  const tower=path('M31 24H40V31H46V24H54V31H60V24H69V39H65L70 71H30L35 39H31Z M46 71V56Q50 49 54 56V71Z M48 39H52V47H48Z');
  const heron=path('M17 57Q25 39 49 44C32 19 63 18 65 27L81 32 60 33C45 27 62 43 60 51Q58 61 42 60L42 76H38V60L27 74 24 72 33 59Z');
  const flame=path('M51 18Q51 35 63 41L66 30C88 64 59 77 49 72Q14 69 34 33L39 48Q51 36 51 18Z M49 69Q37 62 51 48Q64 63 49 69Z');
  const horse=path('M30 70Q55 48 45 42L26 51 19 43 36 27 35 18 46 25 55 19 53 25Q74 31 80 59L69 54 73 70Z M37 34H42V37H37Z');
  const stone=path('M44 30L46 19 54 18 56 30Z');
  const eel=path('M23 66C10 34 63 61 61 39Q60 31 41 39L30 34Q29 23 49 24C90 22 87 61 51 59Q25 56 23 66Z M39 29H43V32H39Z');
  const wheel=ring(8,path('M48 27H52V49H48Z'))+path('M50 24A24 24 0 1 1 49.9 24Z M50 30A18 18 0 1 0 50.1 30Z');
  const reed=path('M48 70V41Q41 21 50 19Q59 21 52 41V70Z M47 68Q30 61 31 42Z M53 67L69 36Q69 58 53 67Z');
  const trunk=path('M36 73L45 65 47 48 34 39 49 43 62 34 54 49 55 65 65 73Z');
  const charges={
    crown,anvil,sun,ship,tower,heron,flame,horse,eel,
    wolf:path('M21 22L41 31 50 27 59 31 79 22 72 43 78 54 64 51 57 69 50 75 43 69 36 51 22 54 28 43Z M32 39L45 44 42 48Z M68 39L55 44 58 48Z M45 60H55L50 66Z'),
    'nine grey stones':ring(9,stone),
    'thorn ring':ring(10,path('M43 25L56 24 65 14 61 30 43 31Z')),
    swan:path('M17 35L49 47Q62 54 55 35C47 13 74 17 73 29L82 34 66 34Q59 24 64 39C83 78 25 75 17 35Z M26 48Q36 64 52 55Z'),
    'two crossed spears':cross('M48 83V29H43L50 12 57 29H52V83Z'),
    scales:path('M48 21H52V68H65V73H35V68H48Z M20 32H80V36H20Z')+
      [31,69].map(x=>'<g transform="translate('+(x-31)+' 0)">'+path('M17 53L31 33 45 53Q31 70 17 53Z M23 51H39L31 39Z')+'</g>').join(''),
    'quill and key':path('M22 73L42 38 68 17 63 37 48 42H60L39 52Z M26 30A10 10 0 1 1 42 36L73 65 62 75 58 70 63 65 37 40Z M30 29A5 5 0 1 0 40 29A5 5 0 1 0 30 29Z'),
    raven:path('M18 69L31 49 34 36 48 32 54 22 67 23 78 33 63 32 62 54 49 62 56 71 41 64Z M32 57L50 39 43 53Z'),
    'crossed axes':cross('M47 79V21H53V26L66 20Q73 32 66 42L53 35V79Z'),
    fish:path('M18 32L34 42Q53 19 82 48Q53 77 34 54L18 64Z M63 43H68V48H63Z M56 33Q46 48 56 63L51 48Z'),
    stag:path('M44 72L37 49 25 40 39 42 23 32 20 18 28 29 33 19 34 32 44 38 50 33 56 38 66 32 67 19 72 29 80 18 77 32 61 42 75 40 63 49 56 72Z'),
    shield:path('M26 27L50 20 74 27V44Q74 62 50 76Q26 62 26 44Z M47 29H53V40H66V46H53V61H47V46H34V40H47Z'),
    bear:disk(31,32,10)+disk(69,32,10)+path('M25 49Q24 22 50 25Q76 22 75 49L65 68 50 73 35 68Z M35 42H42V46H35Z M58 42H65V46H58Z M41 54H59L50 64Z'),
    'ring of stones':ring(7,stone),
    owl:path('M24 23L50 31 76 23 70 57 50 75 30 57Z M31 43A8 8 0 1 0 47 43A8 8 0 1 0 31 43Z M53 43A8 8 0 1 0 69 43A8 8 0 1 0 53 43Z M46 53H54L50 59Z'),
    bow:path('M31 18Q83 48 31 78L48 48Z M38 30L51 48 38 66Q67 48 38 30Z M22 46H67V41L80 48 67 55V50H22Z'),
    'hammer and tower':tower+'<g fill="#fee2a7">'+turn(35,path('M47 78V29H35V19H65V29H53V78Z'))+'</g>',
    ram:path('M39 34Q50 27 61 34C84 15 88 62 67 54Q59 44 71 39Q62 37 61 55L55 70H45L39 55Q38 37 29 39Q41 44 33 54C12 62 16 15 39 34Z'),
    boar:path('M17 44L27 30 37 33 46 25 51 30 64 26 71 38 81 43 78 55 69 56 76 62 61 59 55 68 52 57 34 57 27 68 25 52Z M64 41H68V45H64Z'),
    'ash tree':trunk+path('M23 43L36 34 29 32 50 17 71 32 64 34 77 43 52 47 49 34 46 47Z'),
    'oak tree':trunk+disk(35,41,14)+disk(65,41,14)+disk(50,32,15),
    'running fox':path('M16 28Q21 46 40 40L59 43 65 28 69 36 75 31 74 43 84 48 65 53 79 63 54 55 41 54 24 67 32 52Q14 51 16 28Z'),
    thorn:path('M26 72Q63 52 55 20L64 30 75 24 63 41 79 40 59 51 65 64 49 59Z M49 56L29 48 42 47 38 32Z'),
    fern:turn(27,path('M48 78V24L50 16 52 24V78Z')+[0,10,20,30].map(y=>'<g transform="translate(0 '+y+')">'+path('M50 33Q34 33 32 19Z M50 33Q66 33 68 19Z')+'</g>').join('')),
    crow:path('M16 28L42 38 48 29 55 31 61 38 84 28 74 48 56 52 62 69 38 69 44 52 26 48Z'),
    'crossed hammers':cross('M47 80V28H35V17H65V28H53V80Z'),
    fist:path('M28 45V29H37V42H40V23H49V42H52V21H61V42H64V26H73V53L64 62V72H36V60L24 48V39Z M31 46L42 57 55 45Z'),
    'burning wheel':wheel+path('M27 33L30 16 37 26 53 13 51 25 69 16 73 34 51 26Z'),
    'crossed picks':cross('M47 80V28Q34 26 26 35Q31 17 50 20Q69 17 74 35Q66 26 53 28V80Z'),
    camel:path('M21 68L24 43Q28 25 39 37Q48 19 57 39Q65 47 64 27L69 21 81 26 79 32 72 31Q74 55 59 54L65 69H58L50 54H34L28 68Z'),
    falcon:path('M15 22L41 37 46 26 60 30 56 37 85 22 74 44 61 49 52 70 47 70 38 49 26 44Z M42 45L50 56 58 45 50 63Z'),
    reeds:turn(-25,reed)+turn(25,reed)+reed,reed,
    snake:path('M24 68Q76 62 43 54C3 45 33 21 54 29L63 23 78 32 62 40C18 27 40 41 58 46C92 57 55 78 24 68Z M64 29H68V33H64Z'),
    lantern:path('M41 28V19H59V28L73 37H68L63 67H68V72H32V67H37L32 37H27Z M45 28H55V23H45Z M40 40L44 62H56L60 40Z')+disk(50,53,5),
    anchor:path('M47 36A10 10 0 1 1 53 36V41H65V46H53V65L68 56 63 52 79 49 75 64 72 60 50 75 28 60 25 64 21 49 37 52 32 56 47 65V46H35V41H47Z M45 26A5 5 0 1 0 55 26A5 5 0 1 0 45 26Z'),
    coin:disk(50,47,25)+path('M50 29L64 47 50 65 36 47Z'),
    'dragon-ship':ship+path('M75 59V42L66 36 77 34 80 26Q91 47 75 59Z'),
    lighthouse:path('M34 72L42 37H36V33L50 18 64 33V37H58L66 72Z M46 37H54V44H46Z M42 56L59 49 60 56 40 64Z M18 29L36 35 18 40Z M82 29L64 35 82 40Z'),
    'crossed oars':cross('M47 79V39L42 33V17H58V33L53 39V79Z'),
    bridge:path('M18 66V32H31V38H69V32H82V66H68C68 42 32 42 32 66Z'),
    'empty circle':path('M50 21A27 27 0 1 1 49.9 21Z M50 28A20 20 0 1 0 50.1 28Z'),
    sword:path('M50 17L57 27 53 55H68V61H53V74H47V61H32V55H47L43 27Z'),
    'broken anvil':anvil+path('M46 29L55 41 44 51 54 69H48L38 51 49 40 42 29Z'),
    'open hand':path('M34 70L18 42 23 39 34 50 29 26 35 24 42 43 40 19 46 18 50 42 54 18 60 19 59 43 67 24 73 27 66 54 58 70Z'),
    gull:path('M14 33Q32 26 50 44Q68 26 86 33Q64 39 50 60Q36 39 14 33Z')
  };
  const entries=new Map([...lore.empires,...lore.clans,...lore.freeClans].map(x=>[x.id,x]));
  // Preserve the named tinctures while separating low-contrast pairs on phones.
  const shades={
    thornwood:'#392218','house-lisle':'#fffdfa','clan-brannagh':'#323d45',
    'house-ashbourne':'#38424d','house-tahl':'#996100','house-qadim':'#956535',
    'clan-heron':'#07564d','house-calloway':'#073d48',
    'the-ashen-company':'#514e50','the-qasir-assembly':'#f9dda0'
  };
  function bannerSVG(id,size=96){
    const entry=entries.get(id);
    if(!entry||!Number.isFinite(size)||size<=0) throw new RangeError('Invalid banner ID or size');
    const [symbol,field]=entry.banner.toLowerCase().split(' on ');
    const first=symbol.split(' ')[0];
    const charge=inks[first]?symbol.slice(first.length+1):symbol;
    const ink=({'house-lisle':'#553322','the-qasir-assembly':'#572a16'})[id]??inks[first]??({'oak tree':'#285435','running fox':'#ff914b','burning wheel':'#ff933f',
      'ring of stones':inks.grey,'nine grey stones':inks.grey,'hammer and tower':inks.black,'crossed hammers':inks.black}[charge]||'#ffe2a4');
    if(!charges[charge]||!palette[field]) throw new Error(entry.banner);
    const outline=['black','brown'].includes(first)?'#ae9670':'#302225';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110" width="'+size+'" height="'+size+'" role="img" aria-label="'+entry.banner+'">'+
      '<path fill="'+(shades[id]||palette[field])+'" stroke="#b79457" stroke-width="2" d="M5 4H95V80L50 106 5 80Z"/>'+
      (entry.zone?'<path fill="none" stroke="#f4ce80" stroke-width="2" d="M10 9H90V77L50 100 10 77Z"/>':'')+
      '<g fill="'+ink+'" stroke="'+outline+'" stroke-width="1.4" stroke-linejoin="round">'+charges[charge]+'</g></svg>';
  }
  if(typeof window!=='undefined') window.Banners={bannerSVG};
  if(typeof module!=='undefined') module.exports={bannerSVG};
})(typeof module!=='undefined'?require('./lore'):window.Lore);
