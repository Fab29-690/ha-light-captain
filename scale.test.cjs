// Synthetic building. No external network or real Home Assistant needed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:940}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
  await page.goto('http://panel.test/')
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  const elapsed=await page.evaluate(async()=>{
    const app=document.querySelector('light-captain-panel')
    const states={},entities={},areas={},floors={},zones=[],details=[],status=[]
    const started=performance.now()
    for(let i=0;i<250;i++){
      const n=String(i+1).padStart(3,'0'),f='f'+Math.floor(i/50),a='a'+i
      const name=['Büro','Konferenz','Flur','Atelier','Lounge'][i%5]+' '+n
      floors[f]={name:'Etage '+(Math.floor(i/50)+1)}
      areas[a]={area_id:a,floor_id:f,name}
      const lights=['a','b'].map((suffix,k)=>{
        const id='light.demo_'+n+suffix
        states[id]={state:i===249?'unavailable':i%3===k?'on':'off',
          attributes:{friendly_name:k?'Wandlicht':'Deckenlicht',brightness:100+i%130,supported_color_modes:['brightness']}}
        entities[id]={area_id:a,entity_id:id}
        return id
      })
      const trial=i%3===1,auto=i%3===0
      zones.push({name,lights,auto,trial,lux:'',scenes:[],presets:[],rules:[],level:90,share:false})
      status.push(auto?'Tagesprofil':trial?'Präsenz aktiv':'Bereit')
      details.push({presence:i%3===2?'off':'on',lux:47+i,priority:'Automatik',target:trial?65:null})
    }
    const lightProfiles=Object.fromEntries(Object.keys(states).map((eid,n)=>[eid,
      {alias:'Fixture '+n,favorite:n%10===0,icon:'pendant',watts:6,standby:.2}]))
    const lightGroups=zones.map((z,i)=>({name:'Group '+i,lights:z.lights,favorite:i===249}))
    const virtualLights=Object.keys(lightProfiles).map((eid,n)=>({key:String(n),name:'Test '+n,entity_id:eid,mode:'brightness'}))
    const groupDetails=lightGroups.map((_,i)=>({total:2,online:i===249?0:2,dim:i===249?0:2,offline:i===249?2:0,
      blocked:0,on:0,token:String(i)}))
    window.commands=[]
    app.hass={states,entities,areas,floors,themes:{darkMode:true},callWS:async msg=>{
      window.commands.push(msg)
      return {zones,details,status,lightProfiles,lightGroups,groupDetails,virtualLights,virtualRevision:'version',stats:[],captains:[],journal:[]}
    }}
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return performance.now()-started
  })
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  assert.equal(await page.locator('.roomTile').count(),24)
  assert.equal(await page.locator('[data-state]').count(),0)
  assert.equal(await page.getByRole('button',{name:'Nicht erreichbar · 2'}).count(),1)
  await page.locator('[data-home-floor="f4"]').click()
  await page.locator('#find').pressSequentially('250')
  assert.equal(await page.locator('.roomTile').count(),1)
  await page.locator('#find').fill('')
  await page.locator('[data-home-floor=""]').click()
  await click('Alle anzeigen · 250')
  assert.equal(await page.locator('.roomTile').count(),250)
  if(process.env.SCALE_SHOT)await page.screenshot({path:process.env.SCALE_SHOT})
  await page.locator('nav [data-tab="9"]').click();await page.locator('.settingsList [data-tab="8"]').click()
  await click('83 Zonen ohne Automatik anzeigen')
  assert.equal(await page.locator('.grid article').count(),12)
  assert.equal(await page.locator('[data-state]').count(),24)
  await click('Weiter')
  await page.getByRole('heading',{name:'Flur 013'}).waitFor()
  await page.locator('#floorPick').selectOption('f4')
  await page.locator('#find').pressSequentially('250')
  assert.equal(await page.locator('.grid article').count(),1)
  await page.getByRole('heading',{name:'Lounge 250'}).waitFor()
  await click('Übersicht')
  await click('Nicht erreichbar · 2')
  assert.equal(await page.locator('[data-toggle]').count(),2)
  await click('Zurücksetzen')
  assert.equal(await page.locator('[data-toggle]').count(),36)
  await page.locator('nav [data-tab="9"]').click();await page.locator('.settingsList [data-tab="7"]').click()
  assert.equal(await page.locator('[data-edit]').count(),12)
  await click('Hell')
  assert.equal(await page.evaluate(()=>localStorage.getItem('captain.appearance.v1')),'light')
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('captain-appearance-change',{detail:{mode:'dark'}})))
  assert.equal(await page.locator('light-captain-panel').getAttribute('light'),null)
  await click('Standard')
  assert.equal(await page.evaluate(()=>localStorage.getItem('captain.appearance.v1')),null)
  await page.evaluate(()=>{
    const app=document.querySelector('light-captain-panel')
    const id='alarm_control_panel.central'
    for(const i of [0,248]){
      Object.assign(app.data.zones[i],{protectionMode:'live',alarmPanel:id})
      app.data.details[i].protection={active:['alarm'],unknown:[],held:[],priority:90,blocked:true,sent:2}
    }
    app.hass={...app.h,states:{...app.h.states,[id]:{state:'triggered',attributes:{}}}}
  })
  await page.locator('#affectedZone').waitFor()
  assert.equal(await page.locator('#affectedZone option').count(),2)
  await page.locator('#affectedZone').selectOption('248')
  await click('Zone öffnen')
  await page.locator('.focusRoom [data-protection="248"]').waitFor()
  assert.equal(await page.locator('[data-power="248"]').isDisabled(),true)
  assert.equal(await page.locator('.focusRoom article.roomCard').count(),1)
  await page.locator('nav [data-tab="9"]').click();await page.locator('.settingsList [data-tab="1"]').click()
  await page.locator('[data-virtual]').click()
  assert.equal(await page.locator('#virtualList option').count(),500)
  await page.locator('#virtualList').selectOption('499')
  assert.equal(await page.locator('.virtualId').innerText(),'light.demo_250b')
  await page.locator('.closeVirtual').click()
  await page.locator('.virtualManager').waitFor({state:'detached'})
  await page.locator('[data-collection="favorites"]').click()
  assert.equal(await page.locator('[data-fixture]').count(),36)
  await page.locator('#find').fill('Fixture 490')
  assert.equal(await page.locator('[data-fixture]').count(),1)
  await page.locator('#find').fill('')
  await page.locator('[data-collection="groups"]').click()
  assert.equal(await page.locator('.groupCard').count(),12)
  assert.match(await page.locator('.groupCard h3').first().innerText(),/★ Group 249/)
  assert.equal(await page.locator('.groupCard').first().locator('[data-group-run]').count(),0)
  await page.locator('#find').pressSequentially('Fixture 497')
  assert.equal(await page.locator('.groupCard').count(),1)
  assert.match(await page.locator('.groupCard h3').innerText(),/Group 248/)
  await page.locator('#find').fill('')
  await page.locator('[data-gpage="1"]').click()
  assert.equal(await page.locator('.groupCard').count(),12)
  await page.locator('[data-group-edit="-1"]').click()
  assert.equal(await page.locator('#groupEditor [name=member]').count(),500)
  await page.locator('#groupSearch').fill('Fixture 497')
  assert.equal(await page.locator('#groupEditor [name=member]:visible').count(),1)
  await page.locator('#cancelGroup').click()
  assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>window.commands.every(c=>c.type==='light_captain/room_values'||c.type==='light_captain/get'&&c.view==='overview')),true)
  console.log('500 fixtures, 250 zones, 5 floors. Initial render',Math.round(elapsed),'ms. Filters, paging and shared appearance passed.')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
