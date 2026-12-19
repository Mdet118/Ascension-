// Load after lore.js. Multiply the named base quantity by the returned factor.
// Costs, upkeep, time and losses increase when the multiplier exceeds unity.
(function(lore){
  // Every tuning value below is a GUESS pending playtesting.
  const families={
    Infantry: [{infantryAttack:1.14},{infantryCost:1.08}], // GUESS
    Archers: [{archerRange:1.10,archerAttack:1.10},{garrisonArchers:0.92}], // GUESS
    Cavalry: [{chargeDamage:1.12,cavalryBattleSpeed:1.10},{cavalryUpkeep:1.09}], // GUESS
    Marches: [{marchSpeed:1.12},{longMarchSpeed:0.92}], // GUESS
    Building: [{buildTime:0.86},{buildCost:1.08}], // GUESS
    Walls: [{wallHealth:1.15,gateHealth:1.15,towerHealth:1.15},{wallCost:1.08}], // GUESS
    Trade: [{marketGold:1.15,caravanGold:1.15},{taxGold:0.93}], // GUESS
    Food: [{farmFood:1.12,villageFood:1.12},{armyFoodUse:1.08}], // GUESS
    Morale: [{morale:1.12},{outnumberedMoraleLoss:1.10}], // GUESS
    Scouting: [{sight:1.12,scoutSpeed:1.10},{sight:0.92}], // GUESS
    Recruiting: [{recruitCost:0.90,garrisonGrowth:1.10},{garrisonGrowth:0.92}], // GUESS
    Influence: [{councilVotes:1.12,influence:1.10},{councilVotes:0.92}], // GUESS
    Siege: [{breachDamage:1.15},{breachDamage:0.92}], // GUESS
    'Iron and stone': [{mineYield:1.12,quarryYield:1.12},{mineYield:0.93,quarryYield:0.93}], // GUESS
    Raiding: [{raidLoot:1.15,captureLoot:1.15},{raidRelationLoss:1.10}], // GUESS
    Diplomacy: [{relationGain:1.15},{relationLoss:1.08}], // GUESS
    Healing: [{recoveryRate:1.15},{recoveryRate:0.92}] // GUESS
  };
  function modsFor(clanId){
    const clan=lore.clans.find(c=>c.id===clanId);
    if(!clan) throw new RangeError('Expected an empire clan ID');
    const mods={...families[clan.strength][0]};
    for(const [key,value] of Object.entries(families[clan.flaw][1]))
      mods[key]=(mods[key]??1)*value;
    return mods;
  }
  const api={families,modsFor};
  if(typeof window!=='undefined') window.ClanTraits=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);
