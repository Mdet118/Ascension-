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
            observe_loading="""window.spoken=[];
                window.arrivals=[];
                new MutationObserver(records=>{
                  for(const record of records) for(const el of record.addedNodes)
                    if(el.id==='realmArrival') arrivals.push([(el.querySelector('.wash')||el.querySelector('img')).src,
                      el.querySelector('.arrival-label').textContent,el.querySelector('p').textContent]);
                }).observe(document,{childList:true,subtree:true});
                """
            page.add_init_script(observe_loading+"""// what the game really asks the sound system to play
                const begin=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(when,at,seconds){if(seconds)spoken.push([at,seconds,this.buffer.duration]);return begin.apply(this,arguments)};
                Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{localService:true,lang:'en-US'}],speak:()=>{throw Error('no robot voices')},cancel:()=>{}}});""")
            page.goto('http://127.0.0.1:8826/')
            page.wait_for_selector('#guest')
            js = page.evaluate
            assert js("!window.slice && !localStorage.getItem('ascension-redesign-save')")
            assert js("""()=>Lore.lords.every(l=>{
                const el=document.createElement('div');
                LordStage.stage(el,l,LordCues.cue(l));
                return el.querySelector('.token').childElementCount>0
            })""")
            def layout():
                for w,h in [(320,568),(375,667),(667,375),(844,390),(412,915),(390,844)]:
                    page.set_viewport_size({'width':w,'height':h})
                    assert js('hall.scrollWidth<=innerWidth'), (w,h)
            layout()
            assert not page.is_visible('#enterGame')
            page.tap('#guest')
            page.tap('#newCampaign')
            assert page.locator('#banners button').count()==8
            assert not page.is_visible('#kin')
            layout()
            assert js("""()=>{
                for(const k of Lore.empires){
                    document.querySelector('[data-id="'+k.id+'"]').click()
                    const ids=()=>[...banners.children].map(b=>b.dataset.id)
                    const cs=Lore.clans.filter(c=>c.empire===k.id)
                    if(ids().length!==6||!cs.every(c=>ids().includes(c.id)))return false
                    for(const c of cs){
                        document.querySelector('[data-id="'+c.id+'"]').click()
                        const names=[...kin.children].map(b=>b.getAttribute('aria-label'))
                        if(names.length!==4||!Lore.lords.filter(l=>l.clan===c.id).every(l=>names.includes(l.name)))return false
                        back.click()
                    }
                    back.click()
                }
                return !window.slice
            }""")
            def merrow():
                page.tap('[data-id=aldmere]')
                page.tap('[data-id=house-merrow]')
            merrow()
            layout()
            assert js('!window.slice && !localStorage.getItem("ascension-redesign-save")')
            page.locator('#kin button').nth(1).tap()
            page.wait_for_function("SFX.settings().playing==='menu'")
            page.wait_for_function("spoken.length===1&&portrait.classList.contains('talk')")
            assert js("(()=>{const[at,s]=LordVoices[Lore.lords.find(l=>l.name===lordName.textContent).id];return spoken[0][0]===at&&spoken[0][1]===s&&at+s<spoken[0][2]+.2})()"), js('spoken')
            assert js("Lore.lords.every(l=>LordVoices[l.id]&&LordVoices[l.id][1]>.8)")
            assert js("portrait.querySelector('.arm').getAnimations().length>0")
            page.wait_for_function("!portrait.classList.contains('talk')",timeout=15000)
            page.tap('#sound')
            page.tap('#replay')
            assert js("spoken.length===1 && !SFX.settings().playing")
            page.tap('#sound')
            page.tap('#prevLord')
            page.tap('#prevLord')
            assert js('lordName.textContent.includes("Gareth")')
            page.tap('#nextLord')
            assert js('lordName.textContent.includes("Aveline")')
            page.tap('#dossier')
            assert js("sheet.textContent.includes('History') && !sheet.textContent.includes('undefined')")
            page.tap('#dismiss')
            page.tap('#findLord')
            assert page.locator('#sheet button').count()==4
            page.fill('#query','Roland Merrow')
            page.tap('#sheet button')
            page.tap('#enterGame')
            page.wait_for_function('window.slice && !document.querySelector("#hall") && !document.getElementById("realmArrival")')
            assert js("arrivals.length===1 && arrivals[0][0].endsWith('realms/aldmere.webp') && arrivals[0][1]==='Entering' && arrivals[0][2].includes('Tap') && !document.getElementById('realmArrival')")
            assert js("slice.K.playerLordId==='roland-merrow' && slice.K.commanders[0].name.endsWith(document.querySelector('#top b').textContent)")
            page.wait_for_function("SFX.settings().playing==='map'")
            assert js("slice.K.commanders[0].xp=37; slice.saveGame('test')")
            page.emulate_media(reduced_motion='reduce')
            page.reload()
            page.wait_for_selector('#continueGame')
            assert js("actions.textContent.includes('Roland') && !hall.getAnimations({subtree:true}).length")
            before=js("localStorage.getItem('ascension-redesign-save')")
            page.tap('#newCampaign')
            merrow()
            page.once('dialog',lambda dialog:dialog.dismiss())
            page.tap('#enterGame')
            assert js("localStorage.getItem('ascension-redesign-save')")==before
            for i in range(3): page.tap('#back')
            page.tap('#continueGame')
            page.wait_for_function('window.slice && !document.querySelector("#hall") && !document.getElementById("realmArrival")')
            assert js("arrivals.length===1 && arrivals[0][1]==='Returning to' && !document.getElementById('realmArrival')")
            assert js("slice.K.commanders[0].xp===37")
            js("delete slice.K.playerLordId; slice.saveGame('legacy')")
            page.reload()
            page.tap('#continueGame')
            merrow()
            page.tap('#enterGame')
            page.wait_for_function('window.slice && !document.querySelector("#hall") && !document.getElementById("realmArrival")')
            assert js("slice.K.playerLordId==='aveline-merrow' && slice.K.commanders[0].xp===37 && slice.K.commanders[0].name.includes('Roland')")
            def playing(name):
                page.wait_for_function("name=>SFX.settings().playing===name",arg=name,timeout=10000)
            playing('map')
            page.tap('#gbtn')
            page.tap('#realmSound')
            assert js('SFX.settings().muted && !SFX.settings().playing')
            page.tap('#realmSound')
            playing('map')
            page.tap('#gbtn')
            js('()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro()}')
            playing('city')
            js('()=>{slice.leavePlace()}')
            playing('map')
            js('()=>{const s=slice,[m,f]=s.S.armies;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);s.endOffer(true)}')
            playing('battle')
            other=browser.new_page(has_touch=True)
            other.add_init_script(observe_loading)
            other.on('pageerror',lambda e:errors.append(str(e)))
            other.goto('http://127.0.0.1:8826/')
            other.tap('#createProfile')
            other.fill('#sheet input','Tester')
            other.tap('#sheet form button')
            other.reload()
            other.wait_for_selector('#newCampaign')
            assert other.evaluate("actions.textContent.includes('Tester') && !window.slice")
            other.evaluate("data=>localStorage.setItem('ascension-redesign-save-replacement',data)",before)
            other.reload()
            other.wait_for_selector('#continueGame')
            assert other.evaluate("localStorage.getItem('ascension-redesign-save')")==before
            other.tap('#newCampaign')
            other.tap('[data-id=vellmark]')
            other.locator('#banners button').first.tap()
            other.once('dialog',lambda dialog:dialog.accept())
            other.tap('#enterGame')
            other.wait_for_function('window.slice && !document.querySelector("#hall") && !document.getElementById("realmArrival")',timeout=60000)
            assert other.evaluate("slice.K.playerEmpireId==='vellmark' && slice.K.commanders[0].xp!==37 && !localStorage.getItem('ascension-redesign-save-replacement')")
            assert other.evaluate("arrivals[0][0].endsWith('realms/vellmark.webp')")
            other.route('**/game/game.js*',lambda route:route.abort())
            other.reload()
            other.tap('#continueGame')
            other.wait_for_function("continueGame.textContent==='Reload'")
            assert other.evaluate("!document.querySelector('#realmArrival') && !hall.inert")
            assert not errors, errors
            browser.close()
            print('PASS entry, menu-map-city-battle music and in-game mute, recorded voices, reduced motion, start, resume and legacy adoption')
    finally:
        server.terminate()
