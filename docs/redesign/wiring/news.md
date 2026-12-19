# 32 · Event and news ticker lines

Load game/news.js. Browser global `News`. Node exports the same API.

Call pick(kind,{place},previous,tone) for confirmed, visible events only. Supply the display name, last rendered line and plain or colourful. Persist that line per ticker. Template fields declare the event payload.

