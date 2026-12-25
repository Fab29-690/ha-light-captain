// Settings → Captain Connect in the real panel: names, states with the next step, sharing per zone.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const folder='custom_components/light_captain/'
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const page=await b.newPage({viewport:{width:1100,height:900}}),errors=[]
    page.setDefaultTimeout(4000);page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>r.request().url().includes('captain-deviations.js')?
      r.fulfill({contentType:'text/javascript',path:folder+'frontend/captain-deviations.js'}):
      r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
    await page.goto('http://panel.test/')
    // Every field of the contract has a name in both languages, so a new one is not forgotten here.
    const contract=fs.readFileSync(folder+'captain_contract.py','utf8').match(/\nFIELDS = \{([\s\S]*?)\n\}/)[1]
    const fields=[...contract.matchAll(/^    "([a-z_.]+)":/gm)].map(m=>m[1])
    await page.addScriptTag({content:fs.readFileSync(folder+'panel.js','utf8')+'\nwindow.WORDS=CONNECT_WORDS'})
    assert.ok(fields.length>25)
    assert.deepEqual(await page.evaluate(f=>f.filter(k=>WORDS[k]?.length!==2),fields),[])
    await page.evaluate(()=>{
      const base={scenes:[],extra:[],rules:[],presets:[],timelines:[],guard:[],mapping:{},level:70}
      const zones=[{...base,name:'Küche',lights:['light.k'],shareV3:true,share:true,control:false,mode:'input_select.m',cover:'cover.k'},
        {...base,name:'Flur <b>',lights:['light.f','light.k2'],shareV3:false,share:false,control:false}]
      const row=(plugin_id,status,x={})=>({plugin_id,status,plugin_version:'1.0.0',connect_version:'3.1',capabilities:[],rooms:[],devices:0,issues:0,...x})
      window.rows=[row('fab3d','connected',{capabilities:['device.area','room.temperature'],rooms:[{area_id:'k',conflicts:0,missing:1}]}),
        row('shutter_captain','permission_required'),row('heating_captain','not_installed'),row('light_captain','connected')]
      window.calls=[]
      const states={'light.k':{state:'on',attributes:{}},'light.k2':{state:'on',attributes:{}},'light.f':{state:'on',attributes:{}},'cover.k':{state:'open',attributes:{friendly_name:'Rollo',current_position:40}},
        'input_select.m':{state:'Normal',attributes:{options:['Normal','Nacht']}}}
      const p=window.panel=document.querySelector('light-captain-panel')
      p.hass={language:'de',states,areas:{k:{area_id:'k',name:'Küche'},f:{area_id:'f',name:'Flur'}},devices:{},
        entities:{'light.k':{entity_id:'light.k',area_id:'k'},'light.k2':{entity_id:'light.k2',area_id:'k'},'light.f':{entity_id:'light.f',area_id:'f'}},callWS:async msg=>{
        calls.push(structuredClone(msg))
        if(msg.type==='light_captain/connect_v3'){if(window.broken)throw Error('offline');return structuredClone(rows)}
        if(msg.type==='light_captain/connect_deviations')return []
        if(msg.type==='light_captain/connect_follow')return {on:false,map:{},last:null,chosen:null,shared:true,actions:['Normal'],modes:[{id:'home',name:null,base:'home',default:'Normal'}]}
        if(msg.type==='light_captain/save'){if(window.refuse)throw Error('Zonen wurden zwischenzeitlich geändert. Bitte neu laden.');zones.splice(0,zones.length,...msg.zones);return true}
        return {zones:structuredClone(zones),revision:'r1',energyToday:{},details:[{},{}],journal:[],stats:[],status:[],captains:['fab3d','shutter_captain'],setup:'done'}
      }}
    })
    await page.waitForTimeout(300)
    await page.evaluate(()=>{panel.tab=2;panel.draw()})
    const partners=page.locator('#partners'),zone=name=>page.locator('.connectItem[data-keep="'+name+'"]')
    const refresh=()=>page.evaluate(()=>panel.load())
    await partners.getByText('Shutter Captain braucht deine Aufmerksamkeit').waitFor()
    const all=await page.evaluate(()=>panel.root.querySelector('.workspace').textContent)
    assert.ok(!/fab ?3d|shutter_captain|heating_captain|light_captain|room\.temperature/i.test(all),'no technical names')
    const text=await partners.innerText()
    for(const part of ['3D Captain','Liefert Raumtemperatur, Raumzuordnung · 1 Raum','Verbunden','Teilt noch nichts','Schalte in Shutter Captain unter Captain Connect die Freigabe ein.','Heating Captain','Nicht installiert'])assert.ok(text.includes(part),part)
    assert.ok(!text.includes('Light Captain\n'),'Light Captain is not its own partner')
    await page.locator('#connectAgree').waitFor()
    assert.equal(await page.locator('#deviations').isHidden(),true)

    // Opened details survive the regular refresh
    await partners.locator('summary').first().click()
    await partners.getByText('Küche (1 Wert fehlt)').waitFor()
    assert.equal(await partners.getByRole('link',{name:'3D Captain öffnen'}).getAttribute('href'),'/fab3d')
    await refresh();await page.waitForTimeout(100)
    assert.equal(await partners.locator('details').first().evaluate(d=>d.open),true)

    // Every state says what it means and what to do
    for(const [status,extra,words] of [['error',{error:'timeout'},['Antwortet nicht','zu lange']],['error',{},['Antwortet nicht','Lade Shutter Captain']],['incompatible',{},['Versionen passen nicht','neuesten Stand']],
      ['limited',{issues:1},['Teilweise verbunden','nicht bekannt']],['limited',{},['Teilweise verbunden','Update']],['not_loaded',{},['Nicht eingerichtet','Optional']]]){
      await page.evaluate(([status,extra])=>{Object.assign(rows[1],{issues:0,error:undefined},{status,...extra})},[status,extra])
      await refresh();await partners.getByText(words[0]).waitFor()
      const now=await partners.innerText()
      assert.ok(now.includes(words[1]),status+' '+now)
    }
    await partners.getByText('1 Captain ist verbunden').waitFor()

    // House mode: one line, the current mode is marked, unsaved choices outlive the refresh
    assert.equal(await page.locator('[data-mode=Normal]').getAttribute('aria-pressed'),'true')
    const follow=page.locator('#follow')
    assert.equal(await follow.getByRole('checkbox').isVisible(),false)
    await follow.locator('summary').first().click()
    await follow.getByRole('checkbox').check()
    await refresh();await page.waitForTimeout(100)
    assert.equal(await follow.getByRole('checkbox').isChecked(),true,'unsaved choice stays')

    // Sharing per zone
    await page.getByText('1 von 2 Zonen sind geteilt').waitFor()
    await zone('Küche').locator('summary').click()
    await zone('Küche').getByText('Rollo · 40 % offen').waitFor()
    await zone('Küche').getByRole('switch',{name:'Szenen in 3D Captain starten'}).click()
    await page.waitForFunction(()=>calls.some(c=>c.type==='light_captain/save'))
    let sent=await page.evaluate(()=>calls.filter(c=>c.type==='light_captain/save').at(-1))
    assert.equal(sent.revision,'r1')
    assert.deepEqual(sent.zones.map(z=>[z.name,z.shareV3,z.share,z.control]),[['Küche',true,true,true],['Flur <b>',false,false,false]])
    await zone('Küche').getByText('Szenen dort startbar').waitFor()
    await page.locator('.connectLocal > summary').click()
    const flur=page.locator('.connectLocal .connectItem')
    await flur.locator('summary').click()
    await flur.getByRole('switch',{name:'Mit allen Captains teilen'}).click()
    await page.getByText('2 von 2 Zonen sind geteilt').waitFor()
    const moved=page.locator('.connectItem').filter({hasText:'Flur <b>'})
    assert.equal(await moved.evaluate(d=>d.open),true,'a zone stays open when it changes its place')
    await moved.getByText('Die Leuchten liegen nicht alle im selben Raum').waitFor()
    await page.evaluate(()=>{window.refuse=true})
    await moved.getByRole('switch',{name:'Mit allen Captains teilen'}).click()
    await page.getByText('Zonen wurden zwischenzeitlich geändert. Bitte neu laden.').waitFor()
    assert.equal(await moved.getByRole('switch',{name:'Mit allen Captains teilen'}).getAttribute('aria-checked'),'true')

    for(const width of [320,390,1024,1440]){
      await page.setViewportSize({width,height:840})
      assert.ok(await page.evaluate(()=>{const w=panel.root.querySelector('.workspace');return w.scrollWidth<=w.clientWidth+1}),'width '+width)
      for(const el of await page.locator('.connectSwitch button:visible,.connectItem > summary:visible,.connectMode button').all()){const h=(await el.boundingBox()).height;assert.ok(h>=39.5,'touch size '+h+' '+width)}
    }
    await page.evaluate(()=>{window.broken=true});await refresh()
    await partners.getByRole('alert').waitFor()
    assert.deepEqual(errors,[])
    console.log('Captain Connect page passed')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
