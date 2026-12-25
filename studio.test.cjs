// Scenes, light profiles, special functions, simulator and settings in the real panel.
// Answers come from studio_fixture.json. test_studio_panel.py checks them and everything sent here against the real commands.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const fixture=JSON.parse(fs.readFileSync('studio_fixture.json','utf8'))
const shots=process.env.STUDIO_SHOTS
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const page=await b.newPage({viewport:{width:1280,height:900}}),errors=[]
    page.setDefaultTimeout(4000)
    page.on('pageerror',e=>errors.push(e.message))
    const dialogs=[]
    let accept=true
    page.on('dialog',d=>{dialogs.push(d.message());return accept?d.accept():d.dismiss()})
    await page.route('**/*',r=>r.request().url().includes('/light_captain/studio.js')?
      r.fulfill({contentType:'text/javascript',path:'custom_components/light_captain/frontend/studio.js'}):
      r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
    await page.evaluate(f=>{
      const p=window.panel=document.querySelector('light-captain-panel'),full=f.answers.full
      window.sent=[];window.fail=null
      const entities=Object.fromEntries(Object.entries(f.areas).map(([id,a])=>[id,{area_id:a}]))
      const areas={living:{name:'Wohnzimmer',area_id:'living',floor_id:'ground'},office:{name:'Büro',area_id:'office',floor_id:'upper'},hall:{name:'Flur',area_id:'hall',floor_id:'ground'},bath:{name:'Bad',area_id:'bath',floor_id:'upper'}}
      const base=window.base={zones:f.zones,revision:'r',roomImages:{},captains:[],setup:'done',details:f.zones.map(()=>({conflicts:[],protection:{active:[],held:[],unknown:[]}})),status:f.zones.map(()=>'Bereit'),journal:[],stats:f.zones.map(()=>({})),learned:[],lightGroups:[],lightProfiles:{},version:'test'}
      let n=0
      p.hass={language:'de',states:f.states,entities,areas,devices:{},floors:{ground:{name:'Erdgeschoss'},upper:{name:'Obergeschoss'}},config:{time_zone:'Europe/Berlin'},
        callService:async()=>{},callWS:async msg=>{
          if(!msg.type.startsWith('light_captain/studio'))return structuredClone(msg.type==='light_captain/get'?base:{})
          const kind=msg.type.slice('light_captain/studio'.length+1)
          if(kind)window.sent.push(structuredClone(msg))
          if(kind&&window.fail){const e=window.fail;window.fail=null;throw Error(e)}
          if(kind==='save'){
            if(msg.revision!==full.revision)throw Error('stale')
            Object.assign(full.config,structuredClone(msg.changes))
            for(const [k,v] of Object.entries(full.config.home))full.home[k]=v
            full.revision='r'+ ++n
            return {revision:full.revision}
          }
          if(kind==='run'){
            if(msg.action==='scene_stop')delete full.runtime.scenes[msg.key]
            if(msg.action==='scene_start')full.runtime.scenes[msg.key]={name:msg.key,elapsed:1,length:2,release:{mode:'time',text:'nach Ablauf der Zeit',remaining:3600}}
            return true
          }
          if(kind==='preview')return {lights:[],seconds:30}
          if(kind==='calibrate')return {off:20,full:180,contribution:160}
          if(kind==='draft')return structuredClone(f.answers.draft)
          if(!kind)return structuredClone(msg.view==='log'?f.answers.log:msg.view==='runtime'?{runtime:full.runtime,revision:full.revision}:full)
          const answer=structuredClone(f.answers[{import:'imported'}[kind]||kind])
          if(kind==='import')answer.applied=msg.apply
          return answer
        }}
    },fixture)
    const loc=s=>page.locator(s).first(),click=s=>loc(s).click()
    const text=()=>page.evaluate(()=>panel.root.querySelector('section').innerText)
    const last=kind=>page.evaluate(k=>window.sent.filter(m=>m.type==='light_captain/studio_'+k).at(-1),kind)
    const go=async(tab,sub)=>{
      if(![0,4,9].includes(tab)){await click('nav [data-tab="9"]');await click(`.settingsList [data-tab="${tab}"]`)}
      else await click(`nav [data-tab="${tab}"]`)
      if(sub!==undefined)await click(`[data-st="sub|${tab}|${sub}"]`)
      await page.waitForFunction(()=>!panel.root.querySelector('section').innerText.match(/Wird (geladen|geprüft)|Loading …|Checking …/))
    }
    const shot=async name=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
    await loc('nav [data-tab="9"]').waitFor()
    await page.waitForFunction(()=>panel.studio?.data)
    await page.evaluate(()=>panel.load())

    // Every page in both languages, both looks and on small and large screens
    const pages=[[10,'scenes'],[10,'profiles'],[10,'groups'],[10,'palettes'],[7,'functions'],[7,'activities'],[7,'home'],[7,'library'],[5,'health'],[5,'simulator'],[4,'log'],[3,'lamps'],[3,'advice'],[9,'quick'],[9,'priorities'],[9,'house'],[9,'modes'],[9,'limits'],[9,'backup']]
    const seen={}
    const sound=async where=>{
      const found=await page.evaluate(()=>{
        const root=panel.root,box=root.querySelector('section'),wide=[...box.querySelectorAll('article,form,.fields,.field')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName)
        const nameless=[...box.querySelectorAll('button,input:not([type=hidden]),select')].filter(e=>e.offsetParent&&!(e.tagName==='BUTTON'&&e.textContent.trim()||e.getAttribute('aria-label')||e.closest('label')?.textContent.trim())).map(e=>e.outerHTML.slice(0,120))
        return {text:box.innerText,overflow:panel.scrollWidth>panel.clientWidth,wide,nameless}
      })
      assert.doesNotMatch(found.text,/undefined|NaN|\[object|null\b/,where)
      assert.equal(found.overflow,false,where+' is wider than the screen')
      assert.deepEqual(found.wide,[],where)
      assert.deepEqual(found.nameless,[],where)
      return found.text
    }
    for(const [width,look,lang] of [[1280,'dark','de'],[390,'light','en'],[360,'dark','de'],[820,'light','en']]){
      await page.setViewportSize({width,height:900})
      await page.evaluate(([l,look])=>{panel.language=l;panel.appearance(look);panel.draw()},[lang,look])
      for(const [tab,sub] of pages){
        await go(tab,sub)
        const body=await sound([width,lang,sub].join(' '))
        if(seen[sub+(lang==='de'?'en':'de')])assert.notEqual(body,seen[sub+(lang==='de'?'en':'de')],sub+' is translated')
        seen[sub+lang]=body
        if(width!==820)await shot([sub,width,lang].join('-'))
      }
    }
    assert.match(seen.scenesde,/Filmabend[\s\S]*Läuft/)
    assert.match(seen.scenesen,/Scenes · 2/)
    assert.match(seen.healthde,/Leuchten sind nicht erreichbar[\s\S]*Spiegel/)
    assert.match(seen.prioritiesde,/100 Alarmlicht[\s\S]*90 Bedienung von Hand/)
    assert.match(seen.logde,/Filmabend/)
    assert.equal(await page.evaluate(()=>panel.root.innerHTML.includes('<Sofa>')),false,'names are escaped')
    await page.setViewportSize({width:1280,height:900})
    await page.evaluate(()=>{panel.language='de';panel.draw()})

    // House modes: own values, a scene or no light per room
    await go(9);await click('.settingsList [data-st="sub|9|modes"]')
    const modeRow=a=>loc(`[data-st$="|${a}"][data-st^=modeEdit]`),modes=()=>page.evaluate(()=>panel.studio.c.modes),saveForm=async()=>{const n=await page.evaluate(()=>window.sent.length);await click('.studioForm [type=submit]');await page.waitForFunction(n=>window.sent.length>n&&!panel.root.querySelector('.studioForm'),n)}
    assert.equal(await page.locator('.modeList .pill').count(),5)
    assert.match(await modeRow('*').innerText(),/Alle Räume\s+15 % · sehr warm \(2400 K\) · Standard/)
    assert.match(await modeRow('living').innerText(),/Wohnzimmer\s+Stehlampe <Sofa>, Lichtband · 15 % · Farbe/)
    assert.match(await modeRow('hall').innerText(),/Licht bleibt aus[\s\S]*Probelauf/)
    await modeRow('living').click()
    assert.deepEqual(await page.evaluate(()=>[...panel.root.querySelectorAll('.studioForm .field:not([hidden])')].map(e=>e.dataset.f)),['kind','level','tone','lights','now'])
    await sound('mode form');await shot('form-mode')
    await loc('[data-f=kind] select').selectOption('scene')
    assert.deepEqual(await page.evaluate(()=>[...panel.root.querySelectorAll('.studioForm .field:not([hidden])')].map(e=>e.dataset.f)),['kind','scene','now'])
    await click('.studioForm [type=submit]')
    assert.match(await loc('.studioForm [role=alert]').innerText(),/Szene/)
    await loc('[data-f=scene] select').selectOption('scene.cinema');await loc('[data-f=now] input').check();await saveForm()
    assert.deepEqual((await modes()).Filmabend.living,{kind:'scene',level:50,kelvin:0,color:'',lights:[],scene:'scene.cinema',now:true})
    assert.match(await modeRow('living').innerText(),/Szene: Kino · sofort beim Wechsel/)
    await modeRow('living').click();await loc('[data-f=kind] select').selectOption('values')
    assert.equal(await page.locator('[data-f=lights] :checked').count(),3,'all lamps of the room are chosen at first')
    await loc('[data-f=level] input').fill('25');await loc('[data-f=now] input').uncheck();await saveForm()
    assert.deepEqual((await modes()).Filmabend.living.lights,[],'all lamps are kept as all, so that new ones join in')
    await modeRow('hall').click();await loc('[data-f=kind] select').selectOption('like');await saveForm()
    assert.equal('hall' in (await modes()).Filmabend,false)
    await click('.modeList details summary');await modeRow('bath').click()
    assert.match(await loc('.studioForm').innerText(),/keine Automatik/)
    assert.equal(await loc('[data-f=now] input').isChecked(),true)
    await loc('[data-f=kind] select').selectOption('off');await saveForm()
    assert.equal((await modes()).Filmabend.bath.now,true)
    await click('[data-st="mode|Gäste"]')
    assert.match(await modeRow('*').innerText(),/60 % · warm \(2700 K\)$/m)
    await modeRow('*').click()
    assert.equal(await page.locator('.studioForm [data-f=now],.studioForm [data-f=lights]').count(),0)
    await loc('[data-f=kind] select').selectOption('like');await saveForm()
    assert.equal('Gäste' in (await modes()),false)
    await go(9);await click('.settingsList [data-tab="2"]');await click('.connectHouse [data-st="open|9|modes"]')
    assert.match(await text(),/Hausmodi/)
    // Without a zone that follows a house mode the page says how to get there.
    await page.evaluate(()=>{base.zones=base.zones.map(z=>({...z,mode:''}));return panel.load()})
    assert.match(await text(),/Noch keine Zone folgt einem Hausmodus/)

    // A new scene from the current light, with own values for one lamp
    await go(10,'scenes')
    await click('[data-st="scene|new"]')
    await loc('.quickScene [data-capture]').selectOption('living')
    await page.waitForFunction(()=>panel.root.querySelectorAll('[data-f=items] [data-row]').length===3)
    await click('.studioForm [type=submit]')
    assert.match(await loc('.studioForm [role=alert]').innerText(),/Name/)
    await loc('.studioForm [data-f=name] input').fill('Abend zu zweit')
    const row=page.locator('[data-f=items] [data-row]').nth(1)
    await row.locator('[data-f=level] input').fill('35')
    await row.locator('details summary').click()
    await row.locator('[data-f=delay] input').fill('4')
    await row.locator('[data-f=fade] input').fill('9')
    await sound('scene form');await shot('form-scene')
    await click('[data-try]')
    await page.waitForFunction(()=>panel.root.querySelector('.studioForm [role=alert]').textContent.includes('Vorschau läuft'))
    assert.equal((await last('preview')).scene.steps[0].items.length,3)
    await page.evaluate(()=>panel.load())
    assert.equal(await page.locator('.studioForm').count(),1,'the regular refresh keeps the form')
    await page.evaluate(()=>{window.fail='Einstellungen wurden inzwischen geändert. Bitte neu laden.'})
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('.studioForm [role=alert]').textContent.includes('inzwischen'))
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Abend zu zweit'))
    const scene=(await last('save')).changes.scenes.at(-1)
    assert.equal(scene.id,'abend-zu-zweit')
    assert.deepEqual([scene.area,scene.steps[0].items[1].level,scene.steps[0].items[1].delay,scene.steps[0].items[1].fade,scene.steps[0].items[0].fade],['living',35,4,9,null])
    await click('[data-st="start|abend-zu-zweit"]')
    assert.deepEqual(await last('run'),{type:'light_captain/studio_run',action:'scene_start',key:'abend-zu-zweit'})
    // Palette and ready-made sequence
    await click('[data-st="sceneCopy|film"]')
    await loc('details:has(.quickScene)>summary').click()
    await loc('[data-palette]').selectOption('std:2')
    await loc('[data-motion]').selectOption('colors')
    assert.equal(await page.locator('[data-f=steps]>fieldset>[data-rows]>[data-row]').count(),4)
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Filmabend 2'))
    assert.deepEqual((await last('save')).changes.scenes.at(-1).steps.map(s=>s.items[0].color),['#0b6e99','#2aa7c9','#8fe0d8','#e8d9b0'])

    // Light profile: drag a point, type a value, use the keyboard, look at another day
    await go(10,'profiles')
    await click('[data-st="profile|new|natural"]')
    const dot=page.locator('.curve circle').nth(3),at=await dot.boundingBox()
    await page.mouse.move(at.x+at.width/2,at.y+at.height/2);await page.mouse.down();await page.mouse.move(at.x+60,at.y+60,{steps:4});await page.mouse.up()
    assert.notEqual(await loc('[data-point] [data-k=level]').inputValue(),'100')
    await loc('[data-point] [data-k=level]').fill('77');await loc('[data-point] [data-k=level]').press('Tab')
    await loc('[data-point] [data-k=value]').fill('13:30');await loc('[data-point] [data-k=value]').press('Tab')
    await page.locator('.curve circle').nth(3).focus();await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowRight')
    assert.equal(await loc('[data-point] [data-k=level]').inputValue(),'78')
    assert.equal(await loc('[data-point] [data-k=value]').inputValue(),'13:35')
    await loc('[data-point] [data-k=anchor]').selectOption('sunset')
    await click('[data-axis=kelvin]');await click('[data-new]')
    await loc('.curve details summary').click()
    await loc('[data-day]').fill('2026-12-21')
    await page.waitForFunction(()=>window.sent.some(m=>m.type.endsWith('_curve')&&m.date==='2026-12-21'))
    await sound('profile form');await shot('form-profile')
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Lichtprofile · 2'))
    const profile=(await last('save')).changes.profiles.at(-1)
    assert.equal(profile.points.length,8);assert.equal(profile.points[3].anchor,'sunset');assert.equal(profile.points[3].level,78)
    await click(`[data-st="assign|new|${profile.id}"]`)
    await loc('[data-f=target] select').selectOption('area|office')
    await loc('.studioForm details summary').click()
    await loc('[data-f=days] input[value="5"]').check();await loc('[data-f=seasons] input[value=winter]').check()
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Winter'))
    const assigned=(await last('save')).changes.assignments.at(-1)
    assert.deepEqual([assigned.target,assigned.days,assigned.seasons,assigned.active],[{type:'area',id:'office'},[5],['winter'],true])
    await click('[data-st="profile|tag"]');await click('[data-remove]')
    await page.waitForFunction(()=>panel.root.querySelector('.studioForm [role=alert]').textContent.includes('noch zugeordnet'))
    await click('[data-cancel-form]')

    // Special functions start switched off. Alarm light needs an explicit confirmation.
    await go(7,'functions')
    for(const kind of ['wake','sleep','follow','replay','path','guest','cleaning','tv','notify','eco','alarm']){
      await click(`[data-st="fn|new|${kind}"]`)
      await sound('form '+kind)
      await click('[data-cancel-form]')
      await loc('[data-st="fn|new|wake"]').waitFor()
    }
    await click('[data-st="fn|new|wake"]')
    await click('.studioForm [type=submit]')
    assert.match(await loc('.studioForm [role=alert]').innerText(),/Leuchten/)
    await loc('[data-f=targets] input[value="light|light.bath"]').check()
    await shot('form-wake')
    await click('.studioForm [type=submit]')
    await loc('[data-st="fnrun|aufwachlicht|trial"]').waitFor()
    assert.equal((await last('save')).changes.functions.at(-1).run,'off')
    await click('[data-st="fnrun|aufwachlicht|trial"]')
    await loc('[data-st="fnrun|aufwachlicht|trial"][aria-pressed=true]').waitFor()
    // A trigger for functions that also start by hand. The states follow the chosen device.
    await click('[data-st="fn|new|sleep"]')
    assert.equal(await loc('[data-f=entity]').isVisible(),true,'the trigger is not hidden under advanced settings')
    const shown=k=>page.evaluate(k=>{const e=panel.root.querySelector(`[data-f=${k}]`);return !!e&&getComputedStyle(e).display!=='none'},k)
    const states=()=>page.evaluate(()=>[...panel.root.querySelectorAll('[data-f=state] option')].map(o=>o.value))
    assert.deepEqual([await shown('state'),await shown('endWith')],[false,false])
    await loc('[data-f=targets] input[value="light|light.bath"]').check()
    await loc('[data-f=entity] select').selectOption('event.remote')
    assert.deepEqual([await states(),await loc('[data-f=state] select').inputValue(),await shown('endWith')],[['*','initial_press','long_press'],'*',false])
    await loc('[data-f=entity] select').selectOption('input_boolean.sleep')
    assert.deepEqual([await states(),await loc('[data-f=state] select').inputValue(),await shown('endWith')],[['on','off'],'on',true])
    await sound('form trigger');await shot('form-trigger')
    await click('.studioForm [type=submit]')
    await loc('[data-st="fnrun|einschlaflicht|trial"]').waitFor()
    assert.deepEqual((({entity,state,endWith})=>({entity,state,endWith}))((await last('save')).changes.functions.at(-1)),{entity:'input_boolean.sleep',state:'on',endWith:false})
    assert.match(await text(),/Auslöser: Schlafmodus/)
    await click('[data-st="fn|einschlaflicht"]')
    assert.deepEqual([await loc('[data-f=entity] select').inputValue(),await shown('state')],['input_boolean.sleep',true])
    await loc('[data-f=entity] select').selectOption('event.remote');await loc('[data-f=state] select').selectOption('long_press')
    await click('.studioForm [type=submit]')
    await loc('[data-st="fn|einschlaflicht"]').waitFor()
    assert.equal((await last('save')).changes.functions.at(-1).state,'long_press')
    for(const kind of ['guest','eco','cleaning']){
      await click(`[data-st="fn|new|${kind}"]`)
      assert.equal(await loc('[data-f=entity]').isVisible(),true,kind)
      if(kind==='eco'){
        assert.equal(await shown('value'),false)
        await loc('[data-f=entity] select').selectOption('input_boolean.guests')
        assert.equal(await shown('value'),true)
      }
      await click('[data-cancel-form]')
      await loc('[data-st="fn|new|wake"]').waitFor()
    }
    accept=false
    await click('[data-st="fnrun|melder|live"]')
    assert.match(dialogs.at(-1),/ersetzt keine zertifizierte/)
    assert.equal((await last('save')).changes.functions.find(f=>f.id==='melder').run,'off')
    accept=true
    await click('[data-st="fnrun|melder|live"]')
    await loc('[data-st="fnrun|melder|live"][aria-pressed=true]').waitFor()
    assert.equal((await last('save')).changes.functions.find(f=>f.id==='melder').approved,true)

    // A template asks, shows the result and only then stores it
    await go(7,'library')
    await click('[data-st="template|path"]')
    await loc('[data-f=sensors] input[value="binary_sensor.hall"]').check()
    await loc('[data-f=lights] select').selectOption('light.stairs')
    await click('[data-add=lights]')
    await page.locator('[data-f=lights] select').nth(1).selectOption('light.hall')
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Sonderfunktionen · '))
    assert.match(dialogs.at(-1),/Nachtweg/)
    assert.deepEqual((await last('draft')).values.lights,['light.stairs','light.hall'],'the chosen order is kept')

    // Activity, whole home and overview
    await go(7,'activities')
    await click('[data-st="activity|new"]')
    await loc('[data-f=kind] select').selectOption('cook')
    await loc('[data-f=area] select').selectOption('living');await loc('[data-f=scene] select').selectOption('hell')
    await click('.studioForm [type=submit]')
    await loc('[data-st="activity|living-kochen"]').waitFor()
    await go(7,'home');await click('[data-st="homeEdit|leave"]')
    await loc('[data-f=active] input').check();await loc('[data-f=except] input[value="light|light.hall"]').check()
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Ausgenommen'))
    assert.deepEqual((await last('save')).changes.home.leave.except,[{type:'light',id:'light.hall'}])
    assert.match(await text(),/Schnellzugriff“ noch nicht/)
    await page.evaluate(()=>{base.overview={widgets:['rooms','actions','favorites']}})
    await click('nav [data-tab="0"]');await page.evaluate(()=>panel.load())
    const prompts=dialogs.length
    await click('.quick [data-st="home|leave"]')
    await page.waitForFunction(()=>window.sent.at(-1).action==='home')
    assert.equal(dialogs.length,prompts,'a whole-home action in the quick actions does not ask')

    // Own quick actions: edit from the overview, add one per effect, sort, hide, replace a built-in one, delete
    const labels=()=>page.evaluate(()=>[...panel.root.querySelectorAll('.quick button')].map(b=>b.textContent.trim()))
    const names=()=>page.evaluate(()=>[...panel.root.querySelectorAll('.quickRows strong')].map(b=>b.textContent))
    assert.deepEqual(await labels(),['Haus verlassen','Gute Nacht','Lese<b>ecke','Schlafen','Angezeigte Räume aus','Angezeigte Räume an'])
    await shot('quick-overview')
    const asked=dialogs.length
    await click('.quick [data-st="shortcut|lesen"]')
    await page.waitForFunction(()=>window.sent.at(-1).action==='shortcut')
    assert.equal(dialogs.length,asked,'an own quick action does not ask')
    await click('.w-actions [data-st="open|9|quick"]')
    await loc('.quickRows').waitFor()
    const fill=async(kind,name)=>{
      await click('[data-st="shortcutEdit|new"]')
      await loc('.studioForm [data-f=name] input').fill(name)
      if(kind)await loc('[data-f=kind] select').selectOption(kind)
    }
    const visible=()=>page.evaluate(()=>[...panel.root.querySelectorAll('.studioForm [data-f]')].filter(e=>e.offsetParent&&!e.closest('details:not([open])')).map(e=>e.dataset.f))
    const store=async name=>{await click('.studioForm [type=submit]');await page.waitForFunction(n=>[...panel.root.querySelectorAll('.quickRows strong')].some(s=>s.textContent===n),name);return (await last('save')).changes.shortcuts.at(-1)}
    await fill('','Leseabend')
    assert.deepEqual(await visible(),['name','kind','do','targets','level','tone','icon','household'])
    await click('.studioForm [type=submit]')
    assert.match(await loc('.studioForm [role=alert]').innerText(),/Räume oder Leuchten/)
    await loc('[data-f=do] select').selectOption('off')
    assert.equal((await visible()).includes('level'),false)
    await loc('[data-f=do] select').selectOption('on')
    await loc('[data-f=targets] input[value="area|living"]').check();await loc('[data-f=level] input').fill('35')
    await loc('[data-tone]').selectOption('white')
    await loc('.iconPick input[value=sofa-outline]').check({force:true})
    await sound('shortcut form');await shot('form-shortcut')
    let made=await store('Leseabend')
    assert.deepEqual(made,{name:'Leseabend',icon:'sofa-outline',kind:'light',do:'on',targets:[{type:'area',id:'living'}],except:[],level:35,kelvin:2700,color:'',scene:'',function:'',state:'',entity:'',household:false,id:'leseabend'})
    for(const [kind,field,value,fields] of [['scene','scene','film',['scene']],['function','function','putzen',['function']],['state','state','guest',['do','state']],['entity','entity','input_boolean.guests',['entity']]]){
      await fill(kind,'Knopf '+kind)
      assert.deepEqual(await visible(),['name','kind',...fields,'icon','household'],kind)
      await click('.studioForm [type=submit]')
      assert.notEqual(await loc('.studioForm [role=alert]').innerText(),'',kind+' needs a choice')
      await loc(`[data-f=${field}] select`).selectOption(value)
      made=await store('Knopf '+kind)
      assert.deepEqual([made.kind,made[field],made.targets],[kind,value,[]])
    }
    await sound('quick page')
    // Another effect leaves nothing of the old one behind
    await click('[data-st="shortcutEdit|leseabend"]')
    await loc('[data-f=kind] select').selectOption('scene');await loc('[data-f=scene] select').selectOption('film')
    await click('.studioForm [type=submit]');await loc('.quickRows').waitFor()
    assert.deepEqual((({kind,targets,level,kelvin,scene})=>({kind,targets,level,kelvin,scene}))((await last('save')).changes.shortcuts.find(s=>s.id==='leseabend')),{kind:'scene',targets:[],level:0,kelvin:0,scene:'film'})
    // Sort and hide
    await click('[data-st="quickMove|own:lesen|-1"]')
    await page.waitForFunction(()=>panel.root.querySelectorAll('.quickRows strong')[1].textContent==='Lese<b>ecke')
    assert.equal(await page.evaluate(()=>panel.root.activeElement.dataset.st),'quickMove|own:lesen|-1','the focus stays on the moved row')
    await click('[data-st="quickMove|own:lesen|-1"]')
    await page.waitForFunction(()=>panel.root.querySelectorAll('.quickRows strong')[0].textContent==='Lese<b>ecke')
    await click('[data-st="quickHide|home:night|1"]')
    await loc('[data-st="quickHide|home:night|0"]').waitFor()
    // A built-in button becomes an own one in its place
    const place=(await names()).indexOf('Angezeigte Räume aus')
    await click('[data-st="shortcutFrom|off"]')
    assert.match(await loc('.studioForm').innerText(),/eigener Knopf/)
    await loc('.studioForm [data-f=name] input').fill('Unten aus')
    made=await store('Unten aus')
    assert.deepEqual([made.do,made.targets.every(t=>t.type==='area'),made.targets.length],['off',true,4])
    assert.equal((await names())[place],'Unten aus')
    await sound('quick page sorted');await shot('quick-settings')
    await click('[data-st="shortcutEdit|knopf-state"]');await click('[data-remove]')
    await page.waitForFunction(()=>!panel.root.querySelector('.studioForm')&&!panel.root.querySelector('.quickRows').innerText.includes('Knopf state'))
    await page.setViewportSize({width:360,height:800});await sound('quick page narrow');await shot('quick-settings-phone')
    await page.setViewportSize({width:1280,height:900})
    await click('nav [data-tab="0"]');await page.evaluate(()=>panel.load())
    assert.deepEqual(await labels(),['Lese<b>ecke','Haus verlassen','Schlafen','Leseabend','Knopf scene','Knopf function','Knopf entity','Unten aus','Angezeigte Räume an'])
    await shot('quick-overview-own')
    await click('.tileName[data-area-open="living"]')
    await click('[data-st="act|living|lesen"]')
    await page.waitForFunction(()=>window.sent.at(-1).action==='activity')
    await click('[data-area-back]');await click('.tileName[data-area-open="office"]')
    assert.match(await text(),/Von Hand eingestellt[\s\S]*Schreibtisch/)
    await sound('room');await shot('room')

    // Zone: advanced presence and daylight, with calibration
    await click('nav [data-tab="9"]');await click('.settingsList [data-tab="8"]');await click('[data-open="0"]')
    for(const [n,part] of [[3,'presence'],[5,'lux']]){
      await click(`[data-section="${n}"]`);await click(`[data-st="zone|Wohnen|${part}"]`)
      await sound('zone '+part);await shot('form-'+part)
      if(part==='lux'){await click('[data-measure]');await page.waitForFunction(()=>panel.root.querySelector('[data-f=contribution] input').value==='160')}
      await click('.studioForm [type=submit]')
      await loc(`[data-section="${n}"]`).waitFor()
    }
    assert.equal((await last('save')).changes.zones.Wohnen.lux.contribution,160)
    await click('[data-section="8"]')

    // Simulator: sends assumptions only, never a command
    await go(5,'simulator')
    await loc('#simulator [name=time]').fill('21:00');await loc('[data-assume="binary_sensor.living"]').selectOption('on')
    const before=await page.evaluate(()=>window.sent.length)
    await click('#simulator [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Ergebnis'))
    assert.deepEqual(await page.evaluate(n=>window.sent.slice(n).map(m=>m.type),before),['light_captain/studio_simulate'])
    assert.equal((await last('simulate')).assume['binary_sensor.living'],'on')
    assert.equal(await loc('#simulator [name=time]').inputValue(),'21:00')
    await sound('simulation');await shot('simulation')

    // Why is this lamp like this
    await page.evaluate(()=>panel.lightDecision('light.desk'))
    await page.waitForFunction(()=>panel.root.querySelector('dialog [data-more]').innerText.includes('Von Hand eingestellt'))
    assert.doesNotMatch(await loc('dialog').innerText(),/undefined|NaN|null\b/)
    await shot('decision')
    await click('dialog [data-st="release|light.desk"]')
    await page.waitForFunction(()=>window.sent.at(-1).action==='release'&&!panel.root.querySelector('dialog'))

    // Settings, backup and restore with preview
    for(const [sub,open,change] of [['priorities','editPriorities',async()=>loc('[data-f=eco] input').fill('35')],['priorities','editRelease',async()=>loc('[data-release]').selectOption('sunrise')],
      ['house','editHouse',async()=>loc('[data-f=guest] select').selectOption('input_boolean.guests')],['house','building|new',async()=>{await loc('[data-f=name] input').fill('Haupthaus');await loc('[data-f=floors] input').first().check()}],
      ['limits','limit|new',async()=>{await loc('[data-f=light] select').selectOption('light.desk');await loc('[data-f=min] input').fill('12')}],['limits','editLimits',async()=>loc('[data-f=days] input').fill('30')]]){
      await go(9);await click(`[data-st="sub|9|${sub}"]`);await click(`[data-st="${open}"]`)
      await change();await sound(open)
      const count=await page.evaluate(()=>window.sent.length)
      await click('.studioForm [type=submit]')
      await page.waitForFunction(n=>window.sent.length>n&&!panel.root.querySelector('.studioForm'),count)
    }
    assert.deepEqual(await page.evaluate(()=>{const c=panel.studio.c;return [c.priorities,c.release.mode,c.house.guest,c.buildings[0].floors.length,c.lights['light.desk'].min,c.log.days]}),[{eco:35},'sunrise','input_boolean.guests',1,12,30])
    await go(9);await click('[data-st="sub|9|backup"]')
    const [download]=await Promise.all([page.waitForEvent('download'),click('[data-st="export"]')])
    const saved=JSON.parse(fs.readFileSync(await download.path(),'utf8'))
    assert.equal(saved.format,'light-captain-studio');assert.equal(saved.settings.scenes.length,4);assert.equal('log' in saved.settings,true)
    await loc('[data-import]').setInputFiles({name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')})
    await page.waitForFunction(()=>panel.root.querySelector('[data-import-result]').innerText.includes('keine Sicherung'))
    await loc('[data-import]').setInputFiles({name:'x.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))})
    await loc('[data-apply]').waitFor()
    assert.equal((await last('import')).apply,false)
    assert.match(await loc('[data-import-result]').innerText(),/See/)
    await shot('import')
    await click('[data-apply]')
    await page.waitForFunction(()=>window.sent.at(-1).apply===true)

    // Palette from a picture stays in the browser
    await go(10,'palettes');await click('[data-st="palette|new"]')
    const picture=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');x.fillStyle='#c02020';x.fillRect(0,0,40,40);x.fillStyle='#2040c0';x.fillRect(0,0,14,40);return c.toDataURL().split(',')[1]})
    await loc('[data-image]').setInputFiles({name:'x.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')})
    await page.waitForFunction(()=>panel.root.querySelector('[data-f=color] input').value==='#c02020')
    await loc('[data-f=name] input').fill('Bild');await loc('[data-harmony]').selectOption('triad')
    assert.equal(await page.locator('[data-f=color]').count(),3)
    await click('.studioForm [type=submit]')
    await page.waitForFunction(()=>panel.root.querySelector('section').innerText.includes('Bild'))
    assert.deepEqual(errors,[])

    // Everything sent is checked against the real commands by test_studio_panel.py
    const sent=(await page.evaluate(()=>window.sent)).map(({revision,...m})=>m)
    const unique=[...new Map(sent.map(m=>[JSON.stringify(m),m])).values()].filter(m=>m.type!=='light_captain/studio_check'&&m.type!=='light_captain/studio_energy')
    const file='studio_sent.json',out=JSON.stringify(unique)+'\n'
    if(process.env.STUDIO_RECORD)fs.writeFileSync(file,out)
    const kinds=l=>[...new Set(l.map(m=>m.type+(m.action?' '+m.action:'')))].sort()
    assert.deepEqual(kinds(unique),kinds(JSON.parse(fs.readFileSync(file,'utf8'))),'run with STUDIO_RECORD=1 and check test_studio_panel.py')
    console.log('studio ok')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
