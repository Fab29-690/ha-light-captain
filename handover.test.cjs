// Moving zones from old automations to Light Captain and back. Synthetic household, no network and no real Home Assistant.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  page.setDefaultTimeout(4000)
  const errors=[],file='custom_components/light_captain/'
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().url().includes('/light_captain/handover.js')?
    r.fulfill({contentType:'text/javascript',path:file+'frontend/handover.js'}):
    r.request().url().endsWith('.js')||r.request().url().includes('.js?')?r.abort():r.fulfill({contentType:'text/html',body:'<style>body{margin:0;height:100vh}</style>'}))
  const open=async(language='de')=>{
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:file+'panel.js'})
    await page.evaluate(language=>{
      if(language==='en')localStorage.setItem('lc-language','en');else localStorage.removeItem('lc-language')
      const states={},entities={},devices={}
      const lamp=(id,area,labels)=>{states['light.'+id]={state:'off',attributes:{friendly_name:'Lampe '+id,supported_color_modes:['brightness']}};entities['light.'+id]={entity_id:'light.'+id,device_id:'dev_'+id,labels};devices['dev_'+id]={id:'dev_'+id,area_id:area}}
      lamp('sofa','living');lamp('desk','living');lamp('hall','hall',['nightlabel']);lamp('plug','store');lamp('attic','attic')
      states['switch.plug']={state:'off',attributes:{}};entities['switch.plug']={entity_id:'switch.plug',device_id:'dev_plug'}
      // A scene of a bridge knows its room but not its lamps.
      states['scene.hall_night']={state:'unknown',attributes:{friendly_name:'Nacht'}};entities['scene.hall_night']={entity_id:'scene.hall_night',area_id:'hall'}
      states['light.group']={state:'off',attributes:{friendly_name:'Gruppe',entity_id:['light.sofa'],supported_color_modes:['brightness']}}
      const names={shared:'Bewegung <b>Wohnen</b>',all_off:'Alles aus',hall:'Flur Szene',plug:'Steckdose',mixed:'Abend und Heizung',blue:'Vorlage',label:'Etikett',dead:'Kaputt',old:'Alt',other:'Fremd'}
      for(const [id,name] of Object.entries(names))states['automation.'+id]={state:id==='old'?'off':'on',attributes:{friendly_name:name}}
      const act=(action,target)=>({action,target})
      window.configs={shared:{actions:[{choose:[{sequence:[act('light.turn_on',{entity_id:'light.group'})]}]},act('light.turn_on',{entity_id:'light.desk'})]},
        all_off:{actions:[act('light.turn_off',{entity_id:'all'})]},hall:{actions:[act('hue.activate_scene',{entity_id:'scene.hall_night'}),act('light.turn_off',{area_id:'hall'})]},
        plug:{actions:[act('switch.turn_on',{entity_id:'switch.plug'})]},mixed:{actions:[act('light.turn_on',{entity_id:'light.sofa'}),act('climate.turn_on',{area_id:'attic'})]},
        blue:{use_blueprint:{path:'x.yaml',input:{lamps:{entity_id:['light.attic']}}}},label:{actions:[act('light.toggle',{label_id:'nightlabel'})]},
        old:{actions:[act('light.turn_on',{entity_id:'light.sofa'})]},other:{actions:[act('climate.turn_on',{area_id:'living'})]}}
      const base={presence:'binary_sensor.p',extra:[],scenes:[],presets:[],rules:[],timelines:[],guard:[],auto:false,trial:true,level:70,low:5,protectionMode:'off'}
      const zone=(name,lamp,more)=>({...base,name,lights:['light.'+lamp],...more})
      const zones=[zone('Sofa','sofa',{guard:['automation.shared','automation.gone']}),zone('Tisch <i>','desk'),zone('Flur','hall'),zone('Abstellraum','plug',{presence:'',trial:false}),zone('Dachboden','attic',{trial:false})]
      window.data={zones,revision:'r1',setup:{state:'done',zones:[]},captains:[],roomImages:{},overview:null,status:zones.map(()=>'Raum frei'),details:zones.map(()=>({priority:'Komfort',conflicts:[]})),
        handover:{zones:zones.map((z,i)=>({key:'k'+i,ready:!!z.presence,record:null})),left:[]}}
      window.calls=[];window.read=[]
      const areas=Object.fromEntries(['living','hall','store','attic'].map(id=>[id,{area_id:id,name:'Raum '+id}]))
      const p=window.panel=document.createElement('light-captain-panel')
      p.hass={states,entities,areas,devices,floors:{},themes:{darkMode:true},language,user:{is_admin:true},callService:async(...a)=>{calls.push(a)},
        callWS:async m=>{
          if(m.type==='light_captain/get')return structuredClone(data)
          if(m.type==='automation/config'){const id=m.entity_id.split('.')[1];read.push(id);if(!configs[id])throw Error('not found');return {config:configs[id]}}
          if(!m.type.startsWith('light_captain/handover'))return {}
          calls.push(structuredClone(m))
          await new Promise(done=>setTimeout(done,window.slow||0))
          if(window.fail){const e=window.fail;window.fail=null;throw e}
          return window.answer||[]}}
      document.body.append(p)
    },language)
    await page.locator('nav [data-tab="9"]').click();await page.locator('.settingsList [data-tab="7"]').click()
    await page.locator('.handover').first().waitFor()
  }
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const reload=change=>page.evaluate(async change=>{(new Function('data',change))(data);await panel.load()},change)
  const card=name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})})
  const box=page.locator('.handoverDialog'),row=text=>box.locator('label').filter({hasText:text}),tick=text=>row(text).locator('input').first(),zoned=i=>box.locator(`[data-zone="${i}"]`)
  const start=async name=>{await card(name).getByRole('button',{name:/Umstellen|umstellen|Move/}).click();await box.locator('[data-go]').waitFor()}
  const shot=async name=>{if(process.env.HANDOVER_SHOTS)await page.screenshot({path:process.env.HANDOVER_SHOTS+'/'+name+'.png'})}

  await open()
  assert.equal(await card('Abstellraum').locator('.handover').count(),0,'nothing to offer without a trigger')
  assert.match(await card('Dachboden').locator('.handover').innerText(),/schaltet Light Captain noch nicht selbst/)

  // The assistant finds what switches the lamps, also through a group, and names consequences
  await shot('strip')
  await start('Sofa')
  assert.deepEqual(await box.locator('[data-automation]').evaluateAll(l=>l.map(n=>[n.dataset.automation.slice(11),n.checked,n.disabled])),
    [['shared',true,false],['gone',false,true],['all_off',false,false],['mixed',true,false]],'found, preselected and locked')
  assert.match(await row('Bewegung <b>Wohnen</b>').innerText(),/schaltet auch: Tisch <i>/)
  assert.match(await row('Abend und Heizung').innerText(),/macht noch mehr als Licht: climate\.turn_on/)
  assert.match(await row('Alles aus').innerText(),/schaltet nur aus · schaltet auch: 4 weitere Zonen/)
  assert.match(await row('automation.gone').innerText(),/nicht verfügbar/)
  assert.ok(!(await page.evaluate(()=>read)).includes('old'),'automations that are off do not matter')
  assert.match(await box.innerText(),/Eine Automation ließ sich nicht lesen/)
  assert.match(await box.innerText(),/Node-RED/)
  assert.deepEqual(await calls(),[],'nothing happens before the button')
  // The desk hangs on the same automation and moves along
  assert.equal(await zoned(1).isChecked(),true)
  assert.equal(await box.locator('[data-go]').innerText(),'2 Zonen umstellen')
  // It says why a zone is there and what changes. A lamp that was only turned off so far now also turns on
  const change=i=>box.locator('.change').nth(i)
  assert.match(await change(0).innerText(),/Bisher:[\s\S]*„Bewegung <b>Wohnen<\/b>“ schaltet dieses Licht, über die Gruppe „Gruppe“[\s\S]*„Alles aus“ schaltet dieses Licht nur aus, weil sie alle Leuchten schaltet · läuft weiter[\s\S]*Danach schaltet Light Captain so:[\s\S]*Dann\s+Licht geht an mit 70\s%/)
  assert.equal(await box.locator('.fresh').count(),0)
  await box.locator('[data-look="1"] summary').click()
  await shot('take')
  await tick('Bewegung <b>Wohnen</b>').uncheck()
  assert.equal(await box.locator('[data-zone]').count(),0,'without the shared automation the desk stays out')
  assert.equal(await box.locator('[data-go]').innerText(),'Umstellen')
  await tick('Bewegung <b>Wohnen</b>').check()
  await zoned(1).uncheck()
  assert.equal(await box.locator('[data-go]').innerText(),'Umstellen')
  await zoned(1).check()
  // An error keeps the choice, a double click sends once
  await page.evaluate(()=>{window.fail=Error('Automation lässt sich nicht ausschalten');window.slow=80})
  await box.locator('[data-go]').dblclick()
  await box.getByText('Automation lässt sich nicht ausschalten').waitFor()
  assert.equal((await calls()).length,1)
  assert.equal(await tick('Bewegung <b>Wohnen</b>').isChecked(),true)
  await page.evaluate(()=>{window.fail=Object.assign(Error('x'),{code:'stale'})})
  await box.locator('[data-go]').click()
  await box.getByText('inzwischen geändert').waitFor()
  await calls()
  await box.locator('[data-go]').click()
  await box.waitFor({state:'detached'})
  assert.deepEqual(await calls(),[{type:'light_captain/handover_take',revision:'r1',zones:[
    {name:'Sofa',off:['automation.shared','automation.mixed'],keep:['automation.gone']},{name:'Tisch <i>',off:['automation.shared'],keep:[]}]}])

  // Scene of a bridge, label, plug behind a lamp, blueprint
  await start('Flur')
  assert.equal(await tick('Flur Szene').isChecked(),true,'a scene is not only turning off')
  assert.equal(await tick('Etikett').isChecked(),true)
  assert.doesNotMatch(await row('Flur Szene').innerText(),/nur aus/)
  await box.getByRole('button',{name:'Abbrechen'}).click()
  await box.waitFor({state:'detached'})
  await start('Dachboden')
  assert.match(await row('Vorlage').innerText(),/aus einer Vorlage/)
  await page.keyboard.press('Escape')
  await box.waitFor({state:'detached'})
  await reload("data.zones[3].presence='binary_sensor.p';data.handover.zones[3].ready=true")
  await start('Abstellraum')
  assert.equal(await tick('Steckdose').isChecked(),true)
  await box.locator('[data-close]').click()
  await box.waitFor({state:'detached'})
  assert.deepEqual(await calls(),[])

  await page.evaluate(()=>{configs.shared.actions[1]={action:'light.turn_off',target:{area_id:'living'}}})
  await start('Sofa')
  assert.match(await box.locator('.change').nth(1).innerText(),/schaltet dieses Licht nur aus, weil sie den ganzen Bereich „Raum living“ schaltet[\s\S]*Neu: Das Licht geht hier künftig auch von selbst an/)
  await box.locator('[data-close]').click()
  await box.waitFor({state:'detached'})

  // A shared automation next to a zone that nobody would switch afterwards
  await reload("data.zones[1].presence='';data.zones[1].trial=false;data.handover.zones[1].ready=false")
  await start('Sofa')
  assert.match(await box.innerText(),/Dort schaltet danach nichts mehr automatisch: Tisch <i>/)
  await box.locator('[data-close]').click()
  await box.waitFor({state:'detached'})

  // After the move: since when, what is off, and the way back together with the linked zone
  const moved=`for(const i of [0,1]){Object.assign(data.zones[i],{auto:true,trial:false,presence:'binary_sensor.p',guard:['automation.shared']});data.handover.zones[i]={key:'k'+i,ready:true,record:{name:data.zones[i].name,at:'2026-03-18T11:00:00+00:00',mode:'trial',automations:['automation.shared'],removed:[]}}}`
  await reload(moved)
  assert.match(await card('Sofa').locator('.handover').innerText(),/steuert seit .*2026.*Dafür ausgeschaltet: Bewegung <b>Wohnen<\/b>/s)
  assert.equal(await card('Sofa').getByRole('button',{name:/umstellen/i}).count(),0)
  await shot('moved')
  await card('Sofa').getByRole('button',{name:'Zurück zur alten Automation'}).click()
  assert.deepEqual(await box.locator('li').allTextContents(),['Bewegung <b>Wohnen</b>','Sofa','Tisch <i>'])
  await shot('back')
  await page.evaluate(()=>{window.answer=['automation.dead']})
  await box.locator('[data-go]').click()
  await box.getByText('konnten nicht eingeschaltet werden: Kaputt').waitFor()
  assert.deepEqual(await calls(),[{type:'light_captain/handover_back',revision:'r1',keys:['k0','k1']}])
  await box.getByRole('button',{name:'Schließen'}).click()
  await box.waitFor({state:'detached'})

  // The old automation is on again, the zone was switched to manual, or it was deleted
  await reload(moved+"data.details[0].conflicts=['automation.shared']")
  assert.match(await card('Sofa').locator('.handover.warn').innerText(),/wartet, denn hier ist noch eine Automation eingeschaltet: Bewegung/)
  assert.equal(await card('Sofa').getByRole('button',{name:'Erneut umstellen'}).count(),1)
  await reload("data.details[0].conflicts=[];data.zones[0].auto=false")
  assert.match(await card('Sofa').locator('.handover.warn').innerText(),/nicht automatisch an/)
  await reload("data.zones[0].auto=true;data.handover.left=[{key:'gone',record:{name:'Keller <u>',at:'2026-03-18T11:00:00+00:00',mode:'trial',automations:['automation.other'],removed:[]}}]")
  const lost=page.locator('.handover').filter({hasText:'Keller <u>'})
  assert.match(await lost.innerText(),/gibt es nicht mehr/)
  await lost.getByRole('button').click()
  await page.evaluate(()=>{window.answer=[]})
  await box.locator('[data-go]').click()
  await box.waitFor({state:'detached'})
  assert.deepEqual((await calls())[0].keys,['gone'])

  // On the page of a zone, and in English. Everything fits on small and large screens in both colours
  for(const language of ['de','en']){
    await open(language)
    if(language==='en')assert.match(await card('Sofa').locator('.handover').innerText(),/The trial switches nothing/)
    await page.locator('nav [data-tab="9"]').click();await page.locator('.settingsList [data-tab="8"]').click()
    await page.locator('[data-open="0"]').first().click()
    assert.equal(await page.locator('.handover').count(),1)
    await page.locator('[data-section="5"]').click()
    assert.equal(await page.locator('.handover').count(),0,'not on the other sections')
    await page.locator('[data-section="0"]').click()
    for(const [width,theme] of [[320,'dark'],[390,'light'],[768,'dark'],[1280,'light']]){
      await page.setViewportSize({width,height:900})
      await page.locator('[data-mode='+theme+']').click()
      await page.locator('[data-handover]').first().click()
      await box.locator('[data-go]').waitFor()
      const wide=await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,...[...panel.root.querySelectorAll('.handover,.handoverDialog,.handoverDialog label')].map(n=>n.scrollWidth-n.clientWidth)])
      assert.ok(wide.every(n=>n<=1),language+' '+width+' '+wide)
      assert.ok(await box.locator('label,.ends button').evaluateAll(l=>l.every(n=>n.getBoundingClientRect().height>=44)),'large enough to touch')
      if(language==='en')assert.doesNotMatch(await box.innerText(),/schaltet|Automationen|umstellen|Zonen/)
      await shot(language+'-'+width)
      await box.locator('[data-close]').click()
      await box.waitFor({state:'detached'})
    }
    await page.setViewportSize({width:1280,height:900})
  }
  assert.deepEqual(errors,[])
  console.log('Moving to Light Captain and back: search, linked zones, errors, way back, German, English and 4 viewports passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
