// Start page by Home Assistant areas. Synthetic households, no network and no real Home Assistant.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
  await page.goto('http://panel.test/')
  await page.evaluate(()=>localStorage.setItem('lc-dashboard','metrics,power,presence,alerts'))
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  await page.evaluate(()=>{
    const states={},entities={}
    const lamp=(id,area,state='off',attributes={},registry={})=>{
      states['light.'+id]={state,attributes:{friendly_name:id,supported_color_modes:['brightness'],...attributes}}
      entities['light.'+id]={entity_id:'light.'+id,area_id:area,...registry}
    }
    lamp('studio_a','studio','on',{brightness:128})
    lamp('studio_b','studio','off')
    lamp('studio_plain','studio','off',{supported_color_modes:['onoff']})
    // The group repeats two lamps and also holds one that has no area of its own.
    lamp('studio_group','studio','on',{entity_id:['light.studio_a','light.studio_b','light.orphan']})
    lamp('orphan',null)
    lamp('loft','loft','unavailable')
    lamp('cellar',null)
    lamp('outside',null)
    lamp('hidden','loft','on',{},{hidden_by:'user'})
    lamp('status_led','loft','on',{},{entity_category:'config'})
    const areas={loft:{area_id:'loft',name:'Loft <1>',floor_id:'up'},studio:{area_id:'studio',name:'Studio',floor_id:'ground'},
      store:{area_id:'store',name:'Store',floor_id:'ground'},empty:{area_id:'empty',name:'Empty room',floor_id:'up'}}
    const zone=(name,lights,x={})=>({name,lights,scenes:[],presets:[],rules:[],...x})
    // The cellar lamp gets its room from the zone.
    const zones=[zone('Studio A',['light.studio_a'],{auto:true,lux:'sensor.lux'}),zone('Studio B',['light.studio_b'],{trial:true}),
      zone('Store',['light.cellar'],{localArea:'store'})]
    const data={zones,revision:'r1',captains:[],roomImages:{},overview:null,status:['Bereit','Bereit','Bereit'],
      details:[{lux:80,presence:'on',priority:'Automatik'},{presence:'off',priority:'Automatik'},{priority:'Automatik'}]}
    window.data=data;window.calls=[]
    const p=window.panel=document.querySelector('light-captain-panel')
    p.hass={states,entities,areas,devices:{},floors:{ground:{name:'Ground'},up:{name:'Upper'}},themes:{darkMode:true},
      callService:async(...a)=>{calls.push(a)},
      callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type!=='light_captain/overview')throw Error('Unexpected request '+m.type)
        calls.push(m)
        if(window.conflict)throw Error('Changed elsewhere')
        data.overview=m.overview
        return structuredClone(m.overview)
      }}
  })
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click(),count=s=>page.locator(s).count()
  const tiles=()=>page.locator('.roomTile').evaluateAll(list=>list.map(n=>n.dataset.tile??n.dataset.key))
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const fits=async name=>assert.deepEqual(await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,
    ...[...panel.root.querySelectorAll('.roomTile,.metric,.homeBar,.wtools')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+' '+n.textContent.trim().slice(0,40))]),[0],name)

  // Rooms instead of zones, floors in Home Assistant order, every lamp once
  await loc('.roomTile').waitFor()
  assert.deepEqual(await tiles(),['studio','store','loft'])
  assert.equal(await count('.grid article'),0)
  const lamps=await page.evaluate(()=>Object.fromEntries([...panel.rooms].map(([id,r])=>[id,r.lamps])))
  assert.deepEqual(lamps.studio.sort(),['light.orphan','light.studio_a','light.studio_b','light.studio_plain'])
  assert.deepEqual([lamps.store,lamps.loft,lamps['']],[['light.cellar'],['light.loft'],['light.outside']])
  assert.match(await loc('[data-tile=studio]').innerText(),/1 von 4 an\s+Automatik\s+Studio\s+Belegt\s+80\slx/)
  assert.match(await loc('[data-tile=loft]').innerText(),/Nicht erreichbar\s+Loft <1>/)
  assert.equal(await loc('[data-area-power=loft]').isDisabled(),true)

  // Choice from older versions stays until a layout is saved
  assert.equal(await count('.metric'),6)
  assert.equal(await count('.w-notices'),1)

  // The figure names the occupied rooms
  assert.equal((await loc('[data-value=presence]').innerText()).replace(/\s+/g,' '),'Räume belegt 1 Studio')
  await page.evaluate(()=>{data.details[0].presence='off';return panel.load()})
  assert.match(await loc('[data-value=presence]').innerText(),/0\s+Kein Raum belegt/)
  await page.evaluate(()=>{data.details[0].presence='on';return panel.load()})

  // Control: only reachable lamps, dimming leaves dark lamps off
  await click('[data-area-power=studio]')
  await loc('[data-area-dim=studio]').fill('40')
  assert.deepEqual(await calls(),[['light','turn_off',{entity_id:await page.evaluate(()=>panel.rooms.get('studio').lamps)}],
    ['light','turn_on',{entity_id:['light.studio_a'],brightness_pct:40}]])
  await page.evaluate(()=>{
    panel.root.activeElement?.blur()
    panel.hass={...panel.h,states:{...panel.h.states,'light.studio_a':{...panel.h.states['light.studio_a'],state:'off'}}}
  })
  assert.match(await loc('[data-tile=studio]').innerText(),/Alle aus/)
  assert.equal(await loc('[data-value=on] b').innerText(),'0')
  await loc('[data-area-dim=studio]').fill('30')
  assert.deepEqual((await calls())[0][2].entity_id.sort(),['light.orphan','light.studio_a','light.studio_b'])

  // Room page leads to the zone and back
  await click('.tileName')
  await loc('.focusRoom article.roomCard').waitFor()
  assert.equal(await count('.focusRoom [data-toggle]'),4)
  assert.equal(await count('.focusRoom [data-open]'),2)
  await click('.focusRoom [data-open="0"]')
  await loc('[data-section="0"]').waitFor()
  await click('[data-open="0"]')
  await click('[data-area-back]')
  await click('[data-home-floor=up]')
  assert.deepEqual(await tiles(),['loft'])
  await click('[data-home-floor=""]')
  await click('.quiet [data-area-open=""]')
  assert.equal(await count('.focusRoom [data-toggle]'),1)
  await click('[data-area-back]')

  // Edit mode: hide, order by arrow and drag, sections and figures. Nothing is stored before saving.
  await click('[data-tab="9"]')
  await click('[data-home=edit]')
  await click('[data-home-show=store]')
  await click('[data-key=loft][data-home-move="room,-1"]')
  assert.deepEqual((await tiles()).slice(0,3),['studio','loft','store'])
  const from=await loc('[data-key=loft] [data-handle]').boundingBox(),to=await loc('.roomTile[data-key=studio]').boundingBox()
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2)
  await page.mouse.down()
  await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:6})
  await page.mouse.up()
  assert.deepEqual((await tiles()).slice(0,3),['loft','studio','store'])
  await click('[data-home-kpi=power]')
  await click('[data-home-kpi=presence]')
  // Sizes: one tile, one section, then every room at once
  const width=s=>loc(s).evaluate(n=>Math.round(n.getBoundingClientRect().width)),before=await width('.roomTile[data-key=loft]')
  await click('[data-home-size=l][data-key=loft]')
  assert.equal(await width('.roomTile[data-key=loft]')>before*1.9,true)
  assert.equal(await page.evaluate(()=>panel.root.activeElement.dataset.homeSize+panel.root.activeElement.dataset.key),'lloft')
  await click('[data-home-size=s][data-key="*"]')
  assert.equal(await count('.roomTile.size-s'),4)
  await click('[data-home-size=xl][data-key=loft]')
  await click('[data-home-remove=notices]')
  await click('[data-home-add=actions]')
  const half=await width('.dashWidget[data-key=actions]')
  await click('[data-home-width=full][data-key=actions]')
  assert.equal(await width('.dashWidget[data-key=actions]')>half*1.9,true)
  await click('[data-home-show=""]')
  await click('.metric')
  await page.evaluate(()=>panel.load())
  assert.equal(await page.evaluate(()=>panel.tab+' '+!!panel.homeEdit+' '+calls.length),'0 true 0')
  for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
    await page.setViewportSize({width,height:860})
    await click('[data-mode='+theme+']')
    await fits('Edit '+width)
  }
  await page.evaluate(()=>{window.conflict=true})
  await click('[data-home=save]')
  await page.getByText('Changed elsewhere').waitFor()
  assert.equal(await loc('[data-home=save]').isEnabled(),true)
  await page.evaluate(()=>{window.conflict=false;calls.length=0})
  await click('[data-home=save]')
  await loc('.w-actions').waitFor()
  const expected={widgets:['metrics','rooms','actions'],kpis:['on','rooms','auto','offline'],order:['loft','studio','store'],hidden:['store'],unassigned:true,
    sizes:{studio:'s',store:'s',loft:'xl','':'s'},widths:{actions:'full'}}
  assert.deepEqual(await calls(),[{type:'light_captain/overview',previous:null,overview:expected}])
  assert.deepEqual(await tiles(),['loft','studio',''])
  assert.equal(await page.evaluate(()=>localStorage.getItem('lc-dashboard')),null)
  assert.match(await loc('.quiet').innerText(),/1 Raum ausgeblendet/)
  for(const [width,theme] of [[320,'light'],[390,'dark'],[1024,'light'],[1440,'dark']]){
    await page.setViewportSize({width,height:860})
    await click('[data-mode='+theme+']')
    await fits('Overview '+width)
  }

  assert.deepEqual(await page.locator('.roomTile').evaluateAll(l=>l.map(n=>n.classList[1])),['size-xl','size-s','size-s'])

  // Settings hold the edit mode and Captain Connect, the overview has neither
  assert.equal(await count('[data-home=edit]'),0)
  assert.equal(await count('nav [data-tab="2"]'),0)
  await click('[data-tab="9"]')
  assert.equal(await count('[data-backup]'),1)
  await click('.settingsList [data-tab="2"]')
  assert.equal(await loc('nav [aria-current=page]').getAttribute('data-tab'),'9')
  await click('.back[data-tab="9"]')

  // So do analysis and diagnostics. They lead back, also when a tile of the overview opened them.
  assert.deepEqual(await page.locator('nav [data-tab]').evaluateAll(l=>l.map(b=>b.title)).then(l=>l.filter(t=>/Analyse|Diagnose/.test(t))),[])
  for(const tab of ['3','5']){
    await click(`.settingsList [data-tab="${tab}"]`)
    await loc('.back[data-tab="9"]').waitFor()
    assert.equal(await page.evaluate(()=>panel.tab),+tab)
    assert.equal(await page.locator('nav [aria-current=page]').evaluateAll(l=>l.map(b=>b.dataset.tab).join()),'9')
    await click('.back[data-tab="9"]')
    await loc('.settingsList').waitFor()
  }
  await click('.settingsList [data-su=open]')
  assert.equal(await page.evaluate(()=>!!panel.setup),true)
  await click('[data-tab="0"]')

  // Full screen covers everything around the panel
  assert.equal(await loc('[data-full]').innerText(),'Vollbild')
  await click('[data-full]')
  await page.waitForFunction(()=>panel.matches(':fullscreen'))
  await page.waitForFunction(()=>panel.root.querySelector('[data-full]').getAttribute('aria-pressed')==='true')
  assert.equal(await loc('ha-menu-button').isVisible(),false)
  await click('[data-full]')
  await page.waitForFunction(()=>!panel.matches(':fullscreen')&&panel.root.querySelector('[data-full]').getAttribute('aria-pressed')==='false')

  // Quick actions leave hidden rooms alone and switch without asking
  const asked=[],note=d=>{asked.push(d.message());return d.dismiss()}
  page.on('dialog',note)
  await click('[data-all=off]')
  assert.deepEqual((await calls()).map(c=>c[1]),['turn_off'])
  await click('[data-all=on]')
  const all=(await calls())[0]
  await page.evaluate(()=>{
    panel.h.states['input_select.mode']={state:'Normal',attributes:{friendly_name:'Mode',options:['Normal','Nacht']}}
    panel.data.zones[0].mode='input_select.mode';panel.draw()
  })
  await click('.quick [data-mode=Nacht]')
  assert.deepEqual(await calls(),[['input_select','select_option',{entity_id:'input_select.mode',option:'Nacht'}]])
  assert.deepEqual(asked,[],'quick actions do not ask')
  await page.evaluate(()=>{panel.tab=2;panel.draw()})
  await click('.connectMode [data-mode=Nacht]')
  assert.equal(asked.length,1)
  assert.deepEqual(await calls(),[])
  page.off('dialog',note)
  await page.evaluate(()=>{delete panel.data.zones[0].mode;panel.tab=0;panel.draw()})
  assert.equal(all[1],'turn_on')
  assert.equal(all[2].entity_id.includes('light.cellar'),false)
  assert.equal(all[2].entity_id.includes('light.loft'),false)

  // Leaving with changes asks, discarding restores, default clears the stored layout
  await click('[data-tab="9"]')
  await click('[data-home=edit]')
  await click('[data-home-show=loft]')
  page.once('dialog',d=>d.dismiss())
  await click('nav [data-tab="9"]')
  assert.equal(await count('.homeBar'),1)
  await click('[data-home=cancel]')
  await loc('[data-tile=loft]').waitFor()
  assert.equal(await count('.homeBar'),0)
  await click('[data-tab="9"]')
  await click('[data-home=edit]')
  await click('[data-home=reset]')
  await click('[data-home=save]')
  await loc('[data-tile=loft]').waitFor()
  assert.deepEqual(await calls(),[{type:'light_captain/overview',previous:expected,overview:null}])
  assert.deepEqual(await tiles(),['studio','store','loft'])

  // A removed area disappears, a new one shows up at the end of a stored order
  await page.evaluate(async()=>{
    data.overview={widgets:['rooms','unknown'],kpis:[],order:['loft','gone'],hidden:['gone'],unassigned:false}
    panel.h.areas.fresh={area_id:'fresh',name:'Fresh'}
    panel.h.entities['light.outside'].area_id='fresh'
    await panel.load()
  })
  assert.deepEqual(await tiles(),['loft','studio','store','fresh'])
  assert.equal(await count('.metric'),0)

  // Protected lamps cannot be switched from a room
  await page.evaluate(async()=>{
    Object.assign(data.zones[0],{protectionMode:'live'})
    data.zones[0].lights=['light.studio_a','light.studio_b','light.studio_plain','light.orphan']
    data.details[0].protection={blocked:true,active:['smoke'],held:[],unknown:[],priority:100,sent:1}
    await panel.load()
  })
  assert.equal(await loc('[data-area-power=studio]').isDisabled(),true)
  assert.equal(await loc('[data-area-dim=studio]').isDisabled(),true)

  // Home without areas, then without lights
  await page.evaluate(async()=>{
    data.zones=[];data.details=[];data.overview=null
    panel.h={...panel.h,areas:undefined,floors:undefined,entities:undefined,devices:undefined}
    await panel.load()
  })
  assert.deepEqual(await tiles(),[''])
  assert.equal(await count('[data-edit="-1"]'),1)
  await page.evaluate(async()=>{panel.h={...panel.h,states:{}};await panel.load()})
  await page.getByText('Noch keine Leuchten gefunden',{exact:false}).waitFor()
  await click('[data-language]')
  await page.getByText('No lights found yet',{exact:false}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Rooms, grouping, control, edit mode, migration, empty homes and 4 viewports passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
