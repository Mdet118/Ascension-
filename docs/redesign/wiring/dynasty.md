# 19 · Marriage and heirs

Load game/dynasty.js. Browser global `Dynasty`. Node exports the same API.

Create a mutable session with create(lords), advance(s, days) by sim days and query age(s,id). propose(s,a,b) checks eligibility, marry commits it. Connected family bonds conservatively disqualify matches. child(s,parentId,newId) joins the first parent's clan. death(s,id) returns a new head once or null. Children first, then direct family, then clan by seniority. Allow a regent for minors. GUESS year length, eligibility and succession rules. Supply existing parent IDs separately if known, since lore bonds do not encode direction. Persist Maps and Sets as entries.

