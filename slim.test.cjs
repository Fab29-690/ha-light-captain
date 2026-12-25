// Short menu, benefit at a glance, notice for a rule that always wins and the readable history. Synthetic household, no network.
const {chromium}=require('playwright'),fs=require('node:fs')
const assert=require('node:assert/strict')
const root='custom_components/light_captain/',shots=process.env.SLIM_SHOTS
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[]
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.setFixedTime(new Date(2026,11,25,13,30))
  await page.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/')return r.fulfill({contentType:'text/html',body:'<style>html,body{margin:0;height:100%}</style>'})
    const file=root+(path.endsWith('.js')?'frontend/':'')+path.replace('/light_captain/','')
    return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404})
  })
  await page.goto('http://panel.test/')
  // Home Assistant shows its menu button here on a phone. The three entries still fit next to it.
  await page.evaluate(()=>customElements.define('ha-menu-button',class extends HTMLElement{connectedCallback(){this.style.cssText='display:block;flex:none;width:48px;height:48px'}}))
  await page.addScriptTag({path:root+'panel.js'})
  await page.evaluate(()=>{
    const states={},entities={},areas={}
    const lamp=(id,area,name,state,brightness=180)=>{
      states['light.'+id]={state,attributes:{friendly_name:name,supported_color_modes:['brightness'],...(state==='on'?{brightness}:{})}}
      entities['light.'+id]={entity_id:'light.'+id,area_id:area}
    }
    for(const [id,name] of [['living','Wohnzimmer'],['hall','Flur'],['kitchen','Küche'],['bath','Badezimmer'],['bed','Schlafzimmer']])areas[id]={area_id:id,name,picture:null}
    lamp('sofa','living','Sofalampe','on',120);lamp('table','living','Esstischlampe','off')
    lamp('hall','hall','Flurlampe','on',200);lamp('kitchen','kitchen','Küchenlampe','off');lamp('bath','bath','Spiegellampe','off');lamp('bed','bed','Bettlampe','off')
    states['input_boolean.motion']={state:'off',attributes:{friendly_name:'Bewegungslicht Wohnzimmer'}}
    states['input_boolean.sleep']={state:'off',attributes:{friendly_name:'Schlafmodus'}}
    states['media_player.tv']={state:'off',attributes:{friendly_name:'Fernseher'}}
    states['input_select.mode']={state:'Normal',attributes:{friendly_name:'Hausmodus',options:['Normal','Nacht','Abwesend']}}
    const c=(entity,op,value)=>({entity,attr:'',op,value})
    const rule={name:'Kein Licht bei Schlaf oder TV',action:'block',start:'00:00',end:'00:00',days:[],join:'any',priority:100,level:0,kelvin:0,
      conditions:[c('input_boolean.motion','!=','on'),c('input_boolean.sleep','=','on'),c('media_player.tv','=','on')]}
    const zone=(name,lights,x={})=>({name,lights:lights.map(l=>'light.'+l),scenes:[],presets:[],rules:[],extra:[],guard:[],timelines:[],mode:'',level:80,delay:120,auto:false,trial:false,presence:'',...x})
    const zones=[zone('Wohnzimmer Sofa',['sofa'],{auto:true,presence:'binary_sensor.sofa',rules:[rule],mode:'input_select.mode'}),
      zone('Wohnzimmer Tisch',['table'],{auto:true,presence:'binary_sensor.table',rules:[rule]}),
      zone('Flur',['hall'],{auto:true,presence:'binary_sensor.hall'}),zone('Küche',['kitchen'],{auto:true,presence:'binary_sensor.kitchen'}),
      zone('Bad',['bath'],{trial:true,presence:'binary_sensor.bath'}),zone('Alle Lampen',['sofa','table']),zone('Status-LEDs',['hall'])]
    const last=(time,on,reason)=>({time,on,reason,presence:on?'on':'off'})
    const block=(visits,since)=>({last:null,today:0,more:false,blocked:{rule:rule.name,visits,since,quiet:false}})
    const watch=[block(42,'2026-12-23T21:10:00+01:00'),block(31,'2026-12-23T22:00:00+01:00'),{last:last('2026-12-25T13:22:00+01:00',true,'Präsenz'),today:14,more:false},
      {last:last('2026-12-24T22:41:00+01:00',false,'Nachlauf beendet'),today:0,more:false},null,null,null]
    const row=(time,zone,action,reason,x={})=>({time:time+'+01:00',zone,action,reason,priority:'Automatik',trial:false,actual:false,target:null,presence:'on',lux:12,kelvin:null,attributes:{},suppressed:[],conflicts:[],offline:[],...x})
    const journal=[row('2026-12-25T13:22:00','Flur','80 %','Präsenz',{target:80}),
      row('2026-12-25T13:05:00','Wohnzimmer Sofa','Halten','Gesperrt · '+rule.name,{priority:'Regel',actual:true}),row('2026-12-25T13:04:00','Wohnzimmer Sofa','Halten','Gesperrt · '+rule.name,{priority:'Regel'}),
      row('2026-12-25T12:41:00','Flur','Halten','Raum frei',{presence:'off'}),row('2026-12-25T12:40:00','Flur','Aus','Nachlauf beendet',{presence:'off'}),
      row('2026-12-25T12:39:00','Flur','Halten','Nachlauf',{presence:'off'}),row('2026-12-25T12:30:00','Flur','60 %','Präsenz',{target:60}),
      row('2026-12-25T11:00:00','Bad','Aus','Nachlauf beendet',{trial:true,presence:'off'}),row('2026-12-25T10:55:00','Bad','40 %','Präsenz',{trial:true,target:40}),
      row('2026-12-25T06:00:00','Küche','Halten','Leuchte nicht erreichbar',{priority:'Verfügbarkeit',presence:'on'}),row('2026-12-25T03:00:00','Küche','Halten','Leuchte nicht erreichbar',{priority:'Verfügbarkeit',presence:'off'}),
      row('2026-12-24T22:41:00','Küche','Aus','Nachlauf beendet',{presence:'off'}),row('2026-12-24T22:20:00','Küche','90 %','Präsenz',{target:90}),
      row('2026-12-24T15:27:00','Flur','Pause','Manuell · Pause',{priority:'Manuell'})]
    const data=window.data={version:'1',zones,revision:'r1',captains:['fab3d'],roomImages:{},roomViews:{},setup:{state:'done',zones:[]},journal,lightProfiles:{},lightGroups:[],
      overview:{widgets:['metrics','rooms','actions'],kpis:['on','rooms','auto','offline'],order:[],hidden:[],unassigned:false},
      status:['Raum frei','Raum frei','Präsenz aktiv','Raum frei','Raum frei','Bereit','Bereit'],stats:zones.map(()=>({})),learned:zones.map(()=>({})),
      details:zones.map((z,i)=>({watch:watch[i],presence:i===2?'on':'off',priority:'Automatik',conflicts:[],protection:{active:[],held:[],unknown:[]}})),
      handover:{zones:zones.map((z,i)=>({key:'k'+i,ready:!!z.presence,record:null})),left:[]}}
    window.calls=[]
    const p=window.panel=document.createElement('light-captain-panel')
    p.hass={language:'de',states,entities,areas,devices:{},floors:{},themes:{darkMode:true},user:{is_admin:true},
      callService:async(domain,service,d)=>{
        calls.push([domain,service,d])
        if(d.entity_id==='input_boolean.motion'){states[d.entity_id]={...states[d.entity_id],state:service==='turn_on'?'on':'off'};for(const x of data.details)if(x.watch)delete x.watch.blocked}
      },callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type==='fab3d/house')return {active:'normal',entity_id:'input_select.house',share:true,partners:[],modes:[{id:'normal',name:'Normal',icon:'mdi:home-outline'},{id:'night',name:'Nacht',icon:'mdi:weather-night'}]}
        if(m.type==='light_captain/quiet'){calls.push(m);data.details.forEach((d,i)=>{if(d.watch?.blocked&&m.zones.includes(zones[i].name))d.watch.blocked.quiet=!!m.rule});return {}}
        return {}
      }}
    document.body.append(p)
  })
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click(),count=s=>page.locator(s).count(),calls=()=>page.evaluate(()=>window.calls.splice(0))
  const text=s=>loc(s).innerText().then(x=>x.replace(/\s+/g,' '))
  const shot=async(name,full)=>{if(shots){await page.evaluate(()=>panel.root.querySelectorAll('img').forEach(i=>{i.loading='eager'}));await page.waitForTimeout(350);await page.screenshot({path:`${shots}/${name}.png`,fullPage:!!full})}}
  const fits=async name=>assert.deepEqual(await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,...[...panel.root.querySelectorAll('.blockNote,.roomTile,.settingsList,.moment,nav')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+' '+n.localName+' '+n.scrollWidth+'>'+n.clientWidth)]),[0],name)
  const sizes=async(name,then)=>{
    for(const [width,theme] of [[320,'dark'],[390,'light'],[390,'dark'],[1024,'light'],[1440,'dark']]){
      await page.setViewportSize({width,height:width<500?844:1000});await click(`[data-mode=${theme}]`)
      await fits(name+' '+width);await shot(`${name}-${width}-${theme}`)
    }
  }

  // Three entries, the figures, the rooms and the quick actions stay on the first page
  await loc('.roomTile').waitFor()
  assert.deepEqual(await page.locator('nav [data-tab]').evaluateAll(l=>l.map(b=>b.title)),['Übersicht','Verlauf','Einstellungen'])
  assert.deepEqual([await count('.metric'),await count('.roomTile'),await count('.w-actions .quick button')],[4,5,5])
  assert.match(await text('.metric.auto'),/4 von 5 Zonen/,'zones that only group lights do not count')

  // House mode first, then the figures, then the notice
  await page.waitForFunction(()=>panel.root.querySelector('captain-house-v1')?.shadowRoot.querySelector('.now b')?.textContent==='Normal')
  const tops=await page.evaluate(()=>['captain-house-v1','.metric','.blockNote','.roomTile','.quick'].map(s=>panel.root.querySelector(s).getBoundingClientRect().top))
  assert.deepEqual(tops,[...tops].sort((a,b)=>a-b))

  assert.notEqual(await page.evaluate(()=>getComputedStyle(panel.root.querySelector('.quick [aria-pressed=true]')).backgroundImage),await page.evaluate(()=>getComputedStyle(panel.root.querySelector('.quick [aria-pressed=false]')).backgroundImage),'the active mode stands out')

  // Both zones of the living room wait for the same rule, so there is one notice with the larger number
  assert.equal(await count('.blockNote'),1)
  const note=await text('.blockNote')
  assert.match(note,/Wohnzimmer · Licht geht nicht von selbst an/)
  assert.match(note,/„Kein Licht bei Schlaf oder TV“ sperrt die Automatik\. Gerade trifft zu: Bewegungslicht Wohnzimmer ist aus\. Seit 23\. Dezember war 42-mal jemand da/)
  assert.match(await text('[data-tile=living]'),/Gesperrt.*Gesperrt durch „Kein Licht/)
  assert.match(await text('[data-tile=hall]'),/Automatik.*Heute 14-mal von selbst an, zuletzt 13:22 Uhr/)
  assert.match(await text('[data-tile=kitchen]'),/Zuletzt geschaltet: gestern, 22:41 Uhr/)
  assert.equal(await count('[data-tile=bath] .tileDid'),0,'a trial run claims nothing')
  await sizes('overview')

  // The rule opens in the zone, the way back leads to the settings
  await click('.blockNote [data-block$="|rule"]')
  assert.deepEqual(await page.evaluate(()=>[panel.focusZone,panel.sub]),['Wohnzimmer Sofa',2])
  await page.getByText('Bewegungslicht Wohnzimmer ist aus').first().waitFor()
  await click('nav [data-tab="0"]')

  // Intended: the notice goes away, the tile still says so and the settings bring it back
  await click('.blockNote [data-block$="|quiet"]')
  await page.waitForFunction(()=>!panel.root.querySelector('.blockNote'))
  assert.deepEqual(await calls(),[{type:'light_captain/quiet',zones:['Wohnzimmer Sofa','Wohnzimmer Tisch'],rule:'Kein Licht bei Schlaf oder TV'}])
  assert.match(await text('[data-tile=living]'),/Gesperrt/)
  await click('nav [data-tab="9"]')
  assert.match(await text('[data-quiet-back]'),/2 Sperren sind als Absicht markiert/)
  await click('[data-quiet-back]')
  await page.waitForFunction(()=>!panel.root.querySelector('[data-quiet-back]'))
  assert.deepEqual(await calls(),[{type:'light_captain/quiet',zones:['Wohnzimmer Sofa','Wohnzimmer Tisch'],rule:''}])

  // Two causes at once cannot be solved with one button
  await click('nav [data-tab="0"]')
  await page.evaluate(()=>{panel.h.states['input_boolean.sleep'].state='on';panel.draw()})
  assert.equal(await count('[data-block*="|switch|"]'),0)
  await page.evaluate(()=>{panel.h.states['input_boolean.sleep'].state='off';panel.draw()})
  assert.equal(await text('[data-block*="|switch|"]'),'„Bewegungslicht Wohnzimmer“ einschalten')

  // English
  await click('[data-language]')
  assert.match(await text('.blockNote'),/Wohnzimmer · Light does not turn on by itself.*“Kein Licht bei Schlaf oder TV” blocks.*Since 23 December somebody was there 42 times.*Turn on “Bewegungslicht Wohnzimmer”/)
  assert.match(await text('[data-tile=hall]'),/Switched on by itself 14 times today, last at 13:22/)
  await click('[data-language]')

  await click('[data-block*="|switch|"]')
  await page.waitForFunction(()=>!panel.root.querySelector('.blockNote'))
  assert.deepEqual(await calls(),[['input_boolean','turn_on',{entity_id:'input_boolean.motion'}]])
  assert.equal(await count('.tag.held'),0)

  // The history tells what somebody noticed. Readings and the file are one tap away.
  await click('nav [data-tab="4"]')
  await loc('.moment').waitFor()
  const moments=(await page.locator('.moment').allInnerTexts()).map(x=>x.replace(/\s+/g,' '))
  assert.deepEqual(moments,['13:22 Licht an · 80 % weil jemand da war Flur','13:04 Automatik gesperrt durch „Kein Licht bei Schlaf oder TV“ Wohnzimmer Sofa','12:40 Licht aus weil niemand mehr da war Flur',
    '12:30 Licht an · 60 % weil jemand da war Flur','11:00 Probelauf · Licht aus weil niemand mehr da war Bad','10:55 Probelauf · Licht an · 40 % weil jemand da war Bad','06:00 Leuchte nicht erreichbar Küche',
    '22:41 Licht aus weil niemand mehr da war Küche','22:20 Licht an · 90 % weil jemand da war Küche','15:27 Automatik pausiert Manuell Flur'])
  assert.deepEqual(await page.locator('.history h2').allInnerTexts(),['Freitag, 25. Dezember','Donnerstag, 24. Dezember'])
  await sizes('history')
  await page.locator('#filter').selectOption('Küche')
  assert.equal(await count('.moment'),3)
  await page.locator('#filter').selectOption('')
  await click('[data-history]')
  assert.deepEqual([await count('.event'),await count('[data-csv]')],[14,1])

  // Everything else stands in the settings and leads back there
  await click('nav [data-tab="9"]')
  await sizes('settings')
  const targets=await page.locator('.settingsList [data-tab]').evaluateAll(l=>l.map(b=>b.dataset.tab))
  assert.deepEqual([...targets].sort(),['1','10','2','3','5','6','7','8'])
  for(const tab of targets){
    await click(`.settingsList [data-tab="${tab}"]`)
    assert.equal(await page.locator('nav [aria-current=page]').evaluateAll(l=>l.map(b=>b.dataset.tab).join()),'9')
    await click('.back[data-tab="9"]')
    await loc('.settingsList').waitFor()
  }

  // Zones that only group lights wait behind one line, in the list and in the rules
  for(const tab of ['8','7']){
    await page.evaluate(()=>{panel.showAsleep=false})
    await click(`.settingsList [data-tab="${tab}"]`)
    assert.equal(await count('.grid > article'),5)
    await shot('zones-'+tab)
    await page.getByRole('button',{name:'2 Zonen ohne Automatik anzeigen'}).click()
    assert.equal(await count('.grid > article'),7)
    await page.getByRole('button',{name:'Zonen ohne Automatik ausblenden'}).click()
    await page.locator('#find').fill('Status-LEDs')
    assert.equal(await count('.grid > article'),1,'the search finds them all the same')
    await click('.back[data-tab="9"]')
  }
  assert.deepEqual(errors,[])
  console.log('Short menu, block notice, history and hidden zones passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
