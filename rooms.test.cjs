// Synthetic household. All image and service requests stay inside this test.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await b.newPage({viewport:{width:390,height:844}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',r=>{
    const url=new URL(r.request().url())
    assert.equal(url.host,'panel.test')
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'})
    if(url.pathname.includes('missing'))return r.fulfill({status:404})
    return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="#806857"/><rect x="520" y="12" width="210" height="310" fill="#ebe4cf"/></svg>'})
  })
  await page.goto('http://panel.test/')
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  await page.evaluate(()=>{
    const p=window.panel=document.querySelector('light-captain-panel')
    const lights=Array.from({length:5},(_,i)=>'light.sample_'+i)
    const states={},entities={},areas={a:{name:'Atelier',area_id:'a',floor_id:'first',picture:'/local/sample.jpg'},b:{name:'Galerie',area_id:'b',picture:'/local/missing.png'}}
    lights.forEach((id,i)=>{
      states[id]={state:i===4?'unavailable':i===0?'on':'off',attributes:{friendly_name:'Lampe '+i,brightness:180,
        supported_color_modes:i===0?['rgb','color_temp']:['onoff'],color_mode:'rgb',rgb_color:[240,160,40],min_color_temp_kelvin:2200,max_color_temp_kelvin:5000}}
      entities[id]={device_id:i<2?'d':'e'}
    })
    const zones=[[0,1],[2,3,4]].map((ids,i)=>({name:i?'Galerie':'Atelier',lights:ids.map(j=>lights[j]),scenes:[],presets:[]}))
    window.actions=[]
    zones[0].presets=[{name:'Start scene',fade:0,items:[{id:lights[0],level:10,kelvin:2500,color:''}]}]
    zones[0].timelines=[{name:'Wake',cycles:1,gap:5,steps:[{after:0,preset:'Start scene'},{after:10,preset:'Start scene'}]}]
    const data={zones,revision:'current',roomImages:{},captains:[],details:[{lux:81,watts:18,presence:'on'},{}],status:['Bereit','Bereit']}
    Object.assign(zones[0],{protectionMode:'preview',panicEnabled:true})
    data.details[0].protection={active:[],held:[],unknown:['alarm'],blocked:false,priority:0,sent:0}
    data.details[0].long_running=[{id:lights[0],minutes:127}]
    data.details[0].comfort={building:'home',kind:'guide',remaining:19,missing:1,
      signals:{motion:'on',contact:'off',occupancy:null}}
    p.hass={states,entities,areas,devices:{d:{area_id:'a'},e:{area_id:'b'}},floors:{first:{name:'Erdgeschoss'}},
      callService:async(...a)=>actions.push(a),fetchWithAuth:async(path,opts)=>{
        const file=opts.body.get('file')
        actions.push([path,file.name,file.type])
        return {ok:true,json:async()=>({id:'synthetic_image'})}
      },callWS:async msg=>{
        if(msg.type==='light_captain/get')return structuredClone(data)
        if(msg.type==='light_captain/panic'){
          actions.push(msg)
          const live=zones[0].protectionMode==='live'
          Object.assign(data.details[0].protection,{active:msg.active?['panic']:[],
            priority:msg.active?100:0,blocked:live&&msg.active})
          return
        }
        if(msg.type==='light_captain/timeline'){
          actions.push(msg)
          data.details[0].timeline=msg.action==='stop'?null:{id:'local-job',name:'Wake',paused:msg.action==='pause',completed:1}
          return
        }
        if(msg.type==='image/delete'){actions.push(msg);return}
        if(msg.type!=='light_captain/room_image')throw Error('unexpected command')
        if(msg.image)data.roomImages[msg.area_id]=msg.image
        else delete data.roomImages[msg.area_id]
        return structuredClone(data.roomImages)
      }}
  })
  const loc=s=>page.locator(s).first(),click=async s=>loc(s).click()
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="8"]')
  await loc('.framed img').waitFor()
  await page.waitForFunction(()=>panel.root.querySelector('.roomPhoto').naturalWidth>0)
  for(const [width,theme] of [[320,'dark'],[390,'dark'],[1024,'light'],[1440,'dark']]){
    await page.setViewportSize({width,height:880})
    await click('[data-mode='+theme+']')
    assert.match(await loc('[data-protection]').textContent(),/Nur Vorschau.*|Preview only/)
    assert.equal(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth&&[...panel.root.querySelectorAll('.roomCard')].every(c=>c.scrollWidth<=c.clientWidth)),true)
    assert.equal(await page.locator('.framed').count(),1)
    assert.equal(await page.evaluate(()=>getComputedStyle(panel).backgroundColor),
      theme==='dark'?'rgb(20, 22, 25)':'rgb(247, 244, 237)')
    if(process.env.ROOM_SHOTS)console.log((await page.screenshot({type:'jpeg',quality:68})).toString('base64'))
  }
  assert.match(await loc('.readings').innerText(),/Orientierung · \d+ s/)
  await click('[data-why]')
  assert.match(await loc('.trace').innerText(),/Gebäudeanwesenheit · Anwesend/)
  assert.match(await loc('.trace').innerText(),/Bewegung · Aktiv/)
  assert.match(await loc('.trace').innerText(),/Kontakt · Geschlossen/)
  assert.match(await loc('.trace').innerText(),/Belegungssensor · Unbekannt/)
  await click('[data-why]')
  await click('[data-language]')
  await click('[data-why]')
  assert.match(await loc('.trace').innerText(),/Building occupancy · Home/)
  assert.equal(await page.evaluate(()=>panel.decisionText('Orientierungslicht','Komfort')),'Path lighting')
  await click('[data-why]')
  await click('[data-language]')
  await click('[data-long-running] summary')
  assert.match(await loc('[data-long-running]').innerText(),/Lampe 0 · 2 h 7 min/)
  await click('[data-panic]')
  assert.match(await loc('[data-protection]').textContent(),/100/)
  assert.equal(await loc('[data-power]').isDisabled(),false)
  await click('[data-panic]')
  assert.deepEqual(await page.evaluate(()=>actions.splice(0)),[true,false].map(active=>({
    type:'light_captain/panic',zone:'Atelier',revision:'current',active})))
  await click('[data-photo]')
  await loc('#photoSource').selectOption('new')
  const file=loc('#photoFile input')
  await file.setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('bad')})
  await page.getByText(/gültiges Foto/).waitFor()
  assert.equal(await loc('#photoSave').isDisabled(),true)
  const fixture=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
  await file.setInputFiles({name:'original.png',mimeType:'image/png',buffer:Buffer.from(fixture,'base64')})
  await loc('.photoPreview img').waitFor()
  await loc('[data-frame=zoom]').fill('155')
  assert.deepEqual(await page.evaluate(()=>actions),[])
  await click('#photoSave')
  await loc('img[src*="synthetic_image"]').waitFor()
  await page.evaluate(()=>panel.load())
  assert.equal(await page.evaluate(()=>panel.data.roomImages.a.zoom),155)
  assert.deepEqual(await page.evaluate(()=>actions.shift()),['/api/image/upload','room.jpg','image/jpeg'])
  await click('[data-view=compact]')
  assert.equal(await page.locator('.roomPhoto').count(),0)
  await click('[data-open]')
  for(const n of [1,2,3,4,5,6,7,8,0]){
    await click('[data-section="'+n+'"]')
    if(n===5)assert.equal(await page.evaluate(()=>{
      panel.data.daylight=[{age:120,lux:25},{age:90,lux:null},{age:60,lux:75},{age:30,lux:90}]
      panel.draw()
      return panel.root.querySelectorAll('.luxPlot line').length
    }),1)
  }
  await click('[data-power]')
  await loc('[data-dim]').fill('45')
  await click('[data-why-light]')
  await page.getByText('Istzustand · An · 71 %').waitFor()
  await click('dialog button')
  await click('.colour summary')
  await loc('[data-attr=kelvin]').fill('3200')
  const services=await page.evaluate(()=>actions.splice(0))
  assert.equal(services[0][1],'turn_off')
  assert.deepEqual(services[1][2],{entity_id:['light.sample_0'],brightness_pct:45})
  assert.equal(services[2][2].color_temp_kelvin,3200)
  await click('[data-open]')
  await click('[data-view=list]')
  await click('[data-why]')
  await loc('.trace').waitFor()
  await click('[data-photo]')
  await loc('#photoSource').selectOption('off')
  await loc('#removePhoto').check()
  page.once('dialog',d=>d.accept())
  await click('#photoSave')
  await click('[data-view=photo]')
  assert.equal(await page.locator('img[src*="synthetic_image"]').count(),0)
  assert.equal(await page.evaluate(()=>{
    panel.h.areas.a.picture='https://invalid.example/photo'
    return panel.imageSource('a','')
  }),'/light_captain/rooms/neutral.webp?v=1')
  assert.deepEqual(await page.evaluate(()=>actions),[{type:'image/delete',image_id:'synthetic_image'}])
  page.once('dialog',d=>d.dismiss())
  await click('[data-play="0,start,0"]')
  assert.deepEqual(await page.evaluate(()=>actions.splice(0)),[{type:'image/delete',image_id:'synthetic_image'}])
  page.once('dialog',d=>d.accept())
  for(const key of ['start,0','pause','resume','stop'])await click('[data-play="0,'+key+'"]')
  const jobs=await page.evaluate(()=>actions.splice(0))
  assert.deepEqual(jobs.map(x=>x.action),['start','pause','resume','stop'])
  assert.equal(jobs[1].job,'local-job')
  await click('[data-tab="0"]')
  // The per-browser choice of older versions still applies while nothing is stored in Home Assistant.
  await page.evaluate(()=>{localStorage.setItem('lc-dashboard','actions');panel.draw()})
  assert.equal(await page.locator('[data-all]').count(),2)
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="8"]')
  await page.evaluate(async()=>{
    const ws=panel.h.callWS
    panel.h.callWS=async m=>{
      const result=await ws(m)
      if(m.type==='light_captain/get'){
        result.zones[0].protectionMode='live'
        result.details[0].protection.blocked=true
        result.details[0].protection.priority=100
        result.details[0].protection.active=['smoke']
      }
      return result
    }
    await panel.load()
  })
  for(const key of ['[data-power="0"]','[data-dim="0"]','[data-play="0,start,0"]','[data-toggle="light.sample_0"]'])
    assert.equal(await loc(key).isDisabled(),true,key)
  assert.equal(await loc('[data-power="1"]').isDisabled(),false)
  page.once('dialog',d=>d.dismiss())
  await click('[data-panic]')
  await click('[data-tab="0"]')
  await click('[data-all="off"]')
  assert.deepEqual(await page.evaluate(()=>actions.splice(0)),[['light','turn_off',{entity_id:['light.sample_2','light.sample_3']}]])
  assert.equal(await loc('#affectedZone').inputValue(),'0')
  await click('[data-affected]')
  await loc('.focusRoom [data-protection]').waitFor()
  assert.equal(await page.evaluate(()=>panel.focusZone),'Atelier')
  await click('[data-tab="9"]')
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="5"]')
  const download=page.waitForEvent('download')
  await click('[data-report]')
  const report=await require('node:fs/promises').readFile(await (await download).path(),'utf8')
  assert.equal(JSON.parse(report).lights,5)
  assert.doesNotMatch(report,/Atelier|Galerie|light\.|sample|image|fixture/)
  await page.evaluate(async()=>{
    const data=panel.data
    data.lightGroups=[]
    data.groupDetails=[]
    data.groupRevision='r1'
    data.virtualRevision='initial'
    data.virtualLights=[]
    panel.h.states['switch.sample']={state:'off',attributes:{friendly_name:'Plug <test>'}}
    panel.h.states['switch.restored']={state:'off',attributes:{restored:true}}
    data.lightProfiles={}
    panel.h.states['light.sample_2'].attributes.effect_list=['Aurora','Candle','Aurora','']
    panel.h.states['light.sample_0'].attributes.effect_list=['Aurora']
    panel.h.states['light.collection']={state:'on',attributes:{friendly_name:'Cluster',entity_id:['light.sample_0','light.sample_1']}}
    panel.h.callWS=async m=>{
      if(m.type==='light_captain/get')return structuredClone(data)
      actions.push(m)
      if(m.type==='light_captain/groups'){
        data.lightGroups=m.lightGroups
        data.groupRevision='r2'
        data.groupDetails=m.lightGroups.map(g=>({on:0,dim:1,total:2,online:1,blocked:1,offline:0,repeated:1,token:'preview'}))
      }else if(m.type==='light_captain/virtual_light'){
        const id='light.virtual_sample'
        if(m.create){
          data.virtualLights=[{...m.create,key:'private',entity_id:id}]
          panel.h.entities[id]={area_id:'a',entity_id:id,platform:'light_captain'}
          panel.h.states[id]={state:'off',attributes:{light_captain_virtual:true,
            friendly_name:m.create.name,supported_color_modes:[m.create.mode]}}
          data.virtualRevision='created'
        }else{
          delete panel.h.states[id]
          delete panel.h.entities[id]
          data.virtualLights=[]
          data.virtualRevision='removed'
        }
      }else if(m.type==='light_captain/light_profile'){
        if(m.profile)data.lightProfiles[m.entity_id]=m.profile
        else delete data.lightProfiles[m.entity_id]
      }else if(m.type!=='light_captain/group_run')throw Error('Unexpected request')
    }
    await panel.load()
  })
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="1"]')
  assert.equal(await loc('[data-toggle="light.collection"]').isDisabled(),true)
  const beforeVirtual=await page.evaluate(()=>actions.length)
  for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'default'],[1440,'light']]){
    await page.setViewportSize({width,height:840})
    await click('[data-mode='+theme+']')
    await click('[data-virtual]')
    await click('.virtualManager summary')
    assert.equal(await page.locator('#virtualSwitch option[value="switch.restored"]').count(),0)
    await loc('#virtualSwitch').selectOption('switch.sample')
    assert.equal(await loc('.virtualManager output').innerText(),'switch.sample')
    assert.equal(await loc('.virtualManager a').getAttribute('href'),'/config/helpers')
    assert.equal(await loc('.virtualManager').evaluate(el=>el.scrollWidth<=el.clientWidth),true,'Virtual width '+width)
    if(process.env.VIRTUAL_SHOT&&width===320)console.log((await page.screenshot({type:'jpeg'})).toString('base64'))
    await click('.closeVirtual')
    await loc('.virtualManager').waitFor({state:'detached'})
  }
  await click('[data-virtual]')
  await loc('.virtualManager [name=lampName]').fill('Studio <sample>')
  await loc('.virtualManager [name=mode]').selectOption('rgb')
  page.once('dialog',d=>d.dismiss())
  await click('.virtualManager [type=submit]')
  assert.equal(await page.evaluate(()=>actions.length),beforeVirtual)
  page.once('dialog',d=>d.accept())
  await click('.virtualManager [type=submit]')
  await loc('[data-toggle="light.virtual_sample"]').waitFor()
  assert.deepEqual(await page.evaluate(()=>actions.at(-1)),{type:'light_captain/virtual_light',revision:'initial',
    create:{name:'Studio <sample>',mode:'rgb'}})
  assert.match(await page.locator('.row').filter({has:loc('[data-toggle="light.virtual_sample"]')}).innerText(),/Studio <sample> · Virtuell/)
  assert.equal(await page.locator('[data-entity="light.virtual_sample"][data-attr=rgb]').count(),1)
  assert.equal(await page.locator('[data-entity="light.virtual_sample"][data-attr=kelvin]').count(),0)
  await click('[data-fixture="light.virtual_sample"]')
  assert.equal(await loc('#customPower').isVisible(),false)
  await click('#closeFixture')
  await loc('[data-virtual]').waitFor()
  await page.evaluate(()=>panel.edit(-1))
  await loc('#area').selectOption('a')
  assert.equal(await loc('[name=lights] option[value="light.virtual_sample"]').evaluate(el=>el.selected),false)
  await loc('[name=lights]').selectOption('light.virtual_sample')
  assert.equal(await loc('#virtualNotice').isVisible(),true)
  for(const name of ['share','shareV3','control'])assert.equal(await loc('[name='+name+']').isDisabled(),true)
  await loc('[name=lights]').selectOption('light.sample_1')
  assert.equal(await loc('#virtualNotice').isVisible(),false)
  assert.equal(await loc('[name=shareV3]').isDisabled(),false)
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="1"]')
  await click('[data-virtual]')
  page.once('dialog',d=>d.dismiss())
  await click('#removeVirtual')
  assert.equal(await page.evaluate(()=>actions.length),beforeVirtual+1)
  page.once('dialog',d=>d.accept())
  await click('#removeVirtual')
  await loc('[data-toggle="light.virtual_sample"]').waitFor({state:'detached'})
  assert.deepEqual(await page.evaluate(()=>actions.at(-1)),{type:'light_captain/virtual_light',revision:'created',
    remove:'private',entity_id:'light.virtual_sample',confirmed:true})
  await page.evaluate(()=>actions.splice(-2))
  await click('[data-collection="groups"]')
  await click('[data-group-edit="-1"]')
  await loc('#groupEditor [name=title]').fill('Gallery <test>')
  await loc('#groupEditor [name=favorite]').check()
  await loc('#groupSearch').fill('Cluster')
  await loc('[name=member][value="light.collection"]').check()
  await loc('#groupSearch').fill('sample_0')
  await loc('[name=member][value="light.sample_0"]').check()
  assert.match(await loc('#groupSummary').innerText(),/2 ausgewählt · 2 einzelne/)
  await click('#groupEditor [type=submit]')
  await loc('.groupCard').waitFor()
  assert.match(await loc('.groupCard h3').innerText(),/★ Gallery <test>/)
  for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
    await page.setViewportSize({width,height:840})
    await click('[data-mode='+theme+']')
    assert.equal(await loc('.groupCard').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
    if(process.env.GROUP_SHOT&&width===320)console.log((await page.screenshot({type:'jpeg'})).toString('base64'))
  }
  page.once('dialog',d=>d.dismiss())
  await click('[data-group-run="0,on"]')
  await loc('.groupCard input[type=number]').fill('41')
  await page.evaluate(()=>panel.load())
  assert.equal(await loc('.groupCard input[type=number]').inputValue(),'41')
  page.once('dialog',d=>d.accept())
  await click('[data-group-run="0,dim"]')
  const manual=await page.evaluate(()=>actions.splice(0))
  assert.equal(manual.length,2)
  assert.equal(manual[0].groupRevision,'r1')
  assert.equal(manual[1].level,41)
  assert.equal(manual[1].token,'preview')
  assert.equal(manual[1].groupRevision,'r2')
  await click('[data-group-edit="0"]')
  page.once('dialog',d=>d.dismiss())
  await click('#removeGroup')
  assert.equal(await loc('#groupEditor').isVisible(),true)
  page.once('dialog',d=>d.accept())
  await click('#removeGroup')
  await loc('[data-group-edit="-1"]').waitFor()
  assert.equal(await page.locator('.groupCard').count(),0)
  await click('[data-collection="favorites"]')
  assert.match(await loc('.fixtureHint').textContent(),/Noch keine Favoriten|No favorites yet/)
  await click('[data-collection="lights"]')
  assert.match(await loc('.fixtureHint').textContent(),/Leuchtensymbol|light icon/)
  assert.equal(await page.locator('[data-effect]').count(),2)
  assert.equal(await loc('[data-effect="light.sample_0"]').isDisabled(),true)
  const effectRow=page.locator('.row').filter({has:page.locator('[data-effect="light.sample_2"]')})
  await effectRow.locator('summary').click()
  assert.equal(await effectRow.locator('.effectPick option').count(),2)
  await effectRow.locator('.effectPick').selectOption('Candle')
  await effectRow.locator('[data-effect]').click()
  assert.deepEqual(await page.evaluate(()=>actions.at(-1)),['light','turn_on',{entity_id:'light.sample_2',effect:'Candle'}])
  await click('[data-fixture="light.sample_2"]')
  await loc('#fixtureEditor [name=alias]').fill('Library <lamp>')
  await loc('#fixtureEditor [name=favorite]').check()
  await loc('#fixtureEditor [value=pendant]').check()
  await loc('#customPower').check()
  await loc('#fixtureEditor [name=watts]').fill('7.5')
  await loc('#fixtureEditor [name=standby]').fill('8')
  await click('#fixtureEditor [type=submit]')
  await loc('#fixtureEditor [role=status]').getByText(/Standby/).waitFor()
  await loc('#fixtureEditor [name=standby]').fill('0.2')
  for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
    await page.setViewportSize({width,height:960})
    await click('[data-mode='+theme+']')
    assert.equal(await loc('#fixtureEditor').evaluate(el=>el.scrollWidth<=el.clientWidth),true,'Profile width '+width)
    if(process.env.FIXTURE_SHOT&&width===390)console.log((await page.screenshot({type:'jpeg'})).toString('base64'))
  }
  await click('#fixtureEditor [type=submit]')
  await click('[data-collection="favorites"]')
  assert.equal(await page.locator('[data-fixture]').count(),1)
  assert.match(await loc('.row').innerText(),/Library <lamp>/)
  if(process.env.GROUP_SHOT){
    await page.setViewportSize({width:390,height:840})
    await page.evaluate(()=>{panel.scrollTop=0})
    console.log((await page.screenshot({type:'jpeg'})).toString('base64'))
  }
  assert.equal(await page.evaluate(()=>panel.h.states['light.sample_2'].attributes.friendly_name),'Lampe 2')
  assert.deepEqual(await page.evaluate(()=>actions.at(-1).profile),
    {favorite:true,alias:'Library <lamp>',icon:'pendant',watts:7.5,standby:0.2})
  await click('[data-collection="lights"]')
  await loc('#find').fill('library')
  assert.equal(await page.locator('[data-fixture]').count(),1)
  await loc('#find').fill('')
  await click('[data-fixture="light.sample_2"]')
  page.once('dialog',d=>d.dismiss())
  await click('#resetFixture')
  assert.equal(await loc('#fixtureEditor [value=pendant]').isChecked(),true)
  page.once('dialog',d=>d.accept())
  await click('#resetFixture')
  await loc('[data-fixture="light.sample_2"]').waitFor()
  assert.equal(await page.evaluate(()=>actions.at(-1).profile),null)
  await page.evaluate(async()=>{
    const data=panel.data
    data.profileRevision='p3'
    data.lightProfiles={'light.sample_1':{alias:'Reading',icon:'floor',standby:.1,watts:5,favorite:true}}
    data.lightGroups=[{name:'Private group',lights:['light.sample_1'],favorite:true}]
    panel.h.callWS=async m=>{
      if(m.type==='light_captain/get')return structuredClone(data)
      if(['light_captain/connect_v3','light_captain/connect_deviations'].includes(m.type))return []
      actions.push(m)
      return true
    }
    await panel.load()
  })
  await click('[data-tab="9"]')
  const backup=page.waitForEvent('download')
  await click('[data-backup]')
  const content=await require('node:fs/promises').readFile(await (await backup).path())
  const privateData=JSON.parse(content)
  assert.equal(privateData.lightProfiles['light.sample_1'].alias,'Reading')
  assert.equal(privateData.lightGroups[0].name,'Private group')
  const restore=async (data,profiles)=>{
    const answer=dialog=>dialog.message().includes('Leuchtenprofile')&&!profiles?dialog.dismiss():dialog.accept()
    page.on('dialog',answer)
    await loc('#restore').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
    await page.waitForFunction(()=>actions.at(-1)?.type==='light_captain/save')
    page.off('dialog',answer)
    return page.evaluate(()=>actions.pop())
  }
  const imported=await restore(privateData,true)
  assert.deepEqual(imported.lightProfiles,privateData.lightProfiles)
  assert.deepEqual(imported.lightGroups,privateData.lightGroups)
  assert.equal(imported.profileRevision,'p3')
  assert.equal(imported.groupRevision,'r2')
  assert.equal(imported.zones[0].protectionMode,'off')
  assert.equal(imported.zones[0].shareV3,false)
  const skipped=await restore(privateData,false)
  assert.equal(skipped.lightProfiles,undefined)
  const legacy=await restore({version:1,zones:privateData.zones},true)
  assert.equal(legacy.lightGroups,undefined)
  assert.equal(legacy.lightProfiles,undefined)
  assert.deepEqual(errors,[])
  console.log('Room photos, fallback, validation, crop, controls and 4 viewports passed')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
