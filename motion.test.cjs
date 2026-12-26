// The switch for the motion automation of a room, on the overview and on the room page. Synthetic home, no network.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const file='custom_components/light_captain/',errors=[]
  const start=async options=>{
    const page=await browser.newPage(options)
    page.setDefaultTimeout(4000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),name=url.pathname.split('/').pop()
      if(url.pathname.startsWith('/light_captain/rooms/'))return r.fulfill({contentType:'image/webp',body:fs.readFileSync(file+'rooms/'+name)})
      if(url.pathname.startsWith('/light_captain/')&&fs.existsSync(file+'frontend/'+name))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file+'frontend/'+name,'utf8')})
      return name.endsWith('.js')?r.abort():r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'})
    })
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:file+'panel.js'})
    await page.evaluate(()=>{
      const HELPER='input_boolean.motion_living',lamps={sofa:'living',table:'living',shelf:'living',hall:'hall',stairs:'hall',bed:'bed',store:'store'}
      const states={[HELPER]:{state:'on',attributes:{friendly_name:'Bewegungsmelder Wohnzimmer'}}},entities={}
      for(const [id,area] of Object.entries(lamps)){
        states['light.'+id]={state:id==='sofa'?'on':'off',attributes:{friendly_name:id,supported_color_modes:['brightness'],brightness:id==='sofa'?128:null}}
        entities['light.'+id]={entity_id:'light.'+id,area_id:area}
      }
      const area=(id,name,floor_id='eg')=>({area_id:id,name,floor_id})
      const areas={living:area('living','Wohnzimmer'),hall:area('hall','Flur'),bed:area('bed','Schlafzimmer'),store:area('store','Lager')}
      const zone=(name,id,x={})=>({name,lights:['light.'+id],scenes:[],presets:[],rules:[],presence:'binary_sensor.p',extra:[],timelines:[],guard:[],level:70,low:5,...x})
      const auto={auto:true}
      const zones=[zone('Sofa','sofa',auto),zone('Tisch','table',auto),zone('Regal','shelf',auto),zone('Flur Eingang','hall',auto),zone('Bett','bed',{trial:true}),zone('Lager','store')]
      window.held={};window.calls=[]
      // The server in short, see test_room_switch.py for the real one.
      const details=()=>zones.map((z,i)=>({priority:'Automatik',presence:'on',lux:80,suspended:held[z.name],remaining:0,
        motion:z.auto?{on:!held[z.name]&&!(i<3&&panel.h.states[HELPER].state==='off'),helpers:i<3&&panel.h.states[HELPER].state==='off'?[HELPER]:[]}:null}))
      const p=window.panel=document.querySelector('light-captain-panel')
      p.hass={states,entities,areas,devices:{},floors:{eg:{floor_id:'eg',name:'Erdgeschoss'}},themes:{darkMode:true},language:'de',user:{is_admin:true},
        callService:async(...a)=>{calls.push(a)},
        callWS:async m=>{
          const kind=m.type.split('/')[1]
          if(kind==='get')return structuredClone({zones,revision:'r1',handover:{zones:zones.map((z,i)=>({key:'k'+i,ready:!!z.trial,record:null})),left:[]},captains:[],roomImages:{},overview:window.view||null,status:zones.map(z=>held[z.name]?'Automatik pausiert':'Präsenz aktiv'),details:window.old?details().map(({motion,...d})=>d):details()})
          if(kind==='room_automation'){
            calls.push(m)
            if(window.refuse)throw Error('Der Helfer für diesen Raum ist nicht freigegeben')
            await new Promise(r=>setTimeout(r,60))
            for(const name of m.zones){if(m.active)delete held[name];else held[name]='manual'}
            if(m.active)panel.h.states[HELPER].state='on'
            return true
          }
          throw Error('Not simulated '+m.type)
        }}
    })
    await page.locator('.roomTile').first().waitFor()
    return page
  }
  const page=await start({viewport:{width:1440,height:900}})
  const tile=id=>page.locator(`[data-tile=${id}]`),toggle=id=>tile(id).getByRole('switch'),calls=()=>page.evaluate(()=>window.calls.splice(0))
  const checked=async(node,value)=>{await node.and(page.locator(`[aria-checked=${value}]`)).waitFor();assert.equal(await node.isEnabled(),true)}
  const shot=async name=>{if(process.env.MOTION_SHOTS)await page.screenshot({path:process.env.MOTION_SHOTS+'/'+name+'.png'})}
  const off=(zones,active=false,more={})=>[{type:'light_captain/room_automation',zones,active,...more}]

  // Only rooms that switch by themselves have the switch
  assert.deepEqual([await toggle('living').count(),await toggle('hall').count(),await toggle('bed').count(),await toggle('store').count()],[1,1,0,0])
  assert.match(await tile('bed').innerText(),/Simulation/)
  await checked(toggle('living'),true)
  assert.equal(await toggle('living').getAttribute('aria-label'),'Bewegungsautomatik · Wohnzimmer')
  const figure=async()=>(await page.locator('[data-value=auto]').innerText()).replace(/\s+/g,' ')
  const before=await figure()
  await shot('overview-on')

  // Off and on again, with a click and with the keyboard. The tile stays closed and the lamps stay as they are.
  await toggle('hall').click()
  await checked(toggle('hall'),false)
  assert.match(await tile('hall').innerText(),/Licht nur von Hand/)
  assert.doesNotMatch(await tile('hall').innerText(),/Pausiert/)
  assert.notEqual(await figure(),before)
  await page.waitForFunction(()=>panel.root.activeElement?.dataset.motion==='hall')
  await page.keyboard.press('Space')
  await checked(toggle('hall'),true)
  assert.equal(await figure(),before)
  assert.deepEqual(await calls(),[...off(['Flur Eingang']),...off(['Flur Eingang'],true)])
  assert.equal(await page.locator('.focusRoom').count(),0)

  // A refusal is shown and changes nothing
  await page.evaluate(()=>{window.refuse=true})
  await toggle('hall').click()
  await page.getByText('Der Helfer für diesen Raum ist nicht freigegeben').waitFor()
  await checked(toggle('hall'),true)
  await page.evaluate(()=>{window.refuse=false;calls.length=0})

  // The helper of Home Assistant is off: the tile says so, and switching on takes it along
  await page.evaluate(()=>{panel.h.states['input_boolean.motion_living'].state='off';return panel.load()})
  await checked(toggle('living'),false)
  assert.match(await tile('living').innerText(),/Aus, weil „Bewegungsmelder Wohnzimmer“ aus ist/)
  await shot('overview-helper')
  await toggle('living').click()
  await checked(toggle('living'),true)
  assert.deepEqual(await calls(),off(['Sofa','Tisch','Regal'],true))

  // Room page: the whole room, single zones and the step out of the simulation
  await page.getByRole('button',{name:'Raum öffnen · Wohnzimmer'}).click()
  const whole=page.getByRole('switch',{name:/^Bewegungsautomatik Das Licht|^Bewegungsautomatik \d|^Bewegungsautomatik Licht/}),single=name=>page.getByRole('switch',{name:'Bewegungsautomatik · '+name})
  await checked(whole,true)
  await single('Tisch').click()
  await checked(single('Tisch'),false)
  assert.deepEqual(await calls(),off(['Tisch'],false,{alone:true}))
  await page.getByText('2 von 3 Zonen schalten von selbst').waitFor()
  await checked(whole,true)
  await whole.scrollIntoViewIfNeeded()
  await shot('room-partial')
  await whole.click()
  await checked(whole,false)
  await page.getByText('Licht nur von Hand.').waitFor()
  await checked(single('Sofa'),false)
  await calls()
  await page.locator('[data-area-back]').click()
  await checked(toggle('living'),false)
  await toggle('living').click()
  await checked(toggle('living'),true)
  await page.evaluate(()=>{held['Tisch']='timed';return panel.load()})
  assert.match(await tile('living').innerText(),/Automatik · 2 von 3/)
  assert.match(await tile('living').innerText(),/Pausiert/)
  await page.evaluate(()=>{held={'Flur Eingang':'day'};return panel.load()})
  assert.match(await tile('hall').innerText(),/Automatik pausiert/)
  await page.evaluate(()=>{held={};return panel.load()})
  await page.getByRole('button',{name:'Raum öffnen · Schlafzimmer'}).click()
  await page.locator('.zoneLine').getByRole('button',{name:'Scharf stellen · Bett'}).waitFor()
  assert.equal(await page.locator('.focusRoom').getByRole('switch',{name:/Bewegungsautomatik/}).count(),0)
  await shot('room-trial')
  await page.getByRole('button',{name:'Scharf stellen · Bett'}).click()
  await page.locator('.handoverDialog [data-go]').waitFor()
  await page.locator('.handoverDialog').getByRole('button',{name:'Abbrechen'}).click()
  await page.locator('[data-area-back]').click()

  // Every size and width. Nothing overflows or is covered, and a finger finds the switch.
  await page.evaluate(()=>{held={Tisch:'manual','Flur Eingang':'manual'};calls.length=0;return panel.load()})
  const fits=(target,name)=>target.evaluate(()=>[panel.scrollWidth-panel.clientWidth,...[...panel.root.querySelectorAll('.roomTile,.zoneLine,.tileTop')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className),
    ...[...panel.root.querySelectorAll('.tag.motion')].filter(n=>{const top=n.closest('.roomTile').getBoundingClientRect(),r=n.getBoundingClientRect();return r.left<top.left||r.right>top.right||r.bottom>top.bottom}).map(()=>'cut off'),
    ...[...panel.root.querySelectorAll('.roomTile [data-area-power]')].filter(n=>n.getBoundingClientRect().right<n.closest('.roomTile').getBoundingClientRect().right-24).map(()=>'power button moved')]).then(found=>assert.deepEqual(found,[0],name))
  for(const size of ['s','m','l','xl'])for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light']]){
    await page.setViewportSize({width,height:860})
    await page.evaluate(([size,theme])=>{window.view={widgets:['rooms'],kpis:[],order:[],hidden:[],unassigned:true,sizes:{living:size,hall:size,bed:size,store:size},widths:{}};panel.appearance(theme);return panel.load()},[size,theme])
    await page.locator('.roomTile.size-'+size).first().waitFor()
    await fits(page,size+' '+width)
    await shot(`size-${size}-${width}`)
  }
  await page.evaluate(()=>{window.view=null;return panel.load()})
  await page.locator('[data-language]').click()
  await page.getByText('Lights by hand only').waitFor()
  assert.match(await tile('living').innerText(),/Automatic · 2 of 3/)
  assert.equal(await toggle('hall').getAttribute('aria-label'),'Motion automation · Flur')

  // A server that does not know the switch yet keeps the old label
  await page.evaluate(()=>{window.old=true;return panel.load()})
  assert.equal(await page.locator('.tag.motion').count(),0)
  await page.close()

  const phone=await start({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const box=await phone.locator('[data-tile=hall] .tag.motion').evaluate(n=>{
    // The area that reacts to a finger is larger than the visible pill.
    const r=n.getBoundingClientRect(),x=r.left+r.width/2,hit=y=>panel.root.elementFromPoint(x,y)?.closest('.tag.motion')===n
    let top=r.top,bottom=r.bottom
    while(hit(top-1))top--
    while(hit(bottom))bottom++
    return [bottom-top,r.width]
  })
  assert.ok(box[0]>=40&&box[1]>=44,'touch target '+box)
  await phone.locator('[data-tile=hall] .tag.motion').tap()
  await phone.locator('[data-tile=hall] .tag.motion[aria-checked=false]').waitFor()
  if(process.env.MOTION_SHOTS)await phone.screenshot({path:process.env.MOTION_SHOTS+'/phone.png'})
  await fits(phone,'phone')
  assert.deepEqual(errors,[])
  console.log('Motion switch on tiles and room page, helper, simulation, sizes, touch and English passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
