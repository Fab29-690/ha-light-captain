// Built-in room pictures: detection by name, choice, own photo, assistant. Synthetic household, no real Home Assistant.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs')
const folder='custom_components/light_captain/rooms/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:+process.env.DSF||1})
  page.setDefaultTimeout(4000)
  const errors=[],asked=new Set()
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),name=url.pathname.match(/^\/light_captain\/rooms\/([a-z]+\.webp)$/)?.[1]
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<style>html,body{margin:0;height:100%}</style><light-captain-panel></light-captain-panel>'})
    if(name){asked.add(name);return fs.existsSync(folder+name)?r.fulfill({contentType:'image/webp',body:fs.readFileSync(folder+name)}):r.fulfill({status:404})}
    if(url.pathname.startsWith('/api/image/serve/')||url.pathname==='/local/own.jpg')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#47705f"/><circle cx="400" cy="225" r="120" fill="#f0c987"/></svg>'})
    return r.fulfill({status:404})
  })
  await page.goto('http://panel.test/')
  await page.addScriptTag({path:'custom_components/light_captain/panel.js'})
  await page.evaluate(()=>{
    const rooms=[['living','Wohnzimmer'],['kitchen','Küche'],['bath','Badezimmer'],['bed','Schlafzimmer'],['kids','Kinderzimmer'],['hall','Flur'],['store','Abstellraum'],['wc','Gäste-WC'],['x','Zimmer <b>7</b>'],['pic','Atelier','/local/own.jpg']]
    const states={},entities={},areas={}
    rooms.forEach(([id,name,picture],i)=>{
      areas[id]={area_id:id,name,picture:picture||null}
      for(const k of ['a','b']){const e='light.'+id+'_'+k;states[e]={state:i%2||k==='b'?'off':'on',attributes:{friendly_name:name+' '+k.toUpperCase(),brightness:170,supported_color_modes:['color_temp'],min_color_temp_kelvin:2200,max_color_temp_kelvin:6500}};entities[e]={entity_id:e,area_id:id}}
    })
    states['light.loose']={state:'off',attributes:{friendly_name:'Lose Leuchte',supported_color_modes:['onoff']}}
    window.data={zones:[],revision:'r1',setup:{state:'later',zones:[]},captains:[],roomImages:{},overview:null,status:[],details:[]}
    window.calls=[]
    const p=window.panel=document.querySelector('light-captain-panel')
    p.hass={states,entities,areas,devices:{},floors:{},themes:{darkMode:true},callService:async(...a)=>calls.push(a),
      fetchWithAuth:async(path,o)=>{calls.push([path,o.body.get('file').type]);return {ok:true,json:async()=>({id:'synthetic_image'})}},
      callWS:async m=>{
        if(m.type==='light_captain/get')return structuredClone(data)
        if(m.type==='light_captain/room_values')return {}
        calls.push(structuredClone(m))
        if(m.type==='light_captain/room_image'){
          if(window.fail){window.fail=false;throw Object.assign(Error('x'),{code:'conflict'})}
          if(m.image)data.roomImages[m.area_id]=m.image;else delete data.roomImages[m.area_id]
          return structuredClone(data.roomImages)
        }
        return true
      }}
  })
  const loc=s=>page.locator(s).first(),click=s=>loc(s).click(),calls=()=>page.evaluate(()=>window.calls.splice(0))
  const src=s=>loc(s).getAttribute('src'),kind=async s=>(await src(s)).match(/rooms\/(\w+)\.webp/)?.[1]
  const fits=async name=>assert.deepEqual(await page.evaluate(()=>[panel.scrollWidth-panel.clientWidth,...[...panel.root.querySelectorAll('article,.roomTile,.pickCell,.setupRoom,dialog,.stock button')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+n.textContent.trim().slice(0,30))]),[0],name)
  const shots=async(name,tall)=>{
    for(const [width,theme] of [[320,'dark'],[390,'light'],[1024,'dark'],[1440,'light'],[1440,'dark']]){
      await page.setViewportSize({width,height:900})
      await page.evaluate(t=>panel.appearance(t),theme);await fits(name+' '+width)
      if(process.env.PICTURE_SHOTS&&width!==320&&width!==1024){
        if(tall)await page.setViewportSize({width,height:Math.min(2400,await page.evaluate(()=>panel.scrollHeight))})
        await page.waitForTimeout(150);await page.screenshot({path:process.env.PICTURE_SHOTS+'/'+name+'-'+width+'-'+theme+'.png'})
      }
    }
    await page.setViewportSize({width:1440,height:1000})
  }

  // Detection by room name in German and English, with the icon of the area as a second hint
  await loc('.roomTile').waitFor()
  const table={Wohnzimmer:'living','Living Room':'living',Wohnküche:'kitchen',Kueche:'kitchen',Kitchen:'kitchen',Esszimmer:'dining',Speisezimmer:'dining',Speisekammer:'storage',
    Schlafzimmer:'bedroom','Master Bedroom':'bedroom',Gästezimmer:'bedroom',Kinderzimmer:'kids',Kinderbad:'bath','Bad OG':'bath',Badezimmer:'bath','Gäste-WC':'toilet',Gästebad:'bath',
    Flur:'hall',Hausflur:'hall',Kellerflur:'hall',Treppenhaus:'hall',Hallway:'hall',Abstellraum:'storage',Keller:'storage',Büro:'office',Arbeitszimmer:'office',Waschküche:'laundry',HWR:'laundry',
    Terrasse:'outdoor',Balkon:'outdoor',Wintergarten:'living',Garage:'garage','Raum 5':'neutral','':'neutral'}
  assert.deepEqual(await page.evaluate(names=>Object.fromEntries(names.map(n=>[n,stockKind({name:n})])),Object.keys(table)),table)
  assert.deepEqual(await page.evaluate(()=>[stockKind({name:'Lea',icon:'mdi:teddy-bear'}),stockKind({name:'EG 1',aliases:['Küche']}),stockKind(null)]),['kids','kitchen','neutral'])

  // Overview: every room has a picture, an area picture from Home Assistant wins
  const tiles=await page.locator('.roomTile .roomPhoto').evaluateAll(l=>Promise.all(l.map(async n=>{n.loading='eager';await n.decode();return [n.closest('[data-tile]').dataset.tile,n.getAttribute('src').replace(/^.*rooms\/|\.webp.*$/g,'')]})))
  assert.deepEqual(Object.fromEntries(tiles),{living:'living',kitchen:'kitchen',bath:'bath',bed:'bedroom',kids:'kids',hall:'hall',store:'storage',wc:'toilet',x:'neutral',pic:'/local/own.jpg'})
  await shots('1-overview',true)

  // Editing the overview: a tap on the picture changes it without leaving the draft
  await click('[data-tab="9"]')
  await click('[data-home=edit]')
  await click('[data-home-show=hall]')
  await click('.roomTile [data-photo=x]')
  assert.equal(await page.locator('[data-stock]').count(),15)
  assert.equal(await loc('[data-stock=neutral]').getAttribute('aria-pressed'),'true')
  await shots('2-dialog')
  await click('[data-stock=office]')
  assert.equal(await kind('.photoPreview img'),'office')
  assert.deepEqual(await calls(),[])
  await page.evaluate(()=>{window.fail=true})
  await click('#photoSave')
  await page.getByText('Bild wurde geändert').waitFor()
  await calls()
  await click('#photoSave')
  await loc('dialog').waitFor({state:'detached'})
  assert.deepEqual(await calls(),[{type:'light_captain/room_image',area_id:'x',previous:null,image:{image:'std:office',x:50,y:50,zoom:100,shade:0,overlay:12}}])
  assert.deepEqual(await page.evaluate(()=>[panel.editing,panel.homeEdit.hidden,panel.root.activeElement.dataset.photo]),[true,['hall'],'x'])
  assert.equal(await kind('.roomTile[data-key=x] .roomPhoto'),'office')
  await click('.roomTile [data-photo=pic]')
  assert.match(await loc('#photoSource option').textContent(),/Bereichsbild/)
  assert.equal(await page.locator('[data-stock][aria-pressed=true]').count(),0)
  await click('#photoCancel')
  assert.equal(await page.evaluate(()=>panel.editing),true)
  await shots('3-edit',true)
  page.once('dialog',d=>d.accept())
  await click('[data-home=cancel]')

  // Room page: back to automatic removes the entry, no picture stays possible, stored nonsense never breaks
  await click('[data-tile=x] .tileName')
  assert.equal(await kind('.roomCover .roomPhoto'),'office')
  await click('.roomCover [data-photo]')
  assert.equal(await loc('#photoSource').inputValue(),'stock')
  assert.equal(await page.locator('#cleanup').count(),0)
  await loc('#photoSource').selectOption('')
  await click('#photoSave')
  await loc('dialog').waitFor({state:'detached'})
  assert.equal((await calls()).at(-1).image,null)
  assert.equal(await page.evaluate(()=>panel.editing),false)
  await click('.roomCover [data-photo]')
  await loc('#photoSource').selectOption('off')
  assert.equal(await page.locator('#framing').isVisible(),false)
  await click('#photoSave')
  await loc('dialog').waitFor({state:'detached'})
  assert.equal(await page.locator('.roomCover .roomPhoto').count(),0)
  assert.equal(await page.evaluate(()=>panel.imageSource('x','std:toString')),'/light_captain/rooms/neutral.webp?v=1')
  await click('[data-area-back]')
  await click('[data-tile=living] .tileName')
  await shots('4-room',true)
  await click('[data-area-back]')
  await calls()

  // Assistant: built-in picture and own photo without losing the choices
  await click('.firstZone [data-su=open]')
  await loc('.pickCell').waitFor()
  await click('[data-su="room|store"]')
  await shots('5-assistant',true)
  await click('.pickCell [data-photo=kids]')
  await page.locator('dialog #photoFile input').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')})
  const png=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
  const chooser=page.waitForEvent('filechooser')
  await click('[data-stock=new]')
  await (await chooser).setFiles({name:'my.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await page.waitForFunction(()=>!panel.root.querySelector('#photoSave').disabled)
  assert.deepEqual(await calls(),[])
  await click('#photoSave')
  await loc('dialog').waitFor({state:'detached'})
  const sent=await calls()
  assert.deepEqual([sent[0],sent[1].area_id,sent[1].image.image,sent.length],[['/api/image/upload','image/jpeg'],'kids','synthetic_image',2])
  assert.equal(await src('[data-su="room|kids"] .roomPhoto'),'/api/image/serve/synthetic_image/512x512')
  assert.deepEqual(await page.evaluate(()=>[panel.editing,panel.setup.step,panel.setup.rooms.find(r=>r.area==='store').on]),[true,1,false])
  await click('[data-su="go|2"]')
  await click('.setupHead [data-photo=kitchen]')
  await click('[data-stock=dining]')
  await click('#photoSave')
  await loc('dialog').waitFor({state:'detached'})
  assert.equal(await kind('.setupHead [data-photo=kitchen] .roomPhoto'),'dining')
  assert.equal(await page.evaluate(()=>panel.setup.step),2)
  await shots('6-behaviour')
  assert.equal(await page.locator('.pickCell b,.setupHead b').count(),0)
  assert.deepEqual([...asked].filter(n=>!fs.existsSync(folder+n)),[])
  assert.deepEqual(errors,[])
  console.log('Room pictures: detection, choice, own photo, edit mode, assistant and 4 viewports passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
