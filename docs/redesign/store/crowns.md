# Selling crowns: what is ready, and the steps to the first sale

Decided by the owner on 2026-12-25: crowns are what is paid for. They buy nobles, gear, skills and looks that the player picks himself. Card packs stay free: only seals open them, and no crown or money ever buys a seal. Free crowns are rare (one for a boss, at most 40 a day; 2 or 5 once for an accomplishment, without a daily limit). Gear and nobles can be bought, but both can also be found in the free packs, gear is capped at +30%, and the fair leaderboard ignores all of it.

## Ready

- `game/till.js`: the shop inside the app (RevenueCat plugin), the purchase code, refunds, late payments. Dormant until `KEYS` holds the owner's public app keys. In a browser it never sells.
- `game/hall.js`, page `crowns`: five packs. The price always comes from the store.
- Database: `tools/cloud/crowns.sql` (applied as migration `crown_sales`). `crown_goods` says how many crowns a product gives.
- `tools/cloud/crown-hook`: the Edge Function that RevenueCat calls. Answers 503 until the secret `CROWN_HOOK` is set.
- The owner's page shows sales. Test purchases (sandbox) give crowns, because Apple's reviewers buy that way, but are not counted.
- Tests: `tests/till.py`, `tests/purse.cjs`, `tests/crown-hook.mjs`, `tools/cloud/crowns.test.sh`.

Not tested with a real store: that needs the accounts below.

## Products to make in both stores (consumable, exactly these names)

| Product | Crowns | Suggested price (USD) |
|---|---|---|
| `crowns_100` | 100 | 0.99 |
| `crowns_550` | 550 | 4.99 |
| `crowns_1200` | 1,200 | 9.99 |
| `crowns_2500` | 2,500 | 19.99 |
| `crowns_6500` | 6,500 | 49.99 |

## Steps, in order

Owner = needs his own account, identity or money. Claude can do the rest.

1. Owner: Apple Developer Program and Google Play Console (both cost a fee; check the current ones), with the tax and bank forms and the paid-apps agreement. Apply for Apple's Small Business Program and Google's lower fee.
2. Claude: build the apps after `docs/redesign/research/capacitor.md`, plus the plugins `@revenuecat/purchases-capacitor` and `@capacitor/preferences`. Check their versions against Capacitor then. On iOS turn on the In-App Purchase capability.
3. Owner: a RevenueCat account; add both apps; make the five products in both stores and import them.
4. Claude: put the two PUBLIC keys (`appl_...`, `goog_...`) into `KEYS` in `game/till.js`.
5. Owner: make up one long random secret (24 letters or more). Type it in Supabase (Edge Functions, Secrets, name `CROWN_HOOK`) and in RevenueCat (Webhooks, Authorization header; address `https://dsfkcxwasvznnuwmkupi.supabase.co/functions/v1/crown-hook`). Never in chat, never in the repository.
6. Both: a test purchase and a test refund on each phone, then the owner's page and the purchase code on a second phone.
7. Claude: `privacy.md`, `terms.md` and the store forms must name purchases: a random player number, what was bought, a copy of the purse, RevenueCat and Supabase as helpers. They still say that nothing is collected.
8. Before the release: Supabase's free plan pauses projects that nobody uses; RevenueCat repeats its call, but look at the plan again when real money flows.

## Rules that stay

- The server decides what was paid. A phone's word is never enough.
- No price in money is written in the game. No countdowns, no fake old prices. The crossed-out price of a set is the sum of its pieces, which really cost that.
- Chances of packs are told, although packs are free.
- One purse lives on one device at a time; the code moves it, at most once a day.
