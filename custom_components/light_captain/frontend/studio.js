// Lighting studio: scenes, light profiles, special functions, simulator, health and settings.
// Runs inside the Light Captain panel and uses its styles, dialogs and word choice.
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const pad=n=>String(n).padStart(2,'0')
const clock=m=>pad(Math.floor(((m%1440)+1440)%1440/60))+':'+pad(Math.round(((m%1440)+1440)%1440)%60)
const minutes=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m}
const clone=v=>structuredClone(v)
const span=(s,en)=>s==null?'':s<90?Math.round(s)+' s':s<5400?Math.round(s/60)+' min':s<172800?(s/3600).toFixed(s<36000?1:0).replace('.',en?'.':',')+' h':Math.round(s/86400)+(en?' days':' Tage')
const slug=(name,taken)=>{
  const base=name.toLowerCase().replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'eintrag'
  let id=base,n=2
  while(taken.includes(id))id=base+'-'+n++
  return id
}

// Colours
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const rgbHex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('')
const whiteRgb=k=>{
  const t=clamp(k/100,10,100)
  return [t<=66?255:329.7*(t-60)**-.1332,t<=66?99.47*Math.log(t)-161.12:288.12*(t-60)**-.0755,t>=66?255:t<=19?0:138.52*Math.log(t-10)-305.04]
}
const toHsl=([r,g,b])=>{
  r/=255;g/=255;b/=255
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/2
  return [d?60*((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)+6)%360:0,d?d/(1-Math.abs(2*l-1)):0,l]
}
const fromHsl=([h,s,l])=>{
  const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))}
  return rgbHex([f(0),f(8),f(4)])
}
const HARMONY={complement:[['Gegenfarbe','Complementary'],[0,180]],triad:[['Dreiklang','Triad'],[0,120,240]],
  near:[['Nachbarfarben','Neighbouring colours'],[-40,-20,0,20,40]],split:[['Geteilte Gegenfarbe','Split complementary'],[0,150,210]]}
const PALETTES=[{name:['Sonnenuntergang','Sunset'],colors:['#ff5e3a','#ff9a3d','#ffc46b','#b8436b']},{name:['Wald','Forest'],colors:['#2f7d4f','#7fb069','#d9c27e','#8a5a36']},
  {name:['Meer','Sea'],colors:['#0b6e99','#2aa7c9','#8fe0d8','#e8d9b0']},{name:['Kerzenschein','Candlelight'],colors:['#ff8a2a','#ffad5c','#ffc987']},
  {name:['Nordlicht','Northern lights'],colors:['#1fd18e','#23a6d5','#6a5acd','#b04ad8']}]
// Dominant colours of a picture. Everything happens in this browser, the picture is not stored.
const pictureColors=async file=>{
  const image=await createImageBitmap(file),size=72,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,size,size)
  image.close()
  const data=ctx.getImageData(0,0,size,size).data,bins=new Map()
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]<128)continue
    const rgb=[data[i],data[i+1],data[i+2]],[h,s,l]=toHsl(rgb)
    if(l<.1||l>.95)continue
    const key=s<.15?'grey'+Math.round(l*3):Math.round(h/24)%15,bin=bins.get(key)||{n:0,sum:[0,0,0]}
    bin.n+=.25+s;rgb.forEach((v,j)=>bin.sum[j]+=v*(.25+s));bins.set(key,bin)
  }
  return [...bins.values()].sort((a,b)=>b.n-a.n).slice(0,5).map(b=>rgbHex(b.sum.map(v=>v/b.n)))
}

// Words
const DAYS=[['Mo','Mon'],['Di','Tue'],['Mi','Wed'],['Do','Thu'],['Fr','Fri'],['Sa','Sat'],['So','Sun']]
const SEASONS=[['spring','Frühling','Spring'],['summer','Sommer','Summer'],['autumn','Herbst','Autumn'],['winter','Winter','Winter']]
const STATES=[['sleep','Schlafmodus','Sleep mode'],['vacation','Urlaubsmodus','Vacation mode'],['away','Niemand zu Hause','Nobody home'],['guest','Gästemodus','Guest mode'],['eco','Energiesparmodus','Energy saving mode']]
const KINDS=[['ceiling','Deckenlicht','Ceiling light'],['wall','Wandleuchten','Wall lights'],['indirect','Indirektes Licht','Indirect light'],['furniture','Möbelbeleuchtung','Furniture light'],['work','Arbeitslicht','Task light'],['accent','Akzentlicht','Accent light'],['strip','LED-Stripes','LED strips'],['decor','Dekorationslicht','Decorative light'],['custom','Eigener Lichtbereich','Own light area']]
const ANCHORS=[['time','Uhrzeit','Time'],['sunrise','Minuten ab Sonnenaufgang','Minutes from sunrise'],['sunset','Minuten ab Sonnenuntergang','Minutes from sunset'],['rising','Sonnenhöhe am Morgen (Grad)','Sun height in the morning (degrees)'],['setting','Sonnenhöhe am Abend (Grad)','Sun height in the evening (degrees)']]
const RELEASE=[['time','Nach einer Zeit','After some time'],['enter','Beim nächsten Betreten','When the room is entered again'],['leave','Beim Verlassen des Raums','When the room is left'],['profile','Beim nächsten Profilwechsel','At the next profile change'],['sunrise','Bei Sonnenaufgang','At sunrise'],['sunset','Bei Sonnenuntergang','At sunset'],['manual','Nur von Hand','Only by hand'],['on','Beim nächsten Einschalten','When switched on again']]
const CLASSES=[['alarm','Alarmlicht','Alarm light'],['emergency','Notfall und Zusatzlicht','Emergency and additional light'],['manual','Bedienung von Hand','Manual control'],['mode','Sonderfunktionen','Special functions'],['scene','Szenen','Scenes'],['night','Schlaf und Nacht','Sleep and night'],['resident','Heimkehr und persönliche Vorgaben','Arrival and personal settings'],['presence','Anwesenheit','Presence'],['adaptive','Lichtprofil','Light profile'],['daylight','Tageslichtregelung','Daylight control'],['eco','Energiesparen','Energy saving'],['base','Grundeinstellung','Base setting']]
const ACTIVITIES=[['work','Arbeiten','Work'],['read','Lesen','Read'],['cook','Kochen','Cook'],['tv','Fernsehen','Watch TV'],['dine','Essen','Dine'],['relax','Entspannen','Relax'],['sleep','Schlafen','Sleep'],['clean','Reinigen','Clean'],['guests','Gäste','Guests']]
const HOME=[['all_off','Alles ausschalten','Everything off','lightbulb-off-outline'],['leave','Haus verlassen','Leave home','arrow-left'],['arrive','Nach Hause kommen','Come home','home-lightbulb-outline'],['night','Gute Nacht','Good night','eye-off-outline'],['morning','Guten Morgen','Good morning','white-balance-sunny'],['vacation','Urlaubsmodus','Vacation mode','weather-sunset'],['guest','Gästemodus','Guest mode','account-group']]
// Quick actions a person creates. The icons exist in Home Assistant under the same names.
const SHORTCUT_ICONS=[['lightning-bolt','Blitz','Lightning'],['lightbulb-group-outline','Leuchten','Lights'],['lightbulb-off-outline','Licht aus','Light off'],['white-balance-sunny','Sonne','Sun'],['weather-night','Mond','Moon'],['home-lightbulb-outline','Haus','House'],['sofa-outline','Sofa','Couch'],['bed-outline','Bett','Bed'],['television','Fernseher','Television'],['silverware-fork-knife','Essen','Meal'],['shower','Dusche','Shower'],['book-open-variant','Buch','Book'],['party-popper','Feier','Party'],['broom','Besen','Broom'],['door','Tür','Door'],['tree-outline','Garten','Garden'],['palette-outline','Farbe','Colour'],['star-outline','Stern','Star'],['account-group','Personen','People'],['power','Ein und Aus','Power']]
const SHORTCUT={name:'',icon:'lightning-bolt',kind:'light',do:'toggle',targets:[],except:[],level:0,kelvin:0,color:'',scene:'',function:'',state:'',entity:'',household:false}
// What counts for each effect. Everything else goes back to its default, so nothing hidden stays behind.
const SHORTCUT_USES={light:['do','targets','except','level','kelvin','color'],scene:['scene'],function:['function'],state:['do','state'],entity:['entity']}
const STARTABLE=['sleep','cleaning','guest']
const PROPS={power:['Ein und Aus','On and off'],brightness:['Helligkeit','Brightness'],color:['Farbe','Colour'],effect:['Effekt','Effect']}
const SCOPES=[['home','Ganzes Haus','Whole home'],['building','Gebäude','Buildings'],['floor','Etagen','Floors'],['area','Räume','Rooms'],['zone','Zonen','Zones'],['group','Lichtbereiche','Light areas'],['light','Einzelne Leuchten','Single lights']]
const SECTIONS={priorities:['Prioritäten','Priorities'],release:['Rückkehr zur Automatik','Return to automation'],buildings:['Gebäude','Buildings'],groups:['Lichtbereiche','Light areas'],profiles:['Lichtprofile','Light profiles'],assignments:['Zuordnungen der Profile','Profile assignments'],adaptive:['Tempo der Anpassung','Adjustment speed'],lights:['Grenzwerte je Leuchte','Limits per light'],zones:['Erweiterte Regelung der Zonen','Advanced zone control'],scenes:['Szenen','Scenes'],palettes:['Farbpaletten','Colour palettes'],functions:['Sonderfunktionen','Special functions'],activities:['Raumaktivitäten','Room activities'],home:['Hausaktionen','Whole-home actions'],shortcuts:['Eigene Schnellzugriffe','Own quick actions'],quick:['Reihenfolge im Schnellzugriff','Order of the quick actions'],house:['Hauszustände','House states'],modes:['Licht je Hausmodus','Light per house mode'],log:['Aufbewahrung','Retention'],health:['Diagnosewerte','Diagnosis values']}
const PRESENT='binary_sensor|input_boolean|switch|person|device_tracker|media_player'
const words=list=>Object.fromEntries(list.map(([k,...n])=>[k,n]))
// Notes of the engine come in German. Everything unknown stays as it is.
const NOTES={'Wartet auf die Aufwachzeit':'Waiting for the wake-up time','Dimmt hoch':'Dimming up','Volle Helligkeit':'Full brightness','Beendet':'Finished','Beendet, Licht bleibt an':'Finished, light stays on','Bereit':'Ready','Dimmt ab':'Dimming down','Wartet auf Bewegung':'Waiting for movement','Aktiv':'Active','Pause':'Paused','Draußen ist es hell':'It is bright outside','Licht im Raum war schon an':'The light was already on','Kein direkter Übergang aus dem vorherigen Raum':'No direct way from the previous room','Wartet auf Urlaub':'Waiting for vacation mode','Zeichnet auf, wartet auf Urlaub':'Recording, waiting for vacation mode','Beendet: jemand ist zu Hause':'Finished: somebody is home','Noch keine Aufzeichnung vorhanden':'No recording yet','Außerhalb der Nachtzeit':'Outside the night hours','Beendet, Normalbetrieb':'Finished, normal operation','Wartet auf Wiedergabe':'Waiting for playback','Auslöser wird geprüft':'Checking the trigger','Auslöser ist zurückgesetzt':'Trigger was reset','Beendet, Auslöser noch aktiv':'Finished, trigger still active','Wartet auf den Auslöser':'Waiting for the trigger','Ruhezeit, kein Signal':'Quiet hours, no signal','Kurz zuvor schon gemeldet':'Already shown a moment ago','Zuletzt gemeldet':'Shown recently','Signal läuft':'Signal running','Von Hand beendet':'Stopped by hand','Abgebrochen durch Bedienung':'Stopped because the light was used','Ausgelassen: niemand zu Hause':'Skipped: nobody home','Ausgelassen: Person nicht zu Hause':'Skipped: person not home','Fehler, siehe Protokoll von Home Assistant':'Error, see the Home Assistant log',
  'nach Ablauf der Zeit':'when the time is over','beim nächsten Betreten':'when the room is entered again','beim Verlassen des Raumes':'when the room is left','beim nächsten Profilwechsel':'at the next profile change','bei Sonnenaufgang':'at sunrise','bei Sonnenuntergang':'at sunset','nur von Hand':'only by hand','beim nächsten Einschalten':'when switched on again',
  'Bedienung in Home Assistant':'Used in Home Assistant','andere Automation':'Another automation','Schalter, App oder Gerät':'Switch, app or device','Gestartet':'Started','Szene gestartet':'Scene started','Szene beendet':'Scene ended','Automatik wieder aktiv':'Automation active again','Raumaktivität gewählt':'Room activity chosen','Zurück zur Automatik':'Back to automation','Vorheriger Zustand':'Previous state','Raum inzwischen leer':'Room is empty by now','Lichtprofil':'Light profile','Von Hand eingestellt':'Set by hand','Von Hand geändert':'Changed by hand','Hausaktion':'Whole-home action','Befehl fehlgeschlagen':'Command failed','Angepasst':'Adjusted','Hausmodus':'House mode','Hausmodus gewählt':'House mode chosen'}

// Forms. A field is described once and used by editors, templates and settings alike.
const num=(k,l,min,max,unit='',x={})=>({k,kind:'number',l,min,max,unit,...x})
const flag=(k,l,x={})=>({k,kind:'bool',l,...x})
const pick=(k,l,options,x={})=>({k,kind:'select',l,options,...x})
const targets=(k,l,x={})=>({k,kind:'targets',l,...x})
const entities=(k,l,domains,x={})=>({k,kind:'entities',l,domains,...x})
const entity=(k,l,domains,x={})=>({k,kind:'entity',l,domains,...x})
const adv={adv:true}
const NIGHT=[{k:'start',kind:'time',l:['Beginn','Start'],adv:true},{k:'end',kind:'time',l:['Ende','End'],adv:true}]
const TONE={k:'tone',kind:'tone',l:['Lichtfarbe','Light colour']}
const PRESS=/^(event|button|input_button)\./
// Trigger of functions a person can also start by hand. live() hides what makes no sense for the chosen one.
const TRIGGER=[entity('entity',['Auslöser. Ohne Auswahl startest du von Hand.','Trigger. Without a choice you start it by hand.'],'binary_sensor|input_boolean|switch|event|input_button|input_select|select|schedule|media_player|person|device_tracker',{watch:true}),{k:'state',kind:'state',l:['Startet bei','Starts on']},flag('endWith',['Beenden, wenn der Auslöser endet','End when the trigger ends'])]
const FUNCTIONS={
  wake:{icon:'white-balance-sunny',l:['Aufwachlicht','Wake-up light'],text:['Dimmt vor der Weckzeit langsam von warm nach neutral hoch. Wer das Licht bedient, beendet es.','Slowly dims up from warm to neutral before the alarm time. Using the light ends it.'],
    fields:[targets('targets',['Leuchten','Lights'],{required:true}),{k:'time',kind:'time',l:['Aufwachzeit','Wake-up time']},{k:'days',kind:'days',l:['Wochentage. Ohne Auswahl jeden Tag.','Days. Every day without a choice.']},num('minutes',['Dauer des Hochdimmens','Dimming time'],1,120,'min'),num('level',['Endhelligkeit','Final brightness'],1,100,'%'),num('stay',['Danach anlassen (0 = bleibt an)','Keep on afterwards (0 = stays on)'],0,240,'min'),
      num('warm',['Lichtfarbe am Anfang','Light colour at the start'],1000,10000,'K',adv),num('cool',['Lichtfarbe am Ende','Light colour at the end'],1000,10000,'K',adv),entity('person',['Nur wenn diese Person zu Hause ist','Only if this person is home'],'person|device_tracker',adv),flag('shutter',['Shutter Captain um Tageslicht bitten. Ob ein Rollladen fährt, entscheidet Shutter Captain.','Ask Shutter Captain for daylight. Shutter Captain decides whether a shutter moves.'],adv)]},
  sleep:{icon:'eye-off-outline',manual:true,l:['Einschlaflicht','Fall-asleep light'],text:['Dimmt in der gewählten Zeit langsam ab und schaltet aus. Es startet mit deinem Auslöser, zum Beispiel einem Schalter oder Taster, oder von Hand.','Slowly dims down in the chosen time and switches off. It starts with your trigger, for example a switch or button, or by hand.'],
    fields:[targets('targets',['Leuchten','Lights'],{required:true}),...TRIGGER,num('minutes',['Dauer','Duration'],1,120,'min'),num('level',['Helligkeit am Anfang','Brightness at the start'],1,100,'%'),num('kelvin',['Lichtfarbe','Light colour'],1000,10000,'K',adv)]},
  follow:{icon:'motion-sensor',l:['Mitlaufendes Licht','Follow-me light'],text:['Schaltet den Raum ein, den jemand betritt, und den verlassenen aus. Nimm Räume, die keine eigene Automatik für dieselben Leuchten haben.','Lights the room somebody enters and switches off the one left. Use rooms without their own automation for the same lights.'],
    fields:[{k:'rooms',kind:'rows',l:['Räume','Rooms'],add:['Raum hinzufügen','Add room'],min:2,blank:{name:'',sensors:[],targets:[]},fields:[{k:'name',kind:'text',l:['Name','Name']},entities('sensors',['Bewegungs- oder Präsenzmelder','Motion or presence sensors'],'binary_sensor|input_boolean',{required:true}),targets('targets',['Leuchten','Lights'],{required:true})]},
      num('level',['Helligkeit','Brightness'],1,100,'%'),num('leave',['Verlassenen Raum ausschalten nach','Switch off the room left after'],0,3600,'s'),num('kelvin',['Lichtfarbe (0 = unverändert)','Light colour (0 = unchanged)'],0,10000,'K',adv),num('alone',['Ausschalten, wenn niemand mehr erkannt wird, nach','Switch off if nobody is seen anywhere after'],5,7200,'s',adv),num('nightLevel',['Helligkeit in der Nacht','Brightness at night'],1,100,'%',adv),...NIGHT,flag('dark',['Nur wenn es draußen dunkel ist','Only when it is dark outside'],adv),{k:'links',kind:'links',l:['Direkte Übergänge. Ohne Auswahl sind alle erlaubt.','Direct ways between rooms. All are allowed without a choice.'],adv:true}]},
  replay:{icon:'history',l:['Urlaubslicht','Vacation light'],text:['Merkt sich in Home Assistant, wann diese Leuchten an waren. Im Urlaubsmodus spielt es ähnliche Zeiten ab. Den Schalter dafür wählst du unter Einstellungen → Hauszustände. Es ist kein Einbruchschutz.','Remembers in Home Assistant when these lights were on. In vacation mode it plays similar times. Choose the switch for it under Settings → House states. It is no burglary protection.'],
    fields:[targets('targets',['Leuchten','Lights'],{required:true}),entities('exclude',['Diese Leuchten auslassen','Leave out these lights'],'light',adv),num('jitter',['Zufällige Abweichung','Random deviation'],0,60,'min'),num('level',['Helligkeit','Brightness'],1,100,'%'),flag('record',['Schaltzeiten lokal aufzeichnen','Record switching times locally'],adv),num('keep',['Aufzeichnung behalten','Keep the recording'],7,90,['Tage','days'],adv)]},
  path:{icon:'arrow-up',l:['Nachtweg','Night path'],text:['Beleuchtet nachts den Weg zum Beispiel vom Schlafzimmer zum Bad, dunkel und warm.','Lights the way at night, for example from the bedroom to the bathroom, dim and warm.'],
    fields:[entities('sensors',['Auslösende Bewegungsmelder','Triggering motion sensors'],PRESENT,{required:true}),{k:'steps',kind:'rows',l:['Leuchten in Laufrichtung','Lights along the way'],add:['Leuchte hinzufügen','Add light'],min:1,blank:{target:{type:'light',id:''},delay:0},fields:[{k:'target',kind:'target',l:['Leuchte oder Bereich','Light or area'],required:true},num('delay',['Einschalten nach','Switch on after'],0,120,'s')]},
      num('level',['Helligkeit','Brightness'],1,60,'%'),num('hold',['Nachlauf','Follow-up time'],5,3600,'s'),...NIGHT.map(f=>({...f,adv:false})),num('kelvin',['Lichtfarbe','Light colour'],1000,6500,'K',adv),targets('protect',['Diese Leuchten solange unverändert lassen','Leave these lights unchanged meanwhile'],adv)]},
  guest:{icon:'account-group',manual:true,l:['Gästemodus','Guest mode'],text:['Verlängert den Nachlauf in den gewählten Räumen und endet von selbst.','Extends the follow-up time in the chosen rooms and ends by itself.'],
    fields:[targets('targets',['Räume oder Zonen','Rooms or zones'],{required:true}),entity('entity',['Auslöser. Der Gästemodus gilt, solange er an ist.','Trigger. Guest mode applies while it is on.'],'input_boolean|switch|binary_sensor'),num('factor',['Nachlauf verlängern','Extend the follow-up time'],1,10,['-fach','times']),num('hours',['Endet spätestens nach','Ends at the latest after'],1,720,'h'),targets('pause',['Automatik hier ganz aussetzen','Suspend automation here'],adv)]},
  cleaning:{icon:'lightbulb-group-outline',manual:true,l:['Reinigungslicht','Cleaning light'],text:['Volle Helligkeit in den gewählten Räumen. Danach kehrt der vorherige Zustand zurück. Es startet mit deinem Auslöser oder von Hand.','Full brightness in the chosen rooms. Afterwards the previous state returns. It starts with your trigger or by hand.'],
    fields:[targets('targets',['Räume oder Leuchten','Rooms or lights'],{required:true}),...TRIGGER,num('level',['Helligkeit','Brightness'],1,100,'%'),num('minutes',['Endet nach','Ends after'],1,480,'min'),num('kelvin',['Lichtfarbe (0 = unverändert)','Light colour (0 = unchanged)'],0,10000,'K',adv)]},
  tv:{icon:'play-outline',l:['Fernsehlicht','Cinema light'],text:['Dimmt bei Wiedergabe und stellt danach den vorherigen Zustand wieder her.','Dims during playback and restores the previous state afterwards.'],
    fields:[entities('players',['Fernseher oder Medienspieler','TV or media player'],'media_player|binary_sensor|input_boolean|switch',{required:true}),targets('targets',['Diese Leuchten dimmen','Dim these lights']),num('level',['Helligkeit','Brightness'],0,100,'%'),TONE,targets('off',['Diese Leuchten ausschalten','Switch these lights off']),
      {k:'scene',kind:'scene',l:['Stattdessen eine Szene verwenden','Use a scene instead'],adv:true},targets('protect',['Diese Leuchten unverändert lassen','Leave these lights unchanged'],adv),num('pauseLevel',['Helligkeit bei Pause (0 = unverändert)','Brightness while paused (0 = unchanged)'],0,100,'%',adv),num('wait',['Nach dem Ende warten','Wait after the end'],0,600,'s',adv),flag('dark',['Nur wenn es draußen dunkel ist','Only when it is dark outside'],adv)]},
  notify:{icon:'bell-outline',l:['Lichtsignal','Light signal'],text:['Zeigt zum Beispiel Türklingel oder offenes Fenster mit wenigen sanften Lichtimpulsen. Danach ist alles wie vorher.','Shows for example the doorbell or an open window with a few gentle pulses. Afterwards everything is as before.'],
    fields:[entity('entity',['Auslöser','Trigger'],'binary_sensor|input_boolean|switch|sensor|event|input_button|cover|lock|alarm_control_panel',{watch:true}),{k:'state',kind:'state',l:['Zustand, der das Signal auslöst','State that starts the signal']},targets('targets',['Leuchten','Lights'],{required:true}),TONE,num('level',['Helligkeit','Brightness'],0,100,'%'),num('pulses',['Anzahl der Impulse','Number of pulses'],1,6),
      num('seconds',['Dauer je Impuls','Duration per pulse'],2,60,'s',adv),num('pause',['Frühestens wieder nach','Not again before'],5,86400,'s',adv),flag('quiet',['In der Ruhezeit kein Signal','No signal during quiet hours'],adv),...NIGHT,flag('onlyLit',['Nur Leuchten verwenden, die schon an sind','Only use lights that are already on'],adv),{k:'event',kind:'text',l:['Statt Auslöser: Ereignis aus Home Assistant','Instead of a trigger: Home Assistant event'],adv:true}]},
  eco:{icon:'flash-outline',l:['Energiesparen','Energy saving'],text:['Begrenzt die Helligkeit der Automatik. Handbedienung und Szenen bleiben frei.','Limits the brightness of the automation. Manual control and scenes stay free.'],
    fields:[targets('targets',['Räume oder Leuchten','Rooms or lights'],{required:true}),num('max',['Automatik höchstens','Automation at most'],1,100,'%'),entity('entity',['Auslöser. Ohne Auswahl gilt der Energiesparmodus.','Trigger. Without a choice the energy saving mode counts.'],'sensor|binary_sensor|input_boolean|switch|input_number',{watch:true}),pick('op',['Vergleich','Comparison'],[['=','gleich','equals'],['<','kleiner als','less than'],['>','größer als','greater than']]),{k:'value',kind:'text',l:['Wert','Value']}]},
  alarm:{icon:'lightning-bolt',l:['Alarmlicht','Alarm light'],text:['Macht bei einem Alarm vorhandener Sensoren Licht. Es ersetzt keine Brandmelde-, Alarm- oder Notbeleuchtungsanlage. Fällt Strom, Netzwerk oder Home Assistant aus, bleibt es dunkel.','Switches lights on when existing sensors report an alarm. It does not replace a fire, alarm or emergency lighting system. Without power, network or Home Assistant it stays dark.'],
    fields:[{k:'triggers',kind:'rows',l:['Auslöser','Triggers'],add:['Auslöser hinzufügen','Add trigger'],min:1,blank:{entity:'',state:'on'},fields:[entity('entity',['Melder oder Alarmanlage','Detector or alarm system'],'binary_sensor|alarm_control_panel|input_boolean|switch|sensor',{required:true}),{k:'state',kind:'text',l:['Zustand bei Alarm','State during the alarm'],required:true}]},
      targets('targets',['Leuchten','Lights']),num('level',['Helligkeit','Brightness'],0,100,'%'),TONE,{k:'scene',kind:'scene',l:['Stattdessen eine Szene verwenden','Use a scene instead'],adv:true},num('minutes',['Endet spätestens nach','Ends at the latest after'],1,720,'min'),num('confirmSeconds',['Erst nach dieser Zeit auslösen','Start only after this time'],0,60,'s',adv),pick('reset',['Beenden','End'],[['source','wenn der Auslöser endet','when the trigger ends'],['manual','nur von Hand oder nach Ablauf','only by hand or when the time is over']],adv)]},
}
// House modes with their own light, and what they do without any choice of the household. 0 keeps the night brightness of the zone.
const MODES=[['Filmabend','Movie night','television',15,2400],['Nacht','Night','weather-night',0,2200],['Gäste','Guests','account-group',75,3000],['Homeoffice','Home office','book-open-variant',90,4200],['Reinigung','Cleaning','broom',100,5000]]
const MODE_BLANK={kind:'values',level:50,kelvin:0,color:'',lights:[],scene:'',now:false}
const VALUES=[num('level',['Helligkeit (0 = aus)','Brightness (0 = off)'],0,100,'%'),TONE]
const ITEM=[{k:'target',kind:'target',l:['Leuchte oder Bereich','Light or area'],required:true},...VALUES,{k:'effect',kind:'effect',l:['Effekt','Effect']},{k:'fade',kind:'maybe',l:['Eigene Überblendung','Own transition'],min:0,max:7200,unit:'s',adv:true},num('delay',['Startet später','Starts later'],0,3600,'s',adv)]
const BLANK_ITEM={target:{type:'light',id:''},level:60,kelvin:2700,color:'',effect:'',fade:null,delay:0}
const SCENE=[{k:'name',kind:'text',l:['Name','Name'],required:true},{k:'area',kind:'area',l:['Raum','Room'],empty:['Ganzes Haus','Whole home']},flag('favorite',['Als Favorit in der Übersicht zeigen','Show as a favourite on the overview']),
  {k:'steps',kind:'rows',l:['Licht','Light'],add:['Weiteren Schritt für einen Ablauf hinzufügen','Add another step for a sequence'],min:1,step:true,blank:{after:60,items:[BLANK_ITEM]},fields:[num('after',['Startet nach dem vorherigen Schritt nach','Starts after the previous step after'],0,86400,'s',{later:true}),{k:'items',kind:'rows',l:['Leuchten','Lights'],add:['Leuchte oder Bereich hinzufügen','Add light or area'],min:1,blank:BLANK_ITEM,fields:ITEM}]},
  num('fade',['Überblendung','Transition'],0,7200,'s'),{k:'category',kind:'text',l:['Kategorie, zum Beispiel Abend','Category, for example evening'],max:40,adv:true},
  {k:'end',kind:'release',l:['Automatik übernimmt wieder','Automation takes over again'],adv:true},flag('restore',['Am Ende den vorherigen Zustand wiederherstellen','Restore the previous state at the end'],adv),num('cycles',['Ablauf wiederholen','Repeat the sequence'],1,100,['-mal','times'],adv),num('gap',['Abstand zwischen den Wiederholungen','Gap between repetitions'],0,86400,'s',adv),flag('expose',['In Home Assistant als Szene anbieten','Offer as a scene in Home Assistant'],adv)]
const ASSIGN=[{k:'target',kind:'target',l:['Gilt für','Applies to'],required:true},{k:'days',kind:'days',l:['Wochentage. Ohne Auswahl jeden Tag.','Days. Every day without a choice.'],adv:true},{k:'seasons',kind:'checks',l:['Jahreszeiten. Ohne Auswahl das ganze Jahr.','Seasons. All year without a choice.'],options:SEASONS,adv:true},pick('state',['Nur bei diesem Hauszustand','Only in this house state'],[['','Immer','Always'],...STATES],adv),
  flag('brightness',['Helligkeit anpassen','Adjust brightness'],adv),flag('temperature',['Lichtfarbe anpassen','Adjust light colour'],adv)]
const SENSOR=domains=>[entity('entity',['Sensor','Sensor'],domains,{required:true}),num('weight',['Gewicht','Weight'],1,100)]
const PRESENCE=[flag('active',['Verwenden statt des einfachen Nachlaufs','Use instead of the simple follow-up time']),{k:'sensors',kind:'rows',l:['Weitere Melder','More sensors'],add:['Melder hinzufügen','Add sensor'],min:0,blank:{entity:'',weight:100},fields:SENSOR(PRESENT)},pick('join',['Belegt ist der Raum, wenn','The room is occupied if'],[['any','ein Melder etwas erkennt','one sensor detects something'],['all','alle Melder etwas erkennen','all sensors detect something'],['weight','die Gewichte zusammen reichen','the weights add up']]),num('hold',['Nachlauf','Follow-up time'],0,7200,'s'),flag('dynamic',['Nachlauf wächst mit der Nutzungsdauer','The follow-up time grows while the room is used']),num('maxHold',['Längster Nachlauf','Longest follow-up time'],0,14400,'s'),
  num('warnSeconds',['Vor dem Ausschalten dunkler werden für (0 = aus)','Get darker before switching off for (0 = off)'],0,600,'s'),entity('door',['Türkontakt. Nach Bewegung hinter geschlossener Tür bleibt das Licht an.','Door contact. After movement behind a closed door the light stays on.'],'binary_sensor',adv),num('latchMinutes',['Bei geschlossener Tür höchstens','With a closed door at most'],1,720,'min',adv),num('warnLevel',['Helligkeit beim Vorwarnen','Brightness of the warning'],1,100,'%',adv),num('score',['Nötiges Gesamtgewicht','Total weight needed'],1,1000,'',adv),pick('missing',['Wenn ein Melder ausfällt','If a sensor fails'],[['ignore','mit den anderen weiterarbeiten','continue with the others'],['pause','nichts mehr schalten','stop switching']],adv),
  {k:'windows',kind:'rows',l:['Andere Werte zu bestimmten Zeiten','Other values at certain times'],add:['Zeitfenster hinzufügen','Add time window'],min:0,adv:true,blank:{start:'22:00',end:'06:00',hold:60,level:10},fields:[{k:'start',kind:'time',l:['Beginn','Start']},{k:'end',kind:'time',l:['Ende','End']},num('hold',['Nachlauf','Follow-up time'],0,7200,'s'),num('level',['Helligkeit (0 = wie die Zone)','Brightness (0 = as in the zone)'],0,100,'%')]}]
const LUX=[flag('active',['Verwenden statt des einfachen Zielwerts','Use instead of the simple target']),{k:'sensors',kind:'rows',l:['Helligkeitssensoren. Ohne Eintrag gelten die der Zone.','Light sensors. Without an entry those of the zone count.'],add:['Sensor hinzufügen','Add sensor'],min:0,blank:{entity:'',weight:100},fields:SENSOR('sensor')},num('target',['Gewünschte Helligkeit','Wanted light level'],1,20000,'lx'),num('band',['Erlaubte Abweichung','Allowed deviation'],1,5000,'lx'),num('min',['Leuchten mindestens','Lights at least'],1,100,'%'),num('max',['Leuchten höchstens','Lights at most'],1,100,'%'),flag('off',['Bei genug Tageslicht ausschalten','Switch off with enough daylight']),
  num('night',['Bei Dunkelheit draußen (0 = gleich)','When it is dark outside (0 = same)'],0,20000,'lx',adv),num('vacant',['Während des Nachlaufs (0 = gleich)','During the follow-up time (0 = same)'],0,20000,'lx',adv),num('step',['Größter Schritt','Largest step'],1,50,'%',adv),num('interval',['Nachregeln höchstens alle','Adjust at most every'],10,900,'s',adv),num('contribution',['Anteil der Leuchten am Messwert bei 100 %','Share of the lights in the reading at 100 %'],0,100000,'lx',{...adv,step:'any'}),flag('shutter',['Rollladenstellung berücksichtigen','Consider the shutter position'],adv),
  num('ahead',['Vor dem geplanten Schließen des Rollladens heller werden (0 = aus). Gilt auch ohne diese Regelung. Braucht den Rollladen in der Zone und in Shutter Captain die Freigabe „Status, Fensterkontakt, Sperren und Zeitprofil teilen“.','Get brighter before the planned closing of the shutter (0 = off). Works without this control too. Needs the shutter in the zone and in Shutter Captain the release “Share status, contact, locks and schedule”.'],0,30,'min')]
const PRESETS=[['slow',['Langsam hochdimmen','Dim up slowly'],[[0,1,2200,0],[1,80,3000,900]]],['sunrise',['Sonnenaufgang','Sunrise'],[[0,1,2000,0],[1,35,2700,900],[900,90,4500,900]]],['sunset',['Sonnenuntergang','Sunset'],[[0,70,3000,2],[10,25,2200,900],[910,0,0,600]]]]

const FINDINGS={
  light_missing:[['Leuchten fehlen in Home Assistant','Lights are missing in Home Assistant'],['Wurde ein Gerät entfernt oder umbenannt? Passe die Zone oder Szene an.','Was a device removed or renamed? Adjust the zone or scene.']],
  light_offline:[['Leuchten sind nicht erreichbar','Lights are unavailable'],['Prüfe Strom, Lichtschalter und Funkverbindung.','Check power, wall switch and radio connection.']],
  light_failed:[['Schaltbefehle sind fehlgeschlagen','Commands failed'],['In den letzten 7 Tagen','In the last 7 days']],
  light_silent:[['Leuchte reagiert nicht auf Befehle','Light does not react to commands'],['In den letzten 7 Tagen','In the last 7 days']],
  light_flapping:[['Leuchte schaltet auffallend oft','Light switches unusually often'],['Heute eingeschaltet','Switched on today']],
  light_long:[['Leuchte ist schon lange an','Light has been on for a long time'],['Eingeschaltet seit Stunden','Switched on for hours']],
  sensor_missing:[['Sensor fehlt in Home Assistant','Sensor is missing in Home Assistant'],['Wähle dort einen vorhandenen Sensor.','Choose an existing sensor there.']],
  sensor_offline:[['Sensor ist nicht erreichbar','Sensor is unavailable'],['Die Automatik schaltet deshalb nichts aus.','The automation therefore switches nothing off.']],
  sensor_wrong:[['Sensor passt nicht zu dieser Aufgabe','Sensor does not fit this task'],['Prüfe Einheit und Geräteart.','Check the unit and device type.']],
  sensor_implausible:[['Messwert ist unplausibel','Reading is implausible'],['Wert','Value']],
  sensor_stale:[['Helligkeitssensor meldet sich nicht mehr','Light sensor has stopped reporting'],['Stunden seit der letzten Meldung','Hours since the last report']],
  config_problem:[['Gespeicherter Eintrag ist ungültig und wird ausgelassen','A stored entry is invalid and is skipped'],['','']],
  no_color:[['Leuchte kann keine Farbe zeigen','Light cannot show colour'],['Sie verwendet stattdessen ihre Helligkeit.','It uses its brightness instead.']],
  no_dim:[['Leuchte lässt sich nicht dimmen','Light cannot be dimmed'],['Sie wird ganz eingeschaltet.','It is switched on fully.']],
  no_white:[['Leuchte hat eine feste Lichtfarbe','Light has a fixed light colour'],['Die gewünschte Lichtfarbe wird ausgelassen.','The wanted light colour is skipped.']],
  no_effect:[['Leuchte kennt diesen Effekt nicht','Light does not know this effect'],['Der Effekt wird ausgelassen.','The effect is skipped.']],
  profiles_overlap:[['Zwei Lichtprofile gelten gleichzeitig für dieselben Leuchten','Two light profiles apply to the same lights at the same time'],['Es gilt das zuerst angelegte. Entferne eine Zuordnung oder grenze sie zeitlich ein.','The first one counts. Remove an assignment or limit its time.']],
  functions_equal:[['Zwei Sonderfunktionen mit gleicher Priorität teilen sich Leuchten','Two special functions of equal priority share lights'],['Es gewinnt die zuletzt gestartete. Unter „Erweitert“ kannst du eine Priorität festlegen.','The one started last wins. You can set a priority under “Advanced”.']],
  follow_zone:[['Mitlaufendes Licht und Zonenautomatik schalten dieselben Leuchten','Follow-me light and zone automation switch the same lights'],['Nimm diese Leuchten aus einer der beiden heraus.','Remove these lights from one of the two.']],
  loop:[['Eine Leuchte löst sich selbst aus','A light triggers itself'],['Nimm sie aus den Auslösern oder den Zielen heraus.','Remove it from the triggers or the targets.']],
  empty_target:[['Keine Leuchten in der Auswahl','No lights in the selection'],['Prüfe Raum, Etage oder Zone.','Check room, floor or zone.']],
  scene_twice:[['Leuchte steht mehrfach in einem Schritt der Szene','Light appears several times in one step of the scene'],['Es gilt der letzte Eintrag.','The last entry counts.']],
  rules_overlap:[['Zwei Regeln der Zone können sich widersprechen','Two rules of the zone can contradict each other'],['Unter „Regeln bearbeiten“ siehst du, welche gewinnt.','“Edit rules” shows which one wins.']],
  lux_sensor_needed:[['Tageslichtregelung ohne Helligkeitssensor','Daylight control without a light sensor'],['Wähle einen Sensor oder schalte die Regelung aus.','Choose a sensor or switch the control off.']],
  lux_feedback:[['Ausschalten bei Tageslicht braucht eine Messung','Switching off with daylight needs a measurement'],['Miss den Anteil der Leuchten. Sonst hält der Sensor das eigene Licht für Tageslicht.','Measure the share of the lights. Otherwise the sensor takes its own light for daylight.']],
  lux_twice:[['Einfacher und erweiterter Zielwert sind eingestellt','Simple and advanced target are both set'],['Es gilt der erweiterte.','The advanced one counts.']],
  presence_needed:[['Erweiterte Anwesenheit ohne ersten Melder','Advanced presence without a first sensor'],['Wähle in der Zone einen Präsenzsensor.','Choose a presence sensor in the zone.']],
  zone_manual:[['Erweiterte Regelung ist eingestellt, aber die Zone ist manuell','Advanced control is set but the zone is manual'],['Starte die Simulation oder die Automatik der Zone.','Start the simulation or automation of the zone.']],
  tie_now:[['Gerade gleichrangige Wünsche','Requests of equal rank right now'],['Priorität','Priority']],
}
const ADVICE={
  empty_room:[['Licht brennt oft ohne Anwesenheit','Light is often on without anybody'],['An mehreren Tagen brannte es im Mittel so viele Minuten im leeren Raum. Eine Automatik würde es ausschalten.','On several days it was on in the empty room for this many minutes on average. Automation would switch it off.'],'zones'],
  delay_long:[['Nachlauf ist vielleicht zu lang','The follow-up time may be too long'],['An mehreren Tagen brannte das Licht im Mittel so viele Minuten im leeren Raum.','On several days the light was on in the empty room for this many minutes on average.'],'zone'],
  delay_short:[['Nachlauf ist vielleicht zu kurz','The follow-up time may be too short'],['Kurz nach dem Ausschalten kam wieder Bewegung. Ein längerer Nachlauf hilft.','There was movement again right after switching off. A longer follow-up time helps.'],'zone'],
  use_daylight:[['Tageslicht nutzen','Use daylight'],['Sensor und dimmbare Leuchten sind da. Die Leuchten könnten bei Tageslicht zurückdimmen.','A sensor and dimmable lights are there. The lights could dim down with daylight.'],'zone'],
  lux_frozen:[['Helligkeitssensor zeigt immer denselben Wert','Light sensor always shows the same value'],['Seit mindestens zehn Minuten in lx. Ist er verdeckt oder leer?','For at least ten minutes, in lx. Is it covered or empty?'],'zone'],
  calibrate:[['Anteil der Leuchten messen','Measure the share of the lights'],['Dann regelt die Zone genauer und kann bei Tageslicht ausschalten.','Then the zone controls more precisely and can switch off with daylight.'],'zone'],
  use_profile:[['Lichtprofil für den Tag anlegen','Create a light profile for the day'],['Du hast Leuchten mit einstellbarer Lichtfarbe, aber noch kein Profil.','You have lights with adjustable light colour but no profile yet.'],'profiles'],
}

export class Studio{
  constructor(panel,icon){
    this.p=panel;this.icon=icon;this.data=null;this.missing=false
    this.at={10:'scenes'}
    this.sim={}
  }
  get en(){return this.p.language==='en'}
  t(de,en){return this.en?en:de}
  w(pair){return Array.isArray(pair)?pair[this.en?1:0]:pair??''}
  name(id){return this.p.name(id)}
  note(text){
    if(!this.en||!text)return text||''
    return String(text).split(' · ').map(t=>NOTES[t]||t.replace(/^Szene gestartet$/,'Scene started').replace(/^Dimmt/,'Dimming').replace(/^Aktiv, noch (\d+) min/,'Active, $1 min left').replace(/^Aktiv, Nachlauf (\d+)-fach/,'Active, follow-up time ×$1').replace(/^Aktiv, höchstens (\d+) %/,'Active, at most $1 %').replace(/^Aktiv, (\d+) Leuchten mit Aufzeichnung/,'Active, $1 lights with a recording')).join(' · ')
  }
  call(type,msg={}){return this.p.h.callWS({type:'light_captain/studio'+(type?'_'+type:''),...msg})}
  async load(){
    try{
      const found=await this.call('',{view:this.data&&!this.stale?'runtime':'full'})
      if(this.data&&!found.config&&found.revision!==this.data.revision)Object.assign(this.data,await this.call('',{view:'full'}))
      else if(found.config)this.data=found
      else this.data.runtime=found.runtime
      this.stale=this.missing=false
      const need={health:'check',advice:'check',lamps:'energy'}[this.sub(this.p.tab)]
      if(need)this[need]=await this.call(need,need==='energy'&&this.month?{month:this.month}:{})
      if(this.sub(this.p.tab)==='log')this.data.log=(await this.call('',{view:'log'})).log
    }catch(err){
      // The previous version is still running, or somebody without administrator rights looks at the page.
      this.missing=!this.data
      throw err
    }
  }
  get c(){return this.data.config}
  get run(){return this.data.runtime}

  // Pages and their sub pages
  bars(){
    return {10:[['scenes','Szenen','Scenes'],['profiles','Lichtprofile','Light profiles'],['groups','Lichtbereiche','Light areas'],['palettes','Farbpaletten','Colour palettes']],
      7:[['','Regeln','Rules'],['functions','Sonderfunktionen','Special functions'],['activities','Raumaktivitäten','Room activities'],['home','Ganzes Haus','Whole home'],['library','Vorlagen','Templates']],
      5:[['','System','System'],['health','Hinweise','Findings'],['simulator','Simulator','Simulator']],
      4:[['','Automatik','Automation'],['log','Szenen und Funktionen','Scenes and functions']],
      3:[['','Energie','Energy'],['lamps','Laufzeit je Leuchte','Running time per light'],['advice','Empfehlungen','Suggestions']]}
  }
  sub(tab){return this.at[tab]||''}
  bar(tab){
    const list=this.bars()[tab]
    return list?`<div class="views studioBar">${list.map(([k,de,en])=>`<button data-st="sub|${tab}|${k}" aria-pressed="${this.sub(tab)===k}">${this.t(de,en)}</button>`).join('')}</div>`:''
  }
  page(key){
    if(!this.data)return `<article><p>${this.missing?this.t('Diese Seite ist verfügbar, sobald Home Assistant nach dem Update neu gestartet wurde.','This page is available once Home Assistant has restarted after the update.'):this.t('Wird geladen …','Loading …')}</p></article>`
    return (this.data.problems.length?`<article><p role="status">${this.t('Einige gespeicherte Einträge sind ungültig und werden ausgelassen. Einzelheiten unter Einstellungen → Diagnose → Hinweise.','Some stored entries are invalid and are skipped. See Settings → Diagnostics → Findings.')}</p></article>`:'')+this[key+'Page']()
  }
  backBar(){return `<div class="roomBar"><button class="back" data-st="sub|9|">${this.icon('arrow-left')}${this.t('Einstellungen','Settings')}</button></div>`}
  quickLine(line){
    return this.data?line('data-st="sub|9|quick"','lightning-bolt',this.t('Schnellzugriff','Quick actions'),this.t('Eigene Knöpfe für die Übersicht hinzufügen, bearbeiten und sortieren','Add, edit and sort your own buttons for the overview')):''
  }
  modesLine(line){
    return this.data?line('data-st="sub|9|modes"','home-lightbulb-outline',this.t('Hausmodi','House modes'),this.t('Welche Lampen, Szene, Lichtfarbe und Helligkeit bei Filmabend, Nacht oder Gästen gelten','Which lights, scene, light colour and brightness apply for movie night, night or guests')):''
  }
  settingsLines(line){
    if(!this.data)return ''
    return line('data-st="sub|9|priorities"','hand-back-right-outline',this.t('Prioritäten und Rückkehr','Priorities and return'),this.t('Wer gewinnt, wenn sich Wünsche widersprechen, und wann die Automatik wieder übernimmt','Who wins if requests contradict each other, and when automation takes over again'))+
      line('data-st="sub|9|house"','account-group',this.t('Hauszustände','House states'),this.t('Schlafen, Urlaub, Gäste, Energiesparen und wer zu Hause ist','Sleep, vacation, guests, energy saving and who is home'))+
      line('data-st="sub|9|limits"','lightbulb-on-outline',this.t('Leuchten und Aufbewahrung','Lights and retention'),this.t('Grenzwerte einzelner Leuchten, Dauer des Protokolls und Schwellen für Hinweise','Limits of single lights, length of the log and thresholds for findings'))+
      line('data-st="sub|9|backup"','content-save',this.t('Szenen und Profile sichern','Back up scenes and profiles'),this.t('Exportieren, prüfen und einzelne Teile wiederherstellen','Export, check and restore single parts'))
  }

  // Names of targets
  target(t){
    const h=this.p.h
    if(t.type==='home')return this.t('Ganzes Haus','Whole home')
    if(t.type==='light')return this.name(t.id)
    return esc({building:()=>this.c.buildings.find(b=>b.id===t.id)?.name,floor:()=>h.floors?.[t.id]?.name,area:()=>h.areas?.[t.id]?.name,zone:()=>t.id,group:()=>{
      const g=this.c.groups.find(g=>g.id===t.id)
      return g&&(h.areas?.[g.area]?.name?h.areas[g.area].name+' · ':'')+g.name}}[t.type]()||t.id||'–')
  }
  targetList(types){
    const h=this.p.h,sort=l=>l.sort((a,b)=>a[1].localeCompare(b[1],this.p.language)),areas=new Set(Object.values(this.data.lights).map(l=>l.area).filter(Boolean))
    const all={home:[['',this.t('Ganzes Haus','Whole home')]],building:this.c.buildings.map(b=>[b.id,b.name]),floor:[...new Set(Object.values(this.data.floors).filter(Boolean))].map(f=>[f,h.floors?.[f]?.name||f]),
      area:sort([...areas].map(a=>[a,h.areas?.[a]?.name||a])),zone:this.p.data.zones.map(z=>[z.name,z.name]),group:sort(this.c.groups.map(g=>[g.id,(h.areas?.[g.area]?.name?h.areas[g.area].name+' · ':'')+g.name])),
      light:sort(Object.entries(this.data.lights).map(([id,l])=>[id,(h.areas?.[l.area]?.name?h.areas[l.area].name+' · ':'')+(this.p.data.lightProfiles?.[id]?.alias||h.states[id]?.attributes?.friendly_name||id)]))}
    return SCOPES.filter(([k])=>(!types||types.includes(k))&&all[k].length).map(([k,de,en])=>[k,this.t(de,en),all[k]])
  }
  lightsOf(t){
    if(!t)return []
    if(t.type==='light')return [t.id]
    if(t.type==='group')return this.c.groups.find(g=>g.id===t.id)?.lights||[]
    if(t.type==='zone')return this.p.data.zones.find(z=>z.name===t.id)?.lights||[]
    const floors=t.type==='building'?this.c.buildings.find(b=>b.id===t.id)?.floors||[]:[t.id]
    return Object.entries(this.data.lights).filter(([,l])=>t.type==='home'||(t.type==='area'?l.area===t.id:floors.includes(this.data.floors[l.area]))).map(([id])=>id)
  }

  // Form engine
  options(list,value){return list.map(([v,de,en])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(this.t(de,en??de))}</option>`).join('')}
  entityOptions(domains,value){
    const h=this.p.h,test=RegExp('^(?:'+domains+')\\.')
    const rows=Object.keys(h.states).filter(id=>test.test(id)&&!h.entities?.[id]?.hidden_by).map(id=>[id,[h.areas?.[this.p.location(id)]?.name,h.states[id].attributes?.friendly_name||id].filter(Boolean).join(' · ')]).sort((a,b)=>a[1].localeCompare(b[1],this.p.language))
    for(const v of [value].flat())if(v&&!rows.some(r=>r[0]===v))rows.unshift([v,v+this.t(' · fehlt',' · missing')])
    return rows
  }
  // What a trigger can report. Without a known list the state is typed in.
  stateOptions(id){
    const s=this.p.h.states[id],kind=id.split('.')[0],h=this.p.h
    const label=v=>h.formatEntityState?.(s,v)||v,own=v=>[v,s?label(v):v]
    if(kind==='event')return [['*','Jeder Tastendruck','Every press'],...(s?.attributes?.event_types||[]).map(v=>[v,h.formatEntityAttributeValue?.(s,'event_type',v)||v])]
    if(PRESS.test(id))return [['*','Jeder Tastendruck','Every press']]
    if(/^(binary_sensor|input_boolean|switch|schedule)$/.test(kind))return h.formatEntityState&&s?['on','off'].map(own):[['on','An','On'],['off','Aus','Off']]
    if(/^(person|device_tracker)$/.test(kind))return [['home','Zu Hause','Home'],['not_home','Abwesend','Away']]
    if(kind==='media_player')return [['playing','Wiedergabe','Playing'],['paused','Pause','Paused'],['idle','Bereit','Idle'],['on','An','On'],['off','Aus','Off']]
    if(/^(input_select|select)$/.test(kind))return (s?.attributes?.options||[]).map(own)
    return []
  }
  checklist(rows,chosen){
    const set=new Set(chosen)
    return `${rows.length>10?`<input type="search" data-seek aria-label="${this.t('Suchen','Search')}" placeholder="${this.t('Suchen','Search')}">`:''}<div class="triggerList">${[...rows].sort((a,b)=>set.has(b[0])-set.has(a[0])).map(([v,n,extra])=>`<label><input type="checkbox" value="${esc(v)}" ${set.has(v)?'checked':''}><span>${esc(n)}${extra?`<small>${esc(extra)}</small>`:''}</span></label>`).join('')||`<p>${this.t('Nichts Passendes gefunden.','Nothing suitable found.')}</p>`}</div>`
  }
  field(f,v,all,index){
    const label=esc(this.w(f.l)),req=f.required?'required':'',unit=f.unit?`<small>${esc(this.w(f.unit))}</small>`:''
    const wrap=(body,cls='')=>`<div class="field ${cls}" data-f="${f.k}" ${f.when?`data-when="${esc(JSON.stringify(f.when))}"`:''}>${body}</div>`,group=body=>wrap(`<fieldset ${f.required?'data-needed':''}><legend>${label}</legend>${body}</fieldset>`,'wide')
    if(f.later&&!index)return wrap(`<input type="hidden" value="0">`,'gone')
    switch(f.kind){
      case 'text':return wrap(`<label>${label}<input type="text" maxlength="${f.max||80}" ${req} value="${esc(v)}"></label>`)
      case 'state':{
        const rows=all.entity?this.stateOptions(all.entity):[],value=PRESS.test(all.entity||'')&&v==='on'&&!rows.some(r=>r[0]==='on')?'*':v
        if(!all.entity)return wrap(`<input type="hidden" value="${esc(v)}">`,'gone')
        if(!rows.length)return wrap(`<label>${label}<input type="text" maxlength="60" required value="${esc(v)}" placeholder="${esc(this.p.h.states[all.entity]?.state||'')}"></label>`)
        return wrap(`<label>${label}<select>${this.options(rows.some(r=>r[0]===value)?rows:[[value,value],...rows],value)}</select></label>`)
      }
      case 'number':return wrap(`<label>${label}<span><input type="number" min="${f.min}" max="${f.max}" step="${f.step||1}" required value="${v??f.min}">${unit}</span></label>`)
      case 'maybe':return wrap(`<label>${label}<span><input type="number" min="${f.min}" max="${f.max}" placeholder="${this.t('wie Szene','as scene')}" value="${v??''}">${unit}</span></label>`)
      case 'bool':return wrap(`<label class="check"><input type="checkbox" ${v?'checked':''}><span>${label}</span></label>`,'wide')
      case 'time':return wrap(`<label>${label}<input type="time" required value="${esc(v)}"></label>`)
      case 'select':return wrap(`<label>${label}<select ${req}>${this.options(f.options,v)}</select></label>`)
      case 'icon':{
        const known=SHORTCUT_ICONS.some(i=>i[0]===v)?SHORTCUT_ICONS:[[v,v],...SHORTCUT_ICONS],group=`icon${this.serial=1+(this.serial||0)}`
        return wrap(`<fieldset><legend>${label}</legend><div class="iconPick">${known.map(([k,de,en])=>`<label title="${esc(this.t(de,en??de))}"><input type="radio" name="${group}" value="${esc(k)}" aria-label="${esc(this.t(de,en??de))}" ${k===v?'checked':''}>${this.icon(k)}</label>`).join('')}</div></fieldset>`,'wide')
      }
      case 'days':case 'checks':{
        const rows=f.kind==='days'?DAYS.map((d,i)=>[i,...d]):f.options
        return group(`<div class="days">${rows.map(([k,de,en])=>`<label><input type="checkbox" value="${k}" ${v?.includes(k)?'checked':''}>${this.t(de,en)}</label>`).join('')}</div>`)
      }
      case 'entity':return wrap(`<label>${label}<select ${req} ${f.watch?'data-watch':''}><option value="">${this.t('Auswählen','Choose')}</option>${this.entityOptions(f.domains,v).map(([id,n])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`)
      case 'entities':return group(this.checklist(f.rows||this.entityOptions(f.domains,v||[]),v||[]))
      case 'targets':return group(this.checklist(this.targetList(f.types).flatMap(([k,n,rows])=>rows.map(([id,label])=>[k+'|'+id,label,k==='home'?'':n])),(v||[]).map(t=>t.type+'|'+t.id)))
      case 'target':return wrap(`<label>${label}<select ${req} data-target><option value="">${this.t('Auswählen','Choose')}</option>${this.targetList(f.types).map(([k,n,rows])=>`<optgroup label="${esc(n)}">${rows.map(([id,label])=>`<option value="${esc(k+'|'+id)}" ${v&&v.type===k&&v.id===id&&(id||k==='home')?'selected':''}>${esc(label)}</option>`).join('')}</optgroup>`).join('')}</select></label>`)
      case 'area':return wrap(`<label>${label}<select ${req}><option value="">${esc(f.empty?this.w(f.empty):this.t('Auswählen','Choose'))}</option>${(this.targetList(['area'])[0]?.[2]||[]).map(([id,n])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`)
      case 'zone':return wrap(`<label>${label}<select ${req}><option value="">${this.t('Auswählen','Choose')}</option>${this.p.data.zones.map(z=>`<option ${z.name===v?'selected':''}>${esc(z.name)}</option>`).join('')}</select></label>`)
      case 'scene':case 'profile':return wrap(`<label>${label}<select ${req}><option value="">${this.t('Keine','None')}</option>${this.c[f.kind+'s'].map(s=>`<option value="${s.id}" ${s.id===v?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`)
      case 'color':return wrap(`<label>${label}<input type="color" value="${v||'#ffb46b'}"></label>`)
      case 'tone':{
        const kind=all.color?'color':all.kelvin?'white':''
        return wrap(`<label>${label}<select data-tone>${this.options([['','Unverändert','Unchanged'],['white','Weiß','White'],['color','Farbe','Colour']],kind)}</select></label>
          <label class="white" ${kind==='white'?'':'hidden'}><input type="range" min="1800" max="6500" step="50" aria-label="${this.t('Lichtfarbe in Kelvin','Light colour in kelvin')}" value="${clamp(all.kelvin||2700,1800,6500)}"><output>${all.kelvin||2700} K</output></label>
          <label class="tint" ${kind==='color'?'':'hidden'}><input type="color" aria-label="${this.t('Farbe','Colour')}" value="${all.color||'#ff9a3d'}"></label>`,'tone')
      }
      case 'effect':{
        const known=[...new Set(this.lightsOf(all.target).flatMap(id=>this.data.lights[id]?.effects||[]))].sort()
        if(v&&!known.includes(v))known.unshift(v)
        return wrap(known.length?`<label>${label}<select><option value="">${this.t('Keiner','None')}</option>${known.map(e=>`<option ${e===v?'selected':''}>${esc(e)}</option>`).join('')}</select></label>`:'<input type="hidden" value="">',known.length?'':'gone')
      }
      case 'release':return wrap(`<label>${label}<select data-release>${this.options(RELEASE,v.mode)}</select></label><label ${v.mode==='time'?'':'hidden'}>${this.t('Nach','After')}<span><input type="number" min="1" max="10080" required value="${v.minutes}"><small>min</small></span></label>`,'release')
      case 'links':{
        const rooms=(all.rooms||[]).map((r,i)=>r.name||(r.targets?.[0]?this.target(r.targets[0]):this.t('Raum ','Room ')+(i+1))),pairs=[]
        rooms.forEach((a,i)=>rooms.slice(i+1).forEach((b,j)=>pairs.push([i+'|'+(i+j+1),a+' ↔ '+b])))
        return group(this.checklist(pairs,(v||[]).map(p=>[...p].sort((a,b)=>a-b).join('|'))))
      }
      case 'rows':return wrap(`<fieldset><legend>${label}</legend><div data-rows>${(v||[]).map((row,i)=>this.row(f,row,i,v.length)).join('')}</div><button type="button" data-add="${f.k}">${this.icon('plus')}${esc(this.w(f.add))}</button></fieldset>`,'wide')
    }
    return ''
  }
  row(f,value,index,count){
    return `<div class="sequence formRow" data-scope data-row><div class="head">${f.step&&count>1?`<strong>${this.t('Schritt','Step')} ${index+1}</strong>`:'<span></span>'}${count>f.min?`<button type="button" class="plain" data-drop aria-label="${this.t('Entfernen','Remove')}">${this.icon('close')}</button>`:''}</div>${this.fields(f.fields,value,index)}</div>`
  }
  fields(list,value,index=0){
    const plain=list.filter(f=>!f.adv),more=list.filter(f=>f.adv)
    return `<div class="fields">${plain.map(f=>this.field(f,value[f.k],value,index)).join('')}</div>${more.length?`<details class="advanced"><summary>${this.t('Erweitert','Advanced')}</summary><div class="fields">${more.map(f=>this.field(f,value[f.k],value,index)).join('')}</div></details>`:''}`
  }
  read(scope,list){
    const result={},own=[...scope.querySelectorAll('[data-f]')].filter(e=>e.closest('[data-scope]')===scope)
    for(const f of list){
      const box=own.find(e=>e.dataset.f===f.k)
      if(!box)continue
      const input=box.querySelector('input,select'),checked=()=>[...box.querySelectorAll('.triggerList :checked,.days :checked')].map(e=>e.value)
      switch(f.kind){
        case 'number':result[f.k]=Number(input.value);break
        case 'maybe':result[f.k]=input.value===''?null:Number(input.value);break
        case 'bool':result[f.k]=input.checked;break
        case 'icon':result[f.k]=box.querySelector(':checked').value;break
        case 'days':result[f.k]=checked().map(Number);break
        case 'checks':case 'entities':result[f.k]=checked();break
        case 'targets':result[f.k]=checked().map(v=>{const i=v.indexOf('|');return {type:v.slice(0,i),id:v.slice(i+1)}});break
        case 'target':{const i=input.value.indexOf('|');result[f.k]=i<0?{type:'light',id:''}:{type:input.value.slice(0,i),id:input.value.slice(i+1)};break}
        case 'links':result[f.k]=checked().map(v=>v.split('|').map(Number));break
        case 'tone':{
          const kind=box.querySelector('[data-tone]').value
          Object.assign(result,{kelvin:kind==='white'?Number(box.querySelector('[type=range]').value):0,color:kind==='color'?box.querySelector('[type=color]').value:''})
          break
        }
        case 'release':result[f.k]={mode:input.value,minutes:Number(box.querySelector('[type=number]').value)||60};break
        case 'rows':result[f.k]=[...box.querySelector('[data-rows]').children].map(row=>this.read(row,f.fields));break
        default:result[f.k]=input.value.trim()
      }
    }
    return result
  }
  // Finds the field description that belongs to a nested element.
  specOf(box,list){
    const path=[]
    for(let e=box;e;e=e.parentElement?.closest('[data-f]'))path.unshift(e.dataset.f)
    return path.reduce((fields,k,i)=>{const f=fields.find(x=>x.k===k);return i===path.length-1?f:f.fields},list)
  }
  // One form for everything. value may be a draft, save receives the values read from the page.
  form({title,intro='',list,value,save,remove,extra='',ready,button}){
    const p=this.p,root=p.root.querySelector('section')
    p.editing=true
    root.innerHTML=`<style>${CSS}</style><form class="studioForm" data-scope novalidate><article><h2>${esc(title)}</h2>${intro?`<p>${esc(intro)}</p>`:''}${extra}
      <div data-body>${this.fields(list,value)}</div><p role="alert"></p>
      <div class="formEnd"><button class="active" type="submit">${this.icon('content-save')}${button||this.t('Speichern','Save')}</button><button type="button" data-cancel-form>${this.t('Abbrechen','Cancel')}</button>
      ${remove?`<span class="grow"></span><button type="button" data-remove>${this.t('Löschen','Delete')}</button>`:''}</div></article></form>`
    const form=root.querySelector('form'),alert=form.querySelector(':scope [role=alert]')
    const close=async()=>{p.editing=false;this.closing=null;await p.load()}
    const api={form,read:()=>({...value,...this.read(form,list)}),write:next=>{value={...value,...next};form.querySelector('[data-body]').innerHTML=this.fields(list,value);this.live(form)},error:e=>{alert.textContent=e?.message||String(e||'')},close}
    form.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.dataset.add!==undefined||b.dataset.drop!==undefined){
        const box=b.closest('[data-f]'),f=this.specOf(box,list),rows=box.querySelector('[data-rows]'),values=[...rows.children].map(r=>this.read(r,f.fields))
        const open=[...rows.children].map(r=>[...r.querySelectorAll('details')].map(d=>d.open))
        if(b.dataset.drop!==undefined){const i=[...rows.children].indexOf(b.closest('[data-row]'));values.splice(i,1);open.splice(i,1)}
        else values.push(clone(f.blank))
        rows.innerHTML=values.map((v,i)=>this.row(f,v,i,values.length)).join('')
        open.forEach((state,i)=>rows.children[i]?.querySelectorAll('details').forEach((d,j)=>{d.open=!!state[j]}))
        this.live(form)
        if(b.dataset.add!==undefined)rows.lastElementChild?.querySelector('select,input:not([type=hidden])')?.focus()
      }
      if(b.dataset.cancelForm!==undefined)close()
      if(b.dataset.remove!==undefined&&confirm(this.t('Wirklich löschen?','Really delete?')))this.busy(b,()=>remove().then(close)).catch(api.error)
    })
    form.addEventListener('input',e=>{
      if(e.target.dataset.seek!==undefined){
        const query=e.target.value.toLowerCase().trim()
        for(const row of e.target.nextElementSibling.querySelectorAll('label'))row.hidden=!!query&&!row.textContent.toLowerCase().includes(query)
      }
      if(e.target.type==='range')e.target.nextElementSibling.textContent=e.target.value+' K'
    })
    form.addEventListener('change',e=>{
      const box=e.target.closest('[data-f]')
      if(e.target.dataset.tone!==undefined){box.querySelector('.white').hidden=e.target.value!=='white';box.querySelector('.tint').hidden=e.target.value!=='color'}
      if(e.target.dataset.release!==undefined)box.querySelectorAll('label')[1].hidden=e.target.value!=='time'
      if(e.target.dataset.target!==undefined)this.live(form)
      if(e.target.dataset.watch!==undefined){
        const state=e.target.closest('[data-scope]').querySelector('[data-f=state]'),id=e.target.value
        if(state){
          const f=list.find(x=>x.k==='state'),rows=id?this.stateOptions(id):[],old=state.querySelector('input,select').value
          state.outerHTML=this.field(f,!id||rows.some(r=>r[0]===old)?old:rows[0]?.[0]??(old==='*'?'on':old),{entity:id})
        }
        this.live(form)
      }
      if(form.querySelector('[data-when]'))this.live(form)
    })
    form.onsubmit=e=>{
      e.preventDefault()
      alert.textContent=''
      const bad=[...form.querySelectorAll('input,select')].find(n=>!n.closest('[hidden]')&&!n.checkValidity())
      const empty=[...form.querySelectorAll('[data-needed]')].find(n=>!n.closest('[hidden]')&&!n.querySelector(':checked'))
      if(bad||empty){
        const node=bad||empty
        for(let d=node.closest('details');d;d=d.parentElement.closest('details'))d.open=true
        alert.textContent=empty&&!bad?this.t('Bitte auswählen: ','Please choose: ')+empty.querySelector('legend').textContent:this.t('Bitte prüfen: ','Please check: ')+(bad.closest('label')?.firstChild?.textContent||'').trim()
        node.scrollIntoView({block:'center'});bad?.focus({preventScroll:true})
        return
      }
      this.busy(e.submitter||form.querySelector('[type=submit]'),()=>save(api.read())).then(done=>{if(done!==false)return close()}).catch(api.error)
    }
    this.live(form)
    ready?.(api)
    root.scrollIntoView({block:'start'})
    return api
  }
  async busy(button,run){
    if(button)button.disabled=true
    try{return await run()}finally{if(button)button.disabled=false}
  }
  // A lamp that cannot do something does not offer it. The effect list follows the chosen target.
  live(form){
    // Fields that belong to one choice only, for example the scene of a quick action.
    for(const box of form.querySelectorAll('[data-when]')){
      const scope=box.closest('[data-scope]')
      box.hidden=Object.entries(JSON.parse(box.dataset.when)).some(([k,values])=>!values.includes(scope.querySelector(`[data-f=${k}] select`)?.value))
    }
    // Settings of a trigger only show once there is one.
    for(const select of form.querySelectorAll('[data-watch]')){
      const scope=select.closest('[data-scope]'),press=PRESS.test(select.value)
      for(const k of ['op','value','endWith'])scope.querySelector(`[data-f=${k}]`)?.classList.toggle('gone',!select.value||k==='endWith'&&press)
    }
    for(const select of form.querySelectorAll('[data-target]')){
      const row=select.closest('[data-row]'),tone=row?.querySelector('[data-f=tone]')
      if(!tone||!select.value)continue
      const i=select.value.indexOf('|'),lamps=this.lightsOf({type:select.value.slice(0,i),id:select.value.slice(i+1)}).map(id=>this.data.lights[id]).filter(Boolean)
      if(!lamps.length)continue
      const color=lamps.some(l=>l.color),white=color||lamps.some(l=>l.white),pick=tone.querySelector('[data-tone]')
      pick.querySelector('[value=color]').hidden=pick.querySelector('[value=color]').disabled=!color
      pick.querySelector('[value=white]').hidden=pick.querySelector('[value=white]').disabled=!white
      if(pick.selectedOptions[0]?.disabled){pick.value='';tone.querySelector('.white').hidden=tone.querySelector('.tint').hidden=true}
      tone.classList.toggle('gone',!white)
      const effect=row.querySelector('[data-f=effect]'),value=effect?.querySelector('select,input')?.value||''
      if(effect)effect.outerHTML=this.field(ITEM.find(f=>f.k==='effect'),value,{target:{type:select.value.slice(0,i),id:select.value.slice(i+1)}})
    }
  }
  async save(changes){
    const result=await this.call('save',{revision:this.data.revision,changes})
    this.data.revision=result.revision
    this.stale=true
  }
  put(section,item){return this.save({[section]:this.c[section].some(i=>i.id===item.id)?this.c[section].map(i=>i.id===item.id?item:i):[...this.c[section],item]})}
  drop(section,id){return this.save({[section]:this.c[section].filter(i=>i.id!==id)})}
  newId(section,name){return slug(name,this.c[section].map(i=>i.id))}
  copyName(section,name){
    let n=2,result=name+' 2'
    while(this.c[section].some(i=>i.name.toLowerCase()===result.toLowerCase()))result=name+' '+ ++n
    return result
  }

  // Scenes
  dots(items){
    const colors=[...new Set(items.filter(i=>i.level).map(i=>i.color||(i.kelvin?rgbHex(whiteRgb(i.kelvin)):'#ffca70')))].slice(0,4)
    return colors.length?`<span class="dots">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`:this.icon('palette-outline')
  }
  scenesPage(){
    const list=this.c.scenes,area=this.sceneArea??'',cat=this.sceneCat??'',cats=[...new Set(list.map(s=>s.category).filter(Boolean))].sort(),areas=[...new Set(list.map(s=>s.area))]
    const shown=list.filter(s=>(!area||s.area===area||area==='-'&&!s.area)&&(!cat||s.category===cat)).sort((a,b)=>b.favorite-a.favorite||a.name.localeCompare(b.name))
    const place=s=>s.area?esc(this.p.h.areas?.[s.area]?.name||s.area):this.t('Ganzes Haus','Whole home')
    return `<div class="head"><h2>${this.t('Szenen','Scenes')} · ${list.length}</h2><button class="active" data-st="scene|new">${this.icon('plus')}${this.t('Neue Szene','New scene')}</button></div>
      <p>${this.t('Szenen gelten für einen Raum oder das ganze Haus. Jede Leuchte kann eigene Werte und Zeiten haben. Deine vorhandenen Szenen in den Zonen und in Home Assistant bleiben unverändert.','Scenes apply to a room or the whole home. Each light can have its own values and times. Your existing scenes in the zones and in Home Assistant stay unchanged.')}</p>
      ${list.length>4?`<div class="tools"><select data-st-pick="sceneArea" aria-label="${this.t('Raum','Room')}"><option value="">${this.t('Alle Räume','All rooms')}</option>${areas.map(a=>`<option value="${esc(a||'-')}" ${(a||'-')===area?'selected':''}>${a?esc(this.p.h.areas?.[a]?.name||a):this.t('Ganzes Haus','Whole home')}</option>`).join('')}</select>${cats.length?`<select data-st-pick="sceneCat" aria-label="${this.t('Kategorie','Category')}"><option value="">${this.t('Alle Kategorien','All categories')}</option>${cats.map(k=>`<option ${k===cat?'selected':''}>${esc(k)}</option>`).join('')}</select>`:''}</div>`:''}
      <div class="grid">${shown.map(s=>{
        const live=this.run.scenes[s.id],steps=s.steps.length
        return `<article class="studioCard"><div class="head"><h3>${s.favorite?'★ ':''}${esc(s.name)}</h3>${this.dots(s.steps.flatMap(x=>x.items))}</div>
          <small>${place(s)}${s.category?' · '+esc(s.category):''}${steps>1?` · ${steps} ${this.t('Schritte','steps')}`:''}${s.expose?' · Home Assistant':''}</small>
          ${live?`<p>${this.t('Läuft','Running')}${live.elapsed<live.length?` · ${span(live.length-live.elapsed,this.en)} ${this.t('bis zum Endzustand','to the final state')}`:''} · ${this.t('Automatik übernimmt ','Automation takes over ')}${esc(this.note(live.release.text))}${live.release.remaining!=null?' ('+span(live.release.remaining,this.en)+')':''}</p>`:''}
          <div>${live?`<button class="active" data-st="stop|${s.id}">${this.t('Beenden','Stop')}</button>`:`<button class="active" data-st="start|${s.id}">${this.icon('play-outline')}${this.t('Starten','Start')}</button>`}
          <button data-st="scene|${s.id}">${this.t('Bearbeiten','Edit')}</button><button data-st="sceneCopy|${s.id}">${this.t('Duplizieren','Duplicate')}</button></div></article>`
      }).join('')||`<article><p>${this.t('Noch keine Szene. Stelle das Licht im Raum so ein, wie es dir gefällt, und übernimm es dann in eine neue Szene.','No scene yet. Set the light in the room the way you like it and then take it over into a new scene.')}</p></article>`}</div>`
  }
  editScene(id,copy){
    const old=this.c.scenes.find(s=>s.id===id)
    const value=old?clone(old):{name:'',area:'',category:'',favorite:false,expose:false,fade:2,steps:[{after:0,items:[clone(BLANK_ITEM)]}],cycles:1,gap:0,end:{mode:'time',minutes:60},restore:false}
    if(copy){delete value.id;value.name=this.copyName('scenes',value.name)}
    const areas=this.targetList(['area'])[0]?.[2]||[],own=this.c.palettes.map(p=>[p.id,p.name,p.colors]),ready=PALETTES.map((p,i)=>['std:'+i,this.w(p.name),p.colors])
    const extra=`<details class="sequence" ${old?'':'open'}><summary>${this.t('Schnell anlegen','Quick start')}</summary><div class="fields quickScene">
      <label>${this.t('Aktuelles Licht übernehmen aus','Take over the current light from')}<span><select data-capture><option value="">${this.t('Raum wählen','Choose a room')}</option>${areas.map(([a,n])=>`<option value="${esc(a)}">${esc(n)}</option>`).join('')}</select></span></label>
      <label>${this.t('Farbpalette auf die Leuchten verteilen','Spread a colour palette over the lights')}<span><select data-palette><option value="">${this.t('Palette wählen','Choose a palette')}</option>${[...own,...ready].map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select></span></label>
      <label>${this.t('Ablauf für die gewählten Leuchten','Sequence for the chosen lights')}<span><select data-motion><option value="">${this.t('Ablauf wählen','Choose a sequence')}</option>${PRESETS.map(([k,n])=>`<option value="${k}">${this.w(n)}</option>`).join('')}<option value="colors">${this.t('Farbverlauf aus der Palette','Colour run from the palette')}</option><option value="wave">${this.t('Leuchten nacheinander einschalten','Switch lights on one after another')}</option></select></span></label></div></details>`
    this.form({title:old&&!copy?old.name:this.t('Neue Szene','New scene'),list:SCENE,value,extra,
      save:async s=>{s.id??=this.newId('scenes',s.name);s.steps[0].after=0;await this.put('scenes',s)},
      remove:old&&!copy?()=>this.drop('scenes',old.id):null,
      ready:api=>{
        const {form}=api,q=s=>form.querySelector(s)
        const colors=()=>[...own,...ready].find(([k])=>k===q('[data-palette]').value)?.[2]
        q('.formEnd').insertAdjacentHTML('afterbegin',`<button type="button" data-try>${this.icon('eye-outline')}${this.t('30 s auf den Leuchten zeigen','Show on the lights for 30 s')}</button>`)
        q('[data-try]').onclick=e=>this.busy(e.currentTarget,async()=>{
          const s=api.read()
          await this.call('preview',{scene:{...s,id:'vorschau',name:s.name||'Vorschau'},step:s.steps.length-1,seconds:30})
          api.error(this.t('Die Vorschau läuft. Danach kehrt der vorherige Zustand zurück.','The preview is running. The previous state returns afterwards.'))
        }).catch(api.error)
        q('[data-capture]').onchange=async e=>{
          const field=e.target,place=field.value
          if(!place)return
          try{
            const found=await this.call('capture',{lights:this.lightsOf({type:'area',id:place})}),now=api.read()
            if(!found.items.length)throw Error(this.t('Keine erreichbare Leuchte in diesem Raum.','No available light in this room.'))
            api.write({...now,area:now.area||place,steps:[{after:0,items:found.items},...now.steps.slice(1)]})
          }catch(err){api.error(err)}
          field.value=''
        }
        const spread=()=>{
          const now=api.read(),list=colors()
          if(!list)return
          let n=0
          now.steps[0].items=now.steps[0].items.flatMap(i=>{
            const ids=this.lightsOf(i.target).filter(id=>this.data.lights[id]?.color)
            return !ids.length?[i]:ids.map(id=>({...i,target:{type:'light',id},level:i.level||60,kelvin:0,color:list[n++%list.length]}))
          })
          api.write(now)
          if(!n)api.error(this.t('Keine der gewählten Leuchten kann Farben zeigen.','None of the chosen lights can show colours.'))
        }
        q('[data-palette]').onchange=spread
        q('[data-motion]').onchange=e=>{
          const key=e.target.value,now=api.read(),items=now.steps[0].items.filter(i=>i.target.id||i.target.type==='home')
          e.target.value=''
          if(!key)return
          if(!items.length)return api.error(this.t('Wähle zuerst unten Leuchten aus.','First choose lights below.'))
          const make=(after,level,kelvin,fade,color='')=>({after,items:items.map(i=>({...i,level,kelvin,color,effect:'',fade,delay:0}))})
          if(key==='wave')now.steps=[{after:0,items:items.flatMap(i=>this.lightsOf(i.target).map(id=>({...i,target:{type:'light',id}}))).map((i,n)=>({...i,delay:Math.min(3600,n*2)}))}]
          else if(key==='colors'){
            const list=colors()||PALETTES[0].colors
            Object.assign(now,{steps:list.map((c,n)=>make(n?30:0,60,0,20,c)),cycles:20,gap:30})
          }else Object.assign(now,{steps:PRESETS.find(([k])=>k===key)[2].map(r=>make(...r)),cycles:1,gap:0})
          api.write(now)
        }
      }})
  }

  // Light areas inside a room
  groupsPage(){
    const kinds=words(KINDS)
    return `<div class="head"><h2>${this.t('Lichtbereiche','Light areas')} · ${this.c.groups.length}</h2><button class="active" data-st="group|new">${this.icon('plus')}${this.t('Neuer Lichtbereich','New light area')}</button></div>
      <p>${this.t('Teile einen Raum in Deckenlicht, Arbeitslicht oder Akzente auf. Eine Leuchte darf in mehreren Bereichen sein. Szenen, Lichtprofile und Sonderfunktionen können die Bereiche einzeln ansprechen.','Divide a room into ceiling light, task light or accents. A light may be in several areas. Scenes, light profiles and special functions can address them separately.')}</p>
      <div class="grid">${this.c.groups.map(g=>`<article class="studioCard"><h3>${esc(g.name)}</h3><small>${this.w(kinds[g.kind])}${g.area?' · '+esc(this.p.h.areas?.[g.area]?.name||g.area):''} · ${g.lights.length} ${this.t(g.lights.length===1?'Leuchte':'Leuchten',g.lights.length===1?'light':'lights')}</small>
        <p>${g.lights.slice(0,6).map(id=>this.name(id)).join(', ')}${g.lights.length>6?' …':''}</p><button data-st="group|${g.id}">${this.t('Bearbeiten','Edit')}</button></article>`).join('')||`<article><p>${this.t('Noch kein Lichtbereich.','No light area yet.')}</p></article>`}</div>`
  }
  editGroup(id){
    const old=this.c.groups.find(g=>g.id===id)
    this.form({title:old?.name||this.t('Neuer Lichtbereich','New light area'),value:old?clone(old):{name:'',kind:'ceiling',area:'',lights:[]},
      list:[{k:'name',kind:'text',l:['Name','Name'],required:true},pick('kind',['Art','Kind'],KINDS),{k:'area',kind:'area',l:['Raum','Room'],empty:['Kein bestimmter Raum','No particular room']},entities('lights',['Leuchten','Lights'],'light',{required:true})],
      save:g=>this.put('groups',{...g,id:g.id||this.newId('groups',g.name)}),remove:old?()=>this.drop('groups',old.id):null})
  }

  // Palettes
  swatches(colors){return `<span class="swatches">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`}
  palettesPage(){
    return `<div class="head"><h2>${this.t('Farbpaletten','Colour palettes')}</h2><button class="active" data-st="palette|new">${this.icon('plus')}${this.t('Neue Palette','New palette')}</button></div>
      <p>${this.t('Paletten verteilst du im Szeneneditor auf farbige Leuchten.','Spread palettes over colour lights in the scene editor.')}</p>
      <div class="grid">${this.c.palettes.map(p=>`<article class="studioCard"><h3>${esc(p.name)}</h3>${this.swatches(p.colors)}<small>${p.area?esc(this.p.h.areas?.[p.area]?.name||p.area):this.t('Alle Räume','All rooms')}</small><div><button data-st="palette|${p.id}">${this.t('Bearbeiten','Edit')}</button></div></article>`).join('')}
      ${PALETTES.map((p,i)=>`<article class="studioCard"><h3>${this.w(p.name)}</h3>${this.swatches(p.colors)}<small>${this.t('Mitgeliefert','Included')}</small><div><button data-st="palette|std:${i}">${this.t('Als eigene Palette anpassen','Adjust as own palette')}</button></div></article>`).join('')}</div>`
  }
  editPalette(id){
    const old=this.c.palettes.find(p=>p.id===id),std=id?.startsWith('std:')?PALETTES[+id.slice(4)]:null
    const value=old?clone(old):{name:std?this.w(std.name):'',area:'',colors:std?[...std.colors]:['#ff9a3d','#2aa7c9']}
    value.colors=value.colors.map(color=>({color}))
    this.form({title:old?.name||this.t('Neue Palette','New palette'),value,
      list:[{k:'name',kind:'text',l:['Name','Name'],required:true},{k:'area',kind:'area',l:['Raum','Room'],empty:['Alle Räume','All rooms']},{k:'colors',kind:'rows',l:['Farben','Colours'],add:['Farbe hinzufügen','Add colour'],min:1,blank:{color:'#ffffff'},fields:[{k:'color',kind:'color',l:['Farbe','Colour']}]}],
      extra:`<div class="fields quickScene"><label>${this.t('Passende Farben zur ersten Farbe','Matching colours for the first colour')}<select data-harmony><option value="">${this.t('Auswählen','Choose')}</option>${Object.entries(HARMONY).map(([k,[n]])=>`<option value="${k}">${this.w(n)}</option>`).join('')}</select></label>
        <label>${this.t('Farben aus einem Bild. Das Bild verlässt den Browser nicht.','Colours from a picture. The picture does not leave the browser.')}<input type="file" accept="image/*" data-image></label></div>`,
      save:p=>this.put('palettes',{...p,id:p.id||this.newId('palettes',p.name),colors:p.colors.slice(0,12).map(c=>c.color)}),remove:old?()=>this.drop('palettes',old.id):null,
      ready:api=>{
        api.form.querySelector('[data-harmony]').onchange=e=>{
          const now=api.read(),[h,s,l]=toHsl(hexRgb(now.colors[0]?.color||'#ff9a3d'))
          if(e.target.value)api.write({...now,colors:HARMONY[e.target.value][1].map(d=>({color:fromHsl([(h+d+360)%360,s,l])}))})
          e.target.value=''
        }
        api.form.querySelector('[data-image]').onchange=async e=>{
          try{
            const found=await pictureColors(e.target.files[0])
            if(!found.length)throw Error()
            api.write({...api.read(),colors:found.map(color=>({color}))})
          }catch{api.error(this.t('Aus diesem Bild ließen sich keine Farben lesen.','No colours could be read from this picture.'))}
        }
      }})
  }

  // Light profiles
  minuteOf(point,sun=this.data.sun){
    const {anchor,value}=point
    if(anchor==='time')return value
    if(anchor==='sunrise'||anchor==='sunset')return (((sun[anchor]??(anchor==='sunrise'?390:1170))+value)%1440+1440)%1440
    const rows=sun.elevation,up=anchor==='rising'
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i],b=rows[i+1]
      if(up?a<value&&b>=value:a>=value&&b<value)return 10*(i+(value-a)/(b-a))
    }
    return up?390:1170
  }
  sample(profile,minute,sun){
    const line=profile.points.map(p=>[this.minuteOf(p,sun),p]).sort((a,b)=>a[0]-b[0])
    let after=line.findIndex(r=>r[0]>minute)
    if(after<0)after=0
    const [start,a]=line.at(after-1),[end,b]=line[after],gap=(((end-start)%1440)+1440)%1440||1440
    let part=line.length>1?(((minute-start)%1440+1440)%1440)/gap:0
    if(profile.smooth)part=part*part*(3-2*part)
    const mix=k=>Math.round(a[k]+(b[k]-a[k])*part),result={level:mix('level'),kelvin:mix('kelvin')}
    if(profile.colored&&(a.color||b.color))result.color=a.color&&b.color?rgbHex(hexRgb(a.color).map((v,i)=>v+(hexRgb(b.color)[i]-v)*part)):a.color||b.color
    return result
  }
  strip(profile){
    const rows=Array.from({length:49},(_,i)=>{const v=this.sample(profile,Math.min(1439,i*30));return [v.color||rgbHex(whiteRgb(profile.temperature?v.kelvin:2700)),profile.brightness?v.level:60]})
    return `<svg class="miniCurve" viewBox="0 0 480 64" preserveAspectRatio="none" aria-hidden="true">${rows.slice(0,-1).map(([c,l],i)=>`<rect x="${i*10}" y="${60-l*.56}" width="10.5" height="${4+l*.56}" fill="${c}"/>`).join('')}</svg>`
  }
  profilesPage(){
    const now=(d=>d.getHours()*60+d.getMinutes())(new Date(this.run.time.slice(0,19)))
    const line=a=>[this.target(a.target),a.days.length?a.days.map(d=>this.w(DAYS[d])).join(', '):'',a.seasons.map(s=>this.w(words(SEASONS)[s])).join(', '),a.state?this.w(words(STATES)[a.state]):'',a.brightness?'':this.t('nur Farbe','colour only'),a.temperature?'':this.t('nur Helligkeit','brightness only')].filter(Boolean).join(' · ')
    return `<div class="head"><h2>${this.t('Lichtprofile','Light profiles')} · ${this.c.profiles.length}</h2></div>
      <p>${this.t('Ein Lichtprofil passt Helligkeit und Lichtfarbe eingeschalteter Leuchten über den Tag an. Es schaltet nichts ein. Es wirkt erst, wenn du es Räumen, Zonen oder Leuchten zuordnest.','A light profile adjusts brightness and light colour of lights that are on during the day. It switches nothing on. It only works once you assign it to rooms, zones or lights.')}</p>
      <div class="grid">${this.c.profiles.map(p=>{
        const v=this.sample(p,now),used=this.c.assignments.filter(a=>a.profile===p.id)
        return `<article class="studioCard"><h3>${esc(p.name)}</h3>${this.strip(p)}<small>${this.t('Jetzt','Now')} · ${p.brightness?v.level+' %':''}${v.color?' · '+this.t('Farbe','Colour'):p.temperature?' · '+v.kelvin+' K':''}</small>
          ${used.map(a=>`<button class="line" data-st="assign|${a.id}">${this.icon(a.active?'check':'eye-off-outline')}<span><strong>${line(a)}</strong><small>${a.active?this.t('Aktiv','Active'):this.t('Ausgeschaltet','Switched off')}</small></span>${this.icon('chevron-right')}</button>`).join('')||`<p>${this.t('Noch nicht zugeordnet','Not assigned yet')}</p>`}
          <div><button class="active" data-st="assign|new|${p.id}">${this.t('Zuordnen','Assign')}</button><button data-st="profile|${p.id}">${this.t('Bearbeiten','Edit')}</button><button data-st="profileCopy|${p.id}">${this.t('Duplizieren','Duplicate')}</button></div></article>`
      }).join('')}</div>
      <article><h2>${this.t('Neues Lichtprofil','New light profile')}</h2><p>${this.t('Wähle einen Ausgangspunkt. Du kannst danach alles ändern.','Choose a starting point. You can change everything afterwards.')}</p><div class="grid small">${this.data.templates.map(t=>`<button class="templateCard" data-st="profile|new|${t.key}"><strong>${esc(this.en?TEMPLATE_EN[t.key]||t.name:t.name)}</strong>${this.strip(t)}</button>`).join('')}</div></article>
      <article><h2>${this.t('Tempo der Anpassung','Adjustment speed')}</h2><p>${this.t(`Höchstens alle ${this.c.adaptive.interval} min, Überblendung ${this.c.adaptive.fade} s.`,`At most every ${this.c.adaptive.interval} min, transition ${this.c.adaptive.fade} s.`)}</p><button data-st="adaptive">${this.t('Ändern','Change')}</button></article>`
  }
  editAssign(id,profile){
    const old=this.c.assignments.find(a=>a.id===id),p=this.c.profiles.find(x=>x.id===(old?.profile||profile))
    this.form({title:p.name+' · '+this.t('Zuordnung','Assignment'),intro:this.t('Eine engere Auswahl geht vor: Leuchte vor Lichtbereich, Zone, Raum, Etage und Haus. Ein Profil mit Bedingung, zum Beispiel Wochenende, geht vor eines ohne.','The narrower choice wins: light before light area, zone, room, floor and home. A profile with a condition, such as weekend, wins over one without.'),
      list:[flag('active',['Aktiv. Das Profil passt eingeschaltete Leuchten an.','Active. The profile adjusts lights that are on.']),...ASSIGN],value:old?clone(old):{profile:p.id,target:null,days:[],seasons:[],state:'',brightness:true,temperature:true,active:true},
      save:a=>this.put('assignments',{...a,id:a.id||this.newId('assignments',p.id+'-'+(a.target.id||a.target.type))}),remove:old?()=>this.drop('assignments',old.id):null})
  }
  editAdaptive(){
    this.form({title:this.t('Tempo der Anpassung','Adjustment speed'),intro:this.t('Kleine Änderungen werden gesammelt. Das schont Leuchten und Funknetz.','Small changes are collected. This protects lights and the radio network.'),value:clone(this.c.adaptive),
      list:[num('interval',['Anpassen höchstens alle','Adjust at most every'],1,60,'min'),num('fade',['Überblendung','Transition'],0,60,'s'),num('minLevel',['Erst ab einer Änderung von','Only from a change of'],1,20,'%'),num('minKelvin',['Erst ab einer Farbänderung von','Only from a colour change of'],10,1000,'K'),flag('onSwitch',['Beim Einschalten sofort anpassen','Adjust immediately when switched on'])],save:adaptive=>this.save({adaptive})})
  }
  editProfile(id,template,copy){
    const old=this.c.profiles.find(p=>p.id===id),base=template&&this.data.templates.find(t=>t.key===template)
    const draft=clone(old||base);delete draft.key
    if(!old||copy){
      delete draft.id
      if(base)draft.name=this.en?TEMPLATE_EN[base.key]||base.name:base.name
      if(copy||this.c.profiles.some(p=>p.name===draft.name))draft.name=this.copyName('profiles',draft.name)
    }
    let sun=this.data.sun,at=0,time=(t=>t.getHours()*60+t.getMinutes())(new Date(this.run.time.slice(0,19))),day=this.run.time.slice(0,10),mode='level',timer
    const X=m=>30+m*660/1440,Y=l=>190-l*1.7,K=k=>190-(clamp(k,1800,6800)-1800)*170/5000
    const list=[{k:'name',kind:'text',l:['Name','Name'],required:true},flag('smooth',['Weiche Übergänge zwischen den Punkten','Smooth transitions between the points']),flag('brightness',['Helligkeit anpassen','Adjust brightness']),flag('temperature',['Lichtfarbe anpassen','Adjust light colour']),flag('colored',['Zusätzlich Farben verwenden','Use colours as well'],adv)]
    const extra=`<div class="curve"><svg viewBox="0 0 720 222" role="group" aria-label="${this.t('Tagesverlauf','Course of the day')}"></svg><p class="curveNow" aria-live="polite"></p>
      <label>${this.t('Vorschau zu dieser Uhrzeit','Preview at this time')}<input type="range" data-time min="0" max="1439" step="5" value="${time}"></label>
      <div class="views"><button type="button" data-axis="level" aria-pressed="true">${this.t('Helligkeit ziehen','Drag brightness')}</button><button type="button" data-axis="kelvin" aria-pressed="false">${this.t('Lichtfarbe ziehen','Drag light colour')}</button><button type="button" data-new>${this.icon('plus')}${this.t('Punkt','Point')}</button></div>
      <div data-point class="sequence"></div>
      <details class="advanced"><summary>${this.t('An Leuchten und an anderen Tagen ansehen','See on lights and on other days')}</summary><label>${this.t('Sonnenstand vom','Sun position of')}<input type="date" data-day value="${day}"></label>${`<div data-lamps>${this.checklist(this.entityOptions('light',[]),[])}</div>`}<button type="button" data-try>${this.icon('eye-outline')}${this.t('Diese Uhrzeit 30 s auf den Leuchten zeigen','Show this time on the lights for 30 s')}</button></details></div>`
    this.form({title:old&&!copy?old.name:this.t('Neues Lichtprofil','New light profile'),value:draft,list,extra,
      save:p=>this.put('profiles',{...p,points:draft.points,id:p.id||this.newId('profiles',p.name)}),
      remove:old&&!copy?async()=>{
        if(this.c.assignments.some(a=>a.profile===old.id)||this.c.activities.some(a=>a.profile===old.id))throw Error(this.t('Das Profil ist noch zugeordnet. Entferne zuerst die Zuordnungen.','The profile is still assigned. Remove the assignments first.'))
        await this.drop('profiles',old.id)
      }:null,
      ready:api=>{
        const {form}=api,q=s=>form.querySelector(s),svg=q('svg')
        const current=()=>({...draft,...this.read(form,list),points:draft.points})
        const limits={time:[0,1439],sunrise:[-360,360],sunset:[-360,360],rising:[-18,60],setting:[-18,60]}
        const paint=()=>{
          const p=current(),rows=Array.from({length:145},(_,i)=>[i*10,this.sample(p,Math.min(1439,i*10),sun)]),v=this.sample(p,time,sun)
          const poly=(fn)=>rows.map(([m,s])=>X(m).toFixed(1)+','+fn(s).toFixed(1)).join(' ')
          const mark=(m,label,cls)=>m==null?'':`<line class="${cls}" x1="${X(m)}" x2="${X(m)}" y1="16" y2="190"/><text x="${clamp(X(m),52,668)}" y="12" text-anchor="middle">${label}</text>`
          svg.innerHTML=`${rows.slice(0,-1).map(([m,s])=>`<rect x="${X(m)}" y="194" width="4.9" height="10" fill="${s.color||rgbHex(whiteRgb(s.kelvin))}"/>`).join('')}
            ${[0,25,50,75,100].map(l=>`<line class="gridline" x1="30" x2="690" y1="${Y(l)}" y2="${Y(l)}"/><text x="26" y="${Y(l)+4}" text-anchor="end">${l}</text>`).join('')}
            ${[0,6,12,18,24].map(h=>`<text x="${X(h*60)}" y="219" text-anchor="middle">${pad(h)}:00</text>`).join('')}
            ${mark(sun.sunrise,this.t('Sonnenaufgang','Sunrise'),'sun')}${mark(sun.sunset,this.t('Sonnenuntergang','Sunset'),'sun')}<line class="now" x1="${X(time)}" x2="${X(time)}" y1="16" y2="204"/>
            ${p.temperature?`<polyline class="kelvin" points="${poly(s=>K(s.kelvin))}"/>`:''}${p.brightness?`<polyline class="level" points="${poly(s=>Y(s.level))}"/>`:''}
            ${draft.points.map((o,i)=>{const m=this.minuteOf(o,sun),y=mode==='level'?Y(o.level):K(o.kelvin);return `<circle data-i="${i}" class="${mode} ${i===at?'chosen':''}" tabindex="0" role="slider" aria-label="${this.t('Punkt','Point')} ${clock(m)}" aria-valuenow="${mode==='level'?o.level:o.kelvin}" aria-valuemin="${mode==='level'?1:1800}" aria-valuemax="${mode==='level'?100:6800}" aria-valuetext="${clock(m)}, ${mode==='level'?o.level+' %':o.kelvin+' K'}" cx="${X(m)}" cy="${y}" r="9"/>`}).join('')}`
          q('.curveNow').innerHTML=`<i style="background:${v.color||rgbHex(whiteRgb(v.kelvin))}"></i><strong>${clock(time)}</strong> · ${[p.brightness?v.level+' %':'',p.temperature&&!v.color?v.kelvin+' K':''].filter(Boolean).join(' · ')}`
        }
        const detail=()=>{
          const o=draft.points[at],[low,high]=limits[o.anchor]
          q('[data-point]').innerHTML=`<div class="head"><strong>${this.t('Punkt','Point')} ${clock(this.minuteOf(o,sun))}</strong>${draft.points.length>1?`<button type="button" data-kill>${this.t('Punkt entfernen','Remove point')}</button>`:''}</div>
            <div class="fields"><label>${this.t('Bezug','Reference')}<select data-k="anchor">${this.options(ANCHORS,o.anchor)}</select></label>
            <label>${o.anchor==='time'?this.t('Uhrzeit','Time'):this.t('Wert','Value')}<input data-k="value" ${o.anchor==='time'?`type="time" value="${clock(o.value)}"`:`type="number" min="${low}" max="${high}" value="${o.value}"`} required></label>
            <label>${this.t('Helligkeit','Brightness')}<span><input data-k="level" type="number" min="1" max="100" required value="${o.level}"><small>%</small></span></label><label>${this.t('Lichtfarbe','Light colour')}<span><input data-k="kelvin" type="number" min="1000" max="10000" step="1" required value="${o.kelvin}"><small>K</small></span></label>
            ${current().colored?`<label>${this.t('Farbe','Colour')}<input data-k="color" type="color" value="${o.color||rgbHex(whiteRgb(o.kelvin))}"></label>`:''}</div>`
        }
        // The engine has the last word. The picture follows its result for the chosen day.
        const exact=()=>{
          clearTimeout(timer)
          timer=setTimeout(async()=>{
            if(!form.isConnected)return
            try{
              const p=current(),found=await this.call('curve',{profile:{...p,id:'vorschau',name:p.name||'Vorschau'},date:day})
              if(!form.isConnected)return
              api.error('')
              sun={sunrise:found.sunrise,sunset:found.sunset,elevation:found.elevation}
              paint()
            }catch(err){api.error(err)}
          },350)
        }
        const change=(focus)=>{paint();detail();exact();if(focus)svg.querySelector(`[data-i="${at}"]`)?.focus({preventScroll:true})}
        const move=(o,m,y)=>{
          if(o.anchor==='time')o.value=clamp(Math.round(m/5)*5,0,1435)
          else if(o.anchor==='sunrise'||o.anchor==='sunset')o.value=clamp(Math.round((m-(sun[o.anchor]??0))/5)*5,-360,360)
          if(mode==='level')o.level=clamp(Math.round((190-y)/1.7),1,100)
          else o.kelvin=clamp(Math.round((1800+(190-y)*5000/170)/50)*50,1800,6800)
        }
        let drag=null
        svg.onpointerdown=e=>{
          const i=e.target.dataset?.i
          if(i===undefined)return
          at=+i;drag=e.pointerId;svg.setPointerCapture(drag);e.preventDefault();paint();detail()
        }
        svg.onpointermove=e=>{
          if(drag!==e.pointerId)return
          const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
          move(draft.points[at],(pt.x-30)*1440/660,pt.y);paint();detail()
        }
        svg.onpointerup=svg.onpointercancel=()=>{if(drag!=null){drag=null;exact()}}
        svg.addEventListener('focusin',e=>{const i=e.target.dataset?.i;if(i!==undefined&&+i!==at){at=+i;detail();for(const c of svg.querySelectorAll('circle'))c.classList.toggle('chosen',+c.dataset.i===at)}})
        svg.onkeydown=e=>{
          const step={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],o=draft.points[at]
          if(!step||e.target.dataset?.i===undefined)return
          e.preventDefault()
          if(step[0])o.value=clamp(o.value+(['rising','setting'].includes(o.anchor)?step[0]/5:step[0]),...limits[o.anchor])
          else if(mode==='level')o.level=clamp(o.level+step[1],1,100)
          else o.kelvin=clamp(o.kelvin+50*step[1],1800,6800)
          change(true)
        }
        q('[data-point]').onchange=e=>{
          const k=e.target.dataset.k,o=draft.points[at]
          if(!k||!e.target.checkValidity()||e.target.value==='')return
          if(k==='anchor'){
            const m=Math.round(this.minuteOf(o,sun))
            o.anchor=e.target.value
            o.value=o.anchor==='time'?m:['sunrise','sunset'].includes(o.anchor)?clamp(m-Math.round(sun[o.anchor]??m),-360,360):0
          }else o[k]=k==='color'?e.target.value:k==='value'&&o.anchor==='time'?minutes(e.target.value):Math.round(Number(e.target.value))
          change()
        }
        q('[data-point]').addEventListener('click',e=>{if(e.target.dataset.kill!==undefined){draft.points.splice(at,1);at=Math.max(0,at-1);change()}})
        q('[data-new]').onclick=()=>{
          if(draft.points.length>=24)return api.error(this.t('Höchstens 24 Punkte.','At most 24 points.'))
          const v=this.sample(current(),time,sun)
          draft.points.push({anchor:'time',value:time,level:v.level,kelvin:v.kelvin,color:v.color||''});at=draft.points.length-1;change(true)
        }
        for(const b of form.querySelectorAll('[data-axis]'))b.onclick=()=>{mode=b.dataset.axis;for(const x of form.querySelectorAll('[data-axis]'))x.setAttribute('aria-pressed',String(x===b));paint()}
        q('[data-time]').oninput=e=>{time=+e.target.value;paint()}
        q('[data-day]').onchange=e=>{if(e.target.value){day=e.target.value;exact()}}
        q('[data-body]').addEventListener('change',()=>change())
        q('[data-try]').onclick=e=>this.busy(e.currentTarget,async()=>{
          const lights=[...q('[data-lamps]').querySelectorAll('.triggerList :checked')].map(n=>n.value),p=current()
          if(!lights.length)throw Error(this.t('Wähle Leuchten für die Vorschau.','Choose lights for the preview.'))
          await this.call('preview',{profile:{...p,id:'vorschau',name:p.name||'Vorschau'},minute:time,lights,seconds:30})
          api.error(this.t('Die Vorschau läuft. Danach kehrt der vorherige Zustand zurück.','The preview is running. The previous state returns afterwards.'))
        }).catch(api.error)
        paint();detail()
      }})
  }

  // Special functions
  functionsPage(){
    const state={off:['Aus','Off'],trial:['Probelauf','Trial'],live:['Aktiv','Active']}
    return `<div class="head"><h2>${this.t('Sonderfunktionen','Special functions')} · ${this.c.functions.length}</h2><button data-st="sub|7|library">${this.t('Vorlagen','Templates')}</button></div>
      <p>${this.t('Im Probelauf rechnet eine Funktion mit und zeigt ihr Ergebnis, schaltet aber nichts. Erst „Aktiv“ steuert Leuchten.','In the trial a function calculates and shows its result but switches nothing. Only “Active” controls lights.')}</p>
      <div class="grid">${this.c.functions.map(f=>{
        const live=this.run.functions[f.id]||{},spec=FUNCTIONS[f.type]
        return `<article class="studioCard"><div class="head"><h3>${esc(f.name)}</h3><small>${this.w(spec.l)}</small></div>
          <div class="segment" role="group" aria-label="${this.t('Betrieb','Operation')} · ${esc(f.name)}">${Object.entries(state).map(([k,n])=>`<button data-st="fnrun|${f.id}|${k}" aria-pressed="${f.run===k}">${this.w(n)}</button>`).join('')}</div>
          <p>${f.run==='off'?this.t('Ausgeschaltet','Switched off'):esc(this.note(live.note||'Bereit'))}${live.next&&f.run!=='off'&&!live.active?' · '+this.t('Start ','Starts ')+esc(live.next.slice(0,16).replace('T',' ')):''}</p>
          ${live.skipped&&f.run!=='off'?`<small>${esc(live.skipped.time.slice(5,16).replace('T',' '))} · ${esc(this.note(live.skipped.note))}</small>`:''}
          ${f.entity?`<small>${this.t('Auslöser','Trigger')}: ${this.name(f.entity)}</small>`:''}
          ${f.type==='replay'?`<small>${Object.keys(this.run.recorded).length} ${this.t('Leuchten mit Aufzeichnung','lights with a recording')}</small>`:''}
          <div>${f.run!=='off'&&(spec.manual||live.active)?`<button class="active" data-st="fnact|${f.id}|${live.active?0:1}">${live.active?this.t('Beenden','Stop'):this.t('Starten','Start')}</button>`:''}<button data-st="fn|${f.id}">${this.t('Bearbeiten','Edit')}</button></div></article>`
      }).join('')}</div>
      <article><h2>${this.t('Funktion hinzufügen','Add a function')}</h2>${Object.entries(FUNCTIONS).map(([k,f])=>`<button class="line" data-st="fn|new|${k}">${this.icon(f.icon)}<span><strong>${this.w(f.l)}</strong><small>${esc(this.w(f.text))}</small></span>${this.icon('chevron-right')}</button>`).join('')}</article>`
  }
  editFunction(id,type,draft){
    const old=this.c.functions.find(f=>f.id===id),kind=old?.type||draft?.type||type,spec=FUNCTIONS[kind]
    const value=old?clone(old):draft?clone(draft):{...clone(FN_DEFAULT[kind]),name:this.c.functions.some(f=>f.name===this.w(spec.l))?this.copyName('functions',this.w(spec.l)):this.w(spec.l),type:kind,run:'off',priority:0}
    this.form({title:old?.name||this.w(spec.l),intro:this.w(spec.text),value,list:[{k:'name',kind:'text',l:['Name','Name'],required:true},...spec.fields,num('priority',['Eigene Priorität (0 = Standard)','Own priority (0 = default)'],0,94,'',adv)],
      save:f=>this.put('functions',{...f,id:f.id||this.newId('functions',f.name),...(kind==='alarm'&&f.run!=='live'?{approved:false}:{})}),remove:old?()=>this.drop('functions',old.id):null})
  }

  // Activities and whole home
  activitiesPage(){
    const kinds=words(ACTIVITIES),areas=[...new Set(this.c.activities.map(a=>a.area))]
    return `<div class="head"><h2>${this.t('Raumaktivitäten','Room activities')}</h2><button class="active" data-st="activity|new">${this.icon('plus')}${this.t('Neue Aktivität','New activity')}</button></div>
      <p>${this.t('Eine Aktivität wie Lesen oder Kochen startet eine Szene, wechselt das Lichtprofil oder ändert die gewünschte Raumhelligkeit. Du wählst sie im Raum. Auf Wunsch erkennt ein Gerät sie, zum Beispiel der Fernseher.','An activity such as reading or cooking starts a scene, changes the light profile or the wanted light level. You choose it in the room. If you like, a device detects it, for example the TV.')}</p>
      ${areas.map(a=>`<article><h2>${esc(this.p.h.areas?.[a]?.name||a)}</h2>${this.c.activities.filter(x=>x.area===a).map(x=>{
        const on=this.run.activities[a]?.id===x.id
        return `<div class="line">${this.icon(on?'check':'play-outline')}<span><strong>${esc(x.name)}</strong><small>${[this.w(kinds[x.kind]),x.scene?this.c.scenes.find(s=>s.id===x.scene)?.name:'',x.profile?this.c.profiles.find(p=>p.id===x.profile)?.name:'',x.lux?x.lux+' lx':'',span(x.minutes*60,this.en)].filter(Boolean).map(esc).join(' · ')}</small></span><span class="lineEnd"><button data-st="act|${esc(a)}|${on?'':x.id}" aria-pressed="${on}">${on?this.t('Beenden','Stop'):this.t('Wählen','Choose')}</button><button data-st="activity|${x.id}">${this.t('Bearbeiten','Edit')}</button></span></div>`
      }).join('')}</article>`).join('')||`<article><p>${this.t('Noch keine Aktivität.','No activity yet.')}</p></article>`}`
  }
  editActivity(id){
    const old=this.c.activities.find(a=>a.id===id)
    this.form({title:old?.name||this.t('Neue Aktivität','New activity'),value:old?clone(old):{name:'',area:'',kind:'read',scene:'',profile:'',lux:0,minutes:120,entity:'',state:'on'},
      list:[pick('kind',['Aktivität','Activity'],ACTIVITIES),{k:'name',kind:'text',l:['Name','Name'],required:true},{k:'area',kind:'area',l:['Raum','Room'],required:true},{k:'scene',kind:'scene',l:['Szene starten','Start a scene']},{k:'profile',kind:'profile',l:['Lichtprofil verwenden','Use a light profile']},num('minutes',['Endet nach','Ends after'],1,1440,'min'),
        num('lux',['Gewünschte Raumhelligkeit (0 = unverändert). Braucht die erweiterte Tageslichtregelung.','Wanted light level (0 = unchanged). Needs the advanced daylight control.'],0,20000,'lx',adv),entity('entity',['Automatisch erkennen über','Detect automatically with'],'media_player|binary_sensor|input_boolean|switch|sensor|input_select',adv),{k:'state',kind:'text',l:['bei diesem Zustand','in this state'],adv:true}],
      save:a=>{
        if(!a.scene&&!a.profile&&!a.lux)throw Error(this.t('Wähle eine Szene, ein Lichtprofil oder eine Raumhelligkeit.','Choose a scene, a light profile or a light level.'))
        return this.put('activities',{...a,id:a.id||this.newId('activities',a.area+'-'+a.name)})
      },remove:old?()=>this.drop('activities',old.id):null,
      ready:({form})=>{form.querySelector('[data-f=kind] select').onchange=e=>{const field=form.querySelector('[data-f=name] input');if(!field.value||ACTIVITIES.some(a=>a.includes(field.value)))field.value=e.target.selectedOptions[0].textContent}}})
  }
  homePage(){
    const states=words(STATES)
    return `<div class="head"><h2>${this.t('Ganzes Haus','Whole home')}</h2></div><p>${this.t('Eine Hausaktion erscheint in der Übersicht unter „Schnellzugriff“, sobald du sie freigibst. Vorher schaltet sie nichts.','A whole-home action appears on the overview under quick actions once you release it. Before that it switches nothing.')}</p>
      ${HOME.some(([k])=>this.data.home[k].active)&&!this.p.overviewConfig().widgets.includes('actions')?`<article><p>${this.t('Deine Übersicht zeigt den Baustein „Schnellzugriff“ noch nicht.','Your overview does not show the section “Quick actions” yet.')}</p><button data-home="edit">${this.t('Übersicht bearbeiten','Edit overview')}</button></article>`:''}
      <div class="grid">${HOME.map(([k,de,en,glyph])=>{
        const a=this.data.home[k],set=Object.entries(a.states).map(([s,on])=>this.w(states[s])+(on?this.t(' ein',' on'):this.t(' aus',' off')))
        return `<article class="studioCard"><div class="head"><h3>${this.icon(glyph)} ${this.t(de,en)}</h3><small>${a.active?this.t('Freigegeben','Released'):this.t('Nicht freigegeben','Not released')}</small></div>
          <p>${[a.off.length?this.t('Schaltet aus: ','Switches off: ')+a.off.map(t=>this.target(t)).join(', '):'',a.except.length?this.t('Ausgenommen: ','Except: ')+a.except.map(t=>this.target(t)).join(', '):'',a.scene?this.t('Szene: ','Scene: ')+esc(this.c.scenes.find(s=>s.id===a.scene)?.name):'',set.join(', ')].filter(Boolean).join('<br>')||'–'}</p>
          <div>${a.active?`<button class="active" data-st="home|${k}">${this.t('Ausführen','Run')}</button>`:''}<button data-st="homeEdit|${k}">${this.t('Einrichten','Set up')}</button></div></article>`
      }).join('')}</div>`
  }
  editHome(key){
    const a=clone(this.data.home[key]),row=HOME.find(h=>h[0]===key),choice=[['','Unverändert','Unchanged'],['on','Einschalten','Switch on'],['off','Ausschalten','Switch off']]
    for(const [s] of STATES)a['state_'+s]=s in a.states?a.states[s]?'on':'off':''
    this.form({title:this.t(row[1],row[2]),value:a,list:[flag('active',['Freigeben und im Schnellzugriff anbieten','Release and offer in the quick actions']),targets('off',['Ausschalten','Switch off']),targets('except',['Davon ausgenommen, zum Beispiel Aquarium oder Flur','Except, for example aquarium or hall']),{k:'scene',kind:'scene',l:['Danach diese Szene starten','Then start this scene']},...STATES.filter(s=>s[0]!=='away').map(([s,de,en])=>pick('state_'+s,[de,en],choice,adv))],
      save:v=>{
        const states={}
        for(const [s] of STATES){if(v['state_'+s])states[s]=v['state_'+s]==='on';delete v['state_'+s]}
        return this.save({home:{...this.c.home,[key]:{...v,states}}})
      }})
  }

  // Quick actions
  shortcutText(s){
    const list=l=>l.map(t=>this.target(t)).join(', '),does={toggle:['Umschalten','Toggle'],on:['Einschalten','Switch on'],off:['Ausschalten','Switch off']}
    if(s.kind==='light')return this.w(does[s.do])+': '+list(s.targets)+(s.except.length?' · '+this.t('ohne ','without ')+list(s.except):'')+(s.do==='off'?'':(s.level?` · ${s.level} %`:'')+(s.color?' · '+this.t('Farbe','colour'):s.kelvin?` · ${s.kelvin} K`:''))
    if(s.kind==='scene')return this.t('Szene: ','Scene: ')+esc(this.c.scenes.find(x=>x.id===s.scene)?.name)
    if(s.kind==='function')return this.t('Sonderfunktion: ','Special function: ')+esc(this.c.functions.find(x=>x.id===s.function)?.name)
    if(s.kind==='state')return this.w(words(STATES)[s.state])+': '+this.w(does[s.do])
    return this.name(s.entity)+(this.p.h.states[s.entity]?'':this.t(' · fehlt',' · missing'))
  }
  quickPage(){
    const rows=this.p.quickList(),hidden=new Set(this.quick.hidden),waiting=HOME.filter(([k])=>!this.data.home[k].active)
    const fixed={'rooms:off':this.t('Schaltet alle Leuchten der angezeigten Räume aus','Switches off all lights in the shown rooms'),'rooms:on':this.t('Schaltet alle Leuchten der angezeigten Räume ein','Switches on all lights in the shown rooms')}
    const about=q=>{
      const [kind,id]=[q.key.slice(0,q.key.indexOf(':')),q.key.slice(q.key.indexOf(':')+1)]
      if(kind==='own')return [this.shortcutText(this.c.shortcuts.find(s=>s.id===id)),`shortcutEdit|${id}`,this.t('Bearbeiten','Edit')]
      if(kind==='home'){
        const a=this.data.home[id]
        return [[a.off.length?this.t('Schaltet aus: ','Switches off: ')+a.off.map(t=>this.target(t)).join(', '):'',a.scene?this.t('Szene: ','Scene: ')+esc(this.c.scenes.find(s=>s.id===a.scene)?.name):''].filter(Boolean).join(' · ')||this.t('Hausaktion','Whole-home action'),`homeEdit|${id}`,this.t('Bearbeiten','Edit')]
      }
      return kind==='rooms'?[fixed[q.key],`shortcutFrom|${id}`,this.t('Anpassen','Customise')]:[this.t('Stellt den Hausmodus um','Changes the home mode')]
    }
    return this.backBar()+`<div class="head"><h2>${this.t('Schnellzugriff','Quick actions')}</h2><button class="active" data-st="shortcutEdit|new">${this.icon('plus')}${this.t('Schnellzugriff hinzufügen','Add quick action')}</button></div>
      <p>${this.t('Diese Knöpfe stehen auf der Übersicht im Baustein „Schnellzugriff“. Das Auge blendet einen Knopf ein oder aus.','These buttons are in the section “Quick actions” on the overview. The eye shows or hides a button.')}</p>
      ${this.p.overviewConfig().widgets.includes('actions')?'':`<article><p>${this.t('Deine Übersicht zeigt den Baustein „Schnellzugriff“ noch nicht.','Your overview does not show the section “Quick actions” yet.')}</p><button data-home="edit">${this.t('Übersicht bearbeiten','Edit overview')}</button></article>`}
      <article class="quickRows">${rows.map((q,i)=>{
        const [text,edit,word]=about(q),off=hidden.has(q.key),key=esc(q.key)
        return `<div class="line ${off?'quickOff':''}">${this.icon(q.icon)}<span><strong>${q.label}</strong><small>${text}${off?' · '+this.t('Ausgeblendet','Hidden'):''}</small></span><span class="lineEnd">
          <button data-st="quickMove|${key}|-1" ${i?'':'disabled'} aria-label="${this.t('Nach vorn','Move earlier')} · ${q.label}">${this.icon('arrow-up')}</button><button data-st="quickMove|${key}|1" ${i<rows.length-1?'':'disabled'} aria-label="${this.t('Nach hinten','Move later')} · ${q.label}">${this.icon('arrow-down')}</button>
          <button data-st="quickHide|${key}|${off?0:1}" aria-pressed="${!off}" aria-label="${this.t('Anzeigen','Show')} · ${q.label}">${this.icon(off?'eye-off-outline':'eye-outline')}</button>${edit?`<button data-st="${edit}" aria-label="${word} · ${q.label}">${word}</button>`:''}</span></div>`
      }).join('')}</article>
      ${waiting.length?`<article><h3>${this.t('Fertige Hausaktionen','Ready-made whole-home actions')}</h3><p>${this.t('Sie erscheinen oben, sobald du sie eingerichtet und freigegeben hast.','They appear above once you have set them up and released them.')}</p>${waiting.map(([k,de,en,glyph])=>`<button class="line" data-st="homeEdit|${k}">${this.icon(glyph)}<span><strong>${this.t(de,en)}</strong></span>${this.icon('chevron-right')}</button>`).join('')}</article>`:''}`
  }
  // from names a built-in button. The own one takes its place, the built-in one is hidden and can be shown again.
  editShortcut(id,from=''){
    const old=this.c.shortcuts.find(s=>s.id===id),value=clone(old||SHORTCUT),startable=this.c.functions.filter(f=>STARTABLE.includes(f.type)&&(f.run!=='off'||f.id===old?.function))
    if(from)Object.assign(value,{name:from==='off'?this.t('Räume aus','Rooms off'):this.t('Räume an','Rooms on'),icon:from==='off'?'lightbulb-off-outline':'lightbulb-group-outline',do:from,targets:this.p.homeRooms().shown.filter(r=>r.area).map(r=>({type:'area',id:r.area}))})
    const kinds=[['light','Leuchten schalten','Switch lights'],['scene','Szene starten','Start a scene'],['function','Sonderfunktion starten','Start a special function'],['state','Hauszustand ändern','Change a house state'],['entity','Skript, Szene oder Schalter aus Home Assistant','Script, scene or switch from Home Assistant']]
      .filter(([k])=>k===value.kind||(k!=='scene'||this.c.scenes.length)&&(k!=='function'||startable.length))
    const light={kind:['light']},lit={kind:['light'],do:['toggle','on']}
    const list=[{k:'name',kind:'text',l:['Name','Name'],required:true},pick('kind',['Was soll passieren?','What should happen?'],kinds),
      pick('do',['Beim Antippen','When tapped'],[['toggle','Umschalten','Toggle'],['on','Einschalten','Switch on'],['off','Ausschalten','Switch off']],{when:{kind:['light','state']}}),
      targets('targets',['Räume oder Leuchten','Rooms or lights'],{required:true,when:light}),num('level',['Helligkeit (0 = unverändert)','Brightness (0 = unchanged)'],0,100,'%',{when:lit}),{...TONE,when:lit},
      {k:'scene',kind:'scene',l:['Szene. Nochmal antippen beendet sie.','Scene. Tapping again ends it.'],required:true,when:{kind:['scene']}},
      pick('function',['Sonderfunktion. Nochmal antippen beendet sie.','Special function. Tapping again ends it.'],[['','Auswählen','Choose'],...startable.map(f=>[f.id,f.name])],{required:true,when:{kind:['function']}}),
      pick('state',['Hauszustand','House state'],[['','Auswählen','Choose'],...STATES.filter(s=>s[0]!=='away')],{required:true,when:{kind:['state']}}),
      entity('entity',['Skript, Szene, Taster oder Schalter','Script, scene, button or switch'],'script|scene|button|input_button|input_boolean|switch',{required:true,when:{kind:['entity']}}),
      {k:'icon',kind:'icon',l:['Symbol','Icon']},flag('household',['Auch Benutzern ohne Admin-Rechte zeigen, wenn die Bedienung im Haushalt freigegeben ist','Also show to users without administrator rights if use by the household is released']),
      targets('except',['Davon ausgenommen','Except'],{adv:true,when:light})]
    this.form({title:old?.name||this.t('Neuer Schnellzugriff','New quick action'),value,list,
      intro:from?this.t('Daraus wird ein eigener Knopf an derselben Stelle. Der eingebaute Knopf wird ausgeblendet. Neue Räume kommen hier nicht von selbst dazu.','This becomes your own button in the same place. The built-in button is hidden. New rooms are not added here by themselves.'):'',
      save:v=>{
        const item={...SHORTCUT,name:v.name,kind:v.kind,icon:v.icon,household:v.household,...Object.fromEntries(SHORTCUT_USES[v.kind].map(k=>[k,v[k]])),id:id||this.newId('shortcuts',v.name)}
        if(v.kind==='light'&&v.do==='off')Object.assign(item,{level:0,kelvin:0,color:''})
        const key='own:'+item.id,{order,hidden}=this.quick,shortcuts=old?this.c.shortcuts.map(s=>s.id===id?item:s):[...this.c.shortcuts,item]
        if(old)return this.save({shortcuts})
        const rest=this.p.quickList().map(q=>q.key),builtin='rooms:'+from
        return this.save({shortcuts,quick:from?{order:rest.flatMap(k=>k===builtin?[key,k]:[k]),hidden:[...new Set([...hidden.filter(k=>k!==key),builtin])]}:{order:order.filter(k=>k!==key),hidden:hidden.filter(k=>k!==key)}})
      },remove:old?()=>{
        const rest=l=>l.filter(k=>k!=='own:'+id)
        return this.save({shortcuts:this.c.shortcuts.filter(s=>s.id!==id),quick:{order:rest(this.quick.order),hidden:rest(this.quick.hidden)}})
      }:null})
  }

  // Templates
  libraryPage(){
    return `<div class="head"><h2>${this.t('Vorlagen','Templates')}</h2></div><p>${this.t('Eine Vorlage stellt ein paar Fragen und legt normale, änderbare Einstellungen an. Sonderfunktionen starten im Probelauf und schalten noch nichts.','A template asks a few questions and creates ordinary settings that you can change. Special functions start as a trial and switch nothing yet.')}</p>
      <article>${this.data.library.map(t=>`<button class="line" data-st="template|${t.key}">${this.icon(LIBRARY_ICON[t.key])}<span><strong>${esc(this.en?LIBRARY_EN[t.key][0]:t.name)}</strong><small>${esc(this.en?LIBRARY_EN[t.key][1]:t.text)}</small></span>${this.icon('chevron-right')}</button>`).join('')}</article>`
  }
  editTemplate(key){
    const t=this.data.library.find(x=>x.key===key),l=f=>[f.label,FIELD_EN[f.label]||f.label]
    const list=t.fields.map(f=>{
      const base={k:f.key,l:l(f),required:f.required},units={Tage:['Tage','days'],fach:['-fach','times']}
      return {zone:{...base,kind:'zone'},area:{...base,kind:'area'},areas:{...base,kind:'targets',types:['area'],raw:'id'},lights:{...base,kind:'entities',domains:'light'},presence:{...base,kind:'entities',domains:'binary_sensor|input_boolean'},players:{...base,kind:'entities',domains:'media_player|binary_sensor'},
        door:{...base,kind:'entity',domains:'binary_sensor'},lux:{...base,kind:'entity',domains:'sensor'},trigger:{...base,kind:'entity',domains:'binary_sensor|input_boolean|switch'},days:{...base,kind:'days'},time:{...base,kind:'time'},color:{...base,kind:'color'},
        number:{...base,kind:'number',min:f.min,max:f.max,unit:units[f.unit]||f.unit},rooms:{...base,kind:'rows',min:2,add:['Raum hinzufügen','Add room'],blank:{area:'',sensors:[]},fields:[{k:'area',kind:'area',l:['Raum','Room'],required:true},entities('sensors',['Bewegungsmelder','Motion sensors'],'binary_sensor|input_boolean',{required:true})]}}[f.kind]
    })
    if(key==='path'){
      // The order of the lamps matters here, so they are chosen one after another.
      const at=list.findIndex(f=>f.k==='lights')
      list[at]={...list[at],kind:'rows',min:1,add:['Leuchte hinzufügen','Add light'],blank:{id:''},raw:'id',fields:[entity('id',['Leuchte','Light'],'light',{required:true})]}
    }
    const value=Object.fromEntries(t.fields.map(f=>[f.key,f.default??(key==='path'&&f.key==='lights'?[{id:''}]:f.kind==='rooms'?[{area:'',sensors:[]},{area:'',sensors:[]}]:['lights','presence','players','areas','days'].includes(f.kind)?[]:'')]))
    const zones=t.fields.some(f=>f.kind==='zone')
    this.form({title:this.en?LIBRARY_EN[key][0]:t.name,intro:this.en?LIBRARY_EN[key][1]:t.text,value,list,button:this.t('Prüfen und anlegen','Check and create'),
      extra:zones&&!this.p.data.zones.length?`<p role="status">${this.t('Diese Vorlage braucht eine Zone. Lege zuerst eine an.','This template needs a zone. Create one first.')}</p>`:'',
      save:async v=>{
        for(const f of list)if(f.raw)v[f.k]=v[f.k].map(x=>x.id)
        const built=await this.call('draft',{template:key,values:v}),lines=built.summary.map(s=>this.w(SECTIONS[s.section])+': '+[...s.added,...s.changed].join(', ')).join('\n')
        const manual=zones&&!this.p.data.zones.some(z=>z.name===v.zone&&(z.auto||z.trial))?'\n\n'+this.t('Die Zone ist noch manuell. Starte dort danach die Simulation oder die Automatik.','The zone is still manual. Start the simulation or automation there afterwards.'):''
        if(!confirm(this.t('Diese Einstellungen anlegen?','Create these settings?')+'\n\n'+lines+manual))return false
        await this.save(built.changes)
        this.at[7]=built.changes.functions?'functions':'library'
      }})
  }

  // Zone: advanced presence, daylight and return
  zoneInfo(name,sub){
    if(!this.data)return ''
    const live=this.run.zones[name]||{},cfg=this.c.zones[name]||{},rows=[]
    const phases={occupied:['Belegt','Occupied'],latched:['Belegt, Tür seit der letzten Bewegung zu','Occupied, door closed since the last movement'],hold:['Nachlauf','Follow-up time'],warn:['Schaltet gleich aus','Switches off soon'],clear:['Frei','Free'],unknown:['Melder nicht erreichbar','Sensor unavailable']}
    if(sub===3&&live.presence)rows.push(this.w(phases[live.presence.phase])+(live.presence.remaining>0?' · '+span(live.presence.remaining,this.en):''),...live.presence.rows.map(r=>this.name(r.entity)+' · '+({on:this.t('aktiv','active'),off:this.t('frei','free')}[r.value]||this.t('nicht erreichbar','unavailable'))))
    if(sub===4&&live.profile)rows.push(this.t('Lichtprofil','Light profile')+' · '+esc(live.profile.name)+(live.profile.level?' · '+live.profile.level+' %':'')+(live.profile.kelvin?' · '+live.profile.kelvin+' K':''))
    if(sub===5&&live.lux)rows.push(this.t('Gemessen','Measured')+' · '+(live.lux.value==null?'–':Math.round(live.lux.value)+' lx')+' · '+this.t('Ziel','Target')+' '+Math.round(live.lux.target)+' ± '+live.lux.band+' lx',...(live.lux.daylight!=null&&cfg.lux?.contribution?[this.t('Davon geschätztes Tageslicht','Estimated daylight in it')+' · '+Math.round(live.lux.daylight)+' lx']:[]),...(live.shutter?.position!=null?[this.t('Rollladen','Shutter')+' · '+live.shutter.position+' %']:[]),...[['opens',this.t('Rollladen öffnet voraussichtlich','Shutter is expected to open')],['closes',this.t('Rollladen schließt voraussichtlich','Shutter is expected to close')]].filter(([k])=>live.shutter?.[k]).map(([k,label])=>label+' · '+new Date(live.shutter[k]).toLocaleString(this.en?'en':'de',{weekday:'short',hour:'2-digit',minute:'2-digit'})))
    if(sub===5&&live.ahead)rows.push('<strong>'+this.t('Der Rollladen schließt gleich. Das Licht wird schon heller, wenn der Raum belegt ist.','The shutter closes soon. The light already gets brighter if the room is occupied.')+'</strong>')
    if(sub===5&&cfg.lux?.ahead&&!live.shutter?.closes&&!live.shutter?.opens)rows.push(this.t('Shutter Captain meldet für diesen Rollladen keine geplante Fahrt. Prüfe dort die Freigabe „Status, Fensterkontakt, Sperren und Zeitprofil teilen“.','Shutter Captain reports no planned move for this shutter. Check the release “Share status, contact, locks and schedule” there.'))
    const label={3:['Erweiterte Anwesenheit','Advanced presence'],4:['Lichtprofile','Light profiles'],5:['Erweiterte Tageslichtregelung','Advanced daylight control'],8:['Rückkehr nach Handbedienung','Return after manual control']}[sub]
    if(!label)return ''
    return `${rows.map(r=>`<p>${r}</p>`).join('')}<button data-st="${sub===4?'open|10|profiles':'zone|'+esc(name)+'|'+{3:'presence',5:'lux',8:'release'}[sub]}">${this.w(label)}</button>`
  }
  editZone(name,part){
    const cfg=this.c.zones[name]||{},defaults={presence:ZONE_DEFAULT.presence,lux:ZONE_DEFAULT.lux,release:{own:!!cfg.release,...(cfg.release||this.c.release)}}
    const store=value=>{
      const zone={...cfg}
      if(value)zone[part]=value;else delete zone[part]
      const zones={...this.c.zones,[name]:zone}
      if(!Object.keys(zone).length)delete zones[name]
      return this.save({zones})
    }
    if(part==='release')return this.form({title:name+' · '+this.t('Rückkehr nach Handbedienung','Return after manual control'),intro:this.t('Wann übernimmt die Automatik dieser Zone wieder, nachdem jemand das Licht bedient hat?','When does the automation of this zone take over again after somebody used the light?'),value:{own:defaults.release.own,rule:{mode:defaults.release.mode,minutes:defaults.release.minutes}},
      list:[flag('own',['Eigene Einstellung für diese Zone','Own setting for this zone']),{k:'rule',kind:'release',l:['Automatik übernimmt wieder','Automation takes over again']}],save:v=>store(v.own?v.rule:null)})
    const z=this.p.data.zones.find(x=>x.name===name)
    this.form({title:name+' · '+this.t(part==='lux'?'Erweiterte Tageslichtregelung':'Erweiterte Anwesenheit',part==='lux'?'Advanced daylight control':'Advanced presence'),value:clone({...defaults[part],...cfg[part]}),list:part==='lux'?LUX:PRESENCE,
      intro:part==='lux'?this.t('Hält die gewünschte Raumhelligkeit. Ist auch ein Lichtprofil aktiv, gibt es die Obergrenze vor.','Keeps the wanted light level. If a light profile is active too, it sets the upper limit.'):this.t('Mehrere Melder, ein mitwachsender Nachlauf und eine Vorwarnung. Der erste Präsenzsensor kommt aus der Zone.','Several sensors, a growing follow-up time and a warning. The first presence sensor comes from the zone.'),
      extra:part==='lux'?`<p>${this.t('Miss am besten bei wenig Tageslicht, wie viel die Leuchten zum Messwert beitragen. Sie gehen dafür kurz aus und voll an.','Measure at low daylight how much the lights add to the reading. They briefly go off and fully on.')}</p><button type="button" data-measure>${this.icon('white-balance-sunny')}${this.t('Anteil der Leuchten messen','Measure the share of the lights')}</button>`:'',
      save:store,remove:cfg[part]?()=>store(null):null,
      ready:api=>{
        const b=api.form.querySelector('[data-measure]')
        if(b)b.onclick=()=>this.busy(b,async()=>{
          if(!z.lux&&!cfg.lux?.sensors?.length)throw Error(this.t('Speichere zuerst einen Helligkeitssensor.','Save a light sensor first.'))
          if(!confirm(this.t('Die Leuchten der Zone gehen etwa 20 Sekunden aus und dann 20 Sekunden voll an. Jetzt messen?','The lights of the zone go off for about 20 seconds and then fully on for 20 seconds. Measure now?')))return
          api.error(this.t('Messung läuft, etwa 40 Sekunden …','Measuring, about 40 seconds …'))
          const m=await this.call('calibrate',{zone:name})
          api.write({...api.read(),contribution:m.contribution})
          for(const d of api.form.querySelectorAll('details.advanced'))d.open=true
          api.error(this.t(`Gemessen: ${m.off} lx aus, ${m.full} lx voll. Der Anteil ist eingetragen. Bitte speichern.`,`Measured: ${m.off} lx off, ${m.full} lx full. The share is filled in. Please save.`))
        }).catch(api.error)
      }})
  }

  // Findings, suggestions, log and energy
  finding(f,table){
    const [title,text,go]=table[f.code]||[[f.code,f.code],['','']],zone=f.zone&&this.p.data.zones.findIndex(z=>z.name===f.zone)
    const facts=[f.zone,f.user,f.first&&f.second?f.first+' / '+f.second:f.first,f.entity?this.p.h.states[f.entity]?.attributes?.friendly_name||f.entity:'',f.text].filter(Boolean).map(esc)
    if(f.lights?.length)facts.push(f.lights.slice(0,5).map(id=>this.name(id)).join(', ')+(f.count>5?' +'+(f.count-5):''))
    const action=go==='profiles'?`data-st="open|10|profiles"`:f.zone&&zone>=0?`data-st="goto|${esc(f.zone)}"`:''
    return `<div class="event finding ${f.level}"><strong>${this.icon({error:'close',warning:'bell-outline',info:'eye-outline'}[f.level])}${this.w(title)}</strong><p>${facts.join(' · ')}</p><small>${esc(this.w(text))}${f.value!=null?' · '+esc(f.value):''}${f.days?' · '+f.days+this.t(' Tage',' days'):''}</small>${action?`<div><button ${action}>${this.t('Ansehen','Open')}</button></div>`:''}</div>`
  }
  healthPage(){
    if(!this.check)return `<article><p>${this.t('Wird geprüft …','Checking …')}</p></article>`
    const list=this.check.findings,n=l=>list.filter(f=>f.level===l).length
    return `<article><h2>${this.t('Hinweise','Findings')}</h2><p>${list.length?this.t(`${n('error')} Fehler, ${n('warning')} Warnungen, ${n('info')} Hinweise`,`${n('error')} errors, ${n('warning')} warnings, ${n('info')} notes`):this.t('Keine Auffälligkeiten bei Leuchten, Sensoren und Einstellungen.','Nothing unusual with lights, sensors and settings.')}</p>${list.slice(0,60).map(f=>this.finding(f,FINDINGS)).join('')}${list.length>60?`<p>+${list.length-60}</p>`:''}</article>`
  }
  advicePage(){
    if(!this.check)return `<article><p>${this.t('Wird geprüft …','Checking …')}</p></article>`
    return `<article><h2>${this.t('Empfehlungen','Suggestions')}</h2><p>${this.t('Aus lokalen Messwerten abgeleitet. Es ändert sich nichts von selbst.','Derived from local readings. Nothing changes by itself.')}</p>${this.check.advice.map(f=>this.finding(f,ADVICE)).join('')||`<p>${this.t('Zurzeit keine Empfehlung.','No suggestion at the moment.')}</p>`}</article>`
  }
  logPage(){
    const classes=words(CLASSES)
    return `<article><h2>${this.t('Szenen und Sonderfunktionen','Scenes and special functions')}</h2><p>${this.t(`Aufbewahrung ${this.c.log.days} Tage, höchstens ${this.c.log.entries} Einträge.`,`Kept for ${this.c.log.days} days, at most ${this.c.log.entries} entries.`)}</p>
      ${this.data.log.slice(0,200).map(r=>`<div class="event"><small>${esc(r.time.slice(0,19).replace('T',' '))} · ${this.w(classes[r.cls])}${r.trial?' · '+this.t('Probelauf','Trial'):''}${r.error?' · '+this.t('Fehler','Error'):''}</small><h3>${r.name.startsWith('light.')?this.name(r.name):esc(this.note(r.name))}${r.action?' · '+esc(this.note(r.action)):''}</h3><p>${esc(this.note(r.text))}${r.detail?'<br>'+esc(r.detail):''}${r.lights.length?'<br>'+r.lights.map(id=>this.name(id)).join(', ')+(r.count>r.lights.length?' +'+(r.count-r.lights.length):''):''}</p></div>`).join('')||`<p>${this.t('Noch kein Eintrag','No entry yet')}</p>`}</article>`
  }
  lampsPage(){
    const e=this.energy
    if(!e)return `<article><p>${this.t('Wird geladen …','Loading …')}</p></article>`
    const sum=k=>e.rows.reduce((s,r)=>s+(r[k]||0),0),n=(v,d=1)=>v==null?'–':v.toLocaleString(this.p.language,{maximumFractionDigits:d,minimumFractionDigits:d}),known=e.rows.some(r=>r.kwh)
    return `<article><div class="head"><h2>${this.t('Laufzeit je Leuchte','Running time per light')}</h2><select data-st-pick="month" aria-label="${this.t('Monat','Month')}">${(e.months.length?e.months:[e.month]).map(m=>`<option ${m===e.month?'selected':''}>${m}</option>`).join('')}</select></div>
      <p>${this.t(`Laufzeit ist gemessen, sobald die Leuchte zu einer Zone gehört. Verbrauch ist aus Nennleistung und Helligkeit berechnet. Die Einsparung ist eine Schätzung gegenüber gleicher Laufzeit mit ${e.reference} % Helligkeit.`,`Running time is measured once the light belongs to a zone. Consumption is calculated from rated power and brightness. The saving is an estimate compared with the same running time at ${e.reference} % brightness.`)}</p>
      ${known?`<div class="readings"><span>${this.t('Berechnet','Calculated')} ${n(sum('kwh'),2)} kWh</span><span>${this.t('Geschätzt gespart','Estimated saving')} ${n(sum('saved'),2)} kWh</span>${sum('cost')?`<span>${this.t('Kosten','Cost')} ${n(sum('cost'),2)} €</span>`:''}</div>`:''}
      ${e.rows.length?`<div class="tableWrap"><table><thead><tr><th>${this.t('Leuchte','Light')}</th><th>${this.t('Stunden','Hours')}</th><th>${this.t('Eingeschaltet','Switched on')}</th><th>${this.t('Im Mittel','On average')}</th><th>kWh</th><th>${this.t('Gespart ca.','Saved approx.')}</th></tr></thead><tbody>${e.rows.slice(0,200).map(r=>`<tr><td>${this.name(r.id)}</td><td>${n(r.hours)}</td><td>${r.starts}×</td><td>${r.average==null?'–':Math.round(r.average)+' min'}</td><td>${n(r.kwh,2)}</td><td>${n(r.saved,2)}</td></tr>`).join('')}</tbody></table></div>`:`<p>${this.t('Noch keine Daten in diesem Monat.','No data in this month yet.')}</p>`}</article>`
  }

  // Simulator
  simInputs(){
    const ids=new Set()
    for(const z of this.p.data.zones)if(z.auto||z.trial)[z.presence,...z.extra||[],z.lux].forEach(e=>e&&ids.add(e))
    for(const z of Object.values(this.c.zones))for(const part of [z.presence,z.lux])if(part?.active)part.sensors.forEach(s=>ids.add(s.entity))
    for(const f of this.c.functions)[...(f.sensors||[]),...(f.players||[]),f.entity,...(f.triggers||[]).map(t=>t.entity),...(f.rooms||[]).flatMap(r=>r.sensors)].forEach(e=>e&&ids.add(e))
    return [...ids].filter(id=>this.p.h.states[id]).sort((a,b)=>this.name(a).localeCompare(this.name(b)))
  }
  simulatorPage(){
    const s=this.sim,now=this.run.time,v=(k,d)=>s[k]??d
    const inputs=this.simInputs(),states=words(STATES)
    return `<article><h2>${this.t('Simulator','Simulator')}</h2><p>${this.t('Was würde passieren? Der Simulator rechnet mit denselben Regeln wie der echte Betrieb. Er schaltet nichts und speichert nichts.','What would happen? The simulator uses the same rules as real operation. It switches and stores nothing.')}</p>
      <form id="simulator"><div class="fields"><label>${this.t('Datum','Date')}<input type="date" name="date" value="${v('date',now.slice(0,10))}" required></label><label>${this.t('Uhrzeit','Time')}<input type="time" name="time" value="${v('time',now.slice(11,16))}" required></label>
      <label>${this.t('Nur diesen Bereich zeigen','Only show this area')}<select name="target"><option value="">${this.t('Alles','Everything')}</option>${this.targetList(['floor','area','zone','group']).map(([k,n,rows])=>`<optgroup label="${esc(n)}">${rows.map(([id,l])=>`<option value="${esc(k+'|'+id)}" ${v('target')===k+'|'+id?'selected':''}>${esc(l)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>${this.t('Zu Hause','At home')}<select name="home">${this.options([['yes','Jemand ist da','Somebody is home'],['no','Niemand ist da','Nobody is home'],['','Unbekannt','Unknown']],v('home','yes'))}</select></label></div>
      <fieldset><legend>${this.t('Hauszustand','House state')}</legend><div class="days">${STATES.filter(x=>x[0]!=='away').map(([k])=>`<label><input type="checkbox" name="house" value="${k}" ${v('house',[]).includes(k)?'checked':''}>${this.w(states[k])}</label>`).join('')}</div></fieldset>
      ${inputs.length?`<fieldset><legend>${this.t('Sensoren annehmen','Assume sensors')}</legend><div class="fields simInputs">${inputs.slice(0,60).map(id=>{
        const state=this.p.h.states[id],own=v('assume',{})[id]??'',player=id.startsWith('media_player.'),binary=/^(binary_sensor|input_boolean|switch)\./.test(id),press=PRESS.test(id),person=/^(person|device_tracker)\./.test(id)
        const list=player?[['playing','Wiedergabe','Playing'],['paused','Pause','Paused'],['idle','Aus','Off']]:person?[['home','Zu Hause','Home'],['not_home','Abwesend','Away']]:binary?[['on','Aktiv','Active'],['off','Nicht aktiv','Not active']]:press?[['pressed','Gedrückt','Pressed']]:null
        return `<label>${this.name(id)}${list?`<select data-assume="${esc(id)}">${this.options([['','Wie jetzt · '+(list.find(x=>x[0]===state.state)?.[1]||state.state),'As now · '+(list.find(x=>x[0]===state.state)?.[2]||state.state)],...list,['unavailable','Nicht erreichbar','Unavailable']],own)}</select>`:`<input data-assume="${esc(id)}" type="text" maxlength="60" placeholder="${this.t('wie jetzt','as now')} · ${esc(state.state)}" value="${esc(own)}">`}</label>`
      }).join('')}</div></fieldset>`:''}
      <details class="advanced"><summary>${this.t('Weitere Annahmen','More assumptions')}</summary><div class="fields"><label>${this.t('Szene läuft','Scene is running')}<select name="scene"><option value="">${this.t('Keine','None')}</option>${this.c.scenes.map(x=>`<option value="${x.id}" ${v('scene')===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label>${this.t('Sonderfunktion auslösen','Trigger a special function')}<select name="function"><option value="">${this.t('Keine','None')}</option>${this.c.functions.map(x=>`<option value="${x.id}" ${v('function')===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label>${this.t('Sonnenhöhe in Grad (leer = berechnet)','Sun height in degrees (empty = calculated)')}<input type="number" name="elevation" min="-90" max="90" value="${v('elevation','')}"></label>
        <label class="check"><input type="checkbox" name="dark" ${v('dark',true)?'checked':''}><span>${this.t('Alle Leuchten sind vorher aus','All lights are off before')}</span></label></div>
        <fieldset><legend>${this.t('Nicht erreichbare Leuchten','Unavailable lights')}</legend><div data-offline>${this.checklist(this.entityOptions('light',[]),v('offline',[]))}</div></fieldset></details>
      <button class="active" type="submit">${this.t('Simulieren','Simulate')}</button><p role="status"></p></form></article>${this.simResult?this.simulation(this.simResult):''}`
  }
  readSim(form){
    const data=new FormData(form),s=this.sim={date:data.get('date'),time:data.get('time'),target:data.get('target'),home:data.get('home'),house:data.getAll('house'),scene:data.get('scene'),function:data.get('function'),elevation:data.get('elevation'),dark:data.has('dark'),offline:[...form.querySelectorAll('[data-offline] .triggerList :checked')].map(e=>e.value),
      assume:Object.fromEntries([...form.querySelectorAll('[data-assume]')].filter(e=>e.value.trim()).map(e=>[e.dataset.assume,e.value.trim()]))}
    const i=s.target.indexOf('|')
    return {date:s.date,time:s.time,home:s.home==='yes'?true:s.home==='no'?false:null,house:s.house,scene:s.scene,function:s.function,dark:s.dark,offline:s.offline,assume:s.assume,...(s.elevation!==''?{elevation:Math.round(Number(s.elevation))}:{}),...(i>=0?{target:{type:s.target.slice(0,i),id:s.target.slice(i+1)}}:{})}
  }
  wanted(cmd){
    if(!cmd)return '–'
    if(cmd.level===0)return this.t('Aus','Off')
    return [cmd.level?cmd.level+' %':cmd.on?this.t('An','On'):'',cmd.color?`<i class="dot" style="background:${esc(cmd.color)}"></i>`:cmd.kelvin?cmd.kelvin+' K':'',cmd.effect?esc(cmd.effect):''].filter(Boolean).join(' · ')||'–'
  }
  rejected(list){
    const why={priority:['niedrigere Priorität','lower priority'],scope:['weniger genau festgelegt','less specific'],newer:['älter','older'],tie:['gleichrangig','equal rank'],same:['gleicher Wunsch','same request']}
    return list.map(r=>`${this.w(PROPS[r.property])}: ${esc(this.zoneName(r.name))} (${r.priority}, ${this.w(why[r.why])})`)
  }
  zoneName(name){return String(name).split(' · ').map(t=>this.p.decisionText(this.note(t))).join(' · ')}
  simulation(r){
    return `<article id="simulation"><h2>${this.t('Ergebnis','Result')} · ${esc(r.time.slice(0,16).replace('T',' '))}</h2><p>${this.t('Sonne','Sun')} ${r.elevation}° · ${r.dark?this.t('draußen dunkel','dark outside'):this.t('draußen hell','bright outside')}</p>
      ${r.functions.filter(f=>f.run!=='off').map(f=>`<p>${esc(f.name)} · ${esc(this.note(f.skipped?.note||f.note||'Bereit'))}</p>`).join('')}
      ${r.zones.map(z=>`<p>${esc(z.name)} · ${z.level==null?this.t('keine Änderung','no change'):z.level?z.level+' %':this.t('aus','off')} · ${esc(this.p.decisionText(z.reason,z.priority))}</p>`).join('')}
      ${r.conflicts.length?r.conflicts.map(c=>`<p role="status">${this.t('Gleichrangig: ','Equal rank: ')}${esc(c.first)} / ${esc(c.second)}</p>`).join(''):''}
      ${r.lights.map(l=>`<div class="event"><strong>${this.name(l.id)} · ${l.offline?this.t('nicht erreichbar','unavailable'):this.wanted(l.wanted)}</strong><p>${l.by?esc(this.zoneName(l.by))+' · '+this.t('Priorität ','priority ')+l.priority:''}${Object.values(l.sources).some(s=>s.limited)?' · '+this.t('begrenzt durch ','limited by ')+esc(Object.values(l.sources).find(s=>s.limited).limited):''}</p>
        <small>${l.call?this.t('Befehl: ','Command: ')+(l.call.service==='turn_off'?this.t('ausschalten','switch off'):this.t('einschalten','switch on')):this.t('Kein Befehl nötig','No command needed')}${l.rejected.length?'<br>'+this.t('Nicht berücksichtigt: ','Not considered: ')+this.rejected(l.rejected).join('; '):''}</small></div>`).join('')||`<p>${this.t('In dieser Situation bleibt alles, wie es ist.','In this situation everything stays as it is.')}</p>`}
      ${r.total>r.lights.length?`<p>+${r.total-r.lights.length}</p>`:''}</article>`
  }

  // Decision of one lamp, shown inside the existing dialog
  async explain(id){
    const e=await this.call('explain',{entity_id:id}),sensors=(e.zone?.sensors||[]).map(s=>`${this.name(s.entity)} · ${esc(s.value??this.t('fehlt','missing'))}`)
    const state={match:this.t('erfüllt','met'),unknown:this.t('unbekannt','unknown')}
    const line=(title,rows)=>rows.filter(Boolean).length?`<h3>${title}</h3>${rows.filter(Boolean).map(r=>`<p>${r}</p>`).join('')}`:''
    return line(this.t('Was gerade gilt','What counts right now'),Object.entries(e.winners).map(([k,w])=>`<strong>${this.w(PROPS[k])}</strong> · ${esc(this.zoneName(w.name))} · ${this.t('Priorität','priority')} ${w.priority}${w.keep?' · '+this.t('bleibt unverändert','stays unchanged'):''}${w.limited?' · '+this.t('begrenzt durch ','limited by ')+esc(w.limited):''}`))+
      line(this.t('Nicht berücksichtigt','Not considered'),this.rejected(e.rejected))+
      (e.override?`<h3>${this.t('Von Hand eingestellt','Set by hand')}</h3><p>${e.override.holds.map(h=>this.w(PROPS[h])).join(', ')} · ${esc(this.note(e.override.origin))}<br>${this.t('Automatik übernimmt ','Automation takes over ')}${esc(this.note(e.override.release.text))}${e.override.release.remaining!=null?' ('+span(e.override.release.remaining,this.en)+')':''}</p><button data-st="release|${esc(id)}">${this.t('Automatik jetzt fortsetzen','Continue automation now')}</button>`:'')+
      line(this.t('Eingaben','Inputs'),[...sensors,e.zone?.rules?.length?e.zone.rules.map(r=>esc(r.name)+' · '+(state[r.status]||this.t('nicht erfüllt','not met'))).join('<br>'):'',e.profile?this.t('Lichtprofil','Light profile')+' · '+esc(e.profile):'',e.house.length?e.house.map(h=>this.w(words(STATES)[h])).join(', '):'',`${this.t('Sonne','Sun')} ${e.sun.elevation}°`])+
      line(this.t('Sonderfunktionen','Special functions'),e.functions.map(f=>esc(f.name)+' · '+(f.run==='off'?this.t('aus','off'):esc(this.note(f.skipped?.note||f.note||'Bereit')))))+
      (e.origin?`<p>${this.t('Zuletzt geändert durch','Last changed by')} · ${esc(this.note(e.origin))}</p>`:'')+`<p>${this.t('Nächste Prüfung in höchstens','Next check in at most')} ${e.next} s</p>`+
      line(this.t('Verlauf','History'),e.history.slice(0,6).map(r=>`${esc(r.time.slice(5,16).replace('T',' '))} · ${esc(this.note(r.text))}${r.action?' · '+esc(this.note(r.action)):''}`))
  }

  // Settings
  prioritiesPage(){
    const table={...this.data.defaults,...this.c.priorities}
    return this.backBar()+`<article><h2>${this.t('Prioritäten','Priorities')}</h2><p>${this.t('Der höhere Wert gewinnt, getrennt nach Ein und Aus, Helligkeit und Farbe. Bei gleichem Wert gewinnt die engere Auswahl, danach der neuere Wunsch.','The higher value wins, separately for on and off, brightness and colour. With equal values the narrower choice wins, then the newer request.')}</p>
      ${CLASSES.map(([k,de,en])=>[k,this.t(de,en),table[k]]).sort((a,b)=>b[2]-a[2]).map(([k,n,v])=>`<div class="ruleline"><b>${v}</b> ${n}${v!==this.data.defaults[k]?` <small>${this.t('Standard','Default')} ${this.data.defaults[k]}</small>`:''}</div>`).join('')}<button data-st="editPriorities">${this.t('Ändern','Change')}</button></article>
      <article><h2>${this.t('Rückkehr nach Handbedienung','Return after manual control')}</h2><p>${this.w(words(RELEASE)[this.c.release.mode])}${this.c.release.mode==='time'?` · ${this.c.release.minutes} min`:''}. ${this.t('Gilt für Lichtprofile außerhalb von Zonen. Zonen haben eine eigene Pausendauer oder unter Einstellungen eine eigene Rückkehr.','Applies to light profiles outside zones. Zones have their own pause or, in their settings, their own return.')}</p><button data-st="editRelease">${this.t('Ändern','Change')}</button>
      ${Object.keys(this.run.overrides).length?`<h3>${this.t('Zurzeit von Hand eingestellt','Currently set by hand')}</h3>${Object.entries(this.run.overrides).slice(0,30).map(([id,o])=>`<p>${this.name(id)} · ${o.holds.map(h=>this.w(PROPS[h])).join(', ')} <button data-st="release|${esc(id)}">${this.t('Freigeben','Release')}</button></p>`).join('')}<button data-st="release|">${this.t('Alle freigeben','Release all')}</button>`:''}</article>`
  }
  housePage(){
    const manual=this.run.house
    return this.backBar()+`<article><h2>${this.t('Hauszustände','House states')}</h2><p>${this.t('Lichtprofile und Sonderfunktionen können sich danach richten. Du schaltest einen Zustand hier, über eine Hausaktion oder verknüpfst einen Schalter aus Home Assistant.','Light profiles and special functions can follow them. Switch a state here, with a whole-home action or link a switch from Home Assistant.')}</p>
      ${STATES.map(([k,de,en])=>{const on=this.run.states.includes(k);return `<div class="line">${this.icon(on?'check':'close')}<span><strong>${this.t(de,en)}</strong><small>${on?this.t('Aktiv','Active'):this.t('Nicht aktiv','Not active')}${k in manual?' · '+this.t('hier eingeschaltet','switched on here'):''}${this.c.house[k]?' · '+this.name(this.c.house[k]):''}</small></span>${k==='away'?'':`<span class="lineEnd"><button data-st="state|${k}|${k in manual?0:1}" aria-pressed="${k in manual}">${k in manual?this.t('Ausschalten','Switch off'):this.t('Einschalten','Switch on')}</button></span>`}</div>`}).join('')}
      <button data-st="editHouse">${this.t('Schalter und Bewohner zuordnen','Assign switches and residents')}</button></article>
      <article><h2>${this.t('Gebäude','Buildings')}</h2><p>${this.t('Fasse Etagen zu Gebäuden zusammen, wenn du mehrere hast.','Combine floors into buildings if you have several.')}</p>${this.c.buildings.map(b=>`<p>${esc(b.name)} · ${b.floors.map(f=>esc(this.p.h.floors?.[f]?.name||f)).join(', ')} <button data-st="building|${b.id}">${this.t('Bearbeiten','Edit')}</button></p>`).join('')}<button data-st="building|new">${this.t('Gebäude anlegen','Create building')}</button></article>`
  }
  // House modes: what the automation does in each room while a mode is chosen
  get modeHelpers(){return [...new Set(this.p.data.zones.map(z=>z.mode).filter(id=>/^(input_)?select\./.test(id||'')))]}
  /** Rooms with lights. first are those where an automation or a trial follows a house mode. */
  modeRooms(){
    const zones=this.p.data.zones
    return this.p.homeRooms().all.map(r=>{
      const own=r.zones.map(i=>zones[i]).filter(z=>z.mode&&(z.auto||z.trial)),has=k=>own.some(z=>(z.rules||[]).some(x=>(x.action||'block')===k))
      return {area:r.area,name:this.p.h.areas?.[r.area]?.name||r.area,room:r,follows:own.length>0,trial:own.length>0&&!own.some(z=>z.auto),fixed:has('level'),blocks:has('block'),
        lights:[...new Set(own.length?own.flatMap(z=>z.lights):this.lightsOf({type:'area',id:r.area}))]}
    })
  }
  modeScenes(room){
    const own=new Set(this.c.scenes.map(s=>s.id)),list=this.p.roomScenes(room.room).filter(s=>s.scene&&!own.has(s.scene)).map(s=>[s.scene,s.name])
    return [...this.c.scenes.filter(s=>!s.area||s.area===room.area).map(s=>[s.id,s.name]),...list]
  }
  modeScene(id){return id.startsWith('scene.')?this.p.h.states[id]?this.name(id):esc(id)+this.t(' · fehlt',' · missing'):esc(this.c.scenes.find(s=>s.id===id)?.name||id)}
  modeTone(x){return x.color?`<i class="dot" style="background:${esc(x.color)}"></i>${this.t('Farbe','Colour')}`:x.kelvin?`${this.t(...(x.kelvin<2600?['sehr warm','very warm']:x.kelvin<3500?['warm','warm']:x.kelvin<4600?['neutral','neutral']:['kühl','cool']))} (${x.kelvin} K)`:''}
  modeText(mode,item,room){
    if(!item){
      const [,,,level,kelvin]=MODES.find(m=>m[0]===mode)
      return (level?level+' %':this.t('Nachthelligkeit der Zone','Night brightness of the zone'))+' · '+this.modeTone({kelvin})
    }
    const now=item.now?' · '+this.t('sofort beim Wechsel','at once'):''
    if(item.kind==='off')return this.t('Licht bleibt aus','Light stays off')+now
    if(item.kind==='scene')return this.t('Szene: ','Scene: ')+this.modeScene(item.scene)+now
    const some=item.lights.length?item.lights.length<3?item.lights.map(id=>this.name(id)).join(', '):this.t(`${item.lights.length} von ${room?.lights.length} Lampen`,`${item.lights.length} of ${room?.lights.length} lights`):''
    return [some,item.level+' %',this.modeTone(item)].filter(Boolean).join(' · ')+now
  }
  modesPage(){
    const helpers=this.modeHelpers,offered=new Set(helpers.flatMap(id=>this.p.h.states[id]?.attributes?.options||[])),active=new Set(helpers.map(id=>this.p.h.states[id]?.state))
    const list=MODES.filter(m=>offered.has(m[0])||this.c.modes[m[0]])
    if(!helpers.length||!list.length)return this.backBar()+`<article><h2>${this.t('Hausmodi','House modes')}</h2><p>${this.t('Noch keine Zone folgt einem Hausmodus. Du wählst ihn unter „Zone bearbeiten“ im Abschnitt „Captain Connect“.','No zone follows a house mode yet. Choose it under “Edit zone” in the section “Captain Connect”.')}</p><button data-tab="8">${this.t('Zonen öffnen','Open zones')}</button></article>`
    const mode=(list.find(m=>m[0]===this.mode)||list.find(m=>active.has(m[0]))||list[0])[0],set=this.c.modes[mode]||{},rooms=this.modeRooms(),base=set['*']
    const line=(area,name,glyph,text,hint='')=>`<button class="line" data-st="modeEdit|${mode}|${esc(area)}">${this.icon(glyph)}<span><strong>${name}</strong><small>${text}</small>${hint?`<small>${hint}</small>`:''}</span>${this.icon('chevron-right')}</button>`
    const row=r=>{
      const item=set[r.area]
      const hint=item&&!r.follows&&!item.now?this.t('Wirkt hier erst mit „Sofort einstellen“, weil keine Automatik dem Hausmodus folgt.','Only works here with “Set at once”, because no automation follows the house mode.'):
        !item&&r.fixed?this.t('Feste Helligkeit aus deinen Regeln geht hier vor.','A fixed brightness from your rules comes first here.'):r.trial&&!item?.now?this.t('Die Automatik läuft hier noch im Probelauf und schaltet nicht.','The automation is still in trial here and does not switch.'):''
      return line(r.area,esc(r.name),item?item.kind==='off'?'lightbulb-off-outline':item.kind==='scene'?'palette-outline':'lightbulb-on-outline':'lightbulb-group-outline',item?this.modeText(mode,item,r):r.follows?this.t('Wie alle Räume','Same as all rooms'):this.t('Bleibt unverändert','Stays unchanged'),hint)
    }
    const main=rooms.filter(r=>r.follows||set[r.area]),rest=rooms.filter(r=>!main.includes(r))
    return this.backBar()+`<article class="settingsList modeList"><h2>${this.t('Hausmodi','House modes')}</h2>
      <p>${this.t('Wähle einen Modus und lege fest, wie das Licht dann angeht. Es geht wie gewohnt an, sobald jemand den Raum betritt.','Choose a mode and decide how the light then turns on. It turns on as usual when somebody enters the room.')}</p>
      <div class="chips" role="group" aria-label="${this.t('Hausmodus','House mode')}">${list.map(([k,en,glyph])=>`<button class="pill" data-st="mode|${k}" aria-pressed="${k===mode}">${this.icon(glyph)}${this.t(k,en)}${active.has(k)?` · ${this.t('aktiv','active')}`:''}</button>`).join('')}</div>
      ${line('*',this.t('Alle Räume','All rooms'),'home-lightbulb-outline',this.modeText(mode,base)+(base?'':' · '+this.t('Standard','default')))}
      ${main.map(row).join('')}
      ${rest.length?`<details data-keep="modeRest"><summary>${this.t('Räume ohne Automatik','Rooms without automation')} (${rest.length})</summary>${rest.map(row).join('')}</details>`:''}</article>
      <article class="settingsList"><h2>${this.t('Die anderen Modi','The other modes')}</h2>
        <p><b>Normal</b> · ${this.t('Es gelten die Werte jeder Zone.','The values of each zone apply.')}<br><b>${this.t('Abwesend und Urlaub','Away and vacation')}</b> · ${this.t('Die Automatik schaltet das Licht aus und nicht wieder ein.','The automation turns the light off and not on again.')}<br><b>${this.t('Manuell','Manual')}</b> · ${this.t('Die Automatik pausiert, du schaltest selbst.','The automation pauses, you switch by yourself.')}</p>
        <button class="line" data-tab="2">${this.icon('link-variant')}<span><strong>${this.t('Hausmodus umschalten','Switch the house mode')}</strong><small>${this.t('Und festlegen, welcher Modus von 3D Captain welchem entspricht','And decide which mode of 3D Captain matches which one')}</small></span>${this.icon('chevron-right')}</button></article>`
  }
  editMode(mode,area){
    const known=MODES.find(m=>m[0]===mode),set=this.c.modes[mode]||{},all=area==='*',room=all?null:this.modeRooms().find(r=>r.area===area),old=set[area],base=set['*'],title=this.t(mode,known[1])
    if(!all&&!room)return
    const like=all?this.t('Standard','Default'):room.follows?this.t('Wie alle Räume','Same as all rooms'):this.t('Unverändert lassen','Leave unchanged'),label=id=>this.p.data.lightProfiles?.[id]?.alias||this.p.h.states[id]?.attributes?.friendly_name||id
    const start=base?.kind==='values'?base:{level:known[3]||10,kelvin:known[4]},value={...MODE_BLANK,level:start.level,kelvin:start.kelvin,color:start.color||'',now:!all&&!room.follows,...clone(old||{}),kind:old?.kind||'like'}
    const scenes=all?[]:this.modeScenes(room)
    if(old?.scene&&!scenes.some(s=>s[0]===old.scene))scenes.unshift([old.scene,this.p.h.states[old.scene]?label(old.scene):old.scene+this.t(' · fehlt',' · missing')])
    if(!all&&!value.lights.length)value.lights=[...room.lights]
    const values={kind:['values']},own={kind:['values','scene','off']}
    const list=[pick('kind',['Licht in diesem Modus','Light in this mode'],[['like',like],['values','Eigene Helligkeit und Lichtfarbe','Own brightness and light colour'],...(scenes.length?[['scene','Szene starten','Start a scene']]:[]),['off','Licht bleibt aus','Light stays off']]),
      num('level',['Helligkeit','Brightness'],1,100,'%',{when:values}),{...TONE,when:values},
      ...(all?[]:[...(room.lights.length>1?[entities('lights',['Diese Lampen. Alle anderen im Raum bleiben aus.','These lights. All others in the room stay off.'],'light',{required:true,when:values,rows:room.lights.map(id=>[id,label(id)])})]:[]),
        pick('scene',['Szene','Scene'],[['','Auswählen','Choose'],...scenes],{required:true,when:{kind:['scene']}}),
        flag('now',['Sofort einstellen, sobald der Modus gewählt wird und jemand im Raum ist','Set at once when the mode is chosen and somebody is in the room'],{when:own})])]
    const intro=all?this.t('Gilt in jedem Raum, für den du nichts Eigenes festlegst. Feste Helligkeiten aus deinen Regeln gehen vor.','Applies in every room without its own choice. Fixed brightnesses from your rules come first.'):
      !room.follows?this.t('Hier folgt keine Automatik dem Hausmodus. Deshalb wirkt die Auswahl nur mit „Sofort einstellen“.','No automation follows the house mode here. So the choice only works with “Set at once”.'):
      room.blocks?this.t('Eine Regel in diesem Raum kann verhindern, dass das Licht bei Bewegung angeht. „Sofort einstellen“ wirkt trotzdem.','A rule in this room can keep the light from turning on with movement. “Set at once” works anyway.'):''
    this.form({title:(all?this.t('Alle Räume','All rooms'):room.name)+' · '+title,intro,value,list,save:v=>{
      const modes=clone(this.c.modes),rooms={...modes[mode]}
      if(v.kind==='like')delete rooms[area]
      else{
        const lights=v.kind==='values'&&!all&&v.lights.length<room.lights.length?v.lights:[]
        rooms[area]={...MODE_BLANK,...(v.kind==='values'?{level:v.level,kelvin:v.kelvin,color:v.color}:{}),kind:v.kind,lights,scene:v.kind==='scene'?v.scene:'',now:!all&&v.now}
      }
      if(Object.keys(rooms).length)modes[mode]=rooms
      else delete modes[mode]
      return this.save({modes})
    }})
  }

  limitsPage(){
    const l=this.c.lights,h=this.c.health
    return this.backBar()+`<article><h2>${this.t('Grenzwerte je Leuchte','Limits per light')}</h2><p>${this.t('Hilfreich, wenn eine Leuchte unter einer Helligkeit flackert oder nie voll leuchten soll.','Helpful if a light flickers below a brightness or should never be at full power.')}</p>${Object.entries(l).map(([id,x])=>`<p>${this.name(id)} · ${x.min}–${x.max} %${x.warm||x.cool?` · ${x.warm||'–'}–${x.cool||'–'} K`:''} <button data-st="limit|${id}">${this.t('Bearbeiten','Edit')}</button></p>`).join('')}<button data-st="limit|new">${this.t('Leuchte hinzufügen','Add light')}</button></article>
      <article><h2>${this.t('Protokoll und Hinweise','Log and findings')}</h2><p>${this.t(`Protokoll ${this.c.log.days} Tage. Hinweis bei Laufzeit über ${h.longHours} h, bei Sensoren ohne Meldung seit ${h.staleHours} h und ab ${h.switches} Einschaltungen am Tag.`,`Log ${this.c.log.days} days. Finding at a running time above ${h.longHours} h, for sensors silent for ${h.staleHours} h and from ${h.switches} switch-ons a day.`)}</p><button data-st="editLimits">${this.t('Ändern','Change')}</button></article>`
  }
  backupPage(){
    return this.backBar()+`<article><h2>${this.t('Szenen, Profile und Funktionen sichern','Back up scenes, profiles and functions')}</h2><p>${this.t('Die Datei enthält private Namen und Gerätekennungen, aber keine Aufzeichnungen, Protokolle oder Raumfotos. Die Zonen sicherst du unter Einstellungen getrennt.','The file contains private names and device ids but no recordings, logs or room photos. Zones are backed up separately under Settings.')}</p>
      <fieldset><legend>${this.t('Teile','Parts')}</legend><div class="days">${Object.entries(SECTIONS).map(([k,n])=>`<label><input type="checkbox" data-part="${k}" checked>${this.w(n)}</label>`).join('')}</div></fieldset><button data-st="export">${this.t('Sicherung herunterladen','Download backup')}</button></article>
      <article><h2>${this.t('Wiederherstellen','Restore')}</h2><p>${this.t('Zuerst siehst du, was sich ändert. Wiederhergestellte Sonderfunktionen bleiben aus, bis du sie einschaltest.','First you see what changes. Restored special functions stay off until you switch them on.')}</p><label>${this.t('Datei','File')}<input type="file" accept=".json,application/json" data-import></label><div data-import-result aria-live="polite"></div></article>`
  }
  async importFile(file,box){
    try{
      const parsed=JSON.parse(await file.text()),data=parsed.format==='light-captain-studio'?parsed.settings:null
      if(!data)throw Error(this.t('Das ist keine Sicherung von Szenen und Profilen aus Light Captain.','This is not a Light Captain backup of scenes and profiles.'))
      const show=async(sections,merge)=>{
        const r=await this.call('import',{revision:this.data.revision,data,merge,apply:false,...(sections?{sections}:{})}),chosen=sections||r.sections
        box.innerHTML=`<fieldset><legend>${this.t('Übernehmen','Take over')}</legend><div class="days">${r.sections.map(k=>`<label><input type="checkbox" value="${k}" ${chosen.includes(k)?'checked':''}>${this.w(SECTIONS[k])}</label>`).join('')}</div></fieldset>
          <label class="check"><input type="checkbox" data-merge ${merge?'checked':''}><span>${this.t('Vorhandene Einträge behalten und nur ergänzen oder aktualisieren','Keep existing entries and only add or update')}</span></label>
          ${r.changes.map(c=>`<p><strong>${this.w(SECTIONS[c.section])}</strong>${c.added.length?' · '+this.t('neu: ','new: ')+c.added.map(esc).join(', '):''}${c.changed.length?' · '+this.t('geändert: ','changed: ')+c.changed.map(esc).join(', '):''}${c.removed.length?' · '+this.t('entfällt: ','removed: ')+c.removed.map(esc).join(', '):''}</p>`).join('')||`<p>${this.t('Keine Änderung.','No change.')}</p>`}
          ${r.unknown.length?`<p role="status">${this.t('Diese Leuchten gibt es hier nicht: ','These lights do not exist here: ')}${r.unknown.map(esc).join(', ')}</p>`:''}${r.changes.length?`<button class="active" data-apply>${this.t('Änderungen übernehmen','Apply changes')}</button>`:''}`
        const read=()=>[[...box.querySelectorAll('.days :checked')].map(e=>e.value),box.querySelector('[data-merge]').checked]
        for(const node of box.querySelectorAll('input'))node.onchange=()=>show(...read()).catch(fail)
        const apply=box.querySelector('[data-apply]')
        if(apply)apply.onclick=()=>this.busy(apply,async()=>{
          const [parts,keep]=read()
          await this.call('import',{revision:this.data.revision,data,sections:parts,merge:keep,apply:true})
          this.p.editing=false;this.stale=true
          await this.p.load()
        }).catch(fail)
      }
      const fail=err=>{box.innerHTML=`<p role="alert">${esc(err.message||err)}</p>`}
      this.p.editing=true
      await show(null,false).catch(fail)
    }catch(err){box.innerHTML=`<p role="alert">${esc(err.message||err)}</p>`}
  }

  // Parts of existing pages
  sceneChips(area){
    if(!this.data)return ''
    return this.c.scenes.filter(s=>s.area===area).sort((a,b)=>b.favorite-a.favorite).map(s=>`<span class="sceneChip"><button data-st="${this.run.scenes[s.id]?'stop':'start'}|${s.id}" aria-pressed="${!!this.run.scenes[s.id]}">${this.dots(s.steps.flatMap(x=>x.items))}<span>${esc(s.name)}</span></button><button data-st="scene|${s.id}" aria-label="${this.t('Szene bearbeiten','Edit scene')} · ${esc(s.name)}">${this.icon('pencil-outline')}</button></span>`).join('')
  }
  roomPart(area,lamps){
    if(!this.data)return ''
    const list=this.c.activities.filter(a=>a.area===area),hand=lamps.filter(id=>this.run.overrides[id])
    return (list.length?`<article><h2>${this.t('Was machst du gerade?','What are you doing?')}</h2><div class="chips">${list.map(a=>{const on=this.run.activities[area]?.id===a.id;return `<button class="pill" data-st="act|${esc(area)}|${on?'':a.id}" aria-pressed="${on}"><span>${esc(a.name)}</span></button>`}).join('')}</div></article>`:'')+
      (hand.length?`<article><h2>${this.t('Von Hand eingestellt','Set by hand')}</h2><p>${hand.map(id=>this.name(id)).join(', ')}. ${this.t('Das Lichtprofil wartet hier.','The light profile is waiting here.')}</p><button data-st="releaseAll|${esc(hand.join(','))}">${this.t('Automatik jetzt fortsetzen','Continue automation now')}</button></article>`:'')
  }
  // Buttons of the quick actions. The panel adds its own ones and sorts them all.
  get quick(){return this.data?.config.quick||{order:[],hidden:[]}}
  quickItems(){
    if(!this.data)return []
    return [...HOME.filter(([k])=>this.data.home[k].active).map(([k,de,en,glyph])=>({key:'home:'+k,label:this.t(de,en),icon:glyph,attrs:`data-st="home|${k}"`})),
      ...(this.c.shortcuts||[]).map(s=>({key:'own:'+s.id,label:esc(s.name),icon:s.icon,attrs:`data-st="shortcut|${s.id}"`,active:!!this.run.shortcuts?.includes(s.id)}))]
  }
  favorites(){
    if(!this.data)return ''
    const list=this.c.scenes.filter(s=>s.favorite)
    return list.length?`<div class="chips">${list.map(s=>`<button class="pill" data-st="${this.run.scenes[s.id]?'stop':'start'}|${s.id}" aria-pressed="${!!this.run.scenes[s.id]}">${this.dots(s.steps.flatMap(x=>x.items))}<span>${esc(s.name)}</span></button>`).join('')}</div>`:''
  }

  // Clicks. Everything arrives here through data-st="name|a|b".
  async action(text,node){
    const [name,a='',b='']=text.split('|'),run=async(action,key='',more={})=>{await this.call('run',{action,key,...more});await this.p.load()},p=this.p
    switch(name){
      case 'sub':this.at[a]=b;p.editing=false;p.draw();await p.load();break
      case 'open':if(!p.homeLeave())return;p.tab=+a;this.at[a]=b;p.focusZone=null;p.draw();await p.load();break
      case 'goto':p.focusZone=a;p.tab=8;p.sub=0;p.scrollTop=0;await p.load();break
      case 'start':await run('scene_start',a);break
      case 'stop':await run('scene_stop',a);break
      case 'scene':this.editScene(a==='new'?null:a);break
      case 'sceneCopy':this.editScene(a,true);break
      case 'group':this.editGroup(a);break
      case 'palette':this.editPalette(a);break
      case 'profile':this.editProfile(a==='new'?null:a,b);break
      case 'profileCopy':this.editProfile(a,'',true);break
      case 'assign':this.editAssign(a,b);break
      case 'adaptive':this.editAdaptive();break
      case 'fn':this.editFunction(a,b);break
      case 'fnrun':{
        const f=clone(this.c.functions.find(x=>x.id===a))
        if(f.run===b)return
        if(b==='live'&&f.type==='alarm'){
          if(!confirm(this.t('Alarmlicht aktivieren?\n\nEs steuert die gewählten Leuchten mit höchster Priorität. Es ersetzt keine zertifizierte Brandmelde-, Alarm- oder Notbeleuchtungsanlage und funktioniert nicht bei Ausfall von Strom, Netzwerk oder Home Assistant.','Activate the alarm light?\n\nIt controls the chosen lights with the highest priority. It does not replace a certified fire, alarm or emergency lighting system and does not work without power, network or Home Assistant.')))return
          f.approved=true
        }else if(b==='live'&&!confirm(f.name+' · '+this.t('Ab jetzt Leuchten steuern?','Control lights from now on?')))return
        if(f.type==='alarm'&&b!=='live')f.approved=false
        await this.put('functions',{...f,run:b});await p.load();break
      }
      case 'fnact':await run(b==='1'?'function_start':'function_stop',a);break
      case 'activity':this.editActivity(a);break
      case 'act':await run('activity',b,{area:a});break
      case 'home':{
        const row=HOME.find(h=>h[0]===a)
        if(!node.closest('.quick')&&!confirm(this.t(row[1],row[2])+'?'))return
        await run('home',a);break
      }
      case 'homeEdit':this.editHome(a);break
      case 'shortcut':await run('shortcut',a);break
      case 'shortcutEdit':this.editShortcut(a==='new'?null:a);break
      case 'shortcutFrom':this.editShortcut(null,a);break
      case 'quickMove':case 'quickHide':{
        const list=p.quickList().map(q=>q.key),i=list.indexOf(a),to=i+Number(b),hidden=this.quick.hidden.filter(k=>k!==a)
        if(i<0||name==='quickMove'&&!list[to])return
        if(name==='quickMove')[list[i],list[to]]=[list[to],list[i]]
        await this.save({quick:name==='quickMove'?{order:list,hidden:this.quick.hidden}:{order:this.quick.order,hidden:b==='1'?[...hidden,a]:hidden}})
        await p.load()
        // The row moved, so the focus follows it. At the end of the list the other arrow takes over.
        const again=v=>[...p.root.querySelectorAll('[data-st]')].find(n=>n.dataset.st===`${name}|${a}|${v}`&&!n.disabled)
        ;(name==='quickMove'?again(b)||again(-b):again(b==='1'?0:1))?.focus({preventScroll:true});break
      }
      case 'template':this.editTemplate(a);break
      case 'zone':this.editZone(a,b);break
      case 'state':await run('state',a,{active:b==='1'});break
      case 'release':node.closest('dialog')?.close();await run('release',a);break
      case 'releaseAll':for(const id of a.split(','))await this.call('run',{action:'release',key:id});await p.load();break
      case 'editPriorities':this.form({title:this.t('Prioritäten','Priorities'),intro:this.t('Alarm und Notfall müssen über allen anderen liegen.','Alarm and emergency must stay above all others.'),value:{...this.data.defaults,...this.c.priorities},list:CLASSES.map(([k,...l])=>num(k,l,1,100)),
        save:v=>this.save({priorities:Object.fromEntries(Object.entries(v).filter(([k,n])=>n!==this.data.defaults[k]))})});break
      case 'editRelease':this.form({title:this.t('Rückkehr nach Handbedienung','Return after manual control'),value:{rule:clone(this.c.release)},list:[{k:'rule',kind:'release',l:['Automatik übernimmt wieder','Automation takes over again']}],save:v=>this.save({release:v.rule})});break
      case 'editHouse':this.form({title:this.t('Hauszustände','House states'),value:clone(this.c.house),list:[entities('residents',['Bewohner. Sind alle abwesend, gilt „Niemand zu Hause“.','Residents. If all are away, “Nobody home” applies.'],'person|device_tracker|input_boolean|binary_sensor'),...STATES.filter(s=>s[0]!=='away').map(([k,de,en])=>entity(k,[de+' einschalten über',en+' switched by'],'input_boolean|switch|binary_sensor|schedule|calendar')),flag('partners',['Urlaub, Schlafen und Energiesparen aus Heating Captain und Shutter Captain übernehmen, wenn dort freigegeben','Take vacation, sleep and energy saving from Heating Captain and Shutter Captain if released there'],adv)],save:house=>this.save({house})});break
      case 'building':{
        const old=this.c.buildings.find(x=>x.id===a),floors=this.targetList(['floor'])[0]?.[2]||[]
        if(!floors.length)throw Error(this.t('In Home Assistant sind noch keine Etagen mit Leuchten angelegt.','There are no floors with lights in Home Assistant yet.'))
        this.form({title:old?.name||this.t('Gebäude anlegen','Create building'),value:{name:'',...clone(old||{}),floors:(old?.floors||[]).map(id=>({type:'floor',id}))},list:[{k:'name',kind:'text',l:['Name','Name'],required:true},targets('floors',['Etagen','Floors'],{types:['floor'],required:true})],
          save:v=>this.put('buildings',{...v,id:v.id||this.newId('buildings',v.name),floors:v.floors.map(f=>f.id)}),remove:old?()=>this.drop('buildings',old.id):null});break
      }
      case 'mode':this.mode=a;p.draw();break
      case 'modeEdit':this.editMode(a,b);break
      case 'limit':{
        const known=a!=='new',value=known?{light:a,...this.c.lights[a]}:{light:'',min:1,max:100,warm:0,cool:0}
        this.form({title:this.t('Grenzwerte','Limits'),value,list:[entity('light',['Leuchte','Light'],'light',{required:true}),num('min',['Mindestens','At least'],1,100,'%'),num('max',['Höchstens','At most'],1,100,'%'),num('warm',['Wärmste Lichtfarbe (0 = Gerätewert)','Warmest light colour (0 = device value)'],0,10000,'K',adv),num('cool',['Kälteste Lichtfarbe (0 = Gerätewert)','Coolest light colour (0 = device value)'],0,10000,'K',adv)],
          save:({light,...x})=>{const lights={...this.c.lights};if(known)delete lights[a];lights[light]=x;return this.save({lights})},remove:known?()=>{const lights={...this.c.lights};delete lights[a];return this.save({lights})}:null});break
      }
      case 'editLimits':this.form({title:this.t('Protokoll und Hinweise','Log and findings'),value:{...this.c.log,...this.c.health},list:[num('days',['Protokoll behalten','Keep the log'],1,90,['Tage','days']),num('entries',['Höchstens Einträge','Entries at most'],50,2000),num('longHours',['Hinweis bei Laufzeit über','Finding at a running time above'],1,720,'h'),num('staleHours',['Hinweis bei stillem Sensor nach','Finding for a silent sensor after'],1,720,'h'),num('switches',['Hinweis ab Einschaltungen am Tag','Finding from switch-ons a day'],5,1000),num('reference',['Vergleichshelligkeit für die geschätzte Einsparung','Reference brightness for the estimated saving'],1,100,'%')],
        save:({days,entries,...health})=>this.save({log:{days,entries},health})});break
      case 'export':{
        const parts=[...p.root.querySelectorAll('[data-part]:checked')].map(e=>e.dataset.part),link=document.createElement('a')
        link.download='light-captain-szenen-und-profile.json'
        link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'light-captain-studio',settings:{version:this.c.version,...Object.fromEntries(parts.map(k=>[k,this.c[k]]))}},null,2)],{type:'application/json'}))
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);break
      }
    }
  }
  // Selects and forms that are part of a page
  owns(node){return !!node.dataset?.stPick||node.dataset?.import!==undefined||!!node.closest?.('#simulator,[data-import-result],fieldset:has([data-part])')}
  async changed(node){
    if(node.dataset.stPick){this[node.dataset.stPick]=node.value;if(node.dataset.stPick==='month')await this.load();this.p.draw()}
    else if(node.dataset.import!==undefined){if(node.files[0])await this.importFile(node.files[0],this.p.root.querySelector('[data-import-result]'))}
    else if(node.closest('#simulator'))this.readSim(node.closest('#simulator'))
  }
  attach(){
    const form=this.p.root.querySelector('#simulator')
    if(!form)return
    form.addEventListener('input',e=>{
      if(e.target.dataset.seek===undefined)return
      const query=e.target.value.toLowerCase().trim()
      for(const row of e.target.nextElementSibling.querySelectorAll('label'))row.hidden=!!query&&!row.textContent.toLowerCase().includes(query)
    })
    form.onsubmit=async e=>{
      e.preventDefault()
      const status=form.querySelector('[role=status]')
      if(!form.checkValidity()){status.textContent=this.t('Bitte Datum und Uhrzeit prüfen.','Please check date and time.');return}
      try{this.simResult=await this.call('simulate',this.readSim(form));this.p.draw();this.p.root.querySelector('#simulation').scrollIntoView({block:'start'})}
      catch(err){status.textContent=err.message||String(err)}
    }
  }
  // Half-filled pages must not be redrawn by the regular refresh.
  still(){return this.p.tab===5&&this.sub(5)==='simulator'||this.p.tab===9&&this.sub(9)==='backup'}
  get css(){return CSS}
}
const FN_DEFAULT={
  wake:{targets:[],time:'06:30',days:[0,1,2,3,4],minutes:30,stay:30,level:80,warm:2000,cool:4000,person:'',shutter:false},
  sleep:{targets:[],entity:'',state:'on',endWith:false,minutes:20,level:25,kelvin:2000},
  follow:{rooms:[{name:'',sensors:[],targets:[]},{name:'',sensors:[],targets:[]}],links:[],level:60,kelvin:2700,leave:20,alone:300,nightLevel:10,start:'22:00',end:'06:00',dark:true},
  replay:{targets:[],exclude:[],record:true,keep:28,jitter:15,level:60},
  path:{sensors:[],steps:[{target:null,delay:0}],protect:[],level:5,kelvin:2200,hold:60,start:'22:00',end:'06:00'},
  guest:{targets:[],factor:3,pause:[],hours:24,entity:''},cleaning:{targets:[],entity:'',state:'on',endWith:true,level:100,kelvin:4500,minutes:60},
  tv:{players:[],scene:'',targets:[],level:15,kelvin:2200,color:'',off:[],protect:[],pauseLevel:0,wait:10,dark:true},
  notify:{targets:[],entity:'',state:'on',event:'',level:70,kelvin:0,color:'#4a90d9',pulses:2,seconds:4,pause:300,quiet:true,start:'22:00',end:'06:00',onlyLit:false},
  eco:{targets:[],max:70,entity:'',op:'=',value:'on'},
  alarm:{triggers:[{entity:'',state:'on'}],scene:'',targets:[],level:100,kelvin:4000,color:'',minutes:30,confirmSeconds:0,reset:'source',approved:false},
}
const ZONE_DEFAULT={
  presence:{active:true,sensors:[],join:'any',score:100,missing:'ignore',hold:300,dynamic:true,maxHold:1800,door:'',latchMinutes:120,warnSeconds:30,warnLevel:20,windows:[]},
  lux:{active:true,sensors:[],target:300,night:0,vacant:0,min:5,max:100,step:8,interval:30,band:30,off:false,contribution:0,shutter:false,ahead:0},
}
const TEMPLATE_EN={natural:'Natural daylight',work:'Focus and work',relax:'Relaxing',bedroom:'Bedroom',kids:'Kids room',night:'Night light',saving:'Energy saving profile',custom:'Individual profile'}
const LIBRARY_ICON={hall:'arrow-left',bath:'water-percent',living:'home-lightbulb-outline',office:'white-balance-sunny',wake:'weather-sunset',night:'eye-off-outline',tv:'play-outline',guest:'account-group',vacation:'history',follow:'motion-sensor',path:'arrow-up',saving:'flash-outline',doorbell:'bell-outline'}
const LIBRARY_EN={hall:['Automatic hall light','Short follow-up time during the day, dim light at night. The light gets darker briefly before it switches off.'],bath:['Smart bathroom light','The follow-up time grows with use. With a door contact the light stays on as long as the door is closed after movement.'],living:['Adaptive living room light','Brightness and light colour follow the day. People sitting still are not left in the dark.'],office:['Daylight control in the office','Keeps the light level and dims down with daylight.'],wake:['Bedroom wake-up light','Dims up from warm to neutral. Using the light ends it.'],night:['Night light','Creates a very warm, dim light profile. It applies in the room as soon as sleep mode is active and switches nothing on.'],tv:['TV mode','Dims during playback and restores the previous state afterwards.'],guest:['Guest mode','Extends the follow-up time in the chosen rooms and ends by itself.'],vacation:['Vacation light','Remembers locally when these lights were on and plays that back slightly changed in vacation mode.'],follow:['Follow-me light','Lights the next room and switches off the one left when nobody is there.'],path:['Night path','Lights the way at night, dim and warm. Ceiling lights of the same rooms stay off.'],saving:['Energy saving light','Limits the automation while the energy saving mode is active. Manual control and scenes stay free.'],doorbell:['Doorbell light signal','Two gentle pulses, then the previous state. During quiet hours it stays dark.']}
const FIELD_EN={'Zone':'Zone','Leuchten':'Lights','Bewegungs- oder Präsenzmelder':'Motion or presence sensors','Licht bleibt an nach der letzten Bewegung':'Light stays on after the last movement','Helligkeit in der Nacht':'Brightness at night','Türkontakt':'Door contact','Nachlauf':'Follow-up time','Helligkeitssensor':'Light sensor','Gewünschte Helligkeit':'Wanted light level','Aufwachzeit':'Wake-up time','Wochentage':'Days','Dauer des Hochdimmens':'Dimming time','Raum':'Room','Fernseher oder Medienspieler':'TV or media player','Helligkeit':'Brightness','Diese Leuchten ausschalten':'Switch these lights off','Räume':'Rooms','Nachlauf verlängern':'Extend the follow-up time','Endet spätestens nach':'Ends at the latest after','Zufällige Abweichung':'Random deviation','Aufzeichnung behalten':'Keep the recording','Räume mit Bewegungsmelder':'Rooms with a motion sensor','Verlassenen Raum ausschalten nach':'Switch off the room left after','Leuchten in Laufrichtung':'Lights along the way','Abstand zwischen den Leuchten':'Time between the lights','Beginn':'Start','Ende':'End','Automatik höchstens':'Automation at most','Klingeltaster oder Sensor':'Doorbell button or sensor','Farbe':'Colour','Anzahl':'Number'}
// Only what the panel does not have yet. Colours, radii and spacing come from its tokens.
const CSS=`.studioBar{margin:0 0 14px}.studioCard{display:flex;flex-direction:column;gap:8px}.studioCard>*{margin-top:0;margin-bottom:0}.studioCard>button:not(.line){align-self:flex-start}.studioCard>div:last-child{margin-top:auto}.studioCard h3{display:flex;align-items:center;gap:8px;min-width:0}
.grid.small{grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))}.templateCard{display:grid;gap:8px;justify-content:stretch;text-align:left;padding:12px}.miniCurve{display:block;width:100%;height:44px;border-radius:8px;background:var(--soft)}
.swatches{display:flex;height:26px;border-radius:9px;overflow:hidden}.swatches i{flex:1}.dot,.curveNow i{display:inline-block;width:13px;height:13px;border-radius:50%;border:1px solid var(--edge);vertical-align:-2px;margin-right:5px}
.lineEnd{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;flex:0 1 auto!important}.lineEnd button{margin:0}div.line{align-items:center}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px 18px;align-items:start;margin:12px 0}.fields>.wide{grid-column:1/-1}.fields>.field:is(.gone,[hidden]){display:none}.iconPick{display:flex;flex-wrap:wrap;gap:6px}.fields .iconPick label{position:relative;display:grid;place-items:center;place-content:center;width:46px;height:46px;border:1px solid var(--edge);border-radius:12px;color:var(--text);cursor:pointer}.fields .iconPick input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.iconPick label:has(:checked){background:var(--primary);color:var(--onbrand);border-color:transparent}.iconPick label:has(:focus-visible){outline:3px solid var(--accent);outline-offset:2px}.quickRows .line{flex-wrap:wrap}.quickRows .line>span:not(.lineEnd){flex:1 1 200px}.quickRows .line:first-child{border-top:0}.quickRows .lineEnd{display:flex;flex-wrap:nowrap;align-items:center;gap:6px;margin-left:auto}.quickOff>:not(.lineEnd){opacity:.55}.field{min-width:0}
.fields label,.curve>label{margin:0;display:grid;gap:6px;align-content:start;color:var(--dim);font-size:13px}.fields label[hidden]{display:none}.fields label :is(input,select){width:100%;color:var(--text);font-size:14px}.fields label>span{display:flex;align-items:center;gap:8px;min-width:0}.fields label>span>small{flex:none;white-space:nowrap}
.fields label.check,label.check{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;font-size:14px;color:var(--text)}label.check input,.fields .triggerList input,.fields .days input{width:auto;flex:none}.fields .triggerList label{display:flex;align-items:center;color:var(--text);font-size:14px}.fields .triggerList label[hidden]{display:none}.fields .triggerList span{display:block}
.fields .days label{display:flex;flex-wrap:nowrap;color:var(--text);font-size:14px}.fields input[type=color],.curve input[type=color]{height:40px;padding:4px}.field.tone,.field.release{display:grid;gap:8px}.field.tone output{white-space:nowrap;min-width:58px;text-align:right}.field.tone .white:not([hidden]){display:flex;flex-wrap:nowrap}
.studioForm fieldset,#simulator fieldset,fieldset:has([data-part]),[data-import-result] fieldset{border:0;padding:0;margin:0 0 10px;min-width:0}.studioForm legend,#simulator legend,.workspace fieldset>legend{padding:0;margin-bottom:8px;font-size:13px;color:var(--dim)}[data-seek]{width:100%;margin-bottom:6px}
.formRow{margin:10px 0}.formRow>.head{margin:0;min-height:0}.formRow .formRow{margin:0;padding:10px 0;border-left:0;border-radius:0;background:none}.formRow .formRow+.formRow{border-top:1px solid var(--line)}.formRow>.fields{margin-top:4px}.studioCard .head,.studioForm .head{margin:0}.grid+article{margin-top:var(--gap)}.formEnd{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;padding:12px 0 4px;background:var(--bg);background:linear-gradient(transparent,var(--bg) 14px);z-index:2}.formEnd button{margin:0}
.curve>svg{display:block;width:100%;height:auto;touch-action:none;background:var(--soft);border-radius:var(--radius)}.curve text{fill:var(--dim);font-size:11px}.curve .gridline{stroke:var(--line)}.curve .sun{stroke:var(--dim);stroke-dasharray:3 5}.curve .now{stroke:var(--text);opacity:.6}
.curve polyline{fill:none;stroke-width:2.5}.curve .level{stroke:var(--accent)}.curve .kelvin{stroke:var(--green)}.curve circle{fill:var(--bg);stroke-width:3;cursor:grab}.curve circle.chosen{fill:currentColor}.curve circle.level{color:var(--accent)}.curve circle.kelvin{color:var(--green)}.curve circle:focus-visible{outline:2px solid var(--text);outline-offset:3px}
.finding strong{display:flex;align-items:center;gap:8px}.finding p{margin:4px 0}.finding.error strong :is(.ic,ha-icon){color:var(--red,#e5484d)}.finding.warning strong :is(.ic,ha-icon){color:var(--accent)}
.tableWrap{overflow-x:auto}.tableWrap table{width:100%;color:var(--text);border-collapse:collapse;font-size:13px}.tableWrap :is(th,td){padding:9px 8px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}.tableWrap :is(th,td):first-child{text-align:left;white-space:normal;min-width:130px}.tableWrap th{color:var(--dim);font-weight:500}
.modeList .chips{margin:4px 0 10px}.modeList .pill{align-items:center;gap:7px;min-height:44px}.modeList .line small+small{margin-top:2px;opacity:.8}
@media(max-width:600px){.curve text{font-size:19px}.curve circle{r:13px}.formEnd button{flex:1 1 auto}}`
