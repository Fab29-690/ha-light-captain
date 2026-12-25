// One room: choosing lamps, colour, white, scenes, shared readings and what the room shows.
// Synthetic household, no network and no real Home Assistant.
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
    const states={},entities={}
    const add=(id,area,state,attributes)=>{states[id]={state,attributes};entities[id]={entity_id:id,area_id:area}}
    const lamp=(id,state,attributes={})=>add('light.'+id,'studio',state,{friendly_name:'Studio '+id,supported_color_modes:['brightness'],...attributes})
    const white={supported_color_modes:['color_temp'],color_mode:'color_temp',color_temp_kelvin:3000,rgb_color:[255,214,170]}
    lamp('strip','on',{supported_color_modes:['rgb','color_temp'],color_mode:'rgb',rgb_color:[0,0,255],hs_color:[240,100],brightness:204,min_color_temp_kelvin:2000,max_color_temp_kelvin:6500,effect_list:['Rainbow'],supported_features:36})
    lamp('desk','on',{...white,brightness:102,min_color_temp_kelvin:2700,max_color_temp_kelvin:5000})
    lamp('floor','off',{supported_color_modes:['hs'],color_mode:null})
    lamp('plain','off',{supported_color_modes:['onoff']})
    lamp('gone','unavailable',{supported_color_modes:['rgb']})
    add('light.other','store','on',{friendly_name:'Other',supported_color_modes:['brightness'],brightness:255})
    add('scene.calm','studio','x',{friendly_name:'Studio Calm <b>'})
    add('scene.loose',null,'x',{friendly_name:'Loose',entity_id:['light.strip','light.desk']})
    add('scene.house',null,'x',{friendly_name:'House',entity_id:['light.strip','light.other']})
    for(let i=0;i<50;i++)add('scene.many_'+i,'store','x',{friendly_name:'Mood '+i})
    states['sensor.store_temp']={state:'17.5',attributes:{unit_of_measurement:'°C'}}
    const areas={studio:{area_id:'studio',name:'Studio'},store:{area_id:'store',name:'Store',temperature_entity_id:'sensor.store_temp'}}
    const zones=[{name:'Studio',lights:['light.strip','light.desk','light.floor'],scenes:[],rules:[],auto:true,power:'sensor.w',
      presets:[{name:'Evening',fade:2,items:[{id:'light.strip',level:40,color:'#ff7a3c',kelvin:0}]}]}]
    window.data={zones,revision:'r1',captains:[],roomImages:{},roomViews:{},overview:null,status:['Bereit'],details:[{lux:80,watts:12.5,presence:'on',priority:'Automatik'}]}
    window.values={studio:{temperature:{value:21.4,unit:'°C',source:'heating_captain'},window:{value:true,unit:null,source:'heating_captain'},shutter:{value:30,unit:'%',source:'shutter_captain'}}}
    window.calls=[]
    const p=window.panel=document.querySelector('light-captain-panel')
    p.hass={states,entities,areas,devices:{},floors:{},themes:{darkMode:true},callService:async(...a)=>{calls.push(a)},
      callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type==='light_captain/room_values'){if(!window.values)throw Error('unloaded');return structuredClone(window.values)}
        calls.push(m)
        if(m.type!=='light_captain/room_view')throw Error('Unexpected request '+m.type)
        if(window.conflict)throw Error('Changed elsewhere')
        delete data.roomViews[m.area_id]
        if(m.view)data.roomViews[m.area_id]=m.view
        return m.view
      }}
  })
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click(),count=s=>page.locator(s).count()
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const pressed=s=>loc(s).getAttribute('aria-pressed')
  const settle=()=>page.evaluate(()=>{panel.pickHold=0;panel.refresh()})
  const fits=async name=>assert.deepEqual(await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,
    ...[...panel.root.querySelectorAll('article,.lamp,.fact,.sceneChip,.pill,.whites button')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+' '+n.textContent.trim().slice(0,40))]),[0],name)

  // The whole tile opens the room, its controls still work on their own
  await loc('.roomTile').waitFor()
  assert.match(await loc('[data-tile=studio]').innerText(),/21,4\s°C\s+Fenster\soffen\s+Belegt/)
  assert.match(await loc('[data-tile=store]').innerText(),/17,5\s°C/)
  await click('[data-area-power=studio]')
  assert.equal((await calls()).length,1)
  const box=await loc('[data-tile=studio]').boundingBox()
  await page.mouse.click(box.x+box.width-6,box.y+6)
  await loc('.picker').waitFor()
  assert.deepEqual(await page.locator('.fact').evaluateAll(n=>n.map(x=>x.dataset.fact)),['temperature','window','presence','lux','shutter','power'])
  assert.equal(await count('.fact.alert'),1)

  // The room name is not repeated, unreachable lamps cannot be chosen
  assert.deepEqual(await page.locator('.lampText strong').allInnerTexts(),['strip','desk','floor','plain','gone'])
  assert.equal(await loc('[data-lamp="light.gone"]').isDisabled(),true)
  assert.equal(await pressed('[data-pick-all]'),'true')

  // Whole room: only lamps that are on, each white within the range of its lamp
  await loc('#pickDim').fill('55')
  await click('[data-pick-mode=white]')
  await click('[data-pick-white="2200"]')
  const room=await calls()
  assert.deepEqual(room[0][2].entity_id.sort(),['light.desk','light.strip'])
  assert.equal(room[0][2].brightness_pct,55)
  assert.deepEqual(room.slice(1).map(c=>[c[2].entity_id,c[2].color_temp_kelvin]).sort(),[[['light.desk'],2700],[['light.strip'],2200]])

  // One lamp: colour wheel by pointer and keys, swatch and exact colour
  await click('[data-lamp="light.strip"]')
  await click('[data-pick-mode=color]')
  assert.equal(await pressed('[data-lamp="light.strip"]'),'true')
  assert.equal(await loc('.picker h2').innerText(),'strip')
  assert.equal(await loc('#wheel').getAttribute('aria-valuenow'),'240')
  await loc('#wheel').scrollIntoViewIfNeeded()
  const wheel=await loc('#wheel').boundingBox(),cx=wheel.x+wheel.width/2,cy=wheel.y+wheel.height/2
  await page.mouse.move(cx,cy)
  await page.mouse.down()
  await page.mouse.move(cx+wheel.width/4,cy,{steps:4})
  // A refresh while dragging must not replace the wheel
  await page.evaluate(()=>{panel.root.querySelector('#wheel').mark=1;return panel.load()})
  assert.equal(await page.evaluate(()=>panel.root.querySelector('#wheel').mark),1)
  assert.deepEqual(await calls(),[])
  await page.mouse.move(cx+wheel.width,cy,{steps:4})
  await page.mouse.up()
  let sent=await calls()
  assert.equal(sent.length,1)
  assert.deepEqual(sent[0][2].entity_id,['light.strip'])
  assert.ok(Math.abs(sent[0][2].hs_color[0]-90)<1&&sent[0][2].hs_color[1]===100,JSON.stringify(sent))
  // Late reports of the lamp do not move the marker back at once
  await page.evaluate(()=>panel.refresh())
  assert.equal(await loc('#wheel').getAttribute('aria-valuenow'),'90')
  await settle()
  assert.equal(await loc('#wheel').getAttribute('aria-valuenow'),'240')
  await loc('#wheel').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(()=>calls.length)
  sent=await calls()
  assert.deepEqual([sent.length,sent[0][2].hs_color],[1,[245,95]])
  await click('[data-pick-color="120,90"]')
  await loc('#pickHex').fill('#ff0000')
  assert.deepEqual((await calls()).map(c=>c[2].hs_color),[[120,90],[0,100]])

  // Transition and effects of the chosen lamp
  await click('.picker summary')
  await loc('#pickFade').fill('3')
  await loc('#pickFade').blur()
  await click('[data-pick-effect]')
  assert.deepEqual(await calls(),[['light','turn_on',{entity_id:['light.strip'],effect:'Rainbow',transition:3}]])
  await loc('#pickFade').fill('0')
  await loc('#pickFade').blur()

  // Several lamps, also dark ones. Lamps without colour stay as they are.
  await click('[data-lamp="light.floor"]')
  await click('[data-lamp="light.plain"]')
  assert.equal(await loc('.picker h2').innerText(),'3 Leuchten')
  await page.getByText('2 von 3 Leuchten können Farben zeigen.').waitFor()
  await click('[data-pick-color="0,100"]')
  assert.deepEqual((await calls())[0][2].entity_id.sort(),['light.floor','light.strip'])
  // The selection survives a refresh and ends with the room
  await page.evaluate(()=>panel.load())
  assert.equal(await pressed('[data-lamp="light.floor"]'),'true')
  await click('[data-toggle="light.plain"]')
  assert.equal((await calls()).length,1)
  await click('[data-pick-all]')
  assert.equal(await loc('.picker h2').innerText(),'Ganzer Raum')

  // Scenes of the room: own ones, by area and loose ones that only touch lamps of this room
  // The name of a running scene stays readable in every appearance
  const contrast=await page.evaluate(()=>{
    const look=panel.theme,box=panel.root.querySelector('.sceneCard .sceneChip'),button=box.querySelector('button'),name=button.querySelector('span:last-child')
    const paint=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
    const light=color=>{paint.clearRect(0,0,1,1);paint.fillStyle=color;paint.fillRect(0,0,1,1);const [r,g,b]=[...paint.getImageData(0,0,1,1).data].map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
    button.setAttribute('aria-pressed','true')
    const found=['dark','light'].map(mode=>{
      panel.appearance(mode)
      const style=getComputedStyle(button),fills=[...(style.backgroundImage.match(/(rgba?|color)\([^)]*\)/g)||[]),...(style.backgroundImage==='none'?[style.backgroundColor]:[])]
      return Math.min(...fills.map(fill=>{const [a,b]=[light(fill),light(getComputedStyle(name).color)].sort((x,y)=>y-x);return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.backgroundImage==='none'?0:(a+.05)/(b+.05)}))
    })
    button.removeAttribute('aria-pressed');panel.appearance(look)
    return found
  })
  assert.ok(contrast.every(n=>n>=4.5),'running scene '+contrast)
  assert.deepEqual(await page.locator('.sceneCard .sceneChip button>span:last-child').evaluateAll(n=>n.filter(x=>!x.classList.contains('dots')).map(x=>x.textContent)),['Evening','Calm <b>','Loose'])
  await click('.sceneCard [data-scene="scene.calm"]')
  assert.deepEqual((await calls())[0].slice(0,2),['scene','turn_on'])
  // A new scene starts with what the lamps show right now
  await click('[data-snap="0"]')
  const items=await page.evaluate(()=>panel.snapshot(0).items)
  assert.deepEqual(items,[{id:'light.strip',level:80,color:'#0000ff',kelvin:0},{id:'light.desk',level:40,color:'',kelvin:3000},{id:'light.floor',level:0,color:'',kelvin:0}])
  await page.getByText('Szene speichern').waitFor()
  await page.getByText('Abbrechen').click()
  await loc('.picker').waitFor()

  // Edit the room. Nothing is stored before saving, discarding restores.
  await click('[data-room-edit=edit]')
  await click('[data-room-show="light.strip"]')
  await click('[data-room-show="value:temperature"]')
  await click('[data-room-show="scene.loose"]')
  await loc('#addScene').selectOption('scene.house')
  await page.evaluate(()=>panel.load())
  assert.deepEqual([await calls(),await pressed('[data-room-show="light.strip"]')],[[],'false'])
  for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
    await page.setViewportSize({width,height:900})
    await click('[data-mode='+theme+']')
    await fits('Edit '+width)
  }
  page.once('dialog',d=>d.dismiss())
  await click('nav [data-tab="9"]')
  assert.equal(await count('.roomEditing'),1)
  await page.evaluate(()=>{window.conflict=true})
  await click('[data-room-edit=save]')
  await page.getByText('Changed elsewhere').waitFor()
  assert.equal(await loc('[data-room-edit=save]').isEnabled(),true)
  await page.evaluate(()=>{window.conflict=false;calls.length=0})
  await click('[data-room-edit=save]')
  await loc('.picker').waitFor()
  const view={hidden:['light.strip','value:temperature','scene.loose'],scenes:['scene.house']}
  assert.deepEqual(await calls(),[{type:'light_captain/room_view',area_id:'studio',previous:null,view}])
  assert.equal(await count('[data-lamp="light.strip"]'),0)
  assert.equal(await count('[data-fact=temperature]'),0)
  assert.deepEqual(await page.locator('.sceneCard [data-scene]').evaluateAll(n=>n.map(x=>x.dataset.scene)),['scene.calm','scene.house'])
  await page.getByText('1 Leuchte ausgeblendet').waitFor()
  // The room switch skips the hidden lamp
  await click('.focusRoom [data-area-power=studio]')
  assert.equal((await calls())[0][2].entity_id.includes('light.strip'),false)
  for(const [width,theme] of [[320,'light'],[390,'dark'],[1024,'light'],[1440,'dark']]){
    await page.setViewportSize({width,height:900})
    await click('[data-mode='+theme+']')
    await fits('Room '+width)
  }
  // On a phone a button leads from the chosen lamps to the colours
  await page.setViewportSize({width:390,height:700})
  assert.equal(await loc('.pickJump').isVisible(),false)
  await click('[data-lamp="light.floor"]')
  await click('.pickJump')
  await page.waitForFunction(()=>panel.root.querySelector('.picker').getBoundingClientRect().top<200)
  await page.setViewportSize({width:1440,height:1000})

  // Default clears the stored view, hiding everything still leaves a usable page
  await click('[data-room-edit=edit]')
  await click('[data-room-all="lamp,0"]')
  await click('[data-room-all="scene,0"]')
  await click('[data-room-edit=save]')
  await page.getByText('Keine Leuchten sichtbar.').waitFor()
  assert.deepEqual([await count('.picker'),await count('.focusRoom [data-area-power]')],[0,0])
  await click('[data-room-edit=edit]')
  await click('[data-room-edit=reset]')
  await click('[data-room-edit=save]')
  await loc('.picker').waitFor()
  assert.equal((await calls()).at(-1).view,null)

  // Equal names in several zones of a room name the zone
  await page.evaluate(()=>{data.zones.push({name:'Studio · Desk',lights:['light.desk'],scenes:[],rules:[],presets:[{name:'Evening',fade:2,items:[]}]});data.details.push({});return panel.load()})
  assert.deepEqual(await page.locator('.sceneCard [data-run]').evaluateAll(n=>n.map(x=>x.textContent.trim())),['Evening · Studio','Evening · Desk'])
  assert.equal(await count('.snap [data-snap]'),2)

  // Many scenes stay compact
  await click('[data-area-back]')
  await click('.tileName[data-area-open=store]')
  await page.getByText('Weitere Szenen (38)').waitFor()
  assert.equal(await count('.sceneCard .sceneChip:visible'),12)

  // Protected lamps cannot be coloured, and the page works without other Captains
  await click('[data-area-back]')
  await page.evaluate(async()=>{
    window.values=null;panel.values=null
    data.zones[0].protectionMode='live'
    data.details[0].protection={blocked:true,active:['smoke'],held:[],unknown:[],priority:100,sent:1}
    await panel.load()
  })
  await click('.tileName[data-area-open=studio]')
  assert.equal(await loc('[data-lamp="light.strip"]').isDisabled(),true)
  assert.equal(await loc('#pickDim').isDisabled(),true)
  await loc('#wheel').click({force:true})
  assert.deepEqual(await calls(),[])
  assert.equal(await count('[data-fact=temperature]'),0)
  await click('[data-language]')
  await page.getByText('Whole room').first().waitFor()
  assert.deepEqual(errors,[])
  console.log('Lamp choice, colour, white, scenes, readings, room editing and 4 viewports passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
