# 21 · Tax, trade and prices

Load game/market.js. Browser global `Market`. Node exports the same API.

Gold is the currency. price(place,key,incoming) forecasts with caravans {to,cargo}. route(source,destination,key,count,{embargo,tariff,tax,freight}) quotes against actual stock and demand. Null blocks trade. Requote at settlement and atomically apply both returned places and merchant profit only if the merchant can cover cost plus fees. Rates are fractions. Book fees separately. All prices, spread and bounds GUESS.

