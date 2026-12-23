// The page for household members without administrator rights. Synthetic household, no network and no real Home Assistant.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true})
  page.setDefaultTimeout(4000)
  const errors=[],file='custom_components/light_captain/'
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().url().includes('/light_captain/household.js')?
    r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file+'frontend/household.js','utf8')}):
    r.request().url().includes('/light_captain/captain-deviations.js')?
    r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file+'frontend/captain-deviations.js','utf8')}):
    r.request().url().endsWith('.js')?r.abort():r.fulfill({contentType:'text/html',body:'<style>body{margin:0;height:100vh}</style>'}))
  const open=async(user,language='de')=>{
    await page.goto('http://panel.test/')
    await page.addScriptTag({path:file+'panel.js'})
    await page.evaluate(([user,language])=>{
      const lamp=(name,state,dim=true,level)=>({state,attributes:{friendly_name:name,supported_color_modes:[dim?'brightness':'onoff'],...(state==='on'&&dim?{brightness:level??128}:{})}})
      window.states={'light.a':lamp('Decke','on'),'light.b':lamp('Lampe <b>x</b>','off'),'light.c':lamp('Flurlicht','off',false),'light.d':lamp('Bad','unavailable'),'light.e':lamp('Büro','off')}
      const zone=(name,lights,more={})=>({name,area:null,floor:'eg',lights,status:'ready',reason:'Raum frei',automation:'automatic',paused:false,minutes:60,until:null,control:true,scenes:[],...more})
      window.data={version:1,enabled:true,zones:[zone('Wohnen <i>',['light.a','light.b'],{status:'on',reason:'Präsenz',scenes:[{kind:'preset',key:'Lesen|1',name:'Lesen|1',active:false},{kind:'scene',key:'film',name:'Film',active:true}]}),
        zone('Flur',['light.c'],{automation:'manual',status:'manual',reason:null}),
        zone('Bad',['light.d'],{floor:'og',status:'fault',reason:'Leuchte nicht erreichbar'}),zone('Büro',['light.e'],{floor:'og',control:false})],
        scenes:[{kind:'scene',key:'hell',name:'Alles hell',active:false}],actions:['all_off']}
      window.calls=[];window.asked=[]
      const p=window.panel=document.createElement('light-captain-panel')
      window.push=()=>{p.hass={states:{...states},entities:{},devices:{},areas:{},floors:{eg:{name:'Erdgeschoss',level:0},og:{name:'Obergeschoss',level:1}},themes:{darkMode:true},language,user,
        callService:async(...a)=>{calls.push(a);if(window.fail)throw Error('Nein')},
        callWS:async m=>{
          asked.push(m.type)
          if(m.type==='light_captain/household_overview'){if(window.denied)throw {code:'unauthorized'};return {page:'simple'}}
          if(m.type==='light_captain/household'){if(window.denied)throw {code:'unauthorized'};return structuredClone(data)}
          if(m.type==='light_captain/get')return {zones:[],revision:'r',setup:{state:'done'},captains:[],roomImages:{},overview:null,status:[],details:[],household:!!window.released}
          if(m.type==='light_captain/household_release'){window.released=m.enabled;calls.push(m);return m.enabled}
          calls.push(m);return true}}}
      push();document.body.append(p)
    },[user,language])
  }
  const calls=()=>page.evaluate(()=>window.calls.splice(0))
  const card=name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})})
  await open({is_admin:false})
  await card('Flur').waitFor()
  assert.deepEqual(await page.evaluate(()=>[...new Set(asked)]),['light_captain/household_overview','light_captain/household'],'nothing else is asked')
  assert.deepEqual(await page.locator('h2').allTextContents(),['Ganzes Haus','Erdgeschoss','Obergeschoss'])
  assert.equal(await page.locator('nav,form,[data-tab],[data-edit]').count(),0,'no settings')
  const living=card('Wohnen <i>')
  assert.ok((await living.innerText()).includes('1 von 2 an · Automatik leuchtet · Präsenz'))
  assert.equal(await living.locator('.dim input').first().inputValue(),'50')
  assert.ok((await card('Bad').innerText()).includes('1 Leuchte nicht erreichbar'))
  assert.ok(await card('Bad').getByRole('switch').isDisabled()&&await card('Büro').getByRole('switch').isDisabled()&&await card('Büro').getByRole('button',{name:'Automatik pausieren'}).isDisabled())
  assert.equal(await card('Flur').getByText('Automatik pausieren').count(),0,'nothing to pause without automation')
  assert.ok(await card('Flur').locator('.dim').first().isHidden(),'a simple lamp has no brightness')
  // Lamps
  await living.getByRole('switch',{name:'Licht Wohnen <i>'}).click()
  assert.deepEqual(await calls(),[['light','turn_off',{entity_id:['light.a']}]])
  await page.evaluate(()=>{states['light.a']={...states['light.a'],state:'off'};push()})
  assert.equal(await living.getByRole('switch',{name:'Licht Wohnen <i>'}).getAttribute('aria-checked'),'false')
  await living.getByRole('switch',{name:'Licht Wohnen <i>'}).click()
  assert.deepEqual(await calls(),[['light','turn_on',{entity_id:['light.a','light.b']}]])
  await living.locator('.dim input').first().evaluate(n=>{n.value=30;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))})
  assert.deepEqual(await calls(),[['light','turn_on',{entity_id:['light.a','light.b'],brightness_pct:30}]])
  await living.getByText('Einzelne Leuchten').click()
  await living.getByRole('switch',{name:'Lampe <b>x</b>',exact:true}).click()
  assert.deepEqual(await calls(),[['light','turn_on',{entity_id:['light.b']}]])
  // Scenes and automation
  await living.getByRole('button',{name:'Lesen|1'}).click()
  await living.getByRole('button',{name:/Film/}).click()
  await page.getByRole('button',{name:'Alles hell'}).click()
  await page.getByRole('button',{name:'Alles ausschalten'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'preset',zone:'Wohnen <i>',key:'Lesen|1'},{type:'light_captain/household_run',action:'scene_stop',zone:'Wohnen <i>',key:'film'},
    {type:'light_captain/household_run',action:'scene',key:'hell'},{type:'light_captain/household_run',action:'home',key:'all_off'}])
  await living.getByRole('button',{name:'Automatik pausieren'}).click()
  assert.deepEqual(await living.locator('[role=group]').last().getByRole('button').allTextContents(),['1 Stunde','Bis morgen','Bis ich fortsetze','Abbrechen'])
  assert.deepEqual(await calls(),[],'asking changes nothing')
  await page.evaluate(()=>{Object.assign(data.zones[0],{paused:true,status:'paused',until:new Date(Date.now()+60000).toISOString()})})
  await living.getByRole('button',{name:'Bis morgen'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'pause',zone:'Wohnen <i>',mode:'day'}])
  await living.getByRole('button',{name:'Automatik fortsetzen'}).waitFor()
  assert.match(await living.locator('.state').first().innerText(),/Automatik pausiert · Pause bis .*\d\d:\d\d/)
  assert.ok(await living.locator('details').evaluate(n=>n.open),'the open list stays open')
  await living.getByRole('button',{name:'Automatik fortsetzen'}).click()
  assert.deepEqual(await calls(),[{type:'light_captain/household_run',action:'resume',zone:'Wohnen <i>'}])
  // A refused command is said, not hidden
  await page.evaluate(()=>{window.fail=true})
  await card('Flur').getByRole('switch').click()
  assert.ok((await page.getByRole('status').innerText()).includes('Das hat nicht geklappt.'))
  // Sizes
  for(const [width,height] of [[320,640],[390,800],[800,1280],[1280,800]]){
    await page.setViewportSize({width,height})
    assert.deepEqual(await page.evaluate(()=>{const r=panel.root.querySelector('light-captain-household').root;return [document.documentElement.scrollWidth-innerWidth,[...r.querySelectorAll('article')].filter(n=>n.scrollWidth>n.clientWidth+1).length,
      [...r.querySelectorAll('button,summary,input')].filter(n=>n.offsetParent&&n.getBoundingClientRect().height<43).length]}),[0,0,0],'width '+width)
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/household-'+width+'.png'})
  }
  if(process.env.SHOTS){await page.evaluate(()=>panel.appearance('light'));await page.screenshot({path:process.env.SHOTS+'/household-light.png'})}
  // Not released, empty, English
  await open({is_admin:false})
  await card('Flur').waitFor()
  await page.evaluate(()=>{window.denied=true;return panel.house.load()})
  assert.ok((await page.locator('.lone').innerText()).includes('noch nicht freigegeben'))
  await open({is_admin:false},'en')
  await page.getByRole('button',{name:'Pause automation'}).first().waitFor()
  await page.evaluate(()=>{data={version:1,enabled:true,zones:[],scenes:[],actions:[]};return panel.house.load()})
  assert.ok((await page.locator('.lone').innerText()).includes('No lighting zone yet'))
  // The administrator keeps the full panel, decides about the release and may look at the page
  // The overview has loaded the shared house mode file before. Both files must keep their own place.
  await open({is_admin:true})
  await page.locator('captain-house-v1').waitFor({state:'attached'})
  await page.locator('[data-tab="9"]').first().click()
  await calls()
  await page.getByRole('button',{name:'Für den Haushalt freigeben'}).click()
  await page.getByRole('button',{name:'Freigegeben · zurücknehmen'}).waitFor()
  assert.deepEqual((await calls()).filter(c=>c.type!=='light_captain/room_values'),[{type:'light_captain/household_release',enabled:true}])
  await page.getByRole('button',{name:'Freigegeben · zurücknehmen'}).waitFor()
  await page.getByRole('button',{name:'Seite ansehen'}).click()
  await card('Flur').waitFor()
  await page.getByRole('button',{name:'Einstellungen'}).click()
  await page.getByRole('button',{name:'Seite ansehen'}).waitFor()
  await page.locator('[data-tab="0"]').first().click()
  await page.locator('captain-house-v1').waitFor({state:'attached'})
  assert.deepEqual(errors,[])
  console.log('household page ok')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
