// Every page once in German and once in English. A text that reads the same in both was forgotten.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
// Names, units and words that are the same in both languages.
const same=new Set('Light|Light Captain|Captain Connect|3D Captain|Heating Captain|Shutter Captain|Home Assistant|Captain|Navigation|System|System OK|Simulator|Details|Test|Name|Kelvin|Filter|Zone|Zoom|Pause|Simulation|Live|RGB|Normal|Homeoffice|Thermostat|Start|▶ Start|Status|Lux|Median|Alarm|Standard|Warm|Neutral|optional|on|offline|Spot|Standby (W)|Garage|max. 10 MB)|Horizontal'.split('|'))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  page.setDefaultTimeout(4000)
  const errors=[],asked=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('dialog',d=>{asked.push(d.message());d.dismiss()})
  const root='custom_components/light_captain/frontend/'
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.match(/^\/light_captain\/([\w-]+\.js)$/)?.[1]
    return name?r.fulfill({contentType:'text/javascript',path:root+name}):r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style>'})
  })
  const open=async(language,home)=>{
    await page.goto('http://panel.test/')
    await page.evaluate(l=>localStorage.setItem('lc-language',l),language)
    await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
    await page.evaluate(home=>{
      const states={},entities={},areas={a1:{area_id:'a1',name:'N1',floor_id:'f1'},a2:{area_id:'a2',name:'N2',floor_id:'f1'}}
      const add=(id,area,state,attributes={})=>{states[id]={state,attributes:{friendly_name:'N_'+id.split('.')[1],...attributes}};entities[id]={entity_id:id,area_id:area,device_id:'d_'+area}}
      add('light.a','a1','on',{brightness:128,supported_color_modes:['rgb','color_temp'],color_mode:'color_temp',color_temp_kelvin:3000,min_color_temp_kelvin:2200,max_color_temp_kelvin:6500,effect_list:['Glow'],supported_features:4})
      add('light.b','a1','off',{supported_color_modes:['brightness']});add('light.c','a2','unavailable');add('light.d',null,'unknown')
      add('sensor.lux','a1','70',{device_class:'illuminance',unit_of_measurement:'lx'});add('sensor.w','a1','12',{device_class:'power',unit_of_measurement:'W'});add('sensor.wh','a1','3',{device_class:'energy',unit_of_measurement:'kWh'})
      add('binary_sensor.p','a1','off',{device_class:'occupancy'});add('binary_sensor.smoke','a1','off',{device_class:'smoke'});add('cover.c','a1','open',{current_position:50});add('climate.c','a1','heat',{current_temperature:20})
      add('input_select.mode','a1','Normal',{options:['Normal','Nacht','Abwesend','Urlaub','Filmabend','Gäste','Reinigung','Manuell']});add('person.p',null,'home')
      const base={scenes:[],extra:[],rules:[],presets:[],timelines:[],guard:[],mapping:{},pauseMinutes:60,protectionMode:'off',level:70,low:5,auto:false,trial:false}
      const rule={name:'R1',from:'08:00',to:'10:00',days:[0,1],action:'level',level:40,priority:50,entity:'binary_sensor.p',op:'=',value:'on',conditions:[],mode:'and'}
      const rich={...base,name:'Z1',lights:['light.a','light.b'],trial:true,presence:'binary_sensor.p',lux:'sensor.lux',power:'sensor.w',energy:'sensor.wh',cover:'cover.c',climate:'climate.c',mode:'input_select.mode',learn:true,adaptive:true,dailyWh:50,watts:9,
        rules:[rule,{...rule,name:'R2',from:'00:00',to:'00:00',days:[],action:'block',mode:'or'}],shareV3:true,share:true,control:true,targetLux:300,panicEnabled:true,protectionMode:'preview',
        presets:[{name:'S1',fade:2,privacy:true,heatZone:'H1',profile:'H2',items:[{id:'light.a',level:40,color:'',kelvin:0,effect:'Glow'}]},{name:'S2',fade:2,items:[{id:'light.a',level:0,color:'',kelvin:3000}]}],
        timelines:[{name:'T1',cycles:2,gap:60,steps:[{preset:'S2',after:0},{preset:'S2',after:60}]}]}
      const zones=home?[rich,{...base,name:'Z2',lights:['light.c'],auto:true},{...base,name:'Z3',lights:['light.d']}]:[]
      const attributes={power:'Automatik',brightness:'Konstantlicht',kelvin:'Tagesprofil'}
      const stats={forecast:{week_kwh:1.75,days:10,source:'kwh'},measured:true,kwh:.1,cost:.03,counter_kwh:.1,unoccupied_wh:2,seconds:900,empty:300,samples:3,learned:{},model:{watts:9,individual:1,missing:0},
        months:{'2026-10':{days:1,kwh:1,seconds:60,measured:true,missing_price:true},'2026-11':{days:10,kwh:3,cost:1.05,seconds:3600,measured:true,counter_kwh:2},'2026-12':{days:2,estimated:1,seconds:60}},
        comparison_week:{both_on:60,both_off:9000,actual_only:30,virtual_only:30,excluded:10},availability_week:{observed:7200,offline:30,interruptions:2,last_loss:{time:'2026-12-20T10:00:00',entities:['light.a'],signal:'-70'}}}
      const row=(reason,priority,x={})=>({time:'2026-12-20T18:00:00',zone:'Z1',trial:true,reason,priority,action:'Halten',actual:false,target:40,presence:'on',lux:12,kelvin:2700,attributes,...x})
      const data={version:'1',zones,revision:'r',captains:home?['fab3d','heating_captain','shutter_captain']:[],roomImages:{},overview:null,household:false,sync_status:'Pausiert · Quelle fehlt',lightProfiles:{},learned:home?[{weekday:'17:10',weekend:'18:20',brightness:40,kelvin:2700}]:[],lightGroups:home?[{name:'G1',lights:['light.a'],favorite:true}]:[],
        energyToday:home?{kwh:.25,cost:null,derived:1,overlap:1,duplicates:1,missing:1,sources:2}:null,
        status:['Wartet nicht','Raum frei · Nachlauf','Ausschalten gesperrt'].map((t,i)=>i?t:'Raum belegt · Komfort'),
        details:home?[{lux:70,presence:'on',watts:12,priority:'Komfort',conflicts:['binary_sensor.p'],remaining:120,pause:5,target:40,attributes,timeline_result:'Folge gestoppt · Gerätefehler',protection:{active:['smoke'],held:[],unknown:['alarm'],blocked:true,sent:1,failed:1,guarded:true}},{priority:'Konfliktschutz',conflicts:[]},{priority:'Zeitprogramm',conflicts:[]}]:[],
        journal:home?[row('Raum belegt','Komfort',{request:true,testFallback:true}),row('Bestehende Automatik aktiv oder unbekannt','Konfliktschutz',{action:'Konflikt',actual:true,trial:false}),row('Manuelle Pause · Szenenfolge','Szene',{action:'Aus',actual:null})]:[],
        stats:home?[stats,{seconds:60,empty:4000},{}]:[]}
      window.data=data
      const p=window.panel=document.createElement('light-captain-panel')
      p.hass={states,entities,areas,devices:{},floors:{f1:{floor_id:'f1',name:'F1'}},themes:{darkMode:true},config:{time_zone:'Europe/Berlin'},user:{is_admin:true},callService:async()=>{},callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type==='fab3d/get')return {doc:{plans:[{rooms:[{name:'N1',area:'a1',points:[[0,0],[4,0],[4,3],[0,3]]}]}]}}
        if(m.type==='light_captain/preview')return {time:'2026-01-05T22:30',priority:'Komfort',reason:'Raum belegt',level:40,duration:60,issues:['Luxwert fehlt'],attributes,suppressed:[],raw_lux:0,rules:{statuses:[],conflicts:[],total:0}}
        if(m.type.startsWith('light_captain/connect'))return []
        throw Error('Zonen wurden zwischenzeitlich geändert. Bitte neu laden.')
      }}
      document.body.append(p)
    },home)
    await page.locator('nav [data-tab="0"]').waitFor()
  }
  const read=()=>page.evaluate(()=>{
    const list=[],put=text=>{for(const part of String(text||'').replace(/\s+/g,' ').split(' · '))if(/\p{L}{2}/u.test(part))list.push(part.trim())}
    const walker=document.createTreeWalker(panel.root,NodeFilter.SHOW_TEXT)
    for(let n;n=walker.nextNode();)if(!n.parentElement?.closest('style,script,textarea,option[value*="."]'))put(n.nodeValue)
    for(const n of panel.root.querySelectorAll('*'))for(const key of ['title','aria-label','placeholder'])put(n.getAttribute(key))
    return [...new Set(list)]
  })
  const settle=()=>page.waitForTimeout(80)
  const tab=n=>page.evaluate(n=>{for(const box of panel.root.querySelectorAll('dialog'))box.close();panel.editing=false;panel.setup=null;panel.openArea=null;panel.tab=n;panel.draw()},n)
  // Each step leads to one page, one form or one dialog.
  const steps={
    ...Object.fromEntries([0,1,2,3,4,5,6,7,8,9].map(n=>['tab '+n,()=>tab(n)])),
    'light groups':async()=>{await tab(1);await page.evaluate(()=>{panel.showGroups=true;panel.draw();panel.showGroups=false})},
    'zone':()=>page.evaluate(()=>{panel.tab=8;panel.edit(panel.data.zones.length?0:-1)}),
    'new zone':()=>page.evaluate(()=>panel.edit(-1)),
    'scene':()=>page.evaluate(()=>panel.data.zones.length&&panel.preset(0,0)),
    'sequence':()=>page.evaluate(()=>panel.data.zones.length&&panel.sequenceEditor(0,0)),
    'scene preview':async()=>{await tab(8);await page.evaluate(()=>panel.data.zones.length&&panel.preview(panel.data.zones[0],panel.data.zones[0].presets[0]))},
    'decision':async()=>{await tab(1);await page.evaluate(()=>panel.lightDecision('light.a'))},
    'room':async()=>{await tab(0);await page.evaluate(()=>{panel.openArea='a1';panel.draw()})},
    'picture':async()=>{await tab(0);await page.evaluate(()=>panel.imageEditor('a1'))},
    'virtual lights':async()=>{await tab(1);await page.evaluate(()=>panel.virtualManager())},
    'light':async()=>{await tab(1);await page.evaluate(()=>panel.editFixture('light.a'))},
    'group':async()=>{await tab(1);await page.evaluate(()=>panel.editGroup(-1))},
    'rules':async()=>{await tab(7);await page.evaluate(()=>panel.data.zones.length&&panel.ruleWorkspace(0))},
    ...Object.fromEntries([0,1,2,3,4,5,6,7,8].map(n=>['zone section '+n,async()=>{
      await tab(8)
      const open=page.locator('[data-open="0"]').first()
      if(!await open.count())return
      await open.click()
      const section=page.locator('[data-section]').nth(n)
      if(await section.count())await section.click()
    }])),
    ...Object.fromEntries([1,2,3,4].map(n=>['setup '+n,async()=>{await tab(8);await page.evaluate(async n=>{await panel.setupStart();await panel.setupGo(n)},n)}]))
  }
  const texts={de:{},en:{}}
  for(const language of ['de','en'])for(const home of [true,false]){
    await open(language,home)
    for(const [name,go] of Object.entries(steps)){
      await go();await settle()
      texts[language][(home?'':'empty ')+name]=await read()
    }
    if(!home)continue
    // Values that arrive later and a filter that keeps the real name of the zone
    await tab(8)
    await page.evaluate(()=>{data.status[0]='Nachlauf beendet';return panel.load()});await settle()
    texts[language].later=await read()
    await tab(4)
    texts[language].csv=(await page.evaluate(()=>panel.journalCSV())).split(/[\r\n;"]+|\s·\s/).filter(s=>/\p{L}{2}/u.test(s))
    await page.evaluate(async()=>{data.zones[0].name='Lesen';await panel.load()})
    await page.locator('#filter').selectOption('Lesen')
    assert.equal(await page.evaluate(()=>panel.filter),'Lesen','the filter uses the stored name')
    // Questions before a step that cannot be taken back
    asked.length=0
    await page.evaluate(()=>{panel.filter='';panel.preset(0,0);panel.root.querySelector('#delete').click();panel.edit(0);panel.root.querySelector('#remove').click()})
    texts[language].asked=asked.slice();assert.equal(asked.length,2)
    // A refused save arrives in German and is shown in the chosen language
    await page.evaluate(()=>{panel.preset(0,1);panel.root.querySelector('form').requestSubmit()});await settle()
    texts[language].refused=[await page.locator('form > [role=status]').innerText()]
  }
  assert.match(texts.en.refused[0],/^Zones were changed in the meantime/)
  const forgotten={}
  for(const [name,list] of Object.entries(texts.en)){
    const german=new Set(texts.de[name])
    assert.ok(german.size,name)
    for(const text of list)if(german.has(text)&&!same.has(text)&&!/^– lx$|^[A-Z]\d( |$)|^N_|\.[a-z_]+$|^[\d.,:≈+ -]+ ?(lx|W|Wh|kWh|K|min|s|h|°C|kB)?$|^Glow$|^F1$|^Connect 1$|^(open|heat|fab3d|heating_captain|shutter_captain|\d offline)( |$)|^[\d.]+ \/ \d+ Wh$/.test(text))(forgotten[name]??=[]).push(text)
  }
  assert.deepEqual(forgotten,{})
  // Half translated texts differ from the German ones, their German words give them away
  const mixed=Object.values(texts.en).flat().filter(t=>/[äöüß]|\b(und|oder|der|das|ist|mit|von|für|auf|nicht|kein|ohne|wird|Leuchten?|Zonen|Räume|Licht|Ziel)\b/i.test(t)&&!/\bWas\b/.test(t))
  assert.deepEqual([...new Set(mixed)],[])
  // Back to German without a trace of English
  await open('en',true);await tab(8)
  await page.locator('[data-language]').click();await settle()
  await tab(8);await settle()
  assert.deepEqual((await read()).filter(t=>!texts.de['tab 8'].includes(t)),[])
  assert.deepEqual(errors,[])
  console.log('Every page, form, question and message in German and English passed ('+Object.keys(texts.en).length+' views)')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,9000),e.stack?.split('\n').slice(0,3).join('\n'));process.exit(1)})
