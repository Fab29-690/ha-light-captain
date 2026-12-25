// The page for adopting the house mode of 3D Captain, in the real panel.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const modes=[['home','a'],['away','b'],['vacation_home','c'],['vacation_away','c'],['guests','a'],['homeoffice','a']]
const follow=(home,away,vacation)=>({on:false,map:{},last:null,chosen:{mode:'mode_1',name:'<b>Putztag</b>',base:'away',since:'2026-12-01T10:00:00+00:00'},
  modes:[...modes.map(([id,k])=>({id,name:null,base:id,default:{a:home,b:away,c:vacation}[k]})),{id:'mode_1',name:'<b>Putztag</b>',base:'away',default:away}]})
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const page=await b.newPage({viewport:{width:1100,height:900}}),errors=[]
    page.setDefaultTimeout(4000);page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>r.request().url().includes('captain-deviations.js')?
      r.fulfill({contentType:'text/javascript',path:'custom_components/light_captain/frontend/captain-deviations.js'}):
      r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><light-captain-panel></light-captain-panel>'}))
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
    await page.evaluate(state=>{
      window.calls=[];window.follow={...state,actions:['Tag','Urlaub <i>'],zones:1,shared:false}
      const p=window.panel=document.querySelector('light-captain-panel')
      p.hass={language:'de',states:{},areas:{},entities:{},devices:{},callWS:async msg=>{
        window.calls.push(structuredClone(msg))
        if(msg.type==='light_captain/connect_v3')return []
        if(msg.type==='light_captain/connect_deviations')return []
        if(msg.type==='light_captain/connect_follow'){
          if(window.broken)throw Error('offline')
          if('on' in msg)Object.assign(window.follow,{on:msg.on,map:msg.map});return structuredClone(window.follow)}
        return {zones:[],energyToday:{},details:[],journal:[],stats:[],status:[],captains:['fab3d'],setup:'done'}
      }}
    },follow('Tag','keep','Urlaub <i>'))
    await page.waitForTimeout(300)
    await page.evaluate(()=>{panel.tab=2;panel.draw()})
    const box=page.locator('#follow'),save=box.getByRole('button',{name:'Hausmodus speichern'})
    await box.locator('summary').first().click()
    await save.waitFor()
    const text=await box.innerText()
    assert.ok(text.includes('<b>Putztag</b>')&&text.includes('mindestens eine Zone'),text)
    assert.equal(await box.getByRole('checkbox').isChecked(),false,'off at first')
    await box.locator('.cc-follow summary').click()
    assert.equal(await box.locator('select').count(),7)
    assert.equal(await box.locator('select[data-follow=vacation_away] option').first().innerText(),'Vorschlag: Urlaub <i>')
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'/follow-light.png',fullPage:true})
    await box.getByRole('checkbox').check()
    await box.locator('select[data-follow=away]').selectOption('keep')
    await box.locator('select[data-follow=mode_1]').selectOption('Urlaub <i>')
    await save.click()
    await page.waitForFunction(()=>window.follow.on)
    assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.type.endsWith('connect_follow')).at(-1)),{type:'light_captain/connect_follow',on:true,map:{away:'keep',mode_1:'Urlaub <i>'}})
    await box.locator('.cc-follow details[open]').waitFor()
    assert.equal(await box.locator('select[data-follow=mode_1]').inputValue(),'Urlaub <i>')
    for(const width of [320,390,1024,1440]){
      await page.setViewportSize({width,height:840})
      assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'width '+width)
      for(const el of await box.locator('select,button').all()){const h=(await el.boundingBox()).height;assert.ok(h>=39.5,'touch size '+h+' '+width)}
    }
    await page.evaluate(()=>{window.broken=true});await save.click()
    await box.getByRole('alert').waitFor()
    assert.deepEqual(errors,[])
    console.log('House mode page of Light Captain passed')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
