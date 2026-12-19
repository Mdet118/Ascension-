"""Run from repo root. CHROMIUM can point to a local executable."""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright

with subprocess.Popen([sys.executable, '-m', 'http.server', '8826', '--bind', '127.0.0.1'],
                      stderr=subprocess.DEVNULL) as server:
    try:
        time.sleep(.5)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
            page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print(e)))
            page.set_default_timeout(45000)
            page.add_init_script("""window.spoken=[];
                window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
                Object.defineProperty(window,'speechSynthesis',{value:{
                  getVoices:()=>[{localService:false,lang:'en'},{localService:true,lang:'en-US'}],
                  speak:u=>{spoken.push([u.text,u.voice.localService]);u.onstart()},cancel:()=>{}
                }});""")
            page.goto('http://127.0.0.1:8826/')
            page.wait_for_selector('#enterGame')
            js = page.evaluate
            assert js("!window.slice && !localStorage.getItem('ascension-redesign-save')")
            assert js("""()=>Lore.lords.every(l=>{
                const el=document.createElement('div');
                LordStage.stage(el,l,LordCues.cue(l));
                return el.querySelector('.token').childElementCount>0
            })""")
            for w,h in [(320,568),(375,667),(667,375),(844,390),(412,915),(390,844)]:
                page.set_viewport_size({'width':w,'height':h})
                assert js('hall.scrollWidth<=innerWidth && enterGame.getBoundingClientRect().bottom<=innerHeight'), w
            page.locator('#kin button').nth(1).tap()
            page.wait_for_function("SFX.settings().mode==='map'")
            assert js("spoken.length===1 && spoken[0][1] && line.textContent.includes(spoken[0][0])")
            assert js("portrait.querySelector('.arm').getAnimations().length>0")
            page.tap('#sound')
            page.tap('#replay')
            assert js("spoken.length===1 && !SFX.settings().mode")
            page.tap('#sound')
            page.select_option('#empireChoice',index=1)
            page.select_option('#clanChoice',index=2)
            page.tap('#dossier')
            assert js("sheet.textContent.includes('History') && !sheet.textContent.includes('undefined')")
            page.tap('#dismiss')
            page.tap('#findLord')
            assert page.locator('#sheet button').count()==192
            page.fill('#query','Roland Merrow')
            page.tap('#sheet button')
            page.tap('#enterGame')
            page.wait_for_function('window.slice && !document.querySelector("#hall")')
            assert js("slice.K.playerLordId==='roland-merrow' && slice.K.commanders[0].name===document.querySelector('#top b').textContent")
            assert js("!SFX.settings().mode")
            assert js("slice.K.commanders[0].xp=37; slice.saveGame('test')")
            page.emulate_media(reduced_motion='reduce')
            page.reload()
            page.wait_for_selector('#enterGame')
            assert js("lordName.textContent.includes('Roland') && !hall.getAnimations({subtree:true}).length")
            page.tap('#enterGame')
            page.wait_for_function('window.slice')
            assert js("slice.K.commanders[0].xp===37")
            js("delete slice.K.playerLordId; slice.saveGame('legacy')")
            page.reload()
            page.tap('#enterGame')
            page.wait_for_function('window.slice')
            assert js("slice.K.playerLordId==='aveline-merrow' && slice.K.commanders[0].xp===37 && slice.K.commanders[0].name.includes('Roland')")
            assert not errors, errors
            browser.close()
            print('PASS entry, music, mocked local speech, reduced motion, start, resume and legacy adoption')
    finally:
        server.terminate()
