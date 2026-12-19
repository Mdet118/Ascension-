# 17 · Lord personality to decisions

Load goals.js before opinions.js before game/lord-decide.js. Browser global `LordDecide`. Node exports the same API.

Call decide(lord, {kind, target, place, allied, opinions, world, proposal, proposerTrust}, rng). Kinds are war, peace-offer, raid-chance and council-vote. Target is the other lord, proposerTrust an optional signed score. Pass the Opinions state. Goals default to lore. Read the first ranked option after legality checks. Tribute means demand. Optional rng returns [0,1) for exact ties only. Scores are GUESS.

