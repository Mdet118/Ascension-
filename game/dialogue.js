// Each row is one tone. Pipes separate complete, hand-written alternatives.
(function(){
  const tones=['formal','blunt','warm','cold','mocking','zealous'];
  const lines={};
  function scene(key,...rows){
    lines[key]=Object.fromEntries(tones.map((tone,i)=>[tone,rows[i].split('|')]));
  }
  scene('greeting',
    'I bid you welcome, {name}.|The hall of {clan} receives you.|You have safe conduct here.|What brings you to {place}?',
    'Speak your piece.|Well met. What news?|Come in. Shut the door.|Have you eaten?',
    'A place by my fire, {name}!|Let me take that wet cloak.|Come, the bread is still hot.|My dogs knew your step before I did.',
    'Your escort waits outside.|State your errand.|I grant you until the bell.|Leave your blade at the door.',
    'Did the gate let you in of its own accord?|Even the ravens announced you.|I see the road spared us nothing.|Here comes the finest hat in {empire}.',
    'Blessings on your road!|May your oath be clean.|Come beneath the sacred bough.|Heaven keep your house, {name}.');
  scene('bargain',
    'Let us set a seal to equal terms.|What pledge does {clan} offer?|I ask safe passage in exchange.|Name your surety before witnesses.',
    'Half now, half at the ford.|Gold first.|Throw in the horses.|Two carts of grain will do.',
    'Split the toll and share my supper.|Your word will serve for silver.|Keep enough seed for the spring.|Let both our houses prosper.',
    'Your heir stands surety.|The toll doubles at dusk.|I count the coin myself.|Deliver the hostages first.',
    'Is that purse sewn shut?|Even my mule expects better oats.|Shall I take payment in boasts?|Try again with honest weights.',
    'Swear it on the old stones.|Set aside a tithe for the hungry.|Let the altar witness our pact.|A holy oath outweighs gold.');
  scene('threat',
    'Withdraw by dawn or answer in arms.|I shall lay claim to {place}.|Your breach of truce shall be answered.|My herald brings a final warning.',
    'Move or bleed.|Back across that ford.|I will break your gate.|One more raid and I march.',
    'Spare me this fight, friend.|Go home while I can let you.|For your children’s sake, turn back.|Do not make me draw on you.',
    'We have counted your wells.|No rider will leave {place}.|Our engines are within bowshot.|Your stores will last six days.',
    'How well does that crown stop arrows?|I hope your walls are braver.|Your horses know the way home.|Fetch a taller gate tomorrow.',
    'The oathbreaker shall fall!|Judgment rides with us.|I shall scour your banners from this hill.|The stones bear witness against you.');
  scene('refusal',
    'I must decline, {name}.|Our charter forbids it.|I cannot pledge the arms of {clan}.|My seal stays off this writ.',
    'No.|Keep your gold.|Find another sword.|Ask no more.',
    'Would that I could, friend.|My folk need me here.|Ask me a smaller kindness.|I dare not promise what I cannot give.',
    'The matter is closed.|You have no standing here.|Your petition is denied.|Take your terms away.',
    'Ask the fish to plough for you.|A fine jest. Another?|When my horse learns letters.|I prefer my neck at its present length.',
    'My vow forbids it.|I will keep faith to the grave.|No silver buys a sacred trust.|I shall answer to heaven first.');
  scene('thanks',
    'Accept the gratitude of {clan}.|I acknowledge a debt of honour.|Your service shall be entered in the rolls.|You have our thanks, {name}.',
    'I owe you.|Good work.|That saved us a march.|You did well.',
    'You brought my folk home.|I shall remember your kindness.|There is always bread for you here.|You came when all others fled.',
    'Your service is noted.|Our accounts are even.|The debt is discharged.|Your reward awaits outside.',
    'A miracle. You came on time.|I owe you a cup. A small one.|You have shamed my low expectations.|I almost regret doubting you.',
    'May mercy find you in turn.|I shall light a candle for your house.|Bless the hand that lifted us.|Your deed honours the ancestors.');
  scene('victory',
    'The field belongs to {clan}.|Raise our standard over {place}.|Receive their swords with courtesy.|Let the herald proclaim our victory.',
    'We won. Count the living.|Take their colours.|The gate is ours.|Secure the ford.',
    'We go home together!|Come here, you old wolf!|Let the wounded drink first.|Tonight we eat at one fire.',
    'Collect the prisoners.|Seal the roads.|Inventory their grain.|Sweep the field for stragglers.',
    'So much for their mighty host.|Their backs made splendid targets.|Did {enemy} forget the battle?|A short siege for such tall walls.',
    'Glory to the faithful!|Our vows have carried the day.|Ring every bell in {place}!|Kneel and give thanks.');
  scene('defeat',
    'I bear responsibility for this loss.|Send word of our defeat.|We concede the field.|Record the names of the fallen.',
    'We lost.|Save the carts.|Leave the tents.|We need fresh spears.',
    'Stay with me. You are safe.|We shall mourn them together.|There is still a road home.|Take my horse, friend.',
    'We have spent our last reserve.|Burn the orders.|Abandon the baggage train.|The ford is lost.',
    'A costly lesson in counting.|Our glorious plan lies in the mud.|The crows did well today.|At least the hill is downhill now.',
    'Faith survives a broken spear.|Let this loss humble us.|I shall keep vigil for the dead.|The trial is ours to bear.');
  scene('surrender',
    'I tender my sword to {name}.|Grant my people safe conduct.|We yield under the laws of war.|Receive the keys of {place}.',
    'I yield.|Weapons down.|You have us.|Take my sword.',
    'Spare them and I am yours.|Please let the children pass.|Take me in their stead.|Let us bury our dead in peace.',
    'My garrison will stand down.|The gates will open at noon.|I submit on the recorded terms.|Order your archers to cease.',
    'Mind the edge. I kept it sharp.|Enjoy the keep. The roof leaks.|Take the keys and the rats with them.|I yield before your bard begins.',
    'I commend my folk to your mercy.|I lay down arms before heaven.|Swear to spare the shrine.|By all I hold sacred, I yield.');
  scene('councilFor',
    'I cast my vote in favour.|Let the motion stand.|The proposal serves {empire}.|Enter the assent of {clan}.',
    'Aye.|Do it today.|You have my vote.|Enough talk. I agree.',
    'I stand beside you, {name}.|Our children will thank us.|This gives our villages hope.|Let us shoulder it together.',
    'The gain warrants the cost.|I assent on the stated terms.|Count my seal among the ayes.|The figures favour passage.',
    'For once the scribes have earned their supper.|A sound plan slipped through!|Aye, before someone improves it.|Even my rivals can count today.',
    'Duty demands our assent.|I pledge my voice and my oath.|Let the righteous cause prevail.|Our forebears would rise in favour.');
  scene('councilAgainst',
    'I register my dissent.|This exceeds the council’s authority.|With respect, I oppose the motion.|Strike this clause or lose my vote.',
    'Nay.|Too costly.|We lack the men.|Count me against.',
    'Think of the families at the ford.|I cannot ask this of our people.|Forgive me, friend. I must oppose you.|Our villages have given enough.',
    'The treasury will not bear it.|Your reckoning omits the winter stores.|I withhold my seal.|The risk buys us nothing.',
    'Did {enemy} write this for us?|A splendid way to starve.|Shall we tax the rain next?|Give that parchment back to the sheep.',
    'This would stain our oath.|I will bear no part in such a sin.|Remember the vows of our fathers!|I speak against it before heaven.');
  scene('gossip',
    'A messenger from {place} seeks a private audience.|The court speaks of a disputed seal.|I hear {clan} has recalled its envoys.|A curious entry has vanished from the rolls.',
    'Fresh tracks by the mill.|The ferryman saw riders.|Someone paid the guards twice.|There is grain under that chapel.',
    'Our baker thinks a wedding draws near.|A little bird brought me tidings.|The old nurse still gets all the news.|Share my bench and I shall tell you.',
    'The watch changed early.|The treasury door has a new lock.|A courier failed to return.|Someone counted our horses last night.',
    'Their spies wear remarkably loud boots.|A secret known to only three taverns.|Even the geese know whom they bribe.|Their steward has grown fat on famine.',
    'The bells rang without a hand, they say.|A pilgrim saw a strange light.|The keepers whisper of an omen.|They say the shrine stood clear of ash.');
  scene('battleShout',
    'For the honour of {clan}!|Advance the colours!|By my command, strike!|For {empire}!',
    'Shields up!|Loose!|Break their line!|Charge!',
    'Side by side!|For our homes!|With me, friends!|Bring each other home!',
    'Aim for the officers.|Cut off the ford.|Take their flank.|Close the trap.',
    'Wake them up!|Give them a taste of iron!|Chase those fine hats!|Make them dance!',
    'By the sacred oath!|For the fallen!|Judgment comes!|Let the heavens hear us!');
  scene('rally',
    'Rally to the standard!|Reform upon my guard!|Close ranks by order of {clan}!|Return to your captains!',
    'Hold fast!|Stand here!|Fill that gap!|Eyes front!',
    'I am still beside you!|Lean on my shield!|One more stand, friends!|Hear my voice and come to me!',
    'Anchor on the wall.|Face the threat.|Second rank forward.|Dress the line.',
    'The fight is this way!|Find your courage in the mud!|Have your boots taken command?|Save the running for the hunt!',
    'Remember your oath!|Stand as the stones stand!|Faithful hearts, rise!|Hold this hallowed ground!');
  scene('rout',
    'Sound the retreat!|Withdraw to {place}!|Fall back by companies!|Save the standard!',
    'Run!|Back!|Get clear!|To the boats!',
    'Take the wounded with you!|Stay close to me!|Save yourselves, friends!|I will cover you!',
    'Scatter beyond the trees.|Cut the traces.|Slip away in pairs.|Leave the road.',
    'Let them have the mud!|Now would be a fine time for wings!|Race you to the ford!|The rear looks lovely today!',
    'Mercy on us all!|Heaven shelter the fleeing!|Carry the relics away!|Save the sacred fire!');

  // Topic pools are rumours, never authoritative resolutions.
  const gossip={
    sultan:'Who poured Rahim’s last cup?|Some say the poison came by caravan.|Does the widow trust even her own table?|Was Nadia buying poison or a cure?|They blame Vipera. Where is their proof?',
    ysmay:'Did the mist swallow Ysmay’s footsteps?|Some still watch for her lamp at Stillwater.|What did Coll hear on watch that night?|Would the Black Reed know which boat she took?|The elders accuse each other. Who saw her go?',
    ragnvald:'Three thousand went south. Where are their shields?|Asta still keeps a seat by the fire.|No body, no successor. How long can the Moot wait?|Did a southern rider hear Ragnvald’s horn?|Leif seeks proof. What if his father rides home?',
    gullhaven:'Murk remembers the flames of Gullhaven fondly.|Drake was a boy when the harbour burned.|Will Fenmoor burn the port twice?|They say Grimwald wants Morra off his prize.|A Saltreach sailor still spits at a reed boat.',
    dryFord:'Ask both banks who won at Dry Ford.|Odric still counts every Saffar horse.|Does a treaty bind a grieving son?|Jalal would do well to watch the gullies.|The ink dried in 589. The blood never did.',
    saltDebt:'Who called in the debts while Emberfell starved?|At Forgehold they weigh Saltreach gold against ashes.|Has a lender ever eaten his own ledger?|Whose ships will the creditors seize next?|Fogbridge pays dearly for an old loan.',
    threeCrowns:'Three claimants, one empty chair.|Can a bought vote crown a lawful king?|Merrow trusts the rolls. Does Greyhall?|What will Lisle find in the old records?|How long can three quarters keep one peace?',
    varnholt:'Varn still eats at Merrow’s table.|Did Blackfeather keep the dead son’s sword?|Sigrun wants ashes back if nothing else.|How much blood will buy Varnholt?|The Ravenhost sleeps behind stolen walls.',
    iceMoot:'Two unbeaten duelists cannot both stay so.|Would Skadi yield to a single blade?|Bjarki watches the road to Ulfstad.|Who will Hrafn back if the seat falls vacant?|Ironbrow calls the Moot a corpse.',
    hollowBrothers:'Two sons lost and Brannagh still sharpens his axe.|Will the Brothers dare the nine stones?|Cadfael once studied those very carvings.|Can six keepers speak for nine?|Who carries messages to the Hollow Brothers?',
    thornPact:'Morrow offered bread where Briar offered steel.|Will the next Warden sit them at one fire?|Some still curse the opening of Oakmere’s stores.|Does the Pact protect a hungry stranger?|Briar remembers every tree felled for fuel.',
    southpass:'How many riders took Southpass in one night?|Ashbourne watches the southern road.|Saffar horses drink from Emberfell wells.|Can a smith sell iron to the men holding the pass?|Whose flag will the next caravan salute?',
    morra:'Who signed the order to withhold Morra’s pay?|Would silver buy Tidewatch back?|Drake has a rope ready for the privateer.|Will Marlowe lure her sailors home?|The Council bought a fleet and made a foe.',
    ashenCompany:'How much back pay would open Mossgate?|Does Dorn mean to retire at Briarwatch?|Briar has a long memory for hired swords.|Will Vela march for the first honest purse?|The guard at the forest edge now takes the toll.',
    forestBorder:'Who remembers the first Aldmere axe?|Three armies went among those trees.|Would the Pact still rise against a road?|An old stump can mark a border as well as stone.|The western wood remembers the Crown.',
    cinderKin:'Who dug while the council lay buried?|Tharn blames Kaldar for the abandoned towns.|Would rebuilding Karrogsfoot end the raids?|Do the ash-sick cross the lines for healing?|Even the Cinder Kin speak well of Gunnar.',
    qasir:'Can a charter bring Qasir home?|The Assembly pays its swords in good coin.|Who will keep the wells at Red Oasis?|Will the merchants ever kneel to a Sultan?|Qadim eyes the oasis again.',
    fogbridge:'Will Vantor take payment in eels?|The collectors have made a fortress of a debt.|Murk boats know the shallows by the bridge.|How much of the toll reaches Saltreach?|Who taxes the smugglers of Reedholm?'
  };
  for(const key of Object.keys(gossip)) gossip[key]=gossip[key].split('|');
  function pick(situation,tone,ctx={},rng=Math.random){
    const pool=situation==='gossip' && ctx.topic ? gossip[ctx.topic] : lines[situation]?.[tone];
    if(!Array.isArray(pool)) throw new RangeError('Unknown dialogue pool');
    return pool[Math.floor(rng()*pool.length)].replace(/\{(name|place|clan|empire|enemy)\}/g,(token,key)=>ctx[key]??token);
  }
  const api={tones,lines,gossip,pick};
  if(typeof window!=='undefined') window.Dialogue=api;
  if(typeof module!=='undefined') module.exports=api;
})();
