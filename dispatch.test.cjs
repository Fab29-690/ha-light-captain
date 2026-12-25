// Browser event editor and dry runs with an isolated, synthetic HA panel.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
  await page.goto('http://panel.test/')
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  await page.evaluate(()=>{
    const app=window.panel=document.querySelector('light-captain-panel')
    const states={'scene.visit':{state:'unknown',attributes:{friendly_name:'Besuch'}}}
    const zones=['Atelier','Galerie','Flur'].map((name,i)=>{
      const lights=Array.from({length:i<2?2:1},(_,n)=>'light.work_'+i+'_'+n)
      for(const id of lights)states[id]={state:'off',attributes:{friendly_name:id}}
      return {name,lights,level:80,auto:false,trial:i<2,schedule:true,rules:[],scenes:[],
        presets:i===2?[{name:'Willkommen'}]:[],extra:[]}
    })
    const data=window.data={zones,details:zones.map(()=>({priority:'Automatik'})),
      status:zones.map(()=>'Bereit'),revision:'snapshot',captains:[],stats:[],journal:[]}
    window.calls=[]
    app.hass={states,entities:{},areas:{first:{area_id:'first',name:'Galerie'}},themes:{darkMode:true},callWS:async msg=>{
      if(msg.type==='light_captain/get')return structuredClone(data)
      calls.push(structuredClone(msg))
      if(msg.type==='light_captain/connect_v3')return [{plugin_id:'shutter_captain',capabilities:['room.occupancy']}]
      if(msg.type==='light_captain/preview'){
        return {level:35,kelvin:2700,priority:'Regel',reason:'Abendlicht',issues:[],time:'2026-01-05T19:30',
          rules:{statuses:['match'],conflicts:[],total:0,progress:[{name:'Abendlicht',phase:'match',cycle:1,cycles:3,remaining:55}],
            targets:[{name:'Galerie',active:true,level:35,reason:'Abendlicht',total:1,
              conflicts:[{first:'Orientierung',second:'Abendlicht',preferred:'Abendlicht',active:true}]},
              {name:'Flur',active:false}]}}
      }
      if(msg.type==='light_captain/save'){data.zones=msg.zones;return true}
      throw Error(msg.type)
    }}
  })
  const loc=s=>page.locator(s),click=s=>loc(s).first().click()
  await click('nav [data-tab="9"]');await click('.settingsList [data-tab="7"]')
  await click('[data-builder]')
  await click('#addRule')
  await loc('.flowRule .title').fill('Abendlicht')
  await loc('.flowRule .kind').selectOption('scene')
  await loc('.eventFields .entity').selectOption('scene.visit')
  assert.equal(await loc('.timed').isChecked(),true)
  assert.equal(await loc('.timed').isDisabled(),true)
  await loc('.wait').fill('10')
  await loc('.cycles').fill('3')
  await loc('.gap').fill('20')
  await loc('.duration').fill('86400')
  assert.equal(await loc('.cycles').evaluate(el=>el.checkValidity()),false)
  await loc('.duration').fill('60')
  await loc('.action').selectOption('level')
  await loc('.level').fill('35')
  await loc('.kelvin').fill('2700')
  await click('.linkedZones summary')
  await loc('.targetList input').first().waitFor()
  assert.equal(await loc('.targetList input').count(),2)
  await loc('.findTarget').fill('Galer')
  await loc('.targetList input').check()
  await loc('.findTarget').fill('Flur')
  await loc('.targetList input').check()
  await loc('.findTarget').fill('')
  assert.equal(await loc('.targetList :checked').count(),2)
  await loc('#testSignal').selectOption('0')
  await loc('#testElapsed').fill('15')
  await loc('#testClock').fill('19:30')
  await click('#checkDraft')
  assert.equal(await loc('.targetResult').count(),2)
  assert.match(await loc('.targetResult').last().innerText(),/Inaktiv/)
  assert.match(await loc('.targetResult').first().innerText(),/Vorrang · Abendlicht/)
  const msg=await page.evaluate(()=>calls.at(-1))
  assert.equal(msg.test_event,0)
  assert.equal(msg.elapsed,15)
  const draft=msg.zone.rules[0]
  assert.deepEqual(draft.event,{kind:'scene',entity:'scene.visit'})
  assert.deepEqual(draft.timing,{wait:10,duration:60,cycles:3,gap:20})
  assert.deepEqual(draft.targets,['Galerie','Flur'])
  for(const [width,theme] of [[1440,'dark'],[1024,'default'],[390,'light'],[320,'dark']]){
    await page.setViewportSize({width,height:width===1440?1770:930})
    await click('[data-mode='+theme+']')
    await page.evaluate(()=>{window.scrollTo(0,0);panel.scrollTop=0})
    const widths=await page.evaluate(()=>[...panel.shadowRoot.querySelectorAll('.flowRule,.flowStep,.timingFields,.eventFields,.testBench,.ruleWorkspace,.linkedZones')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]))
    assert.deepEqual(widths,[],'Event layout '+width+' '+JSON.stringify(widths))
    if(process.env.EVENT_PREVIEW&&width===1440)await page.screenshot({path:process.env.EVENT_PREVIEW})
    if(process.env.EVENT_PHONE&&width===390){
      await loc('.phaseBar').evaluate(node=>node.scrollIntoView({block:'center'}))
      await page.screenshot({path:process.env.EVENT_PHONE})
    }
  }
  await loc('.phaseBar .activePhase').nth(1).click()
  assert.equal(await page.evaluate(()=>calls.at(-1).elapsed),90)
  assert.equal(await page.evaluate(()=>calls.at(-1).test_event),0)
  assert.equal(await page.evaluate(()=>calls.at(-1).type),'light_captain/preview')
  await loc('.phaseBar .gapPhase').first().click()
  assert.equal(await page.evaluate(()=>calls.at(-1).elapsed),70)
  await click('.ruleWorkspace [type=submit]')
  await click('[data-builder]')
  assert.equal(await loc('.eventFields .entity').inputValue(),'scene.visit')
  assert.equal(await loc('.cycles').inputValue(),'3')
  await click('.linkedZones summary')
  await loc('.targetList input').first().waitFor()
  assert.equal(await loc('.targetList :checked').count(),2)
  await loc('.kind').selectOption('preset')
  await loc('.eventFields .preset').selectOption('0')
  await click('#checkDraft')
  assert.deepEqual(await page.evaluate(()=>calls.at(-1).zone.rules[0].event),{kind:'preset',zone:'Flur',preset:'Willkommen'})
  await loc('.kind').selectOption('connect')
  await loc('.eventFields .source').selectOption('heating_captain')
  await loc('.eventFields .source').selectOption('shutter_captain')
  await loc('.eventFields datalist option[value="room.occupancy"]').waitFor({state:'attached'})
  assert.equal(await page.evaluate(()=>calls.filter(m=>m.type==='light_captain/connect_v3').length),1)
  await loc('.eventFields .capability').fill('room.occupancy')
  await loc('.eventFields .area').selectOption('first')
  await click('#checkDraft')
  assert.deepEqual(await page.evaluate(()=>calls.at(-1).zone.rules[0].event),
    {kind:'connect',source:'shutter_captain',capability:'room.occupancy',area:'first'})
  await loc('.kind').selectOption('external')
  await loc('.eventFields .type').fill('sample_event')
  await loc('.eventFields .key').fill('button')
  assert.equal(await loc('.eventFields .value').evaluate(el=>el.checkValidity()),false)
  await loc('.eventFields .value').fill('main')
  await click('#checkDraft')
  assert.deepEqual(await page.evaluate(()=>calls.at(-1).zone.rules[0].event),
    {kind:'external',type:'sample_event',key:'button',value:'main'})
  await loc('.kind').selectOption('time')
  await loc('.timed').uncheck()
  assert.equal(await loc('.testEvents').isVisible(),false)
  await click('#checkDraft')
  const plain=await page.evaluate(()=>calls.at(-1))
  assert.equal(plain.test_event,undefined)
  assert.equal(plain.elapsed,undefined)
  assert.equal(plain.zone.rules[0].event,undefined)
  assert.equal(plain.zone.rules[0].timing,undefined)
  await click('#cancelBuilder')
  await click('[data-edit="0"]')
  const receiver=loc('[name=waitLinked]'),schedule=loc('[name=schedule]')
  assert.equal(await receiver.isChecked(),false)
  await receiver.check()
  await schedule.uncheck()
  assert.equal(await receiver.isVisible(),false)
  await schedule.check()
  assert.equal(await receiver.isChecked(),false)
  assert.equal(await receiver.isVisible(),true)
  assert.deepEqual(errors,[])
  console.log('Event editor, multi-zone preview, persistence, filters and four viewports passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
