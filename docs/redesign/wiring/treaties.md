# 18 · Diplomacy treaties

Load goals.js before opinions.js before game/treaties.js. Browser global `Treaties`. Node exports the same API.

Pass current mandate flags isHead or isRuler (commander may offer a truce) and distinct clan ids to propose(kind, from, to, day). Score from recipient perspective with score(proposal, opinions, world), positive favours acceptance. Call step(record, day, event, actorId) for accept/reject, daily expiry and breach. Persist returned record. Apply opinionDelta to victim towards actor only on transition into broken. Rules rows give days, breach severity, event list and goal action. All durations and scores GUESS. Validate marriage eligibility separately.

