// The overview for users without administrator rights. The answers come from the real commands, see test_household.py.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const fixture=JSON.parse(fs.readFileSync('household_fixture.json','utf8'))
const SETTINGS='form,[data-edit],[data-home],[data-photo],[data-room-edit],[data-snap],[data-preset],[data-su],[data-open],[data-fixture],[data-why-light],[data-why],[data-group-edit],[data-group-run],[data-builder],[data-csv],[data-report],[data-reset],[data-backup],[data-household],[data-virtual],[data-mode][data-source]'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true})
  page.setDefaultTimeout(4000)
  const errors=[],file='custom_components/light_captain/'
  page.on('pageerror',e=>errors.push(e.message))
  const asked=[]
  page.on('dialog',d=>{asked.push(d.message());return d.accept()})
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),name=url.pathname.split('/').pop()
    if(url.pathname.startsWith('/light_captain/rooms/'))return r.fulfill({contentType:'image/webp',body:fs.readFileSync(file+'rooms/'+name)})
    if(url.pathname.startsWith('/light_captain/')&&fs.existsSync(file+'frontend/'+name))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file+'frontend/'+name,'utf8')})
    return name.endsWith('.js')?r.abort():r.fulfill({contentType:'text/html',body:'<style>body{margin:0;height:100vh}</style>'})
  })
  const open=async({admin=false,language='de',hostile=false}={})=>{
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:file+'panel.js'})
    await page.evaluate(([fixture,admin,language,hostile])=>{
      window.hacked=0
      const evil=hostile?'"><img src=x onerror="window.hacked++"><b>':''
      window.answers=structuredClone(fixture)
      const lamp=(name,state,modes=['brightness'],more={})=>({state,attributes:{friendly_name:name+evil,supported_color_modes:modes,...(state==='on'?{brightness:128,color_mode:modes[0]}:{}),...more}})
      window.states={'light.sofa':lamp('Sofa','on',['color_temp'],{min_color_temp_kelvin:2200,max_color_temp_kelvin:6500,color_temp_kelvin:2700}),
        'light.shelf':lamp('Regal','off',['rgb'],{effect_list:['Kerze'+evil]}),'light.hall':lamp('Flurlicht','off'),'light.plug':lamp('Steckdose','off',['onoff']),'light.loose':lamp('Lose','off'),
        'scene.bridge':{state:'x',attributes:{friendly_name:'Brücke'+evil}},'sensor.temp':{state:'20.4',attributes:{unit_of_measurement:'°C'+evil,friendly_name:'T'+evil}}}
      if(hostile)for(const view of Object.values(answers)){
        view.zones.forEach(z=>{z.name+=evil;z.presets.forEach(p=>{p.name+=evil;p.items.forEach(i=>{i.color=evil})})})
        view.details.forEach(d=>{d.status+=evil;d.control=true});view.status=view.status.map(s=>s+evil)
        view.shared.scenes.forEach(s=>{s.id+=evil;s.name+=evil;s.items.forEach(i=>{i.color=evil})});view.shared.actions.push('x'+evil)
        view.lightProfiles['light.sofa'].alias+=evil;view.lightProfiles['light.sofa'].icon=evil
        view.stats.forEach(s=>{if(s.months)s.months['2026-02'+evil]=Object.values(s.months)[0];if(s.periods)s.periods['2025'+evil]=Object.values(s.periods)[0]})
      }
      const area=(id,name,floor)=>({area_id:id,name:name+evil,floor_id:floor,icon:hostile?'mdi:x'+evil:null,...(hostile?{temperature_entity_id:'sensor.temp'}:{})})
      window.calls=[];window.asked=[]
      const p=window.panel=document.createElement('light-captain-panel')
      const areas={living:area('living','Wohnzimmer','eg'),hall:area('hall','Flur','eg'),office:area('office','Büro','og')}
      const entity=(id,area_id)=>({entity_id:id,area_id})
      window.push=()=>{p.hass={states:{...states},entities:Object.fromEntries([['light.sofa','living'],['light.shelf','living'],['light.hall','hall'],['light.plug','hall'],['light.loose','office']].map(([e,a])=>[e,entity(e,a)])),
        devices:{},areas,floors:{eg:{floor_id:'eg',name:'Erdgeschoss'+evil,level:0},og:{floor_id:'og',name:'Obergeschoss'+evil,level:1}},themes:{darkMode:true},language,user:{is_admin:admin},
        callService:async(...a)=>{calls.push(a)},
        callWS:async m=>{
          asked.push(m.type)
          const kind=m.type.split('/')[1]
          if(m.type==='fab3d/house')throw {code:'unknown_command'}
          if(kind==='household_overview'){if(window.denied)throw {code:'unauthorized'};if(window.lost)throw Error('Verbindung getrennt');return window.plainPage?{page:'simple'}:{...structuredClone(answers[m.view]),analysis:!window.noAnalysis,...(window.noAnalysis?{stats:[]}:{})}}
          if(kind==='household_values')return {living:{temperature:{value:21.5,unit:'°C'+evil,source:'heating_captain'},window:{value:true,source:'shutter_captain'+evil}}}
          if(kind==='household'){if(window.denied)throw {code:'unauthorized'};return {version:1,enabled:true,zones:[],scenes:[],actions:[]}}
          if(kind==='household_run'){calls.push(m);if(window.refuse)throw Error('Szene nicht freigegeben oder entfernt');return true}
          if(admin&&kind==='get')return {zones:[],revision:'r',setup:{state:'done'},captains:[],roomImages:{},overview:null,status:[],details:[],household:!!window.released,householdView:window.view||{page:'overview',analysis:false}}
          if(admin&&kind==='household_release'){calls.push(m);window.released=m.enabled;window.view={page:'overview',analysis:false,...window.view,...(m.page?{page:m.page}:{}),...('analysis' in m?{analysis:m.analysis}:{})};return {}}
          if(admin)return kind==='room_values'?{}:Promise.reject(Error('nicht nachgebildet'))
          throw Error('Unauthorized '+m.type)}}}
      push();document.body.append(p)
    },[fixture,admin,language,hostile])
  }
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const shot=async name=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'.png',fullPage:false})}
  const clean=async where=>assert.deepEqual(await page.locator(SETTINGS).evaluateAll(n=>n.map(b=>b.outerHTML.slice(0,160))),[],'no way to a setting: '+where)
  const tile=name=>page.locator('.roomTile').filter({has:page.getByRole('button',{name:'Raum öffnen · '+name})})

  // Overview
  await open()
  await tile('Wohnzimmer').waitFor()
  await tile('Wohnzimmer').getByText('21,5 °C').waitFor()
  assert.deepEqual(await page.locator('nav [data-tab]').evaluateAll(n=>n.map(b=>b.title)),['Übersicht','Analyse'])
  assert.equal(await page.locator('.roomTile').count(),2,'the hidden room stays hidden')
  assert.equal(await page.getByText('ausgeblendet').count(),0)
  assert.ok((await tile('Wohnzimmer').innerText()).includes('1 von 1 an'),'the hidden lamp is left out')
  await clean('overview')
  await shot('guest-overview')
  await tile('Wohnzimmer').getByRole('button',{name:'Raumlicht · Wohnzimmer'}).click()
  assert.deepEqual(await calls(),[['light','turn_off',{entity_id:['light.sofa']}]])
  await page.locator('.w-actions [data-st="scene|away"]').click()
  await page.locator('.w-actions').getByRole('button',{name:'Alles ausschalten'}).click()
  await page.locator('.w-favorites').getByRole('button',{name:'Film'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'scene',key:'away'},{type:'light_captain/household_run',action:'home',key:'all_off'},{type:'light_captain/household_run',action:'scene',key:'film'}])

  // Own quick actions in the order of the administrator, only the released ones
  assert.deepEqual(await page.locator('.w-actions .quick button').allInnerTexts(),['Flurlicht','Fernseher','Angezeigte Räume an','Couch','Alles ausschalten','Filmstart'])
  await page.locator('.w-actions').getByRole('button',{name:'Couch'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'shortcut',key:'couch'}])
  assert.deepEqual(asked,[],'quick actions do not ask')

  // Room with single lamps, scenes and the automation
  await page.getByRole('button',{name:'Raum öffnen · Wohnzimmer'}).click()
  await page.getByRole('heading',{name:'Automatik in diesem Raum'}).waitFor()
  await clean('room')
  await shot('guest-room')
  assert.ok((await page.locator('.guestZone').innerText()).includes('Automatik leuchtet · Präsenz'))
  await page.locator('.sceneCard').getByRole('button',{name:'Lesen'}).click()
  await page.locator('.sceneCard').getByRole('button',{name:'Film'}).click()
  await page.locator('.sceneCard').getByRole('button',{name:'Brücke'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'preset',zone:'Wohnen',key:'Lesen'},{type:'light_captain/household_run',action:'scene',key:'film'},['scene','turn_on',{entity_id:'scene.bridge'}]])
  await page.getByRole('button',{name:'Automatik pausieren'}).click()
  assert.deepEqual(await page.locator('.guestZone button').allTextContents(),['1 Stunde','Bis morgen','Bis ich fortsetze','Abbrechen'])
  await page.evaluate(()=>{for(const v of Object.values(answers))Object.assign(v.details[0],{paused:true,status:'paused',until:new Date(Date.now()+60000).toISOString()})})
  await page.getByRole('button',{name:'Bis morgen'}).click()
  await page.getByRole('button',{name:'Automatik fortsetzen'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'pause',zone:'Wohnen',mode:'day'},{type:'light_captain/household_run',action:'resume',zone:'Wohnen'}])
  await page.evaluate(()=>{window.refuse=true})
  await page.locator('.sceneCard').getByRole('button',{name:'Film'}).click()
  await page.waitForFunction(()=>panel.root.querySelector('[role=alert]').textContent.includes('nicht freigegeben'))
  await page.evaluate(()=>{window.refuse=false;for(const v of Object.values(answers)){v.fixed=['light.sofa'];v.details[0].control=false};return panel.load()})
  assert.ok(await page.locator('[data-toggle="light.sofa"]').isDisabled(),'a lamp without the right of this user')
  assert.ok(await page.getByRole('button',{name:'Automatik fortsetzen'}).isDisabled())
  assert.ok(await page.locator('[data-scene="scene.bridge"]').isEnabled(),'Home Assistant checks its own scenes')
  await page.locator('[data-area-back]').click()

  // Analysis
  await page.locator('[data-tab="3"]').click()
  await page.getByRole('heading',{name:'Wohnen'}).waitFor()
  const analysis=await page.locator('.workspace').innerText()
  assert.ok(analysis.includes('12.0 W')&&analysis.includes('0.120 kWh')&&analysis.includes('90 min an'),analysis)
  assert.ok(!/source\d|Lernen|prüfen/.test(analysis),analysis)
  await clean('analysis')
  await shot('guest-analysis')
  // The administrator takes the analysis back while it is open
  await page.evaluate(()=>{window.noAnalysis=true;return panel.load()})
  await tile('Flur').waitFor()
  assert.equal(await page.locator('nav [data-tab]').count(),0,'one page needs no navigation')
  assert.equal(await page.locator('.metric.power').evaluate(n=>n.localName),'div','no figure leads to a missing page')
  const open_to_all=['light_captain/household_overview','light_captain/household_values','light_captain/household_run','fab3d/house']
  assert.deepEqual((await page.evaluate(()=>[...new Set(asked)])).filter(t=>!open_to_all.includes(t)),[],'nothing else is asked')
  // A lost connection keeps the page, other releases replace it
  await page.evaluate(()=>{window.lost=true;return panel.load()})
  assert.ok(await tile('Flur').isVisible())
  await page.evaluate(()=>{window.lost=false;window.plainPage=true;return panel.load()})
  await page.locator('light-captain-household').waitFor({state:'attached'})
  await page.evaluate(()=>{window.plainPage=false;return panel.load()})
  await tile('Flur').waitFor()
  assert.equal(await page.locator('light-captain-household').count(),0)
  await page.evaluate(()=>{window.denied=true;return panel.load()})
  await page.getByText('noch nicht freigegeben').waitFor()
  assert.equal(await page.locator('.roomTile').count(),0)

  // Without quick actions on the overview the released scenes stay within reach
  await open()
  await tile('Flur').waitFor()
  await page.evaluate(()=>{for(const v of Object.values(answers))v.overview.widgets=['rooms'];return panel.load()})
  await page.locator('.guestHouse').getByRole('button',{name:'Flurlicht'}).waitFor()
  await page.locator('.guestHouse').getByRole('button',{name:'Filmstart'}).waitFor()
  // Sizes
  for(const [width,height] of [[320,640],[390,800],[800,1280],[1280,800]]){
    await page.setViewportSize({width,height})
    for(const step of ['overview','room','analysis']){
      if(step==='room')await page.getByRole('button',{name:'Raum öffnen · Wohnzimmer'}).click()
      if(step==='analysis'){await page.locator('[data-tab="3"]').click();await page.getByRole('heading',{name:'Wohnen'}).waitFor()}
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&panel.scrollWidth<=panel.clientWidth),step+' '+width)
      await shot('guest-'+step+'-'+width)
    }
    await page.locator('[data-tab="0"]').click()
  }
  if(process.env.SHOTS){await page.evaluate(()=>panel.appearance('light'));await shot('guest-light')}

  // English, chosen by the language of the user
  await open({language:'en'})
  await page.getByRole('button',{name:'Open room · Wohnzimmer'}).click()
  await page.getByRole('button',{name:'Pause automation'}).waitFor()
  assert.equal(await page.evaluate(()=>panel.language),'en')

  // Names and units with HTML stay text, on every page a user can open
  for(const admin of [false]){
    await open({admin,hostile:true})
    await page.locator('.roomTile').first().waitFor()
    await page.waitForTimeout(700)
    await page.locator('.tileName').first().click()
    await page.locator('.guestZone').first().waitFor()
    await page.locator('.guestZone button').first().click()
    await page.locator('[data-lamp]').first().click()
    await page.locator('[data-area-back]').click()
    await page.locator('[data-tab="3"]').click()
    await page.locator('details').first().waitFor()
    await page.evaluate(()=>panel.root.querySelectorAll('details').forEach(d=>{d.open=true}))
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(()=>window.hacked+panel.root.querySelectorAll('img[src=x]').length),0,'nothing from a name runs')
  }

  // The administrator decides and looks at the page
  await page.setViewportSize({width:1280,height:900})
  await open({admin:true})
  await page.locator('[data-tab="9"]').first().click()
  await page.getByRole('button',{name:'Für den Haushalt freigeben'}).click()
  await page.getByRole('switch',{name:'Analyse zeigen'}).click()
  await page.getByRole('switch',{name:'Analyse wird gezeigt'}).waitFor()
  await page.locator('.householdCard').scrollIntoViewIfNeeded()
  await shot('guest-settings')
  await page.getByRole('button',{name:'Einfache Seite'}).click()
  await page.getByText('je Zone eine Karte').waitFor()
  await page.locator('.householdCard').getByRole('button',{name:'Übersicht'}).click()
  await page.getByText('so, wie du sie eingerichtet hast').waitFor()
  assert.deepEqual((await calls()).map(({type,...m})=>m),[{enabled:true},{enabled:true,analysis:true},{enabled:true,page:'simple'},{enabled:true,page:'overview'}])
  await page.getByRole('button',{name:'Seite ansehen'}).click()
  await tile('Wohnzimmer').waitFor()
  await shot('guest-visit')
  assert.equal(await page.locator(SETTINGS.replace(',[data-household]','')).count(),0)
  await page.getByRole('button',{name:'Zurück zu den Einstellungen'}).click()
  await page.getByRole('button',{name:'Seite ansehen'}).waitFor()
  assert.ok(await page.locator('nav [data-tab]').count()===3&&await page.locator('.settingsList [data-tab]').count()>5,'the administrator has everything back')
  assert.deepEqual(errors,[])
  console.log('guest overview ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
