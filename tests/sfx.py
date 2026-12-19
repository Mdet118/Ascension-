"""Check actual Web Audio output in Chromium without an audio device."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(844,390),(1280,900)]:
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script("""window.AudioContext=class extends AudioContext {
          constructor(){super();window.audio=this}
          createGain(){
            const g=super.createGain();
            if(!window.meter){window.meter=this.createAnalyser();g.connect(meter)}
            return g;
          }
        }""")
        p.goto((Path(__file__).resolve().parents[1]/'game/sound-test.html').as_uri())
        assert p.evaluate("!window.audio && !SFX.play('tap')")
        p.locator('#start').tap()
        p.wait_for_function("window.audio?.state==='running'")
        p.screenshot(path=f"/tmp/sound-{w}.png")
        for button in p.locator('#effects button').all():
            button.tap()
        p.wait_for_timeout(2200)
        for mode in ['Map','Battle']:
            p.get_by_text(mode,exact=True).tap()
            p.wait_for_function("""()=>{const data=new Float32Array(meter.fftSize);
              meter.getFloatTimeDomainData(data);return data.some(x=>Math.abs(x)>0.001)}""")
            assert p.evaluate('SFX.settings().mode')==mode.lower()
            p.evaluate('SFX.stop()')
            p.wait_for_timeout(150)
        p.get_by_text('Stop',exact=True).tap()
        p.locator('[type=checkbox]').tap()
        p.evaluate('SFX.setVolume(0.22)')
        p.reload()
        assert p.evaluate('SFX.settings()')==dict(muted=True,volume=0.22,mode=None)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        p.close()
