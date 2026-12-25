// Moves a zone from existing automations to Light Captain and back. Nothing is switched before the last button.
// The server switches the automations, checks the result and keeps the record for the way back.
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const WORDS={
  de:{title:'Umstieg auf Light Captain',take:'Auf Light Captain umstellen',again:'Erneut umstellen',back:'Zurück zur alten Automation',
    trial:'Der Probelauf schaltet nichts. Soll Light Captain hier übernehmen, werden deine alten Automationen dabei ausgeschaltet. Du kannst jederzeit zurück.',
    manual:'Hier schaltet Light Captain noch nicht selbst. Beim Umstellen werden deine alten Automationen ausgeschaltet. Du kannst jederzeit zurück.',
    since:t=>'Light Captain steuert seit '+t+'.',off:n=>n===1?'Dafür ausgeschaltet:':'Dafür ausgeschaltet ('+n+'):',none:'Es wurde keine Automation ausgeschaltet.',
    waits:'Light Captain wartet, denn hier ist noch eine Automation eingeschaltet:',idle:'Die alte Automation ist aus, und Light Captain schaltet hier gerade nicht selbst. Das Licht geht also nicht automatisch an.',
    left:'Diese Zone gibt es nicht mehr, ihre alten Automationen sind aber noch aus:',restore:'Alte Automationen wieder einschalten',
    scan:'Suche nach Automationen, die diese Leuchten schalten …',which:'Diese Automationen ausschalten',whichNote:'Angehakte werden ausgeschaltet, nicht gelöscht. Nicht angehakte laufen neben Light Captain weiter.',
    found:'Keine eingeschaltete Automation gefunden, die diese Leuchten schaltet.',only:'schaltet nur aus',isOff:'ist bereits aus',gone:'nicht verfügbar, wird nicht mehr beachtet',
    more:'macht noch mehr als Licht: ',blueprint:'aus einer Vorlage, der genaue Ablauf ist hier nicht sichtbar',other:'schaltet auch: ',many:n=>n+' weitere Zonen',
    zones:'Diese Zonen gleich mit umstellen',zonesNote:'Sie hängen an denselben Automationen. Ohne Haken schaltet dort danach nichts mehr automatisch.',unready:n=>'Ohne Bewegungsmelder oder Zeitprogramm in Light Captain. Dort schaltet danach nichts mehr automatisch: '+n,
    result:'Das ändert sich',before:'Bisher',after:'Danach schaltet Light Captain so:',added:n=>n===1?'Dazu kommt 1 eigene Regel dieser Zone.':'Dazu kommen '+n+' eigene Regeln dieser Zone.',look:'So schaltet Light Captain danach',fresh:'Neu: Das Licht geht hier künftig auch von selbst an. Bisher haben die gefundenen Automationen es nur ausgeschaltet.',
    does:(name,off)=>`„${name}“ schaltet dieses Licht${off?' nur aus':''}`,listed:name=>`„${name}“ ist in dieser Zone als blockierende Automation eingetragen`,nothing:'Es wurde keine Automation gefunden, die dieses Licht schaltet.',stays:'läuft weiter',
    way:{light:()=>'',group:n=>`, über die Gruppe „${n}“`,scene:n=>`, über die Szene „${n}“`,area:n=>`, weil sie den ganzen Bereich „${n}“ schaltet`,floor:n=>`, weil sie die ganze Etage „${n}“ schaltet`,label:()=>', über ein Label',all:()=>', weil sie alle Leuchten schaltet'},
    failed:n=>n===1?'Eine Automation ließ sich nicht lesen. Sieh sie dir vor dem Umstellen an.':n+' Automationen ließen sich nicht lesen. Sieh sie dir vor dem Umstellen an.',
    hidden:'Node-RED, Skripte und Regeln in der Hue Bridge oder in Hersteller-Apps erkennt die Suche nicht.',
    go:n=>n>1?n+' Zonen umstellen':'Umstellen',cancel:'Abbrechen',working:'Wird umgestellt …',
    backTitle:'Zurück zur alten Automation',backOn:'Diese Automationen werden wieder eingeschaltet:',backNone:'Es muss keine Automation eingeschaltet werden.',backZones:'Diese Zonen gehen gemeinsam zurück, weil sie an denselben Automationen hängen:',
    backNote:'Light Captain schaltet dort dann nicht mehr selbst und läuft im Probelauf weiter, sofern vorher einer lief. Licht, das gerade an ist, bleibt an.',backLeft:'Zone nicht mehr vorhanden',missing:'gibt es nicht mehr',
    lost:n=>'Diese Automationen gibt es nicht mehr und konnten nicht eingeschaltet werden: '+n,close:'Schließen',stale:'Die Zonen wurden inzwischen geändert. Bitte schließen und noch einmal öffnen.'},
  en:{title:'Move to Light Captain',take:'Move to Light Captain',again:'Move again',back:'Back to the old automation',
    trial:'The trial switches nothing. If Light Captain is to take over here, your old automations are turned off with it. You can go back at any time.',
    manual:'Light Captain does not switch here by itself yet. Moving turns off your old automations. You can go back at any time.',
    since:t=>'Light Captain has been in control since '+t+'.',off:n=>n===1?'Turned off for this:':'Turned off for this ('+n+'):',none:'No automation was turned off.',
    waits:'Light Captain is waiting, because an automation is still turned on here:',idle:'The old automation is off and Light Captain does not switch here by itself right now. So the light does not turn on automatically.',
    left:'This zone no longer exists, but its old automations are still off:',restore:'Turn the old automations back on',
    scan:'Looking for automations that switch these lights …',which:'Turn off these automations',whichNote:'Checked ones are turned off, not deleted. Unchecked ones keep running beside Light Captain.',
    found:'No active automation found that switches these lights.',only:'only turns off',isOff:'is already off',gone:'not available, will be ignored from now on',
    more:'does more than lighting: ',blueprint:'from a blueprint, its exact steps are not visible here',other:'also switches: ',many:n=>n+' more zones',
    zones:'Move these zones as well',zonesNote:'They depend on the same automations. Without a check mark nothing switches there automatically afterwards.',unready:n=>'Without a motion sensor or schedule in Light Captain. Nothing switches there automatically afterwards: '+n,
    result:'What changes',before:'So far',after:'Afterwards Light Captain switches like this:',added:n=>n===1?'1 additional rule of this zone applies as well.':n+' additional rules of this zone apply as well.',look:'How Light Captain switches afterwards',fresh:'New: from now on the light also turns on here by itself. So far the automations found only turned it off.',
    does:(name,off)=>`“${name}” ${off?'only turns this light off':'switches this light'}`,listed:name=>`“${name}” is entered in this zone as a blocking automation`,nothing:'No automation was found that switches this light.',stays:'keeps running',
    way:{light:()=>'',group:n=>`, through the group “${n}”`,scene:n=>`, through the scene “${n}”`,area:n=>`, because it switches the whole area “${n}”`,floor:n=>`, because it switches the whole floor “${n}”`,label:()=>', through a label',all:()=>', because it switches all lights'},
    failed:n=>n===1?'One automation could not be read. Have a look at it before you move.':n+' automations could not be read. Have a look at them before you move.',
    hidden:'Node-RED, scripts and rules inside the Hue Bridge or manufacturer apps are not detected.',
    go:n=>n>1?'Move '+n+' zones':'Move',cancel:'Cancel',working:'Moving …',
    backTitle:'Back to the old automation',backOn:'These automations are turned back on:',backNone:'No automation has to be turned on.',backZones:'These zones go back together, because they depend on the same automations:',
    backNote:'Light Captain then no longer switches there by itself and continues its trial if there was one before. Lights that are on stay on.',backLeft:'Zone no longer exists',missing:'no longer exists',
    lost:n=>'These automations no longer exist and could not be turned on: '+n,close:'Close',stale:'The zones were changed in the meantime. Please close and open this again.'}}

export class Handover {
  constructor(panel,icon){this.p=panel;this.icon=icon}
  get w(){return WORDS[this.p.language==='en'?'en':'de']}
  get view(){return this.p.data.handover||{zones:[],left:[]}}
  names(ids){return ids.map(id=>this.p.name(id)).join(', ')}
  date(at){
    const day=new Date(at)
    return isNaN(day)?'–':day.toLocaleString(this.p.language==='en'?'en':'de',{dateStyle:'medium',timeStyle:'short'})
  }
  strip(i){
    const w=this.w,row=this.view.zones[i],z=this.p.data.zones[i]
    if(!row)return ''
    const on=z.auto?this.p.data.details?.[i]?.conflicts||[]:[],record=row.record
    const take=(label,main=true)=>row.ready?`<button class="${main?'active':''}" data-handover="take|${i}">${label}</button>`:''
    const back=record?`<button data-handover="back|${esc(record&&row.key)}">${w.back}</button>`:''
    const box=(text,buttons,warn)=>`<div class="handover${warn?' warn':''}"><strong>${w.title}</strong>${text}<div>${buttons}</div></div>`
    if(on.length)return box(`<p>${w.waits} ${this.names(on)}</p>`,take(record?w.again:w.take)+back,true)
    if(record&&!z.auto)return box(`<p>${w.idle}</p>`,take(w.again)+back,true)
    if(record)return box(`<p>${esc(w.since(this.date(record.at)))} ${record.automations.length?w.off(record.automations.length)+' '+this.names(record.automations):w.none}</p>`,back)
    return !z.auto&&row.ready?box(`<p>${z.trial?w.trial:w.manual}</p>`,take(w.take)):''
  }
  left(){
    const w=this.w
    return this.view.left.map(({key,record})=>`<div class="handover warn"><strong>${esc(record.name)}</strong><p>${w.left} ${this.names(record.automations)}</p>
      <button data-handover="back|${esc(key)}">${w.restore}</button></div>`).join('')
  }
  act(value){
    const at=value.indexOf('|')
    return value.slice(0,at)==='take'?this.take(+value.slice(at+1)):this.back(value.slice(at+1))
  }
  dialog(title){
    const box=document.createElement('dialog'),p=this.p
    box.className='handoverDialog';box.setAttribute('aria-labelledby','handoverTitle')
    box.innerHTML=`<h2 id="handoverTitle">${title}</h2><div class="body"></div><p role="alert"></p><div class="ends"></div>`
    box.saving=false
    box.oncancel=e=>{if(box.saving)e.preventDefault()}
    p.editing=true
    box.onclose=()=>{box.remove();p.editing=false;p.load()}
    box.addEventListener('click',e=>{if(e.target.closest('[data-close]')&&!box.saving)box.close()})
    p.root.append(box);box.showModal()
    return box
  }
  async send(box,message){
    // The buttons stay locked until the server has answered, so that nothing is sent twice.
    const w=this.w,buttons=[...box.querySelectorAll('button,input')],state=buttons.map(b=>b.disabled),alert=box.querySelector('[role=alert]')
    box.saving=true;alert.textContent='';buttons.forEach(b=>{b.disabled=true})
    const main=box.querySelector('.ends .active'),label=main.textContent
    main.textContent=w.working
    try{return {result:await this.p.h.callWS({...message,revision:this.p.data.revision})}}
    catch(err){
      main.textContent=label;buttons.forEach((b,n)=>{b.disabled=state[n]})
      alert.textContent=err.code==='stale'?w.stale:err.message||String(err)
      alert.scrollIntoView({block:'nearest'})
      return null
    }finally{box.saving=false}
  }
  async take(index){
    const w=this.w,p=this.p,{zones}=p.data,view=this.view.zones,box=this.dialog(w.take+' · '+esc(zones[index].name))
    const body=box.querySelector('.body'),ends=box.querySelector('.ends')
    body.innerHTML=`<p role="status">${w.scan}</p>`;ends.innerHTML=`<button data-close>${w.cancel}</button>`
    const states=p.h.states,known=[...view,...this.view.left].flatMap(r=>r.record?.automations||[])
    const scan=await p.scanAutomations(known)
    if(!box.open)return
    // Per zone everything that switches its lamps, and what the zone already waits for.
    const touch=zones.map(z=>new Map([...z.guard.map(id=>[id,{off:false,guard:true}]),...p.automationsFor(scan.list,z.lights).map(a=>[a.id,{off:a.off,way:a.way,found:true,guard:z.guard.includes(a.id)}])]))
    const looked=new Set(),picked=new Map(),chosen=new Map([[index,true]]),usable=id=>['on','off'].includes(states[id]?.state)
    const work=()=>{
      // Another zone can bring its own automations, and those again other zones.
      for(;;){
        const rows=new Set([...chosen].filter(([,on])=>on).flatMap(([i])=>[...touch[i].keys()])),before=picked.size+chosen.size
        for(const id of rows)if(!picked.has(id)){
          const uses=touch.map(t=>t.get(id)).filter(Boolean)
          // An "everything off" automation does no harm and stays on, unless the zone waits for it.
          picked.set(id,usable(id)&&(uses.some(u=>u.guard)||!uses.every(u=>u.off)))
        }
        const near=new Set(touch.flatMap((t,i)=>i!==index&&[...rows].some(id=>picked.get(id)&&states[id]?.state==='on'&&t.has(id))?[i]:[]))
        for(const i of near)if(!chosen.has(i)&&!zones[i].auto)chosen.set(i,view[i].ready)
        if(picked.size+chosen.size===before)return {rows:[...rows],near:[...near]}
      }
    }
    const draw=()=>{
      const {rows,near}=work(),free=near.filter(i=>!zones[i].auto),able=free.filter(i=>view[i].ready),unable=free.filter(i=>!view[i].ready)
      for(const i of chosen.keys())if(i!==index&&!near.includes(i))chosen.delete(i)
      const label=id=>{
        const s=scan.list.find(a=>a.id===id),uses=touch.map(t=>t.get(id)).filter(Boolean)
        const others=touch.flatMap((t,i)=>i!==index&&t.get(id)?.found?[zones[i].name]:[])
        const notes=[!usable(id)?w.gone:states[id].state==='off'?w.isOff:'',s&&uses.every(u=>u.off)?w.only:'',s?.others?.length?w.more+s.others.join(', '):'',s?.blueprint?w.blueprint:'',others.length?w.other+(others.length>3?w.many(others.length):others.join(', ')):''].filter(Boolean)
        const fixed=!usable(id)||states[id].state==='off'
        return `<label><input type="checkbox" data-automation="${esc(id)}" ${picked.get(id)?'checked':''} ${fixed?'disabled':''}><span>${p.name(id)}${notes.length?`<small>${notes.map(esc).join(' · ')}</small>`:''}</span></label>`
      }
      const wayName=({kind,id})=>esc(kind==='area'?p.h.areas?.[id]?.name||id:kind==='floor'?p.h.floors?.[id]?.name||id:'')||p.name(id)
      // Per zone: what switched it so far, and what Light Captain does there afterwards.
      const change=i=>{
        const known=[...touch[i]].filter(([id])=>usable(id)&&states[id].state==='on'),found=known.filter(([,u])=>u.found)
        const before=known.map(([id,u])=>`<li>${u.found?w.does(p.name(id),u.off)+(u.way?w.way[u.way.kind](wayName(u.way)):''):w.listed(p.name(id))}${picked.get(id)?'':' · '+w.stays}</li>`)
        const fresh=found.length&&found.every(([,u])=>u.off)&&!found.some(([id])=>scan.list.find(a=>a.id===id)?.blueprint)
        const rules=(zones[i].rules||[]).filter(r=>!r.disabled).length,note=fresh?`<p class="fresh">${w.fresh}</p>`:''
        const old=before.length?`<p>${w.before}:</p><ul>${before.join('')}</ul>`:`<p>${w.nothing}</p>`,next=p.baseWords(zones[i])+(rules?`<p>${w.added(rules)}</p>`:'')
        return i===index?`<div class="change first">${old}${note}<p>${w.after}</p>${next}</div>`:`<div class="change">${old}${note}<details data-look="${i}" ${looked.has(i)?'open':''}><summary>${w.look}</summary>${next}</details></div>`
      }
      const n=1+able.filter(i=>chosen.get(i)).length
      body.innerHTML=`<h3>${w.result}</h3>${change(index)}
        ${rows.length?`<h3>${w.which}</h3><small>${w.whichNote}</small>${rows.map(label).join('')}`:`<p>${w.found}</p>`}
        ${able.length?`<h3>${w.zones}</h3><small>${w.zonesNote}</small>${able.map(i=>`<label><input type="checkbox" data-zone="${i}" ${chosen.get(i)?'checked':''}><span>${esc(zones[i].name)}</span></label>${change(i)}`).join('')}`:''}
        ${unable.length?`<p>${w.unready(unable.map(i=>esc(zones[i].name)).join(', '))}</p>`:''}
        ${scan.failed?`<p>${w.failed(scan.failed)}</p>`:''}<p><small>${w.hidden}</small></p>`
      ends.innerHTML=`<button class="active" data-go>${w.go(n)}</button><button data-close>${w.cancel}</button>`
    }
    box.addEventListener('toggle',e=>{const i=e.target.dataset?.look;if(i)e.target.open?looked.add(+i):looked.delete(+i)},true)
    box.addEventListener('change',e=>{
      const {automation,zone}=e.target.dataset
      if(automation)picked.set(automation,e.target.checked)
      if(zone)chosen.set(+zone,e.target.checked)
      const top=box.scrollTop
      draw();box.scrollTop=top
      box.querySelector(automation?`[data-automation="${CSS.escape(automation)}"]`:`[data-zone="${zone}"]`)?.focus({preventScroll:true})
    })
    box.addEventListener('click',async e=>{
      if(!e.target.closest('[data-go]')||box.saving)return
      const rows=[...chosen].filter(([,on])=>on).map(([i])=>{
        const ids=[...touch[i].keys()]
        return {name:zones[i].name,off:ids.filter(id=>picked.get(id)),keep:zones[i].guard.filter(id=>!picked.get(id))}
      })
      if(await this.send(box,{type:'light_captain/handover_take',zones:rows}))box.close()
    })
    draw()
    box.querySelector('[data-go]').focus({preventScroll:true})
  }
  async back(key){
    const w=this.w,p=this.p,stored=new Map([...this.view.zones.flatMap((r,i)=>r.record?[[r.key,{...r.record,name:p.data.zones[i].name}]]:[]),...this.view.left.map(r=>[r.key,{...r.record,left:true}])])
    if(!stored.has(key))return
    const keys=new Set([key])
    for(let n=0;n!==keys.size;){
      n=keys.size
      const ids=new Set([...keys].flatMap(k=>stored.get(k).automations))
      for(const [k,r] of stored)if(r.automations.some(a=>ids.has(a)))keys.add(k)
    }
    const rows=[...keys].map(k=>stored.get(k)),ids=[...new Set(rows.flatMap(r=>r.automations))].sort(),box=this.dialog(w.backTitle+' · '+esc(stored.get(key).name))
    box.querySelector('.body').innerHTML=`${ids.length?`<p>${w.backOn}</p><ul>${ids.map(id=>`<li>${p.name(id)}${p.h.states[id]?'':' · '+w.missing}</li>`).join('')}</ul>`:`<p>${w.backNone}</p>`}
      ${rows.length>1?`<p>${w.backZones}</p><ul>${rows.map(r=>`<li>${esc(r.name)}${r.left?' · '+w.backLeft:''}</li>`).join('')}</ul>`:''}<p>${w.backNote}</p>`
    const ends=box.querySelector('.ends')
    ends.innerHTML=`<button class="active" data-go>${w.back}</button><button data-close>${w.cancel}</button>`
    ends.querySelector('[data-go]').onclick=async()=>{
      if(box.saving)return
      const done=await this.send(box,{type:'light_captain/handover_back',keys:[...keys]})
      if(!done)return
      if(!done.result?.length)return box.close()
      box.querySelector('.body').innerHTML=`<p>${w.lost(this.names(done.result))}</p>`
      ends.innerHTML=`<button data-close>${w.close}</button>`
      ends.firstChild.disabled=false
    }
  }
}
