// The light for everybody in the household. Runs inside the Light Captain panel and inherits its colours.
// Lamps are switched with the services of Home Assistant, everything else asks the server, which checks the rights again.
// Household is the plain page. Guest adds scenes and automation to the overview of the panel, for users without administrator rights.
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const WORDS={
  de:{title:'Licht',automation:'Automatik in diesem Raum',none:'Alles aus',on:(n,all)=>n?(all>1?n+' von '+all+' an':'An'):'Aus',back:'Einstellungen',empty:'Noch keine Lichtzone eingerichtet. Das macht ein Administrator in Light Captain.',
    denied:'Die Lichtbedienung ist für dich noch nicht freigegeben. Ein Administrator kann das in den Einstellungen von Light Captain ändern.',
    home:'Ganzes Haus',scenes:'Szenen',lamps:'Einzelne Leuchten',level:'Helligkeit',power:'Licht',running:'läuft',stop:'beenden',locked:'Gerade gesperrt oder nicht freigegeben',
    pause:'Automatik pausieren',resume:'Automatik fortsetzen',timed:n=>n%60?n+' Minuten':n===60?'1 Stunde':n/60+' Stunden',day:'Bis morgen',manual:'Bis ich fortsetze',cancel:'Abbrechen',
    until:t=>'Pause bis '+t,failed:'Das hat nicht geklappt.',gone:'Nicht erreichbar',offline:n=>n===1?'1 Leuchte nicht erreichbar':n+' Leuchten nicht erreichbar',other:'Weitere',
    states:{ready:'Automatik bereit',on:'Automatik leuchtet',trial:'Probelauf, schaltet nicht selbst',paused:'Automatik pausiert',override:'Von Hand bedient',scene:'Szene aktiv',blocked:'Gesperrt',
      conflict:'Andere Automatik aktiv',fault:'Störung',extra_light:'Zusatzlicht aktiv',manual:'Ohne Automatik'},
    actions:{all_off:'Alles ausschalten',leave:'Haus verlassen',arrive:'Nach Hause kommen',night:'Gute Nacht',morning:'Guten Morgen',vacation:'Urlaubsmodus',guest:'Gästemodus'}},
  en:{title:'Lights',automation:'Automation in this room',none:'All off',on:(n,all)=>n?(all>1?n+' of '+all+' on':'On'):'Off',back:'Settings',empty:'No lighting zone yet. An administrator sets it up in Light Captain.',
    denied:'You cannot use the lights here yet. An administrator can change that in the settings of Light Captain.',
    home:'Whole home',scenes:'Scenes',lamps:'Single lights',level:'Brightness',power:'Light',running:'running',stop:'stop',locked:'Blocked right now or not released',
    pause:'Pause automation',resume:'Resume automation',timed:n=>n%60?n+' minutes':n===60?'1 hour':n/60+' hours',day:'Until tomorrow',manual:'Until I resume',cancel:'Cancel',
    until:t=>'Paused until '+t,failed:'That did not work.',gone:'Unavailable',offline:n=>n===1?'1 light unavailable':n+' lights unavailable',other:'Other',
    states:{ready:'Automation ready',on:'On by automation',trial:'Trial run, does not switch',paused:'Automation paused',override:'Controlled by hand',scene:'Scene active',blocked:'Blocked',
      conflict:'Other automation active',fault:'Problem',extra_light:'Extra light active',manual:'No automation'},
    actions:{all_off:'Everything off',leave:'Leave home',arrive:'Come home',night:'Good night',morning:'Good morning',vacation:'Vacation mode',guest:'Guest mode'}}}
const pauseEnd=(z,w,english)=>{
  if(!z.until||!['paused','override'].includes(z.status))return ''
  const d=new Date(z.until),far=d.toDateString()!==new Date().toDateString()
  return ' · '+w.until(d.toLocaleString(english?'en-GB':'de-DE',{...(far?{weekday:'short'}:{}),hour:'2-digit',minute:'2-digit'}))
}
const stateText=(z,reason,w,english)=>(w.states[z.status]||esc(z.status))+(pauseEnd(z,w,english)||(['blocked','fault','ready','on'].includes(z.status)&&reason?' · '+esc(reason):''))
const STYLE=`<style>
  :host{display:block;min-height:100%;color:var(--text)}*{box-sizing:border-box}
  .page{max-width:1240px;margin:0 auto;padding:14px 16px 48px}
  header{display:flex;align-items:center;gap:12px;min-height:52px;margin-bottom:10px}
  h1{margin:0;font-size:24px;line-height:1.2}header p{margin:0;color:var(--dim)}header>div{flex:1;min-width:0}
  h2{margin:26px 0 10px;font-size:15px;font-weight:600;color:var(--dim)}h3{margin:0;font-size:17px;line-height:1.25;overflow-wrap:anywhere}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:14px;align-items:start}
  article{background:var(--card);border:1px solid var(--line);border-radius:var(--radius,18px);box-shadow:var(--shadow);padding:16px;display:grid;gap:12px;min-width:0}
  article.lit{border-color:color-mix(in srgb,var(--brand) 55%,transparent)}
  .top{display:flex;gap:12px;align-items:center}.top>div{flex:1;min-width:0}
  .state{margin:3px 0 0;color:var(--dim);font-size:13px;overflow-wrap:anywhere}.state b{font-weight:500;color:var(--text)}
  .warn{margin:0;color:var(--red);font-size:13px}
  button{font:inherit;color:var(--text);background:var(--btn);border:1px solid var(--edge);border-radius:12px;min-height:44px;padding:8px 14px;cursor:pointer;touch-action:manipulation}
  button:hover:not(:disabled){background:var(--btnhover)}button:disabled{opacity:.45;cursor:default}
  button:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
  button[aria-pressed=true]{background:var(--primary);color:var(--onbrand);border-color:transparent;font-weight:600}
  .switch{position:relative;flex:none;width:64px;min-height:44px;padding:0;border:0;background:none}
  .switch:hover:not(:disabled){background:none}
  .switch i{position:absolute;inset:6px 2px;border-radius:99px;background:var(--btn);border:1px solid var(--edge)}
  .switch i:after{content:'';position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:var(--dim);transition:transform .16s}
  .switch[aria-checked=true] i{background:var(--brand);border-color:transparent}.switch[aria-checked=true] i:after{transform:translateX(28px);background:var(--onbrand)}
  .dim{display:grid;grid-template-columns:1fr 48px;gap:10px;align-items:center;color:var(--dim)}
  input[type=range]{width:100%;height:44px;margin:0;accent-color:var(--range)}.val{text-align:right}
  .row{display:flex;flex-wrap:wrap;gap:8px}.quiet{background:none}
  details{border-top:1px solid var(--line);padding-top:4px}summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--dim)}
  summary:before{content:'';width:7px;height:7px;margin:0 12px 0 3px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg)}details[open] summary:before{transform:rotate(45deg)}
  .lamp{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:center;padding:4px 0}.lamp span{overflow-wrap:anywhere}.lamp .dim{grid-column:1/-1}
  .note{position:sticky;bottom:12px;margin:14px auto 0;max-width:520px;padding:12px 16px;border-radius:12px;background:var(--field);border:1px solid var(--red);text-align:center}.note:empty{display:none}
  .lone{padding:28px 16px;text-align:center;color:var(--dim)}
  @media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>`

export class Household extends HTMLElement {
  constructor(){
    super()
    this.root=this.attachShadow({mode:'open'})
    this.open=new Set()
    this.asking=''
    this.root.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)this.act(b.dataset.do.split('|').map(decodeURIComponent),b)})
    this.root.addEventListener('input',e=>{if(e.target.type==='range'){this.held=e.target;e.target.nextElementSibling.textContent=e.target.value+' %'}})
    this.root.addEventListener('change',e=>{if(e.target.type==='range'){this.held=null;this.dim(e.target.dataset.lights.split(' '),Number(e.target.value))}})
    this.root.addEventListener('toggle',e=>{const k=e.target.dataset?.zone;if(k!=null)e.target.open?this.open.add(k):this.open.delete(k)},true)
  }
  connectedCallback(){this.timer=setInterval(()=>this.load(),10000);if(this.h)this.load()}
  disconnectedCallback(){clearInterval(this.timer);clearTimeout(this.soon);clearTimeout(this.fade)}
  set hass(value){
    const first=!this.h
    this.h=value
    if(first)this.load();else this.paint()
  }
  set narrow(value){this.slim=value;this.menu()}
  set language(value){if(value!==this.tongue){this.tongue=value;this.drawn='';if(this.data)this.draw()}}
  get w(){return WORDS[this.tongue==='en'?'en':'de']}
  menu(){const m=this.root.querySelector('ha-menu-button');if(m)Object.assign(m,{hass:this.h,narrow:this.slim})}
  async load(){
    const turn=this.turn=1+(this.turn||0)
    try{
      const data=await this.h.callWS({type:'light_captain/household',language:this.tongue==='en'?'en':'de'})
      if(turn!==this.turn)return
      this.data=data;this.denied=false
    }catch(err){
      if(turn!==this.turn)return
      if(err?.code==='unauthorized'){this.data={zones:[],scenes:[],actions:[]};this.denied=true}
      else{if(!this.data)this.data={zones:[],scenes:[],actions:[],broken:true};this.say(this.w.failed)}
    }
    this.draw()
  }
  lamp(id){
    const s=this.h.states[id],a=s?.attributes||{},modes=a.supported_color_modes||[]
    return {online:!a.restored&&['on','off'].includes(s?.state),on:s?.state==='on',dim:modes.some(m=>m!=='onoff'&&m!=='unknown'),
      level:Number.isFinite(a.brightness)?Math.max(1,Math.round(a.brightness/2.55)):null,name:a.friendly_name||id}
  }
  draw(){
    const key=JSON.stringify([this.data,this.asking,this.denied,!!this.back])
    if(key===this.drawn||this.held)return this.paint()
    this.drawn=key
    const w=this.w,focus=this.root.activeElement?.dataset?.do,act=(...a)=>`data-do="${esc(a.map(encodeURIComponent).join('|'))}"`
    const scene=(s,zone='')=>`<button ${act(s.active?'scene_stop':s.kind,zone,s.key)} aria-pressed="${!!s.active}">${esc(s.name)}${s.active?' · '+w.running+', '+w.stop:''}</button>`
    const slider=(ids,label)=>`<label class="dim"><input type="range" min="1" max="100" value="1" data-lights="${esc(ids.join(' '))}" aria-label="${esc(label)}"><span class="val">–</span></label>`
    const card=z=>{
      const ask=this.asking===z.name
      return `<article data-card="${esc(z.name)}"><div class="top"><div><h3>${esc(z.name)}</h3>
        <p class="state"><b data-count></b> · ${stateText(z,z.reason,w,this.tongue==='en')}</p></div>
        <button class="switch" role="switch" aria-checked="false" aria-label="${esc(w.power+' '+z.name)}" ${act('power',z.name)}><i></i></button></div>
        ${slider(z.lights,w.level+' '+z.name)}<p class="warn" data-offline></p>
        ${z.scenes.length?`<div class="row" role="group" aria-label="${esc(w.scenes+' '+z.name)}">${z.scenes.map(s=>scene(s,z.name)).join('')}</div>`:''}
        ${z.automation==='manual'?'':z.paused||z.status==='override'?`<div class="row"><button ${act('resume',z.name)}>${w.resume}</button></div>`:
          ask?`<div class="row" role="group" aria-label="${esc(w.pause+' '+z.name)}">${[['timed',w.timed(z.minutes)],['day',w.day],['manual',w.manual]].map(([m,t])=>`<button ${act('pause',z.name,m)}>${t}</button>`).join('')}<button class="quiet" ${act('ask','')}>${w.cancel}</button></div>`:
          `<div class="row"><button class="quiet" ${act('ask',z.name)}>${w.pause}</button></div>`}
        ${z.control?'':`<p class="state">${w.locked}</p>`}
        ${z.lights.length>1?`<details data-zone="${esc(z.name)}" ${this.open.has(z.name)?'open':''}><summary>${w.lamps} · ${z.lights.length}</summary>${z.lights.map(id=>`<div class="lamp" data-lamp="${esc(id)}"><span></span>
          <button class="switch" role="switch" aria-checked="false" aria-label="${esc(this.lamp(id).name)}" ${act('lamp',z.name,id)}><i></i></button>${slider([id],w.level+' '+this.lamp(id).name)}</div>`).join('')}</details>`:''}</article>`
    }
    const zones=this.data.zones,floors=[...new Set(zones.map(z=>z.floor||''))],level=f=>this.h.floors?.[f]?.level??99
    floors.sort((a,b)=>(!a)-(!b)||level(a)-level(b))
    this.root.innerHTML=STYLE+`<div class="page"><header><ha-menu-button></ha-menu-button><div><h1>${w.title}</h1><p data-all></p></div>${this.back?`<button ${act('back')}>${w.back}</button>`:''}</header>
      ${this.denied?`<p class="lone">${w.denied}</p>`:!zones.length&&!this.data.broken?`<p class="lone">${w.empty}</p>`:''}
      ${this.data.scenes.length||this.data.actions.length||this.data.shortcuts?.length?`<h2>${w.home}</h2><div class="row">${this.data.actions.map(k=>`<button ${act('home','',k)}>${w.actions[k]||esc(k)}</button>`).join('')}${(this.data.shortcuts||[]).map(s=>`<button ${act('shortcut','',s.id)} aria-pressed="${!!s.active}">${esc(s.name)}</button>`).join('')}${this.data.scenes.map(s=>scene(s)).join('')}</div>`:''}
      ${floors.map(f=>`${floors.length>1?`<h2>${esc(f?this.h.floors?.[f]?.name||f:w.other)}</h2>`:'<h2></h2>'}<div class="grid">${zones.filter(z=>(z.floor||'')===f).map(card).join('')}</div>`).join('')}
      <p class="note" role="status"></p></div>`
    this.menu()
    this.paint()
    if(this.message)this.root.querySelector('.note').textContent=this.message
    if(focus)[...this.root.querySelectorAll('[data-do]')].find(n=>n.dataset.do===focus)?.focus({preventScroll:true})
  }
  // Only what the lamps report. Runs with every change in Home Assistant, so it never rebuilds the page.
  paint(){
    if(!this.data||!this.drawn)return
    const w=this.w,set=(box,ids,free)=>{
      const all=ids.map(id=>this.lamp(id)),on=all.filter(l=>l.on),toggle=box.querySelector('.switch'),range=box.querySelector('input[type=range]')
      const dims=all.filter(l=>l.dim&&l.online),lit=on.filter(l=>l.dim&&l.level!=null)
      toggle.setAttribute('aria-checked',String(!!on.length))
      toggle.disabled=!free||!all.some(l=>l.online)
      range.parentNode.hidden=!all.some(l=>l.dim)
      range.parentNode.style.display=range.parentNode.hidden?'none':''
      range.disabled=!free||!dims.length
      if(range!==this.held){
        const value=lit.length?Math.round(lit.reduce((n,l)=>n+l.level,0)/lit.length):null
        range.value=value??1
        range.nextElementSibling.textContent=value==null?'–':value+' %'
      }
      return [on.length,all]
    }
    let lit=0,total=0
    for(const z of this.data.zones){
      const box=[...this.root.querySelectorAll('[data-card]')].find(n=>n.dataset.card===z.name)
      if(!box)continue
      const [on,all]=set(box,z.lights,z.control),gone=all.filter(l=>!l.online).length
      lit+=on;total+=all.length
      box.classList.toggle('lit',on>0)
      box.querySelector('[data-count]').textContent=w.on(on,all.length)
      const note=box.querySelector('[data-offline]')
      note.textContent=gone?w.offline(gone):'';note.hidden=!gone
      for(const b of box.querySelectorAll('.row button'))b.disabled=!z.control
      for(const row of box.querySelectorAll('[data-lamp]')){
        const l=this.lamp(row.dataset.lamp)
        set(row,[row.dataset.lamp],z.control)
        row.querySelector('span').textContent=l.name+(l.online?'':' · '+w.gone)
      }
    }
    this.root.querySelector('[data-all]').textContent=total?lit?w.on(lit,total):w.none:''
  }
  say(text){
    this.message=text
    const note=this.root.querySelector('.note')
    if(note)note.textContent=text
    clearTimeout(this.fade)
    if(text)this.fade=setTimeout(()=>this.say(''),6000)
  }
  async dim(ids,level){
    const ready=ids.filter(id=>{const l=this.lamp(id);return l.online&&l.dim}),lit=ready.filter(id=>this.lamp(id).on)
    await this.service('turn_on',lit.length?lit:ready,{brightness_pct:level})
  }
  async service(name,ids,data={}){
    if(!ids.length)return
    try{await this.h.callService('light',name,{entity_id:ids,...data})}
    catch(err){this.say(this.w.failed+' '+(err?.message||''))}
    this.later()
  }
  later(){clearTimeout(this.soon);this.soon=setTimeout(()=>this.load(),700)}
  async act([kind,zone='',key='']){
    if(kind==='back')return this.back()
    if(kind==='ask'){this.asking=zone;return this.draw()}
    const z=this.data.zones.find(z=>z.name===zone)
    if(kind==='power'||kind==='lamp'){
      const ids=(kind==='lamp'?[key]:z.lights).filter(id=>this.lamp(id).online),on=ids.filter(id=>this.lamp(id).on)
      return this.service(on.length?'turn_off':'turn_on',on.length?on:ids)
    }
    this.asking=''
    try{
      await this.h.callWS({type:'light_captain/household_run',action:kind,...(zone?{zone}:{}),...(kind==='pause'?{mode:key}:key?{key}:{})})
      this.say('')
    }catch(err){this.say(this.w.failed+' '+(err?.message||''))}
    this.load()
    this.later()
  }
}
if(!customElements.get('light-captain-household'))customElements.define('light-captain-household',Household)

const GLYPHS={all_off:'lightbulb-off-outline',leave:'arrow-left',arrive:'home-lightbulb-outline',night:'eye-off-outline',morning:'white-balance-sunny',vacation:'weather-sunset',guest:'account-group'}
/** Stands in for the scenes and settings part of the panel. It only knows what the server releases, so nothing here leads to a setting. */
export class Guest{
  constructor(panel,icon){this.p=panel;this.icon=icon;this.at={};this.asking=''}
  get w(){return WORDS[this.p.language==='en'?'en':'de']}
  get shared(){return this.p.data?.shared||{scenes:[],actions:[]}}
  get css(){return '.guestZone{display:grid;gap:8px;padding:12px 0;border-top:1px solid var(--line)}.guestZone:first-of-type{border-top:0}.guestZone .chips .pill{min-height:42px}.guestHouse{margin-top:var(--gap)}'}
  sub(){return ''}
  bar(){return ''}
  page(){return ''}
  attach(){}
  owns(){return false}
  still(){return false}
  do(...parts){return `data-st="${esc(parts.map(encodeURIComponent).join('|'))}"`}
  sceneButton(s,extra=''){
    return `<button ${extra} ${this.do(s.active?'scene_stop':'scene',s.id)} aria-pressed="${!!s.active}">${this.p.sceneDots(s.items)}<span>${esc(s.name)}</span></button>`
  }
  sceneChips(area){
    return this.shared.scenes.filter(s=>s.area===area).sort((a,b)=>b.favorite-a.favorite).map(s=>`<span class="sceneChip">${this.sceneButton(s)}</span>`).join('')
  }
  favorites(){
    const list=this.shared.scenes.filter(s=>s.favorite)
    return list.length?`<div class="chips">${list.map(s=>this.sceneButton(s,'class="pill"')).join('')}</div>`:''
  }
  // Scenes without a room belong to the whole home.
  get quick(){return this.shared.quick||{order:[],hidden:[]}}
  quickItems(){
    return [...this.shared.scenes.filter(s=>!s.area).map(s=>({key:'scene:'+s.id,html:this.sceneButton(s)})),
      ...this.shared.actions.map(k=>({key:'home:'+k,label:this.w.actions[k]||esc(k),icon:GLYPHS[k]||'play-outline',attrs:this.do('home',k)})),
      ...(this.shared.shortcuts||[]).map(s=>({key:'own:'+s.id,label:esc(s.name),icon:s.icon,attrs:this.do('shortcut',s.id),active:s.active}))]
  }
  roomPart(){return ''}
  /** For an overview without quick actions, so that released scenes and actions stay within reach. */
  house(){
    const buttons=this.p.quickButtons(this.quickItems())
    return buttons?`<article class="guestHouse"><h2>${this.w.home}</h2><div class="quick">${buttons}</div></article>`:''
  }
  /** What the automation of a room does right now, and how to pause it. */
  automation(room){
    const w=this.w,{zones,details,status}=this.p.data
    if(!room.zones.length)return ''
    return `<article><h2>${w.automation}</h2>${room.zones.map(i=>{
      const z=zones[i],d=details[i],pill=(text,...parts)=>`<button class="pill" ${this.do(...parts)} ${d.control?'':'disabled'}>${text}</button>`
      const buttons=d.automation==='manual'?'':d.paused||d.status==='override'?pill(w.resume,'resume',z.name):
        this.asking===z.name?[['timed',w.timed(d.minutes)],['day',w.day],['manual',w.manual]].map(([mode,text])=>pill(text,'pause',z.name,mode)).join('')+pill(w.cancel,'ask',''):pill(w.pause,'ask',z.name)
      return `<div class="guestZone"><span><strong>${esc(z.name)}</strong><br><small>${stateText(d,status[i],w,this.p.language==='en')}</small></span>
        ${buttons?`<div class="chips" role="group" aria-label="${esc(z.name)}">${buttons}</div>`:''}${d.control?'':`<small>${w.locked}</small>`}</div>`
    }).join('')}</article>`
  }
  async run(message){
    try{await this.p.h.callWS({type:'light_captain/household_run',...message})}
    finally{await this.p.load()}
  }
  preset(zone,key){return this.run({action:'preset',zone,key})}
  async action(text){
    const [kind,a='',b='']=text.split('|').map(decodeURIComponent)
    if(kind==='ask'){this.asking=a;this.p.draw();return}
    this.asking=''
    if(kind==='pause')return this.run({action:kind,zone:a,mode:b})
    if(kind==='resume')return this.run({action:kind,zone:a})
    if(kind==='home'&&!confirm((this.w.actions[a]||a)+'?'))return
    return this.run({action:kind,key:a})
  }
}
