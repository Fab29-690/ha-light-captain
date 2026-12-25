// Setup assistant for a new home. Synthetic household, no network and no real Home Assistant.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
  await page.goto('http://panel.test/')
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  await page.evaluate(()=>{
    const states={},entities={},devices={}
    const add=(id,area,state,attributes={},device)=>{
      states[id]={state,attributes:{friendly_name:id.split('.')[1],...attributes}};entities[id]={entity_id:id,area_id:area,device_id:device}
    }
    const white={supported_color_modes:['color_temp'],min_color_temp_kelvin:2200,max_color_temp_kelvin:6500}
    add('light.hall_a','hall','off',white,'dev_hall');add('light.hall_b','hall','off',{supported_color_modes:['onoff']})
    add('light.hall_gone','hall','unavailable',white)
    add('binary_sensor.hall_motion','hall','off',{device_class:'motion'},'sensor_hall')
    add('sensor.hall_lux','hall','40',{device_class:'illuminance',unit_of_measurement:'lx'},'sensor_hall')
    add('sensor.hall_lux_window','hall','900',{device_class:'illuminance',unit_of_measurement:'lx'})
    add('binary_sensor.hall_lost','hall','unavailable',{device_class:'motion'})
    add('light.living_a','living','on',white);add('light.living_b','living','off',{supported_color_modes:['rgb']})
    add('light.living_group','living','on',{entity_id:['light.living_a','light.living_b'],supported_color_modes:['rgb']})
    add('light.office <x>'.replace(' <x>',''),'office','off',{supported_color_modes:['brightness'],friendly_name:'Desk <b>x</b>'})
    add('binary_sensor.office_motion','office','off',{device_class:'occupancy'})
    add('light.store','store','off',{supported_color_modes:['onoff']})
    add('light.loose',null,'off',{supported_color_modes:['brightness']})
    add('light.dead','attic','unavailable',{supported_color_modes:['brightness']})
    for(const id of ['lamps','area','off_all','heating','broken','disabled'])states['automation.'+id]={state:id==='disabled'?'off':'on',attributes:{friendly_name:'Auto '+id}}
    states['sun.sun']={state:'above_horizon',attributes:{}};states['zone.home']={state:'1',attributes:{}};states['person.one']={state:'home',attributes:{}}
    window.configs={lamps:{actions:[{choose:[{conditions:[],sequence:[{action:'light.turn_on',target:{entity_id:'light.hall_a'}}]}]}]},
      area:{action:[{service:'light.toggle',target:{area_id:['office']}}]},off_all:{actions:[{action:'light.turn_off',target:{entity_id:'all'}}]},
      heating:{triggers:[{entity_id:'light.hall_a'}],actions:[{action:'climate.turn_on',target:{area_id:'hall'}}]},disabled:{actions:[{action:'light.turn_on',target:{area_id:'hall'}}]}}
    const areas=Object.fromEntries([['hall','Flur'],['living','Wohnzimmer'],['office','Büro <i>'],['store','Abstellraum'],['attic','Dachboden']].map(([id,name])=>[id,{area_id:id,name}]))
    window.data={zones:[],revision:'r1',setup:null,captains:[],roomImages:{},overview:null,status:[],details:[]}
    window.calls=[];window.asked=[]
    const p=window.panel=document.querySelector('light-captain-panel')
    p.hass={states,entities,areas,devices,floors:{},themes:{darkMode:true},callService:async(...a)=>{calls.push(a)},
      callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type==='light_captain/room_values')return {}
        if(m.type==='automation/config'){const id=m.entity_id.split('.')[1];asked.push(id);if(!configs[id])throw Error('not found');return {config:configs[id]}}
        if(m.type==='light_captain/preview'){calls.push(m);return m.zone.schedule?{level:null,kelvin:0,reason:'Kein aktives Zeitfenster'}:{level:62,kelvin:2900,reason:'Tagesprofil'}}
        calls.push(structuredClone(m))
        if(window.fail){const e=window.fail;window.fail=null;throw e}
        if(m.setup)data.setup=m.setup
        if(m.zones){data.zones=m.zones;data.revision='r'+calls.length;data.status=m.zones.map(()=>'Bereit');data.details=m.zones.map(()=>({priority:'Automatik'}))}
        return m.setup||true
      }}
  })
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click(),count=s=>page.locator(s).count()
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const pressed=()=>page.locator('.pickRoom').evaluateAll(l=>l.map(n=>[n.dataset.su.split('|')[1],n.ariaPressed,n.disabled]))
  const fits=async name=>assert.deepEqual(await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,
    ...[...panel.root.querySelectorAll('article,.pickRoom,.setupRoom,.segment,.option,.startWays>div,.steps li,.setupNav')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+' '+n.textContent.trim().slice(0,40))]),[0],name)
  const sizes=async name=>{
    for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
      await page.setViewportSize({width,height:900});await click('[data-mode='+theme+']');await fits(name+' '+width)
      if(process.env.SETUP_SHOTS&&[390,1440].includes(width)){await page.waitForTimeout(80);await page.screenshot({path:process.env.SETUP_SHOTS+'/'+name+'-'+width+'.png'})}
    }
  }

  // First visit opens the assistant with every reachable room, lamps without a room stay out
  await loc('.pickRoom').waitFor()
  assert.deepEqual(await pressed(),[['hall','true',false],['living','true',false],['office','true',false],['store','true',false],['attic','false',true],['','false',false]])
  assert.match(await loc('[data-su="room|hall"]').innerText(),/2 Leuchten · 1 ausgelassen · Bewegung · Helligkeitssensor/)
  assert.match(await loc('[data-su="room|living"]').innerText(),/2 Leuchten/)
  assert.equal(await count('.pickRoom i'),0)
  assert.equal(await loc('.help dl').isVisible(),true)
  await click('.help summary')
  await click('[data-su="room|store"]')
  await click('[data-su="room|store"]')
  assert.equal(await loc('.help dl').isVisible(),false)
  await click('.help summary')
  assert.equal(await count('.tip'),1)
  await sizes('1-rooms')
  assert.equal(await page.evaluate(()=>{panel.hass={...panel.h};return panel.load().then(()=>!!panel.root.querySelector('.pickRoom'))}),true)
  await click('[data-su="rooms|0"]')
  assert.equal(await loc('.setupNav [data-su="go|2"]').isDisabled(),true)
  await click('[data-su="rooms|1"]')
  assert.deepEqual((await pressed()).map(x=>x[1]),['true','true','true','true','false','false'])

  // Behaviour: suggestions with reasons, sensors, kind of room
  await click('[data-su="go|2"]')
  const chosen=()=>page.locator('.setupRoom').evaluateAll(l=>Object.fromEntries(l.map(n=>[n.dataset.setupRoom,n.querySelector('.segment [aria-pressed=true]').dataset.su.split('|')[2]])))
  assert.deepEqual(await chosen(),{hall:'motion',living:'manual',office:'motion',store:'manual'})
  assert.match(await loc('[data-setup-room=hall]').innerText(),/35 s nach der letzten Bewegung.*40 lx/)
  assert.match(await loc('[data-setup-room=hall] .why').innerText(),/Vorschlag, weil/)
  assert.equal(await loc('[data-su="mode|living|motion"]').isDisabled(),true)
  await click('[data-su="mode|living|evening"]')
  await click('[data-setup-room=store] summary')
  await loc('[data-sf="sensor|store"]').selectOption('binary_sensor.office_motion')
  assert.equal((await chosen()).store,'motion')
  await loc('[data-sf="motion|store|binary_sensor.office_motion"]').uncheck()
  assert.equal((await chosen()).store,'manual')
  assert.equal(await loc('[data-sf="lamp|store|light.store"]').isDisabled(),true)
  await click('[data-setup-room=hall] summary')
  assert.equal(await loc('[data-sf="lamp|hall|light.hall_gone"]').isDisabled(),true)
  assert.equal(await loc('[data-sf="lux|hall"]').inputValue(),'sensor.hall_lux')
  await loc('[data-sf="kind|office"]').selectOption('basic')
  await loc('[data-sf="kind|office"]').selectOption('desk')
  await sizes('2-behaviour')

  // Comfort. Sharing is offered only next to other Captains and starts switched off.
  await click('[data-su="go|3"]')
  assert.equal(await count('[data-sf="comfort|share"]'),0)
  await page.evaluate(()=>{panel.data.captains=['heating_captain'];panel.setupDraw()})
  assert.equal(await loc('[data-sf="comfort|share"]').isChecked(),false)
  await loc('[data-sf="comfort|end"]').fill('22:30')
  await sizes('3-comfort')

  // Check: matching automations, a preview for each automatic room, nothing saved yet
  await click('[data-su="go|4"]')
  await loc('.guardBox').waitFor()
  await page.waitForFunction(()=>!panel.setup.check.busy)
  assert.deepEqual((await page.evaluate(()=>asked)).sort(),['area','broken','heating','lamps','off_all'])
  const guards=()=>page.locator('[data-sf^=guard]').evaluateAll(l=>l.map(n=>[...n.dataset.sf.split('|').slice(1),n.checked]).sort())
  assert.deepEqual(await guards(),[['hall','automation.lamps',true],['hall','automation.off_all',false],['living','automation.off_all',false],['office','automation.area',true],['office','automation.off_all',false]])
  assert.match(await loc('[data-setup-room=hall]').innerText(),/Bei Bewegung wäre es jetzt: 62 % · 2900 K/)
  assert.match(await loc('[data-setup-room=living]').innerText(),/Jetzt wäre es: aus · das Abendlicht ist gerade nicht an der Reihe/)
  assert.match(await loc('.setup').innerText(),/Eine Automation ließ sich nicht prüfen/)
  const tried=await calls()
  assert.deepEqual(tried.map(m=>[m.type,m.zone.name,Object.keys(m.assume||{})]).sort(),[['light_captain/preview','Büro <i>',['binary_sensor.office_motion']],['light_captain/preview','Flur',['binary_sensor.hall_motion']],['light_captain/preview','Wohnzimmer',[]]])
  await sizes('4-check')
  await loc('[data-sf="guard|office|automation.area"]').uncheck()
  await click('[data-su=jump]')
  assert.equal(await page.evaluate(()=>{const r=panel.root.querySelector('.startWays').getBoundingClientRect();return r.top>=0&&r.top<innerHeight}),true)

  // English keeps the choices
  await click('[data-language]')
  assert.match(await loc('.setup').innerText(),/Check and start[\s\S]*With motion right now: 62 %/)
  await click('[data-language]')

  // A failing save keeps the draft, the trial then stores everything in one call
  await page.evaluate(()=>{window.fail=Object.assign(Error('Changed'),{code:'stale'})})
  await click('[data-su="start|trial"]')
  await page.getByText('Der neue Stand ist geladen',{exact:false}).waitFor()
  await calls()
  await click('[data-su="start|trial"]')
  await page.getByText('Fertig. 4 Räume sind eingerichtet.').waitFor()
  const [saved,...rest]=await calls()
  assert.equal(rest.length,0)
  // test_setup.py saves and runs exactly these zones in the controller.
  assert.deepEqual(saved.zones.filter(z=>z.name!=='Büro <i>'),JSON.parse(require('node:fs').readFileSync('contracts/setup-zones.json','utf8')))
  assert.deepEqual([saved.type,saved.revision,saved.setup],['light_captain/save','r1',{state:'trial',zones:['Flur','Wohnzimmer','Büro <i>']}])
  const [hall,living,office,store]=saved.zones
  const some=(z,keys)=>Object.fromEntries(keys.map(k=>[k,z[k]]))
  assert.deepEqual(some(hall,['lights','presence','extra','lux','trial','auto','schedule','guard','level','delay','share','shareV3','localArea','adaptive']),
    {lights:['light.hall_a','light.hall_b'],presence:'binary_sensor.hall_motion',extra:[],lux:'sensor.hall_lux',trial:true,auto:false,schedule:false,guard:['automation.lamps'],level:65,delay:35,share:false,shareV3:false,localArea:'',adaptive:true})
  assert.deepEqual(hall.presets.map(p=>[p.name,p.items.map(i=>[i.level,i.kelvin])]),[['Hell',[[100,4000],[100,0]]],['Entspannen',[[35,2400],[0,0]]],['Nacht',[[8,2200],[0,0]]]])
  assert.deepEqual(some(living,['schedule','presence','lux','trial']),{schedule:true,presence:'',lux:'',trial:true})
  assert.deepEqual(some(living.rules[0],['start','end','action','conditions']),{start:'12:00',end:'22:30',action:'allow',conditions:[{entity:'sun.sun',attr:'',op:'=',value:'below_horizon'},{entity:'zone.home',attr:'',op:'>',value:'0'}]})
  assert.deepEqual([office.guard,office.level,store.trial,store.auto,store.presets.length],[[],95,false,false,0])
  await sizes('5-done')

  // Overview offers the switch from trial to automation and asks first
  await click('[data-su=finish]')
  await loc('.setupTrial').waitFor()
  assert.match(await loc('.setupTrial').innerText(),/Probelauf in 3 Räumen/)
  await sizes('6-overview')
  page.once('dialog',d=>d.dismiss())
  await click('[data-su=golive]')
  assert.deepEqual(await calls(),[])
  page.once('dialog',d=>d.accept())
  await click('[data-su=golive]')
  await page.waitForFunction(()=>!panel.root.querySelector('.setupTrial'))
  const live=(await calls())[0]
  assert.deepEqual([live.setup,live.zones.map(z=>[z.trial,z.auto])],[{state:'done',zones:[]},[[false,true],[false,true],[false,true],[false,false]]])

  // Later run: only what is left, direct start, sharing by choice, unique name
  await page.evaluate(()=>{
    const add=(id,attributes)=>{panel.h.states[id]={state:'off',attributes};panel.h.entities[id]={entity_id:id,area_id:'hall'}}
    add('light.hall_new',{supported_color_modes:['brightness']});data.captains=['fab3d'];return panel.load()
  })
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="8"]')
  await click('.head [data-su=open]')
  assert.deepEqual((await pressed()).map(x=>x[0]),['hall','attic',''])
  assert.match(await loc('.setup').innerText(),/Bereits eingerichtet · Wohnzimmer, Büro <i>, Abstellraum/)
  await click('[data-su="go|2"]')
  await click('[data-su="go|3"]')
  await loc('[data-sf="comfort|share"]').check()
  await click('[data-su="go|4"]')
  await page.waitForFunction(()=>!panel.setup.check.busy)
  await loc('[data-sf="guard|hall|automation.lamps"]').waitFor({state:'detached'})
  await click('[data-su="start|auto"]')
  await page.getByText('Fertig. 1 Raum ist eingerichtet.').waitFor()
  const again=(await calls()).at(-1)
  assert.equal(again.zones.length,5)
  assert.deepEqual(some(again.zones[4],['name','lights','auto','trial','shareV3','share','localArea','control']),{name:'Flur 2',lights:['light.hall_new'],auto:true,trial:false,shareV3:true,share:false,localArea:'hall',control:false})
  await click('.line[data-su="zone|4"]')
  await loc('.focusRoom [data-edit="4"]').waitFor()
  assert.equal(await page.evaluate(()=>panel.editing),false)

  // One room from its page, leaving asks, later is remembered, an empty home never opens it
  await page.evaluate(()=>{data.zones=[];data.setup={state:'done',zones:[]};panel.focusZone=null;panel.tab=0;return panel.load()})
  assert.equal(await count('.setup'),0)
  await click('[data-tile=living] .tileName')
  await click('[data-su="open|living"]')
  assert.deepEqual(Object.keys(await chosen()),['living'])
  page.once('dialog',d=>d.dismiss())
  await click('nav [data-tab="9"]')
  assert.equal(await count('.setup'),1)
  page.once('dialog',d=>d.accept())
  await click('nav [data-tab="9"]')
  assert.equal(await count('.setup'),0)
  await calls()
  await click('[data-tab="0"]')
  await page.evaluate(()=>{data.setup=null;panel.setupSeen=false;return panel.load()})
  await click('[data-su=later]')
  await loc('.firstZone [data-su=open]').waitFor()
  assert.deepEqual(await calls(),[{type:'light_captain/setup',setup:{state:'later',zones:[]}}])
  await page.evaluate(()=>{data.setup=null;panel.setupSeen=false;panel.h={...panel.h,states:{}};return panel.load()})
  assert.equal(await count('.setup'),0)

  // Home without areas and sensors: one room by hand, no automation scan
  await page.evaluate(()=>{
    window.asked=[];panel.h={...panel.h,areas:undefined,entities:undefined,devices:undefined,states:{'light.only':{state:'off',attributes:{supported_color_modes:['onoff']}},'automation.x':{state:'on',attributes:{}}}}
    return panel.load()
  })
  assert.deepEqual(await pressed(),[['','true',false]])
  for(const step of [2,3,4])await click('[data-su="go|'+step+'"]')
  await click('[data-su="start|manual"]')
  await page.getByText('Fertig. 1 Raum ist eingerichtet.').waitFor()
  const only=(await calls()).at(-1)
  assert.deepEqual([only.setup,only.zones.map(z=>[z.name,z.auto,z.trial,z.presence,z.localArea]),await page.evaluate(()=>asked)],[{state:'done',zones:[]},[['Leuchten',false,false,'','']],[]])
  assert.deepEqual(errors,[])

  // Large building: 250 rooms stay responsive
  const ms=await page.evaluate(async()=>{
    const states={},entities={},areas={}
    for(let i=0;i<250;i++){areas['r'+i]={area_id:'r'+i,name:'Room '+i};for(const k of ['a','b']){const id='light.r'+i+k;states[id]={state:'off',attributes:{supported_color_modes:['brightness']}};entities[id]={entity_id:id,area_id:'r'+i}}
      const m='binary_sensor.r'+i;states[m]={state:'off',attributes:{device_class:'motion'}};entities[m]={entity_id:m,area_id:'r'+i}}
    data.zones=[];data.setup=null;panel.setup=null;panel.setupSeen=false;panel.editing=false;panel.tab=0;panel.h={...panel.h,states,entities,areas,devices:{}}
    await panel.load()
    const t=performance.now();panel.setupGo(2);return Math.round(performance.now()-t)
  })
  assert.equal(await count('.setupRoom'),250)
  assert.ok(ms<3000,'Slow step: '+ms+' ms')
  console.log('Setup assistant: suggestions, help, conflicts, trial, start, sharing, small and large homes and 4 viewports passed ('+ms+' ms)')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
