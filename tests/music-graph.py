import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page()
    for script in ["sound-map", "music"]:
        page.add_script_tag(path="game/" + script + ".js")
    for kind in ["map", "city", "battle", "victory"]:
        peak = page.evaluate("""async kind=>{
          const ctx=new OfflineAudioContext(1,22050,22050);
          const loop=Music.start(ctx,kind);
          const audio=await ctx.startRendering();
          loop.stop();
          return Math.max(...audio.getChannelData(0).map(Math.abs));
        }""",kind)
        assert 0 < peak < 1
        print(kind, peak)
    browser.close()
