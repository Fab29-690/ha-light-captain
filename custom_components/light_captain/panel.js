const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const preference=(key,value)=>{
  try{
    if(value===undefined)return localStorage.getItem(key)
    if(value===null)localStorage.removeItem(key)
    else localStorage.setItem(key,value)
    return true
  }catch{return false}
}
// English for every German text the panel or Home Assistant hands over. Parts around " · " are looked up one by one.
// Names of rooms, zones, scenes and rules belong to the user and are not listed here.
const english={
  // Pages and headings
  'Intelligente Lichtsteuerung für dein Zuhause':'Intelligent lighting for your home','Zustände und Helligkeit':'States and brightness','Verbindungen, Hausmodus und Freigaben':'Connections, house mode and sharing','Beleuchtung nach Bereichen':'Lighting by area','Leuchten mit gemeinsamer Automatik':'Lights with shared automation',
  'Prioritäten, Zeiten und Sensoren':'Priorities, times and sensors','Leistung, Verbrauch und Kosten':'Power, consumption and cost','Erreichbarkeit und Konflikte':'Availability and conflicts','Automatik und Simulation':'Automation and simulation','Übersicht, Verbindungen und Sicherung':'Overview, connections and backup',
  'Übersicht':'Overview','Alle Leuchten':'All lights','Beleuchtung':'Lighting','Zonen':'Zones','Lichtzonen':'Light zones','Automationen':'Automations','Analyse':'Analysis','Energie & Laufzeiten':'Energy & runtime','Protokoll':'Log','Entscheidungen':'Decisions','Diagnose':'Diagnostics','Einstellungen':'Settings','Räume':'Rooms','Raumkarte':'Floor plan','Szenen':'Scenes','Leuchten':'Lights',
  // Buttons and short labels
  'Bearbeiten':'Edit','Vorschau':'Preview','Schalten':'Toggle','Speichern':'Save','Abbrechen':'Cancel','Schließen':'Close','Zurück':'Back','Weiter':'Next','Zurücksetzen':'Reset','Exportieren':'Export','Wiederherstellen':'Restore','Auswählen':'Select','Manuell':'Manual','Keine':'None','Name':'Name','Von':'From','bis':'until','Heute':'Today','Aktiv':'Active','Belegt':'Occupied','Frei':'Free',
  'An':'On','Aus':'Off','Unbekannt':'Unknown','Nicht erreichbar':'Unavailable','Fehlt':'Missing','unbekannt':'unknown','an':'on','aus':'off','ja':'yes','nein':'no','Jahr':'Year','Woche':'Week','Tag':'Day','Mo':'Mon','Di':'Tue','Mi':'Wed','Do':'Thu','Fr':'Fri','Sa':'Sat','So':'Sun','Wochenende':'Weekend','UND':'AND','ODER':'OR',
  'Hell':'Light','Dunkel':'Dark','☀ Hell':'☀ Light','☾ Dunkel':'☾ Dark','Keine Daten':'No data','nicht verfügbar':'unavailable','geladen':'loaded','optional':'optional','nicht geladen':'not loaded',
  // Search and lists
  'Suche':'Search','Bereich':'Area','Zustand':'State','Etage':'Floor','Zone, Raum oder Leuchte suchen':'Search zone, room or light','Alle Bereiche':'All areas','Alle Zustände':'All states','Alle Etagen':'All floors','Alle Zonen':'All zones','Eingeschaltet':'Switched on','Ohne Bereich':'Without area','Keine passenden Einträge':'No matching entries',
  // Zones
  'Zone bearbeiten':'Edit zone','＋ Zone einrichten':'＋ Set up zone','＋ Szene':'＋ Scene','Deine erste Zone':'Your first zone','Wähle die Leuchten einer Zone aus. Ergänze bei Bedarf Präsenz, Luxsensor und vorhandene Szenen.':'Choose the lights of a zone. Add occupancy, an illuminance sensor and existing scenes if needed.',
  'Home-Assistant-Bereiche':'Home Assistant areas','Kein Grundriss verfügbar.':'No floor plan available.','Grundriss aktualisieren':'Refresh floor plan','Grundriss':'Floor plan','Lokale Ansicht aller Zonen. Eine Freigabe für Captain Connect ist optional.':'Local view of all zones. Sharing with Captain Connect is optional.','Ohne eindeutigen Bereich':'Without a clear area','Noch keine Zonen eingerichtet.':'No zones set up yet.',
  'Grau bedeutet fehlende Daten.':'Grey means missing data.','3D Captain öffnen':'Open 3D Captain','Mittelwert der verfügbaren Luxsensoren':'Average of the available illuminance sensors','Präsenz in mindestens einer Zone':'Occupancy in at least one zone','Summe der verfügbaren Leistungsmesser':'Sum of the available power meters','Keine freigegebene Zone mit eindeutiger Raumzuordnung.':'No shared zone with a clear room.',
  // Automations
  'Regeln':'Rules','Regel':'Rule','＋ Regel':'＋ Rule','Regeln bearbeiten':'Edit rules','Regel löschen':'Delete rule','Priorität':'Priority','Aktion':'Action','+ Bedingung':'+ Condition','Lichtwert (%)':'Brightness (%)','Start sperren':'Block start','Profil verwenden':'Use profile','Lichtwert setzen':'Set level','Alle Bedingungen (UND)':'All conditions (AND)','Mindestens eine (ODER)':'Any condition (OR)',
  'Regeltest':'Rule test','Entwurf prüfen':'Test draft','Festwert':'Fixed value','Tagesprofil':'Daily profile','Ganztägig':'All day','Keine Zusatzregeln':'No additional rules',
  // Light scenes
  'Lichtszene':'Light scene','Szenenvorlage':'Scene template','Szene speichern':'Save scene','Szene löschen':'Delete scene','Szene löschen?':'Delete this scene?','Neue Szene':'New scene','Übergang in Sekunden':'Transition in seconds','0 % schaltet aus. Nicht markierte Leuchten bleiben unverändert.':'0 % switches off. Lights without a check mark stay unchanged.','Mindestens eine Leuchte auswählen':'Select at least one light',
  'Guten Morgen':'Good morning','Arbeiten':'Work','Kochen':'Cooking','Essen':'Dining','Fernsehen':'Watching TV','Entspannung':'Relaxing','Lesen':'Reading','Reinigung':'Cleaning','Gute Nacht':'Good night',
  'Farbe':'Colour','Farbmodus':'Colour mode','Farbe beibehalten':'Keep colour','Weißtemperatur':'Colour temperature','Effekt':'Effect','Sichtschutz':'Privacy','Heizung':'Heating','Heizzone':'Heating zone','Heizprofil':'Heating profile','Für Sichtschutz zuerst einen Rollladen in der Zone hinterlegen.':'For privacy, first assign a shutter in the zone.',
  'Exakte Namen aus Heating Captain verwenden. Leer lassen für eine reine Lichtszene. Änderungen bleiben nach Szenenende bestehen.':'Use the exact names from Heating Captain. Leave empty for a scene with light only. Changes remain after the scene ends.','Vorschau ohne Schalten':'Preview without switching','Zusätzlich ausführen?':'Also run these actions?',
  // Analysis
  'AKTUELLE LEISTUNG':'CURRENT POWER','Leistung':'Power','Energie je Zone als Zählerstand':'Energy per zone as meter reading','Der Balken verwendet zuerst Zählerwerte, sonst eine Schätzung aus Leistung oder Leuchtenmodell.':'The bar uses meter readings first, otherwise an estimate from power or the light model.','Monatsverlauf':'Monthly history','Tagesziel':'Daily target','Zähler':'Meter','Modell':'Model','Aus Leistung geschätzt':'Estimated from power','aus Leistung geschätzt':'estimated from power','Tagesziel erreicht':'Daily target reached',
  'Mehr als 30 Minuten ohne erkannte Präsenz. Sensorabdeckung und Nachlauf prüfen.':'More than 30 minutes without detected occupancy. Check sensor coverage and off delay.','Lernen aktiv':'Learning active','Lernen aus':'Learning off','Beleuchtung ohne erkannte Präsenz':'Light on without detected occupancy','Keine Messgeräte zugeordnet':'No meters assigned','Tarif unvollständig':'Tariff incomplete','Keine Verbrauchsdaten':'No consumption data','Zählerstand gesunken, neue Messreihe begonnen':'Meter reading dropped, new series started',
  // Log and diagnostics
  'Simulation vergleicht den virtuellen Zustand mit den echten Lampen. Der Istwert wird vor einem Schaltbefehl erfasst.':'Simulation compares the virtual state with the real lights. The actual value is recorded before a command.','Protokoll als CSV':'Export CSV','Noch kein Eintrag':'No entries yet','Tageslicht angefragt':'Daylight requested','Halten':'Hold','Konflikt':'Conflict','Szenenfolge':'Scene sequence',
  'Zeit':'Time','Zone':'Zone','Betrieb':'Mode','Grund':'Reason','Ist':'Actual','Ziel (%)':'Target (%)','Sperre übersprungen':'Lock skipped','Konflikte':'Conflicts','Entscheidungsweg':'Decision path',
  'Paralleltest':'Parallel test','letzte 7 Kalendertage':'last 7 calendar days','Noch keine vergleichbare Einschaltzeit':'No comparable on-time yet','Beide an':'Both on','Nur real':'Real only','Nur virtuell':'Virtual only','Beide aus':'Both off','Ausgeklammert':'Excluded',
  'Systemstatus':'System status','Bestehende Regeln blockieren Live-Schaltungen, solange sie aktiv oder nicht erreichbar sind.':'Existing rules block real switching while they are active or unavailable.','Fehlende Werte':'Missing values','Aktive Sperren':'Active locks','Erstes Einschalten':'First switch-on','Lernwerte':'Learned values','Vorschlag für das aktuelle Zeitfenster':'Suggestion for the current time window','Lernwerte zurücksetzen':'Reset learning','Lernwerte dieser Zone löschen?':'Delete the learned values of this zone?',
  'Noch keine Verfügbarkeitsdaten':'No availability data yet','Verfügbarkeit':'Availability','Letzter Ausfall':'Last outage','Signal davor':'Signal before',
  // Backup and Captain Connect
  'Sicherung':'Backup','Private Sicherung exportieren':'Export private backup','Die Sicherung enthält private Namen, Geräte, Leuchtenprofile, Gruppen, Regeln, Bildzuordnungen sowie die Ansicht von Übersicht und Räumen. Für Bilddateien zusätzlich Home Assistant sichern. Zum Weitergeben bei der Zone „Neutrale Vorlage speichern“ verwenden.':'The backup contains private names, devices, light profiles, groups, rules, picture assignments and the view of the overview and rooms. Back up Home Assistant as well for picture files. To pass something on, use “Save portable preset” at the zone.',
  'Ungültige Sicherung':'Invalid backup','Auch die privaten Leuchtenprofile ersetzen?':'Replace the private light profiles as well?','Lichtgruppen ersetzen? Bestehende Zonen bleiben erhalten.':'Replace light groups? Existing zones are kept.','Auch die Lichtgruppen ersetzen?':'Replace the light groups as well?','Auch die privaten Bildzuordnungen für diese Installation ersetzen? Bilddateien müssen bereits in Home Assistant vorhanden sein.':'Replace the private picture assignments of this installation as well? The picture files must already exist in Home Assistant.','Auch die Ansicht der Übersicht ersetzen?':'Replace the view of the overview as well?','Auch die Ansicht der Räume ersetzen?':'Replace the view of the rooms as well?',
  'Hausmodus':'Home mode','In der Zone einrichten':'Set up in the zone','Erkannte Integrationen':'Loaded integrations','Keine weiteren Captains geladen':'No other Captains loaded','Freigaben in der jeweiligen Zone bearbeiten. Die Zuordnung von Rollladen und Thermostat dient der Anzeige.':'Edit sharing in each zone. Assigned shutters and thermostats are for display only.',
  'Abwesend':'Away','Nacht':'Night','Urlaub':'Vacation','Filmabend':'Movie night','Gäste':'Guests','Homeoffice':'Home office','Reinigung':'Cleaning','Licht bleibt aus':'Light stays off',
  'Hausmodus übernommen':'Home mode applied','Keine externen Ziele':'No external targets','Synchronisierung ausstehend':'Synchronisation pending','Pausiert':'Paused','Quelle fehlt':'Source missing','Urlaubsschalter von Shutter Captain prüfen':'Check the vacation switch of Shutter Captain',
  // Zone settings
  '1 · Lichtzone':'1 · Light zone','2 · Automatik':'2 · Automation','Bereich vorschlagen':'Suggest an area','Vorschläge vor dem Speichern prüfen, besonders Gruppen und Messgeräte.':'Check suggestions before saving, especially groups and meters.','Lichtvorlage auswählen':'Choose lighting preset','Neutrale Vorlage laden':'Load portable preset','Neutrale Vorlage speichern':'Save portable preset','Beispiele':'Examples','Durchgang':'Passage','Arbeitsplatz':'Workspace','Sanftes Abendlicht':'Soft evening light',
  'Übernimmt nur Helligkeit, Zeiten, Luxgrenze, Toleranz, Tagesprofil und Sonnenanpassung. Geräte, Freigaben und Betriebsart bleiben unverändert.':'Only applies brightness, times, illuminance limit, tolerance, daily profile and sun adjustment. Devices, sharing and operating mode stay unchanged.','Mehrfachauswahl mit Strg. Gruppen und deren Mitglieder nicht zusammen verwenden.':'Select several with Ctrl. Do not use groups together with their members.','HA-Szenen':'HA scenes',
  'Simulation ohne automatische Schaltbefehle':'Simulate without automatic commands','Manuelle Schaltflächen bleiben wirksam. Für Simulation die Automatik und die Übertragung an andere Captains ausschalten.':'Manual buttons still work. For simulation, turn off automation and the transfer to other Captains.','Automatik aktivieren':'Enable automatic control','Nur nach Zeitplan und Regeln steuern':'Control by schedule and rules only','Für ein Zeitprogramm die Präsenzfelder leer lassen. Eine Profil- oder Lichtwertregel mit Zeitraum oder Bedingung festlegen. Danach gilt der Nachlauf.':'For a time program, leave the occupancy fields empty. Add a profile or level rule with a period or condition. The off delay applies afterwards.',
  'Präsenz':'Occupancy','Helligkeit in Lux':'Illuminance in lux','Weitere Sensoren und Schutz vor Doppelsteuerung':'More sensors and conflict prevention','Zusätzliche Präsenz':'Extra occupancy','Zusätzliche Präsenz (ODER)':'Extra occupancy (OR)','Alle Präsenzsensoren erforderlich (UND statt ODER)':'All occupancy sensors required (AND instead of OR)','Blockierende Automationen':'Blocking automations','Ausschalten erst bei Aus':'Switch off only when this is off','Signalstärke zur Diagnose (dBm oder %)':'Signal strength for diagnostics (dBm or %)','Gerätelaufzeit oder letzter Start':'Device uptime or last start','Zweiter Luxsensor (kleinerer Wert zählt)':'Second illuminance sensor (lower value counts)',
  'Umschalter (Ein = zweiter Sensorsatz)':'Switch (on = second set of sensors)','Zweiter Sensorsatz per Schalter':'Second set of sensors by switch','Alternative Präsenz':'Alternative occupancy','Alternativer Luxsensor':'Alternative illuminance sensor','Alternative Einschaltgrenze (lx)':'Alternative switch-on limit (lx)',
  'Einschaltverzögerung (s)':'On delay (s)','Nachlauf (Sekunden)':'Off delay (seconds)','Übergang (s)':'Transition (s)','Einschalten unter (lx)':'Switch on below (lx)','Abschalten ab Lux (0 = aus)':'Switch off from lux (0 = off)','Konstantlicht in Lux (0 = aus)':'Constant light in lux (0 = off)','Toleranz in Lux':'Tolerance in lux','Konstantlicht und Farbtemperatur abstimmen':'Tune constant light and colour temperature','Untergrenze beim Nachregeln (%)':'Lower limit when adjusting (%)','Maximaler Schritt (Prozentpunkte)':'Largest step (percentage points)','Mindestabstand der Korrekturen (s)':'Minimum time between corrections (s)','Lux-Kalibrierfaktor':'Lux calibration factor','Konstantlicht mit dem Median der letzten drei Messungen regeln':'Control constant light with the median of the last three readings',
  'Luxsensor kalibrieren':'Calibrate illuminance sensor','Referenz am gleichen Ort und bei gleichbleibendem Licht messen. Bei zwei Sensoren zählt der kleinere gültige Wert. Der Faktor gilt auch für das Alternativprofil.':'Measure the reference in the same place and in steady light. With two sensors, the lower valid value counts. The factor also applies to the alternative profile.','Referenz (lx)':'Reference (lx)','Faktor berechnen':'Calculate factor','In Entwurf übernehmen':'Apply to draft','Referenzwert geteilt durch Sensorwert. Gilt für alle Lux-Grenzen der Zone.':'Reference value divided by sensor value. Applies to all lux limits of the zone.','Positive Referenz eingeben.':'Enter a positive reference.','Keine gültige positive Luxmessung.':'No valid positive lux reading.','Faktor außerhalb des Bereichs 0,1 bis 10. Messposition prüfen.':'Factor outside the range 0.1 to 10. Check the measuring position.','Faktor im Entwurf. Schaltschwellen prüfen und speichern.':'Factor in the draft. Check the limits and save.','Messung fehlgeschlagen':'Measurement failed',
  'Priorität der Helligkeitsregelung':'Priority of brightness control','Konstantlicht':'Constant light','Der höhere Wert gewinnt. Bei Gleichstand regelt Konstantlicht. Das Tagesprofil kann weiterhin die Farbtemperatur steuern.':'The higher value wins. Constant light controls when both are equal. The daily profile can still control the colour temperature.','Wärmster automatischer Weißton (K)':'Warmest automatic white (K)','Kühlster automatischer Weißton (K)':'Coolest automatic white (K)','Werte für das automatische Profil. Feste Szenen und Lichtwertregeln behalten ihre Vorgaben. Die Leuchte begrenzt den nutzbaren Farbbereich.':'Values for the automatic profile. Fixed scenes and level rules keep their own values. The light limits the usable colour range.',
  'Helligkeit':'Brightness','Helligkeit (%)':'Brightness (%)','Nachts (%)':'At night (%)','Nachtlicht 22–6 Uhr':'Night light 10 pm to 6 am','Tageslichtprofil':'Daylight profile','alle 15 Minuten Helligkeit und Lichtfarbe anpassen':'adjust brightness and colour every 15 minutes','Sonnenhöhe für Helligkeit und Weißton berücksichtigen':'Use solar elevation for brightness and white temperature','24-Stunden-Kurven':'24-hour curves','Helligkeit relativ zum Zonenmaximum. Punkte ziehen oder Werte eingeben. Nachtlicht und feste Regeln haben Vorrang.':'Brightness relative to the zone maximum. Drag points or enter values. Night light and fixed rules take precedence.',
  'Farbtemperatur (K)':'Colour temperature (K)','Stützpunkt':'Curve point','Minute des Tages':'Minute of the day','Eigene Kurve anlegen':'Create own curve','Wie Tagesprofil':'Same as daily profile','Standardkurve':'Default curve','Manuelle Dimmwerte lokal lernen':'Learn manual adjustments locally','Ab drei Tagen im selben Vierstundenfenster. Korrektur um höchstens 15 Prozentpunkte, begrenzt auf die Zonenhelligkeit.':'From three days in the same four-hour window. Corrects by at most 15 percentage points, limited to the zone brightness.',
  'Manuelle Pause (Minuten)':'Manual hold (minutes)','Externe Änderungen pausieren die Zone. Die Automatik schaltet nur selbst eingeschaltete Leuchten aus.':'External changes pause the zone. The automation only switches off lights that it turned on itself.','Höchste passende Priorität zuerst. Gleiche Uhrzeiten gelten ganztägig. Ohne Wochentagauswahl gilt die Regel jeden Tag. Präsenz und Luxgrenze bleiben Voraussetzung.':'Highest matching priority first. Identical times apply all day. Without selected weekdays, the rule applies every day. Occupancy and illuminance limit are still required.','Neuer Start mit aktuellen Sensorwerten, ohne Speichern oder Schalten. Manuelle Pausen und bereits laufende Nachlaufzeiten sind ausgenommen.':'A new start with current sensor values, without saving or switching. Manual pauses and running off delays are left out.','Testtag':'Test day','Testzeit':'Test time',
  'Abwesenheit (Ein sperrt Einschalten)':'Absence (on blocks switching on)','Rollladen':'Cover','Thermostat':'Thermostat','Luxgrenze bei Beschattung (0 = Standard)':'Illuminance limit when shaded (0 = default)','Heating Captain · Präsenzschalter mit away-Attribut':'Heating Captain · presence switch with away attribute','Tageslichtwunsch als Ereignis melden':'Report daylight request as an event','Hausmodus mit anderen Captains synchronisieren':'Synchronise home mode with other Captains','Modus automatisch übertragen, auch bei ausgeschalteter Lichtautomatik':'Transfer the mode automatically, even with light automation off','Nur mit input_select. Start und Moduswechsel setzen die ausgewählten Ziele. Manuell pausiert die Übertragung.':'Only with input_select. Startup and mode changes set the selected targets. Manual pauses the transfer.','Urlaubsschalter':'Vacation switch',
  'Im Urlaub abends Anwesenheit simulieren (nur bei freiem Raum)':'Simulate presence in the evening during vacation (only when the room is free)','Dynamischer Strompreis':'Dynamic electricity price','Tagesziel in Wh (0 = aus)':'Daily target in Wh (0 = off)','Hinweis in der Analyse. Keine automatische Abschaltung. Quelle in der Reihenfolge Zähler, Leistungsmessung, Modell.':'Notice in the analysis. Nothing is switched off automatically. Source in the order meter, power measurement, model.','Watt pro Leuchte (0 = kein Modell)':'Watts per light (0 = no model)','Stand-by pro Leuchte (W)':'Standby per light (W)','Leistung (W oder kW)':'Power (W or kW)','Energiezähler':'Energy meter','Strompreis (ct/kWh, 0 = aus)':'Electricity price (ct/kWh, 0 = off)',
  'Szenenstart inkl. freigegebener Heiz- und Sichtschutzaktionen in 3D zulassen':'Allow starting scenes in 3D, including shared heating and privacy actions','Zonenname, Leuchten, Szenen, Status, Hausmodus, Lux und Präsenz für Connect freigeben (Admins)':'Share zone name, lights, scenes, status, home mode, lux and occupancy with Connect (admins)',
  'Hausmodus übertragen? Der Urlaubsschalter wird im Urlaub aktiviert und sonst deaktiviert. Zugeordnete Heizprofile werden angewendet.':'Transfer the home mode? The vacation switch is turned on during vacation and off otherwise. Assigned heating profiles are applied.','Zone entfernen':'Remove zone','Zone entfernen? Die Geräte bleiben unverändert.':'Remove zone? The devices stay unchanged.','Ungültige Lichtvorlage':'Invalid lighting preset','Ungültiger Profilwert':'Invalid preset value','Vorlage übernommen. Werte prüfen und speichern.':'Preset applied. Check the values and save.','Vorlage zu groß':'Preset too large',
  // Decisions of the automation
  'Komfort':'Comfort','Automatik':'Automatic','Zeitprogramm':'Time program','Konfliktschutz':'Conflict protection','Bereit':'Ready','Pause':'Pause','Manuelle Pause':'Manual pause','Manuelle Gruppe':'Manual group','Automatik pausiert':'Automation paused','Fehler':'Error','Pause 60 s':'paused for 60 s','Leuchte nicht erreichbar':'Light not reachable','Ausschalten wird nachgeholt':'switches off as soon as it is back','Licht bereits belegt':'Light is already on','Licht bereits eingeschaltet':'Light is already on',
  'Alle unterwegs':'Everybody away','Bestehende Automatik aktiv oder unbekannt':'Existing automation active or unknown','Andere Automatik aktiv oder unbekannt':'Another automation active or unknown','Präsenz unbekannt':'Unknown occupancy','Präsenz aktiv':'Occupied','Raum belegt':'Room occupied','Raum frei':'Room empty','Nachlauf':'Switch-off delay','Nachlauf beendet':'Switch-off delay ended','Luxwert fehlt':'Lux reading missing','Luxwert ungültig':'Lux reading invalid','Genug Tageslicht':'Sufficient daylight','Tageslicht ausreichend':'Sufficient daylight',
  'Abwesend oder Status fehlt':'Away or state missing','Abwesenheit oder Status fehlt':'Away or state missing','Gesperrt':'Blocked','Daten fehlen':'data missing','Ausschalten gesperrt':'Switch-off blocked','Wiedereinschaltsperre':'Restart blocked','Einschaltverzögerung':'Switch-on delay','Kein aktives Zeitfenster':'No active time window','Freigabe beendet':'Permission ended','Nachtlicht':'Night light','Beschattung':'shading','Sonne':'sun','Lernwert':'learned value','Rollladen in Bewegung':'Shutter is moving','Schaltet gleich aus':'Switches off soon',
  'Modus pausiert':'Mode paused','Hausmodus pausiert':'Home mode paused','Simulation beendet':'Simulation ended','Regel sperrt Komfortlicht':'Rule blocks comfort lighting','Anwesenheitsfreigabe fehlt':'Presence permission missing','Warte auf Auslöser':'Waiting for a trigger','Kein passender Auslöser im Zeitfenster':'No matching trigger within the time window','Heimkehr':'Arrival','Heimkehr beendet':'Arrival lighting ended','Orientierungslicht':'Path lighting','Orientierungslicht beendet':'Path lighting ended',
  'Zusatzlicht':'Supplementary light','Zusatzlicht aktiv':'Supplementary light active','Zusatzlicht beendet':'Supplementary light ended','Quelle prüfen':'check source','Gerätefehler':'device error','Szene':'Scene','Folge pausiert':'Sequence paused','Folge beendet':'Sequence ended','Folge abgeschlossen':'Sequence finished','Folge gestoppt':'Sequence stopped','externer Eingriff':'external change','Hausaktion':'whole-home action','Folge nach Änderung beendet':'Sequence ended after a change','Folge durch Zusatzlicht beendet':'Sequence ended by supplementary light',
  'Lichtprofil':'Light profile','Von Hand eingestellt':'Set by hand','Von Hand geändert':'Changed by hand','Von Hand beendet':'Stopped by hand','Angepasst':'Adjusted','Vorheriger Zustand':'Previous state','Raum inzwischen leer':'Room is empty by now','Szene beendet':'Scene ended','Automatik wieder aktiv':'Automation active again','Automatikpause':'Automation pause','Energiesparmodus':'Energy saving mode','Schlafmodus':'Sleep mode','Gästemodus':'Guest mode','Urlaubsmodus':'Vacation mode',
  'Alles ausschalten':'Everything off','Haus verlassen':'Leave home','Nach Hause kommen':'Come home','Aufwachlicht':'Wake-up light','Einschlaflicht':'Fall-asleep light','Mitlaufendes Licht':'Follow-me light','Urlaubslicht':'Vacation light','Nachtweg':'Night path','Reinigungslicht':'Cleaning light','Fernsehlicht':'Cinema light','Alarmlicht':'Alarm light','Lichtsignal':'Light signal','Energiesparen':'Energy saving',
  'Pause oder Szenenfolge aktiv':'Pause or scene sequence active','Optionale Sperre nicht erreichbar, sie wird übersprungen':'Optional lock not reachable, it is skipped','Präsenzsensor oder Zeitprogramm fehlt':'Occupancy sensor or time program missing','Simulation oder Automatikpause aktiv':'Simulation or automation pause active','Abwesenheit oder Sperre prüfen':'Check absence or lock','Hausmodus ist nicht Normal':'Home mode is not Normal',
  // Messages when something cannot be saved or started
  'Bitte neu laden':'Please reload','Bitte erneut versuchen':'Please try again','Der Helfer für diesen Raum ist nicht freigegeben':'The helper for this room is not released','Bitte neu laden und erneut versuchen':'Please reload and try again','Zonen wurden zwischenzeitlich geändert. Bitte neu laden.':'Zones were changed in the meantime. Please reload.','Einstellungen wurden inzwischen geändert. Bitte neu laden.':'Settings were changed in the meantime. Please reload.','Gruppen wurden geändert. Bitte neu laden.':'Groups were changed. Please reload.','Gruppen oder Zonen geändert. Bitte neu laden.':'Groups or zones were changed. Please reload.','Gruppen neu laden':'Reload groups','Verfügbare Ziele geändert. Bitte neu laden.':'Available targets changed. Please reload.','Geräteprofil geändert. Bitte neu laden.':'Light profile changed. Please reload.','Geräteprofile neu laden':'Reload light profiles','Leuchten wurden geändert. Bitte neu laden.':'Lights were changed. Please reload.','Übersicht wurde inzwischen geändert. Bitte neu laden.':'The overview was changed in the meantime. Please reload.','Raum wurde inzwischen geändert. Bitte neu laden.':'The room was changed in the meantime. Please reload.','Raumbild wurde inzwischen geändert':'The room picture was changed in the meantime','Die Abweichung besteht nicht mehr. Bitte neu laden.':'The difference no longer exists. Please reload.','Zonen mit derselben Automation gehen gemeinsam zurück. Bitte neu laden.':'Zones with the same automation go back together. Please reload.',
  'Zone fehlt':'Zone missing','Zone fehlt oder ist nicht freigegeben':'Zone missing or not released','Keine aktive Zone':'No active zone','Keine aktive Raumpräsenz':'No active room occupancy','Zonennamen müssen eindeutig sein':'Zone names must be unique','Gruppennamen müssen eindeutig sein':'Group names must be unique','Namen oder Kennungen müssen eindeutig sein':'Names or keys must be unique','Dieser Name ist bereits vergeben':'This name is already taken','Bereich nicht gefunden':'Area not found','Bereich nicht mehr vorhanden':'Area no longer exists','Unbekannter Bereich in der Bildsicherung':'Unknown area in the picture backup','Light Captain ist nicht geladen':'Light Captain is not loaded','Einstellungen stammen aus einer neueren Version von Light Captain':'The settings come from a newer version of Light Captain',
  'Doppelte Leuchte, fehlende Präsenz oder Steuerung beschäftigt':'Duplicate light, missing occupancy or control busy','Zonen mit virtuellen Leuchten bleiben lokal. Connect-Freigaben ausschalten.':'Zones with virtual lights stay local. Turn off Connect sharing.','Auslöser für Zusatzlicht auswählen':'Select a trigger for the supplementary light','Im Simulationsbetrieb nur Vorschau möglich':'Only a preview is possible in simulation','Zusatzlicht ausdrücklich bestätigen':'Confirm the supplementary light explicitly','Rauchmelder oder Alarmanlage prüfen':'Check smoke detector or alarm system','Paniklicht nicht freigegeben':'Panic light not released',
  'Zeitprogramm benötigt eine zeitlich oder durch Bedingungen begrenzte Startregel ohne Präsenz- und Urlaubssimulation':'A time program needs a start rule limited by time or conditions, without occupancy and vacation simulation','Sensoren oder Ausschaltsperre prüfen':'Check sensors or switch-off lock','Simulation, Sensoren, Luxgrenzen oder Leistung prüfen':'Check simulation, sensors, illuminance limits or power','Rollladen oder Heizzone und Profil fehlen':'Shutter or heating zone and profile missing','Szenennamen oder Lichtzuordnung prüfen':'Check scene names or assigned lights','Alle vier Heizprofile angeben':'Enter all four heating profiles','Helligkeit fehlt':'Brightness missing','Zusatzaktionen erneut bestätigen':'Confirm the additional actions again','Captain-Dienst fehlt':'Captain service missing','Nicht geladen':'Not loaded','Helligkeitssensor liefert keinen Wert':'The illuminance sensor reports no value','Unbekannte Hausaktion':'Unknown whole-home action','Unbekannter Hauszustand':'Unknown home state','Unbekannte Sonderfunktion':'Unknown special function',
  'Szene nicht gefunden':'Scene not found','Szene nicht freigegeben oder entfernt':'Scene not released or removed','Szene eventuell teilweise ausgeführt':'Scene may have run only in part','Szene enthält keine vorhandene Leuchte':'The scene contains no existing light','Verwendete Szene fehlt':'Used scene missing','Verwendete Sonderfunktion fehlt':'Used special function missing','Wirkung auswählen':'Choose an effect','Schnellzugriff':'Quick action','Schnellzugriff nicht gefunden':'Quick action not found','Schnellzugriff nicht freigegeben oder entfernt':'Quick action not released or removed','Skript oder Gerät ist nicht verfügbar':'Script or device is not available','Keine dieser Leuchten ist gerade erreichbar oder frei':'None of these lights is reachable or free right now','Einige Leuchten haben den Befehl nicht angenommen':'Some lights did not accept the command','Dieser Hauszustand ist in Home Assistant oder einem anderen Captain eingeschaltet und endet dort':'This house state is switched on in Home Assistant or another Captain and ends there','Gruppenbefehl eventuell teilweise ausgeführt':'Group command may have run only in part','Keine freigegebenen Ziele':'No released targets','Nicht für alle Leuchten berechtigt':'No permission for all lights','Die Lichtbedienung ist für diesen Benutzer nicht freigegeben':'Light control is not released for this user',
  'Testwert gehört nicht zum Entwurf':'The test value does not belong to the draft','Zuerst einen passenden Auslöser auswählen':'Select a matching trigger first','Ereignisregel auswählen':'Select an event rule','Maximal 32 Bedingungen einschließlich Gruppen':'At most 32 conditions including groups','Leere oder zu tief verschachtelte Bedingungsgruppe':'Condition group is empty or nested too deeply','Eine Farbtemperaturregel benötigt mindestens 1000 K':'A colour temperature rule needs at least 1000 K','Zeit oder Anzahl außerhalb des zulässigen Bereichs':'Time or count outside the allowed range','Wiederholungen benötigen eine Dauer. Gesamtlaufzeit höchstens 24 Stunden.':'Repetitions need a duration. Total time at most 24 hours.','Wiederholungen brauchen mindestens zwei Sekunden Abstand':'Repetitions need a gap of at least two seconds','Ereignis benötigt ein begrenztes Wirkfenster und einen eindeutigen Auslöser':'An event needs a limited period and a clear trigger','Eigenen Ereignistyp und vollständigen Datenfilter wählen':'Choose a custom event type and a complete data filter','Eigene Connect-Ereignisse sind ausgeschlossen':'Own Connect events are excluded','Verknüpfte Lichtszene prüfen':'Check the linked light scene','Zielzone fehlt oder ist die Ausgangszone':'Target zone is missing or is the source zone','Für die Zeitplanzone eine begrenzte Startregel wählen':'Choose a limited start rule for the scheduled zone','Mehr als 100 eigene und verknüpfte Regeln':'More than 100 own and linked rules',
  'Szenenfolge fehlt':'Scene sequence missing','Szenenfolgen eindeutig benennen':'Give each scene sequence a unique name','Szenenfolge benötigt vorhandene reine Lichtszenen':'A scene sequence needs existing scenes with light only','Eine Folge darf höchstens 24 Stunden dauern':'A sequence can last at most 24 hours','Erster Schritt muss sofort starten':'The first step must start immediately','Leuchten der Folge prüfen':'Check the lights of the sequence','Abstand muss mindestens der Überblendung und einer Sekunde entsprechen':'The gap must be at least the transition and one second','Bereits eine Folge aktiv':'A sequence is already active','Folge ist nicht mehr aktiv':'The sequence is no longer active','Status der Folge hat sich geändert':'The state of the sequence has changed','Tageskurve muss von 00:00 bis 24:00 aufsteigend sein':'The daily curve must rise from 00:00 to 24:00',
  'Ungültige oder zyklische Lichtgruppe':'Invalid or circular light group','Leuchte mehrfach enthalten':'Light included more than once','Leere Lichtgruppe':'Empty light group','Ungültige Leistung':'Invalid power','Standby darf die Nennleistung nicht überschreiten':'Standby must not exceed the rated power','Effekt benötigt eingeschaltetes Licht ohne feste Farbe':'An effect needs a light that is on without a fixed colour','Effekt nicht verfügbar':'Effect unavailable','Leuchtenverwaltung nicht bereit':'Light management not ready','Genau eine Aktion auswählen':'Choose exactly one action','Entfernen einer vorhandenen Leuchte bestätigen':'Confirm the removal of an existing light','Registrierung der Leuchte prüfen und neu laden':'Check the registration of the light and reload','Zuerst Zonenzuordnung, Lichtgruppe, Lichtstudio und Leuchtenprofil prüfen':'First check zone, light group, light studio and light profile','Leuchte zuerst aus der HA-Lichtgruppe entfernen':'First remove the light from the HA light group',
  'Heimkehrprofil ohne ausgewählte Quelle':'Arrival profile without a selected source','Unbekanntes Heimkehrprofil':'Unknown arrival profile','Heimkehrprofil muss länger als die Überblendung dauern':'The arrival profile must last longer than the transition','Die Leuchtdauer muss länger als die Überblendung sein':'The duration must be longer than the transition','Für Heimkehr und Orientierung das reine Zeitprogramm deaktivieren':'Turn off the pure time program for arrival and path lighting','Zusätzliche Präsenz benötigt einen Raumpräsenzsensor':'Extra occupancy needs a room occupancy sensor','Gebäudeanwesenheit und Raumpräsenz getrennt auswählen':'Select building presence and room occupancy separately','Für die Orientierung einen eigenen Auslöser wählen':'Choose a separate trigger for path lighting',
  'Für synchronisierte Zonen denselben Hausmodus wählen':'Choose the same home mode for synchronised zones','Gemeinsamen input_select für Hausmodus wählen':'Choose a shared input_select for the home mode','Abweichende Profile für dieselbe Heizzone':'Different profiles for the same heating zone',
  'Keine Umstellung gespeichert':'No move stored','Auswahl der Automationen prüfen':'Check the selected automations','Automation nicht verfügbar':'Automation unavailable','Automation noch aktiv':'Automation still active','Automation lässt sich nicht einschalten':'The automation cannot be turned on','Automation lässt sich nicht ausschalten':'The automation cannot be turned off',
  'Leuchten für die Vorschau auswählen':'Select lights for the preview','Keine erreichbare Leuchte in der Vorschau':'No reachable light in the preview','Eine Vorschau läuft noch':'A preview is still running','Datum prüfen':'Check the date','Abgebrochen, weil das Licht bedient wurde':'Stopped because the light was used','Der Sensor bemerkt die Leuchten kaum. Bitte bei wenig Tageslicht wiederholen oder den Sensor versetzen.':'The sensor hardly notices the lights. Please repeat with little daylight or move the sensor.','Vorlage nicht gefunden':'Template not found','Mindestens zwei Räume mit Bewegungsmelder auswählen':'Select at least two rooms with a motion sensor',
  'Aktivität nicht gefunden':'Activity not found','Sonderfunktion nicht gefunden':'Special function not found','Sonderfunktion ist ausgeschaltet':'The special function is turned off','Diese Funktion startet über ihren Auslöser':'This function starts through its trigger','Diese Hausaktion ist noch nicht freigegeben':'This whole-home action is not released yet','Alarm und Notfall müssen über allen anderen Prioritäten liegen':'Alarm and emergency must be above all other priorities','Alarm darf nicht unter der Notfallsteuerung liegen':'Alarm must not be below emergency control','Alarmlicht vor dem Start ausdrücklich bestätigen':'Confirm the alarm light explicitly before starting','Zeitpunkt außerhalb des zulässigen Bereichs':'Time outside the allowed range','Kleinster Wert liegt über dem größten':'The smallest value is above the largest','Aufwachlicht: Start muss wärmer als das Ende sein':'Wake-up light: the start must be warmer than the end','Szene oder Leuchten auswählen':'Select a scene or lights','Genau einen Auslöser wählen':'Choose exactly one trigger','Eigenen Ereignistyp wählen':'Choose a custom event type','Raumübergänge prüfen':'Check the ways between rooms','Raum, Zone oder Leuchte auswählen':'Select a room, zone or light',
  'Zugeordnetes Lichtprofil fehlt':'Assigned light profile missing','Verwendetes Lichtprofil fehlt':'Used light profile missing','Verwendete Lichtgruppe im Raum fehlt':'Used light group in the room missing','Verwendetes Gebäude fehlt':'Used building missing','Ein Ablauf darf höchstens 24 Stunden dauern':'A sequence can last at most 24 hours','Der erste Schritt startet sofort':'The first step starts immediately','Luxwerte prüfen: Toleranz kleiner als Sollwert, Mindestwert kleiner als Höchstwert':'Check the lux values: tolerance below target, minimum below maximum','Längster Nachlauf muss mindestens dem normalen Nachlauf entsprechen':'The longest off delay must be at least the normal off delay',
}
// Texts with values inside.
const englishParts=[
  [/^(An|Aus) (\d+ %)$/,(_,v,level)=>english[v]+' '+level],[/^(\d+) von (\d+) an$/,'$1 of $2 on'],[/^(\d+) min an$/,'$1 min on'],[/^(\d+) min ohne Präsenz$/,'$1 min without occupancy'],[/^([\d.]+) h an$/,'$1 h on'],[/^(\d+) Messtag$/,'$1 day measured'],[/^(\d+) Messtage$/,'$1 days measured'],[/^(\d+) Monat$/,'$1 month'],[/^(\d+) Monate$/,'$1 months'],[/^(\d+) Tageswerte$/,'$1 daily values'],
  [/^(\d+) eindeutige Leistungssensoren$/,'$1 separate power sensors'],[/^([\d.]+) Wh bei eingeschaltetem Licht ohne gemeldete Präsenz\. Nachlauf und Sensorabdeckung prüfen\.$/,'$1 Wh with the light on and no reported occupancy. Check off delay and sensor coverage.'],[/^Aus Leistung (≈ .*)$/,'From power $1'],[/^Modell (≈ .*)$/,'Model $1'],[/^Zähler (Δ [\d.]+ kWh)$/,'Meter $1'],[/^Zähler (Δ [\d.]+ kWh) seit Messbeginn heute$/,'Meter $1 since measuring started today'],
  [/^Beide an während (\d+) % der Zeit mit echtem oder virtuellem Licht$/,'Both on for $1 % of the time with real or virtual light'],[/^Mo–Fr (.*)$/,'Mon–Fri $1'],[/^Wochenende (.*)$/,'Weekend $1'],[/^(\d+) Unterbrechungen$/,'$1 interruptions'],[/^([\d.]+) s nicht erreichbar$/,'$1 s unavailable'],[/^([\d.]+) h erfasst$/,'$1 h recorded'],[/^Signal davor (.*)$/,'Signal before $1'],
  [/^Ziel (.*)$/,'Target $1'],[/^Präsenz (on|off|–|unknown|unavailable)$/,'Occupancy $1'],[/^Ist (unbekannt|an|aus)$/,(_,v)=>'Actual '+english[v]],[/^(\d+) s Übergang$/,'$1 s transition'],[/^Weitere Leuchten \((\d+)\)$/,'More lights ($1)'],[/^HA-Szenen \((\d+)\)$/,'HA scenes ($1)'],[/^Profil für (.*)$/,(_,v)=>'Profile for '+(english[v]||v)],
  [/^Alle Zonen ersetzen\? (\d+) Zonen laden\. Automatik und Freigaben werden deaktiviert\.$/,'Replace all zones? $1 zones will be loaded. Automation and sharing are turned off.'],[/^Hausmodus (.*) für alle verbundenen Zonen und Geräte aktivieren\?$/,(_,v)=>'Activate home mode '+(english[v]||v)+' for all linked zones and devices?'],
  [/^Ganze Zahl von (\S+) bis (\S+) erwartet$/,'Whole number from $1 to $2 expected'],[/^(Bitte auswählen|Auswahl prüfen): (.*)$/,(_,k,v)=>(k==='Auswahl prüfen'?'Check the selection: ':'Please select: ')+v],[/^(.*) nicht verfügbar$/,'$1 unavailable']]
const toEnglish=text=>{
  if(Object.hasOwn(english,text))return english[text]
  if(text.includes(' · ')||/^· | ·$/.test(text))return text.split(/( ?· ?)/).map(part=>/^ ?· ?$/.test(part)?part:toEnglish(part)).join('')
  for(const [pattern,to] of englishParts)if(pattern.test(text))return text.replace(pattern,to)
  return text
}
// The other Captains as people know them. The key is the technical name of the integration and is never shown.
const CAPTAINS={fab3d:['3D Captain','cube-outline','/fab3d'],heating_captain:['Heating Captain','radiator','/heating-captain'],shutter_captain:['Shutter Captain','window-shutter','/shutter-captain']}
const captainName=id=>CAPTAINS[id]?.[0]||String(id??'').split('_').filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')
// What the values of Captain Connect are called in the settings, the most telling ones first.
const CONNECT_WORDS={'room.temperature':['Raumtemperatur','room temperature'],'room.humidity':['Luftfeuchte','humidity'],'room.climate':['Luftfeuchte','humidity'],
  'room.occupancy':['Anwesenheit','occupancy'],'room.activity':['Raumnutzung','room use'],'room.illuminance':['Helligkeit im Raum','room brightness'],
  'room.floor_area':['Raumgröße','room size'],'room.height':['Raumhöhe','room height'],'outdoor.temperature':['Außentemperatur','outdoor temperature'],
  'heating.target':['Solltemperatur','target temperature'],'heating.demand':['Heizbedarf','heating demand'],'cooling.demand':['Kühlbedarf','cooling demand'],'heating.eco':['Energiesparen','energy saving'],
  'shutter.position':['Rollladenstellung','shutter position'],'shutter.state':['Rollladenstellung','shutter position'],'shutter.tilt':['Lamellenstellung','slat position'],'shutter.shading':['Beschattung','shading'],
  'shutter.recommendation':['Empfehlung für Rollläden','shutter recommendation'],'shutter.next_open':['nächste Rollladenfahrt','next shutter movement'],'shutter.next_close':['nächste Rollladenfahrt','next shutter movement'],
  'window.contact':['Fensterkontakt','window contact'],'window.state':['Fensterkontakt','window contact'],'window.area':['Fenstergröße','window size'],'window.azimuth':['Fensterausrichtung','window orientation'],
  'lighting.state':['Licht an oder aus','light on or off'],'lighting.brightness':['Helligkeit der Leuchten','light brightness'],'lighting.temperature':['Lichtfarbe','light colour'],'lighting.rgb':['Lichtfarbe','light colour'],'lighting.target':['geplante Helligkeit','planned brightness'],
  'energy.power':['Leistung','power'],'energy.consumption':['Stromverbrauch','energy use'],'building.vacation':['Urlaub','vacation'],'building.sleep':['Schlafenszeit','sleep time'],'building.mode':['Hausmodus','house mode'],
  'device.area':['Raumzuordnung','room assignment'],'cover.thermostat':['Thermostat am Rollladen','thermostat of the shutter']}
const lookKey='captain.appearance.v1',lookEvent='captain-appearance-change'
const photoDefaults={image:'',x:50,y:50,zoom:100,shade:0,overlay:12}
const photoStyle=p=>Object.keys(photoDefaults).slice(1).map(k=>'--'+k+':'+(Number(p[k])||0)+'%').join(';')
// Pictures that ship with Light Captain. The first matching name wins, then the icon of the area.
const stockRooms=[
  ['toilet',/wc\b|toilet|klosett|restroom/i,/toilet/],['laundry',/wasch|hauswirtschaft|\bhwr\b|laundry|utility/i,/washing|tumble/],
  ['bath',/\bbad|bad\b|bath|dusch|shower|sauna/i,/shower|bathtub/],['kids',/kind|\bkids?\b|child|baby|nursery|spielzimmer|playroom|jugend/i,/teddy|baby|toy/],
  ['hall',/flur|diele|gang\b|eingang|treppe|\bhall|hall\b|stair|entrance|corridor|landing|foyer|garderobe/i,/door|stairs|coat-rack/],
  ['kitchen',/k(ü|ue|u)che|kitchen/i,/fridge|stove|countertop|pot-|chef/],['dining',/\bess|speisezimmer|dining/i,/silverware|table-/],
  ['bedroom',/schlaf|\bbed|bedroom|eltern|gäste|gast|guest/i,/bed/],['office',/büro|buero|arbeit|office|study|schreib|gaming/i,/desk|laptop|monitor/],
  ['living',/wohn|living|lounge|salon|stube|wintergarten|kamin|fernseh/i,/sofa|television|fireplace/],
  ['outdoor',/garten|garden|terras|balkon|balcony|patio|\bhof|außen|aussen|outdoor|veranda|yard/i,/tree|flower|balcony|grill/],
  ['garage',/garage|carport|werkstatt|workshop|schuppen/i,/garage|car\b/],
  ['storage',/abstell|vorrat|speise?kammer|kammer|lager|speicher|storage|pantry|closet|keller|basement|cellar|technik|heizung|dachboden|attic|ankleide/i,/archive|package|wardrobe/]]
const stockKind=room=>[room?.name,...(Array.isArray(room?.aliases)?room.aliases:[])].map(n=>stockRooms.find(([,words])=>words.test(n||''))?.[0]).find(Boolean)||
  stockRooms.find(([,,glyph])=>glyph.test(room?.icon||''))?.[0]||'neutral'
const stockNames={living:['Wohnzimmer','Living room'],kitchen:['Küche','Kitchen'],dining:['Essbereich','Dining area'],bedroom:['Schlafzimmer','Bedroom'],kids:['Kinderzimmer','Kids room'],
  bath:['Badezimmer','Bathroom'],toilet:['WC','Toilet'],hall:['Flur','Hallway'],storage:['Abstellraum','Storage'],office:['Arbeitszimmer','Office'],laundry:['Waschküche','Laundry'],
  garage:['Garage','Garage'],outdoor:['Garten','Garden'],neutral:['Neutral','Neutral']}
const stockUrl=kind=>'/light_captain/rooms/'+kind+'.webp?v=1'
const fresh = () => ({name:'',lights:[],scenes:[],presence:'',lux:'',away:'',cover:'',climate:'',
  protectionMode:'off',panicEnabled:false,smokeSensor:'',alarmPanel:'',warnAfterMinutes:0,
  residents:[],firstArrival:false,guideSensors:[],arrivalProfiles:{},
  arrivalStart:'00:00',arrivalEnd:'00:00',arrivalLevel:65,arrivalSeconds:180,
  guideStart:'22:00',guideEnd:'06:00',guideLevel:12,guideSeconds:60,
  curve:[],weekendCurve:[],requireAll:false,daylightPriority:40,adaptivePriority:30,luxFactor:1,luxMedian:false,
  dailyWh:0,maxStep:8,interval:30,minDim:1,warm:1000,cool:10000,
  shareV3:false,localArea:'',signal:'',uptime:'',trialOptional:'',holdOff:'',secondLux:'',alternateSwitch:'',alternatePresence:'',alternateLux:'',alternateThreshold:6,
  trial:false,schedule:false,waitLinked:false,extra:[],guard:[],rules:[],onDelay:0,offLux:0,targetLux:0,band:25,fade:2,watts:0,standby:0,tariff:'',daylightRequest:false,
  solar:false,learn:false,sync:false,vacation:'',heatTarget:'',mapping:{},presets:[],adaptive:false,simulate:false,control:false,mode:'',shade:'',heating:'',power:'',energy:'',shadeLux:0,price:0,pauseMinutes:60,
  auto:false,night:true,share:false,level:70,low:10,delay:180,threshold:150})

// A portable profile deliberately has no names, entities, actions or permissions.
const profileFields=['level','low','night','delay','threshold','onDelay','fade','adaptive','solar','band']
const starters={basic:{},path:{level:65,delay:35,low:8,threshold:40},
  desk:{level:95,delay:600,threshold:350,adaptive:true},soft:{level:40,low:5,fade:4,delay:240}}
const profileOf=z=>({format:'light-captain-profile',version:1,
  settings:Object.fromEntries(profileFields.map(k=>[k,z[k]]))})

// Setup assistant. Names only suggest a kind of room, the person can change it.
const roomKinds=[['basic','Wohnraum','Living space'],['path','Durchgang','Passage'],['desk','Arbeitsplatz','Workspace'],['soft','Ruheraum','Quiet room']]
const kindOf=name=>/flur|diele|gang\b|treppe|hall|stair|entrance|corridor|landing/i.test(name)?'path':
  /büro|arbeits|werkstatt|office|study|workshop/i.test(name)?'desk':/schlaf|bedroom/i.test(name)?'soft':'basic'
const starterScenes=[['Hell','Bright',100,4000],['Entspannen','Relax',35,2400],['Nacht','Night',8,2200]]
const pool=async(items,run,size=8)=>{
  const queue=[...items]
  await Promise.all(Array.from({length:Math.min(size,queue.length)},async()=>{while(queue.length)await run(queue.shift())}))
}
// Every step of an automation that switches light, as a set of the words it contains. Everything else it does goes to more.
const lightSteps=(node,out=[],more=new Set())=>{
  if(!node||typeof node!=='object')return out
  if(!Array.isArray(node)){
    const name=typeof (node.action??node.service)==='string'?node.action??node.service:''
    const [,domain,verb]=name.match(/^(light|homeassistant|scene|switch|hue)\.(turn_on|turn_off|toggle|activate_scene)$/)||
      (typeof node.scene==='string'?[0,'scene','turn_on']:['light','switch'].includes(node.domain)&&node.device_id&&/^(turn_on|turn_off|toggle|brightness_\w+|flash)$/.test(node.type)?[0,node.domain,node.type]:[])
    if(verb){
      out.push({off:verb==='turn_off',plug:domain==='switch',scene:domain==='scene'||domain==='hue',words:new Set(JSON.stringify(node).match(/[\w.-]+/g))})
      return out
    }
    if(name)more.add(name)
  }
  for(const child of Object.values(node))lightSteps(child,out,more)
  return out
}

const fixtureIcons={
  bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z M9 21h6',
  pendant:'M12 2v7 M4 17a8 8 0 0 1 16 0z M10 20h4',
  floor:'M8 3h8l3 9H5z M12 12v9 M7 21h10 M16 12v4',
  spot:'M4 3h16 M12 3v4 M7 9l8-3 4 9-9 3z M12 21l1-1 M18 19l1 2',
  strip:'M3 8h18v8H3z M7 11v2 M12 11v2 M17 11v2',
  wall:'M4 3v18 M4 12h5 M9 7h8v10H9z M11 4l-1-2 M15 4l1-2 M11 20l-1 2 M15 20l1 2'
}
const fixtureGlyph=k=>`<svg class="fixtureGlyph" width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${Object.hasOwn(fixtureIcons,k)?fixtureIcons[k]:fixtureIcons.bulb}"/></svg>`

// Start page building blocks. The backend validates the same keys.
const homeWidgets=['metrics','rooms','actions','notices','favorites']
const homeKpis=['on','rooms','auto','offline','trial','power','energy','presence']
const homeDefault={widgets:['metrics','rooms'],kpis:['on','rooms','auto','offline']}
const homeSizes=['s','m','l','xl'],homeWidths=['third','half','wide','full']
const homeWidth=(config,key)=>config.widths[key]||(['metrics','rooms'].includes(key)?'full':'half')

// Icons come from Home Assistant, as in the other Captains. These outlines only step in
// where <ha-icon> is not loaded.
const glyphs={
  'view-dashboard-outline':'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
  'lightbulb-group-outline':'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z M9 21h6',
  'layers-outline':'m12 3 9 5-9 5-9-5z M3 13l9 5 9-5',
  'floor-plan':'M3 3h18v18H3z M12 3v8 M12 16v5 M3 14h5 M12 9h9',
  'robot-outline':'M5 8h14v11H5z M12 8V4 M9 13v1 M15 13v1 M2 12v4 M22 12v4',
  'chart-line':'M3 3v18h18 M7 15l4-5 4 3 5-7',
  'link-variant':'M8 12h8 M10 7H7a5 5 0 1 0 0 10h3 M14 7h3a5 5 0 1 1 0 10h-3',
  'history':'M3 12a9 9 0 1 0 3-7L3 8 M3 3v5h5 M12 7v5l4 2',
  'heart-pulse':'M2 12h5l3-8 4 16 3-8h5',
  'power':'M12 3v9 M6 6a9 9 0 1 0 12 0',
  'drag':'M9 5v.1 M15 5v.1 M9 12v.1 M15 12v.1 M9 19v.1 M15 19v.1',
  'view-dashboard-edit-outline':'M3 3h7v9H3z M14 3h7v4h-7z M3 16h7v5H3z M14 21l1-4 5-5 2 2-5 5z',
  'translate':'M3 5h10 M8 3v2 M5 9c2 4 5 5 7 6 M11 5c0 5-4 9-8 10 M12 21l4-10 4 10 M14 17h4',
  'fullscreen':'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  'fullscreen-exit':'M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5',
  'cog-outline':'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
  'plus':'M12 5v14 M5 12h14',
  'close':'M6 6l12 12 M18 6 6 18',
  'eye-outline':'M2 12c5-9 15-9 20 0-5 9-15 9-20 0z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  'eye-off-outline':'M2 12c5-9 15-9 20 0-5 9-15 9-20 0z M4 3l16 18',
  'arrow-up':'M12 20V5 M6 11l6-6 6 6',
  'arrow-down':'M12 4v15 M6 13l6 6 6-6',
  'arrow-left':'M20 12H5 M11 6l-6 6 6 6',
  'chevron-right':'m9 5 7 7-7 7',
  'restore':'M3 12a9 9 0 1 0 3-7L3 8 M3 3v5h5',
  'content-save':'M4 4h13l3 3v13H4z M8 4v5h7V4 M8 20v-6h8v6',
  'home-lightbulb-outline':'M3 11l9-8 9 8 M5 10v11h14V10 M10 18c0-2-2-2-2-4a4 4 0 0 1 8 0c0 2-2 2-2 4z',
  'flask-outline':'M9 3h6 M10 3v7l-6 11h16l-6-11V3',
  'lightbulb-off-outline':'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z M9 21h6 M3 3l18 18',
  'flash-outline':'M13 2 5 14h6l-1 8 9-13h-7z',
  'lightning-bolt':'M13 2 5 14h6l-1 8 9-13h-7z',
  'account-group':'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M3 20c0-8 12-8 12 0 M16 6a3 3 0 0 1 0 5 M17 14c3 0 4 3 4 6',
  'bell-outline':'M5 18h14l-2-3V10a5 5 0 0 0-10 0v5z M10 21h4',
  'star-outline':'m12 3 3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',
  'play-outline':'M7 4l12 8-12 8z',
  'palette-outline':'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9z M7 11v.1 M10 7v.1 M15 7v.1',
  'pencil-outline':'M4 20l1-5L16 4l4 4L9 19z M14 6l4 4',
  'thermometer':'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z',
  'thermostat':'M12 3a9 9 0 1 0 .1 0z M12 12l4-4',
  'water-percent':'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  'radiator':'M5 7v11 M9 7v11 M13 7v11 M17 7v11 M3 9h18 M3 16h18',
  'window-open-variant':'M4 4h16v16H4z M12 4v16 M12 12h8',
  'window-shutter':'M4 4h16v16H4z M4 8h16 M4 12h16 M4 16h16',
  'motion-sensor':'M10 5a2 2 0 1 0 .1 0z M6 20c0-7 8-7 8 0 M17 5c2 2 2 6 0 8','motion-sensor-off':'M10 5a2 2 0 1 0 .1 0z M6 20c0-7 8-7 8 0 M3 3l18 18',
  'white-balance-sunny':'M12 8a4 4 0 1 0 .1 0z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
  'check':'M5 13l5 5L20 7',
  'cube-outline':'M12 3l8 4.500v9L12 21l-8-4.500v-9z M4 7.500l8 4.500 8-4.500 M12 12v9',
  'lightbulb-on-outline':'M9 18c0-3-3-3-3-7a6 6 0 0 1 12 0c0 4-3 4-3 7z M10 21h4 M12 1v1 M3 4l1 1 M21 4l-1 1',
  'auto-fix':'M4 20 15 9 M13 7l4 4 M18 3v4 M16 5h4 M7 4v3 M5.500 5.500h3 M19 14v3 M17.500 15.500h3',
  'hand-back-right-outline':'M7 12V6a1.500 1.500 0 0 1 3 0v5 M10 10V4a1.500 1.500 0 0 1 3 0v6 M13 10V5a1.500 1.500 0 0 1 3 0v7 M16 9a1.500 1.500 0 0 1 3 0v6c0 4-3 6-6 6s-5-2-6-4l-3-5c1-1 2-1 3 0',
  'weather-sunset':'M3 18h18 M6 14a6 6 0 0 1 12 0 M12 3v3 M4 7l2 2 M20 7l-2 2',
  'refresh':'M20 11a8 8 0 1 0-1 5 M20 4v7h-7',
  'weather-night':'M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10z',
  'sofa-outline':'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3 M3 11h3v4h12v-4h3v7H3z M5 18v2 M19 18v2',
  'bed-outline':'M3 6v13 M3 16h18v3 M21 16v-3a3 3 0 0 0-3-3h-7v6 M7 10a1.500 1.500 0 1 0 .1 0z',
  'television':'M3 5h18v12H3z M8 21h8',
  'silverware-fork-knife':'M7 3v18 M4 3v5a3 3 0 0 0 6 0V3 M17 21V3c-3 2-3 7-3 10h3',
  'shower':'M4 21V7a4 4 0 0 1 8 0 M8 11a4 4 0 0 1 8 0z M9 14v2 M12 14v5 M15 14v2',
  'book-open-variant':'M12 6c-2-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1z M12 6v14',
  'party-popper':'M4 20l5-12 7 7z M14 4v3 M18 6l-2 2 M20 11h-3',
  'broom':'M19 4l-8 8 M8 10l6 6-3 5c-4 0-7-3-8-7z',
  'door':'M6 21V3h12v18 M3 21h18 M14 12v.1',
  'tree-outline':'M12 3a6 6 0 0 0-5 9 4 4 0 0 0 3 5h4a4 4 0 0 0 3-5 6 6 0 0 0-5-9z M12 10v11'
}
const icon=(name,own='')=>customElements.get('ha-icon')?`<ha-icon aria-hidden="true" icon="${own||'mdi:'+name}"></ha-icon>`:
  `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]||glyphs['lightbulb-group-outline']}"/></svg>`

// Shared Captain switch for light, dark and default. Every Captain ships it, the first one loaded wins.
if(!customElements.get('captain-appearance-v1'))customElements.define('captain-appearance-v1',class extends HTMLElement{
  connectedCallback(){
    const [light,dark,standard,group,hint]=this.lang==='de'?
      ['Hell','Dunkel','Standard','Darstellung in diesem Browser','Einstellungen der Integration verwenden']:
      ['Light','Dark','Default','Appearance in this browser','Use integration settings']
    const root=this.shadowRoot||this.attachShadow({mode:'open'})
    root.innerHTML=`<style>:host{display:inline-flex;vertical-align:middle;max-width:100%}
      div{display:flex;flex-wrap:wrap;gap:3px;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--primary-text-color) 7%,var(--card-background-color,#202125))}
      button{display:inline-flex;align-items:center;justify-content:center;gap:5px;font:inherit;font-size:13px;font-weight:600;color:var(--primary-text-color);background:transparent;padding:7px 10px;min-height:32px;border:none;border-radius:10px;cursor:pointer}
      button:hover{background:rgba(255,181,62,.17)}button[aria-pressed=true]{background:#ffb53e;color:#261b09;box-shadow:0 2px 8px #ad640325}
      ha-icon{--mdc-icon-size:16px}@media(pointer:coarse){button{min-height:44px}}@media(max-width:480px){button{padding:6px;font-size:12px}}</style>
      <div role="group" aria-label="${group}">
      <button type="button" data-mode="light"><ha-icon icon="mdi:white-balance-sunny"></ha-icon>${light}</button>
      <button type="button" data-mode="dark"><ha-icon icon="mdi:weather-night"></ha-icon>${dark}</button>
      <button type="button" data-mode="default" title="${hint}">${standard}</button></div>`
    const buttons=[...root.querySelectorAll('button')]
    const show=mode=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===(['light','dark'].includes(mode)?mode:'default'))))
    for(const button of buttons)button.onclick=()=>{
      const mode=button.dataset.mode,saved=preference(lookKey,mode==='default'?null:mode)
      window.dispatchEvent(new CustomEvent(lookEvent,{detail:{mode,transient:!saved}}))
    }
    this.sync=e=>{
      if(e.type==='storage'&&e.key!==null&&e.key!==lookKey)return
      show(e.detail?.mode||preference(lookKey))
    }
    window.addEventListener(lookEvent,this.sync)
    window.addEventListener('storage',this.sync)
    show(this.getAttribute('mode')||preference(lookKey))
  }
  disconnectedCallback(){
    window.removeEventListener(lookEvent,this.sync)
    window.removeEventListener('storage',this.sync)
  }
})

const rgbModes=['rgb','rgbw','rgbww','hs','xy']
const colorChoices=[[0,100,'Rot','Red'],[25,100,'Orange','Orange'],[48,95,'Gelb','Yellow'],[120,90,'Grün','Green'],[175,85,'Türkis','Turquoise'],[230,95,'Blau','Blue'],[275,85,'Violett','Violet'],[325,75,'Pink','Pink']]
const whiteChoices=[[2200,'Kerze','Candle'],[2700,'Warm','Warm'],[4000,'Neutral','Neutral'],[6500,'Tageslicht','Daylight']]
// The wheel shows hue as angle and saturation as distance, always at full brightness.
const hsToRgb=(h,s)=>[5,3,1].map(n=>{
  const k=(n+h/60)%6
  return Math.round(255*(1-s/100*Math.max(0,Math.min(k,4-k,1))))
})
const hueColor=(h,s)=>'rgb('+hsToRgb(h,s).join(',')+')'
const hsToHex=(h,s)=>'#'+hsToRgb(h,s).map(v=>v.toString(16).padStart(2,'0')).join('')
const rgbToHs=([r,g,b])=>{
  const max=Math.max(r,g,b),d=max-Math.min(r,g,b)
  if(!d)return [0,0]
  const h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d
  return [(h*60+360)%360,100*d/max]
}
// Close enough for a preview dot, not a measurement.
const kelvinColor=k=>k<2500?'#ffb46b':k<3300?'#ffd29b':k<4800?'#fff0dc':'#dbe8ff'

// Colours and type of the panel. The view for the household inherits them.
const COLOURS=`:host{--bg:#141619;--page:radial-gradient(1200px 600px at 70% -10%,#23272d 0%,transparent 60%),#141619;--side:linear-gradient(180deg,#1a1d21,#15171a);--sideline:rgb(255 255 255/.05);--card:linear-gradient(180deg,#212429,#1c1f23);--tile:linear-gradient(180deg,#282c32,#23272c);--shadow:0 10px 30px rgb(0 0 0/.25),inset 0 1px 0 rgb(255 255 255/.035);--soft:#17191c;--field:#17191c;--btn:#2a2e34;--btnhover:#33383f;--line:rgb(255 255 255/.08);--edge:rgb(255 255 255/.1);--text:#f5f5f4;--dim:#afb5bf;--navtext:#c9cdd3;--navicon:#8d949d;--navon:linear-gradient(90deg,#503b1e,#332b20);--navontext:#fff;--muted:#8b929c;--range:#ffb53e;--brand:#ffb53e;--gold:#ffb53e;--primary:linear-gradient(180deg,#ffcb71,#ffb53e);--onbrand:#16181b;--hover:#ffcb71;--accent:#ffb53e;--wash:#ffb53e1f;--green:#4ade80;--red:#f87171;--blue:#38bdf8;--radius:18px;--inner:12px;--gap:16px;--pad:20px;display:block;height:100%;overflow:auto;background:var(--page);background-attachment:local;color:var(--text);font:14px/1.48 Roboto,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark;container-type:inline-size;scrollbar-width:thin;scrollbar-color:#33383f transparent}
    :host([light]){--bg:#f7f4ed;--page:#f7f4ed;--side:linear-gradient(#fffefa,#f8f2e7);--sideline:#e6dfd0;--card:linear-gradient(#fffefa,#fff);--tile:linear-gradient(#fffdf7,#fcf8ee);--shadow:0 4px 16px #66460c0b;--soft:#f9f5eb;--field:#fff;--btn:#f5efe1;--btnhover:#ede3cd;--line:#e6dfd0;--edge:#dcd3bf;--text:#24221d;--dim:#6b6257;--navtext:#4c453a;--navicon:#8b7f6c;--navon:#ffebbf;--navontext:#764300;--muted:#8d8270;--range:#bd7400;--onbrand:#261b09;--hover:#995b00;--accent:#895000;--wash:#ffebbf;--green:#1f6f42;--red:#a92f35;--blue:#0a6791;color-scheme:light;scrollbar-color:#d8cdb6 transparent}`

class LightCaptain extends HTMLElement {
  constructor(){
    super()
    this.root=this.attachShadow({mode:'open'})
    this.tab=0
    this.groupLevels=new Map()
    this.picked=new Set()
    this.view=['compact','list'].includes(preference('lc-view'))?preference('lc-view'):'photo'
    this.collapsed=preference('lc-sidebar')==='closed'
    preference('lc-wall',null)
    this.addEventListener('fullscreenchange',()=>this.fullButton())
    this.root.addEventListener('error',e=>{
      if(e.target.matches?.('.roomPhoto')&&!e.target.closest('dialog')){e.target.hidden=true;e.target.parentNode.classList.remove('framed')}
    },true)
    this.theme=preference(lookKey)||'default'
    this.language=preference('lc-language')||'de'
    this.syncTheme=e=>{
      if(e.type==='storage'&&e.key!==null&&e.key!==lookKey)return
      this.appearance(e.detail?.mode||preference(lookKey))
    }
    this.root.addEventListener('input',e=>{
      if(e.target.dataset.groupLevel)this.groupLevels.set(e.target.dataset.groupLevel,e.target.value)
      if(e.target.id==='pickKelvin')e.target.nextElementSibling.textContent=e.target.value+' K'
      if(e.target.matches('[data-dim],[data-area-dim],[data-attr="kelvin"],#pickDim'))e.target.nextElementSibling.textContent=e.target.value+(e.target.dataset.attr?'':' %')
      if(e.target.id!=='find'||e.isComposing)return
      if(this.tab===1&&this.showGroups){this.groupQuery=e.target.value;this.groupPage=0;this.draw();return}
      this.search=e.target.value;this.page=0;this.draw()
    })
    this.root.addEventListener('click',e=>this.clickHandler?.(e))
    this.root.addEventListener('change',e=>this.changeHandler?.(e))
    this.root.addEventListener('pointerdown',e=>{this.startSort(e);this.startPick(e)})
    this.root.addEventListener('keydown',e=>this.keyPick(e))
  }
  set narrow(value){
    this.slim=value
    if(this.house)this.house.narrow=value
    this.menuButton()
  }
  fullButton(){
    const button=this.root.querySelector('[data-full]')
    if(!button)return
    const on=this.matches(':fullscreen'),en=this.language==='en',text=on?(en?'Exit full screen':'Vollbild beenden'):(en?'Full screen':'Vollbild')
    button.innerHTML=icon(on?'fullscreen-exit':'fullscreen')+'<span>'+text+'</span>'
    button.title=button.ariaLabel=text
    button.setAttribute('aria-pressed',String(on))
  }
  async fullscreen(){
    if(this.matches(':fullscreen')){await document.exitFullscreen();return}
    try{await this.requestFullscreen({navigationUI:'hide'})}
    catch{throw Error(this.language==='en'?'This browser does not allow full screen here.':'Dieser Browser erlaubt hier kein Vollbild.')}
  }
  menuButton(){
    // Without this button there is no way back to the Home Assistant menu on a phone.
    const menu=this.root.querySelector('ha-menu-button')
    if(menu)Object.assign(menu,{hass:this.h,narrow:this.slim})
  }
  set hass(value){
    const mode=this.h?.themes?.darkMode
    const previous=this.h?.states
    this.h=value
    this.houseCard?.update(value)
    if(this.theme==='default'&&mode!==value.themes?.darkMode)this.appearance('default')
    if(!this.started){this.started=true;this.load()}
    else if(this.plain()){
      if(this.house)this.house.hass=value
      else if(this.guest&&this.data)this.refresh()
    }
    else if(this.data && !this.editing){
      this.refresh()
      const changed=id=>id&&previous?.[id]?.state!==value.states[id]?.state
      if(this.data.zones.some(z=>(['live','preview'].includes(z.protectionMode)&&
         [z.smokeSensor,z.alarmPanel,...(z.guard||[])].some(changed))||
         (z.auto||z.trial)&&(z.residents?.some(changed)||z.guideSensors?.some(changed))))this.refreshInputs()
    }
  }
  // Everybody without administrator rights only uses the light. The server refuses the rest as well.
  plain(){return this.h?.user?.is_admin===false||!!this.visiting}
  // Users see the overview the administrator arranged, or the plain page. The server decides which.
  async guestLoad(){
    const request=this.request=1+(this.request||0),here=()=>request===this.request&&this.plain()
    let file
    try{file=await (this.homeFile??=import('/light_captain/household.js?v=1.9.0'))}
    catch{this.homeFile=null;if(here()&&!this.data)this.root.textContent=this.language==='en'?'Light Captain could not be loaded. Please reload.':'Light Captain ließ sich nicht laden. Bitte neu laden.';return}
    if(!here())return
    if(!this.guest)this.language=this.guestLanguage()
    const values=this.guest&&this.tab===0?this.h.callWS({type:'light_captain/household_values'}).then(v=>{this.values=v},()=>{}):null
    let data
    try{data=await this.h.callWS({type:'light_captain/household_overview',language:this.language==='en'?'en':'de',view:this.tab===3?'analysis':'overview'})}
    catch(err){
      if(!here())return
      // The plain page says what is missing and keeps asking.
      if(this.data&&this.guest&&err?.code!=='unauthorized')return this.error(err)
      return this.household()
    }
    if(!here())return
    if(data?.page!=='overview')return this.household()
    if(values)await Promise.race([values,new Promise(done=>setTimeout(done,600))])
    if(!here()||this.picking)return
    const first=!this.guest
    if(first){
      this.guest=this.studio=new file.Guest(this,icon)
      this.house=this.handover=null
      this.tab=0;this.openArea=this.focusZone=null
    }
    if(this.tab===3&&!data.analysis)this.tab=0
    this.data={...data,captains:[],lightGroups:[],setup:{state:'done'}}
    this.loadedAt=new Date()
    this.draw()
    if(first)this.guestLoad()
  }
  guestLanguage(){
    return preference('lc-language')||(this.h.user?.is_admin===false&&!String(this.h.language||'de').startsWith('de')?'en':'de')
  }
  // An administrator looks at the page of the others and comes back to the settings.
  guestView(on){
    this.visiting=on
    this.house=this.guest=this.studio=this.handover=this.studioFile=this.handoverFile=this.data=null
    this.request=1+(this.request||0)
    this.search='';this.openArea=this.focusZone=null
    this.tab=on?0:9
    return this.load()
  }
  async household(){
    if(!this.house){
      // The element must exist before it gets its values.
      try{await (this.homeFile??=import('/light_captain/household.js?v=1.9.0'))}
      catch{this.homeFile=null;this.root.textContent=this.language==='en'?'Light Captain could not be loaded. Please reload.':'Light Captain ließ sich nicht laden. Bitte neu laden.';return}
      if(!this.plain())return
      if(!this.house){
        this.guest=this.studio=this.data=null
        this.translator?.disconnect();this.translator=null
        this.house=document.createElement('light-captain-household')
        this.house.narrow=this.slim
        if(this.visiting)this.house.back=()=>this.guestView(false)
        this.root.innerHTML='<style>'+COLOURS+'</style>'
        this.root.append(this.house)
      }
    }
    this.house.language=this.guestLanguage()
    this.house.hass=this.h
  }
  refreshInputs(){
    if(this.protectionTimer)return
    this.protectionTimer=setTimeout(()=>{
      this.protectionTimer=null
      if(this.isConnected&&!this.editing)this.load()
    },650)
  }
  connectedCallback(){
    window.addEventListener(lookEvent,this.syncTheme)
    window.addEventListener('storage',this.syncTheme)
    this.appearance(preference(lookKey))
    this.timer=setInterval(()=>{if(this.h&&!this.editing&&!this.studio?.still()&&!this.root.activeElement?.matches('#follow select'))this.load()},15000)
    this.countdown=setInterval(()=>{
      if(this.editing||!this.hasComfortTimer)return
      for(const node of this.root.querySelectorAll('[data-remaining]')){
        const left=Math.ceil((Number(node.dataset.remaining)-performance.now())/1000)
        node.textContent=left>0?left+' s':(this.language==='en'?'Checking':'Prüfung')
      }
    },1000)
  }
  disconnectedCallback(){
    clearInterval(this.timer)
    clearInterval(this.countdown)
    clearTimeout(this.protectionTimer)
    this.protectionTimer=null
    clearTimeout(this.playTimer)
    clearTimeout(this.pickTimer)
    clearTimeout(this.keyTimer)
    window.removeEventListener(lookEvent,this.syncTheme)
    window.removeEventListener('storage',this.syncTheme)
  }
  // Scenes, light profiles and special functions live in their own file. Without it the panel works as before.
  async studioLoad(){
    this.studioFile??=import('/light_captain/studio.js?v=1.9.0').then(m=>{if(!this.visiting)this.studio=new m.Studio(this,icon)},()=>{this.studio=null})
    this.handoverFile??=import('/light_captain/handover.js?v=1.9.0').then(m=>{if(!this.visiting)this.handover=new m.Handover(this,icon)},()=>{this.handover=null})
    await Promise.all([this.studioFile,this.handoverFile])
    try{await this.studio?.load();return null}catch(err){return err}
  }
  async load(){
    if(this.plain())return this.guestLoad()
    const request=this.request=1+(this.request||0)
    try {
      const view=this.zoneOpen()?({6:'analysis',7:'journal'})[this.sub]||'overview':({3:'analysis',4:'journal',5:'diagnostics'})[this.tab]||'overview'
      // Readings of the other Captains are optional. Without them the room still works.
      const studio=this.studioLoad(),onStudio=this.tab===10||!!this.studio?.sub(this.tab)
      const extra=this.tab===0&&!this.zoneOpen()?this.h.callWS({type:'light_captain/room_values'}).then(v=>{this.values=v},()=>{}):null
      const data=await this.h.callWS({type:'light_captain/get',view,
        ...(this.zoneOpen()&&this.sub===5?{daylight_zone:this.focusZone}:{})})
      // A slow partner must not hold up the lights. Its values appear with the next refresh.
      if(extra)await Promise.race([extra,new Promise(done=>setTimeout(done,600))])
      const missed=onStudio?await studio:await Promise.race([studio.then(()=>null),new Promise(done=>setTimeout(()=>done('late'),600))])
      if(missed==='late')studio.then(()=>{if(request===this.request&&!this.editing&&!this.picking&&!this.setup&&this.data)this.draw()})
      if(!this.editing&&!this.picking&&request===this.request){
        if(data.groupRevision!==this.data?.groupRevision)this.groupLevels.clear()
        this.data=data
        this.receivedAt=performance.now()
        this.loadedAt=new Date()
        // An untouched installation starts with the assistant, once and only if there is something to set up.
        if(data.setup===null&&!data.zones.length&&this.tab===0&&!this.setupSeen)this.setupStart()
        this.hasComfortTimer=data.details?.some(d=>d.comfort?.remaining>0||d.ruleProgress?.length)
        this.draw()
        if(missed instanceof Object)this.error(missed)
        clearTimeout(this.playTimer)
        const times=(data.details||[]).flatMap(d=>this.tab===7?(d.ruleProgress||[]):[d.timeline,d.comfort?.remaining>0?d.comfort:null])
          .filter(t=>t&&!t.paused&&Number.isFinite(t.remaining))
        if(this.isConnected&&[0,7,8].includes(this.tab)&&times.length){
          const wait=Math.min(...times.map(t=>t.remaining))
          if(wait<14)this.playTimer=setTimeout(()=>{if(!this.editing&&[0,7,8].includes(this.tab))this.load()},Math.max(1200,wait*1000+400))
        }
      }
    }catch(e){
      if(request!==this.request||this.editing)return
      if(this.root.querySelector('[role=alert]'))this.error(e)
      else this.root.textContent=e.message||String(e)
    }
  }
  capabilities(id){
    const s=this.h.states[id],a=s?.attributes||{},modes=a.supported_color_modes||[]
    const rgb=modes.some(m=>['rgb','rgbw','rgbww','hs','xy'].includes(m))
    const temp=modes.includes('color_temp')&&a.min_color_temp_kelvin>0&&a.max_color_temp_kelvin>a.min_color_temp_kelvin
    const effects=Array.isArray(a.effect_list)?[...new Set(a.effect_list.filter(x=>typeof x==='string'&&x.trim()&&x.length<=128))]:[]
    return {online:!a.restored&&['on','off'].includes(s?.state),on:s?.state==='on',a,rgb,temp,effects,
      dim:rgb||modes.some(m=>['brightness','color_temp','white'].includes(m)),fade:!!(a.supported_features&32)}
  }
  leafTargets(ids){
    const leaves=new Set(),seen=new Set(),pending=[...ids].reverse()
    while(pending.length){
      const id=pending.pop()
      if(seen.has(id)||typeof id!=='string'||!/^light\.[a-z0-9_]+$/.test(id))continue
      seen.add(id)
      const children=this.h.states[id]?.attributes?.entity_id
      if(Array.isArray(children)){for(let i=children.length-1;i>=0;i--)pending.push(children[i])}
      else leaves.add(id)
    }
    return [...leaves]
  }
  // Lamps nobody may switch right now, and those Home Assistant does not release for this user.
  lockedLights(){
    const ids=this.protectedLights()
    for(const id of this.data.fixed||[])ids.add(id)
    return ids
  }
  protectedLights(){
    const ids=new Set()
    this.data.zones.forEach((z,i)=>{
      if(z.protectionMode!=='live')return
      const smoke=this.h.states[z.smokeSensor],alarm=this.h.states[z.alarmPanel]
      if(this.data.details?.[i]?.protection?.blocked||
         (smoke?.state==='on'&&smoke.attributes?.device_class==='smoke'&&!smoke.attributes.restored)||
         (alarm?.state==='triggered'&&!alarm.attributes?.restored))z.lights.forEach(id=>ids.add(id))
    })
    if(ids.size){
      this.leafTargets(ids).forEach(id=>ids.add(id))
      for(const [id,state] of Object.entries(this.h.states)){
        if(id.startsWith('light.')&&Array.isArray(state.attributes?.entity_id)&&this.leafTargets([id]).some(e=>ids.has(e)))ids.add(id)
      }
    }
    return ids
  }
  refresh(){
    const locked=this.lockedLights()
    const guarded=!!this.protectedLights().size
    for(const scene of this.root.querySelectorAll('[data-scene]'))scene.disabled=guarded
    for(const node of this.root.querySelectorAll('[data-count]')){
      const z=this.data.zones[node.dataset.count],card=node.closest('article')
      const all=z.lights.map(id=>this.capabilities(id)),on=all.filter(l=>l.on),offline=all.filter(l=>!l.online).length
      const en=this.language==='en'
      node.textContent=on.length+' / '+all.length+(en?' on':' an')+(offline?' · '+offline+' offline':'')
      node.classList.toggle('on',!!on.length)
      node.classList.toggle('alert',!!offline)
      const power=card.querySelector('[data-power]')
      const protectedZone=locked.has(z.lights[0])
      power.disabled=protectedZone||offline===all.length
      const detail=this.data.details?.[node.dataset.count]
      for(const b of card.querySelectorAll('[data-run],[data-play]')){
        const action=b.dataset.play?.split(',')[1]
        b.disabled=(protectedZone&&action!=='stop')||(action==='start'&&!!(z.trial||detail?.timeline||detail?.suspended))
      }
      power.setAttribute('aria-pressed',String(!!on.length))
      const dim=card.querySelector('[data-dim]')
      const values=on.filter(l=>l.dim&&Number.isFinite(l.a.brightness))
      const pct=values.length?Math.round(values.reduce((sum,l)=>sum+l.a.brightness,0)/values.length/2.55):null
      if(dim){
        dim.disabled=protectedZone||!all.some(l=>l.dim&&l.online)
        if(this.root.activeElement!==dim){
          dim.value=pct??1
          dim.nextElementSibling.textContent=pct==null?'–':pct+' %'
        }
      }
      card.style.setProperty('--intensity',on.length?.82+.0018*(pct??100):.62)
      const rgb=on.find(l=>l.rgb&&['rgb','rgbw','rgbww','hs','xy'].includes(l.a.color_mode))?.a.rgb_color
      card.style.setProperty('--lamp',Array.isArray(rgb)&&rgb.length===3&&rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=255)?'rgb('+rgb.join(',')+')':'var(--brand)')
    }
    for(const b of this.root.querySelectorAll('[data-mode][data-source]'))b.setAttribute('aria-pressed',String(this.h.states[b.dataset.source]?.state===b.dataset.mode))
    for(const input of this.root.querySelectorAll('[data-attr]'))input.disabled=locked.has(input.dataset.entity)||!this.capabilities(input.dataset.entity).online
    for(const node of this.root.querySelectorAll('[data-state]')){
      const s=this.h.states[node.dataset.state],a=s?.attributes
      node.textContent=s ? [({on:'An',off:'Aus',unknown:'Unbekannt',unavailable:'Nicht erreichbar'})[s.state]||s.state,a.brightness!=null&&s.state==='on'?Math.round(a.brightness/2.55)+' %':'',
        a.current_position!=null?a.current_position+' %':'',a.current_temperature!=null?a.current_temperature+' °C':'',a.unit_of_measurement].filter(Boolean).join(' ') : 'Fehlt'
      node.classList.toggle('on',s?.state==='on')
      const row=node.closest('.row')
      if(row){
        const range=row.querySelector('input[type=range]')
        const unavailable=locked.has(node.dataset.state)||!['on','off'].includes(s?.state)||!!a?.restored
        for(const field of row.querySelectorAll('[data-effect],.effectPick'))field.disabled=unavailable
        const toggle=row.querySelector('button[data-toggle]')
        if(toggle)toggle.disabled=unavailable
        if(range){
          range.disabled=unavailable
          if(range!==this.root.activeElement&&a?.brightness!=null)
            range.value=Math.max(1,Math.round(a.brightness/2.55))
        }
      }
    }
    this.refreshRooms(locked)
    this.refreshPicker(locked)
  }
  name(id){return esc(this.data?.lightProfiles?.[id]?.alias||this.h.states[id]?.attributes?.friendly_name||id)}
  virtualManager(){
    const en=this.language==='en',items=this.data.virtualLights||[],revision=this.data.virtualRevision
    const box=document.createElement('dialog')
    box.className='virtualManager'
    box.setAttribute('aria-labelledby','virtualTitle')
    const modes={onoff:en?'On / off':'Ein / Aus',brightness:en?'Dimmable':'Dimmbar',
      color_temp:en?'White temperature · 2000–6500 K':'Weißtemperatur · 2000–6500 K',rgb:'RGB'}
    const switches=Object.entries(this.h.states).filter(([id,s])=>id.startsWith('switch.')&&
      !this.h.entities?.[id]?.hidden_by&&!s.attributes?.restored&&['on','off'].includes(s.state)&&
      !Array.isArray(s.attributes?.entity_id)).map(([id])=>{
      const area=this.h.areas?.[this.location(id)]?.name
      return `<option value="${esc(id)}">${this.name(id)}${area?' · '+esc(area):''} · ${esc(id)}</option>`
    })
    box.innerHTML=`<div class="virtualHeading"><h2 id="virtualTitle">${en?'Add a light':'Leuchte hinzufügen'}</h2>
      <button type="button" class="closeVirtual" aria-label="${en?'Close':'Schließen'}">×</button></div>
      <details class="sequence"><summary>${en?'Light connected to a switch or plug':'Leuchte an Schalter oder Steckdose'}</summary>
        <p>${en?'In Home Assistant, create a “Change device type of a switch” helper. Select the switch and choose Light. This hides the original switch. Check existing automations first.':'Erstelle in Home Assistant den Helfer „Gerätetyp eines Schalters ändern“. Wähle den Schalter und als Typ „Licht“. HA blendet den ursprünglichen Schalter aus. Prüfe vorher bestehende Automationen.'}</p>
        ${switches.length?`<label>${en?'Available switches for reference':'Verfügbare Schalter zum Nachschlagen'}
        <select id="virtualSwitch"><option value="">${en?'Select switch':'Schalter auswählen'}</option>${switches.join('')}</select></label><output></output>`:
        `<p>${en?'No available switches found.':'Keine verfügbaren Schalter gefunden.'}</p>`}
        <p><a href="/config/helpers" target="_blank" rel="noopener noreferrer">${en?'Open HA helpers':'HA-Helfer öffnen'} ↗</a></p>
        <small>${en?'Close this dialog after setup to reload the device list.':'Schließe diesen Dialog nach der Einrichtung, um die Geräteliste neu zu laden.'}</small></details>
      <form><h3>${en?'Virtual light':'Virtuelle Leuchte'}</h3>
      <p>${en?'Creates a Home Assistant light without hardware. It starts off. State changes can trigger real automations. Use a separate test zone.':'Erzeugt eine HA-Leuchte ohne Hardware. Sie startet ausgeschaltet. Zustandswechsel können echte Automationen auslösen. Verwende eine eigene Testzone.'}</p>
      <label>${en?'Name':'Name'}<input name="lampName" maxlength="80" required></label>
      <label>${en?'Capabilities':'Funktionen'}<select name="mode">${Object.entries(modes).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>
      <button class="active" type="submit">${en?'Create virtual light':'Virtuelle Leuchte anlegen'}</button></form>
      <p role="alert"></p>
      ${items.length?`<h3>${en?'Virtual lights':'Virtuelle Leuchten'} · ${items.length}</h3>
        <label>${en?'Manage':'Verwalten'}<select id="virtualList">${items.map((v,i)=>`<option value="${i}">${esc(v.name)} · ${esc(modes[v.mode])}</option>`).join('')}</select></label>
        <p class="virtualId"></p><button id="removeVirtual">${en?'Remove from HA':'Aus HA entfernen'}</button>`:''}`
    const q=s=>box.querySelector(s),form=q('form'),alert=q('[role=alert]')
    let saving=false
    const save=async payload=>{
      if(saving)return
      saving=true
      alert.textContent=''
      try{
        await this.h.callWS({type:'light_captain/virtual_light',revision,...payload})
        box.close()
        this.refreshInputs()
      }catch(err){
        alert.textContent=err.message||String(err)
        alert.scrollIntoView({block:'nearest'})
      }finally{saving=false}
    }
    const picker=q('#virtualSwitch')
    if(picker)picker.onchange=()=>{q('output').textContent=picker.value}
    form.onsubmit=e=>{
      e.preventDefault()
      const name=form.elements.lampName.value.trim()
      if(!name){form.elements.lampName.focus();return}
      if(confirm(name+(en?' · Create this light in Home Assistant?':' · Diese Leuchte in Home Assistant anlegen?')))
        save({create:{name,mode:form.elements.mode.value}})
    }
    if(items.length){
      const list=q('#virtualList'),remove=q('#removeVirtual')
      list.onchange=()=>{
        const id=items[list.value].entity_id
        q('.virtualId').textContent=id||(en?'Waiting for registration':'Warte auf Registrierung')
        remove.disabled=!id
      }
      list.onchange()
      remove.onclick=()=>{
        const {key,entity_id}=items[list.value]
        if(entity_id&&confirm(entity_id+(en?' · Permanently remove this virtual light from HA? Check external automations first.':' · Diese virtuelle Leuchte dauerhaft aus HA entfernen? Prüfe vorher externe Automationen.')))
          save({remove:key,entity_id,confirmed:true})
      }
    }
    q('.closeVirtual').onclick=()=>{if(!saving)box.close()}
    box.oncancel=e=>{if(saving)e.preventDefault()}
    this.editing=true
    box.onclose=()=>{box.remove();this.editing=false;this.load()}
    this.root.append(box)
    box.showModal()
  }
  editFixture(id){
    const en=this.language==='en',previous=this.data.lightProfiles?.[id]||null,p=previous||{}
    const section=this.root.querySelector('section'),haName=this.h.states[id]?.attributes?.friendly_name||id
    this.editing=true
    const labels=en?['Default','Bulb','Pendant','Floor lamp','Spot','Strip','Wall lamp']:
      ['Standard','Lampe','Pendelleuchte','Stehleuchte','Spot','Lichtband','Wandleuchte']
    section.innerHTML=`<form id="fixtureEditor"><article>
      <h2>${en?'Light profile':'Leuchtenprofil'}</h2>
      <p>${esc(haName)} · ${esc(id)}</p>
      <small>${en?'Only in Light Captain. Home Assistant names and devices stay unchanged.':'Nur in Light Captain. Namen und Geräte in Home Assistant bleiben unverändert.'}</small>
      <label>${en?'Display name':'Anzeigename'}<input name="alias" maxlength="80" placeholder="${esc(haName)}" value="${esc(p.alias||'')}"></label>
      <label><input type="checkbox" name="favorite" ${p.favorite?'checked':''}>${en?'Favorite':'Favorit'}</label>
      <fieldset><legend>${en?'Icon':'Symbol'}</legend><div class="iconChoices">
      ${['',...Object.keys(fixtureIcons)].map((key,i)=>`<label><input type="radio" name="icon" value="${key}" ${key===(p.icon||'')?'checked':''}>
        ${key?fixtureGlyph(key):''}${labels[i]}</label>`).join('')}</div></fieldset>
      <fieldset ${this.h.states[id]?.attributes?.light_captain_virtual?'hidden':''}><legend>${en?'Estimated consumption':'Verbrauch schätzen'}</legend>
      <label><input type="checkbox" id="customPower" ${this.h.states[id]?.attributes?.light_captain_virtual?'disabled':''} ${p.watts?'checked':''}>${en?'Use individual ratings':'Eigene Leistungswerte verwenden'}</label>
      <div id="powerFields"><label>${en?'Rated power (W)':'Nennleistung (W)'}<input name="watts" type="number" step="0.01" min="0.01" max="100000" required value="${p.watts||''}"></label>
      <label>Standby (W)<input name="standby" type="number" min="0" max="100000" step="0.01" required value="${p.standby||0}"></label></div>
      <small>${en?'Meters take priority. For a zone estimate, provide ratings for all individual lights or set a zone default.':'Messwerte haben Vorrang. Für eine Schätzung alle Einzelleuchten der Zone mit Leistungswerten versehen oder einen Zonenwert als Vorgabe eintragen.'}</small>
      </fieldset><p role="status"></p><button class="active" type="submit">${en?'Save profile':'Profil speichern'}</button>
      <button type="button" id="closeFixture">${en?'Cancel':'Abbrechen'}</button>
      ${previous?`<button type="button" id="resetFixture">${en?'Reset profile':'Profil zurücksetzen'}</button>`:''}</article></form>`
    const form=section.querySelector('form'),f=form.elements,info=form.querySelector('[role=status]')
    form.oninput=()=>{info.textContent=''}
    const sync=()=>{form.querySelector('#powerFields').hidden=f.watts.disabled=f.standby.disabled=!f.customPower.checked}
    f.customPower.onchange=sync
    sync()
    const finish=async()=>{this.editing=false;await this.load()}
    const save=async profile=>{
      try{
        await this.h.callWS({type:'light_captain/light_profile',entity_id:id,previous,profile})
        await finish()
      }catch(err){info.textContent=err.message||String(err)}
    }
    f.closeFixture.onclick=finish
    if(previous)f.resetFixture.onclick=()=>{
      if(confirm(en?'Reset local settings for this light?':'Lokale Einstellungen dieser Leuchte zurücksetzen?'))save(null)
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const watts=f.customPower.checked?+f.watts.value:0,standby=f.customPower.checked?+f.standby.value:0
      if(standby>watts){info.textContent=en?'Standby exceeds rated power':'Standby übersteigt die Nennleistung';return}
      save({alias:f.alias.value.trim(),favorite:f.favorite.checked,icon:f.icon.value,watts,standby})
    }
  }
  row(id){
    const light=id.startsWith('light.')
    const {dim,rgb,temp,a,fade,effects}=this.capabilities(id)
    const more=light&&(rgb||temp||effects.length)?`<details class="colour"><summary>${this.language==='en'?(effects.length?'Colour and effects':'Light colour'):(effects.length?'Farbe und Effekte':'Lichtfarbe')}</summary>
      ${temp?`<label>Kelvin<input type="range" data-attr="kelvin" data-entity="${esc(id)}" min="${+a.min_color_temp_kelvin}" max="${+a.max_color_temp_kelvin}" value="${+a.color_temp_kelvin||+a.min_color_temp_kelvin}"><output>${+a.color_temp_kelvin||'–'}</output></label>`:''}
      ${rgb?`<label>${this.language==='en'?'Colour':'Farbe'}<input type="color" data-attr="rgb" data-entity="${esc(id)}" value="#${Array.isArray(a.rgb_color)?a.rgb_color.map(v=>(v&255).toString(16).padStart(2,'0')).join(''):'ffffff'}"></label>`:''}
      ${effects.length?`<div class="effectControls"><select class="effectPick" aria-label="${this.language==='en'?'Light effect':'Lichteffekt'}">
        ${effects.map(x=>`<option value="${esc(x)}" ${x===a.effect?'selected':''}>${esc(x)}</option>`).join('')}</select>
        <button data-effect="${esc(id)}">${this.language==='en'?'Apply effect':'Effekt anwenden'}</button></div>`:''}
      ${fade&&(rgb||temp)?`<label>${this.language==='en'?'Transition (s)':'Übergang (s)'}<input type="number" min="0" max="60" value="0" class="transition"></label>`:''}</details>`:''
    const p=this.data.lightProfiles?.[id]
    return `<div class="row">${light&&this.tab===1?`<button class="fixtureEdit" title="${this.language==='en'?'Edit light profile':'Leuchtenprofil bearbeiten'}" data-fixture="${esc(id)}" aria-label="${this.language==='en'?'Edit light':'Leuchte bearbeiten'} · ${this.name(id)}">${fixtureGlyph(p?.icon)}</button>`:p?.icon?fixtureGlyph(p.icon):''}
      <span>${p?.favorite?'<i class="fixtureStar" aria-hidden="true">★</i> ':''}${this.name(id)}${a.light_captain_virtual?` <small>· ${this.language==='en'?'Virtual':'Virtuell'}</small>`:''}</span><b data-state="${esc(id)}"></b>
      ${light?`${this.guest?'':`<button class="whyLight" data-why-light="${esc(id)}" aria-label="${this.language==='en'?'Why?':'Warum?'} · ${this.name(id)}">?</button>`}<button data-toggle="${esc(id)}">Schalten</button>${dim?`<input aria-label="Helligkeit" data-light="${esc(id)}" type="range" min="1" max="100" value="${Math.round((this.h.states[id].attributes.brightness||1)/2.55)}">`:''}`:''}${more}</div>`
  }
  areaOptions(){
    return Object.values(this.h.areas||{}).map(a=>`<option value="${esc(a.area_id)}">${esc(a.name)}</option>`).join('')
  }
  setupStart(area){
    // A draft in memory. Nothing reaches Home Assistant before the last step.
    const {states}=this.h,used=new Set(this.data.zones.flatMap(z=>[...z.lights,...this.leafTargets(z.lights)]))
    this.rooms=this.roomIndex()
    const rooms=[...this.rooms.values()].map(room=>{
      const lamps=room.lamps.filter(id=>!used.has(id)&&!states[id]?.attributes?.light_captain_virtual&&!Array.isArray(states[id]?.attributes?.entity_id))
      // One unreachable lamp would hold up the automation of the whole room.
      const ready=lamps.filter(id=>this.capabilities(id).online&&!states[id].attributes?.is_hue_group)
      const ids=room.area?this.areaEntities(room.area):[],kind=(domain,...classes)=>ids.filter(id=>id.startsWith(domain+'.')&&(!classes.length||classes.includes(states[id].attributes?.device_class)))
      const motion=kind('binary_sensor','motion','occupancy','presence').filter(id=>['on','off'].includes(states[id].state)&&!states[id].attributes.restored)
      const lux=kind('sensor','illuminance').filter(id=>['lx','lux'].includes(states[id].attributes.unit_of_measurement)&&Number.isFinite(parseFloat(states[id].state)))
      const device=id=>this.h.entities?.[id]?.device_id,near=lux.filter(id=>device(id)&&motion.some(m=>device(m)===device(id)))
      const meter=(...classes)=>{const found=kind('sensor',...classes).filter(id=>device(id)&&ready.some(l=>device(l)===device(id)));return found.length===1?found[0]:''}
      const one=list=>list.length===1?list[0]:''
      return {area:room.area,name:room.area?room.name:(this.language==='en'?'Lights':'Leuchten'),lamps,lights:new Set(ready),sensors:motion,motion:new Set(motion),
        luxes:lux,lux:near[0]||one(lux),mode:motion.length?'motion':'manual',hint:motion.length?'motion':'manual',kind:kindOf(room.name),cover:one(kind('cover')),climate:one(kind('climate')),
        power:meter('power'),energy:meter('energy'),guard:new Set(),on:false}
    }).filter(r=>r.lamps.length)
    const ready=rooms.filter(r=>r.lights.size),named=ready.filter(r=>r.area)
    if(area===undefined&&!this.data.zones.length&&!ready.length)return
    for(const r of area!==undefined?ready.filter(r=>r.area===area):named.length?named:ready)r.on=true
    const home=states['zone.home']&&Object.keys(states).some(id=>id.startsWith('person.')&&['home','not_home'].includes(states[id].state))
    this.setup={step:area!==undefined&&rooms.some(r=>r.on)?2:1,rooms,
      comfort:{adaptive:true,night:true,scenes:true,share:false,home:!!home,end:'23:00'},canHome:!!home}
    this.setupSeen=this.editing=true
  }
  setupChosen(){return this.setup.rooms.filter(r=>r.on&&r.lights.size)}
  setupZones(start){
    const c=this.setup.comfort,en=this.language==='en',taken=new Set(this.data.zones.map(z=>z.name.trim().toLowerCase()))
    return this.setupChosen().map(r=>{
      const lights=[...r.lights],can=lights.map(id=>({id,...this.capabilities(id)})),dim=can.some(l=>l.dim)
      let name=r.name.trim().slice(0,76)||(en?'Room':'Raum')
      for(let n=2,base=name;taken.has(name.toLowerCase());n++)name=base+' '+n
      taken.add(name.toLowerCase())
      const z={...fresh(),...starters[r.kind],name,lights,night:c.night,adaptive:c.adaptive&&dim,cover:r.cover,climate:r.climate,power:r.power,energy:r.energy}
      if(r.area&&(c.share||lights.some(id=>this.location(id)!==r.area)))z.localArea=r.area
      z.shareV3=!!(c.share&&r.area)
      if(r.mode==='evening'){
        z.schedule=true
        const conditions=[]
        if(this.h.states['sun.sun'])conditions.push({entity:'sun.sun',attr:'',op:'=',value:'below_horizon'})
        if(c.home)conditions.push({entity:'zone.home',attr:'',op:'>',value:'0'})
        z.rules=[{name:en?'Evening light':'Abendlicht',priority:50,start:this.h.states['sun.sun']?'12:00':'18:00',end:c.end,days:[],join:'all',action:'allow',level:z.level,kelvin:0,conditions}]
      }else [z.presence='',...z.extra]=r.motion,z.presence||='',z.lux=r.lux
      if(r.mode!=='manual'){
        z.guard=[...r.guard]
        z.trial=start==='trial';z.auto=start==='auto'
      }
      if(c.scenes&&dim)z.presets=starterScenes.map(([de,english,level,kelvin])=>({name:en?english:de,fade:2,privacy:false,heatZone:'',profile:'',
        items:can.map(l=>({id:l.id,level:l.dim?level:level===100?100:0,kelvin:l.temp?kelvin:0,color:''}))}))
      return z
    })
  }
  async scanAutomations(more=[]){
    // Reads every automation that is on, and the given ones even if they are off.
    const {states}=this.h,scan={list:[],failed:0}
    await pool(Object.keys(states).filter(id=>id.startsWith('automation.')&&(states[id].state!=='off'||more.includes(id))),async id=>{
      try{
        const {config}=await this.h.callWS({type:'automation/config',entity_id:id}),body=config?.actions??config?.action,others=new Set()
        if(!config)throw Error('empty')
        // An automation from a blueprint only shows its inputs. Any mention of a lamp counts.
        const steps=body?lightSteps(body,[],others):[{off:false,words:new Set(JSON.stringify(config).match(/[\w.-]+/g))}]
        if(steps.length)scan.list.push({id,steps,others:[...others],blueprint:!body})
      }catch{scan.failed++}
    })
    scan.list.sort((a,b)=>a.id.localeCompare(b.id))
    return scan
  }
  automationsFor(list,lights,areas=[]){
    // Which of the scanned automations switch these lamps: directly, through a group, scene, device, room, floor or label.
    const {states,entities={},devices={}}=this.h,lamps=new Set(lights),ids=Object.keys(states),own=lights.map(id=>entities[id]?.device_id).filter(Boolean)
    const rooms=[...new Set([...areas,...lights.map(id=>this.location(id))])].filter(Boolean)
    const groups=ids.filter(id=>/^(light|scene)\./.test(id)&&Array.isArray(states[id].attributes?.entity_id)&&this.leafTargets([id,...states[id].attributes.entity_id]).some(l=>lamps.has(l)))
    // Scenes of a bridge do not tell their lamps, only their room.
    const closed=id=>id.startsWith('scene.')&&!Array.isArray(states[id]?.attributes?.entity_id)
    const near=ids.filter(id=>closed(id)&&rooms.includes(this.location(id)))
    // A lamp made from a plug: its device has exactly one switch.
    const plugs=own.flatMap(d=>{const found=ids.filter(id=>id.startsWith('switch.')&&entities[id]?.device_id===d);return found.length===1?[found[0],d]:[]})
    const labels=[...lights.map(id=>entities[id]),...own.map(d=>devices[d]),...rooms.map(a=>this.h.areas?.[a])].flatMap(x=>x?.labels||[])
    const words=['all',...lights,...own,...groups,...near,...rooms,...rooms.map(a=>this.h.areas?.[a]?.floor_id),...labels].filter(Boolean)
    // The most direct way in which an automation reaches the lamps. It explains why it is listed.
    const ways=[['light',[...lights,...own,...plugs]],['group',groups.filter(id=>id.startsWith('light.')&&!lamps.has(id))],['scene',[...groups.filter(id=>id.startsWith('scene.')),...near]],['area',rooms],['floor',rooms.map(a=>this.h.areas?.[a]?.floor_id).filter(Boolean)],['label',labels],['all',['all']]]
    const way=steps=>{
      for(const [kind,list] of ways){const id=list.find(w=>steps.some(s=>s.words.has(w)));if(id)return {kind,id}}
      return null
    }
    return list.map(a=>{
      const steps=a.steps.filter(s=>(s.plug?plugs:words).some(w=>s.words.has(w)))
      // A scene whose room is unknown may be the one that lights these lamps.
      const unsure=a.steps.some(s=>s.scene&&!s.off&&![...s.words].some(w=>w.startsWith('scene.')&&(states[w]?.attributes?.entity_id||this.location(w))))
      return steps.length?{id:a.id,off:steps.every(s=>s.off)&&!unsure,way:way(steps)}:null
    }).filter(Boolean)
  }
  async setupCheck(){
    // Looks for automations that switch the same lamps and asks the controller what each draft would do now.
    const setup=this.setup,check=setup.check={busy:true},rooms=this.setupChosen().filter(r=>r.mode!=='manual')
    const live=()=>this.setup===setup&&setup.check===check&&setup.step===4
    if(rooms.length&&!setup.scan){
      const scan=await this.scanAutomations()
      if(this.setup!==setup)return
      setup.scan=scan
    }
    const zones=this.setupZones('auto'),all=this.setupChosen()
    await pool(rooms,async r=>{
      const z=zones[all.indexOf(r)],found=this.automationsFor(setup.scan?.list||[],z.lights,[r.area])
      // Pure "all off" automations do not compete for the start, so they do not hold up the room by default.
      const known=new Set((r.conflicts||[]).map(a=>a.id))
      r.guard=new Set(found.filter(a=>known.has(a.id)?r.guard.has(a.id):!a.off).map(a=>a.id))
      r.conflicts=found
      try{r.preview=await this.h.callWS({type:'light_captain/preview',zone:z,...(r.mode==='motion'?{assume:{[z.presence]:'on'}}:{})})}
      catch(err){r.preview={error:err.message||String(err)}}
    })
    if(!live())return
    check.busy=false
    this.setupDraw()
  }
  setupDraw(key){
    const top=this.scrollTop
    this.draw()
    this.scrollTop=top
    if(key)[...this.root.querySelectorAll('[data-su],[data-sf]')].find(n=>(n.dataset.su??n.dataset.sf)===key)?.focus({preventScroll:true})
  }
  setupGo(step){
    this.setup.step=step
    if(step===4)this.setup.check={busy:true}
    this.draw();this.scrollTop=0
    this.root.querySelector('.setup h2')?.focus({preventScroll:true})
    if(step===4)this.setupCheck()
  }
  async setupAction(act,a,b){
    const s=this.setup,key=[act,a,b].filter(x=>x!==undefined).join('|')
    if(act==='open'){
      this.setupStart(a)
      if(this.setup)this.setupGo(this.setup.step)
      return
    }
    if(act==='golive'||act==='hide'){
      const names=new Set(this.data.setup?.zones),zones=structuredClone(this.data.zones),trial=zones.filter(z=>z.trial&&names.has(z.name)),en=this.language==='en'
      const setup={state:'done',zones:[]}
      if(act==='hide')await this.h.callWS({type:'light_captain/setup',setup})
      else{
        if(!confirm(en?`Turn on the automation for ${trial.map(z=>z.name).join(', ')}? Light Captain will then switch these lights by itself.`:
          `Automatik einschalten für ${trial.map(z=>z.name).join(', ')}? Light Captain schaltet diese Leuchten dann selbst.`))return
        for(const z of trial){z.trial=false;z.auto=true}
        await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones,setup})
      }
      await this.load()
      return
    }
    if(!s||s.saving)return
    const room=s.rooms.find(r=>r.area===a)
    if(act==='later'){
      this.setup=null;this.editing=false
      if(!this.data.zones.length&&this.data.setup?.state!=='later')await this.h.callWS({type:'light_captain/setup',setup:{state:'later',zones:[]}})
      await this.load();this.scrollTop=0
    }else if(act==='room'){room.on=!room.on;this.setupDraw(key)}
    else if(act==='rooms'){for(const r of s.rooms)r.on=a==='1'&&!!r.lights.size&&(!!r.area||!s.rooms.some(x=>x.area));this.setupDraw(key)}
    else if(act==='mode'){room.mode=b;this.setupDraw(key)}
    else if(act==='go')this.setupGo(+a)
    else if(act==='jump'){
      this.root.querySelector('.startWays')?.scrollIntoView({block:'center'})
      this.root.querySelector('.startWays .active')?.focus({preventScroll:true})
    }else if(act==='start')await this.setupSave(a)
    else if(act==='finish'||act==='zone'){
      this.setup=null;this.editing=false;this.openArea=null
      this.tab=act==='zone'?8:0
      this.focusZone=act==='zone'?this.data.zones[+a]?.name:null
      this.sub=8
      await this.load();this.scrollTop=0
    }
  }
  setupChange(node){
    const [act,area,id]=(node.dataset.sf||'').split('|'),s=this.setup
    if(!s||!act)return
    const room=s.rooms.find(r=>r.area===area),flip=(set,on)=>on?set.add(id):set.delete(id)
    if(act==='lamp')flip(room.lights,node.checked)
    if(act==='motion'){
      flip(room.motion,node.checked)
      if(!room.motion.size&&room.mode==='motion')room.mode='manual'
    }
    if(act==='guard')flip(room.guard,node.checked)
    if(act==='sensor'&&node.value){
      if(!room.sensors.includes(node.value))room.sensors.push(node.value)
      room.motion.add(node.value);room.mode='motion'
    }
    if(act==='lux')room.lux=node.value
    if(act==='kind')room.kind=node.value
    if(act==='comfort'&&(node.type==='checkbox'||node.value))s.comfort[area]=node.type==='checkbox'?node.checked:node.value
    this.setupDraw(node.dataset.sf)
  }
  async setupSave(start){
    const s=this.setup,en=this.language==='en',fresh=this.setupZones(start)
    if(!fresh.length)return
    s.saving=true;this.setupDraw()
    const trial=fresh.filter(z=>z.trial).map(z=>z.name)
    // An earlier trial that is still running keeps its card on the overview.
    const before=(this.data.setup?.state==='trial'?this.data.setup.zones:[]).filter(n=>this.data.zones.some(z=>z.trial&&z.name===n))
    const names=[...before,...trial]
    try{
      await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones:[...this.data.zones,...fresh],setup:{state:names.length?'trial':'done',zones:names}})
    }catch(err){
      s.saving=false
      // Someone else changed the zones meanwhile. Keep the choices and continue from the new state.
      if(err.code==='stale')try{this.data=await this.h.callWS({type:'light_captain/get',view:'overview'})}catch{}
      this.setupDraw()
      throw err.code==='stale'?Error(en?'The zones were changed elsewhere in the meantime. The current state is loaded, please start again.':'Die Zonen wurden inzwischen an anderer Stelle geändert. Der neue Stand ist geladen, bitte noch einmal starten.'):err
    }
    this.setup={step:5,names:fresh.map(z=>z.name),automatic:fresh.filter(z=>z.auto).length,trial:trial.length,waiting:start==='auto'?fresh.filter(z=>z.guard.length).map(z=>z.name):[],rooms:[]}
    this.editing=false
    await this.load()
    this.scrollTop=0
    this.root.querySelector('.setup h2')?.focus({preventScroll:true})
  }
  setupTrial(){
    const en=this.language==='en',names=new Set(this.data.setup?.state==='trial'?this.data.setup.zones:[]),n=this.data.zones.filter(z=>z.trial&&names.has(z.name)).length
    return n?`<article class="setupTrial"><div class="chead"><span class="cico">${icon('flask-outline')}</span><h2>${en?`Trial running in ${n} ${n===1?'room':'rooms'}`:`Probelauf in ${n} ${n===1?'Raum':'Räumen'}`}</h2></div>
      <p>${en?'Light Captain records what it would do and switches nothing. If the decisions fit, turn on the automation.':'Light Captain zeichnet auf, was es tun würde, und schaltet nichts. Passen die Entscheidungen, schalte die Automatik ein.'}</p>
      <button class="active" data-su="golive">${icon('robot-outline')}${en?'Turn on automation':'Automatik einschalten'}</button>
      <button data-tab="4">${icon('history')}${en?'View decisions':'Entscheidungen ansehen'}</button><button data-su="hide">${en?'Hide':'Ausblenden'}</button></article>`:''
  }
  setupPage(){
    const s=this.setup,en=this.language==='en'
    if(s.step===5)return this.setupDone()
    const steps=en?['Rooms','Behaviour','Comfort','Check']:['Räume','Verhalten','Komfort','Prüfen']
    const body=[this.setupStep1,this.setupStep2,this.setupStep3,this.setupStep4][s.step-1].call(this)
    const chosen=this.setupChosen().length,off=s.check?.busy||s.saving?'disabled':''
    const next=s.step===4?(this.setupChosen().some(r=>r.mode!=='manual')?`<button class="active" data-su="jump" ${off}>${en?'Choose how to start':'Start auswählen'}</button>`:
      `<button class="active" data-su="start|manual" ${off}>${icon('check')}${en?'Finish setup':'Einrichtung abschließen'}</button>`):s.step<4?`<button class="active" data-su="go|${s.step+1}" ${chosen?'':'disabled'}>${en?'Next':'Weiter'}</button>`:''
    return `<div class="setup"><ol class="steps">${steps.map((name,i)=>`<li class="${i+1<s.step?'done':''}" ${i+1===s.step?'aria-current="step"':''}>${i+1} <span>${name}</span></li>`).join('')}</ol>
      ${body}<article class="setupNav">${s.step>1?`<button data-su="go|${s.step-1}" ${s.saving?'disabled':''}>${en?'Back':'Zurück'}</button>`:''}<button data-su="later" ${s.saving?'disabled':''}>${this.data.zones.length||s.step>1?(en?'Cancel':'Abbrechen'):(en?'Maybe later':'Später')}</button><span class="grow"></span>
      <small>${chosen} ${en?(chosen===1?'room':'rooms'):(chosen===1?'Raum':'Räume')}</small>${next}</article></div>`
  }
  setupTip(text){return `<p class="tip">${icon('lightbulb-on-outline')}<span><b>${this.language==='en'?'Tip':'Tipp'}</b> ${text}</span></p>`}
  setupHelp(title,rows,open=false){
    return `<details class="help" ${open?'open':''}><summary>${title}</summary><dl>${rows.map(([term,text])=>`<dt>${term}</dt><dd>${text}</dd>`).join('')}</dl></details>`
  }
  setupStep1(){
    const {rooms}=this.setup,en=this.language==='en',first=!this.data.zones.length,loose=rooms.find(r=>!r.area),named=rooms.some(r=>r.area)
    const done=[...this.rooms.values()].filter(r=>r.area&&r.zones.length&&!rooms.some(x=>x.area===r.area)).map(r=>esc(r.name))
    const tile=r=>{
      const n=r.lights.size,off=r.lamps.length-n
      const facts=[n?n+' '+(en?(n===1?'light':'lights'):(n===1?'Leuchte':'Leuchten')):(en?'Unavailable':'Nicht erreichbar'),n&&off?off+(en?' left out':' ausgelassen'):'',
        r.sensors.length?(en?'Motion':'Bewegung'):'',r.luxes.length?(en?'Daylight sensor':'Helligkeitssensor'):''].filter(Boolean).join(' · ')
      return `<div class="pickCell"><button class="pickRoom" data-su="room|${esc(r.area)}" aria-pressed="${r.on&&!!n}" ${n?'':'disabled'}><span class="thumb" style="${photoStyle(this.imageChoice(r.area)||photoDefaults)}">${this.roomThumb(r.area)}</span>
        <span class="pickText"><strong>${esc(r.area?r.name:(en?'Lights without a room':'Leuchten ohne Raum'))}</strong><small>${facts}</small></span><span class="tick">${icon('check')}</span></button>${this.h.areas?.[r.area]?this.photoPick(r.area,r.name):''}</div>`
    }
    return `<article><h2 tabindex="-1">${first?(en?'Welcome to Light Captain':'Willkommen bei Light Captain'):(en?'Which rooms do you want to add?':'Welche Räume möchtest du ergänzen?')}</h2>
      <p>${en?'Choose the rooms where Light Captain should help. Lights and sensors come from your Home Assistant areas. Nothing is switched before the last step, and only pictures are saved right away.':'Wähle die Räume, in denen Light Captain helfen soll. Leuchten und Sensoren stammen aus deinen Bereichen in Home Assistant. Vor dem letzten Schritt wird nichts geschaltet, und nur Bilder werden sofort gespeichert.'}</p>
      ${first?this.setupHelp(en?'New to this? How it works':'Neu hier? So funktioniert es',en?[
        ['Choose rooms','Light Captain groups the lights of a room, so that they act together.'],
        ['Choose behaviour','For each room you decide whether light comes on with motion, in the evening or only by hand. A suggestion is already selected.'],
        ['Try it out','You can start with a trial that switches nothing. You can change or remove everything later.']]:[
        ['Räume wählen','Light Captain fasst die Leuchten eines Raums zusammen, damit sie gemeinsam reagieren.'],
        ['Verhalten wählen','Je Raum entscheidest du, ob das Licht bei Bewegung, abends oder nur von Hand angeht. Ein Vorschlag ist schon ausgewählt.'],
        ['Ausprobieren','Du kannst mit einem Probelauf beginnen, der nichts schaltet. Alles lässt sich später ändern oder wieder entfernen.']],true):''}
      ${rooms.length>3&&first?this.setupTip(en?'Too much at once? Choose “None” and start with one or two rooms, such as the hallway. You can add the others at any time.':'Zu viel auf einmal? Wähle „Keine“ und beginne mit ein oder zwei Räumen, zum Beispiel dem Flur. Die übrigen kannst du jederzeit ergänzen.'):''}
      ${rooms.length>1?`<button data-su="rooms|1">${en?'All':'Alle'}</button><button data-su="rooms|0">${en?'None':'Keine'}</button>`:''}
      ${named?`<p class="quiet">${en?'Each room already has a picture. Tap it to choose another one or to add your own photo.':'Jeder Raum hat schon ein Bild. Tippe darauf, um ein anderes zu wählen oder ein eigenes Foto hinzuzufügen.'}</p>`:''}
      ${rooms.length?`<div class="pickGrid">${rooms.map(tile).join('')}</div>`:`<p>${en?'All rooms with lights are already set up.':'Alle Räume mit Leuchten sind bereits eingerichtet.'}</p>`}
      ${loose&&named?`<p class="quiet">${en?'Some lights have no area in Home Assistant. Assign one there and they appear in the right room.':'Einige Leuchten haben in Home Assistant noch keinen Bereich. Ordne ihn dort zu, dann erscheinen sie im richtigen Raum.'} <a href="/config/areas/dashboard">${en?'Open areas':'Bereiche öffnen'}</a></p>`:''}
      ${done.length?`<p class="quiet">${en?'Already set up':'Bereits eingerichtet'} · ${done.join(', ')}</p>`:''}</article>`
  }
  setupStep2(){
    const en=this.language==='en',{states}=this.h,title=id=>esc(states[id]?.attributes?.friendly_name||id)
    const others=Object.keys(states).filter(id=>id.startsWith('binary_sensor.')&&['motion','occupancy','presence'].includes(states[id].attributes?.device_class)&&['on','off'].includes(states[id].state)).sort((a,b)=>title(a).localeCompare(title(b),this.language))
    // In large buildings only rooms without a sensor of their own offer the full list.
    const few=this.setupChosen().length<=30
    return `<article><h2 tabindex="-1">${en?'What should the light do?':'Was soll das Licht tun?'}</h2>
      <p>${en?'The suggestion follows the sensors in each room. The kind of room sets brightness and how long the light stays on.':'Der Vorschlag richtet sich nach den Sensoren im Raum. Die Raumart bestimmt, wie hell das Licht wird und wie lange es an bleibt.'}</p>
      ${this.setupHelp(en?'What suits which room?':'Was passt zu welchem Raum?',en?[
        ['With motion','Good for hallway, bathroom, kitchen and storage. Needs a motion sensor. The light goes off when nobody has moved for a while.'],
        ['In the evening','Good for the living room or a lamp at the window. The light comes on at sunset and goes off at the time you choose.'],
        ['By hand only','Good for bedrooms or if you are not sure yet. Nothing happens by itself.'],
        ['Kind of room','Passage: light goes off quickly. Workspace: bright and stays on long. Quiet room: soft light. Living space: in between.'],
        ['Daylight sensor','Measures brightness in lux (lx). If it is bright enough, the light stays off. A dim room has about 50 lx, a well lit desk about 500 lx.']]:[
        ['Bei Bewegung','Gut für Flur, Bad, Küche und Abstellraum. Braucht einen Bewegungsmelder. Das Licht geht aus, wenn sich eine Weile niemand bewegt hat.'],
        ['Abends','Gut für das Wohnzimmer oder eine Lampe am Fenster. Das Licht geht bei Sonnenuntergang an und zur gewählten Uhrzeit aus.'],
        ['Nur von Hand','Gut für Schlafräume oder wenn du noch unsicher bist. Von selbst passiert nichts.'],
        ['Raumart','Durchgang: Licht geht schnell wieder aus. Arbeitsplatz: hell und lange an. Ruheraum: sanftes Licht. Wohnraum: dazwischen.'],
        ['Helligkeitssensor','Misst die Helligkeit in Lux (lx). Ist es hell genug, bleibt das Licht aus. Ein schummriger Raum hat etwa 50 lx, ein gut beleuchteter Schreibtisch etwa 500 lx.']])}
      ${this.setupChosen().map(r=>{
        const id=esc(r.area),modes=[['motion','motion-sensor',en?'With motion':'Bei Bewegung',!r.motion.size],['evening','weather-sunset',en?'In the evening':'Abends',false],['manual','hand-back-right-outline',en?'By hand only':'Nur von Hand',false]]
        const v={...fresh(),...starters[r.kind]},wait=v.delay<90?v.delay+' s':Math.round(v.delay/60)+' min'
        const about=r.mode==='motion'?(en?`Turns on with motion, up to ${v.level} %, and off ${wait} after the last motion.`:`Geht bei Bewegung an, bis ${v.level} %, und ${wait} nach der letzten Bewegung aus.`)+(r.lux?(en?` Stays off above ${v.threshold} lx.`:` Bleibt ab ${v.threshold} lx aus.`):''):
          r.mode==='evening'?(en?`On from sunset, up to ${v.level} %. You choose the end in the next step.`:`An ab Sonnenuntergang, bis ${v.level} %. Das Ende wählst du im nächsten Schritt.`):
          (en?'Light Captain never switches here by itself. You get scenes and one switch for the room.':'Light Captain schaltet hier nichts von selbst. Du bekommst Szenen und einen Schalter für den Raum.')
        return `<div class="setupRoom" data-setup-room="${id}"><div class="setupHead">${this.h.areas?.[r.area]?this.photoPick(r.area,r.name,this.roomThumb(r.area)):''}<h3>${esc(r.name)}</h3></div><div class="setupLine"><div class="segment" role="group" aria-label="${esc(r.name)}">${modes.map(([m,glyph,label,off])=>`<button data-su="mode|${id}|${m}" aria-pressed="${r.mode===m}" ${off?'disabled':''}>${icon(glyph)}${label}</button>`).join('')}</div>
          ${r.mode==='manual'?'':`<label>${en?'Kind of room':'Raumart'}<select data-sf="kind|${id}">${roomKinds.map(([k,de,english])=>`<option value="${k}" ${k===r.kind?'selected':''}>${en?english:de}</option>`).join('')}</select></label>`}</div>
          <small>${about}</small>${r.mode===r.hint?`<small class="why">${r.hint==='motion'?(en?'Suggested, because this room has a motion sensor.':'Vorschlag, weil dieser Raum einen Bewegungsmelder hat.'):(en?'Suggested, because no motion sensor was found here. If there is one, assign it to this area in Home Assistant or choose it below.':'Vorschlag, weil hier kein Bewegungsmelder gefunden wurde. Gibt es einen, ordne ihn in Home Assistant diesem Bereich zu oder wähle ihn unten aus.')}</small>`:''}
          <details><summary>${en?'Choose lights and sensors':'Leuchten und Sensoren auswählen'}</summary>
            <strong>${en?'Lights':'Leuchten'}</strong>${r.lamps.map(l=>{const ok=this.capabilities(l).online;return `<label><input type="checkbox" data-sf="lamp|${id}|${esc(l)}" ${r.lights.has(l)?'checked':''} ${ok&&!(r.lights.has(l)&&r.lights.size===1)?'':'disabled'}><span>${this.name(l)}${ok?'':(en?' · unavailable':' · nicht erreichbar')}</span></label>`}).join('')}
            <strong>${en?'Motion sensors':'Bewegungsmelder'}</strong>${r.sensors.map(m=>`<label><input type="checkbox" data-sf="motion|${id}|${esc(m)}" ${r.motion.has(m)?'checked':''}><span>${title(m)}</span></label>`).join('')}
            ${(few||!r.sensors.length)&&others.some(o=>!r.sensors.includes(o))?`<label><span>${en?'Add a sensor from another area':'Melder aus einem anderen Bereich'}</span><select data-sf="sensor|${id}"><option value="">${en?'Choose':'Auswählen'}</option>${others.filter(o=>!r.sensors.includes(o)).map(o=>`<option value="${esc(o)}">${title(o)}</option>`).join('')}</select></label>`:''}
            ${r.luxes.length?`<label><span>${en?'Daylight sensor':'Helligkeitssensor'}</span><select data-sf="lux|${id}"><option value="">${en?'Ignore daylight':'Tageslicht nicht beachten'}</option>${r.luxes.map(l=>`<option value="${esc(l)}" ${l===r.lux?'selected':''}>${title(l)}</option>`).join('')}</select></label>`:''}</details></div>`
      }).join('')}</article>`
  }
  setupStep3(){
    const {comfort:c,canHome}=this.setup,en=this.language==='en',rooms=this.setupChosen(),evening=rooms.some(r=>r.mode==='evening'),automatic=rooms.some(r=>r.mode!=='manual')
    const partners=(this.data.captains||[]).map(captainName)
    const option=(key,label,text)=>`<label class="option"><input type="checkbox" data-sf="comfort|${key}" ${c[key]?'checked':''}><b>${label}</b><small>${text}</small></label>`
    return `<article><h2 tabindex="-1">${en?'A little comfort':'Etwas Komfort'}</h2><p>${en?'These choices apply to all rooms of this setup. You can change them for each room later.':'Diese Auswahl gilt für alle Räume dieser Einrichtung. Später kannst du sie für jeden Raum einzeln ändern.'}</p>
      ${this.setupTip(en?'Not sure? Leave everything as it is. The preselection is a good start.':'Unsicher? Lass alles, wie es ist. Die Vorauswahl ist ein guter Anfang.')}
      ${evening?option('home',en?'Evening light only when someone is home':'Abendlicht nur, wenn jemand zu Hause ist',canHome?(en?'Uses the people in Home Assistant.':'Verwendet die Personen aus Home Assistant.'):(en?'Home Assistant does not know yet who is home.':'Home Assistant kennt noch keine anwesenden Personen.')).replace('<input ',canHome?'<input ':'<input disabled ')+
        `<div class="optionMore"><label><span>${en?'Evening light until':'Abendlicht bis'}</span><input type="time" required data-sf="comfort|end" value="${esc(c.end)}"></label></div>`:''}
      ${automatic?option('adaptive',en?'Light follows the day':'Licht folgt dem Tag',en?'Bright and cool at noon, softer and warmer in the evening, as far as the lights support it.':'Mittags hell und kühl, abends sanfter und wärmer, soweit die Leuchten es können.')+
        option('night',en?'Dim at night':'Nachts gedimmt',en?'Between 10 pm and 6 am dimmable lights come on at only 5 to 10 %.':'Zwischen 22 und 6 Uhr gehen dimmbare Leuchten nur mit 5 bis 10 % an.'):''}
      ${option('scenes',en?'Create three scenes for each room':'Drei Szenen je Raum anlegen',(en?'Bright, Relax and Night':'Hell, Entspannen und Nacht')+(en?', for rooms with dimmable lights. A scene sets all lights of a room with one tap.':', für Räume mit dimmbaren Leuchten. Eine Szene stellt mit einem Tipp alle Leuchten eines Raums ein.'))}
      ${partners.length?option('share',en?'Share with the other Captains':'Mit den anderen Captains teilen',(en?'Light, motion and brightness of these rooms become readable for ':'Licht, Bewegung und Helligkeit dieser Räume werden lesbar für ')+esc(partners.join(', '))+(en?' through Captain Connect. Not needed for the light itself, and you can turn it on later.':', über Captain Connect. Für das Licht selbst ist das nicht nötig, du kannst es auch später einschalten.')):''}</article>`
  }
  setupStep4(){
    const s=this.setup,en=this.language==='en',busy=s.check?.busy,rooms=this.setupChosen(),zones=this.setupZones('auto'),automatic=rooms.filter(r=>r.mode!=='manual'),waiting=automatic.filter(r=>r.guard.size).length
    const words={'Genug Tageslicht':['es ist hell genug','it is bright enough'],'Luxwert fehlt':['der Helligkeitssensor meldet nichts','the daylight sensor reports nothing'],
      'Kein aktives Zeitfenster':['das Abendlicht ist gerade nicht an der Reihe','the evening light is not due yet'],'Präsenz unbekannt':['der Bewegungsmelder meldet nichts','the motion sensor reports nothing']}
    const now=r=>{
      const p=r.preview
      if(!p||r.mode==='manual')return ''
      if(p.error)return `<small role="status">${en?'Preview not available':'Vorschau nicht möglich'} · ${esc(p.error)}</small>`
      const light=p.level?p.level+' %'+(p.kelvin&&[...r.lights].some(id=>this.capabilities(id).temp)?' · '+p.kelvin+' K':''):'',why=esc(words[p.reason]?.[+en]||p.reason)
      return `<small>${r.mode==='motion'?(en?'With motion right now':'Bei Bewegung wäre es jetzt'):(en?'Right now':'Jetzt wäre es')}: <b class="on">${light||(en?'off':'aus')}</b>${light?'':' · '+why}</small>`
    }
    const row=(r,i)=>{
      const z=zones[i],n=z.lights.length
      const facts=[n+' '+(en?(n===1?'light':'lights'):(n===1?'Leuchte':'Leuchten')),r.mode==='motion'?(en?'with motion':'bei Bewegung'):r.mode==='evening'?(en?'evenings until ':'abends bis ')+esc(s.comfort.end):(en?'by hand':'von Hand'),
        z.presets.length?z.presets.length+(en?' scenes':' Szenen'):'',z.shareV3?'Captain Connect':''].filter(Boolean).join(' · ')
      const list=!busy&&r.mode!=='manual'?r.conflicts||[]:[]
      return `<div class="setupRoom" data-setup-room="${esc(r.area)}"><h3>${esc(z.name)}</h3><small>${facts}</small> ${busy?'':now(r)}
        ${list.length?`<div class="guardBox"><p>${en?'These automations already switch the same lights. Checked ones have priority: the room waits while they are turned on in Home Assistant.':'Diese Automationen schalten bereits dieselben Leuchten. Angehakte haben Vorrang: Der Raum wartet, solange sie in Home Assistant eingeschaltet sind.'}</p>
          ${list.map(a=>`<label><input type="checkbox" data-sf="guard|${esc(r.area)}|${esc(a.id)}" ${r.guard.has(a.id)?'checked':''}><span>${this.name(a.id)}${a.off?(en?' · only turns off':' · schaltet nur aus'):''}</span></label>`).join('')}</div>`:''}</div>`
    }
    const off=busy||s.saving?'disabled':'',ways=automatic.length?`<div class="startWays"><div><div><h3>${en?'Trial first':'Erst Probelauf'}</h3><p>${en?'Switches nothing. Light Captain records what it would do. You turn on the automation later on the overview.':'Schaltet nichts. Light Captain zeichnet auf, was es tun würde. Die Automatik schaltest du später auf der Übersicht ein.'}</p></div><button class="${waiting?'active':''}" data-su="start|trial" ${off}>${icon('flask-outline')}${en?'Start trial':'Probelauf starten'}</button></div>
        <div><div><h3>${en?'Start right away':'Gleich loslegen'}</h3><p>${waiting?(en?`${waiting} ${waiting===1?'room waits':'rooms wait'} for existing automations. The others switch from now on.`:`${waiting} ${waiting===1?'Raum wartet':'Räume warten'} auf vorhandene Automationen. Die übrigen schalten ab sofort.`):(en?'Lights can react immediately. Using a light by hand pauses its room for one hour.':'Leuchten können sofort reagieren. Bedienst du eine Leuchte von Hand, pausiert der Raum für eine Stunde.')}</p></div><button class="${waiting?'':'active'}" data-su="start|auto" ${off}>${icon('robot-outline')}${en?'Turn on automation':'Automatik einschalten'}</button></div></div>`:''
    return `<article><h2 tabindex="-1">${en?'Check and start':'Prüfen und starten'}</h2><p role="status">${busy&&automatic.length?(en?'Looking for automations that use the same lights …':'Suche nach Automationen, die dieselben Leuchten verwenden …'):(en?'This is what Light Captain will set up.':'Das richtet Light Captain ein.')}</p>
      ${rooms.map(row).join('')}
      ${!busy&&automatic.length?`<p class="quiet">${s.scan?.failed?(en?`${s.scan.failed===1?'One automation':s.scan.failed+' automations'} could not be checked. Look through your automations before you turn on Light Captain. `:`${s.scan.failed===1?'Eine Automation ließ':s.scan.failed+' Automationen ließen'} sich nicht prüfen. Sieh deine Automationen durch, bevor du die Automatik einschaltest. `):''}${en?'Controls outside of Home Assistant automations, such as Node-RED or scripts, are not detected.':'Steuerungen außerhalb der Automationen, etwa Node-RED oder Skripte, erkennt die Prüfung nicht.'}</p>`:''}
      ${automatic.length?this.setupTip(waiting?(en?'Start with the trial. Your existing automations keep running and you can compare in peace. To let Light Captain take over, turn them off in Home Assistant afterwards.':'Starte mit dem Probelauf. Deine vorhandenen Automationen laufen weiter und du kannst in Ruhe vergleichen. Soll Light Captain übernehmen, schalte sie danach in Home Assistant aus.'):
        (en?'First time? The trial is the safe way to get to know the automation. If you want to see something happen, start right away.':'Zum ersten Mal hier? Mit dem Probelauf lernst du die Automatik gefahrlos kennen. Willst du gleich etwas sehen, leg sofort los.')):''}
      ${ways}</article>`
  }
  setupDone(){
    const s=this.setup,en=this.language==='en',n=s.names.length,index=new Map(this.data.zones.map((z,i)=>[z.name,i]))
    const text=s.trial?(en?'The trial is running. Nothing is switched yet. On the overview you can turn on the automation as soon as the decisions fit.':'Der Probelauf läuft, geschaltet wird noch nichts. Auf der Übersicht schaltest du die Automatik ein, sobald die Entscheidungen passen.'):
      s.automatic?(en?'The automation is on.':'Die Automatik ist eingeschaltet.')+(s.waiting.length?(en?' Waiting for existing automations: ':' Es warten noch auf vorhandene Automationen: ')+s.waiting.map(esc).join(', ')+'.':''):
      (en?'Your rooms are ready to use by hand.':'Deine Räume sind für die Bedienung von Hand bereit.')
    return `<div class="setup"><article><h2 tabindex="-1">${en?`Done. ${n} ${n===1?'room is':'rooms are'} set up.`:`Fertig. ${n} ${n===1?'Raum ist':'Räume sind'} eingerichtet.`}</h2><p>${text}</p>
      <button class="active" data-su="finish">${icon('view-dashboard-outline')}${en?'To the overview':'Zur Übersicht'}</button></article>
      <article><h2>${en?'Try it out':'So probierst du es aus'}</h2><ol class="tryOut">${(s.trial?(en?['Walk through one of the rooms as usual.','Open the log. It shows when Light Captain would have switched and why.','If that fits, select “Turn on automation” on the overview.']:
          ['Geh wie gewohnt durch einen der Räume.','Öffne das Protokoll. Dort steht, wann Light Captain geschaltet hätte und warum.','Passt das, wähle auf der Übersicht „Automatik einschalten“.']):
        s.automatic?(en?['Turn the lights off in one of the rooms. Light Captain leaves lights alone that are already on.','Trigger the motion sensor or wait for the evening.','If something surprises you, open the zone. “Why?” explains every decision.']:
          ['Schalte in einem der Räume das Licht aus. Leuchten, die schon an sind, lässt Light Captain in Ruhe.','Löse den Bewegungsmelder aus oder warte auf den Abend.','Überrascht dich etwas, öffne die Zone. „Warum?“ erklärt jede Entscheidung.']):
        (en?['Open a room on the overview.','Tap a scene or change brightness and colour.']:['Öffne auf der Übersicht einen Raum.','Tippe eine Szene an oder ändere Helligkeit und Farbe.'])).map(t=>`<li>${t}</li>`).join('')}</ol></article>
      <article><h2>${en?'Fine-tuning, whenever you like':'Feineinstellungen, wann du möchtest'}</h2><p>${en?'Brightness, times, daylight, scenes and rules can be changed for each room. Light Captain calls a room that is set up a “zone”.':'Helligkeit, Zeiten, Tageslicht, Szenen und Regeln kannst du für jeden Raum anpassen. Ein eingerichteter Raum heißt bei Light Captain „Zone“.'}</p>
      ${s.names.filter(name=>index.has(name)).map(name=>`<button class="line" data-su="zone|${index.get(name)}">${icon('layers-outline')}<span><strong>${esc(name)}</strong></span>${icon('chevron-right')}</button>`).join('')}</article></div>`
  }
  areaEntities(area){
    return Object.values(this.h.entities||{}).filter(e=>(e.area_id||this.h.devices?.[e.device_id]?.area_id)===area&&this.h.states[e.entity_id]&&
      !e.hidden&&!e.hidden_by&&!e.disabled_by&&e.entity_category!=='diagnostic').map(e=>e.entity_id)
  }
  suggest(form,area){
    if(!area)return
    const ids=this.areaEntities(area)
    const used=this.data.zones.flatMap(z=>z.lights)
    form.elements.name.value=this.h.areas[area].name
    for(const option of form.elements.lights.options){
      const state=this.h.states[option.value]
      option.selected=!state?.attributes?.light_captain_virtual&&ids.includes(option.value)&&!used.includes(option.value)&&
        !Array.isArray(state?.attributes.entity_id)&&['on','off'].includes(state?.state)
    }
    for(const [key,domain,classes] of [['lux','sensor',['illuminance']],['presence','binary_sensor',['motion','occupancy','presence']],['climate','climate'],['cover','cover'],['power','sensor',['power']],['energy','sensor',['energy']]]){
      const matches=ids.filter(id=>id.startsWith(domain+'.')&&(!classes||classes.includes(this.h.states[id].attributes.device_class)))
        .filter(id=>!['power','energy'].includes(key)||[...form.elements.lights.selectedOptions].some(
          option=>this.h.entities[id]?.device_id&&this.h.entities[id].device_id===this.h.entities[option.value]?.device_id))
      form.elements[key].value=matches.length===1?matches[0]:''
    }
  }
  applyProfile(form,profile){
    if(profile?.format!=='light-captain-profile'||profile.version!==1||!profile.settings)
      throw Error('Ungültige Lichtvorlage')
    const settings=profile.settings
    for(const key of profileFields){
      const input=form.elements[key],value=settings[key]
      if(input.type==='checkbox'?typeof value!=='boolean':
        !Number.isInteger(value)||value<+input.min||value>+input.max)throw Error('Ungültiger Profilwert · '+key)
    }
    for(const key of profileFields){
      const input=form.elements[key]
      if(input.type==='checkbox')input.checked=settings[key]
      else input.value=settings[key]
    }
  }
  energySummary(){
    const report=this.data.energyToday,en=this.language==='en'
    if(!report)return ''
    const parts=[en?'Energy today':'Energie heute']
    if(report.kwh==null)parts.push(en?'Waiting for data':'Noch keine Messreihe')
    else{
      parts.push((report.derived?'≈ ':'')+report.kwh.toFixed(3)+' kWh')
      parts.push(report.cost==null?(en?'Tariff incomplete':'Tarif unvollständig'):report.cost.toFixed(2)+' €')
      parts.push(report.sources+(en?' sources':' Quellen'))
    }
    const omissions=[[report.duplicates,en?'duplicate meters':'doppelte Zähler'],[report.overlap,en?'overlapping groups':'überlappende Gruppen'],
      [report.missing,en?'without usable data':'ohne nutzbare Messreihe']].filter(([n])=>n)
    return `<article><h3>${parts.join(' · ')}</h3>
      ${report.derived?`<small>${en?'Includes estimates':'Enthält Schätzwerte'}</small>`:''}
      ${omissions.length?`<p>${en?'Excluded':'Ausgelassen'} · ${omissions.map(([n,t])=>n+' '+t).join(' · ')}</p>`:''}</article>`
  }
  forecast(stat){
    const f=stat.forecast,en=this.language==='en'
    if(!f)return ''
    const label=({counter_kwh:en?'Meter':'Zähler',kwh:en?'Power':'Leistung',estimated:en?'Model':'Modell'})[f.source]
    return `<div class="forecast"><strong>${en?'7-day forecast':'7-Tage-Prognose'}</strong>
      ${f.week_kwh!=null?' ≈ '+f.week_kwh.toFixed(3)+' kWh':''}<br>
      <small>${label} · ${f.days} ${en?'valid days in the last 28':'nutzbare Tage in den letzten 28 Tagen'}.
      ${en?'Based on median daily consumption. At least 7 days with 22 hours of data each.':'Grundlage ist der Tagesmedian. Mindestens 7 Tage mit je 22 Stunden Erfassung.'}</small></div>`
  }
  history(stat){
    const rows=Object.entries(stat.months||{}).reverse()
    const amount=v=>v.counter_kwh??(v.measured?v.kwh:v.estimated||0)
    const max=Math.max(.001,...rows.map(([,v])=>amount(v)))
    return `<details><summary>Monatsverlauf · ${rows.length} ${rows.length===1?'Monat':'Monate'}</summary>
      <p>Der Balken verwendet zuerst Zählerwerte, sonst eine Schätzung aus Leistung oder Leuchtenmodell.</p>
      ${rows.map(([month,v])=>`<div style="padding:10px 0"><strong>${esc(month)}</strong> · ${v.days} Messtage · ${(v.seconds/3600).toFixed(1)} h an
      <div style="height:6px;margin:6px 0;background:var(--line)"><div style="height:100%;background:var(--brand);width:${100*amount(v)/max}%"></div></div>
      ${this.energyText(v)}</div>`).join('')}</details>`
  }
  analysis(zones){
    const meters=new Set(),guest=!!this.guest
    let watts=0,count=0
    const rows=zones.map((z,i)=>{
      const stat=this.data.stats?.[i]||{}
      // Users get the reading without the name of its sensor.
      const live=guest?this.data.details[i].watts:null
      const s=guest?live!=null&&z.power?{state:live,attributes:{unit_of_measurement:'W'}}:null:this.h.states[z.power],u=s?.attributes.unit_of_measurement
      if(s&&['W','kW'].includes(u)&&Number.isFinite(+s.state)&&!meters.has(z.power)){
        watts+=+s.state*(u==='kW'?1000:1);count++;meters.add(z.power)
      }
      if(!this.visible.includes(i))return ''
      const on=z.lights.filter(id=>this.h.states[id]?.state==='on').length
      const observed=stat.counter_kwh??(stat.measured?stat.kwh:stat.estimated)
      const percent=z.dailyWh&&observed!=null?Math.round(observed*100000/z.dailyWh):null
      return `<article><h2>${esc(z.name)}</h2>${on} von ${z.lights.length} an
      ${this.powerModel(stat)}
      ${percent==null?'':`<p>Heute · ${(observed*1000).toFixed(1)} / ${z.dailyWh} Wh · ${percent} %</p>
        <progress aria-label="Tagesziel" max="100" value="${Math.min(percent,100)}"></progress>
        <small>${stat.counter_kwh!=null?'Zähler':stat.measured?'Aus Leistung geschätzt':'Modell'}${percent>=100?' · Tagesziel erreicht':''}</small>`}
      ${stat.unoccupied_wh>0?`<p>${stat.unoccupied_wh.toFixed(1)} Wh bei eingeschaltetem Licht ohne gemeldete Präsenz.${guest?'':' Nachlauf und Sensorabdeckung prüfen.'}</p>`:''}
      <p>Heute · ${Math.round((stat.seconds||0)/60)} min an · ${Math.round((stat.empty||0)/60)} min ohne Präsenz</p>
      ${stat.measured?`<strong>≈ ${stat.kwh.toFixed(3)} kWh ${!stat.missing_price?' · '+(stat.cost||0).toFixed(2)+' €':''}</strong><small> aus Leistung geschätzt</small>`:''}
      ${stat.empty>1800&&!stat.unoccupied_wh&&!guest?`<p>Mehr als 30 Minuten ohne erkannte Präsenz. Sensorabdeckung und Nachlauf prüfen.</p>`:''}
    ${this.forecast(stat)}${this.history(stat)}${this.period(stat)}
      ${guest?'':`<p>${z.learn?'Lernen aktiv · '+(stat.samples||0)+' Tageswerte':'Lernen aus'}</p>`}
      ${on&&this.data.details?.[i]?.presence==='off'?'<p>Beleuchtung ohne erkannte Präsenz</p>':''}
      ${guest?'':[z.power,z.energy].filter(Boolean).map(id=>this.row(id)).join('')||'<p>Keine Messgeräte zugeordnet</p>'}</article>`
    }).join('')
    return `${this.energySummary()}<article><small>AKTUELLE LEISTUNG</small><h2>${count?watts.toFixed(1)+' W':'–'}</h2>${count} eindeutige Leistungssensoren · Energie je Zone als Zählerstand</article><div class="grid">${rows}</div>`
  }
  lightPresets(z){
    return z.presets.filter(p=>!p.privacy&&!p.heatZone&&!p.profile)
  }
  protectionOverview(){
    const active=this.data.zones.flatMap((z,i)=>this.data.details?.[i]?.protection?.blocked?[i]:[])
    if(!active.length)return ''
    const en=this.language==='en'
    if(this.guest)return `<div class="protectionNotice" role="status"><strong>${en?'Extra light active':'Zusatzlicht aktiv'}</strong><span>${active.map(i=>esc(this.data.zones[i].name)).join(', ')}</span></div>`
    return `<div class="protectionNotice" role="status">
      <strong>${en?'Supplementary light':'Zusatzlicht'} · ${active.length} ${en?'affected':'betroffen'}</strong>
      <select aria-label="${en?'Affected zone':'Betroffene Zone'}" id="affectedZone">
        ${active.map(i=>`<option value="${i}">${esc(this.data.zones[i].name)}</option>`).join('')}
      </select>
      <button data-affected="1">${en?'Open zone':'Zone öffnen'}</button>
    </div>`
  }
  runtimeWarning(items){
    if(!items?.length)return ''
    const en=this.language==='en'
    return `<details class="sequence" data-long-running><summary>${en?'Long on-time':'Lange eingeschaltet'} · ${items.length}</summary>
      ${items.map(row=>`<p>${this.name(row.id)} · ${Math.floor(row.minutes/60)} h ${row.minutes%60} min</p>`).join('')}</details>`
  }
  protectionCard(i,z,p){
    if(!p||!z.protectionMode||z.protectionMode==='off')return ''
    const en=this.language==='en',preview=z.protectionMode==='preview',panic=p.active.includes('panic')
    const names=en?{panic:'Panic',smoke:'Smoke',alarm:'Alarm'}:{panic:'Panik',smoke:'Rauch',alarm:'Alarm'}
    const list=keys=>keys.map(k=>names[k]).join(', ')
    const lines=[
      p.active.length?list(p.active):p.held.length?(en?'Waiting for reset':'Warte auf Entwarnung'):p.unknown.length?'':(en?'Idle':'Inaktiv'),
      p.priority?(en?'Priority ':'Priorität ')+p.priority:'',
      p.unknown.length?(en?'Unknown · ':'Unbekannt · ')+list(p.unknown):'',
      p.guarded?(en?'Blocked by guard':'Konfliktschutz sperrt'):'',
      !preview&&p.blocked?(en?'Commands sent · ':'Befehle gesendet · ')+p.sent+' / '+z.lights.length:'',
      p.failed?p.failed+(en?' failed':' fehlgeschlagen'):''
    ]
    const label=panic?(en?'Release panic':'Panik aufheben'):preview?(en?'Test panic':'Panik testen'):(en?'Panic light':'Paniklicht')
    return `<div class="playback" data-protection="${i}" data-blocked="${p.blocked}"><strong>${preview?(en?'Preview only':'Nur Vorschau'):(en?'Supplementary light':'Zusatzlicht')}</strong>
      <div role="status">${esc(lines.filter(Boolean).join(' · '))}</div>
      ${z.panicEnabled?`<button data-panic="${i}" aria-pressed="${panic}">${label}</button>`:''}</div>`
  }
  playback(i,job){
    if(!job)return ''
    const en=this.language==='en'
    const plan=this.data.zones[i].timelines?.find(p=>p.name===job.name)
    const total=plan?plan.cycles*plan.steps.length:'–'
    return `<div class="playback"><strong>${esc(job.name)}</strong> · ${job.completed} / ${total}
      ${job.paused?(en?' · Paused':' · Pausiert'):''}
      <progress value="${job.completed}" max="${total}"></progress>
      <button data-play="${i},${job.paused?'resume':'pause'}">${job.paused?(en?'Resume':'Fortsetzen'):'Pause'}</button>
      <button data-play="${i},stop">${en?'Stop':'Stopp'}</button></div>`
  }
  timelines(i,z,d){
    const en=this.language==='en'
    const notice=d.timeline_result?`<p role="status">${esc(d.timeline_result)}</p>`:''
    const cards=(z.timelines||[]).map((p,j)=>`<div class="sequence">
      <strong>${esc(p.name)}</strong> · ${p.steps.length} ${en?'steps':'Schritte'} · ${p.cycles}×<br>
      <button data-play="${i},start,${j}" ${d.timeline||z.trial||d.suspended?'disabled':''}>▶ Start</button>
      <button data-sequence="${i},${j}">${en?'Preview & edit':'Vorschau & bearbeiten'}</button></div>`).join('')
    return notice+cards+(this.lightPresets(z).length?`<button data-sequence="${i},-1">＋ ${en?'Sequence':'Szenenfolge'}</button>`:'')
  }
  sequenceEditor(i,j){
    const z=this.data.zones[i],usable=this.lightPresets(z),en=this.language==='en'
    const initial=z.timelines?.[j]
    if(!usable.length)return
    this.editing=true
    const steps=structuredClone(initial?.steps||[{preset:usable[0].name,after:0},{preset:usable[1]?.name||usable[0].name,after:60}])
    const section=this.root.querySelector('section')
    section.innerHTML=`<form><article><h2>${esc(z.name)} · ${en?'Sequence':'Szenenfolge'}</h2>
      <p>${en?'Each step uses an existing light scene. Saving does not start playback.':'Jeder Schritt verwendet eine vorhandene Lichtszene. Speichern startet keine Wiedergabe.'}</p>
      <small>${en?'Pausing stops future commands. Transitions already sent can finish on the device. Restarting Home Assistant ends playback.':'Eine Pause hält die nächsten Befehle zurück. Bereits gestartete Übergänge laufen am Gerät weiter. Ein HA-Neustart beendet die Wiedergabe.'}</small>
      <label>Name <input id="sequenceTitle" required maxlength="60" value="${esc(initial?.name)}"></label>
      <label>${en?'Cycles':'Durchläufe'} <input id="cycles" type="number" required min="1" max="12" value="${initial?.cycles||1}"></label>
      <label>${en?'Gap between cycles (s)':'Abstand zwischen Durchläufen (s)'} <input id="gap" type="number" required min="1" max="86400" value="${initial?.gap||60}"></label>
      <div id="steps"></div><button id="addStep" type="button">＋ ${en?'Step':'Schritt'}</button></article>
      <article><h2>${en?'Preview without commands':'Vorschau ohne Schaltbefehle'}</h2><div id="sequencePreview"></div></article>
      <p role="status"></p><button class="active">${en?'Save sequence':'Folge speichern'}</button>
      <button type="button" data-cancel="1">Abbrechen</button>
      ${initial?`<button id="removeSequence" type="button">${en?'Delete sequence':'Folge löschen'}</button>`:''}</form>`
    const form=section.querySelector('form'),find=q=>form.querySelector(q)
    const preview=()=>{
      let time=0
      const rows=steps.map((step,n)=>{
        time+=step.after
        const preset=usable.find(p=>p.name===step.preset)
        if(!preset)return ''
        const offset=find('#steps').querySelectorAll('output')[n]
        offset.textContent='+'+Math.floor(time/60)+':'+String(time%60).padStart(2,'0')
        return `<div class="sequence"><strong>+${Math.floor(time/60)}:${String(time%60).padStart(2,'0')} · ${esc(preset.name)}</strong> · ${preset.fade} s
          ${preset.items.map(item=>{
            const color=/^#[\da-f]{6}$/i.test(item.color)?item.color:'var(--brand)'
            return `<div class="frame"><span>${this.name(item.id)}</span><span>${item.level} % ${item.kelvin?item.kelvin+' K':esc(item.effect||item.color)}</span>
              <div><div style="background:${color};width:${+item.level}%"></div></div></div>`
          }).join('')}</div>`
      })
      const cycles=+find('#cycles').value
      find('#gap').disabled=cycles===1
      find('#sequencePreview').innerHTML=rows.join('')+`<p>${en?'Last command after':'Letzter Befehl nach'} ${time*cycles+(cycles-1)*(+find('#gap').value)} s</p>`
    }
    const render=()=>{
      find('#steps').innerHTML=steps.map((step,n)=>`<fieldset><legend>${en?'Step':'Schritt'} ${n+1} <output></output></legend>
        <label>${en?'Scene':'Szene'}<select>${usable.map(p=>`<option value="${esc(p.name)}" ${p.name===step.preset?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
        ${n?`<label>${en?'Delay from previous step (s)':'Abstand zum vorherigen Schritt (s)'}<input type="number" min="1" max="86400" required value="${step.after}"></label>`:''}
        <button type="button" ${steps.length<=2?'disabled':''}>${en?'Remove step':'Schritt entfernen'}</button></fieldset>`).join('')
      find('#addStep').disabled=steps.length>=32
      find('#steps').querySelectorAll('fieldset').forEach((row,n)=>{
        row.querySelector('select').onchange=e=>{steps[n].preset=e.target.value;preview()}
        if(n)row.querySelector('input').oninput=e=>{steps[n].after=+e.target.value;preview()}
        row.querySelector('button').onclick=()=>{steps.splice(n,1);steps[0].after=0;render()}
      })
      preview()
    }
    find('#cycles').oninput=find('#gap').oninput=preview
    find('#addStep').onclick=()=>{steps.push({after:60,preset:usable[0].name});render()}
    const save=async plan=>{
      const zones=structuredClone(this.data.zones)
      const list=zones[i].timelines??=[]
      list.splice(j<0?list.length:j,j<0?0:1,...(plan?[plan]:[]))
      try{
        await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones})
        this.editing=false
        await this.load()
      }catch(err){find('[role=status]').textContent=err.message||String(err)}
    }
    form.onsubmit=e=>{
      e.preventDefault()
      save({name:find('#sequenceTitle').value.trim(),steps,cycles:+find('#cycles').value,gap:+find('#gap').value||60})
    }
    if(initial)find('#removeSequence').onclick=()=>{if(confirm(en?'Delete sequence?':'Folge löschen?'))save(null)}
    render()
    this.decorate()
  }
  preset(i,j,now){
    const templates=[['Guten Morgen',55,3200],['Arbeiten',90,4200],['Kochen',100,4000],['Essen',65,2900],
      ['Fernsehen',18,2400],['Entspannung',35,2400],['Lesen',75,3500],['Nacht',8,2200],['Reinigung',100,5000],['Urlaub',45,2700],['Gute Nacht',0,2200]]
    this.editing=true
    const z=this.data.zones[i],p=z.presets[j]||now||{name:'',fade:2,items:[]}
    this.root.querySelector('section').innerHTML=`<form><article><h2>${esc(z.name)} · Lichtszene</h2>
      <label>Szenenvorlage<select id="sceneTemplate"><option value="">Auswählen</option>${templates.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
      <label>Name <input name="title" maxlength="60" required value="${esc(p.name)}"></label>
      <label>Übergang in Sekunden <input name="fade" type="number" min="0" max="60" required value="${p.fade}"></label>
      <p>0 % schaltet aus. Nicht markierte Leuchten bleiben unverändert.</p></article>
      ${z.lights.map(id=>{
        const item=p.items.find(x=>x.id===id),a=this.h.states[id]?.attributes||{},m=a.supported_color_modes||[]
        const effects=this.capabilities(id).effects
        const options=[...new Set([...effects,...(item?.effect?[item.effect]:[])])]
        const rgb=m.some(x=>['rgb','rgbw','rgbww','xy','hs'].includes(x))
        const temp=m.includes('color_temp')
        return `<article data-id="${esc(id)}"><label><input type="checkbox" ${item||j<0&&!now?'checked':''}><strong>${this.name(id)}</strong></label>
        <label>Helligkeit (%) <input type="number" required min="0" max="100" value="${item?.level??70}" class="level"></label>
        <select aria-label="Farbmodus"><option value="">Farbe beibehalten</option>${temp?`<option value="k" ${item?.kelvin?'selected':''}>Weißtemperatur</option>`:''}${rgb?`<option value="rgb" ${item?.color?'selected':''}>RGB</option>`:''}${options.map(x=>`<option value="fx:${esc(x)}" ${item?.effect===x?'selected':''}>Effekt · ${esc(x)}${effects.includes(x)?'':' · nicht verfügbar'}</option>`).join('')}</select>
        ${temp?`<label>Kelvin <input class="temp" type="number" min="1000" max="10000" required value="${item?.kelvin||3000}"></label>`:''}
        ${rgb?`<label>Farbe <input type="color" value="${esc(item?.color||'#ffc580')}"></label>`:''}</article>`
      }).join('')}
      <article><h2>Captain Connect</h2>
      ${z.cover?`<label><input id="privacy" type="checkbox" ${p.privacy?'checked':''}> Sichtschutz · ${esc(z.cover)}</label>`:'<small>Für Sichtschutz zuerst einen Rollladen in der Zone hinterlegen.</small>'}
      <label>Heizzone <input id="heatZone" maxlength="80" value="${esc(p.heatZone)}"></label>
      <label>Heizprofil <input id="profile" maxlength="80" value="${esc(p.profile)}"></label>
      <small>Exakte Namen aus Heating Captain verwenden. Leer lassen für eine reine Lichtszene. Änderungen bleiben nach Szenenende bestehen.</small></article>
      <button class="active">Szene speichern</button><button type="button" data-cancel="1">Abbrechen</button>
      ${j>=0?'<button type="button" id="delete">Szene löschen</button>':''}<p role="status"></p></form>`
    this.decorate()
    const form=this.root.querySelector('form')
    form.querySelector('#sceneTemplate').onchange=e=>{
      if(!e.target.value)return
      const [name,level,temp]=templates[+e.target.value]
      form.elements.title.value=this.say(name)
      for(const row of form.querySelectorAll('article[data-id]')){
        row.querySelector('.level').value=level
        const kelvin=row.querySelector('.temp')
        row.querySelector('select').value=kelvin&&level?'k':''
        if(kelvin)kelvin.value=temp
      }
    }
    const save=async next=>{
      const zones=structuredClone(this.data.zones)
      zones[i].presets.splice(j<0?z.presets.length:j,j<0?0:1,...(next?[next]:[]))
      if(next&&j>=0)for(const seq of zones[i].timelines||[]){
        for(const step of seq.steps)if(step.preset===p.name)step.preset=next.name
      }
      try{await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones});this.editing=false;await this.load()}
      catch(e){form.querySelector('[role=status]').textContent=e.message||String(e)}
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const items=[...form.querySelectorAll('article[data-id]')].filter(el=>el.querySelector('input').checked).map(el=>{
        const mode=el.querySelector('select').value
        const level=+el.querySelector('.level').value
        return {id:el.dataset.id,level,...(level&&mode.startsWith('fx:')?{effect:mode.slice(3)}:{}),
          kelvin:mode==='k'?+el.querySelector('.temp').value:0,color:mode==='rgb'?el.querySelector('[type=color]').value:''}
      })
      if(!items.length){form.querySelector('[role=status]').textContent='Mindestens eine Leuchte auswählen';return}
      save({privacy:!!form.querySelector('#privacy')?.checked,heatZone:form.querySelector('#heatZone').value.trim(),profile:form.querySelector('#profile').value.trim(),name:form.elements.title.value.trim(),fade:+form.elements.fade.value,items})
    }
    if(j>=0)this.root.querySelector('#delete').onclick=()=>{if(confirm(this.say('Szene löschen?')))save(null)}
  }
  decorate(){
    this.appearance(this.theme)
    if(this.language!=='en'){this.translator?.disconnect();this.translator=null;return}
    this.translate(this.root)
    if(this.translator)this.translator.takeRecords()
    else{
      // Status texts and dialogs change without a new page. They are translated before the browser shows them.
      this.translator=new MutationObserver(records=>{
        for(const {type,target,addedNodes} of records)for(const node of type==='childList'?addedNodes:[target])if(node.isConnected)this.translate(node)
        this.translator?.takeRecords()
      })
      this.translator.observe(this.root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']})
    }
  }
  translate(start){
    const skip='style,script,textarea,option[value*="."]'
    const walker=document.createTreeWalker(start,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT)
    for(let n=start;n;n=walker.nextNode()){
      if(n.nodeType===Node.TEXT_NODE){
        const text=n.nodeValue.trim().replace(/\s+/g,' '),parent=n.parentElement
        const next=text&&!parent?.closest(skip)?toEnglish(text):text
        if(next===text)continue
        // An option without a value reports its text. Keep the original for the filter.
        if(parent?.localName==='option'&&!parent.hasAttribute('value'))parent.value=text
        n.nodeValue=n.nodeValue.match(/^\s*/)[0]+next+n.nodeValue.match(/\s*$/)[0]
      }else if(n.nodeType===Node.ELEMENT_NODE)for(const key of ['title','aria-label','placeholder']){
        const text=n.getAttribute(key),next=text&&toEnglish(text)
        if(next!==text)n.setAttribute(key,next)
      }
    }
  }
  say(text){return text&&this.language==='en'?toEnglish(text):text}
  curveEditor(box,initial,weekend){
    let points=structuredClone(initial)
    const en=this.language==='en'
    let localTime
    try{localTime=new Intl.DateTimeFormat('en-GB',{timeZone:this.h.config?.time_zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
    catch{localTime=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
    const sun=this.h.states['sun.sun']
    const marks=()=>{
      const values=[[en?'Now':'Jetzt',new Date()]]
      if(sun&&['above_horizon','below_horizon'].includes(sun.state)){
        for(const [key,label] of [['next_rising',en?'Next sunrise':'Nächster Sonnenaufgang'],['next_setting',en?'Next sunset':'Nächster Sonnenuntergang']]){
          const date=new Date(sun.attributes[key])
          if(date.getTime()>Date.now())values.push([label,date])
        }
      }
      return values.map(([label,date])=>{
        const text=localTime.format(date),[hour,minute]=text.split(':').map(Number)
        return {label,text,minute:hour*60+minute}
      })
    }
    const defaults=[[0,10,2200],[300,10,2200],[420,45,2900],[600,90,4100],[780,100,5000],[1020,80,3800],[1200,55,2800],[1320,20,2300],[1440,10,2200]]
    const overview=()=>{
      if(weekend)return
      const line=this.root.querySelector('#dailyGraph polyline')
      const curve=points.length?points:defaults.map(([minute,level])=>({minute,level}))
      line.setAttribute('points',curve.map(p=>[5+350*p.minute/1440,76-.68*p.level].join(',')).join(' '))
    }
    const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
    const bounds=(i,k)=>k==='minute'?[points[i-1]?.minute+1,points[i+1]?.minute-1]:k==='level'?[1,100]:[1000,10000]
    const graph=()=>{
      const svg=box.querySelector('svg')
      const times=marks(),current=times[0].minute
      const next=points.find(p=>p.minute>current),prev=points[points.indexOf(next)-1]
      const frac=(current-prev.minute)/(next.minute-prev.minute)
      const interpolate=k=>Math.round(prev[k]+(next[k]-prev[k])*frac)
      box.querySelector('.curveReadout').textContent=times.map(m=>m.label+' '+m.text).join(' · ')+
        ' · '+(en?'Profile':'Profil')+' '+interpolate('level')+' % / '+interpolate('kelvin')+' K · '+
        (en?'Next point ':'Nächster Punkt ')+time(next.minute)
      svg.innerHTML=times.map(({minute},i)=>`<line x1="${minute/3}" x2="${minute/3}" y1="4" y2="126" stroke="currentColor" opacity="${i?.35:.7}" stroke-dasharray="${i?'3 4':'none'}"/>`).join('')+
        ['level','kelvin'].map((k,j)=>{
        const coords=points.map(p=>[p.minute/3,120-110*(j?(p.kelvin-1000)/9000:p.level/100)])
        return `<g style="color:var(--${j?'green':'accent'})"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${coords.join(' ')}"/>
          ${coords.map(([x,y],i)=>`<circle data-point="${i}" data-axis="${k}" cx="${x}" cy="${y}" r="6" fill="currentColor"/>`).join('')}</g>`
      }).join('')
    }
    const render=()=>{
      overview()
      box.innerHTML=`<h3>${weekend?'Wochenende':'Tagesprofil'}</h3>
        <button type="button" class="changeCurve">${points.length?'Zurücksetzen':'Eigene Kurve anlegen'}</button>
        ${points.length?`<strong>Helligkeit (%)</strong> · <span style="color:var(--green)">Farbtemperatur (K)</span>
        <svg style="touch-action:none;width:100%;background:var(--soft)" viewBox="-10 0 500 135"></svg>
        <div style="display:flex;justify-content:space-between"><span>00:00</span><span>12:00</span><span>24:00</span></div>
        <p class="curveReadout"></p>
        <select aria-label="Stützpunkt">${points.map((p,i)=>`<option value="${i}">${time(p.minute)}</option>`).join('')}</select>
        <button type="button" class="insertPoint">${en?'Add point':'Punkt einfügen'}</button>
        <button type="button" class="dropPoint">${en?'Remove point':'Punkt entfernen'}</button>
        <label>Minute des Tages<input type="number" data-k="minute"></label>
        <label>Helligkeit (%)<input type="number" data-k="level"></label>
        <label>Kelvin<input type="number" data-k="kelvin"></label>`:`<small>${weekend?'Wie Tagesprofil':'Standardkurve'}</small>`}`
      box.querySelector('.changeCurve').onclick=()=>{
        points=points.length?[]:defaults.map(([minute,level,kelvin])=>({minute,level,kelvin}))
        render()
      }
      if(!points.length)return
      const select=box.querySelector('select'),svg=box.querySelector('svg')
      const insert=box.querySelector('.insertPoint'),drop=box.querySelector('.dropPoint')
      const redraw=i=>{
        render()
        const field=box.querySelector('select')
        field.value=String(i)
        field.onchange()
        field.focus({preventScroll:true})
      }
      insert.onclick=()=>{
        const i=+select.value,a=points[i],b=points[i+1]
        if(!b||points.length>=24||b.minute-a.minute<2)return
        const minute=Math.floor((a.minute+b.minute)/2)
        const between=k=>Math.round(a[k]+(b[k]-a[k])*(minute-a.minute)/(b.minute-a.minute))
        points.splice(i+1,0,{minute,level:between('level'),kelvin:between('kelvin')})
        redraw(i+1)
      }
      drop.onclick=()=>{
        const i=+select.value
        if(!i||i===points.length-1)return
        points.splice(i,1)
        redraw(i-1)
      }
      const sync=()=>{
        const i=+select.value
        select.selectedOptions[0].textContent=time(points[i].minute)
        insert.disabled=points.length>=24||!points[i+1]||points[i+1].minute-points[i].minute<2
        drop.disabled=i===0||i===points.length-1
        for(const field of box.querySelectorAll('input')){
          const k=field.dataset.k
          field.disabled=k==='minute'&&(i===0||i===points.length-1)
          if(!field.disabled)[field.min,field.max]=bounds(i,k)
          field.value=points[i][k]
          field.onchange=()=>{
            if(field.value&&field.checkValidity())points[i][k]=+field.value
            sync()
          }
        }
        overview()
        graph()
      }
      select.onchange=sync
      let axis
      svg.onpointerdown=e=>{
        if(!e.target.dataset.axis)return
        svg.setPointerCapture(e.pointerId)
        select.value=e.target.dataset.point
        axis=e.target.dataset.axis
        sync()
      }
      svg.onpointermove=e=>{
        if(!axis||!svg.hasPointerCapture(e.pointerId))return
        const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
        const i=+select.value,clamp=(k,v)=>Math.max(bounds(i,k)[0],Math.min(bounds(i,k)[1],Math.round(v)))
        if(i>0&&i<points.length-1)points[i].minute=clamp('minute',x*3)
        points[i][axis]=clamp(axis,axis==='level'?(120-y)*100/110:1000+(120-y)*9000/110)
        sync()
      }
      svg.onlostpointercapture=()=>{axis=null}
      sync()
    }
    render()
    return ()=>points
  }
  // Rules in plain words: when, and when, then. These texts only read. The decisions stay in engine.py and builder.py.
  span(seconds){return seconds>=60&&seconds%60===0?seconds/60+' min':seconds+' s'}
  stateWords(id){
    // What on and off mean for this source: a sentence for each and a short reading.
    const t=(de,en)=>this.language==='en'?en:de,kind=this.h.states[id]?.attributes?.device_class,domain=id.split('.')[0]
    if(domain==='binary_sensor'&&['motion','moving'].includes(kind))return [t('meldet Bewegung','reports motion'),t('meldet keine Bewegung','reports no motion'),t('Bewegung','motion'),t('keine Bewegung','no motion')]
    if(domain==='binary_sensor'&&['presence','occupancy'].includes(kind))return [t('meldet Anwesenheit','reports presence'),t('meldet niemanden','reports nobody'),t('jemand da','somebody there'),t('niemand da','nobody there')]
    if(domain==='binary_sensor'&&['door','window','opening','garage_door'].includes(kind))return [t('ist offen','is open'),t('ist geschlossen','is closed'),t('offen','open'),t('geschlossen','closed')]
    return [t('ist an','is on'),t('ist aus','is off'),t('an','on'),t('aus','off')]
  }
  valueWord(id,value){
    const t=(de,en)=>this.language==='en'?en:de,words=this.stateWords(id)
    return {on:words[2],off:words[3],home:t('zu Hause','at home'),not_home:t('abwesend','away'),above_horizon:t('aufgegangen','up'),below_horizon:t('untergegangen','down')}[value]??String(value)
  }
  conditionNow(c,optional=''){
    // The same comparison as in engine.py. Without a usable value there is no answer.
    const s=this.h.states[c.entity]
    if(optional&&c.entity===optional&&!c.attr&&c.op==='='&&c.value==='on'&&s?.state==='unavailable')return false
    const value=!s||s.attributes?.restored||['unknown','unavailable'].includes(s.state)?null:c.attr?s.attributes?.[c.attr]:s.state
    if(value==null)return null
    if(['=','!='].includes(c.op))return (String(value).toLowerCase()===String(c.value).toLowerCase())===(c.op==='=')
    const a=Number(value),b=Number(c.value)
    if(String(value).trim()===''||String(c.value).trim()===''||!Number.isFinite(a)||!Number.isFinite(b))return null
    return {'<':a<b,'>':a>b,'<=':a<=b,'>=':a>=b}[c.op]
  }
  conditionText(c,{now=true,optional=''}={}){
    const t=(de,en)=>this.language==='en'?en:de
    if(!c?.entity)return '…'
    const id=c.entity,s=this.h.states[id],domain=id.split('.')[0],value=String(c.value??''),is=c.op==='=',not=c.op==='!='
    const unit=!c.attr&&s?.attributes?.unit_of_measurement?' '+esc(s.attributes.unit_of_measurement):'',who=this.name(id)+(c.attr?' ('+esc(c.attr)+')':'')
    let text
    if(!c.attr&&id==='zone.home'&&c.op==='>'&&value==='0')text=t('Jemand ist zu Hause','Somebody is at home')
    else if(!c.attr&&domain==='sun'&&(is||not)&&['above_horizon','below_horizon'].includes(value))
      text=(value==='above_horizon')===is?t('Die Sonne ist aufgegangen','The sun is up'):t('Die Sonne ist untergegangen','The sun is down')
    // These sources only know on and off. So "not on" simply means off.
    else if(!c.attr&&['on','off'].includes(value)&&(is||not&&['binary_sensor','input_boolean','switch','light'].includes(domain)))
      text=who+' '+this.stateWords(id)[(value==='on')===is?0:1]
    else if(!c.attr&&value==='home'&&(is||not))text=who+' '+(is?t('ist zu Hause','is at home'):t('ist nicht zu Hause','is not at home'))
    else if(is||not)text=who+' '+(is?t('ist','is'):t('ist nicht','is not'))+' '+(value?`„${esc(this.valueWord(id,value))}“`:'…')
    else text=who+' '+({'<':t('ist unter','is below'),'>':t('ist über','is above'),'<=':t('ist höchstens','is at most'),'>=':t('ist mindestens','is at least')}[c.op]||esc(c.op))+' '+(value?esc(value)+unit:'…')
    if(!now)return text
    const met=this.conditionNow(c,optional),raw=c.attr?s?.attributes?.[c.attr]:s?.state,gone=!s||s.attributes?.restored||raw==null||['unknown','unavailable'].includes(raw)
    const reading=gone?t('nicht erreichbar','unavailable')+(met===false?t(', zählt als aus',', counts as off'):''):esc(c.attr?raw:this.valueWord(id,raw)).slice(0,60)+unit
    return `${text} <small class="${met==null?'unsure':met?'met':'open'}">${met?'✓ ':''}${t('gerade','now')} ${reading}</small>`
  }
  conditionList(nodes,options){
    const t=(de,en)=>this.language==='en'?en:de
    return nodes.map(n=>n.conditions?`<li>${n.join==='any'?t('Mindestens eins davon:','At least one of these:'):t('Alles davon:','All of these:')}<ul>${this.conditionList(n.conditions,options)}</ul></li>`:`<li>${this.conditionText(n,options)}</li>`).join('')
  }
  lightText(z,level,kelvin){
    const en=this.language==='en'
    return (level?(en?' at ':' mit ')+esc(level)+'\u00a0%':'')+(kelvin?(level?(en?' and ':' und '):en?' at ':' mit ')+esc(kelvin)+'\u00a0K':'')
  }
  baseRule(z){
    // What a zone does without additional rules. Null: nothing starts the light by itself.
    const t=(de,en)=>this.language==='en'?en:de,own=this.studio?.data?.config?.zones?.[z.name]||{}
    if(z.schedule||!z.presence)return null
    const sensors=[z.presence,...(z.extra||[])].map(id=>this.name(id)+' '+this.stateWords(id)[0])
    const and=[]
    if(own.lux?.active)and.push(t('Es ist dunkler als in der Tageslichtregelung eingestellt','It is darker than set in the daylight control'))
    else if(z.lux)and.push(t(`Es ist dunkler als ${esc(z.threshold)} lx`,`It is darker than ${esc(z.threshold)} lx`)+` (${this.name(z.lux)})`)
    // The switch of Heating Captain replaces the own absence switch.
    if(z.heating)and.push(t('Heating Captain meldet keine Abwesenheit','Heating Captain reports no absence')+` (${this.name(z.heating)})`)
    else if(z.away)and.push(this.name(z.away)+' '+t('ist aus','is off'))
    const notes=[z.offLux?t(`Das Licht geht auch aus, wenn es heller als ${esc(z.offLux)} lx wird.`,`The light also turns off when it gets brighter than ${esc(z.offLux)} lx.`):'',
      z.alternateSwitch?t(`Ist „${this.name(z.alternateSwitch)}“ an, gilt der zweite Sensorsatz.`,`If “${this.name(z.alternateSwitch)}” is on, the second sensor set applies.`):'',
      z.mode?t('Der Hausmodus kann das ändern, zum Beispiel „Nacht“ oder „Abwesend“.','The home mode can change this, for example “Nacht” (night) or “Abwesend” (away).'):''].filter(Boolean)
    let light=t('Licht geht an','The light turns on')
    if(z.adaptive)light+=t(', Helligkeit und Lichtfarbe nach Tagesprofil',', brightness and colour follow the daily profile')
    else light+=this.lightText(z,z.level)
    if(z.night)light+=t(`, von 22 bis 6 Uhr mit ${esc(z.low)}\u00a0%`,`, at ${esc(z.low)}\u00a0% from 10 pm to 6 am`)
    if(z.targetLux&&!own.lux?.active)light+=t(`. Danach regelt es auf ${esc(z.targetLux)} lx`,`. Then it is kept at ${esc(z.targetLux)} lx`)
    if(z.onDelay)light+=t(`, aber erst nach ${this.span(z.onDelay)}`,`, but only after ${this.span(z.onDelay)}`)
    const off=own.presence?.active?t('Licht geht aus, wenn die erweiterte Anwesenheit den Raum als leer meldet','The light turns off when the advanced presence reports the room as empty')
      :z.delay?t(`Licht geht ${this.span(z.delay)} später aus`,`The light turns off ${this.span(z.delay)} later`):t('Licht geht sofort aus','The light turns off at once')
    return {all:!!z.requireAll&&sensors.length>1,when:sensors,and,then:light,off,notes}
  }
  ruleWords(r,z,now=true){
    const t=(de,en)=>this.language==='en'?en:de,options={now,optional:r.action==='block'?z.trialOptional||'':''}
    const days=t(['Mo','Di','Mi','Do','Fr','Sa','So'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),blocks=[]
    const li=text=>`<li>${text}</li>`,event=r.event
    if(event){
      const names={fab3d:'3D Captain',shutter_captain:'Shutter Captain',heating_captain:'Heating Captain'},area=this.h.areas?.[event.area]?.name
      blocks.push(li({scene:()=>t('Szene wird gestartet: ','Scene is started: ')+(event.entity?this.name(event.entity):'…'),
        preset:()=>t('Lichtszene wird gestartet: ','Light scene is started: ')+(event.preset?esc(event.zone+' · '+event.preset):'…'),
        connect:()=>t('Captain Connect meldet eine Änderung: ','Captain Connect reports a change: ')+(esc([names[event.source]||event.source,event.capability,area].filter(Boolean).join(' · '))||'…'),
        external:()=>t('Ereignis in Home Assistant: ','Event in Home Assistant: ')+(esc(event.type)||'…')+(event.key?` (${esc(event.key)} = ${esc(event.value)})`:'')}[event.kind]?.()||'…'))
    }
    if(r.when)blocks.push(li(this.conditionText(r.when,options)))
    const clock=(r.start||'00:00')!==(r.end||'00:00'),picked=[...(r.days||[])].sort((a,b)=>a-b)
    const run=picked.length>2&&picked.every((d,i)=>!i||d===picked[i-1]+1)
    const day=run?days[picked[0]]+t(' bis ',' to ')+days[picked.at(-1)]:picked.map(d=>days[d]).join(', ')
    if(clock||picked.length&&picked.length<7)blocks.push(li([picked.length&&picked.length<7?day:'',clock?t(`${r.start} bis ${r.end} Uhr`,`${r.start} to ${r.end}`):''].filter(Boolean).join(', ')))
    const nodes=r.conditions||[]
    if(nodes.length)blocks.push(nodes.length>1&&r.join==='any'?`<li>${t('Mindestens eins davon:','At least one of these:')}<ul>${this.conditionList(nodes,options)}</ul></li>`:this.conditionList(nodes,options))
    if(!blocks.length)blocks.push(li(t('Immer','Always')))
    const at=z.schedule?'':t(' bei Bewegung',' on motion'),after=z.schedule?t(`. Nach dem Ende der Regel geht es ${z.delay?this.span(z.delay)+' später':'sofort'} aus`,`. It turns off ${z.delay?this.span(z.delay)+' after':'when'} the rule ends`):''
    const base=z.schedule?t('den Werten der Zone','the values of the zone'):t('den Werten der Grundregel','the values of the basic rule')
    const [then,hint]={
      block:[t('Licht geht nicht automatisch an','The light does not turn on automatically'),z.schedule?t('Hat Light Captain es vorher eingeschaltet, geht es nach der Nachlaufzeit aus.','If Light Captain turned it on before, it turns off after the off delay.'):t('Licht, das schon an ist, bleibt an, bis niemand mehr da ist.','A light that is already on stays on until nobody is there.')],
      release:[t('Licht geht aus und bleibt aus','The light turns off and stays off'),t('Das gilt nur für Licht, das Light Captain eingeschaltet hat.','Only for lights that Light Captain turned on.')],
      allow:[t(`Licht geht${at} mit ${base} an`,`The light turns on${at} with ${base}`)+after,t('Regeln weiter unten zählen dann nicht.','Rules further down do not count then.')],
      level:[t(`Licht geht${at}${this.lightText(z,r.level,r.kelvin)} an`,`The light turns on${at}${this.lightText(z,r.level,r.kelvin)}`)+after,!z.schedule&&z.lux?t('Aber nur, wenn es dunkel genug ist, wie in der Grundregel.','But only if it is dark enough, as in the basic rule.'):''],
      brightness:[t(`Helligkeit wird ${esc(r.level)} %`,`Brightness becomes ${esc(r.level)} %`),t('Diese Regel schaltet das Licht nicht ein.','This rule does not turn the light on.')],
      temperature:[t(`Lichtfarbe wird ${esc(r.kelvin)} K`,`Light colour becomes ${esc(r.kelvin)} K`),t('Diese Regel schaltet das Licht nicht ein.','This rule does not turn the light on.')]
    }[r.action]||['…','']
    const extra=[],time=r.timing
    if(time){
      if(time.wait)extra.push(t(`Wirkt erst nach ${this.span(time.wait)}`,`Takes effect after ${this.span(time.wait)}`))
      if(time.duration)extra.push(time.cycles>1?t(`${time.cycles} Mal für ${this.span(time.duration)}, mit ${this.span(time.gap)} Pause`,`${time.cycles} times for ${this.span(time.duration)}, with a gap of ${this.span(time.gap)}`):t(`Gilt für ${this.span(time.duration)}`,`Lasts ${this.span(time.duration)}`))
    }
    if(r.targets?.length)extra.push(t('Gilt auch für: ','Also applies to: ')+r.targets.map(esc).join(', '))
    const row=(label,body)=>`<div><dt>${label}</dt><dd>${body}</dd></div>`
    return `<dl class="plainRule">${row(t('Wenn','When'),`<ul>${blocks[0]}</ul>`)}
      ${blocks.length>1?row(t('Und wenn','And when'),`<ul>${blocks.slice(1).join('')}</ul>`):''}
      ${r.except?.length?row(t('Außer wenn','Except when'),`<ul>${this.conditionList(r.except,options)}</ul>`):''}
      ${row(t('Dann','Then'),`<strong>${then}</strong>${[hint,...extra].filter(Boolean).map(x=>`<small>${x}</small>`).join('')}`)}</dl>`
  }
  baseWords(z){
    const t=(de,en)=>this.language==='en'?en:de,b=this.baseRule(z),row=(label,body)=>`<div><dt>${label}</dt><dd>${body}</dd></div>`
    const special=z.residents?.length||z.guideSensors?.length
    if(!b)return `<p>${z.schedule?t('Diese Zone hat keinen Bewegungsmelder. Nur die Regeln darunter schalten das Licht.','This zone has no motion sensor. Only the rules below switch the light.'):
      special?t('Diese Zone schaltet nur bei Heimkehr oder als Orientierungslicht.','This zone only switches on arrival or as a path light.'):t('Hier schaltet nichts von selbst. Wähle dafür in der Zone einen Bewegungsmelder.','Nothing switches here by itself. Choose a motion sensor in the zone for that.')}</p>`
    return `<dl class="plainRule">${row(t('Wenn','When'),`<ul>${b.when.length>1?`<li>${b.all?t('Alles davon:','All of these:'):t('Mindestens eins davon:','At least one of these:')}<ul>${b.when.map(x=>`<li>${x}</li>`).join('')}</ul></li>`:`<li>${b.when[0]}</li>`}</ul>`)}
      ${b.and.length?row(t('Und wenn','And when'),`<ul>${b.and.map(x=>`<li>${x}</li>`).join('')}</ul>`):''}
      ${row(t('Dann','Then'),`<strong>${b.then}</strong>`)}
      ${row(t('Danach','Afterwards'),`${t('Wenn niemand mehr da ist: ','When nobody is there any more: ')}${b.off}`+b.notes.map(x=>`<small>${x}</small>`).join(''))}</dl>`
  }
  ruleOverview(z,d={},status=''){
    // The basic rule of the zone and its additional rules, in the order in which they win.
    const t=(de,en)=>this.language==='en'?en:de,rules=[...(z.rules||[])].sort((a,b)=>b.priority-a.priority)
    const acting=name=>(z.auto||z.trial)&&['Regel','Zeitprogramm'].includes(d.priority)&&(' · '+status+' · ').includes(' · '+name+' · ')
    return `<h3>${t('Grundregel','Basic rule')}</h3>${this.baseWords(z)}
      ${rules.length?`<h3>${t('Eigene Regeln','Additional rules')}</h3><small>${z.schedule?t('Passen mehrere, gewinnt die obere.','If several match, the upper one wins.'):t('Sie gehen der Grundregel vor. Passen mehrere, gewinnt die obere.','They come before the basic rule. If several match, the upper one wins.')}</small>`:''}
      ${rules.map(r=>`<div class="ruleline${r.disabled?' inactive':''}"><b>${esc(r.name)}</b>${r.disabled?`<span class="pill">${t('Ausgeschaltet','Turned off')}</span>`:acting(r.name)?`<span class="pill on">${t('Wirkt gerade','In effect now')}</span>`:''}${this.ruleWords(r,z)}</div>`).join('')||`<p>${t('Keine weiteren Regeln.','No additional rules.')}</p>`}`
  }
  ruleActions(){
    return this.language==='en'?{block:'Do not turn the light on',release:'Turn the light off',allow:'Turn the light on as usual',level:'Turn the light on with these values',brightness:'Only change the brightness',temperature:'Only change the light colour'}:
      {block:'Licht nicht einschalten',release:'Licht ausschalten',allow:'Licht wie gewohnt einschalten',level:'Licht mit diesen Werten einschalten',brightness:'Nur die Helligkeit ändern',temperature:'Nur die Lichtfarbe ändern'}
  }
  ruleReport(form,rules,result){
    const target=form.querySelector('#ruleReport'),en=this.language==='en'
    if(!target||!result)return
    const labels=en?{waiting:'Delay',gap:'Gap',finished:'Finished',event:'Waiting for event',match:'Matches',day:'Other weekday',time:'Outside window',trigger:'Trigger inactive',conditions:'Conditions not met',except:'Exception applies',missing:'Missing data',disabled:'Disabled'}:
      {waiting:'Verzögerung',gap:'Pause',finished:'Abgeschlossen',event:'Wartet auf Ereignis',match:'Trifft zu',day:'Anderer Wochentag',time:'Außerhalb des Zeitfensters',trigger:'Auslöser inaktiv',conditions:'Bedingungen nicht erfüllt',except:'Ausnahme greift',missing:'Daten fehlen',disabled:'Deaktiviert'}
    const fields=en?{power:'Switching',brightness:'Brightness',temperature:'Temperature'}:{power:'Schalten',brightness:'Helligkeit',temperature:'Farbtemperatur'}
    const name=i=>`${i+1} · ${esc(rules[i]?.name??result.incoming?.[i-rules.length])}`
    target.innerHTML=`${result.statuses.map((status,i)=>`<p class="ruleState"><b>${name(i)}</b> <span class="${status==='match'?'hit':''}">${esc(labels[status])}</span></p>`).join('')}
      <h3>${en?'Overlaps':'Überschneidungen'} · ${Number(result.total)}</h3>
      ${result.total?`<small>${en?'Weekly windows for the same action channel. Only current matches include live conditions.':'Wochenfenster für denselben Lichtwert oder Schaltvorgang. Nur die aktuelle Prüfung berücksichtigt Sensorwerte.'}</small>`:''}
      ${result.conflicts.map(c=>`<div class="sequence"><strong>${c.active?(en?'Both match':'Beide treffen zu'):(en?'Possible':'Möglich')} · ${esc(fields[c.field])}</strong>
        <p>${name(c.first)} / ${name(c.second)}</p><small>${c.tie?(en?'Tie · earlier entry':'Gleichstand · frühere Regel'):(en?'Higher priority':'Höhere Priorität')} · ${name(c.preferred)}</small></div>`).join('')}
      ${result.total>result.conflicts.length?`<small>${en?'Showing the first 60 pairs.':'Die ersten 60 Paare werden angezeigt.'}</small>`:''}`
    target.insertAdjacentHTML('beforeend', (result.progress||[]).map(p=>`<p class="sequence">${this.progressText(p)}</p>`).join('')+
      (result.targets||[]).map(z=>`<div class="sequence targetResult"><strong>${esc(z.name)}</strong>
        ${z.active?`<p>${esc(z.reason)} · ${z.level?z.level+' %':en?'No start':'Kein Start'} · ${z.total} ${z.total===1?(en?'overlap':'Überschneidung'):(en?'overlaps':'Überschneidungen')}</p>
          ${(z.warnings||[]).map(w=>`<p class="targetWarning">${esc(w)}</p>`).join('')}
          ${z.conflicts.map(c=>`<p>${esc(c.first)} / ${esc(c.second)}<br><small>${c.active?(en?'Both match':'Beide treffen zu'):(en?'Possible':'Möglich')} · ${en?'Priority':'Vorrang'} · ${esc(c.preferred)}</small></p>`).join('')}`:
          `<p>${en?'Inactive · check operating modes':'Inaktiv · Betriebsarten prüfen'}</p>`}</div>`).join(''))
  }
  confirmRuleTargets(zone){
    const en=this.language==='en',zones=this.data.zones
    const names=new Set([zone.name])
    for(const rule of zone.rules){
      if(rule.disabled)continue
      for(const name of rule.targets||[])if(zones.some(z=>z.name===name&&z.auto))names.add(name)
    }
    const inbound=zones.filter(z=>z.auto&&z.rules?.some(r=>!r.disabled&&r.targets?.includes(zone.name)))
    const note=inbound.length?'\n'+(en?'Incoming rules from ':'Eingehende Regeln aus ')+inbound.map(z=>z.name).join(', '):''
    return confirm((en?'Apply to active zones? Real lights can switch.':'Auf aktive Zonen anwenden? Reale Leuchten können schalten.')+'\n'+[...names].join(', ')+note)
  }
  ruleWorkspace(i){
    const z=this.data.zones[i],en=this.language==='en',section=this.root.querySelector('section')
    this.editing=true
    section.innerHTML=`<form class="ruleWorkspace">
      <article class="builderHeading"><div><h2>${esc(z.name)}</h2><small>${z.trial?'Simulation':z.auto?(en?'Automatic':'Automatik'):(en?'Manual':'Manuell')} · ${z.schedule?(en?'Schedule':'Zeitprogramm'):(en?'Zone inputs':'Zonenauslöser')} · ${en?'Start delay':'Einschaltverzögerung'} ${z.onDelay||0} s</small></div>
      <div><button type="button" id="cancelBuilder">${en?'Cancel':'Abbrechen'}</button>
      <button class="active" type="submit">${en?'Save rules':'Regeln speichern'}</button></div></article>
      <div class="builderBody"><article><details class="baseRule" open><summary>${en?'Basic rule of this zone':'Grundregel dieser Zone'}</summary>${this.baseWords(z)}<small>${en?'You change it under “Edit basic rule and zone”.':'Du änderst sie unter „Grundregel und Zone bearbeiten“.'}</small></details>
      <div class="builderHeading"><h2>${en?'Additional rules':'Eigene Regeln'}</h2><div><button type="button" id="addRule">${en?'＋ Rule':'＋ Regel'}</button></div></div>
      <p>${en?'If several rules match, the one with the higher priority wins. With the same priority, the upper one wins.':'Passen mehrere Regeln, gewinnt die mit der höheren Priorität. Bei gleicher Priorität gewinnt die obere.'}</p>
      <datalist id="entities">${Object.keys(this.h.states).map(id=>`<option value="${esc(id)}">${this.name(id)}</option>`).join('')}</datalist>
      <div id="rules"></div></article>
      <article class="testBench"><h2>${en?'Test draft':'Entwurf prüfen'}</h2>
      <p>${en?'Preview a new start with current readings or test values. No commands.':'Simuliert einen Start mit Sensor- oder Testwerten. Kein Speichern oder Schalten.'}</p>
      <div class="times"><label>${en?'Weekday':'Wochentag'}<select id="testDay"><option value="">${en?'Today':'Heute'}</option>
        ${(en?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Mo','Di','Mi','Do','Fr','Sa','So']).map((d,j)=>`<option value="${j}">${d}</option>`).join('')}</select></label>
        <label>${en?'Time':'Uhrzeit'}<input type="time" id="testClock"></label></div>
      <details id="assumptions"><summary>${en?'Test values':'Testwerte'}</summary>
        <small>${en?'Leave blank for the current state. Only the test uses these values, even when this section is closed.':'Leer übernimmt den aktuellen Zustand. Die Werte gelten nur für den Test, auch bei geschlossenem Abschnitt.'}</small>
        <div></div><button type="button">${en?'Reset test values':'Testwerte zurücksetzen'}</button></details>
      <button id="checkDraft" type="button">${en?'Run test':'Test starten'}</button>
      <p id="decision" aria-live="polite"></p><div id="ruleReport"></div>
      <p role="status"></p></article></div></form>`
    const form=section.querySelector('form'),read=this.ruleEditor(form,z)
    const draft=()=>({...z,rules:read()})
    this.ruleTest(form,draft)
    form.querySelector('#cancelBuilder').onclick=()=>{this.editing=false;this.load()}
    form.onsubmit=async e=>{
      e.preventDefault()
      const next=draft()
      if(z.auto&&!this.confirmRuleTargets(next))return
      const submit=form.querySelector('[type=submit]')
      submit.disabled=true
      try{
        const zones=this.data.zones.map((zone,n)=>n===i?next:zone)
        await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones})
        this.editing=false
        await this.load()
      }catch(err){
        submit.disabled=false
        const msg=form.querySelector('[role=status]')
        msg.textContent=err.message||String(err);msg.scrollIntoView({block:'nearest'})
      }
    }
    this.scrollTop=0
    section.scrollIntoView({block:'start'})
  }
  testValues(form,draft){
    const box=form.querySelector('#assumptions'),en=this.language==='en'
    if(!box)return ()=>({})
    const fields=box.querySelector('div')
    const values=()=>Object.fromEntries([...fields.querySelectorAll('input')].filter(el=>el.value.trim())
      .map(el=>[el.dataset.source,el.value.trim()]))
    const sources=()=>{
      const zone=draft(),ids=new Set([zone.presence,...(zone.extra||[]),zone.lux,zone.mode].filter(Boolean))
      const add=leaf=>{
        if(leaf.conditions)leaf.conditions.forEach(add)
        else if(leaf.entity&&!leaf.attr)ids.add(leaf.entity)
      }
      for(const rule of zone.rules){
        if(rule.when)add(rule.when)
        rule.conditions.forEach(add)
        rule.except?.forEach(add)
      }
      return ids
    }
    const update=()=>{
      const ids=sources(),previous=values()
      fields.innerHTML=[...ids].map(id=>{
        const s=this.h.states[id]
        const choices=s?.attributes?.options||(['on','off'].includes(s?.state)?['on','off']:[])
        return `<label><span>${this.name(id)} <small>${esc(s?.attributes?.unit_of_measurement||'')}</small></span>
          <input data-source="${esc(id)}" maxlength="120" placeholder="${esc(s?.state||'–')}" value="${esc(previous[id])}" ${choices.length?'list="assume-'+esc(id)+'"':''}>
          ${Array.isArray(choices)&&choices.length?`<datalist id="assume-${esc(id)}">${choices.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`:''}</label>`
      }).join('')||`<p>${en?'Select an input first.':'Zuerst eine Quelle auswählen.'}</p>`
    }
    box.ontoggle=()=>{if(box.open)update()}
    const rules=form.querySelector('#rules')
    rules.addEventListener('change',()=>{if(box.open)update()})
    rules.addEventListener('input',e=>{if(box.open&&e.target===rules)update()})
    box.querySelector('button').onclick=()=>{
      fields.querySelectorAll('input').forEach(el=>{el.value=''})
      box.dispatchEvent(new Event('input',{bubbles:true}))
    }
    return ()=>{
      const ids=sources()
      return Object.fromEntries(Object.entries(values()).filter(([k])=>ids.has(k)))
    }
  }
  ruleTest(form,draft){
    const testValues=this.testValues(form,draft)
    const rules=form.querySelector('#rules')
    const trial=document.createElement('div')
    trial.className='testEvents'
    const english=this.language==='en'
    trial.innerHTML=`<label>${english?'Assume event':'Ereignis annehmen'}<select id="testSignal"></select></label>
      <label>${english?'Elapsed (s)':'Vergangen (s)'}<input type="number" id="testElapsed" min="0" max="86400" value="0"></label>`
    form.querySelector('#checkDraft').parentElement.before(trial)
    if(form.classList.contains('ruleWorkspace'))form.querySelector('#checkDraft').before(trial)
    const signal=trial.querySelector('#testSignal'),elapsed=trial.querySelector('#testElapsed')
    const sync=()=>{
      const rows=[...rules.children],prev=signal.selectedOptions[0]?.ruleRow
      signal.replaceChildren(new Option(english?'No event':'Kein Ereignis',''))
      rows.forEach((row,i)=>{
        if(!row.querySelector('.when').signal||!row.querySelector('.enabled').checked)return
        const opt=new Option((i+1)+' · '+row.querySelector('.title').value,String(i))
        opt.ruleRow=row;signal.add(opt)
        if(row===prev)opt.selected=true
      })
      signal.parentElement.hidden=signal.length===1
      trial.hidden=!rows.some(row=>row.querySelector('.timed').checked)
      if(trial.hidden)elapsed.value='0'
    }
    rules.addEventListener('change',sync)
    rules.addEventListener('input',e=>{if(e.target===rules)sync()})
    sync()
    const target=form.querySelector('#decision'),report=form.querySelector('#ruleReport')
    let request=0
    const invalidate=()=>{
      request++
      target.textContent=''
      report.replaceChildren()
    }
    form.addEventListener('input',invalidate)
    form.addEventListener('change',invalidate)
    form.querySelector('#checkDraft').onclick=async()=>{
      if(!form.reportValidity())return
      invalidate()
      const id=request
      const time=form.querySelector('#testClock').value,day=form.querySelector('#testDay').value
      const event=form.querySelector('#comfortTest')?.value
      const source=form.querySelector('#arrivalSource')?.value
      try{
        const zone=draft(),assume=testValues()
        const result=await this.h.callWS({type:'light_captain/preview',zone,
          ...(Object.keys(assume).length?{assume}:{}),
          ...(signal.value!==''?{test_event:+signal.value}:{}),...(+elapsed.value?{elapsed:+elapsed.value}:{}),
          ...(event?{comfort_event:event}:{}),
          ...(event==='arrival'&&source?{arrival_source:source}:{}),
          ...(time?{time}:{}),...(day!==''?{weekday:Number(day)}:{})})
        if(id!==request||!form.isConnected)return
        target.textContent=[result.assumed?'Test'+' · '+Object.entries(assume).map(([id,value])=>(this.h.states[id]?.attributes?.friendly_name||id)+' '+value+(this.h.states[id]?.attributes?.unit_of_measurement?' '+this.h.states[id].attributes.unit_of_measurement:'')).join(', '):'',result.time.slice(0,16).replace('T',' '),this.decisionText(result.priority,result.priority),this.decisionText(result.reason,result.priority),result.duration?result.duration+' s':'',
          result.level?result.level+' %':this.language==='en'?'No start':'Kein Start',result.kelvin?result.kelvin+' K':'',...result.issues,...this.decisionLines(result)].filter(Boolean).join(' · ')
        this.ruleReport(form,zone.rules,result.rules)
      }catch(err){if(id===request)target.textContent=err.message||String(err)}
    }
  }
  eventEditor(box,kind,config,partnerData){
    const t=(de,en)=>this.language==='en'?en:de
    const item=config?.kind===kind?config:{}
    const q=s=>box.querySelector('.'+s),v=s=>q(s).value.trim()
    const field=(k,label,required=true)=>`<label>${label}<input class="${k}" value="${esc(item[k])}" ${required?'required':''} maxlength="120"></label>`
    const choices=(k,label,items,selected=item[k])=>{
      const all=[...items]
      if(selected&&!all.some(([key])=>key===selected))all.push([selected,selected+' · '+t('nicht verfügbar','unavailable')])
      return `<label>${label}<select class="${k}" required><option value="">${t('Auswählen','Select')}</option>
        ${all.map(([id,n])=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`
    }
    const grid=document.createElement('div')
    grid.className='eventFields'
    box.append(grid)
    if(kind==='scene'){
      const ids=Object.keys(this.h.states).filter(id=>id.startsWith('scene.')).sort()
      grid.innerHTML=choices('entity',t('HA-Szene','HA scene'),ids.map(id=>[id,(this.h.states[id].attributes?.friendly_name||id)+' · '+id]))
      box.signal=()=>({kind,entity:v('entity')})
    }else if(kind==='preset'){
      const scenes=this.data.zones.flatMap(zone=>(zone.presets||[]).map(p=>({zone:zone.name,preset:p.name})))
      const index=scenes.findIndex(s=>s.zone===item.zone&&s.preset===item.preset)
      grid.innerHTML=choices('preset',t('Lichtszene','Light scene'),scenes.map((s,i)=>[String(i),s.zone+' · '+s.preset]),index<0?'':String(index))+
        `<small>${t('Reagiert auf eine erfolgreiche Szene, auch in einer Folge. Die Szenenpause der Quellzone gilt weiterhin.','Runs after a successful scene or sequence step. The scene hold in the source zone still applies.')}</small>`
      box.signal=()=>({kind,...scenes[v('preset')]})
    }else if(kind==='external'){
      grid.innerHTML=field('type',t('HA-Ereignistyp','HA event type'))+field('key',t('Datenfeld (optional)','Data key (optional)'),false)+
        field('value',t('Erwarteter Wert','Expected value'),false)+`<small>${t('Ohne Filter zählt jedes Ereignis dieses Typs. Nur vertrauenswürdige Quellen verwenden.','Without a filter, every event of this type matches. Use trusted sources only.')}</small>`
      const sync=()=>{q('key').required=!!v('value');q('value').required=!!v('key')}
      grid.oninput=sync;sync()
      box.signal=()=>({kind,type:v('type'),...(v('key')?{key:v('key'),value:v('value')}:{})})
    }else{
      const sources=[...new Set([...Object.keys(CAPTAINS),...(this.data.captains||[])])].filter(s=>s!=='light_captain')
      const areas=Object.values(this.h.areas||{})
      grid.innerHTML=choices('source',t('Partner','Partner'),sources.map(s=>[s,captainName(s)]))+
        field('capability',t('Geänderte Fähigkeit','Changed capability'))+
        choices('area',t('Bereich','Area'),areas.map(a=>[a.area_id,a.name]))+
        `<small>${t('Benötigt eine passende Connect-3.0-Meldung des Partners.','Requires a matching Connect 3.0 update from the partner.')}</small>`
      q('area').required=false
      q('area').options[0].textContent=t('Alle Bereiche','All areas')
      const options=document.createElement('datalist')
      this.ruleLookup=(this.ruleLookup||0)+1
      options.id='caps-'+this.ruleLookup
      q('capability').setAttribute('list',options.id)
      grid.append(options)
      const hint=document.createElement('small')
      grid.append(hint)
      const lookup=async()=>{
        const source=v('source')
        options.replaceChildren()
        hint.textContent=''
        if(!source)return
        try{
          const data=await partnerData()
          if(!grid.isConnected||source!==v('source'))return
          const caps=data.find(x=>x.plugin_id===source)?.capabilities||[]
          for(const cap of caps)options.append(new Option(cap,cap))
          hint.textContent=caps.length?caps.join(' · '):t('Keine Fähigkeiten gemeldet.','No capabilities reported.')
        }catch{if(grid.isConnected&&source===v('source'))hint.textContent=t('Partnerdaten nicht verfügbar.','Partner data unavailable.')}
      }
      q('source').onchange=()=>{q('capability').value='';lookup()}
      if(item.source)lookup()
      box.signal=()=>({kind,source:v('source'),capability:v('capability'),...(v('area')?{area:v('area')}:{})})
    }
  }
  ruleOptions(row,r,z){
    const t=(de,en)=>this.language==='en'?en:de
    const q=s=>row.querySelector('.'+s)
    const timing=r.timing||{}
    const selected=new Set(r.targets||[])
    const choices=this.data.zones.filter(zone=>zone.name!==z.name)
    const value=(k,label,min,max,base)=>`<label>${label}<input type="number" class="${k}" min="${min}" max="${max}" required value="${timing[k]??base}"></label>`
    const opts=q('ruleOptions')
    opts.innerHTML=`<label class="timedLabel"><input class="timed" type="checkbox" ${r.timing?'checked':''}>${t('Verzögerung und Wiederholungen','Delay and repeats')}</label>
      <div class="timingFields">
        ${value('wait',t('Verzögerung (s)','Delay (s)'),0,3600,0)}
        ${value('duration',t('Wirkdauer (s)','Duration (s)'),0,86400,60)}
        ${value('cycles',t('Durchläufe','Cycles'),1,12,1)}
        ${value('gap',t('Pause (s)','Gap (s)'),1,86400,10)}
        <small class="timingSummary"></small><div class="phaseBar"></div>
        <small class="phaseGuide"></small>
        <small>${t('Ein Zeitfenster gibt die Regel frei. Pausen erzwingen kein Ausschalten. Ein neues Ereignis startet den Ablauf erneut.','Each window enables the rule. Gaps do not force lights off. A new event restarts the sequence.')}</small>
      </div>
      <details class="linkedZones" ${choices.length||selected.size?'':'hidden'}><summary></summary>
        <small>${t('Jede Zielzone prüft ihre eigenen Freigaben. Beide Zonen müssen in Automatik oder beide in Simulation sein.','Each target checks its own permissions. Both zones must use automatic mode or both simulation.')}</small>
        <input type="search" class="findTarget" aria-label="${t('Zielzone suchen','Find target')}" placeholder="${t('Zielzone suchen','Find target')}">
        <div class="targetList"></div></details>`
    const list=q('targetList')
    const summary=()=>{q('linkedZones').querySelector('summary').textContent=t('Weitere Zielzonen','Additional zones')+' · '+selected.size}
    const paint=()=>{
      const term=q('findTarget').value.trim().toLowerCase()
      list.replaceChildren()
      const filtered=choices.filter(zone=>zone.name.toLowerCase().includes(term)).sort((a,b)=>Number(selected.has(b.name))-Number(selected.has(a.name)))
      for(const zone of filtered){
        const label=document.createElement('label'),check=document.createElement('input')
        check.type='checkbox'
        check.checked=selected.has(zone.name)
        check.value=zone.name
        check.onchange=()=>{check.checked?selected.add(zone.name):selected.delete(zone.name);summary()}
        label.append(check,zone.name+' · '+(zone.trial?'Simulation':zone.auto?t('Automatik','Automatic'):t('Manuell','Manual')))
        list.append(label)
      }
    }
    q('findTarget').oninput=paint
    q('findTarget').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
    q('linkedZones').ontoggle=()=>{if(q('linkedZones').open)paint()}
    summary()
    const read=()=>Object.fromEntries(['wait','duration','cycles','gap'].map(k=>[k,+q(k).value]))
    const sync=()=>{
      const event=!!q('when').signal
      const enabled=q('timed')
      enabled.disabled=event
      if(event)enabled.checked=true
      const show=enabled.checked
      const {wait,duration,cycles,gap}=read()
      q('timingFields').hidden=!show
      for(const input of q('timingFields').querySelectorAll('input'))input.disabled=!show
      q('duration').min=event||cycles>1?1:0
      q('gap').disabled=!show||cycles===1
      const seconds=wait+duration*cycles+gap*(cycles-1)
      q('cycles').setCustomValidity(seconds>86400?t('Höchstens 24 Stunden','Up to 24 hours'):'')
      q('timingSummary').textContent=duration?`${wait} s → ${cycles} × ${duration} s · ${t('Gesamt','Total')} ${seconds} s`:
        t('0 s gilt, solange die Bedingungen erfüllt sind.','0 s lasts until conditions no longer match.')
      const bar=q('phaseBar')
      const spec=[show,wait,duration,cycles,gap,q('enabled').checked,event].join('|')
      if(bar.dataset.spec===spec)return
      bar.dataset.spec=spec
      bar.replaceChildren()
      q('phaseGuide').textContent=''
      if(!show||!duration||cycles<1||cycles>12||!Number.isInteger(cycles)||seconds>86400)return
      let offset=0
      const part=(type,length,label)=>{
        if(!length)return
        const start=offset,segment=document.createElement('button')
        offset+=length
        segment.type='button'
        segment.className=type
        segment.style.flexGrow=length
        segment.title=label+' · '+start+' – '+offset+' s'
        segment.setAttribute('aria-label',segment.title)
        segment.textContent=type==='activePhase'?label.split(' ').pop():type==='waitPhase'?'…':'Ⅱ'
        segment.onclick=()=>{
          const form=row.closest('form'),signal=form.querySelector('#testSignal'),elapsed=form.querySelector('#testElapsed')
          if(!q('enabled').checked)return
          signal.value=event?String([...row.parentElement.children].indexOf(row)):''
          elapsed.value=start
          elapsed.dispatchEvent(new Event('input',{bubbles:true}))
          form.querySelector('#checkDraft').click()
          form.querySelector('#decision').scrollIntoView({block:'nearest'})
        }
        segment.disabled=!q('enabled').checked
        bar.append(segment)
      }
      part('waitPhase',wait,t('Verzögerung','Delay'))
      for(let cycle=1;cycle<=cycles;cycle++){
        if(cycle>1)part('gapPhase',gap,t('Pause','Gap'))
        part('activePhase',duration,t('Durchlauf ','Cycle ')+cycle)
      }
      q('phaseGuide').textContent=q('enabled').checked?t('Abschnitt antippen, um den Beginn zu testen.','Select a segment to test its start.'):t('Regel im Entwurf aktivieren, um zu testen.','Enable the draft rule to test it.')
    }
    opts.oninput=sync
    return {sync,read:()=>({...(q('timed').checked?{timing:read()}:{}),...(selected.size?{targets:[...selected]}:{})})}
  }
  progressText(p,live=false){
    const terms=this.language==='en'?{waiting:'Delay',gap:'Gap',match:'Active'}:{waiting:'Verzögerung',gap:'Pause',match:'Aktiv'}
    const remaining=live?`<b data-remaining="${this.receivedAt+p.remaining*1000}">${p.remaining} s</b>`:`${p.remaining} s`
    return `${esc(p.name)} · ${terms[p.phase]} · ${p.cycle}/${p.cycles}${p.remaining==null?'':' · '+remaining}`
  }
  ruleEditor(form,z){
    const en=this.language==='en',t=(de,english)=>en?english:de
    let partners
    const partnerData=()=>partners??=this.h.callWS({type:'light_captain/connect_v3',diagnostics:true})
      .catch(error=>{partners=null;throw error})
    const list=form.querySelector('#rules'),bar=form.querySelector('#addRule')
    const foldAll=document.createElement('button')
    foldAll.type='button'
    foldAll.className='foldAll'
    foldAll.textContent=t('Alle einklappen','Collapse all')
    const syncFold=()=>{
      foldAll.textContent=list.querySelector('.flowSteps:not([hidden])')?t('Alle einklappen','Collapse all'):t('Alle öffnen','Expand all')
    }
    foldAll.onclick=()=>{
      const rows=[...list.children],folded=rows.some(row=>!row.querySelector('.flowSteps').hidden)
      rows.forEach(row=>row.fold(folded))
      syncFold()
    }
    list.before(foldAll)
    let serial=0
    const select=(items,value)=>items.map(([id,text])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(text)}</option>`).join('')
    const join=[['all',t('Alles muss zutreffen','Everything must apply')],['any',t('Eins davon genügt','One of them is enough')]]
    const days=en?['Mo','Tu','We','Th','Fr','Sa','Su']:['Mo','Di','Mi','Do','Fr','Sa','So']
    const actions=Object.entries(this.ruleActions())
    const button=(cls,label,title=label)=>`<button class="${cls}" type="button" aria-label="${title}" title="${title}">${label}</button>`
    const examples=[
      [t('Arbeitstage','Working days'),{start:'08:00',end:'18:00',days:[0,1,2,3,4],action:'allow'}],
      [t('Nachtlicht','Night light'),{start:'22:00',end:'06:00',action:'level',level:12,kelvin:2200}],
      [t('Abend ab Sonnenuntergang','After sunset'),{kind:'sun',action:'temperature',kelvin:2700}],
      [t('Bewegung','Motion'),{kind:'motion',action:'allow'}],
      [t('Dimmen bei wenig Licht','Dim in low light'),{kind:'lux',action:'brightness',level:35}]
    ]
    const changed=()=>list.dispatchEvent(new Event('input',{bubbles:true}))
    const removeNode=node=>{
      const rule=node.closest('.flowRule')
      let box=node.parentElement
      node.remove()
      while(!box.childElementCount&&box.parentElement.classList.contains('logicGroup')){
        const group=box.parentElement
        box=group.parentElement
        group.remove()
      }
      rule.dispatchEvent(new Event('input'))
      changed()
    }
    const mark=()=>{
      const rows=[...list.children]
      syncFold()
      foldAll.hidden=rows.length<2
      rows.forEach((row,i)=>{
        row.querySelector('legend').textContent=t('Regel ','Rule ')+(i+1)
        row.querySelector('.earlier').disabled=i===0
        row.querySelector('.later').disabled=i===rows.length-1
        row.querySelector('.cloneRule').disabled=rows.length>=50
      })
      bar.disabled=rows.length>=50
      form.querySelector('#ruleExample').disabled=bar.disabled
      changed()
    }
    const addLeaf=(target,c={},trigger=false)=>{
      const row=document.createElement('div')
      row.className='condition'
      const text=t('Entität','Entity'),attr=t('Attribut (optional)','Attribute (optional)'),value=t('Wert','Value')
      const values='conditionValues'+serial++,attrs='conditionAttrs'+serial++
      row.innerHTML=`<input list="entities" class="entity" placeholder="${text}" aria-label="${text}" required value="${esc(c.entity)}">
        <input class="attr" list="${attrs}" placeholder="${attr}" aria-label="${attr}" value="${esc(c.attr)}" pattern="[a-z0-9_]*">
        <select class="op" aria-label="${t('Vergleich','Compare')}">${select([['=',t('ist','is')],['!=',t('ist nicht','is not')],['<',t('unter','below')],['>',t('über','above')],['<=',t('höchstens','at most')],['>=',t('mindestens','at least')]],c.op)}</select>
        <input class="expected" list="${values}" placeholder="${value}" aria-label="${value}" maxlength="120" ${c.value===''?'':'required'} value="${esc(c.value)}">
        <select class="expectedPick" aria-label="${value}" hidden></select>
        ${trigger?'':button('dropNode','×',t('Bedingung löschen','Remove condition'))}
        <datalist id="${values}"></datalist><datalist id="${attrs}"></datalist><small class="reading"></small>
        <button type="button" class="addAttr" ${c.attr?'hidden':''}>${t('Attribut statt Zustand prüfen','Check an attribute instead of the state')}</button>`
      const q=sel=>row.querySelector(sel)
      q('.attr').hidden=!c.attr
      q('.addAttr').onclick=()=>{q('.attr').hidden=false;q('.addAttr').hidden=true;q('.attr').focus()}
      q('.expectedPick').oninput=()=>{q('.expected').value=q('.expectedPick').value}
      const show=()=>{
        const id=q('.entity').value.trim(),key=q('.attr').value.trim(),state=this.h.states[id]
        const current=key?state?.attributes?.[key]:state?.state
        const options=state?.attributes?.options
        const choices=Array.isArray(options)&&!key?options:
          ['on','off'].includes(current)?['on','off']:['home','not_home'].includes(current)?['home','not_home']:
          ['above_horizon','below_horizon'].includes(current)?['above_horizon','below_horizon']:[current]
        const fill=(id,items,words=false)=>{q('#'+id).innerHTML=items.filter(v=>['string','number','boolean'].includes(typeof v))
          .slice(0,120).map(v=>`<option value="${esc(v)}">${words&&this.valueWord(q('.entity').value.trim(),v)!==String(v)?esc(this.valueWord(q('.entity').value.trim(),v)):''}</option>`).join('')}
        fill(values,choices,!key)
        fill(attrs,Object.keys(state?.attributes||{}).filter(k=>['string','number','boolean'].includes(typeof state.attributes[k])))
        // Known states are chosen from a list in plain words. The stored value stays the same.
        const listed=!key&&['=','!='].includes(q('.op').value)&&choices.length>1,pick=q('.expectedPick'),chosen=q('.expected').value
        q('.expected').hidden=listed;pick.hidden=pick.disabled=!listed
        if(listed){
          const all=chosen&&!choices.includes(chosen)?[...choices,chosen]:choices
          pick.innerHTML=(chosen?'':`<option value="">${t('Auswählen','Select')}</option>`)+all.slice(0,120).map(v=>`<option value="${esc(v)}">${esc(this.valueWord(id,v))}</option>`).join('')
          pick.value=chosen
        }
        pick.required=listed&&q('.expected').required
        const friendly=state?.attributes?.friendly_name||id
        q('.reading').textContent=!id?'':!state?t('Entität nicht verfügbar','Entity unavailable'):
          friendly+' · '+t('gerade ','now ')+(current==null?'–':key?String(current).slice(0,100):this.valueWord(id,current).slice(0,100)+(this.valueWord(id,current)===String(current)?'':' ('+current+')')).replace(/^(unavailable|unknown)$/,t('nicht erreichbar','unavailable'))+
          (!key&&state.attributes?.unit_of_measurement?' '+state.attributes.unit_of_measurement:'')
        const numeric=!['=','!='].includes(q('.op').value)
        q('.expected').setCustomValidity(numeric&&(!q('.expected').value.trim()||!Number.isFinite(Number(q('.expected').value)))?t('Zahl eingeben','Enter a number'):'')
      }
      row.oninput=show
      if(!trigger)q('.dropNode').onclick=()=>removeNode(row)
      row.read=()=>({entity:q('.entity').value.trim(),attr:q('.attr').value.trim(),op:q('.op').value,value:q('.expected').value})
      target.append(row)
      show()
    }
    const readNodes=box=>[...box.children].map(node=>node.read())
    const build=(box,nodes=[],depth=0,exception=false)=>{
      const controls=document.createElement('div')
      controls.className='nodeTools'
      controls.innerHTML=button('more',exception?t('+ Ausnahme','+ Exception'):t('+ Bedingung','+ Condition'))+
        (depth<3?button('moreGroup',t('+ Gruppe','+ Group')):'')
      box.after(controls)
      const addGroup=(node={})=>{
        const nested=document.createElement('div')
        nested.className='logicGroup'
        nested.innerHTML=`<div class="nodeTools"><select aria-label="${t('Gruppe','Group')}">${select(join,node.join||'any')}</select>
          ${button('dropGroup','×',t('Gruppe entfernen','Remove group'))}</div><div class="nodes"></div>`
        box.append(nested)
        const children=nested.querySelector('.nodes')
        build(children,node.conditions||[{}],depth+1)
        nested.querySelector('button').onclick=()=>removeNode(nested)
        nested.read=()=>({join:nested.querySelector('select').value,conditions:readNodes(children)})
      }
      nodes.forEach(c=>c.conditions?addGroup(c):addLeaf(box,c))
      controls.querySelector('.more').onclick=()=>{addLeaf(box);box.dispatchEvent(new Event('input',{bubbles:true}));box.lastElementChild.querySelector('input').focus()}
      if(depth<3)controls.querySelector('.moreGroup').onclick=()=>{addGroup();box.dispatchEvent(new Event('input',{bubbles:true}))}
    }
    const kinds=[['time',t('Nur ein Zeitraum','Only a time window')],['motion',t('Bewegung','Motion')],['presence',t('Anwesenheit','Presence')],
      ['sun',t('Sonnenstand','Sun')],['lux',t('Beleuchtungsstärke','Illuminance')],['mode',t('Gebäudemodus','Building mode')],['state',t('Gerätezustand','Device state')],
      ['scene',t('HA-Szene','HA scene')],['preset',t('Light-Captain-Szene','Light Captain scene')],['connect','Captain Connect'],['external',t('HA-Ereignis','HA event')]]
    const kindOf=id=>{
      const a=this.h.states[id]?.attributes||{},domain=id.split('.')[0]
      if(domain==='sun')return 'sun'
      if(domain==='sensor'&&a.unit_of_measurement==='lx')return 'lux'
      if(domain==='binary_sensor'&&a.device_class==='motion')return 'motion'
      if(['person','device_tracker'].includes(domain)||domain==='binary_sensor'&&['presence','occupancy'].includes(a.device_class))return 'presence'
      if(['select','input_select'].includes(domain))return 'mode'
      return 'state'
    }
    const addRule=(r={},after=null)=>{
      const row=document.createElement('fieldset')
      row.className='flowRule'
      const q=s=>row.querySelector(s)
      const step=(index,title)=>`<h3><span>0${index}</span>${title}</h3>`
      row.innerHTML=`<legend></legend><div class="ruleTop">
        <label>${t('Name','Name')}<input class="title" value="${esc(r.name)}" required maxlength="80"></label>
        <label>${t('Priorität','Priority')}<input class="rank" title="${t('Die höhere Zahl gewinnt','The higher number wins')}" type="number" min="0" max="999" value="${r.priority??50}" required></label>
        <label class="enableRule"><input type="checkbox" class="enabled" ${r.disabled?'':'checked'}>${t('Aktiv','Enabled')}</label>
        <div class="nodeTools">${button('earlier','↑',t('Nach oben','Move up'))}${button('later','↓',t('Nach unten','Move down'))}
        ${button('cloneRule',t('Kopieren','Copy'))}${button('delete','×',t('Regel löschen','Delete rule'))}</div></div>
        <div class="ruleWords"></div>
        <button type="button" class="foldRule" aria-expanded="true"></button>
        <div class="flowSteps">
        <div class="flowStep">${step(1,t('Wenn','When'))}
        <div class="times"><label>${t('Das passiert oder gilt','This happens or applies')}<select class="kind">${select(kinds,r.event?.kind||r.kind||(r.when?kindOf(r.when.entity):'time'))}</select></label></div><div class="when"></div>
        <div class="times"><label>${t('Von','From')}<input class="start" type="time" required value="${esc(r.start||'00:00')}"></label>
        <label>${t('Bis','To')}<input class="end" type="time" required value="${esc(r.end||'00:00')}"></label></div>
        <div class="days">${days.map((d,i)=>`<label><input type="checkbox" value="${i}" ${r.days?.includes(i)?'checked':''}>${d}</label>`).join('')}</div>
        <small class="windowText"></small></div>
        <div class="flowStep">${step(2,t('Und wenn','And when'))}<small>${t('Zusätzliche Bedingungen. Ohne Eintrag gilt die Regel immer, wenn Schritt 1 zutrifft.','Additional conditions. Without an entry the rule applies whenever step 1 does.')}</small>
        <select class="join" aria-label="${t('Verknüpfung','Condition logic')}">${select(join,r.join)}</select><div class="conditions nodes"></div></div>
        <div class="flowStep">${step(3,t('Dann','Then'))}<div class="actionFields">
        <select class="action" aria-label="${t('Aktion','Action')}">${select(actions,r.action||'block')}</select>
        <label>${t('Helligkeit (%)','Brightness (%)')}<input class="level" type="number" required min="1" max="100" value="${r.level||60}"></label>
        <label>Kelvin<input class="kelvin" type="number" required min="0" max="10000" value="${r.kelvin??0}"></label></div>
        <small class="actionHint"></small><div class="ruleOptions"></div></div>
        <div class="flowStep">${step(4,t('Außer wenn','Except when'))}
        <small>${t('Trifft davon etwas zu, gilt diese Regel nicht.','If any of this applies, the rule does not count.')}</small>
        <div class="exceptions nodes"></div></div></div>`
      const trigger=(leaf=null)=>{
        const kind=q('.kind').value,box=q('.when')
        box.replaceChildren()
        delete box.signal
        if(['scene','preset','external','connect'].includes(kind))return this.eventEditor(box,kind,r.event,partnerData)
        if(kind==='time')return
        const initial={sun:'below_horizon',motion:'on',presence:'on',lux:'100',mode:'',state:''}
        const op=kind==='lux'?'<':'='
        addLeaf(box,leaf||{op,value:initial[kind]},true)
        if(kind==='state'){q('.when .expected').required=true;q('.when .entity').dispatchEvent(new Event('input'));return}
        const ids=Object.keys(this.h.states).filter(id=>kindOf(id)===kind).sort()
        const pick=document.createElement('select')
        pick.className='sourcePicker'
        pick.setAttribute('aria-label',t('Quelle','Source'))
        pick.innerHTML=`<option value="">${ids.length?t('Quelle auswählen','Select source'):t('Keine passende Quelle','No matching source')}</option>`+
          ids.map(id=>`<option value="${esc(id)}">${this.name(id)} · ${esc(id)}</option>`).join('')
        pick.value=leaf?.entity||''
        pick.required=true
        box.prepend(pick)
        q('.when .entity').hidden=true
        q('.when .entity').required=false
        q('.when .expected').required=true
        pick.onchange=()=>{
          q('.when .entity').value=pick.value
          if(kind==='presence')q('.when .expected').value=pick.value.startsWith('binary_sensor.')?'on':'home'
          q('.when .entity').dispatchEvent(new Event('input',{bubbles:true}))
        }
      }
      trigger(r.when)
      const options=this.ruleOptions(row,r,z)
      q('.kind').onchange=()=>trigger()
      row.fold=folded=>{
        q('.flowSteps').hidden=folded
        q('.foldRule').textContent=folded?t('Diese Regel ändern','Change this rule'):t('Einklappen','Collapse')
        q('.foldRule').setAttribute('aria-expanded',String(!folded))
      }
      q('.foldRule').onclick=()=>{row.fold(!q('.flowSteps').hidden);syncFold()}
      row.addEventListener('invalid',()=>row.fold(false),true)
      row.fold(false)
      const action=q('.action'),temp=q('.kelvin'),level=q('.level')
      // The rule as a sentence, always as it stands in the form.
      const words=()=>{q('.ruleWords').innerHTML=this.ruleWords(row.read(),z)}
      const sync=()=>{
        options.sync()
        const fixed=action.value==='level',temperature=action.value==='temperature',brightness=action.value==='brightness'
        level.parentElement.hidden=level.disabled=!fixed&&!brightness
        temp.parentElement.hidden=temp.disabled=!fixed&&!temperature
        temp.min=temperature?1000:0
        if(temperature&&+temp.value<1000)temp.value=3000
        q('.actionHint').textContent=brightness||temperature?t('Benötigt eine eigene Einschaltfreigabe.','Requires separate permission to turn on.'):
          fixed?t('0 K behält den Weißton bei.','0 K preserves the white tone.'):''
        row.classList.toggle('inactive',!q('.enabled').checked)
        const a=q('.start').value,b=q('.end').value
        words()
        q('.windowText').textContent=(row.querySelector('.days :checked')?'':t('Täglich · ','Every day · '))+
          (a===b?t('Ganztägig','All day'):a+' – '+b+(b<a?t(' am Folgetag',' next day'):''))
      }
      build(q('.conditions'),r.conditions)
      build(q('.exceptions'),r.except,0,true)
      row.onchange=sync
      row.addEventListener('input',()=>words())
      row.read=()=>{
        const v=k=>q('.'+k).value
        const except=readNodes(q('.exceptions'))
        return {...options.read(),...(q('.when').signal?{event:q('.when').signal()}:{}),name:v('title'),priority:+v('rank'),start:v('start'),end:v('end'),join:v('join'),
          days:[...row.querySelectorAll('.days input:checked')].map(n=>+n.value),action:v('action'),level:+v('level')||60,kelvin:+v('kelvin'),
          conditions:readNodes(q('.conditions')),...(q('.when .condition')?{when:q('.when .condition').read()}:{}),
          ...(except.length?{except}:{}),...(!q('.enabled').checked?{disabled:true}:{})}
      }
      sync()
      q('.earlier').onclick=()=>{row.previousElementSibling.before(row);mark();row.scrollIntoView({block:'nearest'})}
      q('.later').onclick=()=>{row.nextElementSibling.after(row);mark();row.scrollIntoView({block:'nearest'})}
      q('.cloneRule').onclick=()=>{
        const copy=addRule({...row.read(),disabled:true,name:(q('.title').value.slice(0,70)+t(' Kopie',' Copy')).trim()},row)
        mark();copy.querySelector('.title').focus()
      }
      q('.delete').onclick=()=>{if(!q('.title').value||confirm(t('Regel aus dem Entwurf entfernen?','Remove this rule from the draft?'))){row.remove();mark()}}
      if(after)after.after(row)
      else list.append(row)
      return row
    }
    const menu=document.createElement('select')
    menu.id='ruleExample'
    menu.setAttribute('aria-label',t('Regelvorlage','Rule template'))
    menu.innerHTML=`<option value="">${t('Vorlage hinzufügen','Add template')}</option>`+select(examples.map(([n],i)=>[String(i),n]),'')
    bar.after(menu)
    menu.onchange=()=>{
      if(menu.value==='')return
      const [name,r]=examples[+menu.value]
      const row=addRule({...r,name,disabled:true})
      menu.value='';mark();row.querySelector('.title').focus()
    }
    z.rules?.forEach(r=>addRule(r).fold(z.rules.length>1))
    bar.onclick=()=>{const row=addRule();mark();row.querySelector('.title').focus()}
    mark()
    return ()=>[...list.children].map(row=>row.read())
  }
  decisionLines(d,showWinners=true){
    const en=this.language==='en'
    const fields=en?{power:'Switching',brightness:'Brightness',kelvin:'Colour temperature'}:
      {power:'Schalten',brightness:'Helligkeit',kelvin:'Farbtemperatur'}
    const reasons=en?{priority:'lower priority',tie:'tie, earlier entry wins',missing:'missing input',control:'no permission or fixed profile'}:
      {priority:'niedrigere Priorität',tie:'Gleichstand, frühere Regel gewinnt',missing:'Eingabe fehlt',control:'keine Freigabe oder festes Profil'}
    const lines=showWinners?Object.entries(d.attributes||{}).filter(([,v])=>v).map(([field,name])=>fields[field]+' · '+name):[]
    for(const [field,name,reason] of d.suppressed||[]){
      lines.push((en?'Skipped':'Übersprungen')+' · '+fields[field]+' · '+name+' ('+reasons[reason]+')')
    }
    return lines
  }
  decisionMarkup(d,winners=true){
    return this.decisionLines(d,winners).map(line=>`<div class="explanation">${esc(line)}</div>`).join('')
  }
  journalCSV(){
    const rows=[['Zeit','Zone','Betrieb','Aktion','Grund','Präsenz','Lux','Ist','Ziel (%)','Kelvin','Sperre übersprungen','Konflikte','Entscheidungsweg']]
    for(const x of this.data.journal||[]){
      if(this.filter&&x.zone!==this.filter)continue
      rows.push([x.time,x.zone,x.trial?'Simulation':'Live',this.say(x.action),this.say(x.reason),x.presence,
        x.lux,this.say(x.actual==null?'unbekannt':x.actual?'an':'aus'),x.target,x.kelvin,
        this.say(x.testFallback?'ja':'nein'),(x.conflicts||[]).join(', '),this.decisionLines(x).map(line=>this.say(line)).join(' | ')])
    }
    const cell=value=>{
      let s=String(value??'')
      if(/^[\s\u0000-\u001f]*[=+@-]/.test(s))s="'"+s
      return '"'+s.replaceAll('"','""')+'"'
    }
    rows[0]=rows[0].map(title=>this.say(title))
    return '\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n')
  }
  exportJournal(){
    const a=document.createElement('a')
    a.download=(this.language==='en'?'light-captain-log-':'light-captain-protokoll-')+new Date().toISOString().slice(0,10)+'.csv'
    a.href=URL.createObjectURL(new Blob([this.journalCSV()],{type:'text/csv;charset=utf-8'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  moments(log){
    // The log also notes every change of a reading. Here only what somebody notices in the room remains.
    const before=new Map(),rows=[]
    for(const x of [...log].reverse()){
      const was=before.get(x.zone)||{},lit=/ %$/.test(x.action),held=x.presence==='on'&&/^Gesperrt · /.test(x.reason||'')
      const kind=lit?(was.on?(x.target!==was.target||x.kelvin!==was.kelvin?'change':''):'on'):x.action==='Aus'?(was.on?'off':''):
        x.action==='Pause'?'pause':x.action==='Konflikt'?'conflict':x.action!=='Halten'?'other':held?'held':x.priority==='Verfügbarkeit'&&x.presence==='on'?'offline':''
      before.set(x.zone,{on:lit||was.on&&x.action==='Halten',target:lit?x.target:was.target,kelvin:lit?x.kelvin:was.kelvin,kind:kind||(x.presence==='on'?was.kind:'')})
      if(kind&&(kind!==was.kind||['on','off','change'].includes(kind)))rows.push({...x,kind})
    }
    return rows.reverse()
  }
  historyWords(x){
    const t=(de,en)=>this.language==='en'?en:de,level=x.target?' · '+x.target+' %':'',why=this.switchReason(x)
    const words={on:[t('Licht an','Light on')+level,why],off:[t('Licht aus','Light off'),why],change:[t('Licht angepasst','Light adjusted')+level,esc(this.decisionText(x.reason,x.priority))],
      held:[t('Automatik gesperrt','Automation blocked'),t('durch ','by ')+this.quoted(esc(x.reason.replace(/^Gesperrt · /,'')))],
      pause:[t('Automatik pausiert','Automation paused'),esc(this.decisionText(x.priority||'',x.priority))],
      conflict:[t('Automatik wartet','Automation waits'),t('eine andere Automation ist noch aktiv','another automation is still active')],
      offline:[t('Leuchte nicht erreichbar','Light not reachable'),''],other:[esc(this.say(x.action)),esc(this.decisionText(x.reason,x.priority))]}[x.kind]
    return `<strong>${x.trial?t('Probelauf','Trial')+' · ':''}${words[0]}</strong>${words[1]?`<small>${words[1]}</small>`:''}`
  }
  journal(){
    const t=(de,en)=>this.language==='en'?en:de,all=(this.data.journal||[]).filter(x=>!this.filter||x.zone===this.filter),rows=this.fullHistory?[]:this.moments(all)
    const days=new Map()
    for(const x of rows){const day=x.time.slice(0,10);days.set(day,[...(days.get(day)||[]),x])}
    const title=day=>new Date(day+'T12:00').toLocaleDateString(this.language==='en'?'en-GB':'de',{weekday:'long',day:'numeric',month:'long'})
    return `<article class="history"><div class="chead"><select id="filter" aria-label="${t('Zone','Zone')}"><option value="">Alle Zonen</option>${this.data.zones.filter(z=>z.auto||z.trial||z.name===this.filter).map(z=>`<option ${this.filter===z.name?'selected':''}>${esc(z.name)}</option>`).join('')}</select><span class="grow"></span>
      <button data-history="1" aria-pressed="${!!this.fullHistory}">${t('Mit Messwerten','With readings')}</button>${this.fullHistory?'<button data-csv="1">Protokoll als CSV</button>':''}</div>
      ${this.fullHistory?this.journalDetails(all):[...days].map(([day,list])=>`<h2>${title(day)}</h2>${list.map(x=>`<div class="moment ${x.kind}"><time>${esc(x.time.slice(11,16))}</time><i></i><span>${this.historyWords(x)}</span><b>${esc(x.zone)}</b></div>`).join('')}`).join('')||`<p>${t('Noch nichts geschaltet. Hier steht später, wann und warum Light Captain das Licht schaltet.','Nothing switched yet. Later you see here when and why Light Captain switches the light.')}</p>`}</article>`
  }
  journalDetails(log){
    return `<p>Simulation vergleicht den virtuellen Zustand mit den echten Lampen. Der Istwert wird vor einem Schaltbefehl erfasst.</p>
    ${log.map(x=>`<div class="event"><small>${esc(x.time.slice(0,19).replace('T',' '))} · ${x.trial?'Simulation':'Live'}</small>
    <h3>${esc(x.zone)} · ${esc(x.action)}</h3>${esc(this.decisionText(x.priority||'',x.priority))} · ${esc(this.decisionText(x.reason,x.priority))} · ${x.lux??'–'} lx · Präsenz ${esc(x.presence??'–')}
    <p>Ist ${x.actual==null?'unbekannt':x.actual?'an':'aus'} · Ziel ${x.target==null?'–':x.target+' %'} ${x.kelvin?'· '+x.kelvin+' K':''} ${x.request?'· Tageslicht angefragt':''} ${x.testFallback?this.language==='en'?'· Optional lock not reachable, skipped':'· Optionale Sperre nicht erreichbar, übersprungen':''}</p>${this.decisionMarkup(x)}${(x.rulePhases||[]).map(p=>`<small>${this.progressText(p)}</small>`).join('<br>')}</div>`).join('')||'<p>Noch kein Eintrag</p>'}`
  }
  comparison(stat){
    const c=stat?.comparison_week||{}
    const {both_on=0,both_off=0,actual_only=0,virtual_only=0,excluded=0}=c
    const active=both_on+virtual_only+actual_only
    const duration=s=>s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':(s/3600).toFixed(1)+' h'
    return `<h3>Paralleltest · letzte 7 Kalendertage</h3>
      <p>${active?'Beide an während '+Math.round(100*both_on/active)+' % der Zeit mit echtem oder virtuellem Licht':'Noch keine vergleichbare Einschaltzeit'}</p>
      <p>Beide an · ${duration(both_on)}<br>Nur real · ${duration(actual_only)}<br>Nur virtuell · ${duration(virtual_only)}<br>Beide aus · ${duration(both_off)}<br>Ausgeklammert · ${duration(excluded)}</p>`
  }
  diagnosticExport(){
    const report={version:this.data.version,zones:this.data.zones.length,
      lights:Object.keys(this.h.states).filter(k=>k.startsWith('light.')).length,
      offline:this.unavailable,automation:this.data.zones.filter(z=>z.auto).length,
      trial:this.data.zones.filter(z=>z.trial).length,conflicts:this.data.details.filter(d=>d.conflicts?.length).length,
      shared:this.data.zones.filter(z=>z.shareV3).length,
      paused:this.data.details.filter(d=>d.pause).length}
    const link=document.createElement('a')
    link.download='light-captain-diagnosis.json'
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  }
  diagnostic(){
    return `<article><h2>Systemstatus · ${esc(this.data.version)}</h2>
      <button data-report="1">${this.language==='en'?'Export anonymous counts':'Anonyme Diagnose exportieren'}</button>
      ${Object.keys(CAPTAINS).map(n=>`<p>${captainName(n)} · ${this.data.captains.includes(n)?'geladen':'optional · nicht geladen'}</p>`).join('')}
      <p>Bestehende Regeln blockieren Live-Schaltungen, solange sie aktiv oder nicht erreichbar sind.</p></article>
      <div class="grid">${this.visible.map(i=>{const z=this.data.zones[i]
        const d=this.data.details?.[i]||{},a=this.data.learned?.[i]||{}
        const missing=[...z.lights,z.presence,z.lux,z.mode,z.heating,z.cover,z.shade,z.power,z.energy,z.holdOff,z.secondLux,z.alternateSwitch,z.alternatePresence,z.alternateLux,z.tariff,...(z.guard||[]),...(z.extra||[]),...(z.rules||[]).flatMap(r=>r.conditions.map(c=>c.entity))].filter(e=>e&&(!this.h.states[e]||['unknown','unavailable'].includes(this.h.states[e].state)))
        return `<article><small>${z.trial?'Simulation':z.auto?'Aktiv':'Manuell'}</small><h2>${esc(z.name)}</h2>
        ${missing.length?`<p>Fehlende Werte · ${missing.map(esc).join(', ')}</p>`:''}
        ${d.testFallback?`<p>${this.language==='en'?'Optional lock not reachable. It counts as “off” until it reports again.':'Optionale Sperre nicht erreichbar. Sie gilt als „aus“, bis sie sich wieder meldet.'}</p>`:''}
        ${d.conflicts?.length?`<p>Aktive Sperren · ${d.conflicts.map(id=>this.name(id)).join(', ')}</p>`:''}
        ${this.availability(this.data.stats?.[i])}
        ${this.runtimeWarning(d.long_running)}
        ${[z.signal,z.uptime].filter(Boolean).map(e=>this.row(e)).join('')}
        ${z.trial?this.comparison(this.data.stats?.[i]):''}
        <p>Erstes Einschalten · Mo–Fr ${a.weekday||'–'} · Wochenende ${a.weekend||'–'}</p>
        <p>Lernwerte · ${a.brightness??'–'} % · ${a.kelvin??'–'} K</p>
        ${a.brightness?`<p>Vorschlag für das aktuelle Zeitfenster · ${a.brightness} %</p>`:''}
        ${z.learn?`<button data-reset="${i}">Lernwerte zurücksetzen</button>`:''}
        <button data-edit="${i}">Einstellungen</button></article>`
      }).join('')}</div>`
  }
  lightDecision(id){
    const en=this.language==='en',box=document.createElement('dialog')
    const index=this.data.zones.findIndex(zone=>zone.lights.includes(id))
    const z=this.data.zones[index],d=this.data.details?.[index]||{}
    const {online,on,a,dim,temp}=this.capabilities(id)
    const actual=[!online?(en?'Unavailable':'Nicht erreichbar'):on?(en?'On':'An'):(en?'Off':'Aus')]
    if(on&&dim&&Number.isFinite(a.brightness))actual.push(Math.round(a.brightness/2.55)+' %')
    if(on&&temp&&Number.isFinite(a.color_temp_kelvin))actual.push(a.color_temp_kelvin+' K')
    const attributes={...d.attributes}
    if(!dim)delete attributes.brightness
    if(!temp)delete attributes.kelvin
    const sources=(d.suppressed||[]).filter(([attr])=>attr==='power'||(attr==='kelvin'?temp:dim))
    box.setAttribute('aria-labelledby','decisionTitle')
    box.innerHTML=`<h2 id="decisionTitle">${this.name(id)}</h2>
      <p>${en?'Current state':'Istzustand'} · ${actual.join(' · ')}</p>
      ${z?`<h3>${esc(z.name)} · ${z.trial?'Simulation':z.auto?(en?'Automatic':'Automatik'):(en?'Manual':'Manuell')}</h3>
        <p>${esc(this.decisionText(this.data.status[index],d?.priority))}</p>
        ${this.decisionMarkup({attributes,suppressed:sources})}
        ${d.lux!=null?`<p>${esc(d.lux)} lx</p>`:''}
        ${d.remaining?`<p>Pause · ${Math.ceil(d.remaining/60)} min</p>`:''}
        <small>${en?'The zone decision does not identify external operators.':'Die Zonenentscheidung gibt keine sichere Auskunft darüber, wer das Licht zuletzt bedient hat.'}</small>`:
        `<p>${en?'No Light Captain zone assigned.':'Keiner Light-Captain-Zone zugeordnet.'}</p>`}
      <div data-more></div>
      <div><button data-shut>${en?'Close':'Schließen'}</button></div>`
    this.editing=true
    this.root.append(box)
    box.onclose=()=>{this.editing=false;box.remove()}
    box.querySelector('[data-shut]').onclick=()=>box.close()
    box.showModal()
    this.studio?.data&&this.studio.explain(id).then(html=>{if(box.isConnected)box.querySelector('[data-more]').innerHTML=html},()=>{})
  }
  powerModel(stat){
    const m=stat?.model,en=this.language==='en'
    if(!m)return ''
    if(m.virtual)return `<p class="sequence">${en?'No consumption estimate for zones with virtual lights.':'Keine Verbrauchsschätzung für Zonen mit virtuellen Leuchten.'}</p>`
    const watts=m.watts==null?(en?'Unavailable':'Nicht verfügbar'):'≈ '+m.watts.toFixed(2)+' W'
    const note=m.missing?m.missing+(en?' ratings missing':' Leistungswerte fehlen'):
      m.watts==null?(en?'Check group membership and availability':'Gruppen und Erreichbarkeit prüfen'):
      m.individual+(en?' individual ratings':' individuelle Leistungswerte')
    return `<p class="sequence">${en?'Current estimate':'Aktuelle Schätzung'} · <strong>${watts}</strong><br>
      <small>${note}${stat.energy_source===null&&stat.estimated_seconds?(en?' · Model changed today':' · Modell heute geändert'):''}</small></p>`
  }
  preview(z,p){
    this.editing=true
    const box=document.createElement('dialog')
    box.innerHTML=`<h2>${esc(p.name)}</h2><small>${esc(z.name)} · Vorschau ohne Schalten</small>
      ${p.items.map(item=>`<div class="row"><i style="background:${item.level?(item.color||(item.kelvin>4000?'#dcecff':'#ffce87')):'#444'};opacity:${.2+.008*item.level}"></i>${this.name(item.id)} · ${item.level} % ${item.kelvin?'· '+item.kelvin+' K':''}${item.effect?' · '+esc(item.effect):''}</div>`).join('')}
      <p>${[p.fade+' s Übergang',p.privacy&&'Sichtschutz',esc(p.heatZone),esc(p.profile)].filter(Boolean).join(' · ')}</p><button>Schließen</button>`
    this.root.append(box)
    box.onclose=()=>{box.remove();this.editing=false}
    box.querySelector('button').onclick=()=>box.close()
    this.decorate();box.showModal()
  }
  energyText(v){
    const parts=[]
    if(v.measured)parts.push('Aus Leistung ≈ '+v.kwh.toFixed(3)+' kWh')
    if(v.estimated)parts.push('Modell ≈ '+v.estimated.toFixed(3)+' kWh')
    if(v.measured||v.estimated)parts.push(v.missing_price?'Tarif unvollständig':((v.cost||0)+(v.estimated_cost||0)).toFixed(2)+' €')
    if(v.counter_kwh!=null)parts.push('Zähler Δ '+v.counter_kwh.toFixed(4)+' kWh')
    return parts.join(' · ')||'Keine Verbrauchsdaten'
  }
  period(stat){
    const periods=Object.entries(stat.periods||{}).sort(([a],[b])=>b.localeCompare(a))
    return `<p>${stat.estimated!=null?'Modell · '+stat.estimated.toFixed(3)+' kWh':''}
    ${stat.counter_kwh!=null?'Zähler Δ '+stat.counter_kwh.toFixed(4)+' kWh seit Messbeginn heute':''}
    ${stat.counter_resets?' · Zählerstand gesunken, neue Messreihe begonnen':''}</p>
    ${['Jahr','Woche','Tag'].map((title,i)=>`<details><summary>${title}</summary>
    ${periods.filter(([k])=>i===0?k.length===4:i===1?k.includes('W'):k.length===10).map(([k,v])=>`<p>${esc(k)} · ${(v.seconds/3600).toFixed(1)} h · ${this.energyText(v)}</p>`).join('')||'Keine Daten'}</details>`).join('')}`
  }
  zoneArea(z){
    if(z.localArea)return z.localArea
    const areas=new Set(z.lights.map(id=>this.location(id)))
    return areas.size===1?[...areas][0]:''
  }
  imageChoice(area){
    const choices=this.data.roomImages||{}
    return Object.hasOwn(choices,area)?choices[area]:null
  }
  imageSource(area,choice=this.imageChoice(area)?.image){
    const room=this.h.areas?.[area]
    if(!area||!room||choice==='off')return ''
    if(choice?.startsWith('std:')){
      const kind=choice.slice(4)
      return stockUrl(Object.hasOwn(stockNames,kind)?kind:'neutral')
    }
    if(choice)return /^[a-z0-9_-]{8,128}$/i.test(choice)?'/api/image/serve/'+choice+'/512x512':''
    return this.areaPicture(room)||stockUrl(stockKind(room))
  }
  areaPicture(room){
    const path=room.picture
    if(typeof path!=='string')return ''
    const id=path.match(/^\/api\/image\/serve\/([a-z0-9_-]+)\/(?:original|(?:256|512)x(?:256|512)(?:-[\w.-]+)?)$/i)?.[1]
    if(id)return '/api/image/serve/'+id+'/512x512'
    if(!/^\/local\/[^?#\\]+$/u.test(path))return ''
    try{
      const url=new URL(path,location.origin)
      if(url.origin===location.origin&&url.pathname.startsWith('/local/'))return url.pathname
    }catch{}
    return ''
  }
  decisionText(text,priority){
    // A rule carries the name the user gave it.
    return ['Komfort','Hausmodus'].includes(priority)?this.say(text):text
  }
  trace(z,i,d){
    const en=this.language==='en'
    const home=en?{home:'Home',away:'Away',unknown:'Unknown'}:{home:'Anwesend',away:'Abwesend',unknown:'Unbekannt'}
    const sources=en?{motion:'Motion',contact:'Contact',occupancy:'Occupancy sensor'}:
      {motion:'Bewegung',contact:'Kontakt',occupancy:'Belegungssensor'}
    const signalText=(k,v)=>v==null?home.unknown:k==='contact'?
      (v==='on'?(en?'Open':'Offen'):(en?'Closed':'Geschlossen')):
      (v==='on'?(en?'Active':'Aktiv'):(en?'Inactive':'Inaktiv'))
    const fields=[
      [en?'Building occupancy':'Gebäudeanwesenheit',home[d.comfort?.building]],
      ...Object.keys(sources).filter(k=>Object.hasOwn(d.comfort?.signals||{},k))
        .map(k=>[sources[k],signalText(k,d.comfort.signals[k])]),
      [en?'Unknown inputs':'Unklare Auslöser',d.comfort?.missing||null],
      [en?'Last decision':'Letzte Entscheidung',this.decisionText(this.data.status[i],d.priority)],
      [en?'Priority':'Priorität',this.decisionText(d.priority,d.priority)],
      [en?'Power':'Schalten',this.decisionText(d.attributes?.power,d.priority)],
      [en?'Brightness':'Helligkeit',this.decisionText(d.attributes?.brightness,d.priority)],
      [en?'Colour temperature':'Farbtemperatur',this.decisionText(d.attributes?.kelvin,d.priority)],
      [en?'Target':'Sollwert',d.target!=null?d.target+' %':null],['Kelvin',d.kelvin||null],
      [en?'Daylight target':'Lux-Sollwert',z.targetLux?z.targetLux+' lx':null],
      [en?'Deviation':'Abweichung',z.targetLux&&d.lux!=null?(z.targetLux-d.lux)+' lx':null],
      [en?'Manual pause':'Pause',d.remaining?Math.ceil(d.remaining/60)+' min':null],
      [en?'Conflicts':'Konflikte',d.conflicts?.length?d.conflicts.join(', '):null]]
    const labels=en?{timed:'Timed',vacant:'Until vacant',day:'Until midnight',manual:'Until resumed',resume:'Resume'}:
      {timed:'Zeitpause',vacant:'Bis Raum frei',day:'Bis Tageswechsel',manual:'Bis zur Freigabe',resume:'Fortsetzen'}
    if(d.suspended)fields.push([en?'Automation pause':'Automatikpause',labels[d.suspended]])
    return fields.filter(([,v])=>v!=null).map(([k,v])=>`<div>${k} · <strong>${esc(v)}</strong></div>`).join('')+
      this.decisionMarkup(d,false)+
      (z.auto||z.trial?`<div class="pauseTools"><select aria-label="${en?'Pause':'Automatikpause'}">
      ${Object.entries(labels).filter(([k])=>k==='resume'?d.suspended:k!=='vacant'||(!z.schedule&&d.presence==='on')).map(([k,label])=>
        `<option value="${k}" ${k==='resume'?'selected':''}>${label}${k==='timed'?' · '+z.pauseMinutes+' min':''}</option>`).join('')}</select>
      <button data-hold="${i}">${en?'Apply':'Übernehmen'}</button></div>`:'')
  }
  roomHeader(area,title,mode='',status='',photo=this.view==='photo'){
    const room=this.h.areas?.[area],src=photo?this.imageSource(area):''
    const floor=this.h.floors?.[room?.floor_id]?.name
    const label=(this.language==='en'?'Change picture':'Bild ändern')+' · '+(room?.name||title)
    return `<header class="roomCover${src?' framed':''}" style="${photoStyle(this.imageChoice(area)||photoDefaults)}">
      ${src?`<img class="roomPhoto" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(src)}">`:''}
      <div class="coverTools">${status}
      ${area&&room&&!this.guest?`<button data-photo="${esc(area)}" title="${esc(label)}" aria-label="${esc(label)}">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>
      </button>`:''}</div>
      <div class="roomTitle">${mode||floor?`<small>${[mode,esc(floor)].filter(Boolean).join(' · ')}</small>`:''}<h2>${esc(title)}</h2></div>
    </header>`
  }
  imageEditor(area){
    // Also opens above the assistant and the edit modes, so their editing state comes back afterwards.
    const room=this.h.areas?.[area],editing=this.editing
    if(!room||this.root.querySelector('dialog'))return
    const en=this.language==='en',stored=this.imageChoice(area),settings={...photoDefaults,...stored},previous=settings.image
    const own=previous&&previous!=='off'&&!previous.startsWith('std:'),auto=stockKind(room),shown=this.areaPicture(room)
    let stock=previous.startsWith('std:')?previous.slice(4):auto
    const dialog=document.createElement('dialog')
    dialog.setAttribute('aria-labelledby','imageTitle')
    dialog.innerHTML=`<h2 id="imageTitle">${en?'Room picture':'Raumbild'} · ${esc(room.name)}</h2>
      <div class="photoPreview"><img class="roomPhoto" alt="" hidden><span></span></div>
      <label>${en?'Picture':'Bild'}<select id="photoSource">
      <option value="">${en?'Automatic':'Automatisch'} · ${shown?(en?'Home Assistant area picture':'Bereichsbild aus Home Assistant'):(en?'Built-in picture':'Standardbild')+' '+stockNames[auto][+en]}</option>
      <option value="stock">${en?'Choose a built-in picture':'Standardbild auswählen'}</option>
      ${own?'<option value="current">'+(en?'Current photo':'Aktuelles Foto')+'</option>':''}
      <option value="new">${en?'Choose a photo…':'Eigenes Foto auswählen…'}</option>
      <option value="off">${en?'No picture':'Ohne Bild'}</option></select></label>
      <div id="stock" class="stock" role="group" aria-label="${en?'Built-in pictures':'Standardbilder'}">${Object.entries(stockNames).map(([kind,names])=>
        `<button data-stock="${kind}" aria-pressed="false"><img alt="" loading="lazy" decoding="async" src="${stockUrl(kind)}"><span>${names[+en]}</span></button>`).join('')}
        <button data-stock="new" aria-pressed="false">${icon('plus')}<span>${en?'Your own photo':'Eigenes Foto'}</span></button></div>
      <div id="photoFile" hidden>
      <label>${en?'Photo':'Foto'} (JPEG, PNG, WebP · max. 10 MB)<input type="file" accept="image/jpeg,image/png,image/webp"></label>
      <p>${en?'Saving uploads a resized copy to Home Assistant. Anyone with its link can view it without signing in. Changing the background keeps uploaded files.':'Beim Speichern wird eine verkleinerte Kopie in Home Assistant abgelegt. Jeder mit dem Bildlink kann sie ohne Anmeldung sehen. Beim Bildwechsel bleiben hochgeladene Dateien erhalten.'}</p></div>
      <details id="framing"><summary>${en?'Adjust crop and brightness':'Ausschnitt und Helligkeit anpassen'}</summary>${[['zoom','Zoom'],['x',en?'Horizontal':'Horizontal'],['y',en?'Vertical':'Vertikal'],['shade',en?'Dimming':'Abdunkelung'],['overlay',en?'Overlay':'Überlagerung']].map(([key,title])=>
        `<label>${title}<input type="range" data-frame="${key}" min="${key==='zoom'?100:0}" max="${({zoom:250,shade:70,overlay:60})[key]||100}" value="${settings[key]}"><output>${settings[key]} %</output></label>`).join('')}
        <button id="resetFrame">${en?'Reset crop and tone':'Ausschnitt und Ton zurücksetzen'}</button></details>
      ${own?`<div id="cleanup" hidden><label><input type="checkbox" id="removePhoto">${en?'Also delete the previous file from Home Assistant':'Bisherige Datei auch aus Home Assistant löschen'}</label></div>`:''}
      <p>${en?'Applies to this room and its Light Captain zones.':'Gilt für diesen Raum und seine Light-Captain-Zonen.'}</p>
      <div class="dialogBar"><div role="alert"></div><button class="active" id="photoSave">${en?'Save':'Speichern'}</button>
      <button id="photoCancel">${en?'Cancel':'Abbrechen'}</button></div>`
    const find=s=>dialog.querySelector(s)
    const select=find('select'),file=find('input'),save=find('#photoSave'),preview=find('img')
    const message=find('[role=alert]'),hint=find('span')
    const invalid=en?'Choose a valid photo up to 10 MB.':'Bitte ein gültiges Foto bis 10 MB auswählen.'
    const failed=en?'Photo unavailable':'Bild nicht verfügbar'
    let blob,url,uploaded,busy=false
    const release=()=>{if(url)URL.revokeObjectURL(url);url=blob=uploaded=null}
    const show=src=>{
      hint.textContent=src?'':select.value==='new'?(en?'Choose a photo':'Foto auswählen'):(en?'No picture':'Ohne Bild')
      preview.hidden=true
      preview.removeAttribute('src')
      if(src)preview.src=src
    }
    preview.onload=()=>{preview.hidden=false;hint.textContent=''}
    preview.onerror=()=>{preview.hidden=true;hint.textContent=failed}
    const frame=()=>{
      for(const field of dialog.querySelectorAll('[data-frame]')){
        settings[field.dataset.frame]=+field.value
        field.nextElementSibling.textContent=field.value+' %'
      }
      find('.photoPreview').style.cssText=photoStyle(settings)
    }
    find('#framing').oninput=frame
    find('#resetFrame').onclick=()=>{
      for(const field of dialog.querySelectorAll('[data-frame]'))field.value=photoDefaults[field.dataset.frame]
      frame()
    }
    frame()
    select.value=own?'current':previous.startsWith('std:')?'stock':previous
    find('#stock').onclick=e=>{
      const kind=e.target.closest('[data-stock]')?.dataset.stock
      if(!kind||busy)return
      select.value=kind==='new'?'new':'stock'
      if(kind==='new'){select.onchange();file.click();return}
      stock=kind
      find('#resetFrame').onclick()
      select.onchange()
    }
    select.onchange=()=>{
      const custom=select.value==='new',active=select.value==='stock'?stock:select.value===''&&!shown?auto:custom?'new':''
      for(const button of dialog.querySelectorAll('[data-stock]'))button.setAttribute('aria-pressed',String(button.dataset.stock===active))
      find('#photoFile').hidden=!custom
      find('#framing').open=custom||select.value==='current'
      find('#framing').hidden=select.value==='off'
      if(find('#cleanup')){
        find('#cleanup').hidden=select.value==='current'
        find('#removePhoto').checked=false
      }
      save.disabled=custom&&!blob
      message.textContent=''
      show(custom?url:this.imageSource(area,select.value==='current'?previous:select.value==='stock'?'std:'+stock:select.value))
    }
    file.onchange=async()=>{
      release()
      select.onchange()
      const photo=file.files[0]
      if(!photo)return
      let bitmap
      try{
        if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>10*1024*1024)throw Error()
        const bytes=new Uint8Array(await photo.slice(0,12).arrayBuffer())
        const header=String.fromCharCode(...bytes)
        const valid={'image/jpeg':header.startsWith('\xff\xd8\xff'),'image/png':header.startsWith('\x89PNG\r\n\x1a\n'),'image/webp':header.startsWith('RIFF')&&header.slice(8)==='WEBP'}
        if(!valid[photo.type])throw Error()
        bitmap=await createImageBitmap(photo)
        const canvas=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
        canvas.width=Math.max(1,Math.round(bitmap.width*scale))
        canvas.height=Math.max(1,Math.round(bitmap.height*scale))
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
        const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88))
        if(!result)throw Error()
        if(!dialog.open||file.files[0]!==photo)return
        blob=result
        url=URL.createObjectURL(blob)
        select.onchange()
      }catch{if(file.files[0]===photo)message.textContent=invalid}
      finally{bitmap?.close()}
    }
    dialog.oncancel=e=>{if(busy)e.preventDefault()}
    const finish=()=>{dialog.onclose=null;release();dialog.remove();this.editing=editing}
    dialog.onclose=finish
    find('#photoCancel').onclick=()=>dialog.close()
    save.onclick=async()=>{
      if(busy)return
      busy=true
      for(const field of dialog.querySelectorAll('select,input,button'))field.disabled=true
      try{
        let image=select.value==='current'?previous:select.value==='stock'?'std:'+stock:select.value
        if(image==='new'){
          if(!uploaded){
            const form=new FormData()
            form.append('file',blob,'room.jpg')
            const response=await this.h.fetchWithAuth('/api/image/upload',{method:'POST',body:form})
            if(!response.ok)throw Error()
            const {id}=await response.json()
            if(typeof id!=='string'||!/^[a-z0-9_-]{8,128}$/i.test(id))throw Error()
            uploaded=id
          }
          image=uploaded
        }
        const remove=own&&previous!==image&&find('#removePhoto')?.checked
        const next={...settings,image}
        const reset=Object.keys(photoDefaults).every(k=>next[k]===photoDefaults[k])
        this.data.roomImages=await this.h.callWS({type:'light_captain/room_image',area_id:area,previous:stored,image:reset?null:next})
        let warning=''
        if(remove){
          const used=Object.values(this.data.roomImages).some(p=>p.image===previous)||
            Object.values(this.h.areas||{}).some(r=>r.picture?.includes('/'+previous+'/'))
          if(used)warning=en?'Photo kept because it is still used.':'Datei bleibt erhalten, da sie noch verwendet wird.'
          else if(confirm(en?'Permanently delete the previous photo from Home Assistant? Other dashboards and backups may depend on it.':'Bisheriges Foto endgültig aus Home Assistant löschen? Andere Dashboards und Sicherungen könnten es noch benötigen.')){
            try{await this.h.callWS({type:'image/delete',image_id:previous})}
            catch{warning=en?'Background updated. File could not be deleted.':'Hintergrund aktualisiert. Datei konnte nicht gelöscht werden.'}
          }
        }
        dialog.close()
        finish()
        this.setupDraw()
        ;[...this.root.querySelectorAll('[data-photo]')].find(n=>n.dataset.photo===area)?.focus({preventScroll:true})
        if(warning)this.error(warning)
      }catch(err){
        message.textContent=err?.code==='conflict'?(en?'Picture changed elsewhere. Close and reload.':'Bild wurde geändert. Schließen und neu laden.'):
          (en?'Could not save. Check the area and Home Assistant image upload.':'Speichern fehlgeschlagen. Bereich und Bild-Upload in Home Assistant prüfen.')
      }finally{
        busy=false
        for(const field of dialog.querySelectorAll('select,input,button'))field.disabled=false
      }
    }
    this.editing=true
    this.root.append(dialog)
    dialog.showModal()
    select.onchange()
  }
  areaList(card,hasMap){
    const groups=new Map()
    this.data.zones.forEach((zone,i)=>{
      const area=this.zoneArea(zone)
      if(!groups.has(area))groups.set(area,[])
      groups.get(area).push(i)
    })
    return '<article><h2>Home-Assistant-Bereiche</h2>'+
      (hasMap?'<p>Kein Grundriss verfügbar.</p><button data-plan="1">Grundriss aktualisieren</button>':'')+
      '<p>Lokale Ansicht aller Zonen. Eine Freigabe für Captain Connect ist optional.</p></article>'+
      '<div class="grid areaGrid">'+([...groups].map(([area,indices])=>{
        const name=this.h.areas?.[area]?.name||area||'Ohne eindeutigen Bereich'
        return `<article class="roomCard">${this.roomHeader(area,name)}${indices.map(i=>{
          const d=this.data.details?.[i]||{}
          return `<button data-room="${i}" class="${this.room===i?'active':''}">${esc(this.data.zones[i].name)} · ${d.lux??'–'} lx · ${d.presence==='on'?'Belegt':d.presence==='off'?'Frei':'–'} · ${d.watts??'–'} W</button>`
        }).join(' ')}</article>`
      }).join('')||'<article>Noch keine Zonen eingerichtet.</article>')+'</div>'+
      (this.data.zones[this.room]?card(this.data.zones[this.room],this.room):'')
  }
  roomMap(card){
    const doc=this.floorDoc,plan=doc?.plans?.find(p=>p.id===doc.activePlan)||doc?.plans?.[0]
    const floors=plan?.floors||[]
    const rooms=(plan?.rooms||[]).filter(r=>(!floors.length||r.floorId===floors[this.floor||0]?.id)&&
      r.points?.length>=3&&r.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))
    const reload='<button data-plan="1">Grundriss aktualisieren</button>'
    if(!rooms.length)return this.areaList(card,this.data.captains.includes('fab3d'))
    const points=rooms.flatMap(r=>r.points)
    const bounds=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))]
    const [x,X]=bounds(0),[y,Y]=bounds(1),span=Math.max(X-x,Y-y,.1),pad=span*.02
    const metric=this.metric||'lux'
    const area=id=>this.location(id)
    const items=rooms.map((room,i)=>{
      const ids=[]
      this.data.zones.forEach((z,j)=>{
        if(!z.share)return
        const areas=z.localArea?new Set([z.localArea]):new Set(z.lights.map(area).filter(Boolean))
        if(!areas.size&&area(z.presence))areas.add(area(z.presence))
        if(areas.size===1&&areas.has(room.area))ids.push(j)
      })
      const values=new Map()
      for(const j of ids){
        const z=this.data.zones[j],d=this.data.details?.[j]
        const key=metric==='watts'?z.power:metric==='lux'?z.lux:j
        if(key!==''&&d?.[metric]!=null)values.set(key,d[metric])
      }
      const nums=[...values.values()]
      let label='–',color='#89949f'
      if(metric==='presence'){
        const active=nums.includes('on')
        if(active||nums.length===ids.length&&nums.length){
          label=active?'Belegt':'Frei';color=active?'#29b598':'#586c89'
        }
      }else if(nums.length){
        const value=nums.reduce((a,b)=>a+b,0)/(metric==='lux'?nums.length:1)
        label=metric==='lux'?Math.round(value)+' lx':value.toFixed(1)+' W'
        color='hsl('+(metric==='lux'?42:196)+' 83% '+(24+Math.min(1,value/(metric==='lux'?300:60))*46)+'%)'
      }
      const center=k=>room.points.reduce((n,p)=>n+p[k],0)/room.points.length
      return {ids,button:`<button data-room="${i}" class="${this.room===i?'active':''}">${i+1} · ${esc(room.name)} · ${label}</button>`,
        shape:`<polygon data-room="${i}" style="cursor:pointer" points="${room.points.join(' ')}" fill="${color}" stroke="${this.room===i?'white':'#152237'}" stroke-width="${pad*.23}"><title>${esc(room.name)} · ${label}</title></polygon>
        <text x="${center(0)}" y="${center(1)}" dy=".35em" text-anchor="middle" style="font:bold ${pad*2}px sans-serif;pointer-events:none;paint-order:stroke" stroke="#192637" stroke-width="${pad*.35}" fill="white">${i+1}</text>`}
    })
    const selected=items[this.room]
    return `<article><div>${floors.length>1?floors.map((f,i)=>`<button data-floor="${i}">${esc(f.name)}</button>`).join(''):''}
      ${Object.entries({lux:'Helligkeit',presence:'Präsenz',watts:'Leistung'}).map(([k,n])=>`<button data-metric="${k}" class="${metric===k?'active':''}">${n}</button>`).join('')}</div>
      <svg aria-label="Grundriss" style="display:block;width:100%;max-height:46vh;margin:1em auto" viewBox="${x-pad} ${y-pad} ${X-x+2*pad} ${Y-y+2*pad}">${items.map(t=>t.shape).join('')}</svg>
      ${items.map(t=>t.button).join(' ')}
      <p>${metric==='lux'?'Mittelwert der verfügbaren Luxsensoren':metric==='presence'?'Präsenz in mindestens einer Zone':'Summe der verfügbaren Leistungsmesser'} · Grau bedeutet fehlende Daten.</p>
      ${reload} <a href="/fab3d">3D Captain öffnen</a></article>
      ${selected?'<div class="grid">'+(selected.ids.map(j=>card(this.data.zones[j],j)).join('')||'Keine freigegebene Zone mit eindeutiger Raumzuordnung.')+'</div>':''}`
  }
  appearance(mode){
    this.theme=['light','dark'].includes(mode)?mode:'default'
    this.toggleAttribute('light',this.theme==='light'||(this.theme==='default'&&!(this.h?.themes?.darkMode??matchMedia('(prefers-color-scheme: dark)').matches)))
    for(const button of this.root.querySelectorAll('[data-theme]'))button.setAttribute('aria-pressed',String(button.dataset.theme===this.theme))
  }
  location(id){
    const entity=this.h.entities?.[id]
    return entity?.area_id||this.h.devices?.[entity?.device_id]?.area_id||''
  }
  lightGroups(){
    const en=this.language==='en',items=this.data.lightGroups||[]
    const query=(this.groupQuery||'').trim().toLowerCase()
    const matches=id=>[id,this.h.states[id]?.attributes?.friendly_name,this.data.lightProfiles?.[id]?.alias,
      this.h.areas?.[this.location(id)]?.name].some(s=>s?.toLowerCase().includes(query))
    const list=items.map((g,i)=>({g,i})).filter(({g})=>!query||g.name.toLowerCase().includes(query)||g.lights.some(matches))
      .sort((a,b)=>Number(b.g.favorite)-Number(a.g.favorite)||a.g.name.localeCompare(b.g.name))
    const page=Math.max(0,Math.min(this.groupPage||0,Math.ceil(list.length/12)-1))
    this.groupPage=page
    return `<div class="head"><h2>${en?'Light groups':'Lichtgruppen'} · ${list.length}</h2>
      <button data-group-edit="-1" class="active">${en?'＋ Create group':'＋ Gruppe erstellen'}</button></div>
      <p>${en?'Manual controls across rooms. Group commands pause automation and stop sequences in the affected zones.':'Räume gemeinsam bedienen. Ein Gruppenbefehl pausiert die Automatik und beendet laufende Szenenfolgen der betroffenen Zonen.'}</p>
      ${items.length?`<div class="tools"><input type="search" id="find" aria-label="${en?'Search groups':'Gruppen suchen'}" placeholder="${en?'Group, area or light':'Gruppe, Bereich oder Leuchte'}" value="${esc(this.groupQuery||'')}"></div>`:''}
      ${list.length>12?`<div class="head"><button data-gpage="-1" ${page?'':'disabled'}>←</button>${page+1} / ${Math.ceil(list.length/12)}<button data-gpage="1" ${page+1>=Math.ceil(list.length/12)?'disabled':''}>→</button></div>`:''}
      <div class="grid">${list.slice(page*12,page*12+12).map(({g,i})=>{
        const d=this.data.groupDetails?.[i]||{invalid:true}
        const notes=[d.offline?d.offline+' offline':'',d.blocked?d.blocked+(en?' protected':' geschützt'):'',
          d.repeated?(en?'Overlaps removed · ':'Überschneidungen entfernt · ')+d.repeated:''].filter(Boolean)
        return `<article class="groupCard"><div class="head"><h3>${g.favorite?'★ ':''}${esc(g.name)}</h3>
          <button data-group-edit="${i}">${en?'Edit':'Bearbeiten'}</button></div>
          ${d.invalid?`<p>${en?'Check group membership and loops':'Gruppenzuordnung und Schleifen prüfen'}</p>`:`
          <div class="readings"><span>${d.on} / ${d.online} ${en?'on':'an'}</span><span>${d.total} ${en?'total':'gesamt'}</span></div>
          ${notes.length?`<p>${notes.join(' · ')}</p>`:''}
          ${d.online?`<button data-group-run="${i},on">${en?'On':'Ein'}</button>
            <button data-group-run="${i},off">${en?'Off':'Aus'}</button>`:''}
          ${d.dim?`<div class="groupDim"><span>${en?'Dimmable':'Dimmbar'} · ${d.dim}</span>
            <label><input data-group-level="${esc(g.name)}" aria-label="${en?'Brightness in percent':'Helligkeit in Prozent'}" type="number" min="1" max="100" required value="${esc(this.groupLevels.get(g.name)??'50')}"> %</label>
            <button data-group-run="${i},dim">${en?'Apply':'Dimmen'}</button></div>`:''}`}
          <details><summary>${en?'Selected sources':'Ausgewählte Quellen'} · ${g.lights.length}</summary>
          ${g.lights.map(id=>`<p>${this.name(id)}</p>`).join('')}</details></article>`
      }).join('')}</div>`
  }
  editGroup(index){
    this.editing=true
    const en=this.language==='en',items=[...(this.data.lightGroups||[])]
    const g=items[index]||{name:'',lights:[],favorite:false},checked=new Set(g.lights)
    const lights=[...new Set([...checked,...Object.keys(this.h.states).filter(id=>id.startsWith('light.')).sort()])]
    this.root.querySelector('section').innerHTML=`<form id="groupEditor"><article>
      <h2>${en?'Light group':'Lichtgruppe'}</h2>
      <label>Name <input name="title" required maxlength="80" value="${esc(g.name)}"></label>
      <label><input name="favorite" type="checkbox" ${g.favorite?'checked':''}>${en?'Favorite · show first':'Favorit · zuerst anzeigen'}</label>
      <label>${en?'Find a light or area':'Leuchte oder Bereich suchen'}<input type="search" id="groupSearch"></label>
      <div class="triggerList">${lights.map(id=>{
        const area=this.h.areas?.[this.location(id)]?.name
        return `<label><input type="checkbox" name="member" value="${esc(id)}" ${checked.has(id)?'checked':''}>
          <span>${this.name(id)}<small>${esc([this.h.states[id]?.attributes?.light_captain_virtual?(en?'Virtual':'Virtuell'):'',area,id].filter(Boolean).join(' · '))}</small></span></label>`
      }).join('')}</div>
      <p id="groupSummary" aria-live="polite"></p>
      <small>${en?'Known HA groups are expanded. Each light is addressed once. Saving does not switch lights.':'Bekannte HA-Gruppen werden aufgelöst. Jede Leuchte wird einmal angesprochen. Speichern schaltet kein Licht.'}</small>
      <p role="status"></p><button class="active" type="submit">${en?'Save group':'Gruppe speichern'}</button>
      <button type="button" id="cancelGroup">${en?'Cancel':'Abbrechen'}</button>
      ${index>=0?`<button type="button" id="removeGroup">${en?'Remove group':'Gruppe entfernen'}</button>`:''}</article></form>`
    const form=this.root.querySelector('#groupEditor'),find=sel=>form.querySelector(sel)
    const members=()=>new FormData(form).getAll('member')
    const update=()=>{
      const text=find('#groupSearch').value.toLowerCase().trim()
      for(const row of form.querySelectorAll('.triggerList label'))row.hidden=!row.textContent.toLowerCase().includes(text)
      const ids=members()
      find('#groupSummary').textContent=ids.length+(en?' selected · ':' ausgewählt · ')+this.leafTargets(ids).length+(en?' unique lights':' einzelne Leuchten')
      find('[type=submit]').disabled=!ids.length
    }
    form.oninput=update
    find('#groupSearch').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
    update()
    const finish=async()=>{this.editing=false;await this.load()}
    const save=async lightGroups=>{
      try{
        await this.h.callWS({type:'light_captain/groups',groupRevision:this.data.groupRevision,lightGroups})
        await finish()
      }catch(err){find('[role=status]').textContent=err.message||String(err)}
    }
    find('#cancelGroup').onclick=finish
    if(index>=0)find('#removeGroup').onclick=()=>{
      if(confirm(g.name+' · '+(en?'Remove group? Lights are unchanged.':'Gruppe entfernen? Die Leuchten bleiben unverändert.')))save(items.filter((_,i)=>i!==index))
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const next=[...items]
      next[index<0?items.length:index]={name:form.elements.title.value.trim(),favorite:form.elements.favorite.checked,lights:members()}
      save(next)
    }
  }
  directory(zones,lights){
    const registry=this.h.areas||{}
    const areaName=a=>registry[a]?.name||a||'Ohne Bereich'
    const areas=new Set()
    const counts={on:0,offline:0,trial:0,auto:0}
    const matches=(names,ids,areasHere,flag)=>{
      const query=(this.search||'').trim().toLowerCase()
      return (!this.area||areasHere.includes(this.area))&&
        (!this.filterFloor||areasHere.some(a=>registry[a]?.floor_id===this.filterFloor))&&
        (!query||[...names,...areasHere.map(areaName),...ids,...ids.map(e=>this.h.states[e]?.attributes?.friendly_name),...ids.map(e=>this.data.lightProfiles?.[e]?.alias)].some(s=>s?.toLowerCase().includes(query)))&&
        (!this.statusFilter||flag[this.statusFilter])
    }
    const state=ids=>({on:ids.some(id=>this.h.states[id]?.state==='on'),
      offline:ids.some(id=>!['on','off'].includes(this.h.states[id]?.state))})
    const flags=lights.map(id=>{
      const flag=state([id])
      if(flag.on)counts.on++
      if(flag.offline)counts.offline++
      areas.add(this.location(id))
      return flag
    })
    const found=zones.flatMap((z,i)=>{
      if(z.trial)counts.trial++
      if(z.auto)counts.auto++
      const names=[...new Set(z.lights.map(id=>this.location(id)))]
      if(z.localArea){names.push(z.localArea);areas.add(z.localArea)}
      return matches([z.name],z.lights,names,{...state(z.lights),trial:z.trial,auto:z.auto})?[i]:[]
    })
    // Zones that only group lights stay out of sight until somebody asks for them or searches.
    const asleep=[7,8].includes(this.tab)?found.filter(i=>{const z=zones[i];return !z.auto&&!z.trial&&!z.presence&&!z.schedule&&!z.residents?.length&&!z.guideSensors?.length}):[]
    const asked=this.search||this.filterFloor||this.area||this.statusFilter
    this.asleep=asked||asleep.length===found.length?0:asleep.length
    const awake=this.asleep&&!this.showAsleep?found.filter(i=>!asleep.includes(i)):found
    const favorite=id=>!!this.data.lightProfiles?.[id]?.favorite
    const fixtures=lights.filter((id,i)=>(!this.favoritesOnly||favorite(id))&&matches([], [id],[this.location(id)],flags[i]))
      .sort((a,b)=>Number(favorite(b))-Number(favorite(a)))
    const items=this.tab===1?fixtures:awake
    const size=this.tab===1?36:12
    this.page=Math.min(this.page||0,Math.max(0,Math.ceil(items.length/size)-1))
    this.visible=items.slice(this.page*size,(this.page+1)*size)
    const options=(list,current)=>list.map(([id,n])=>`<option value="${esc(id)}" ${id===current?'selected':''}>${esc(n)}</option>`).join('')
    const floors=[...new Set([...areas].map(a=>registry[a]?.floor_id).filter(Boolean))]
    const choices=[['on','Eingeschaltet'],['offline','Nicht erreichbar']]
    if(this.tab!==1)choices.push(['trial','Simulation'],['auto','Automatik'])
    const pages=Math.ceil(items.length/size)
    const filtersOpen=this.filtersOpen||this.filterFloor||this.area||this.statusFilter
    this.tools=`<div class="tools ${filtersOpen?'filtersOpen':''}">
      <button data-filters="1" aria-expanded="${!!filtersOpen}">Filter</button>
      <input id="find" aria-label="Suche" placeholder="Zone, Raum oder Leuchte suchen" type="search" value="${esc(this.search)}">
      ${floors.length?`<select id="floorPick" aria-label="Etage"><option value="">Alle Etagen</option>${options(floors.map(f=>[f,this.h.floors?.[f]?.name||f]),this.filterFloor)}</select>`:''}
      <select id="areaPick" aria-label="Bereich"><option value="">Alle Bereiche</option>${options([...areas].filter(a=>a&&(!this.filterFloor||registry[a]?.floor_id===this.filterFloor)).map(a=>[a,areaName(a)]).sort((a,b)=>a[1].localeCompare(b[1])),this.area)}</select>
      <select id="statePick" aria-label="Zustand"><option value="">Alle Zustände</option>${options(choices,this.statusFilter)}</select>
      ${this.search||this.filterFloor||this.area||this.statusFilter?'<button data-clear="1">Zurücksetzen</button>':''}
      ${pages>1?`<div class="pager"><button data-page="-1" aria-label="Zurück" ${this.page?'':'disabled'}>‹</button>${this.page+1} / ${pages}<button aria-label="Weiter" data-page="1" ${this.page+1>=pages?'disabled':''}>›</button></div>`:''}
      </div>${items.length?'':'<p>Keine passenden Einträge</p>'}`
    this.unavailable=counts.offline
  }
  asleepLine(){
    const en=this.language==='en',n=this.asleep
    return n?`<p class="quiet"><button class="linkish" data-asleep="1" aria-expanded="${!!this.showAsleep}">${this.showAsleep?(en?'Hide zones without automation':'Zonen ohne Automatik ausblenden'):
      en?`Show ${n} ${n===1?'zone':'zones'} without automation`:`${n} ${n===1?'Zone':'Zonen'} ohne Automatik anzeigen`}</button></p>`:''
  }
  availability(stat){
    const a=stat?.availability_week
    if(!a?.observed)return '<small>Noch keine Verfügbarkeitsdaten</small>'
    return `<p>Verfügbarkeit · ${(100*(1-a.offline/a.observed)).toFixed(2)} %<br>
      ${a.interruptions} Unterbrechungen · ${Math.round(a.offline)} s nicht erreichbar</p>
      <small>${(a.observed/3600).toFixed(1)} h erfasst · letzte 7 Kalendertage</small>
      ${a.last_loss?`<p>Letzter Ausfall · ${esc(a.last_loss.time.slice(0,19).replace('T',' '))}<br>${a.last_loss.entities.map(e=>this.name(e)).join(', ')}
      ${a.last_loss.signal?' · Signal davor '+esc(a.last_loss.signal):''}</p>`:''}`
  }
  automationList(){
    if(!this.data.zones.length)return `<article><h2>${this.language==='en'?'Rules':'Regeln'}</h2>
      <p>${this.language==='en'?'Create a zone and choose its lights before adding rules.':'Lege zuerst eine Zone an und wähle ihre Leuchten aus. Anschließend kannst du Regeln erstellen.'}</p>
      <button data-edit="-1">${this.language==='en'?'Create zone':'Zone anlegen'}</button></article>`
    return `${this.handover?.left()||''}<div class="grid">${this.visible.map(i=>{
      const z=this.data.zones[i],d=this.data.details[i]||{}
      return `<article><h2>${esc(z.name)}</h2>
      <p>${z.trial?(this.language==='en'?'Trial, switches nothing':'Probelauf, schaltet nichts'):z.auto?(this.language==='en'?'Light Captain switches here':'Light Captain schaltet hier selbst'):(this.language==='en'?'By hand only. The rules rest.':'Nur von Hand. Die Regeln ruhen.')}
        ${z.auto||z.trial?`<br><small>${this.language==='en'?'Right now':'Gerade'}: ${esc(this.decisionText(this.data.status[i],d.priority))}</small>`:''}</p>
      ${(d.ruleProgress||[]).map(p=>`<p class="sequence">${this.progressText(p,true)}</p>`).join('')}
      ${this.ruleOverview(z,d,this.data.status[i])}
      ${(d.incoming||[]).length?`<p>${this.language==='en'?'Also applies here, from other zones':'Gilt hier auch, aus anderen Zonen'}: ${d.incoming.map(esc).join(', ')}</p>`:''}
      ${this.handover?.strip(i)||''}
      <button class="active" data-builder="${i}">${this.language==='en'?'Edit rules':'Regeln bearbeiten'}</button><button data-edit="${i}">${this.language==='en'?'Edit basic rule and zone':'Grundregel und Zone bearbeiten'}</button></article>`
    }).join('')}</div>${this.asleepLine()}`
  }
  daylightChart(z,d){
    const data=this.data.daylight||[],en=this.language==='en'
    if(!data.some(p=>Number.isFinite(p.lux)))return en?'<p>No light readings yet.</p>':'<p>Noch keine Luxmessungen.</p>'
    const max=Math.max(1,z.targetLux||0,...data.map(p=>p.lux||0),...data.map(p=>p.filtered||0))
    const y=n=>110-n/max*100
    const plot=(key,color)=>{
      let prev=null
      return data.map(p=>{
        if(!Number.isFinite(p[key])){prev=null;return ''}
        const x=480-p.age/7.5,h=y(p[key])
        const line=prev&&prev.age-p.age<=60?`<line x1="${480-prev.age/7.5}" y1="${y(prev[key])}" x2="${x}" y2="${h}" stroke="${color}" stroke-width="2"/>`:''
        prev=p
        return line+`<circle cx="${x}" cy="${h}" r="2" fill="${color}"><title>${Math.round(p.age/60)} min · ${p[key]} lx</title></circle>`
      }).join('')
    }
    return `<div class="luxPlot"><strong>${en?'Last hour':'Letzte Stunde'}</strong> · 0 – ${Math.ceil(max)} lx
      <svg viewBox="-4 0 488 118" width="100%" role="img" aria-label="Lux">
      ${z.targetLux?`<path d="M0 ${y(z.targetLux)}h480" stroke="currentColor" stroke-dasharray="5 5"/>`:''}
      ${plot('lux','var(--accent)')}${z.luxMedian?plot('filtered','var(--green)'):''}</svg>
      <div style="display:flex;justify-content:space-between"><small>−60 min</small><strong>${en?'Measured':'Messwert'}</strong>
      ${z.luxMedian?`<span style="color:var(--green)">Median · ${d.filtered_lux??'–'} lx</span>`:''}
      <small>${en?'Now':'Jetzt'}</small></div></div>`
  }
  zoneSection(z,i,d){
    const value=(n,unit)=>Number.isFinite(n)?esc(n)+' '+unit:'–'
    const list=ids=>[...new Set(ids.filter(Boolean))].map(id=>this.row(id)).join('')||'<p>–</p>'
    const stat=this.data.stats?.[i]||{}
    let content=''
    switch(this.sub){
      case 2:content=`<p>${esc(this.decisionText(this.data.status[i],d.priority))} · ${esc(this.decisionText(d.priority,d.priority))}</p>`+
        this.ruleOverview(z,d,this.data.status[i])+`<button data-builder="${i}">${this.language==='en'?'Edit rules':'Regeln bearbeiten'}</button>`;break
      case 3:content=`<p>${z.requireAll?'UND':'ODER'} · ${value(z.delay,'s')}</p>`+list([z.presence,...z.extra||[],z.alternatePresence]);break
      case 4:content=`<p>${z.adaptive?'Tagesprofil':'Festwert'} · ${value(z.level,'%')} · ${value(d.kelvin||null,'K')}</p>`+
        (z.curve||[]).map(p=>`<p>${String(Math.floor(p.minute/60)).padStart(2,'0')}:${String(p.minute%60).padStart(2,'0')} · ${value(p.level,'%')} · ${value(p.kelvin,'K')}</p>`).join('');break
      case 5:content=this.daylightChart(z,d)+`<p>${value(d.lux,'lx')} · Ziel ${value(z.targetLux||null,'lx')} · ${esc(this.decisionText(this.data.status[i],d.priority))}</p>`+
        (z.targetLux&&d.lux!=null?`<progress value="${Math.min(z.targetLux,d.lux)}" max="${z.targetLux}"></progress><p>Δ ${value(z.targetLux-d.lux,'lx')} · ± ${value(z.band,'lx')}</p>`:'')+list([z.lux,z.secondLux,z.alternateLux]);break
      case 6:content=(stat?.model?this.powerModel(stat):`<p>${value(d.watts,'W')}</p>`)+list([z.power,z.energy])+this.forecast(stat)+this.history(stat)+this.period(stat);break
      case 7:return (this.data.journal||[]).filter(row=>row.zone===z.name).map(row=>`<div class="event"><small>${esc(row.time)}</small><p>${esc(row.action)} · ${esc(this.decisionText(row.reason,row.priority))}</p>${this.decisionMarkup(row)}${(row.rulePhases||[]).map(p=>`<small>${this.progressText(p)}</small>`).join('<br>')}</div>`).join('')||'<p>Keine Daten</p>'
      default:return this.studio?.zoneInfo(z.name,this.sub)||''
    }
    return content+(this.studio?.zoneInfo(z.name,this.sub)||'')+`<button data-edit="${i}">Zone bearbeiten</button>`
  }
  zoneOpen(){return !!this.focusZone&&[0,8].includes(this.tab)}
  areaIcon(area){
    const own=this.h.areas?.[area]?.icon
    return icon('home-lightbulb-outline',/^[a-z][a-z0-9]*:[a-z0-9-]+$/.test(own||'')?own:'')
  }
  roomIndex(){
    // One entry per Home Assistant area. Groups count through their members, so every lamp appears once.
    const {states}=this.h,entities=this.h.entities||{},areas=this.h.areas||{},floors=this.h.floors||{}
    const zones=this.data.zones,assigned=new Map(),lamps=new Map(),en=this.language==='en'
    for(const z of zones)for(const id of z.lights)assigned.set(id,areas[z.localArea]?z.localArea:'')
    const home=id=>assigned.get(id)||(areas[this.location(id)]?this.location(id):'')
    const isGroup=id=>Array.isArray(states[id]?.attributes?.entity_id)
    const listed=Object.keys(states).filter(id=>{
      if(!id.startsWith('light.'))return false
      const e=entities[id]
      return assigned.has(id)||!(e?.hidden||e?.hidden_by||e?.disabled_by||e?.entity_category)
    })
    for(const id of listed)if(!isGroup(id))lamps.set(id,home(id))
    for(const id of listed.filter(isGroup)){
      const area=home(id),leaves=this.leafTargets([id]).filter(e=>states[e]&&!isGroup(e))
      if(!leaves.length)lamps.set(id,area)
      for(const leaf of leaves)if(!lamps.get(leaf))lamps.set(leaf,home(leaf)||area)
    }
    const floorRank=new Map(Object.keys(floors).map((id,i)=>[id,i])),rooms=new Map()
    const place=Object.keys(areas).map((id,i)=>[floorRank.get(areas[id].floor_id)??floorRank.size,i,id]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    for(const [,,id] of place)rooms.set(id,{area:id,name:areas[id].name||id,floor:areas[id].floor_id||'',lamps:[],zones:[]})
    rooms.set('',{area:'',name:en?'No room':'Ohne Raum',floor:'',lamps:[],zones:[]})
    for(const [id,area] of lamps)rooms.get(area).lamps.push(id)
    zones.forEach((z,i)=>{
      const here=new Set([...z.lights,...this.leafTargets(z.lights)].map(id=>lamps.get(id)).filter(a=>a!==undefined))
      if(areas[z.localArea])here.add(z.localArea)
      if(!here.size)here.add('')
      for(const area of here)rooms.get(area).zones.push(i)
    })
    for(const [id,room] of rooms)if(!room.lamps.length&&!room.zones.length)rooms.delete(id)
    for(const room of rooms.values()){
      room.view=this.roomView(room.area)
      room.shown=room.lamps.filter(id=>!room.view.hidden.includes(id))
    }
    return rooms
  }
  roomState(room,locked,lamps=room.shown){
    const all=lamps.map(id=>({id,...this.capabilities(id)})),on=all.filter(l=>l.on&&l.online)
    const levels=on.filter(l=>l.dim&&Number.isFinite(l.a.brightness)).map(l=>l.a.brightness)
    const free=all.filter(l=>l.online&&!locked.has(l.id)),en=this.language==='en',offline=all.filter(l=>!l.online).length
    const text=!all.length?(room.lamps.length?(en?'Lights hidden':'Leuchten ausgeblendet'):(en?'No lights':'Keine Leuchten')):offline===all.length?(en?'Unavailable':'Nicht erreichbar'):
      (on.length?on.length+(en?' of ':' von ')+all.length+(en?' on':' an'):all.length===1?(en?'Off':'Aus'):(en?'All off':'Alle aus'))+
      (offline?' · '+offline+' offline':'')
    return {on,free,offline,text,pct:levels.length?Math.max(1,Math.round(levels.reduce((a,b)=>a+b,0)/levels.length/2.55)):null}
  }
  roomReadings(room){
    // Only zones that belong to this one room speak for it.
    const own=room.area?room.zones.filter(i=>this.zoneArea(this.data.zones[i])===room.area):[]
    const details=own.map(i=>({z:this.data.zones[i],d:this.data.details?.[i]||{}}))
    const seen=details.map(({d})=>d.presence).filter(p=>p==='on'||p==='off')
    const lux=[...new Map(details.filter(({d})=>Number.isFinite(d.lux)).map(({z,d})=>[z.lux,d.lux])).values()]
    const meters=[...new Map(details.filter(({z,d})=>z.power&&Number.isFinite(d.watts)).map(({z,d})=>[z.power,d.watts])).values()]
    return {presence:seen.includes('on')?'on':seen.length?'off':null,
      lux:lux.length?Math.round(lux.reduce((a,b)=>a+b,0)/lux.length):null,
      watts:meters.length?meters.reduce((a,b)=>a+b,0):null,
      paused:details.some(({d})=>d.suspended?d.suspended!=='manual':d.remaining>0)}
  }
  // The automation of a room as one switch. Only zones that switch by themselves count, a trial has nothing to switch off.
  roomMotion(room){
    const rows=room.zones.map(i=>({i,z:this.data.zones[i],d:this.data.details?.[i]||{}})).filter(x=>x.d.motion)
    if(!rows.length)return null
    const count=rows.filter(x=>x.d.motion.on).length,near=[...this.rooms.values()].filter(r=>r!==room&&r.area&&rows.some(x=>r.zones.includes(x.i)))
    return {rows,count,on:count>0,near,locked:rows.some(x=>x.d.control===false),
      helpers:[...new Set(rows.filter(x=>!x.d.suspended).flatMap(x=>x.d.motion.helpers||[]))]}
  }
  motionText(m){
    // Why the light does not turn on by itself. Empty while the automation works.
    const t=(de,en)=>this.language==='en'?en:de
    if(m.on)return ''
    if(m.helpers.length)return t('Aus, weil ','Off because ')+m.helpers.map(id=>this.quoted(this.name(id))).join(', ')+t(' aus ist',' is off')
    return m.rows.some(x=>x.d.suspended&&x.d.suspended!=='manual')?t('Automatik pausiert','Automation paused'):t('Licht nur von Hand','Lights by hand only')
  }
  motionSwitch(room,m){
    const t=(de,en)=>this.language==='en'?en:de,part=m.on&&m.count<m.rows.length?m.count+t(' von ',' of ')+m.rows.length:''
    const also=m.near.length?t(' · schaltet auch ',' · also switches ')+m.near.map(r=>r.name).join(', '):''
    return `<button class="tag motion" role="switch" aria-checked="${m.on}" data-motion="${esc(room.area)}" ${m.locked?'disabled':''} title="${esc(t('Bewegungsautomatik ','Motion automation ')+(m.on?t('ausschalten','off'):t('einschalten','on'))+also)}"
      aria-label="${esc(t('Bewegungsautomatik','Motion automation')+' · '+room.name)}">${icon(m.on?'motion-sensor':'motion-sensor-off')}<span>${t('Automatik','Automatic')}${part?' · '+part:''}</span><i></i></button>`
  }
  async switchMotion(rows,active,alone=false){
    const zones=rows.map(x=>x.z.name)
    if(this.guest)return this.guest.run({action:'automation',zones,active})
    await this.h.callWS({type:'light_captain/room_automation',zones,active,...(alone?{alone}:{})})
    await this.load()
  }
  legacyOverview(){
    // Before 1.3 the choice lived in one browser. It stays valid until a layout is saved in Home Assistant.
    const local=preference('lc-dashboard')
    if(typeof local!=='string')return null
    const old=local.split(','),kpis=old.includes('metrics')?[...homeDefault.kpis]:[]
    for(const [from,to] of [['consumption','energy'],['power','power'],['presence','presence']])if(old.includes(from))kpis.push(to)
    return {kpis,widgets:[...(kpis.length?['metrics']:[]),'rooms',...(old.includes('actions')?['actions']:[]),
      ...(old.includes('holds')||old.includes('alerts')?['notices']:[])]}
  }
  overviewConfig(){
    const raw=this.homeEdit||this.data.overview||this.legacyOverview()||{}
    const pick=(list,all,standard)=>Array.isArray(list)?[...new Set(list)].filter(k=>all.includes(k)):[...standard]
    const ids=list=>Array.isArray(list)?[...new Set(list)].filter(id=>typeof id==='string'&&id):[]
    const some=(map,all)=>Object.fromEntries(Object.entries(map&&typeof map==='object'?map:{}).filter(([,v])=>all.includes(v)))
    return {widgets:pick(raw.widgets,homeWidgets,homeDefault.widgets),kpis:pick(raw.kpis,homeKpis,homeDefault.kpis),
      order:ids(raw.order),hidden:ids(raw.hidden),unassigned:!!raw.unassigned,
      sizes:some(raw.sizes,homeSizes),widths:some(raw.widths,homeWidths)}
  }
  roomSize(area,config,all){
    // Large homes start with small tiles so that the page stays short.
    return config.sizes[area]||(all.length>12?'s':'m')
  }
  homeRooms(config=this.overviewConfig()){
    const rank=new Map(config.order.map((id,i)=>[id,i])),hidden=new Set(config.hidden)
    const named=[...this.rooms.values()].filter(r=>r.area),loose=this.rooms.get('')
    const all=[...named.filter(r=>rank.has(r.area)).sort((a,b)=>rank.get(a.area)-rank.get(b.area)),...named.filter(r=>!rank.has(r.area))]
    const shown=all.filter(r=>!hidden.has(r.area))
    if(loose&&(config.unassigned||!all.length))shown.push(loose)
    return {all,shown,hidden,loose}
  }
  homeLabels(){
    const en=this.language==='en'
    return {
      widgets:{metrics:[en?'Key figures':'Kennzahlen','view-dashboard-outline'],rooms:[en?'Rooms':'Räume','home-lightbulb-outline'],
        actions:[en?'Quick actions':'Schnellzugriff','lightning-bolt'],notices:[en?'Notices':'Hinweise','bell-outline'],
        favorites:[en?'Favorite lights':'Lieblingsleuchten','star-outline']},
      kpis:en?{on:'Lights on',rooms:'Rooms lit',auto:'Automatic',trial:'Simulation',offline:'Unavailable',power:'Power now',energy:'Energy today',presence:'Occupied rooms'}:
        {on:'Leuchten an',rooms:'Räume beleuchtet',auto:'Automatik',trial:'Simulation',offline:'Nicht erreichbar',power:'Leistung jetzt',energy:'Energie heute',presence:'Räume belegt'}
    }
  }
  metricData(){
    const en=this.language==='en',zones=this.data.zones,details=this.data.details||[],none=new Set()
    const rooms=[...this.rooms.values()],states=rooms.map(r=>this.roomState(r,none,r.lamps))
    const total=rooms.reduce((n,r)=>n+r.lamps.length,0),named=rooms.filter(r=>r.area)
    const on=states.reduce((n,s)=>n+s.on.length,0),offline=states.reduce((n,s)=>n+s.offline,0)
    const bright=rooms.filter((r,i)=>r.area&&states[i].on.length),lit=bright.length
    const present=named.filter(r=>this.roomReadings(r).presence==='on'),occupied=present.length
    // A number alone does not say where, so the rooms are named.
    const names=list=>list.slice(0,3).map(r=>r.name).join(', ')+(list.length>3?' +'+(list.length-3):'')
    const auto=zones.filter((z,i)=>z.auto&&details[i]?.motion?.on!==false).length,trial=zones.filter(z=>z.trial).length,able=zones.filter(z=>z.auto||z.trial).length||zones.length,meters=new Map()
    zones.forEach((z,i)=>{if(z.power&&Number.isFinite(details[i]?.watts))meters.set(z.power,details[i].watts)})
    const watts=[...meters.values()].reduce((a,b)=>a+b,0),energy=this.data.energyToday,of=en?'of ':'von ',share=(n,all)=>all?100*n/all:0
    return {
      on:{value:on,sub:of+total+(en?' lights':' Leuchten'),icon:'lightbulb-group-outline',color:'#ffb53e',ring:share(on,total)},
      rooms:{value:lit,sub:lit?names(bright):of+named.length+(en?' rooms':' Räumen'),icon:'home-lightbulb-outline',color:'#fb923c',ring:share(lit,named.length)},
      auto:{value:auto,sub:of+able+(en?' zones':' Zonen'),icon:'robot-outline',color:'#4ade80',ring:share(auto,able)},
      trial:{value:trial,sub:of+able+(en?' zones':' Zonen'),icon:'flask-outline',color:'#38bdf8',ring:share(trial,able)},
      offline:{value:offline,sub:offline?of+total+(en?' lights':' Leuchten'):(en?'Everything reachable':'Alles erreichbar'),icon:'lightbulb-off-outline',color:'#f87171',ring:share(offline,total)},
      power:{value:meters.size?watts.toFixed(watts<100?1:0)+' W':'–',sub:meters.size?meters.size+(en?(meters.size===1?' meter':' meters'):(meters.size===1?' Messgerät':' Messgeräte')):(en?'No meters assigned':'Keine Messgeräte'),icon:'flash-outline',color:'#facc15',ring:meters.size?72:0},
      energy:{value:energy?.kwh==null?'–':(energy.derived?'≈ ':'')+energy.kwh.toFixed(2)+' kWh',sub:energy?.kwh!=null&&energy.cost!=null?energy.cost.toFixed(2)+' €':(en?'No cost yet':'Noch keine Kosten'),icon:'lightning-bolt',color:'#a78bfa',ring:energy?.kwh==null?0:72},
      presence:{value:occupied,sub:occupied?names(present):(en?'No room occupied':'Kein Raum belegt'),icon:'account-group',color:'#2dd4bf',ring:share(occupied,named.length)}
    }
  }
  metricTiles(keys){
    const data=this.metricData(),labels=this.homeLabels().kpis
    return `<div class="metrics">${keys.map(k=>{
      const m=data[k],tag=this.homeEdit||(this.guest?!this.data.analysis||!['power','energy'].includes(k):['rooms','presence'].includes(k))?'div':'button'
      return `<${tag} ${tag==='button'?`data-kpi="${k}"`:'role="group"'} class="metric ${k}" data-value="${k}" style="--kc:${m.color}" aria-label="${labels[k]} · ${esc(m.value)}">
        <span class="kring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><circle class="arc" cx="32" cy="32" r="28" pathLength="100" stroke-dasharray="${Math.min(100,m.ring)} 100"/></svg>${icon(m.icon)}</span>
        <span class="kb"><span>${labels[k]}</span><b>${esc(m.value)}</b><small>${esc(m.sub)}</small></span></${tag}>`
    }).join('')}</div>`
  }
  photoPick(area,label,content=''){
    // The picture itself is the button, the small mark says that it can be changed.
    const text=(this.language==='en'?'Change picture':'Bild ändern')+' · '+label
    return `<button class="photoPick ${content?'thumb':''}" data-photo="${esc(area)}" title="${esc(text)}" aria-label="${esc(text)}" ${content?`style="${photoStyle(this.imageChoice(area)||photoDefaults)}"`:''}>${content}<i>${icon('pencil-outline')}</i></button>`
  }
  roomThumb(area){
    const src=area?this.imageSource(area):stockUrl('neutral')
    return `${this.areaIcon(area)}${src?`<img class="roomPhoto" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(src)}">`:''}`
  }
  sizeButtons(area,name,size=''){
    const en=this.language==='en',words=en?['Small','Medium','Large','Full width']:['Klein','Mittel','Groß','Volle Breite']
    return `<div class="segment" role="group" aria-label="${en?'Size':'Größe'} · ${name}">${homeSizes.map((s,i)=>`<button data-home-size="${s}" data-key="${esc(area)}" aria-pressed="${s===size}" title="${words[i]}" aria-label="${words[i]} · ${name}">${s.toUpperCase()}</button>`).join('')}</div>`
  }
  roomTile(room,size='m'){
    const en=this.language==='en',id=esc(room.area),name=esc(room.name),big=['l','xl'].includes(size),zones=room.zones.map(i=>this.data.zones[i])
    const facts=this.roomFacts(room,{s:3,m:4}[size]||8,big)
    const motion=this.roomMotion(room),did=motion&&!motion.on?{text:this.motionText(motion)}:this.roomWatch(room)
    const mode=did.blocked?['robot-outline',en?'Blocked':'Gesperrt']:motion?null:zones.some(z=>z.auto)?['robot-outline',en?'Automatic':'Automatik']:zones.some(z=>z.trial)?['flask-outline','Simulation']:null
    const scenes=big?this.roomScenes(room).filter(s=>!room.view.hidden.includes(s.key)).slice(0,size==='xl'?6:3):[]
    return `<article class="roomTile size-${size}" data-tile="${id}">
      <button class="tilePhoto" data-area-open="${id}" tabindex="-1" aria-hidden="true" style="${photoStyle(this.imageChoice(room.area)||photoDefaults)}">${this.roomThumb(room.area)}</button>
      <div class="tileTop"><span class="tag" data-tile-count></span>${motion?this.motionSwitch(room,motion):''}${mode&&(size!=='s'||did.blocked)?`<span class="tag ${did.blocked?'held':''}">${icon(mode[0])}${mode[1]}</span>`:''}${this.roomReadings(room).paused?`<span class="tag">${en?'Paused':'Pausiert'}</span>`:''}<span class="grow"></span>
        ${room.shown.length?`<button class="round" data-area-power="${id}" aria-label="${en?'Room light':'Raumlicht'} · ${name}">${icon('power')}</button>`:''}</div>
      <div class="tileBody"><button class="tileName" data-area-open="${id}" aria-label="${en?'Open room':'Raum öffnen'} · ${name}">${name}</button>
        ${did.text&&size!=='s'?`<small class="tileDid">${did.text}</small>`:''}
        ${facts.length?`<div class="tileFacts">${facts.map(f=>`<span class="${f.alert?'alert':''}" title="${f.label} · ${f.from}">${icon(f.icon)}${esc(f.text)}</span>`).join('')}</div>`:''}
        ${scenes.length?`<div class="tileScenes">${scenes.map(s=>`<button ${s.preset?`data-run="${s.preset}"`:`data-scene="${esc(s.scene)}"`}>${s.preset?this.sceneDots(s.items):icon('palette-outline')}<span>${esc(s.name)}</span></button>`).join('')}</div>`:''}
        ${room.shown.some(l=>this.capabilities(l).dim)?`<div class="tileDim"><input type="range" min="1" max="100" data-area-dim="${id}" aria-label="${en?'Room brightness':'Raumhelligkeit'} · ${name}"><output></output></div>`:''}</div></article>`
  }
  quoted(text){return this.language==='en'?'“'+text+'”':'„'+text+'“'}
  dayTime(time){
    const en=this.language==='en',day=time.slice(0,10),now=new Date(),of=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
    const clock=time.slice(11,16)+(en?'':' Uhr'),before=new Date(now);before.setDate(now.getDate()-1)
    if(day===of(now))return clock
    if(day===of(before))return (en?'yesterday, ':'gestern, ')+clock
    return new Date(day+'T12:00').toLocaleDateString(en?'en-GB':'de',{day:'numeric',month:'long'})+', '+clock
  }
  // Why the automation switched, in words anybody understands. Rule names belong to the user and stay as they are.
  switchReason(x){
    const t=(de,en)=>this.language==='en'?en:de,reason=x.reason||''
    if(/^Nachlauf/.test(reason))return t('weil niemand mehr da war','because nobody was there any more')
    if(reason==='Tageslicht ausreichend')return t('weil es hell genug war','because it was bright enough')
    if(/^(Präsenz|Nachtlicht|Tagesprofil|Konstantlicht)/.test(reason)&&x.presence==='on')return t('weil jemand da war','because somebody was there')
    return esc(this.decisionText(reason,x.priority))
  }
  roomWatch(room){
    // One line per room: what the automation did, or which rule keeps it from working.
    const t=(de,en)=>this.language==='en'?en:de,rows=room.zones.map(i=>this.data.details?.[i]?.watch).filter(Boolean)
    const blocked=rows.find(w=>w.blocked)?.blocked,today=rows.reduce((n,w)=>n+w.today,0),more=rows.some(w=>w.more)
    const last=rows.map(w=>w.last).filter(Boolean).sort((a,b)=>b.time.localeCompare(a.time))[0]
    if(blocked)return {blocked,text:t('Gesperrt durch ','Blocked by ')+this.quoted(esc(blocked.rule))}
    if(today)return {text:t(`Heute ${more?'über ':''}${today}-mal von selbst an`,`Switched on by itself ${more?'more than ':''}${today} ${today===1?'time':'times'} today`)+(last?t(', zuletzt ',', last at ')+this.dayTime(last.time):'')}
    return {text:last?t('Zuletzt geschaltet: ','Last switched: ')+this.dayTime(last.time):''}
  }
  quietBlocks(){return this.data.zones.filter((z,i)=>this.data.details?.[i]?.watch?.blocked?.quiet).map(z=>z.name)}
  blockCause(z,name){
    // Which parts of the rule hold right now. A single helper that is the only cause can be switched right here.
    const rule=(z.rules||[]).find(r=>r.name===name)
    if(!rule)return {}
    const leaves=[rule.when,...(rule.conditions||[])].filter(Boolean).flatMap(function flat(c){return c.conditions?c.conditions.flatMap(flat):[c]})
    const met=leaves.filter(c=>c.entity&&this.conditionNow(c,z.trialOptional||'')===true),only=met.length===1?met[0]:null
    const helper=only&&!only.attr&&only.entity.startsWith('input_boolean.')&&['on','off'].includes(this.h.states[only.entity]?.state)?only.entity:''
    return {helper,texts:met.map(c=>this.conditionText(c,{now:false}))}
  }
  blockNotes(){
    // Zones of one room that wait for the same rule are one notice.
    const t=(de,en)=>this.language==='en'?en:de,groups=new Map()
    this.data.zones.forEach((z,i)=>{
      const b=this.data.details?.[i]?.watch?.blocked
      if(!b||b.quiet)return
      const area=this.zoneRoom(i),key=JSON.stringify([area||z.name,b.rule]),g=groups.get(key)
      if(g){g.zones.push(i);g.visits=Math.max(g.visits,b.visits);if(b.since<g.since)g.since=b.since}
      else groups.set(key,{area,rule:b.rule,zones:[i],visits:b.visits,since:b.since})
    })
    this.blocks=[...groups.values()]
    return this.blocks.map((g,n)=>{
      const zones=g.zones.map(i=>this.data.zones[i]),{helper='',texts=[]}=this.blockCause(zones[0],g.rule),on=helper&&this.h.states[helper].state==='on'
      const place=g.area&&this.rooms.get(g.area)?.name||zones.map(z=>z.name).join(', '),day=this.dayTime(g.since).replace(/, [^,]*$/,'')
      return `<article class="blockNote">${icon('robot-outline')}<div><h2>${esc(place)} · ${t('Licht geht nicht von selbst an','Light does not turn on by itself')}</h2>
        <p>${t('Die Regel','The rule')} ${this.quoted(esc(g.rule))} ${t('sperrt die Automatik.','blocks the automation.')}${texts.length?' '+t('Gerade trifft zu: ','Right now: ')+texts.join(', ')+'.':''}
        ${t(`Seit ${day} war ${g.visits}-mal jemand da, ohne dass das Licht von selbst anging.`,`Since ${day} somebody was there ${g.visits} times and the light never turned on by itself.`)}</p>
        <div>${helper?`<button class="active" data-block="${n}|switch|${esc(helper)}">${t('','Turn '+(on?'off ':'on '))}${this.quoted(this.name(helper))}${t(on?' ausschalten':' einschalten','')}</button>`:''}
        <button data-block="${n}|rule">${t('Regel ansehen','View the rule')}</button><button data-block="${n}|quiet">${t('Ist Absicht','This is intended')}</button></div></div></article>`
    }).join('')
  }
  async blockAction(value){
    const [n,action,entity]=value.split('|'),g=this.blocks?.[n],t=(de,en)=>this.language==='en'?en:de
    if(!g)return
    if(action==='rule'){this.focusZone=this.data.zones[g.zones[0]].name;this.openArea=null;this.sub=2;this.scrollTop=0;return this.load()}
    if(action==='quiet')await this.h.callWS({type:'light_captain/quiet',zones:g.zones.map(i=>this.data.zones[i].name),rule:g.rule})
    if(action==='switch'){
      await this.h.callService('input_boolean',this.h.states[entity]?.state==='on'?'turn_off':'turn_on',{entity_id:entity})
      // The new state arrives a moment later.
      await new Promise(done=>setTimeout(done,400))
    }
    await this.load()
  }
  roomEditTile(room,visible,first,last,size){
    const en=this.language==='en',id=esc(room.area),name=esc(room.name),n=room.lamps.length
    return `<article class="roomTile editing size-${size} ${visible?'':'off'}" ${room.area?`data-sort="room" data-key="${id}"`:''}>
      <span class="tilePhoto" style="${photoStyle(this.imageChoice(room.area)||photoDefaults)}">${this.roomThumb(room.area)}</span>
      <div class="tileTop">${room.area?`<span class="handle" data-handle title="${en?'Drag to move':'Ziehen zum Verschieben'}">${icon('drag')}</span>`:''}
        <div class="tileId"><strong>${name}</strong><small>${n} ${n===1?(en?'light':'Leuchte'):(en?'lights':'Leuchten')} · ${visible?(en?'Shown':'Sichtbar'):(en?'Hidden':'Ausgeblendet')}</small></div>
        ${this.h.areas?.[room.area]?`<button class="round" data-photo="${id}" title="${en?'Change picture':'Bild ändern'}" aria-label="${en?'Change picture':'Bild ändern'} · ${name}">${icon('pencil-outline')}</button>`:''}
        <button class="round" data-home-show="${id}" aria-pressed="${visible}" aria-label="${en?'Show':'Anzeigen'} · ${name}">${icon(visible?'eye-outline':'eye-off-outline')}</button></div>
      <div class="tileTools">${room.area?`<button data-home-move="room,-1" data-key="${id}" ${first?'disabled':''} aria-label="${en?'Move earlier':'Nach vorn'} · ${name}">${icon('arrow-up')}</button>
        <button data-home-move="room,1" data-key="${id}" ${last?'disabled':''} aria-label="${en?'Move later':'Nach hinten'} · ${name}">${icon('arrow-down')}</button>`:''}<span class="grow"></span>${this.sizeButtons(room.area,name,size)}</div></article>`
  }
  cardHead(key,extra=''){
    const [label,glyph]=this.homeLabels().widgets[key]
    return `<div class="chead"><span class="cico">${icon(glyph)}</span><h2>${label}</h2><span class="grow"></span>${extra}</div>`
  }
  zoneRoom(i){return [...this.rooms.values()].find(r=>r.zones.includes(i))?.area||''}
  notices(){
    const en=this.language==='en',rows=[]
    for(const room of this.rooms.values()){
      const n=room.shown.filter(id=>!this.capabilities(id).online).length
      if(n)rows.push([`data-area-open="${esc(room.area)}"`,'lightbulb-off-outline',esc(room.name),
        n+' '+(n===1?(en?'light':'Leuchte'):(en?'lights':'Leuchten'))+(en?' unavailable':' nicht erreichbar')])
    }
    this.data.zones.forEach((z,i)=>{
      const d=this.data.details?.[i]||{},open=this.guest?`data-area-open="${esc(this.zoneRoom(i))}"`:`data-open="${i}"`
      if(d.conflicts?.length)rows.push([open,'robot-outline',esc(z.name),(en?'Blocked by ':'Gesperrt durch ')+d.conflicts.map(id=>this.name(id)).join(', ')])
      if(d.suspended||d.remaining)rows.push([open,'history',esc(z.name),(en?'Automation paused':'Automatik pausiert')+(d.remaining?' · '+Math.ceil(d.remaining/60)+' min':'')])
      for(const row of d.long_running||[])rows.push([open,'lightbulb-group-outline',this.name(row.id),(en?'On for ':'An seit ')+Math.floor(row.minutes/60)+' h '+row.minutes%60+' min'])
    })
    return rows
  }
  homeRoomsCard(view){
    const en=this.language==='en',config=this.overviewConfig(),size=r=>this.roomSize(r.area,config,view.all)
    if(this.homeEdit){
      const empty=Object.values(this.h.areas||{}).filter(a=>!this.rooms.has(a.area_id)).map(a=>esc(a.name))
      return `<article>${this.cardHead('rooms',`<small>${view.shown.length} ${en?'of':'von'} ${view.all.length+(view.loose?1:0)} ${en?'shown':'sichtbar'}</small><small>${en?'All rooms':'Alle Räume'}</small>${this.sizeButtons('*',en?'All rooms':'Alle Räume')}`)}
        <div class="roomWrap"><div class="roomGrid">${view.all.map((r,i)=>this.roomEditTile(r,!view.hidden.has(r.area),!i,i===view.all.length-1,size(r))).join('')}${view.loose?this.roomEditTile(view.loose,view.shown.includes(view.loose),0,0,size(view.loose)):''}</div></div>
        ${empty.length?`<p class="quiet">${en?'Not listed because Home Assistant has no lights there':'Nicht aufgeführt, weil dort in Home Assistant keine Leuchten sind'} · ${empty.join(', ')}</p>`:''}</article>`
    }
    const floors=[...new Set(view.shown.map(r=>r.floor))].filter(f=>this.h.floors?.[f])
    if(!floors.includes(this.homeFloor))this.homeFloor=''
    const query=(this.search||'').trim().toLowerCase()
    const found=view.shown.filter(r=>(!this.homeFloor||r.floor===this.homeFloor)&&(!query||r.name.toLowerCase().includes(query)))
    const list=this.allRooms?found:found.slice(0,24),hidden=view.all.filter(r=>view.hidden.has(r.area)).length
    const loose=view.loose&&!view.shown.includes(view.loose)?view.loose.lamps.length:0
    const pills=floors.length>1?`<div class="segment" role="group" aria-label="${en?'Floor':'Etage'}">${[['',en?'All':'Alle'],...floors.map(f=>[f,this.h.floors[f].name])].map(([f,n])=>
      `<button data-home-floor="${esc(f)}" aria-pressed="${f===this.homeFloor}">${esc(n)}</button>`).join('')}</div>`:''
    const find=view.shown.length>12?`<input id="find" type="search" aria-label="${en?'Find a room':'Raum suchen'}" placeholder="${en?'Find a room':'Raum suchen'}" value="${esc(this.search)}">`:''
    const message=this.guest&&!view.shown.length?(en?'There are no rooms here yet. An administrator sets them up in Light Captain.':'Hier gibt es noch keine Räume. Das richtet ein Administrator in Light Captain ein.'):!this.rooms.size?(en?'No lights found yet. Rooms appear here as soon as Home Assistant knows a light in them.':'Noch keine Leuchten gefunden. Räume erscheinen hier, sobald Home Assistant eine Leuchte darin kennt.'):
      !view.shown.length?(en?'All rooms are hidden. Show them again under Settings, Edit overview.':'Alle Räume sind ausgeblendet. Unter Einstellungen, Übersicht bearbeiten kannst du sie wieder anzeigen.'):
      !list.length?(en?'No matching room':'Kein passender Raum'):''
    const quiet=this.guest?[]:[hidden?hidden+' '+(en?(hidden===1?'room hidden':'rooms hidden'):(hidden===1?'Raum ausgeblendet':'Räume ausgeblendet')):'',
      loose?`<button class="linkish" data-area-open="">${loose} ${en?(loose===1?'light without a room':'lights without a room'):(loose===1?'Leuchte ohne Raum':'Leuchten ohne Raum')}</button>`:''].filter(Boolean)
    return `<article>${this.cardHead('rooms',pills+find)}<div class="roomWrap"><div class="roomGrid">${list.map(r=>this.roomTile(r,size(r))).join('')}</div></div>
      ${message?`<p>${message}</p>`:''}
      ${list.length<found.length?`<button data-home-all="1">${en?'Show all':'Alle anzeigen'} · ${found.length}</button>`:''}
      ${quiet.length?`<p class="quiet">${quiet.join(' · ')}</p>`:''}</article>`
  }
  // Every button of the quick actions in the order the administrator chose, hidden ones included. New ones go to the end.
  quickList(items=[...(this.studio?.quickItems()||[]),...this.quickBuiltIn()]){
    const order=new Map((this.studio?.quick.order||[]).map((key,i)=>[key,i])),place=q=>q.key.startsWith('scene:')?-1:order.get(q.key)??order.size
    return items.sort((a,b)=>place(a)-place(b))
  }
  quickBuiltIn(){
    const en=this.language==='en',modes=[...new Set(this.data.zones.map(z=>z.mode).filter(Boolean))]
    return [{key:'rooms:off',label:en?'Shown rooms off':'Angezeigte Räume aus',icon:'lightbulb-off-outline',attrs:'data-all="off"'},
      {key:'rooms:on',label:en?'Shown rooms on':'Angezeigte Räume an',icon:'lightbulb-group-outline',attrs:'data-all="on"'},
      ...modes.flatMap(id=>(this.h.states[id]?.attributes?.options||[]).filter(m=>['Nacht','Abwesend','Reinigung','Filmabend','Normal'].includes(m))
        .map(m=>({key:`mode:${id}=${m}`,label:`${this.name(id)} · ${m}`,icon:'play-outline',attrs:`data-mode="${m}" data-source="${esc(id)}"`})))]
  }
  quickButtons(items){
    const hidden=new Set(this.studio?.quick.hidden)
    return this.quickList(items).filter(q=>!hidden.has(q.key)).map(q=>q.html||`<button ${q.attrs} ${q.active===undefined?'':`aria-pressed="${q.active}"`}>${icon(q.icon)}<span>${q.label}</span></button>`).join('')
  }
  homeWidget(key,config,view){
    const en=this.language==='en'
    if(key==='metrics'){
      const labels=this.homeLabels().kpis
      return this.metricTiles(config.kpis)+(this.homeEdit?`<article><p>${en?'Tap to choose the figures. The number shows the position.':'Kennzahlen zum Ein- oder Ausblenden antippen. Die Zahl zeigt die Position.'}</p><div class="chips">${homeKpis.map(k=>{
        const n=config.kpis.indexOf(k)
        return `<button class="pill" data-home-kpi="${k}" aria-pressed="${n>=0}">${n>=0?`<b>${n+1}</b>`:icon('plus')}<span>${labels[k]}</span></button>`
      }).join('')}</div></article>`:'')
    }
    if(key==='rooms')return this.homeRoomsCard(view)
    if(key==='actions'){
      const buttons=this.quickButtons(),edit=this.guest||!this.studio?'':`<button data-st="open|9|quick" aria-label="${en?'Edit quick actions':'Schnellzugriff bearbeiten'}">${icon('pencil-outline')}${en?'Edit':'Bearbeiten'}</button>`
      return `<article>${this.cardHead(key,edit)}${buttons?`<div class="quick">${buttons}</div>`:`<p>${en?'All buttons are hidden.':'Alle Knöpfe sind ausgeblendet.'}</p>`}</article>`
    }
    if(key==='notices'){
      const rows=this.notices().map(([target,glyph,name,text])=>`<button class="line" ${target}>${icon(glyph)}<span><strong>${name}</strong><small>${text}</small></span>${icon('chevron-right')}</button>`)
      return `<article>${this.cardHead(key)}${rows.slice(0,6).join('')||`<p>${en?'Nothing needs your attention.':'Zurzeit gibt es nichts zu beachten.'}</p>`}
        ${rows.length>6?`<details><summary>${en?'More':'Weitere'} · ${rows.length-6}</summary>${rows.slice(6).join('')}</details>`:''}</article>`
    }
    const ids=Object.entries(this.data.lightProfiles||{}).filter(([id,p])=>p.favorite&&this.h.states[id]).map(([id])=>id)
    const scenes=this.studio?.favorites()||''
    return `<article>${this.cardHead('favorites')}${scenes}${ids.slice(0,24).map(id=>this.row(id)).join('')||scenes&&' '||
      `<p>${this.guest?(en?'No favorites chosen yet.':'Noch keine Favoriten ausgewählt.'):en?'Mark lights as favorites under All lights to control them here.':'Markiere Leuchten unter „Alle Leuchten“ als Favorit, um sie hier zu bedienen.'}</p>`}</article>`
  }
  dashboard(){
    const en=this.language==='en',config=this.overviewConfig(),view=this.homeRooms(config),labels=this.homeLabels().widgets,edit=!!this.homeEdit
    const missing=homeWidgets.filter(k=>!config.widgets.includes(k)).map(k=>`<button class="pill" data-home-add="${k}">${icon('plus')}<span>${labels[k][0]}</span></button>`).join('')
    const bar=edit?`<article class="homeBar"><div class="chead"><span class="cico">${icon('view-dashboard-edit-outline')}</span><h2>${en?'Edit overview':'Übersicht bearbeiten'}</h2><span class="grow"></span>
        <button data-home="reset">${icon('restore')}${en?'Default':'Zurücksetzen'}</button><button data-home="cancel">${en?'Discard':'Verwerfen'}</button>
        <button class="active" data-home="save">${icon('content-save')}${en?'Save':'Speichern'}</button></div>
      <p>${en?'S, M, L and XL set the size of a room, the fractions set the width of a section. Use the eye to show or hide a room. Drag by the handle or use the arrows to reorder. The pencil changes the picture. The layout is stored in Home Assistant and applies on every device.':'S, M, L und XL ändern die Größe eines Raums, die Brüche die Breite eines Bausteins. Mit dem Auge blendest du einen Raum ein oder aus. Zum Verschieben am Griff ziehen oder die Pfeile verwenden. Der Stift ändert das Bild. Die Ansicht wird in Home Assistant gespeichert und gilt auf allen Geräten.'}</p>
      <h3>${en?'Add a section':'Baustein hinzufügen'}</h3>
      <div class="chips">${missing||`<small>${en?'All sections are on the page.':'Alle Bausteine sind bereits auf der Seite.'}</small>`}</div></article>`:''
    // House mode and key figures stay on top, a notice follows right below them.
    const notes=edit||this.guest?'':this.blockNotes(),figures=config.widgets[0]==='metrics'
    const body=config.widgets.map((k,i)=>{
      const content=this.homeWidget(k,config,view),name=labels[k][0],width=homeWidth(config,k)
      if(!edit)return `<div class="dashWidget w-${k} width-${width}">${content}</div>${notes&&figures&&!i?`<div class="dashWidget width-full">${notes}</div>`:''}`
      return `<div class="dashWidget editing w-${k} width-${width}" data-sort="widget" data-key="${k}"><div class="wtools"><span class="handle" data-handle title="${en?'Drag to move':'Ziehen zum Verschieben'}">${icon('drag')}</span><strong>${name}</strong><span class="grow"></span>
        <div class="segment" role="group" aria-label="${en?'Width':'Breite'} · ${name}">${homeWidths.map((w,j)=>`<button data-home-width="${w}" data-key="${k}" aria-pressed="${w===width}" aria-label="${(en?['One third','Half','Two thirds','Full width']:['Ein Drittel','Halbe Breite','Zwei Drittel','Volle Breite'])[j]} · ${name}">${['⅓','½','⅔',en?'Full':'Voll'][j]}</button>`).join('')}</div>
        <button data-home-move="widget,-1" data-key="${k}" ${i?'':'disabled'} aria-label="${en?'Move up':'Nach oben'} · ${name}">${icon('arrow-up')}</button>
        <button data-home-move="widget,1" data-key="${k}" ${i<config.widgets.length-1?'':'disabled'} aria-label="${en?'Move down':'Nach unten'} · ${name}">${icon('arrow-down')}</button>
        <button data-home-remove="${k}" aria-label="${en?'Remove':'Entfernen'} · ${name}">${icon('close')}</button></div>${['metrics','rooms'].includes(k)?content:`<div inert>${content}</div>`}</div>`
    }).join('')
    const empty=!config.widgets.length&&!edit?`<article><p>${this.guest?(en?'The overview is empty. An administrator can add sections.':'Die Übersicht ist leer. Ein Administrator kann Bausteine hinzufügen.'):en?'The overview is empty. Add sections under Settings, Edit overview.':'Die Übersicht ist leer. Unter Einstellungen, Übersicht bearbeiten kannst du Bausteine hinzufügen.'}</p></article>`:''
    const guided=[...this.rooms.values()].some(r=>r.lamps.length)
    const first=!this.data.zones.length&&!edit&&!this.guest?`<article class="firstZone"><h2>${en?'Set up automatic light':'Lichtautomatik einrichten'}</h2>
      <p>${en?'You can control rooms right away. The assistant adds motion, evening light and scenes in four short steps.':'Räume kannst du sofort bedienen. Der Assistent ergänzt in vier kurzen Schritten Bewegung, Abendlicht und Szenen.'}</p>
      ${guided?`<button class="active" data-su="open">${icon('auto-fix')}${en?'Start setup':'Einrichtung starten'}</button>`:''}
      <button ${guided?'':'class="active"'} data-edit="-1">＋ ${en?'Set up zone':'Zone einrichten'}</button></article>`:''
    return bar+(edit?'':this.setupTrial()+'<div data-house></div>'+(notes&&!figures?notes:''))+`<div class="dash">${body}</div>`+empty+(this.guest&&!config.widgets.includes('actions')?this.guest.house():'')+first
  }
  studioPage(key){
    return this.studio?.page(key)||`<article><p>${this.language==='en'?'This page is available once Home Assistant has restarted after the update.':'Diese Seite ist verfügbar, sobald Home Assistant nach dem Update neu gestartet wurde.'}</p></article>`
  }
  householdCard(){
    const en=this.language==='en',on=!!this.data.household,{page='overview',analysis=false}=this.data.householdView||{}
    const pages=[['overview',en?'Overview':'Übersicht'],['simple',en?'Plain page':'Einfache Seite']]
    const about=page==='overview'?(en?'Users see the overview as you arranged it, with rooms, lights and scenes. Everything for editing is missing.':'Benutzer sehen die Übersicht so, wie du sie eingerichtet hast, mit Räumen, Leuchten und Szenen. Alles zum Bearbeiten fehlt.'):
      (en?'Users see one card per zone with light, brightness, released scenes and pausing the automation.':'Benutzer sehen je Zone eine Karte mit Licht, Helligkeit, freigegebenen Szenen und dem Pausieren der Automatik.')
    return `<article class="householdCard"><h2>${en?'Use by the household':'Bedienung im Haushalt'}</h2>
      <p>${en?'Only administrators change settings. Here you decide whether users without administrator rights may use the light, and what they see. The same release shows the scenes in 3D Captain to them and lets them use the actions of Light Captain.':'Einstellungen ändern nur Administratoren. Hier legst du fest, ob Benutzer ohne Admin-Rechte das Licht bedienen dürfen und was sie dabei sehen. Mit derselben Freigabe sehen sie auch die Szenen in 3D Captain und dürfen die Aktionen von Light Captain nutzen.'}</p>
      <button data-household="toggle" aria-pressed="${on}" class="${on?'active':''}">${on?(en?'Released · withdraw':'Freigegeben · zurücknehmen'):(en?'Release for the household':'Für den Haushalt freigeben')}</button>
      <button data-household="show">${en?'Look at the page':'Seite ansehen'}</button>
      ${on?`<div class="choice"><strong>${en?'Page for users':'Seite für Benutzer'}</strong><div class="segment" role="group" aria-label="${en?'Page for users':'Seite für Benutzer'}">${pages.map(([k,n])=>`<button data-household="page|${k}" aria-pressed="${k===page}">${n}</button>`).join('')}</div></div><p>${about}</p>
      ${page==='overview'?`<div class="choice"><button data-household="analysis" role="switch" aria-checked="${analysis}" aria-pressed="${analysis}">${icon('chart-line')}${analysis?(en?'Analysis is shown':'Analyse wird gezeigt'):(en?'Show analysis':'Analyse zeigen')}</button></div><p>${en?'Power, running times, consumption and costs per zone.':'Leistung, Laufzeiten, Verbrauch und Kosten je Zone.'}</p>`:''}`:''}</article>`
  }
  settingsBack(){return `<div class="roomBar"><button class="back" data-tab="9">${icon('arrow-left')}${this.language==='en'?'Settings':'Einstellungen'}</button></div>`}
  settingsPage(){
    const t=(de,en)=>this.language==='en'?en:de,linked=this.data.captains.map(captainName),quiet=this.quietBlocks().length
    const line=(target,glyph,name,text)=>`<button class="line" ${target}>${icon(glyph)}<span><strong>${name}</strong><small>${esc(text)}</small></span>${icon('chevron-right')}</button>`
    const group=(title,lines)=>`<article class="settingsList"><h2>${title}</h2>${lines.filter(Boolean).join('')}</article>`
    return `<div class="settingsGroups">${group(t('Automatik','Automation'),[
        line('data-tab="8"','layers-outline',t('Zonen','Zones'),t('Welche Leuchten gemeinsam schalten und worauf sie reagieren','Which lights switch together and what they react to')),
        line('data-tab="7"','robot-outline',t('Automationen','Automations'),t('Regeln, Sonderfunktionen und Vorlagen','Rules, special functions and templates')),
        this.studio?.modesLine(line),
        line('data-tab="10"','palette-outline',t('Szenen & Profile','Scenes & profiles'),t('Szenen, Tagesverläufe und Lichtbereiche','Scenes, daily curves and light areas')),
        line('data-su="open"','auto-fix',t('Einrichtungsassistent','Setup assistant'),t('Automatisches Licht Raum für Raum einrichten','Set up automatic light room by room'))])}
      ${group(t('Übersicht','Overview'),[
        line('data-home="edit"','view-dashboard-edit-outline',t('Übersicht bearbeiten','Edit overview'),t('Größe, Reihenfolge und Bilder von Räumen und Bausteinen','Size, order and pictures of rooms and sections')),
        this.studio?.quickLine(line),
        line('data-tab="1"','lightbulb-group-outline',t('Alle Leuchten','All lights'),t('Einzelne Leuchten, Favoriten und Lichtgruppen','Single lights, favorites and light groups')),
        this.data.captains.includes('fab3d')&&line('data-tab="6"','floor-plan',t('Raumkarte','Floor plan'),t('Beleuchtung im Grundriss von 3D Captain','Lighting on the floor plan of 3D Captain')),
        quiet&&line('data-quiet-back="1"','eye-outline',t('Hinweise wieder zeigen','Show notices again'),t(quiet===1?'1 Sperre ist als Absicht markiert':quiet+' Sperren sind als Absicht markiert',quiet===1?'1 block is marked as intended':quiet+' blocks are marked as intended'))])}
      ${group(t('Auswertung und Verbund','Evaluation and connections'),[
        line('data-tab="3"','chart-line',t('Analyse','Analysis'),t('Verbrauch, Kosten, Laufzeiten und Empfehlungen','Consumption, costs, running times and suggestions')),
        line('data-tab="5"','heart-pulse',t('Diagnose','Diagnostics'),t('Erreichbarkeit, Hinweise und Simulator','Availability, findings and simulator')),
        line('data-tab="2"','link-variant','Captain Connect',linked.length?t('Gefunden: ','Found: ')+linked.join(', '):t('Austausch mit anderen Captain-Plugins','Exchange with other Captain plugins'))])}
      ${this.studio?.data?group(t('Feineinstellung','Fine tuning'),[this.studio.settingsLines(line)]):''}</div>
    ${this.householdCard()}
    <article><h2>Sicherung</h2><p>Die Sicherung enthält private Namen, Geräte, Leuchtenprofile, Gruppen, Regeln, Bildzuordnungen sowie die Ansicht von Übersicht und Räumen. Für Bilddateien zusätzlich Home Assistant sichern. Zum Weitergeben bei der Zone „Neutrale Vorlage speichern“ verwenden.</p><button data-backup="yes">Private Sicherung exportieren</button>
    <label>Wiederherstellen <input id="restore" type="file" accept=".json"></label></article>`
  }
  roomView(area){
    if(this.roomEdit?.area===area)return this.roomEdit
    const v=this.data.roomViews?.[area],list=x=>Array.isArray(x)?x.filter(k=>typeof k==='string'):[]
    return {hidden:list(v?.hidden),scenes:list(v?.scenes)}
  }
  roomValues(room){
    // Own zones speak for presence and light, the other Captains for climate and shutters.
    // The sensors chosen for the area in Home Assistant fill the gaps.
    const en=this.language==='en',read=this.roomReadings(room),live=this.values?.[room.area]||{},area=this.h.areas?.[room.area]||{}
    const number=v=>v.toLocaleString(en?'en':'de',{maximumFractionDigits:1})
    const amount=v=>number(v.value)+(v.unit?' '+v.unit:'')
    const sensor=id=>{
      const s=this.h.states[id],value=parseFloat(s?.state)
      return Number.isFinite(value)?{value,unit:s.attributes?.unit_of_measurement||''}:null
    }
    const origin=v=>CAPTAINS[v.source]?.[0]||(v.source?'Captain Connect':'Home Assistant')
    const rows=[],add=(key,label,glyph,text,short='',from='Light Captain',alert=false)=>rows.push({key,label,icon:glyph,text,short,from,alert})
    const temp=live.temperature||sensor(area.temperature_entity_id),wet=live.humidity||sensor(area.humidity_entity_id)
    if(temp)add('temperature',en?'Temperature':'Temperatur','thermometer',amount(temp),amount(temp),origin(temp))
    if(live.window)add('window',en?'Window':'Fenster','window-open-variant',live.window.value?(en?'Open':'Offen'):(en?'Closed':'Zu'),live.window.value?(en?'Window open':'Fenster offen'):'',origin(live.window),live.window.value)
    if(read.presence){
      const text=read.presence==='on'?(en?'Occupied':'Belegt'):(en?'Free':'Frei')
      add('presence',en?'Presence':'Präsenz','motion-sensor',text,text)
    }
    if(read.lux!=null)add('lux',en?'Illuminance':'Lichtmessung','white-balance-sunny',read.lux+' lx',read.lux+' lx')
    if(wet)add('humidity',en?'Humidity':'Luftfeuchte','water-percent',amount(wet),(en?'Humidity ':'Feuchte ')+amount(wet),origin(wet))
    if(live.target)add('target',en?'Set temperature':'Sollwert','thermostat',amount(live.target),(en?'Set ':'Soll ')+amount(live.target),origin(live.target))
    if(live.heating)add('heating',en?'Heating':'Heizung','radiator',live.heating.value?(en?'Heating':'Heizt'):(en?'Idle':'Ruht'),live.heating.value?(en?'Heating':'Heizt'):'',origin(live.heating))
    const cover=live.shutter||live.cover
    if(cover){
      const words=en?{open:'open',closed:'closed',opening:'opening',closing:'closing',partly:'partly open'}:{open:'offen',closed:'zu',opening:'öffnet',closing:'schließt',partly:'teilweise offen'}
      const text=live.shutter?number(live.shutter.value)+(en?' % open':' % offen'):words[live.cover.value]
      if(text)add('shutter',en?'Shutter':'Rollladen','window-shutter',text[0].toUpperCase()+text.slice(1),(en?'Shutter ':'Rollladen ')+text,origin(cover))
    }
    if(read.watts!=null)add('power',en?'Light power':'Lichtleistung','flash-outline',number(read.watts)+' W',number(read.watts)+' W')
    return rows
  }
  roomFacts(room,limit=4,all=false){
    // Values without a short form, such as a closed window, only appear where there is space.
    return this.roomValues(room).filter(v=>(all||v.short)&&!room.view.hidden.includes('value:'+v.key)).slice(0,limit)
      .map(v=>({...v,text:(['window','target','heating'].includes(v.key)?v.short||v.label+' '+v.text.toLowerCase():v.text).replaceAll(' ','\u00a0')}))
  }
  shortName(full,room){
    // Bridges often put the room in front of every name.
    const rest=room.area&&full.toLowerCase().startsWith(room.name.toLowerCase()+' ')?full.slice(room.name.length).replace(/^[\s·:|,-]+/,''):''
    return rest||full
  }
  lampName(id,room){
    return esc(this.shortName(this.data.lightProfiles?.[id]?.alias||this.h.states[id]?.attributes?.friendly_name||id,room))
  }
  roomScenes(room){
    const zones=this.data.zones,entities=this.h.entities||{},lamps=new Set(room.lamps),list=[]
    for(const i of room.zones)(zones[i].presets||[]).forEach((p,j)=>list.push({key:'preset:'+zones[i].name+'/'+p.name,name:p.name,zone:zones[i].name,preset:i+','+j,items:p.items||[]}))
    // Zones of one room often use the same names, such as Evening. Then the zone tells them apart.
    const twice=new Set(list.map(s=>s.name).filter((n,i,all)=>all.indexOf(n)!==i))
    for(const s of list)if(twice.has(s.name))s.name+=' · '+this.shortName(s.zone,room)
    const ids=new Set(room.zones.flatMap(i=>zones[i].scenes||[]))
    for(const [id,s] of Object.entries(this.h.states)){
      if(!room.area||!id.startsWith('scene.')||entities[id]?.hidden||entities[id]?.hidden_by)continue
      const place=this.location(id)
      if(place===room.area){ids.add(id);continue}
      if(place||!Array.isArray(s.attributes?.entity_id))continue
      // A scene without an area belongs here when it only touches lamps of this room.
      const lights=this.leafTargets(s.attributes.entity_id)
      if(lights.length&&lights.every(l=>lamps.has(l)))ids.add(id)
    }
    for(const id of room.view.scenes)ids.add(id)
    const found=[...ids].filter(id=>this.h.states[id]).map(id=>{
      return {key:id,name:this.shortName(this.h.states[id].attributes?.friendly_name||id,room),scene:id}
    })
    return [...list,...found.sort((a,b)=>a.name.localeCompare(b.name,this.language))]
  }
  sceneDots(items){
    const colors=[...new Set(items.filter(x=>x.level).map(x=>/^#[a-f0-9]{6}$/i.test(x.color)?x.color:x.kelvin?kelvinColor(x.kelvin):'#ffca70'))].slice(0,3)
    return colors.length?`<span class="dots">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`:icon('palette-outline')
  }
  sceneChip(s,edit,hidden){
    const en=this.language==='en',name=esc(s.name)
    if(edit){
      const on=!hidden.has(s.key)
      return `<button class="pill" data-room-show="${esc(s.key)}" aria-pressed="${on}">${icon(on?'eye-outline':'eye-off-outline')}<span>${name}</span></button>`
    }
    return s.preset?`<span class="sceneChip"><button data-run="${s.preset}" title="${esc(s.zone)}">${this.sceneDots(s.items)}<span>${name}</span></button>${this.guest?'':`<button data-preset="${s.preset}" aria-label="${en?'Edit scene':'Szene bearbeiten'} · ${name}">${icon('pencil-outline')}</button>`}</span>`:
      `<span class="sceneChip"><button data-scene="${esc(s.scene)}">${icon('palette-outline')}<span>${name}</span></button></span>`
  }
  lampTile(id,room,edit,hidden){
    const en=this.language==='en',name=this.lampName(id,room),glyph=fixtureGlyph(this.data.lightProfiles?.[id]?.icon)
    if(edit){
      const on=!hidden.has(id)
      return `<div class="lamp ${on?'':'off'}"><button class="lampPick" data-room-show="${esc(id)}" aria-pressed="${on}"><span class="bulb">${glyph}</span>
        <span class="lampText"><strong>${name}</strong><small>${on?(en?'Shown':'Sichtbar'):(en?'Hidden':'Ausgeblendet')}</small></span><span class="round">${icon(on?'eye-outline':'eye-off-outline')}</span></button></div>`
    }
    return `<div class="lamp" data-lamp-tile="${esc(id)}"><button class="lampPick" data-lamp="${esc(id)}" aria-pressed="${this.picked.has(id)}"><span class="bulb">${glyph}</span>
      <span class="lampText"><strong>${name}</strong><small data-state="${esc(id)}"></small></span></button>
      <button class="round" data-toggle="${esc(id)}" aria-label="${en?'Switch':'Schalten'} · ${name}">${icon('power')}</button></div>`
  }
  roomEditPage(room){
    const en=this.language==='en',name=esc(room.name),hidden=new Set(room.view.hidden),values=this.roomValues(room),scenes=this.roomScenes(room)
    const listed=new Set(scenes.map(s=>s.scene)),shown=scenes.filter(s=>!hidden.has(s.key)).length
    const more=Object.keys(this.h.states).filter(e=>e.startsWith('scene.')&&!listed.has(e))
      .map(e=>[this.h.states[e].attributes?.friendly_name||e,e]).sort((a,b)=>a[0].localeCompare(b[0],this.language))
    const all=(kind,list)=>list.length>1?`<button data-room-all="${kind},1">${en?'Show all':'Alle zeigen'}</button><button data-room-all="${kind},0">${en?'Hide all':'Alle ausblenden'}</button>`:''
    return `<div class="focusRoom roomEditing"><article class="homeBar"><div class="chead"><span class="cico">${icon('view-dashboard-edit-outline')}</span><h2>${en?'Edit room':'Raum bearbeiten'} · ${name}</h2><span class="grow"></span>
        <button data-room-edit="reset">${icon('restore')}${en?'Default':'Zurücksetzen'}</button><button data-room-edit="cancel">${en?'Discard':'Verwerfen'}</button>
        <button class="active" data-room-edit="save">${icon('content-save')}${en?'Save':'Speichern'}</button></div>
      <p>${en?'Tap what you want to show or hide in this room. The room switch and brightness skip hidden lights. Zones and automation keep running.':'Tippe an, was du in diesem Raum sehen möchtest und was nicht. Raumschalter und Helligkeit lassen ausgeblendete Leuchten aus. Zonen und Automatik laufen weiter.'}</p></article>
      <article><div class="chead"><h2>${en?'Lights':'Leuchten'}</h2><span class="grow"></span>${all('lamp',room.lamps)}</div>
        ${room.lamps.length?`<div class="lamps">${room.lamps.map(l=>this.lampTile(l,room,true,hidden)).join('')}</div>`:'<p>–</p>'}</article>
      <article><div class="chead"><h2>${en?'Readings':'Raumwerte'}</h2></div><div class="chips">${values.map(v=>{
        const on=!hidden.has('value:'+v.key)
        return `<button class="pill" data-room-show="value:${v.key}" aria-pressed="${on}">${icon(on?'eye-outline':'eye-off-outline')}<span>${v.label} · ${esc(v.text)} <small>${v.from}</small></span></button>`
      }).join('')}</div>
        <p class="quiet">${en?'More readings appear here once Heating, Shutter or 3D Captain share them through Captain Connect. The overview shows the first three to eight, depending on the tile size.':'Weitere Werte erscheinen hier, sobald Heating, Shutter oder 3D Captain sie über Captain Connect freigeben. Die Übersicht zeigt je nach Kachelgröße die ersten drei bis acht.'}</p></article>
      <article><div class="chead"><h2>${en?'Scenes':'Szenen'}</h2><small>${shown} ${en?'of':'von'} ${scenes.length} ${en?'shown':'sichtbar'}</small><span class="grow"></span>${all('scene',scenes)}</div>
        <div class="chips">${scenes.map(s=>this.sceneChip(s,true,hidden)).join('')}</div>
        ${more.length?`<label>${en?'Add a scene from Home Assistant':'Szene aus Home Assistant hinzufügen'}<select id="addScene"><option value="">${en?'Choose':'Auswählen'}</option>${more.map(([n,e])=>`<option value="${esc(e)}">${esc(n)}</option>`).join('')}</select></label>`:''}</article></div>`
  }
  roomPage(room){
    if(this.roomEdit?.area===room.area)return this.roomEditPage(room)
    const en=this.language==='en',id=esc(room.area),name=esc(room.name),zones=this.data.zones,hidden=new Set(room.view.hidden)
    const facts=this.roomValues(room).filter(v=>!hidden.has('value:'+v.key)),chips=this.roomScenes(room).filter(s=>!hidden.has(s.key)).map(s=>this.sceneChip(s))
    const power=room.shown.length?`<button class="round" data-area-power="${id}" aria-label="${en?'Room light':'Raumlicht'} · ${name}">${icon('power')}</button>`:''
    const motion=this.guest?null:this.roomMotion(room),also=motion?.near.map(r=>esc(r.name)).join(', ')
    const whole=motion?`<div class="connectSwitch"><span id="motionRoom"><strong>${en?'Motion automation':'Bewegungsautomatik'}</strong><small>${motion.on?(motion.count<motion.rows.length?motion.count+(en?' of ':' von ')+motion.rows.length+(en?' zones switch by themselves':' Zonen schalten von selbst'):
      en?'The light switches by itself when somebody is there.':'Das Licht schaltet von selbst, wenn jemand da ist.'):this.motionText(motion)+'.'}${also?' '+(en?'Also applies to ':'Gilt auch für ')+also+'.':''}</small></span><button role="switch" aria-checked="${motion.on}" aria-labelledby="motionRoom" data-motion="${id}"><i></i></button></div>`:''
    const automation=room.zones.map(i=>{
      const z=zones[i],d=this.data.details?.[i]||{}
      const line=`<button class="line" data-open="${i}">${icon(z.trial?'flask-outline':z.auto?'robot-outline':'layers-outline')}<span><strong>${esc(z.name)}</strong>
        <small>${z.trial?'Simulation':z.auto?(en?'Automatic':'Automatik'):(en?'Manual':'Manuell')} · ${esc(this.decisionText(this.data.status?.[i]||'–',d.priority))}</small></span>${icon('chevron-right')}</button>`
      // A zone in its trial has no switch yet. It gets one by moving to Light Captain.
      const own=motion&&d.motion?motion.rows.length>1?`<span class="connectSwitch"><button role="switch" aria-checked="${d.motion.on}" aria-label="${en?'Motion automation':'Bewegungsautomatik'} · ${esc(z.name)}" data-motion-zone="${i}"><i></i></button></span>`:'':
        z.trial&&this.handover?.view.zones[i]?.ready?`<button class="pill" data-handover="take|${i}" aria-label="${en?'Turn on for real':'Scharf stellen'} · ${esc(z.name)}">${en?'Turn on for real':'Scharf stellen'}</button>`:''
      return own?`<div class="zoneLine">${line}${own}</div>`:line
    }).join('')
    const extraScenes=this.studio?.sceneChips(room.area)||''
    const own=room.zones.filter(i=>zones[i].lights.length),fresh=en?'New scene from current light':'Neue Szene aus aktuellem Licht'
    const create=this.guest?extraScenes||chips.length?'':`<p class="quiet">${en?'No scenes in this room yet.':'In diesem Raum gibt es noch keine Szenen.'}</p>`:own.length===1?`<button data-snap="${own[0]}">${icon('plus')}${fresh}</button>`:
      own.length?`<details class="snap"><summary>${fresh}</summary>${own.map(i=>`<button class="line" data-snap="${i}">${icon('plus')}<span><strong>${esc(zones[i].name)}</strong></span>${icon('chevron-right')}</button>`).join('')}</details>`:
      `<p class="quiet">${en?'To save your own scenes, set up a zone for this room below.':'Für eigene Szenen richte unten eine Zone für diesen Raum ein.'}</p>`
    const away=room.lamps.length-room.shown.length,tiles=room.shown.map(l=>this.lampTile(l,room))
    return `<div class="focusRoom"><div class="roomBar"><button class="back" data-area-back="1">${icon('arrow-left')}${en?'Overview':'Übersicht'}</button>${this.guest?'':`<button data-room-edit="edit">${icon('view-dashboard-edit-outline')}${en?'Edit room':'Raum bearbeiten'}</button>`}</div>
      <article class="roomCard" data-tile="${id}">${this.roomHeader(room.area,room.name,'',power+'<span data-tile-count></span>',true)}
        ${facts.length?`<div class="facts">${facts.map(f=>`<div class="fact${f.alert?' alert':''}" data-fact="${f.key}" title="${f.from}">${icon(f.icon)}<span><small>${f.label}</small><b>${esc(f.text)}</b></span></div>`).join('')}</div>`:''}</article>
      <article class="sceneCard"><h2>${en?'Scenes':'Szenen'}</h2>${extraScenes?`<div class="chips">${extraScenes}</div>`:''}${chips.length?`<div class="chips">${chips.slice(0,12).join('')}</div>`:''}
        ${chips.length>12?`<details><summary>${en?'More scenes':'Weitere Szenen'} (${chips.length-12})</summary><div class="chips">${chips.slice(12).join('')}</div></details>`:''}${create}</article>
      ${this.studio?.roomPart(room.area,room.lamps)||''}
      <div class="lampLayout"><article><div class="chead"><h2>${en?'Lights':'Leuchten'}</h2><span class="grow"></span>${tiles.length>1?`<button class="pill" data-pick-all="1" aria-pressed="${!this.picked.size}">${en?'Whole room':'Ganzer Raum'}</button>`:''}</div>
          ${tiles.length?`<div class="lamps">${tiles.slice(0,40).join('')}</div>`:`<p>${en?'No lights shown.':'Keine Leuchten sichtbar.'}</p>`}
          ${tiles.length>40?`<details><summary>${en?'More lights':'Weitere Leuchten'} (${tiles.length-40})</summary><div class="lamps">${tiles.slice(40).join('')}</div></details>`:''}
          ${tiles.length>1?`<p class="quiet">${en?'Tap a light to change only that one. You can choose several.':'Tippe eine Leuchte an, um nur sie zu ändern. Du kannst auch mehrere wählen.'}</p>`:''}
          ${away&&!this.guest?`<p class="quiet">${away} ${en?(away===1?'light hidden':'lights hidden'):(away===1?'Leuchte ausgeblendet':'Leuchten ausgeblendet')}</p>`:''}
          <button class="active pickJump" data-pick-jump="1">${icon('palette-outline')}${en?'Change brightness and colour':'Helligkeit und Farbe ändern'}</button></article>
        ${tiles.length?`<article class="picker">${this.pickerBody(room)}</article>`:''}</div>
      ${this.guest?this.guest.automation(room):`<article><h2>${en?'Automation in this room':'Automatik in diesem Raum'}</h2>
        ${whole}${automation||`<p>${en?'No zone yet. You can still control all lights by hand.':'Noch keine Zone. Alle Leuchten lassen sich trotzdem von Hand bedienen.'}</p>`}
        ${room.lamps.length&&!room.zones.length?`<button class="active" data-su="open|${id}">${icon('auto-fix')}${en?'Set up with the assistant':'Mit Assistent einrichten'}</button>`:''}
        <button data-edit="-1" data-for-area="${id}">＋ ${en?'Set up zone':'Zone einrichten'}</button></article>`}</div>`
  }
  pickRoom(){
    return this.tab===0&&this.openArea!=null&&!this.zoneOpen()&&!this.roomEdit?this.rooms?.get(this.openArea):null
  }
  pickLights(room=this.pickRoom()){
    if(!room)return []
    const locked=this.lockedLights(),ids=this.picked.size?room.shown.filter(id=>this.picked.has(id)):room.shown
    return ids.map(id=>({id,locked:locked.has(id),...this.capabilities(id)}))
  }
  pickTargets(can){
    // The whole room changes the lamps that are on. Lamps picked by hand always react.
    const able=this.pickLights().filter(l=>l.online&&!l.locked&&can(l)),on=able.filter(l=>l.on)
    return this.picked.size||!on.length?able:on
  }
  pickerBody(room=this.pickRoom()){
    const en=this.language==='en',lights=this.pickLights(room),rgb=lights.some(l=>l.rgb),temp=lights.some(l=>l.temp),dim=lights.some(l=>l.dim)
    const title=lights.length===1?this.lampName(lights[0].id,room):this.picked.size?this.picked.size+(en?' lights':' Leuchten'):(en?'Whole room':'Ganzer Raum')
    const lead=lights.find(l=>l.on&&(l.rgb||l.temp))
    const mode=rgb&&temp?this.pickMode||(rgbModes.includes(lead?.a.color_mode)?'color':'white'):rgb?'color':temp?'white':''
    const count=lights.filter(l=>mode==='color'?l.rgb:l.temp).length
    const part=mode&&count<lights.length?`<p class="quiet">${mode==='color'?(en?`${count} of ${lights.length} lights can show colours.`:`${count} von ${lights.length} Leuchten können Farben zeigen.`):
      (en?`${count} of ${lights.length} lights have an adjustable white.`:`${count} von ${lights.length} Leuchten haben einen einstellbaren Weißton.`)}</p>`:''
    const whites=lights.filter(l=>l.temp),low=Math.min(...whites.map(l=>+l.a.min_color_temp_kelvin)),high=Math.max(...whites.map(l=>+l.a.max_color_temp_kelvin))
    const effects=lights.length?lights.map(l=>l.effects).reduce((a,b)=>a.filter(x=>b.includes(x))):[],fade=mode&&lights.some(l=>l.fade)
    return `<div class="chead"><span class="cico">${icon('palette-outline')}</span><h2>${title}</h2><span class="grow"></span>${lights.length===1&&!this.guest?`<button class="whyLight" data-why-light="${esc(lights[0].id)}" aria-label="${en?'Why?':'Warum?'} · ${title}">?</button>`:''}</div>
      ${dim?`<label class="pickDim"><span>${en?'Brightness':'Helligkeit'}</span><input id="pickDim" type="range" min="1" max="100"><output></output></label>`:''}
      ${rgb&&temp?`<div class="segment" role="group" aria-label="${en?'Light colour':'Lichtfarbe'}"><button data-pick-mode="color" aria-pressed="${mode==='color'}">${en?'Colour':'Farbe'}</button><button data-pick-mode="white" aria-pressed="${mode==='white'}">${en?'White':'Weißton'}</button></div>`:''}
      ${mode==='color'?`<div class="wheelBox"><div id="wheel" tabindex="0" role="slider" aria-label="${en?'Light colour. Left and right change the hue, up and down the saturation.':'Lichtfarbe. Links und rechts ändern den Farbton, oben und unten die Sättigung.'}" aria-valuemin="0" aria-valuemax="360"><i></i></div></div>
        <div class="swatches">${colorChoices.map(([h,s,de,eng])=>`<button data-pick-color="${h},${s}" style="background:${hueColor(h,s)}" title="${en?eng:de}" aria-label="${en?eng:de}"></button>`).join('')}
          <label title="${en?'Exact colour':'Genaue Farbe'}"><input id="pickHex" type="color" aria-label="${en?'Exact colour':'Genaue Farbe'}"></label></div>`:''}
      ${mode==='white'?`<label class="pickDim"><span>${en?'White':'Weißton'}</span><input id="pickKelvin" type="range" min="${low}" max="${high}"><output></output></label>
        <div class="whites">${whiteChoices.map(([k,de,eng])=>[Math.min(high,Math.max(low,k)),en?eng:de]).filter(([k],i,all)=>all.findIndex(x=>x[0]===k)===i).map(([k,n])=>`<button data-pick-white="${k}"><i style="background:${kelvinColor(k)}"></i>${n}</button>`).join('')}</div>`:''}
      ${part}${!dim&&!mode?`<p class="quiet">${en?'Can only be switched on and off.':'Lässt sich nur ein- und ausschalten.'}</p>`:''}
      ${effects.length||fade?`<details><summary>${effects.length?(en?'Effects and transition':'Effekte und Übergang'):(en?'Transition':'Übergang')}</summary>
        ${effects.length?`<div class="effectControls"><select id="pickEffect" aria-label="${en?'Light effect':'Lichteffekt'}">${effects.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select><button data-pick-effect="1">${en?'Apply effect':'Effekt anwenden'}</button></div>`:''}
        ${fade?`<label>${en?'Transition (s)':'Übergang (s)'}<input id="pickFade" type="number" min="0" max="60" value="${this.pickFade||0}"></label>`:''}</details>`:''}`
  }
  drawPicker(){
    const room=this.pickRoom(),box=this.root.querySelector('.picker')
    if(!room||!box)return
    const open=!!box.querySelector('details')?.open
    this.pickHold=0
    box.innerHTML=this.pickerBody(room)
    if(box.querySelector('details'))box.querySelector('details').open=open
    for(const b of this.root.querySelectorAll('[data-lamp]'))b.setAttribute('aria-pressed',String(this.picked.has(b.dataset.lamp)))
    this.root.querySelector('[data-pick-all]')?.setAttribute('aria-pressed',String(!this.picked.size))
    this.refresh()
  }
  showColor([h,s]){
    const wheel=this.root.querySelector('#wheel'),en=this.language==='en'
    if(!wheel)return
    const dot=wheel.firstElementChild,angle=h*Math.PI/180
    this.pickColor=[h,s]
    dot.style.left=50+s/2*Math.sin(angle)+'%'
    dot.style.top=50-s/2*Math.cos(angle)+'%'
    dot.style.background=hueColor(h,s)
    wheel.setAttribute('aria-valuenow',Math.round(h))
    wheel.setAttribute('aria-valuetext',(en?'Hue ':'Farbton ')+Math.round(h)+'°, '+(en?'saturation ':'Sättigung ')+Math.round(s)+' %')
    this.root.querySelector('#pickHex').value=hsToHex(h,s)
  }
  refreshPicker(locked){
    for(const tile of this.root.querySelectorAll('[data-lamp-tile]')){
      const id=tile.dataset.lampTile,c=this.capabilities(id),rgb=c.a.rgb_color,blocked=!c.online||locked.has(id)
      const color=c.on&&Array.isArray(rgb)&&rgb.length===3&&rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=255)?rgb:null
      tile.classList.toggle('lit',c.on&&c.online)
      tile.style.setProperty('--lamp',color?'rgb('+color.join(',')+')':'var(--brand)')
      tile.style.setProperty('--ink',color&&color[0]*.3+color[1]*.59+color[2]*.11<120?'#fff':'#261b09')
      for(const b of tile.querySelectorAll('button'))b.disabled=blocked
      tile.querySelector('[data-toggle]').setAttribute('aria-pressed',String(c.on&&c.online))
    }
    const box=this.root.querySelector('.picker')
    if(!box)return
    const idle=can=>!this.pickTargets(can).length,dim=box.querySelector('#pickDim'),kelvin=box.querySelector('#pickKelvin'),wheel=box.querySelector('#wheel')
    const off=(selector,value)=>{for(const n of box.querySelectorAll(selector))n.disabled=value}
    off('#pickDim',idle(l=>l.dim))
    off('#pickKelvin,[data-pick-white]',idle(l=>l.temp))
    off('[data-pick-color],#pickHex',idle(l=>l.rgb))
    off('[data-pick-effect]',idle(l=>l.effects.length))
    wheel?.setAttribute('aria-disabled',String(idle(l=>l.rgb)))
    // Lamps report a moment later. Until then the chosen value stays in place.
    const waiting=this.pickHold>performance.now()&&this.pickReady===box.firstElementChild
    if(this.picking||waiting)return
    this.pickReady=box.firstElementChild
    const on=this.pickLights().filter(l=>l.on&&l.online)
    if(dim){
      const levels=on.filter(l=>l.dim&&Number.isFinite(l.a.brightness)).map(l=>l.a.brightness)
      dim.value=levels.length?Math.max(1,Math.round(levels.reduce((a,b)=>a+b,0)/levels.length/2.55)):1
      dim.nextElementSibling.textContent=levels.length?dim.value+' %':'–'
    }
    if(kelvin){
      const lead=on.find(l=>l.temp&&l.a.color_mode==='color_temp'&&l.a.color_temp_kelvin>0)
      kelvin.value=lead?lead.a.color_temp_kelvin:2700
      kelvin.nextElementSibling.textContent=lead?Math.round(lead.a.color_temp_kelvin)+' K':'–'
    }
    if(wheel){
      const lead=on.find(l=>l.rgb&&rgbModes.includes(l.a.color_mode)&&Array.isArray(l.a.rgb_color)),hs=lead?.a.hs_color
      this.showColor(Array.isArray(hs)&&hs.length===2&&hs.every(Number.isFinite)?hs:lead?rgbToHs(lead.a.rgb_color):[35,60])
      wheel.classList.toggle('idle',!lead)
    }
  }
  async sendPick(can,data){
    const ids=this.pickTargets(can).map(l=>l.id),seconds=+this.pickFade||0,calls=new Map()
    if(!ids.length)return
    this.pickHold=performance.now()+2500
    clearTimeout(this.pickTimer)
    this.pickTimer=setTimeout(()=>{if(this.isConnected&&this.data&&!this.editing)this.refresh()},2600)
    for(const id of ids){
      const own=JSON.stringify(typeof data==='function'?data(this.capabilities(id)):data)
      calls.set(own,[...(calls.get(own)||[]),id])
    }
    await Promise.all([...calls].map(([own,entity_id])=>this.h.callService('light','turn_on',{entity_id,...JSON.parse(own),...(seconds>0&&seconds<=60?{transition:seconds}:{})})))
  }
  sendColor(hs){
    const [h,s]=hs.map(v=>Math.round(v*10)/10)
    this.showColor([h,s])
    this.root.querySelector('#wheel')?.classList.remove('idle')
    return this.sendPick(l=>l.rgb,{hs_color:[h%360,s]})
  }
  sendWhite(k){
    const field=this.root.querySelector('#pickKelvin')
    if(field){field.value=k;field.nextElementSibling.textContent=k+' K'}
    // Lamps differ in range. Each one gets the closest white it can show.
    return this.sendPick(l=>l.temp,c=>({color_temp_kelvin:Math.round(Math.min(c.a.max_color_temp_kelvin,Math.max(c.a.min_color_temp_kelvin,k)))}))
  }
  startPick(e){
    const wheel=e.target.closest?.('#wheel')
    if(e.button||!wheel&&!e.target.matches?.('input[type=range]')||wheel?.getAttribute('aria-disabled')==='true')return
    // A page refresh would take the control away from under the finger.
    this.picking=true
    const box=wheel?.getBoundingClientRect()
    let color
    const move=ev=>{
      if(!wheel||ev.pointerId!==e.pointerId)return
      const x=ev.clientX-box.left-box.width/2,y=ev.clientY-box.top-box.height/2
      color=[(Math.atan2(x,-y)*180/Math.PI+360)%360,Math.min(100,Math.hypot(x,y)/(box.width/2)*100)]
      this.showColor(color)
      wheel.classList.remove('idle')
    }
    const end=ev=>{
      if(ev.pointerId!==e.pointerId)return
      for(const [type,fn] of handlers)window.removeEventListener(type,fn,true)
      this.picking=false
      if(!wheel)return
      if(ev.type==='pointerup'&&color)this.sendColor(color).catch(err=>this.error(err))
      else this.refresh()
    }
    const handlers=[['pointermove',move],['pointerup',end],['pointercancel',end]]
    for(const [type,fn] of handlers)window.addEventListener(type,fn,true)
    if(wheel){e.preventDefault();wheel.focus({preventScroll:true});move(e)}
  }
  keyPick(e){
    if(e.target.id!=='wheel'||e.target.getAttribute('aria-disabled')==='true')return
    const step={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key]
    if(!step)return
    e.preventDefault()
    const [h,s]=this.pickColor
    this.showColor([(h+step[0]+360)%360,Math.max(0,Math.min(100,s+step[1]))])
    this.pickHold=performance.now()+2500
    clearTimeout(this.keyTimer)
    this.keyTimer=setTimeout(()=>{if(this.root.querySelector('#wheel'))this.sendColor(this.pickColor).catch(err=>this.error(err))},450)
  }
  snapshot(i){
    // Take over what the lamps of a zone show right now.
    return {name:'',fade:2,items:this.data.zones[i].lights.map(id=>[id,this.capabilities(id)]).filter(([,c])=>c.online).map(([id,c])=>{
      const level=c.on?Math.max(1,Math.round((c.a.brightness??255)/2.55)):0,rgb=level&&c.rgb&&rgbModes.includes(c.a.color_mode)&&Array.isArray(c.a.rgb_color)
      return {id,level,color:rgb?'#'+c.a.rgb_color.map(v=>(v&255).toString(16).padStart(2,'0')).join(''):'',
        kelvin:level&&!rgb&&c.temp&&c.a.color_mode==='color_temp'?Math.round(c.a.color_temp_kelvin||0):0}
    })}
  }
  async roomAction(d){
    const draft=this.roomEdit
    if(d.roomEdit==='edit'){
      const room=this.pickRoom()
      if(!room)return true
      this.roomEdit={area:room.area,hidden:[...room.view.hidden],scenes:[...room.view.scenes]}
      this.roomStart=JSON.stringify(this.roomEdit)
      this.editing=true;this.draw();this.scrollTop=0
      return true
    }
    if(draft){
      if(d.roomEdit==='cancel'){this.roomEdit=null;this.editing=false;await this.load();return true}
      if(d.roomEdit==='save'){
        const buttons=[...this.root.querySelectorAll('.homeBar button')],view={hidden:draft.hidden,scenes:draft.scenes}
        for(const b of buttons)b.disabled=true
        try{
          await this.h.callWS({type:'light_captain/room_view',area_id:draft.area,previous:this.data.roomViews?.[draft.area]||null,view:view.hidden.length||view.scenes.length?view:null})
          this.roomEdit=null;this.editing=false;this.picked.clear()
          await this.load()
          this.scrollTop=0
        }catch(err){
          for(const b of buttons)b.disabled=false
          throw err
        }
        return true
      }
      const room=this.rooms.get(draft.area)
      if(d.roomEdit==='reset')Object.assign(draft,{hidden:[],scenes:[]})
      else if(d.roomShow){
        // Scenes added by hand disappear again, everything else is only hidden.
        if(draft.scenes.includes(d.roomShow))draft.scenes=draft.scenes.filter(k=>k!==d.roomShow)
        else draft.hidden=draft.hidden.includes(d.roomShow)?draft.hidden.filter(k=>k!==d.roomShow):[...draft.hidden,d.roomShow]
      }else if(d.roomAll){
        const [kind,show]=d.roomAll.split(','),keys=kind==='lamp'?room.lamps:this.roomScenes(room).map(s=>s.key)
        draft.hidden=draft.hidden.filter(k=>!keys.includes(k))
        if(show==='0')draft.hidden.push(...keys)
      }else return false
      this.redrawRoomEdit(d.roomShow)
      return true
    }
    if(d.lamp){
      if(!this.picked.delete(d.lamp))this.picked.add(d.lamp)
      this.drawPicker()
      return true
    }
    if(d.pickJump){this.root.querySelector('.picker')?.scrollIntoView({block:'start',behavior:'smooth'});return true}
    if(d.pickAll){this.picked.clear();this.drawPicker();return true}
    if(d.pickMode){
      this.pickMode=d.pickMode;this.drawPicker()
      this.root.querySelector('[data-pick-mode="'+d.pickMode+'"]')?.focus({preventScroll:true})
      return true
    }
    if(d.pickColor){await this.sendColor(d.pickColor.split(',').map(Number));return true}
    if(d.pickWhite){await this.sendWhite(+d.pickWhite);return true}
    if(d.pickEffect){
      const effect=this.root.querySelector('#pickEffect').value
      await this.sendPick(l=>l.effects.includes(effect),{effect})
      return true
    }
    if(d.snap!==undefined){this.scrollTop=0;this.preset(+d.snap,-1,this.snapshot(+d.snap));return true}
    return false
  }
  redrawRoomEdit(key){
    const top=this.scrollTop
    this.draw()
    this.scrollTop=top
    if(key)[...this.root.querySelectorAll('[data-room-show]')].find(b=>b.dataset.roomShow===key)?.focus({preventScroll:true})
  }
  refreshRooms(locked){
    if(!this.rooms)return
    for(const node of this.root.querySelectorAll('[data-tile]')){
      const room=this.rooms.get(node.dataset.tile)
      if(!room)continue
      const s=this.roomState(room,locked),power=node.querySelector('[data-area-power]'),dim=node.querySelector('[data-area-dim]')
      node.classList.toggle('lit',!!s.on.length)
      node.style.setProperty('--intensity',s.on.length?.82+.0018*(s.pct??100):.62)
      for(const label of node.querySelectorAll('[data-tile-count]'))label.textContent=s.text
      if(power){power.disabled=!s.free.length;power.setAttribute('aria-pressed',String(!!s.on.length))}
      if(dim){
        dim.disabled=!s.free.some(l=>l.dim)
        if(this.root.activeElement!==dim){dim.value=s.pct??1;dim.nextElementSibling.textContent=s.pct==null?'–':s.pct+' %'}
      }
    }
    for(const button of this.root.querySelectorAll('.sceneCard [data-run],.tileScenes [data-run]')){
      const zone=this.data.zones[button.dataset.run?.split(',')[0]]
      if(zone&&!this.zoneOpen())button.disabled=zone.lights.some(id=>locked.has(id))
    }
    const status=this.root.querySelector('.sidefoot'),tiles=this.root.querySelectorAll('.metric[data-value]')
    if(!status&&!tiles.length)return
    const data=this.metricData(),labels=this.homeLabels().kpis,n=data.offline.value
    for(const tile of tiles){
      const m=data[tile.dataset.value]
      tile.querySelector('b').textContent=m.value
      tile.querySelector('small').textContent=m.sub
      tile.querySelector('.arc').setAttribute('stroke-dasharray',Math.min(100,m.ring)+' 100')
      tile.setAttribute('aria-label',labels[tile.dataset.value]+' · '+m.value)
    }
    status?.classList.toggle('warn',n>0)
    const text=status?.querySelector('b')
    if(text)text.textContent=n?n+(this.language==='en'?' unavailable':' nicht erreichbar'):'System OK'
  }
  homeStandard(){
    return {widgets:[...homeDefault.widgets],kpis:[...homeDefault.kpis],order:[...this.rooms.keys()].filter(Boolean),hidden:[],unassigned:false,sizes:{},widths:{}}
  }
  homeLeave(){
    if(this.setup){
      if(this.setup.step>1&&this.setup.step<5&&!confirm(this.language==='en'?'Leave the setup? Your choices are not saved yet.':'Einrichtung verlassen? Deine Auswahl ist noch nicht gespeichert.'))return false
      this.setup=null;this.editing=false
      return true
    }
    // Leaving the edit mode drops the draft, so ask once when something changed.
    if(this.roomEdit){
      if(JSON.stringify(this.roomEdit)!==this.roomStart&&!confirm(this.language==='en'?'Discard changes to this room?':'Änderungen an diesem Raum verwerfen?'))return false
      this.roomEdit=null;this.editing=false
      return true
    }
    if(!this.homeEdit)return true
    if(JSON.stringify(this.homeEdit)!==this.homeStart&&
      !confirm(this.language==='en'?'Discard changes to the overview?':'Änderungen an der Übersicht verwerfen?'))return false
    this.homeEdit=null;this.editing=false
    return true
  }
  async homeAction(d){
    if(d.home==='edit'){
      this.tab=0;this.openArea=this.focusZone=null
      const {all}=this.homeRooms()
      this.homeEdit={...this.overviewConfig(),order:all.map(r=>r.area)}
      this.homeStart=JSON.stringify(this.homeEdit)
      this.editing=true;this.search='';this.scrollTop=0;this.draw()
      return true
    }
    if(d.homeFloor!==undefined){this.homeFloor=d.homeFloor;this.draw();return true}
    if(d.homeAll){this.allRooms=true;this.draw();return true}
    const draft=this.homeEdit
    if(!draft)return false
    if(d.home==='cancel'){this.homeEdit=null;this.editing=false;await this.load();return true}
    if(d.home==='save'){
      const standard=this.homeStandard(),buttons=[...this.root.querySelectorAll('.homeBar button')]
      const same=JSON.stringify(draft)===JSON.stringify(standard)
      // An untouched order keeps following Home Assistant.
      const order=JSON.stringify(draft.order)===JSON.stringify(standard.order)?[]:draft.order
      const {sizes,widths,...rest}=draft,extra=Object.fromEntries(Object.entries({sizes,widths}).filter(([,v])=>Object.keys(v).length))
      for(const b of buttons)b.disabled=true
      try{
        this.data.overview=await this.h.callWS({type:'light_captain/overview',previous:this.data.overview||null,overview:same?null:{...rest,order,...extra}})
        preference('lc-dashboard',null)
        this.homeEdit=null;this.editing=false
        await this.load()
      }catch(err){
        for(const b of buttons)b.disabled=false
        throw err
      }
      return true
    }
    if(d.home==='reset')this.homeEdit=this.homeStandard()
    else if(d.homeAdd)draft.widgets.push(d.homeAdd)
    else if(d.homeRemove)draft.widgets=draft.widgets.filter(k=>k!==d.homeRemove)
    else if(d.homeKpi)draft.kpis=draft.kpis.includes(d.homeKpi)?draft.kpis.filter(k=>k!==d.homeKpi):[...draft.kpis,d.homeKpi]
    else if(d.homeWidth)draft.widths={...draft.widths,[d.key]:d.homeWidth}
    else if(d.homeSize)draft.sizes=d.key==='*'?Object.fromEntries([...this.rooms.keys()].map(id=>[id,d.homeSize])):{...draft.sizes,[d.key]:d.homeSize}
    else if(d.homeShow==='')draft.unassigned=!draft.unassigned
    else if(d.homeShow)draft.hidden=draft.hidden.includes(d.homeShow)?draft.hidden.filter(k=>k!==d.homeShow):[...draft.hidden,d.homeShow]
    else if(d.homeMove){
      const [kind,step]=d.homeMove.split(','),list=kind==='room'?draft.order:draft.widgets,i=list.indexOf(d.key),j=i+Number(step)
      if(i>=0&&j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]]
    }else return false
    const top=this.scrollTop,name=['homeMove','homeKpi','homeShow','homeSize','homeWidth'].find(k=>d[k]!==undefined)
    this.draw()
    this.scrollTop=top
    if(name)[...this.root.querySelectorAll('[data-home-move],[data-home-kpi],[data-home-show],[data-home-size],[data-home-width]')]
      .find(b=>b.dataset[name]===d[name]&&b.dataset.key===d.key)?.focus({preventScroll:true})
    return true
  }
  startSort(e){
    const item=e.target.closest?.('[data-handle]')?.closest('[data-sort]')
    if(!this.homeEdit||!item||e.button)return
    e.preventDefault()
    const kind=item.dataset.sort,list=item.parentElement
    item.classList.add('dragging')
    const move=ev=>{
      if(ev.pointerId!==e.pointerId)return
      const box=this.getBoundingClientRect()
      if(ev.clientY>Math.min(box.bottom,innerHeight)-50)this.scrollTop+=14
      else if(ev.clientY<Math.max(box.top,0)+50)this.scrollTop-=14
      const hit=this.root.elementFromPoint(ev.clientX,ev.clientY)?.closest?.('[data-sort="'+kind+'"]')
      if(!hit||hit===item||hit.parentElement!==list)return
      const later=!!(item.compareDocumentPosition(hit)&Node.DOCUMENT_POSITION_FOLLOWING),r=hit.getBoundingClientRect()
      // Sections differ in height. Waiting for the middle keeps them from jumping back and forth.
      if(kind==='widget'&&(later?ev.clientY<r.top+r.height/2:ev.clientY>r.top+r.height/2))return
      // The dragged element itself stays in place in the DOM. Moving it would end a touch drag.
      for(let n=later?item.nextElementSibling:item.previousElementSibling;n;){
        const next=later?n.nextElementSibling:n.previousElementSibling
        item[later?'before':'after'](n)
        if(n===hit)break
        n=next
      }
    }
    const end=keep=>{
      for(const [type,fn] of handlers)window.removeEventListener(type,fn,true)
      if(!this.homeEdit)return
      if(keep)this.homeEdit[kind==='room'?'order':'widgets']=[...list.children].filter(n=>n.dataset.sort===kind).map(n=>n.dataset.key)
      const top=this.scrollTop
      this.draw()
      this.scrollTop=top
    }
    const handlers=[['pointermove',move],['pointerup',ev=>{if(ev.pointerId===e.pointerId)end(true)}],
      ['pointercancel',ev=>{if(ev.pointerId===e.pointerId)end(false)}],['keydown',ev=>{if(ev.key==='Escape')end(false)}]]
    for(const [type,fn] of handlers)window.addEventListener(type,fn,true)
  }
  /** Fills a part of the Captain Connect page. Unchanged content stays, so nothing flickers and opened details stay open. */
  connectFill(box,html,closed=false){
    if(box.connectHtml===html)return
    const open=[...box.querySelectorAll('details')].map(d=>d.open)
    box.innerHTML=box.connectHtml=html
    box.querySelectorAll('details').forEach((d,i)=>{d.open=open[i]??(!closed&&d.open)})
  }
  async deviations(change){
    const box=this.root.querySelector('#deviations'),en=this.language==='en'
    if(!box)return
    const title=`<h2>${en?'Differences':'Abweichungen'}</h2>`
    try{
      const [items,{deviationsView}]=await Promise.all([
        this.h.callWS({type:'light_captain/connect_deviations',...change}),
        import('/light_captain/captain-deviations.js?v=1.9.0')])
      if(!box.isConnected)return
      box.hidden=!items.length
      const agree=this.root.querySelector('#connectAgree')
      if(agree)agree.hidden=!!items.length||!this.data.zones.some(z=>z.shareV3)
      this.connectFill(box,title+deviationsView(items,{self:'light_captain',hass:this.h,en,esc,
        button:(signature,accept,label)=>`<button data-deviation="${esc(signature)}" data-accept="${accept}">${esc(label)}</button>`}))
    }catch{
      box.hidden=false
      this.connectFill(box,title+`<p role="alert">${en?'The comparison could not be loaded. Please reload.':'Der Vergleich konnte nicht geladen werden. Bitte neu laden.'}</p>`)
    }
  }
  /** House mode of 3D Captain above the start page. Hidden without 3D Captain or without the shared file. */
  houseMode(){
    const show=file=>file.placeHouse(this,this.root.querySelector('[data-house]'),this.h,{self:'light_captain',en:this.language==='en'})
    if(this.houseFile)show(this.houseFile)
    else if(this.root.querySelector('[data-house]'))this.houseLoad??=import('/light_captain/captain-deviations.js?v=1.9.0')
      .then(file=>{show(this.houseFile=file)},()=>{this.houseLoad=null})
  }
  /** Whether Light Captain adopts the house mode of 3D Captain, and what each mode does here. */
  async follow(change){
    const box=this.root.querySelector('#follow'),en=this.language==='en'
    if(!box)return
    const say=(text,role)=>{const node=box.querySelector('[data-follow-note]');if(node){node.setAttribute('role',role);node.textContent=text}return !!node}
    try{
      const [state,{followView,followValues,modeName}]=await Promise.all([
        this.h.callWS({type:'light_captain/connect_follow',...change}),
        import('/light_captain/captain-deviations.js?v=1.9.0')])
      if(!box.isConnected)return
      const values=()=>box.querySelector('.cc-follow')?JSON.stringify(followValues(box.querySelector('.cc-follow'))):''
      // Without 3D Captain there is nothing to adopt. Choices that are not saved yet outlive the regular refresh.
      box.hidden=!state.on&&!this.data.captains.includes('fab3d')
      if(!change&&box.connectSaved!==undefined&&values()!==box.connectSaved)return
      const chosen=state.chosen?esc(modeName(state.chosen,en?1:0)):''
      const [label,tone]=!state.on?[en?'Off':'Aus','off']:state.differs?[en?'Differs':'Weicht ab','warn']:[en?'On':'An','ok']
      this.connectFill(box,`<details class="connectItem"><summary class="connectRow">${icon('cube-outline')}<span><strong>${en?'Adopt from 3D Captain':'Aus 3D Captain übernehmen'}</strong><small>${chosen?(en?'Chosen there: ':'Dort gewählt: ')+chosen:(en?'No house mode received yet':'Noch kein Hausmodus empfangen')}</small></span><b class="state ${tone}">${label}</b></summary><div>`+followView(state,{en,esc,actions:state.actions.map(m=>[m,m]),
        about:en?'Changes the house mode helper of your zones and the house states Nobody home, Vacation and Guests.':'Stellt den Hausmodus-Helfer deiner Zonen um und dazu die Hauszustände Niemand zu Hause, Urlaub und Gäste.'})+
        (state.shared?'':`<p>${en?'Share at least one zone below first.':'Teile dafür zuerst unten mindestens eine Zone.'}</p>`)+
        `<button class="active" style="min-height:44px" data-follow-save>${en?'Save house mode':'Hausmodus speichern'}</button><p data-follow-note role="status"></p></div></details>`,true)
      box.connectSaved=values()
      if(change)say(en?'Saved.':'Gespeichert.','status')
    }catch{
      if(!box.isConnected)return
      const text=en?'The house mode could not be loaded or saved. Please try again.':'Der Hausmodus konnte nicht geladen oder gespeichert werden. Bitte versuche es noch einmal.'
      if(change&&say(text,'alert'))return
      if(box.connectSaved===undefined)this.connectFill(box,`<p role="alert">${text}</p>`)
    }
  }
  /** One line per Captain: is it there, does it answer, what does it deliver. Everything technical is one click away. */
  partnersView(rows){
    const en=this.language==='en',t=(de,english)=>en?english:de,i=en?1:0
    const others=rows.filter(p=>p.plugin_id!=='light_captain'),here=p=>!['not_installed','not_loaded'].includes(p.status)
    const order=[...Object.keys(CAPTAINS)],at=p=>order.includes(p.plugin_id)?order.indexOf(p.plugin_id):order.length
    others.sort((a,b)=>here(b)-here(a)||at(a)-at(b))
    const found=others.filter(here),trouble=found.filter(p=>p.status!=='connected')
    const reasons={permission:t('Der Zugriff wurde verweigert.','Access was denied.'),timeout:t('Die Antwort hat zu lange gedauert.','The answer took too long.'),stale:t('Die gelieferten Daten sind veraltet.','The data it delivers is outdated.'),
      invalid_response:t('Die Antwort war nicht lesbar.','The answer could not be read.'),invalid_values:t('Einzelne Werte waren ungültig und wurden übersprungen.','Some values were invalid and were skipped.')}
    const row=p=>{
      const name=esc(captainName(p.plugin_id)),[,glyph='link-variant',path='']=CAPTAINS[p.plugin_id]||[]
      const words=[...new Set(Object.keys(CONNECT_WORDS).filter(c=>p.capabilities.includes(c)).map(c=>CONNECT_WORDS[c][i]))]
      const [state,tone,hint]={
        connected:[t('Verbunden','Connected'),'ok',''],
        permission_required:[t('Teilt noch nichts','Shares nothing yet'),'warn',t(`Schalte in ${name} unter Captain Connect die Freigabe ein.`,`Switch on sharing under Captain Connect in ${name}.`)],
        limited:[t('Teilweise verbunden','Partly connected'),'warn',p.issues?t('Ein Raum oder eine Etage ist in Home Assistant nicht bekannt. Prüfe die Raumzuordnung dort.','A room or floor is not known in Home Assistant. Check the room assignment there.'):p.error?'':t(`Diese Version von ${name} tauscht nicht alle Daten aus. Ein Update kann helfen.`,`This version of ${name} does not exchange all data. An update may help.`)],
        incompatible:[t('Versionen passen nicht zusammen','Versions do not match'),'bad',t(`Bringe ${name} und Light Captain auf den neuesten Stand.`,`Update ${name} and Light Captain.`)],
        error:[t('Antwortet nicht','Does not answer'),'bad',p.error?'':t(`Lade ${name} in Home Assistant neu.`,`Reload ${name} in Home Assistant.`)],
        not_loaded:[t('Nicht eingerichtet','Not set up'),'off',''],not_installed:[t('Nicht installiert','Not installed'),'off','']}[p.status]||[esc(p.status),'warn','']
      const head=text=>`${icon(glyph)}<span><strong>${name}</strong><small>${text}</small></span><b class="state ${tone}">${state}</b>`
      if(!here(p))return `<div class="connectRow off">${head(t('Optional, Light Captain funktioniert auch ohne.','Optional, Light Captain works without it.'))}</div>`
      const count=n=>n+(n===1?t(' Raum',' room'):t(' Räume',' rooms'))
      const rooms=p.rooms.map(r=>esc(this.h.areas?.[r.area_id]?.name||r.area_id)+(r.missing?` (${r.missing===1?t('1 Wert fehlt','1 value missing'):r.missing+t(' Werte fehlen',' values missing')})`:'')+(r.conflicts?` (${r.conflicts===1?t('1 Gerät aus einem anderen Raum','1 device from another room'):r.conflicts+t(' Geräte aus einem anderen Raum',' devices from another room')})`:''))
      const why=[reasons[p.error],hint].filter(Boolean).join(' ')
      const short=words.slice(0,3).join(', ')+(words.length>3?t(' und mehr',' and more'):'')
      return `<details class="connectItem"><summary class="connectRow">${head(why||[short?t('Liefert ','Delivers ')+short:'',p.rooms.length?count(p.rooms.length):''].filter(Boolean).join(' · ')||t('Zeigt die Daten von Light Captain an.','Shows the data of Light Captain.'))}</summary>
        <dl>${words.length?`<dt>${t('Liefert','Delivers')}</dt><dd>${words.join(', ')}</dd>`:''}
        ${rooms.length?`<dt>${t('Räume','Rooms')}</dt><dd>${rooms.join(', ')}</dd>`:''}
        ${p.status!=='connected'?`<dt>${t('Letzter Kontakt','Last contact')}</dt><dd>${esc(p.last_seen?new Date(p.last_seen).toLocaleString(en?'en':'de'):t('noch keiner','none yet'))}</dd>`:''}
        <dt>${t('Version','Version')}</dt><dd>${esc(p.plugin_version||'–')}, Captain Connect ${esc(p.connect_version||'–')}</dd></dl>
        ${path?`<a href="${path}">${t(`${name} öffnen`,`Open ${name}`)}</a>`:''}</details>`
    }
    const headline=!found.length?['off',t('Noch kein anderer Captain gefunden','No other Captain found yet')]:trouble.length?['warn',trouble.length===1?t(`${esc(captainName(trouble[0].plugin_id))} braucht deine Aufmerksamkeit`,`${esc(captainName(trouble[0].plugin_id))} needs your attention`):t(`${trouble.length} Captains brauchen deine Aufmerksamkeit`,`${trouble.length} Captains need your attention`)]:
      ['ok',found.length===1?t('1 Captain ist verbunden','1 Captain is connected'):t(`${found.length} Captains sind verbunden`,`${found.length} Captains are connected`)]
    return `<p class="connectSum ${headline[0]}" role="status"><i></i>${headline[1]}</p>${others.map(row).join('')}`
  }
  async partners(){
    this.deviations()
    this.follow()
    const box=this.root.querySelector('#partners')
    try{
      const rows=await this.h.callWS({type:'light_captain/connect_v3',diagnostics:true})
      if(box.isConnected)this.connectFill(box,this.partnersView(rows))
    }catch{
      if(box.isConnected)this.connectFill(box,`<p role="alert">${this.language==='en'?'The connections could not be loaded. Please reload.':'Die Verbindungen konnten nicht geladen werden. Bitte neu laden.'}</p>`)
    }
  }
  /** Settings → Captain Connect: who is connected, the house mode, and what Light Captain shares. */
  connectPage(){
    const en=this.language==='en',t=(de,english)=>en?english:de,{zones,captains}=this.data
    const helpers=[...new Set(zones.filter(z=>z.mode?.startsWith('input_select.')).map(z=>z.mode))]
    const known=['Normal','Abwesend','Nacht','Urlaub','Filmabend','Gäste','Homeoffice','Reinigung','Manuell']
    const modes=helpers.map(id=>`<div class="connectMode"><p>${t('Deine Lichtzonen stehen gerade auf','Your light zones are currently set to')} <b data-state="${esc(id)}"></b>${helpers.length>1?` <small>${this.name(id)}</small>`:''}</p>
      <div class="chips" role="group" aria-label="${t('Modus der Lichtzonen','Mode of the light zones')}${helpers.length>1?' · '+this.name(id):''}">${(this.h.states[id]?.attributes.options||[]).filter(m=>known.includes(m)).map(m=>`<button class="pill" data-mode="${m}" data-source="${esc(id)}" aria-pressed="${this.h.states[id].state===m}">${m}</button>`).join('')}</div></div>`).join('')
    const threeD=captains.includes('fab3d')
    const toggle=(z,n,key,title,text)=>`<div class="connectSwitch"><span id="cs${n}${key}"><strong>${title}</strong><small>${text}</small></span><button role="switch" aria-checked="${!!z[key]}" aria-labelledby="cs${n}${key}" data-connect="${n}|${key}"><i></i></button></div>`
    const reading=id=>{
      const state=this.h.states[id],a=state?.attributes||{}
      if(!state)return t('fehlt','missing')
      if(['unknown','unavailable'].includes(state.state))return t('nicht erreichbar','unavailable')
      if(a.current_position!=null)return Math.round(a.current_position)+t(' % offen',' % open')
      if(a.current_temperature!=null)return Number(a.current_temperature).toLocaleString(en?'en':'de')+' °C'
      return esc({on:t('An','On'),off:t('Aus','Off'),open:t('offen','open'),closed:t('geschlossen','closed')}[state.state]||state.state)
    }
    const zone=(z,n)=>{
      const area=this.zoneArea(z),room=area?esc(this.h.areas?.[area]?.name||area):''
      const facts=[z.shareV3?t('Mit allen Captains geteilt','Shared with all Captains'):'',z.share?t('in 3D Captain sichtbar','visible in 3D Captain'):'',z.share&&z.control?t('Szenen dort startbar','scenes can be started there'):''].filter(Boolean).join(', ')
      const linked=[[t('Rollladen','Shutter'),z.cover],[t('Thermostat','Thermostat'),z.climate],[t('Abwesenheit','Absence'),z.away],[t('Beschattung','Shading'),z.shade],[t('Heizung','Heating'),z.heating]].filter(x=>x[1])
      return `<details class="connectItem" data-keep="${esc(z.name)}"><summary class="connectRow">${icon('layers-outline')}<span><strong>${esc(z.name)}</strong><small>${facts?facts[0].toUpperCase()+facts.slice(1):t('Bleibt in Light Captain','Stays in Light Captain')}</small></span></summary>
        ${toggle(z,n,'shareV3',t('Mit allen Captains teilen','Share with all Captains'),t('Licht, Anwesenheit, Helligkeit, Verbrauch, Hausmodus und Raum dieser Zone.','Light, occupancy, brightness, energy use, house mode and room of this zone.'))}
        ${z.shareV3&&!room?`<p class="connectHint">${t('Die Leuchten liegen nicht alle im selben Raum. Wähle unter „Zone bearbeiten“ einen Bereich, sonst kommt bei den anderen nichts an.','The lights are not all in the same room. Choose an area under “Edit zone”, otherwise the others receive nothing.')}</p>`:''}
        ${threeD||z.share?toggle(z,n,'share',t('In 3D Captain zeigen','Show in 3D Captain'),t('3D Captain bietet die Zone bei der Raumzuordnung an und zeigt ihren Zustand.','3D Captain offers the zone for its rooms and shows its state.')):''}
        ${z.share?toggle(z,n,'control',t('Szenen in 3D Captain starten','Start scenes in 3D Captain'),t('Startet auch Heizung und Rollladen, wenn die Szene sie enthält.','Also starts heating and shutters if the scene contains them.')):''}
        ${room||linked.length?`<dl>${room?`<dt>${t('Raum','Room')}</dt><dd>${room}</dd>`:''}${linked.map(([k,id])=>`<dt>${k}</dt><dd>${this.name(id)} · ${reading(id)}</dd>`).join('')}</dl>`:''}
        <button data-edit="${n}">${t('Zone bearbeiten','Edit zone')}</button></details>`
    }
    const rows=zones.map((z,n)=>[z,n]),shared=rows.filter(([z])=>z.shareV3||z.share),local=rows.filter(([z])=>!z.shareV3&&!z.share),list=x=>x.map(([z,n])=>zone(z,n)).join('')
    return `${this.settingsBack()}
    <article><h2>${t('Verbindungen','Connections')}</h2><p>${t('Über Captain Connect tauschen deine Captains Werte aus, zum Beispiel Temperatur, Rollladenstellung und Licht.','Through Captain Connect your Captains exchange values, such as temperature, shutter position and light.')}</p>
      <div id="partners"><p role="status">${t('Verbindungen werden geprüft …','Checking connections …')}</p></div>
      <p id="connectAgree" class="connectAgree" hidden>${icon('check')}${t('Die Angaben der Captains stimmen überein.','The data of the Captains matches.')}</p></article>
    <article id="deviations" hidden></article>
    <article class="connectHouse"><h2>${t('Hausmodus','House mode')}</h2>
      ${modes||`<p>${t('Noch keine Zone nutzt einen Hausmodus. Du wählst ihn beim Bearbeiten einer Zone unter Captain Connect.','No zone uses a house mode yet. You choose it under Captain Connect when you edit a zone.')}</p>`}
      ${zones.some(z=>z.sync)?`<p>${t('Übertragung an Heizung und Rollläden','Transfer to heating and shutters')}: ${esc(this.say(this.data.sync_status))}</p>`:''}
      ${helpers.length&&this.studio?.data?`<button class="line" data-st="open|9|modes">${icon('home-lightbulb-outline')}<span><strong>${t('Licht je Hausmodus einstellen','Set the light per house mode')}</strong><small>${t('Lampen, Szene, Lichtfarbe und Helligkeit für jeden Raum','Lights, scene, light colour and brightness for every room')}</small></span>${icon('chevron-right')}</button>`:''}
      <div id="follow"></div></article>
    <article><h2>${t('Das teilt Light Captain','What Light Captain shares')}</h2>
      <p>${zones.length?t(`${shared.length} von ${zones.length} Zonen sind geteilt. Tippe auf eine Zone, um das zu ändern.`,`${shared.length} of ${zones.length} zones are shared. Tap a zone to change that.`):t('Noch keine Zonen eingerichtet.','No zones set up yet.')}</p>
      ${list(shared)}${local.length?`<details class="connectLocal"><summary>${t('Nur in Light Captain','Only in Light Captain')} (${local.length})</summary>${list(local)}</details>`:''}</article>`
  }
  draw(){
    const {zones,captains,status}=this.data
    const tabs=['Übersicht','Alle Leuchten','Captain Connect','Analyse',this.language==='en'?'History':'Verlauf','Diagnose',captains.includes('fab3d')?'Raumkarte':'Räume','Automationen','Zonen','Einstellungen',this.language==='en'?'Scenes & profiles':'Szenen & Profile']
    const titles=['Light Captain','Beleuchtung','Captain Connect','Energie & Laufzeiten',this.language==='en'?'History':'Verlauf','Diagnose',tabs[6],'Automationen','Lichtzonen','Einstellungen',tabs[10]]
    const tags=['Intelligente Lichtsteuerung für dein Zuhause','Zustände und Helligkeit','Verbindungen, Hausmodus und Freigaben','Leistung, Verbrauch und Kosten',this.language==='en'?'When the light switched and why':'Wann das Licht geschaltet hat und warum','Erreichbarkeit und Konflikte','Beleuchtung nach Bereichen','Prioritäten, Zeiten und Sensoren','Leuchten mit gemeinsamer Automatik',this.language==='en'?'Automation, overview, connections and backup':'Automatik, Übersicht, Verbindungen und Sicherung',this.language==='en'?'Scenes, daily curves and light areas':'Szenen, Tagesverläufe und Lichtbereiche']
    const icons=['view-dashboard-outline','lightbulb-group-outline','link-variant','chart-line','history','heart-pulse','floor-plan','robot-outline','layers-outline','cog-outline','palette-outline']
    // Three entries for everyday use. Everything that is set up once lives in the settings and leads back there.
    // Users without settings keep the analysis here.
    const pages=this.guest?[0,...(this.data.analysis?[3]:[])]:[0,4,9],page=pages.includes(this.tab)?this.tab:9
    const focused=this.root.activeElement
    const keepFocus=focused?.dataset?.lamp?'[data-lamp="'+focused.dataset.lamp+'"]':['wheel','pickDim','pickKelvin'].includes(focused?.id)?'#'+focused.id:''
    const keepSearch=focused?.id==='find',caret=keepSearch?focused.selectionStart:0
    const scrollNav=this.root.querySelector('nav')?.scrollLeft||0
    const lights=[...new Set([...Object.keys(this.h.states),...Object.keys(this.data.lightProfiles||{})])].filter(x=>x.startsWith('light.')).sort()
    this.rooms=this.roomIndex()
    this.directory(zones,lights)
    const studioPage=this.tab===10?this.studio?.sub(10)||'scenes':this.studio?.sub(this.tab)||''
    const selected=this.zoneOpen()?zones.findIndex(z=>z.name===this.focusZone):-1
    const focusedRoom=selected>=0
    if(this.openArea!=null&&!this.rooms.has(this.openArea))this.openArea=null
    if(this.pickArea!==this.openArea){this.picked.clear();this.pickMode=null;this.pickHold=0;this.pickArea=this.openArea}
    for(const id of this.picked)if(!this.rooms.get(this.openArea)?.shown.includes(id))this.picked.delete(id)
    const openRoom=this.tab===0&&!focusedRoom&&this.openArea!=null?this.rooms.get(this.openArea):null
    const home=this.tab===0&&!focusedRoom&&!openRoom
    const card=(z,i)=>{
      const d=this.data.details?.[i]||{},en=this.language==='en'
      const pill=`<span data-count="${i}" class="pill"></span>
        <button data-power="${i}" aria-label="${en?'Zone power':'Zonenschalter'} · ${esc(z.name)}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v9M6 6a9 9 0 1 0 12 0"/></svg></button>`
      const readings=[d.presence==='on'?(en?'Occupied':'Belegt'):d.presence==='off'?(en?'Free':'Frei'):'',
        d.lux!=null?d.lux+' lx':'',d.watts!=null?d.watts+' W':'',d.pause?esc(d.priority):''].filter(Boolean)
      return `<article class="roomCard">${this.roomHeader(this.zoneArea(z),z.name,z.trial?'Simulation':z.auto?'Automatik':'Manuell',pill)}
      <div class="roomControls">${z.lights.some(id=>this.capabilities(id).dim)?`<input type="range" min="1" max="100" data-dim="${i}" aria-label="${en?'Zone brightness':'Zonenhelligkeit'} · ${esc(z.name)}"><output></output>`:''}
        <button data-why="${i}" aria-expanded="false">${en?'Why?':'Warum?'}</button>${[0,8].includes(this.tab)?`<button data-open="${i}">${focusedRoom?(en?'Back':'Zurück'):'Details'}</button>`:`<button data-expand="${i}" aria-expanded="${this.view!=='compact'}">Details</button>`}</div>
      ${readings.length||d.comfort?.kind?`<div class="readings">${readings.map(t=>`<span>${t}</span>`).join('')}
        ${d.comfort?.kind?`<span>${d.comfort.kind==='arrival'?(en?'Arrival':'Heimkehr'):(en?'Path light':'Orientierung')} · ${d.comfort.remaining>0?
          `<b data-remaining="${this.receivedAt+d.comfort.remaining*1000}">${Number(d.comfort.remaining)} s</b>`:(en?'Waiting':'Wartet')}</span>`:''}</div>`:''}
      ${this.protectionCard(i,z,d.protection)}
      ${this.runtimeWarning(d.long_running)}
      ${focusedRoom&&[0,2,8].includes(this.sub)?this.handover?.strip(i)||'':''}
      ${this.playback(i,d.timeline)}
      <div class="trace" hidden>${this.trace(z,i,d)}</div>
      ${focusedRoom?`<div class="views sections">${(en?['Lights','Scenes','Automation','Presence','Adaptive','Daylight','Energy','History','Settings']:['Beleuchtung','Szenen','Automatik','Anwesenheit','Tagesprofil','Tageslicht','Energie','Verlauf','Einstellungen']).map((name,n)=>`<button data-section="${n}" aria-pressed="${n===this.sub}">${name}</button>`).join('')}</div>
        ${this.zoneSection(z,i,d)}`:''}
      <div class="devices"${focusedRoom?this.sub!==0?' hidden':'':this.view==='compact'?' hidden':''}>
      ${z.auto||z.trial?`<p>${esc(this.decisionText(status[i],d.priority))}${z.trial?(en?' · Target ':' · Ziel ')+(d.target==null?'–':d.target+' %'):''}</p>`:''}
      ${z.lights.slice(0,6).map(id=>this.row(id)).join('')}
      ${z.lights.length>6?`<details><summary>Weitere Leuchten (${z.lights.length-6})</summary>${z.lights.slice(6).map(id=>this.row(id)).join('')}</details>`:''}
      </div>
      <div class="actions"${focusedRoom&&this.sub!==1?' hidden':''}>
      ${z.scenes.length?`<details><summary>HA-Szenen (${z.scenes.length})</summary>${z.scenes.map(s=>`<button data-scene="${esc(s)}">▶ ${this.name(s)}</button>`).join('')}</details>`:''}
      ${z.presets.map((p,j)=>`<div><button data-run="${i},${j}">▶ ${esc(p.name)}</button><button data-preview="${i},${j}">Vorschau</button><button data-preset="${i},${j}">Bearbeiten</button></div>`).join('')}
      <button data-preset="${i},-1">＋ Szene</button>${this.timelines(i,z,d)}</div><div class="settings"${focusedRoom&&this.sub!==8?' hidden':''}><button data-edit="${i}">Zone bearbeiten</button>
      <button data-profile="${i}">Neutrale Vorlage speichern</button></div></article>`
    }
    const toggles=!focusedRoom&&this.drawnTab===this.tab&&this.drawnView===this.view?
      [...this.root.querySelectorAll('[data-why],[data-expand]')].map(b=>[b.hasAttribute('data-why')?'why':'expand',b.dataset.why??b.dataset.expand,b.getAttribute('aria-expanded')]):[]
    this.drawnView=this.view
    const expanded=this.drawnFocus===this.focusZone&&this.drawnArea===this.openArea&&!this.homeEdit&&this.drawnSection===this.sub&&this.drawnTab===this.tab&&this.drawnPage===this.page&&this.drawnStep===this.setup?.step?
      [...this.root.querySelectorAll('details')].map(e=>e.open):[]
    const kept=this.tab===2&&this.drawnTab===2?['partners','deviations','follow','connectAgree'].map(id=>this.root.querySelector('#'+id)).filter(Boolean):[]
    const rowsOpen=this.tab===2?new Set([...this.root.querySelectorAll('[data-keep][open]')].map(el=>el.dataset.keep)):null
    this.drawnTab=this.tab;this.drawnPage=this.page;this.drawnStep=this.setup?.step
    this.drawnFocus=this.focusZone;this.drawnSection=this.sub;this.drawnArea=this.openArea
    this.root.innerHTML=`<style>
    ${COLOURS}
    *{box-sizing:border-box}main{min-height:100%;display:grid;grid-template-columns:248px minmax(0,1fr)}
    ha-icon,.ic{--mdc-icon-size:20px;width:var(--mdc-icon-size);height:var(--mdc-icon-size);flex:none;display:inline-flex}
    aside{height:100vh;max-height:100vh;position:sticky;top:0;display:flex;flex-direction:column;min-width:0;background:var(--side);border-right:1px solid var(--sideline)}
    .brand{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px 12px 18px;text-align:center}
    .brand ha-menu-button{position:absolute;left:4px;top:4px}.brand [data-collapse]{position:absolute;right:8px;top:10px}
    .logo{width:64px;height:64px;flex:none;border-radius:18px;overflow:hidden;box-shadow:0 2px 8px rgb(0 0 0/.18)}.logo svg{display:block;width:100%;height:100%}
    .appname{font-size:22px;font-weight:700;line-height:1.05;letter-spacing:-.01em}.appname span{display:block}.appname span+span{color:var(--accent)}
    .version{padding:2px 10px;border-radius:999px;background:var(--wash);color:var(--dim);font-size:11px;font-weight:500;letter-spacing:.03em}
    nav{display:flex;flex-direction:column;gap:3px;padding:8px 10px;overflow-y:auto;flex:1 1 auto;min-height:0;scrollbar-width:thin}
    .tab{position:relative;display:flex;flex:none;align-items:center;gap:14px;width:100%;margin:0;padding:11px 14px;border:0;border-radius:12px;background:none;color:var(--navtext);font-size:14px;font-weight:400;text-align:left}
    .tab :is(ha-icon,.ic){--mdc-icon-size:21px;color:var(--navicon)}.tab span{flex:1}
    .tab:hover{background:var(--btn)}.tab.active,.tab.active:hover{background:var(--navon);color:var(--navontext);font-weight:600}
    .tab.active :is(ha-icon,.ic){color:var(--accent)}.tab.active:before{content:'';position:absolute;left:0;top:9px;bottom:9px;width:3px;border-radius:3px;background:var(--brand);box-shadow:0 0 10px var(--brand)}
    .sidefoot{display:grid;gap:8px;margin:10px 12px 14px;padding:12px 14px;border-radius:14px;background:var(--soft);border:1px solid var(--line);font-size:13px}
    .sidefoot>div{display:flex;align-items:center;gap:8px}.sidefoot small{flex:1;line-height:1.35}
    .sidefoot i{width:10px;height:10px;flex:none;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px #22c55e40}
    .sidefoot.warn i{background:#f59e0b;box-shadow:0 0 0 3px #f59e0b40}
    .plain{display:grid;place-items:center;width:34px;height:34px;padding:0;margin:0;border:0;background:none;color:var(--dim);border-radius:10px}.plain:hover{background:var(--btn);color:var(--accent)}
    .workspace{min-width:0;padding:18px 24px 40px;width:100%;max-width:1848px;margin:0 auto}
    .workspace:has(form) :is(.metrics,.tools,[data-language]){display:none}
    progress{width:100%;accent-color:var(--brand)}
    .head,.tools,.pager,.zonehead,.row,label,.condition,.days{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
    .head,.zonehead{justify-content:space-between}.head{margin:0 0 16px}
    .top{display:flex;align-items:center;flex-wrap:wrap;gap:12px 16px;min-height:64px;margin:0 0 16px}
    .top small{display:block;font-size:14px;margin-top:4px}.top .look{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
    .top captain-appearance-v1{--primary-text-color:var(--text);--card-background-color:var(--bg)}
    .top.hero{padding:16px 0 10px}.top.hero h1{font-size:46px;letter-spacing:-.03em}.top.hero small{font-size:19px;color:color-mix(in srgb,var(--text) 82%,transparent)}
    h1,h2,h3,p{margin:0}h1{font-size:26px;font-weight:700;line-height:1.15;letter-spacing:-.02em}h2{font-size:17px;font-weight:600;line-height:1.3;margin:4px 0 10px}h3{font-size:15px;margin:5px 0}
    small,p{color:var(--dim)}p{margin:9px 0}small{font-size:12px}a,b.on{color:var(--accent)}
    article,.metric,dialog{min-width:0;border:1px solid var(--line);border-radius:var(--radius);padding:18px var(--pad);background:var(--card);color:var(--text);margin:0 0 var(--gap);box-shadow:var(--shadow);overflow-wrap:anywhere}
    input,select{font:inherit;background:var(--field);border:1px solid var(--edge);border-radius:10px;color:inherit;padding:8px 11px;max-width:100%;min-width:0;accent-color:var(--range)}
    button{display:inline-flex;align-items:center;justify-content:center;gap:7px;font:inherit;font-weight:500;color:inherit;background:var(--btn);border:1px solid var(--line);border-radius:12px;padding:8px 13px;margin:3px 4px 3px 0;max-width:100%;min-width:0;cursor:pointer;transition:border-color .12s}
    button :is(ha-icon,.ic){--mdc-icon-size:18px}button[hidden]{display:none}
    button:hover{background:var(--btnhover);border-color:var(--edge)}button:disabled{opacity:.42;cursor:default}
    button>*{pointer-events:none}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    button.active,button[aria-pressed=true]{background:var(--primary);color:var(--onbrand);border-color:transparent;font-weight:600}
    .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:var(--gap)}
    .metric{display:flex;align-items:center;justify-content:flex-start;gap:16px;margin:0;padding:16px 18px;text-align:left;font-weight:400;overflow:hidden;background:radial-gradient(140% 120% at 100% 100%,color-mix(in srgb,var(--kc) 9%,transparent),transparent 55%),var(--card)}
    button.metric:hover{background:radial-gradient(140% 120% at 100% 100%,color-mix(in srgb,var(--kc) 18%,transparent),transparent 60%),var(--card);border-color:color-mix(in srgb,var(--kc) 45%,transparent)}
    .kring{position:relative;display:grid;place-items:center;width:64px;height:64px;flex:none;color:var(--kc)}.kring :is(ha-icon,.ic){--mdc-icon-size:26px}
    .kring>svg:first-child{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.kring circle{fill:none;stroke:color-mix(in srgb,var(--kc) 18%,transparent);stroke-width:4}
    .kring .arc{stroke:var(--kc);stroke-linecap:round}.kring .arc[stroke-dasharray^="0 "]{stroke:none}
    :host([light]) .kring{color:color-mix(in srgb,var(--kc) 72%,#3a2500)}
    .kb{display:grid;min-width:0}.kb>span{font-size:13px;color:var(--dim)}.kb b{font-size:28px;font-weight:600;line-height:1.2;letter-spacing:-.02em}
    .chead{display:flex;align-items:center;flex-wrap:wrap;gap:8px 11px;margin-bottom:14px}.chead h2{margin:0}.chead button{margin:0}.grow{flex:1}
    .chead #find{flex:0 1 220px}.cico{display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:9px;background:var(--wash);color:var(--accent)}.cico :is(ha-icon,.ic){--mdc-icon-size:18px}
    .segment{display:flex;flex-wrap:wrap;gap:3px;padding:3px;border-radius:20px;background:var(--soft);border:1px solid var(--line)}.segment button{margin:0;border:0;border-radius:999px;background:none;font-size:13px;padding:6px 13px}
    .segment button:hover{background:var(--btn)}.segment button[aria-pressed=true]{background:var(--primary)}
    captain-house-v1{margin-bottom:calc(var(--gap) + 4px);--ch-text:var(--text);--ch-card:var(--card);--ch-menu:var(--soft);--ch-line:var(--line);--ch-dim:var(--dim);--ch-accent:var(--accent);--ch-on:var(--bg);--ch-btn:var(--btn);--ch-radius:var(--radius)}
    .dash{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:calc(var(--gap) + 4px) var(--gap)}.dashWidget{grid-column:1/-1;min-width:0}.width-wide{grid-column:span 4}.width-half{grid-column:span 3}.width-third{grid-column:span 2}.dashWidget>article,.dashWidget>div>article{margin:0}.dashWidget:is(.w-actions,.w-notices,.w-favorites):not(.editing){display:grid}
    .w-rooms:not(.editing)>article{padding:0;border:0;background:none;box-shadow:none}
    .homeBar{position:sticky;top:10px;z-index:4;border-color:color-mix(in srgb,var(--brand) 45%,transparent)}.homeBar h3{font-size:13px;color:var(--dim)}
    .chips{display:flex;flex-wrap:wrap;gap:8px}.chips .pill{display:inline-flex;margin:0;border-radius:999px;padding:7px 13px;font-size:13px;background:var(--btn)}.chips .pill[aria-pressed=true]{background:var(--wash);color:var(--accent);border-color:color-mix(in srgb,var(--brand) 45%,transparent)}
    .chips .pill b{display:grid;place-items:center;min-width:18px;height:18px;border-radius:9px;background:var(--brand);color:#261b09;font-size:11px}
    .dashWidget.editing{padding:10px;border:1px dashed color-mix(in srgb,var(--brand) 50%,transparent);border-radius:22px}.dashWidget.editing .metrics+article{margin-top:12px;box-shadow:none}.dashWidget [inert]{opacity:.62}
    .wtools{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}.wtools>button{width:36px;height:36px;padding:0;margin:0}.wtools .segment button{padding:5px 11px}
    .handle{display:grid;place-items:center;width:34px;height:38px;flex:none;color:var(--dim);cursor:grab;touch-action:none;border-radius:10px}.handle:hover{background:var(--btn);color:var(--accent)}.handle>*{pointer-events:none}
    .dragging{outline:2px solid var(--brand);outline-offset:2px;opacity:.75}.dragging .handle{cursor:grabbing}
    .roomWrap{container:rooms/inline-size}
    .roomGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));grid-auto-rows:minmax(142px,auto);grid-auto-flow:dense;gap:14px}
    .size-m,.size-l,.size-xl{grid-row:span 2}.size-xl{grid-column:1/-1}
    @container rooms (min-width:674px){.size-l{grid-column:span 2}}
    @container rooms (max-width:673px){.size-l{grid-row:span 3}.size-xl{grid-row:span 4}}
    .roomTile{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;gap:8px;margin:0;padding:14px 16px;border-radius:18px;overflow:hidden;color:#fff;background:#221d18}
    .roomTile.lit{border-color:color-mix(in srgb,var(--brand) 60%,transparent)}.roomTile input{accent-color:var(--brand);color-scheme:dark}.roomTile.off>.tilePhoto{opacity:.35;filter:grayscale(1)}
    .tilePhoto,.tilePhoto:hover{position:absolute;inset:0;z-index:-1;display:grid;place-items:center;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;color:#ffffff40;background:linear-gradient(150deg,#4a3a28,#1d1a18 70%)}
    .tilePhoto :is(ha-icon,.ic){--mdc-icon-size:54px}.tilePhoto .roomPhoto{z-index:1;filter:brightness(calc((100% - var(--shade))*var(--intensity,1)));transition:filter .5s}
    .tilePhoto:after{content:'';position:absolute;inset:0;z-index:2;background:linear-gradient(to top,#0c0b0ae6 0%,#0c0b0aa8 34%,#0c0b0a1f 68%,#0c0b0a40 100%)}.size-s>.tilePhoto:after{background:linear-gradient(to right,#0c0b0ad9 0%,#0c0b0a99 55%,#0c0b0a4d 100%)}
    .editing>.tilePhoto:after{background:#0c0b0a99}
    .tileTop{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.tag{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:#0c0b0ab3;color:#fff;font-size:12.5px;font-weight:600;line-height:1.35}.tag :is(ha-icon,.ic){--mdc-icon-size:14px;width:14px;height:14px}
    .tileTop:has(>[data-area-power]){position:relative;min-height:42px;padding-right:52px}.roomTile:not(.editing) .tileTop>[data-area-power]{position:absolute;right:0;top:0}
    .tag.motion{position:relative;z-index:1;margin:0;border:0;gap:7px;padding-right:6px;color:#ffffffc4}.tag.motion:hover:not(:disabled){background:#0c0b0ae0}.tag.motion i{position:relative;flex:none;width:28px;height:16px;border-radius:99px;background:#ffffff40}.tag.motion i:after{content:'';position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .15s}
    .tag.motion[aria-checked=true]{color:#fff}.tag.motion[aria-checked=true] i{background:#22a35a}.tag.motion[aria-checked=true] i:after{transform:translateX(12px)}.size-s .tag.motion span{display:none}
    .zoneLine{display:flex;align-items:center;gap:10px;padding:0;border-top:1px solid var(--line)}.zoneLine .line{flex:1;width:auto;border-top:0;margin:0}.zoneLine :is(.pill,.connectSwitch){flex:none;margin:0;padding-block:0}.zoneLine .pill{padding:6px 14px}
    .lit .tileTop [data-tile-count]{background:var(--brand);color:#261b09}
    .roomTile .round{background:#0c0b0a99;color:#fff;border-color:#ffffff38}.roomTile .round[aria-pressed=true]{background:var(--primary);color:var(--onbrand);border-color:transparent}
    .tileFacts,.tileScenes{display:flex;flex-wrap:wrap;gap:6px}.tileFacts>span{display:inline-flex;align-items:center;gap:5px;font-size:13.5px;margin-right:8px}.tileFacts :is(ha-icon,.ic){--mdc-icon-size:16px;width:16px;height:16px;color:#ffd089}.tileFacts .alert,.tileFacts .alert :is(ha-icon,.ic){color:#ffb0a3}
    .size-m .tileFacts>span,.size-l .tileFacts>span,.size-xl .tileFacts>span{margin:0;padding:4px 10px;border-radius:999px;background:#ffffff24}
    .tileScenes button{position:relative;z-index:1;margin:0;padding:6px 12px;border-color:#ffffff38;border-radius:999px;background:#0c0b0a99;color:#fff;font-size:13px}.tileScenes button:hover{background:#0c0b0ae0}
    .tileId{display:grid;flex:1 1 0;min-width:0}.tileId small{color:#ffffffd9}
    .settingsGroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:var(--gap);margin-bottom:var(--gap);align-items:start}.settingsGroups>article{margin:0}
    .settingsList{padding-bottom:6px}.settingsList .line{padding:14px 6px}.settingsList h2+.line{border-top:0}
    .tag.held{background:#f59e0b;color:#261b09}.tileDid{color:#ffffffd9;font-size:13px;line-height:1.35}
    .dashWidget>.blockNote+.blockNote{margin-top:var(--gap)}.blockNote{display:flex;gap:14px;border-color:#f59e0b80;border-left:4px solid #f59e0b}.blockNote>:first-child{color:#f59e0b;--mdc-icon-size:26px;margin-top:2px}.blockNote>div{flex:1;min-width:0}.blockNote h2{margin:0}.blockNote p{max-width:82ch}
    .history h2{margin:20px 0 6px}.moment{display:flex;align-items:flex-start;gap:12px;padding:10px 4px;border-top:1px solid var(--line)}.history h2+.moment{border-top:0}.moment time{flex:none;width:44px;color:var(--dim);font-variant-numeric:tabular-nums}.moment i{width:10px;height:10px;flex:none;margin-top:6px;border-radius:50%;background:var(--muted)}.moment.on i,.moment.change i{background:var(--brand)}.moment:is(.held,.conflict,.offline) i{background:#f59e0b}.moment span{flex:1;min-width:0;display:grid}.moment strong{font-weight:600}.moment small{font-size:13px}.moment b{flex:0 1 auto;max-width:42%;font-weight:400;color:var(--dim);font-size:13px;text-align:right}
    .thumb{position:relative;isolation:isolate;display:grid;place-items:center;width:78px;height:78px;flex:none;margin:0;padding:0;overflow:hidden;border:0;border-radius:12px;background:var(--soft);color:var(--muted)}
    .thumb :is(ha-icon,.ic){--mdc-icon-size:30px}.thumb .roomPhoto{z-index:1;filter:brightness(calc((100% - var(--shade))*var(--intensity,1)))}
    .tileBody{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}.size-s .tileBody{gap:3px}.tileName{display:block;margin:0;padding:0;border:0;background:none;color:#fff;font-size:21px;font-weight:650;line-height:1.2;letter-spacing:-.01em;text-align:left;overflow-wrap:anywhere;text-shadow:0 1px 8px #000a}.tileName:hover{background:none;color:#ffd089}.size-s .tileName{font-size:17px}.size-l .tileName,.size-xl .tileName{font-size:28px}
    .roomCard.lit [data-tile-count]{color:var(--accent);font-weight:600}.tileDim{display:flex;align-items:center;gap:10px}.tileDim input{flex:1 1 0;width:0;padding:0;margin:0;height:18px}.tileDim output{min-width:42px;font-size:13px;text-align:right}
    .tileTools{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.tileTools>button{width:36px;height:36px;padding:0;margin:0}.tileTools .segment button{min-width:36px;padding:6px 8px}
    .editing>:is(.tileTop,.tileTools) :is(.segment,.tileTools>button){color:var(--text)}.tileTools>button{color:var(--text)}.tileTools .segment{background:var(--bg)}.roomTile .handle{color:#fff}
    .round{width:42px;height:42px;padding:0;margin:0;border-radius:50%;flex:none}.round :is(ha-icon,.ic){--mdc-icon-size:20px}
    .quiet{font-size:13px;margin:14px 0 0}.linkish{display:inline;padding:0;margin:0;border:0;background:none;color:var(--accent);text-decoration:underline;text-underline-offset:3px;font-size:13px}.linkish:hover{background:none}
    .quick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.quick button{flex-direction:column;justify-content:center;gap:9px;margin:0;min-height:88px;font-size:13px;white-space:normal;background:var(--tile)}.quick :is(ha-icon,.ic){--mdc-icon-size:26px;color:var(--accent)}.quick button[aria-pressed=true]{background:var(--primary)}.quick button[aria-pressed=true] :is(ha-icon,.ic){color:inherit}
    .line{display:flex;justify-content:flex-start;gap:12px;width:100%;margin:0;padding:10px 6px;border:0;border-top:1px solid var(--line);border-radius:0;background:none;text-align:left}.line:hover{background:var(--btn)}.line>span{flex:1;min-width:0;display:grid}.line strong{font-weight:600}.line>:first-child{color:var(--accent)}.line>:last-child{color:var(--dim)}
    .connectRow{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 4px}.connectRow>span{flex:1;min-width:0;display:grid;gap:2px}.connectRow strong{font-weight:600}.connectRow small{font-size:13px;line-height:1.4}.connectRow>:first-child{color:var(--accent)}.connectRow.off{border-top:1px solid var(--line);opacity:.7}
    .connectItem{padding:0;border-top:1px solid var(--line)}.connectItem>summary{list-style:none;font-weight:400}.connectItem>summary::-webkit-details-marker{display:none}.connectItem>summary:after{content:'';width:8px;height:8px;flex:none;margin:0 6px;border:solid var(--dim);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px)}.connectItem[open]>summary:after{transform:rotate(225deg) translate(-2px,-2px)}
    .connectItem>:not(summary){margin-left:36px}.connectItem>:last-child{margin-bottom:14px}.connectItem dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 16px;margin-top:4px;margin-bottom:12px;font-size:14px}.connectItem dt{color:var(--dim)}.connectItem dd{margin:0}.connectItem>a{display:inline-flex;align-items:center;min-height:40px}
    .state{flex:none;max-width:45%;padding:4px 11px;border-radius:999px;background:var(--soft);font-size:12.5px;font-weight:600;color:var(--dim)}.state.ok{background:#22c55e26;color:color-mix(in srgb,#16a34a 62%,var(--text))}.state.warn{background:#f59e0b26;color:color-mix(in srgb,#d97706 58%,var(--text))}.state.bad{background:#ef444426;color:color-mix(in srgb,#dc2626 62%,var(--text))}
    .connectSum{display:flex;align-items:center;gap:10px;margin:14px 0;color:var(--text);font-weight:600}.connectSum i{width:10px;height:10px;flex:none;border-radius:50%;background:var(--muted)}.connectSum.ok i{background:#22c55e;box-shadow:0 0 0 3px #22c55e40}.connectSum.warn i{background:#f59e0b;box-shadow:0 0 0 3px #f59e0b40}
    .connectAgree{display:flex;align-items:center;gap:8px;padding-top:12px;border-top:1px solid var(--line)}.connectAgree[hidden]{display:none}.connectAgree :is(ha-icon,.ic){color:#22a551}.connectMode p b{color:var(--accent)}.connectMode .chips{margin:10px 0 16px}.connectMode .pill{min-height:40px}
    .connectSwitch{display:flex;align-items:center;gap:14px;padding:8px 0}.connectSwitch>span{flex:1;min-width:0;display:grid;gap:2px}.connectSwitch strong{font-weight:600;font-size:14px}.connectSwitch small{font-size:13px;line-height:1.4}.connectSwitch button{position:relative;flex:none;width:52px;height:44px;margin:0;padding:0;border:0;background:none}.connectSwitch button:before{content:'';position:absolute;inset:8px 0;border-radius:999px;background:var(--btnhover);border:1px solid var(--edge)}.connectSwitch i{position:absolute;left:4px;top:12px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0006;transition:transform .15s}.connectSwitch [aria-checked=true]:before{background:var(--brand);border-color:transparent}.connectSwitch [aria-checked=true] i{transform:translateX(24px)}
    .connectHint{padding:9px 12px;border-radius:12px;background:var(--wash);color:var(--text);font-size:13px}.connectLocal{border-top:1px solid var(--line);padding:0}.connectLocal>summary{padding:16px 4px;color:var(--dim)}
    @container(max-width:600px){.connectItem>:not(summary){margin-left:4px}.connectRow{flex-wrap:wrap}.connectRow>.state{order:3;margin-left:32px;max-width:none}.connectRow>span{flex:1 1 60%}.connectItem dl{grid-template-columns:minmax(0,1fr);gap:0}.connectItem dd{margin-bottom:8px}}
    .chead+.line{border-top:0}.firstZone{margin-top:var(--gap)}
    input[type=color]{width:54px;height:36px;padding:4px}
    .roomBar{display:flex;justify-content:space-between;gap:8px;margin-bottom:12px}.roomBar button{margin:0}
    .roomTile:not(.editing) .tileName:after{content:'';position:absolute;inset:0;border-radius:inherit}.roomTile:not(.editing) :is(.tileDim,.round){position:relative;z-index:1}.roomTile:not(.editing):hover .roomPhoto{filter:brightness(calc((100% - var(--shade))*min(1.05,var(--intensity,1) + .12)))}.roomTile:not(.editing):hover{border-color:color-mix(in srgb,var(--brand) 55%,transparent)}
    .facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px;margin-top:14px}.fact{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:var(--soft);border:1px solid var(--line);min-width:0}.fact>span{display:grid;min-width:0}.fact b{font-weight:600;font-size:15px}.fact :is(ha-icon,.ic){color:var(--accent)}.fact.alert b,.fact.alert :is(ha-icon,.ic){color:var(--red)}
    .sceneChip{display:inline-flex;max-width:100%;border:1px solid var(--edge);border-radius:999px;background:var(--btn);overflow:hidden}.sceneChip button{display:inline-flex;align-items:center;gap:8px;margin:0;border:0;border-radius:999px;background:none;font-size:13px;padding:8px 14px;min-width:0;text-align:left}.sceneChip button+button{padding:8px 12px 8px 8px;color:var(--dim)}.sceneChip button:hover{background:var(--btnhover)}.sceneChip button[aria-pressed=true]{background:var(--primary)}.sceneChip button[aria-pressed=true] :is(ha-icon,.ic){color:inherit}.sceneChip button:focus-visible{outline-offset:-3px}.sceneChip :is(ha-icon,.ic){--mdc-icon-size:16px;color:var(--accent)}.sceneChip button+button :is(ha-icon,.ic){color:inherit}
    .dots{display:inline-flex}.dots i{width:14px;height:14px;border-radius:50%;border:1px solid #0003}.dots i+i{margin-left:-5px}.sceneCard .chips{margin-bottom:12px}.sceneCard details .chips{margin-top:10px}.snap{max-width:420px}
    .lampLayout{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:var(--gap);align-items:start;margin:var(--gap) 0}.lampLayout>article{margin:0}.lampLayout>article:only-child{grid-column:1/-1}.picker{position:sticky;top:14px;scroll-margin-top:70px}.pickJump{display:none}.focusRoom .roomCard .framed{min-height:clamp(150px,22cqw,250px)}.sceneCard .chips+button{margin-top:0}
    .lamps{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:10px}
    .lamp{display:flex;align-items:center;gap:6px;padding-right:10px;border-radius:14px;border:1px solid var(--line);background:var(--tile);min-width:0}.lampPick{display:flex;flex:1;align-items:center;gap:11px;min-width:0;margin:0;padding:10px;border:0;border-radius:14px;background:none;text-align:left}.lampPick:hover,.lampPick[aria-pressed=true]{background:none;color:inherit}
    .lampText{display:grid;flex:1;min-width:0}.lampText strong{font-weight:600;font-size:14px;overflow-wrap:anywhere}.lampText small.on{color:var(--accent)}
    .bulb{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:50%;background:var(--soft);color:var(--dim)}.bulb .fixtureGlyph{color:inherit}.lamp.lit .bulb{background:var(--lamp);color:var(--ink);box-shadow:0 0 14px color-mix(in srgb,var(--lamp) 45%,transparent)}
    .lamp:has([data-lamp][aria-pressed=true]){border-color:var(--brand);box-shadow:0 0 0 1px var(--brand);background:var(--wash)}
    .lamp.off :is(.bulb,strong){opacity:.45}.lampPick>.round{display:grid;place-items:center;border:1px solid var(--edge);background:var(--btn)}.lampPick[data-room-show][aria-pressed=true]>.round{background:var(--primary);color:var(--onbrand);border-color:transparent}
    .chead .pill{border:1px solid var(--edge);padding:7px 13px;font-size:13px}.chead .pill[aria-pressed=true]{background:var(--wash);color:var(--accent);border-color:var(--brand)}
    .pickDim{display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin:0 0 14px;font-size:13px}.pickDim span{color:var(--dim)}.pickDim output{grid-row:1;grid-column:2;font-weight:600}.pickDim input{grid-column:1/-1;width:100%;padding:0;margin:0;height:26px}
    .pickDim #pickKelvin{appearance:none;height:16px;margin:5px 0;border-radius:9px;border:1px solid var(--edge);background:linear-gradient(90deg,#ffae5c,#ffd9a8,#fff,#cfe0ff)}#pickKelvin::-webkit-slider-thumb{appearance:none;width:24px;height:24px;border-radius:50%;background:#fff;border:3px solid #24272b;box-shadow:0 1px 5px #0007}#pickKelvin::-moz-range-thumb{width:19px;height:19px;border-radius:50%;background:#fff;border:3px solid #24272b}#pickKelvin:disabled{opacity:.4}
    .picker .segment{margin-bottom:14px}.picker .segment button{flex:1}
    .wheelBox{display:grid;place-items:center;margin:4px 0 16px}#wheel{position:relative;width:min(100%,230px);aspect-ratio:1;border-radius:50%;cursor:crosshair;touch-action:none;background:radial-gradient(closest-side,#fff,#fff0),conic-gradient(red,#ff0,lime,aqua,blue,#f0f,red);box-shadow:0 0 0 1px var(--line),0 6px 22px #0004}#wheel:focus-visible{outline:2px solid var(--accent);outline-offset:4px}#wheel[aria-disabled=true]{opacity:.35;cursor:default}
    #wheel i{position:absolute;width:28px;height:28px;transform:translate(-50%,-50%);border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #0008,0 2px 8px #0008;pointer-events:none}#wheel.idle i{opacity:.45}
    .swatches{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:7px;margin-bottom:12px}.swatches :is(button,label){aspect-ratio:1;min-height:0;min-width:0;width:100%;margin:0;padding:0;border-radius:50%;border:2px solid var(--edge)}.swatches button:hover{border-color:var(--text)}.swatches button:disabled{opacity:.35}.swatches label{display:block;overflow:hidden;position:relative;background:conic-gradient(red,#ff0,lime,aqua,blue,#f0f,red)}.swatches input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0}.swatches label:focus-within{outline:2px solid var(--accent);outline-offset:2px}
    .whites{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px}.whites button{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;padding:8px 10px}.whites i{width:16px;height:16px;flex:none;border-radius:50%;border:1px solid #0003}
    .roomEditing .chips{margin-bottom:10px}.roomEditing .pill{max-width:100%;text-align:left}.roomEditing .pill[aria-pressed=false]{color:var(--dim)}.roomEditing .pill small{opacity:.75}.roomEditing .pill :is(ha-icon,.ic){--mdc-icon-size:16px}.roomEditing .homeBar h2{overflow-wrap:anywhere}.roomEditing select{max-width:100%}
    .setup{max-width:980px;margin:0 auto}.setup h2{font-size:22px;letter-spacing:-.01em;outline:none}.setup article>p:first-of-type{font-size:15px;max-width:64ch}
    .steps{display:flex;gap:8px;list-style:none;padding:0;margin:0 0 var(--gap)}.steps li{flex:1;min-width:0;padding-top:10px;border-top:3px solid var(--edge);font-size:13px;color:var(--dim)}.steps li.done{border-color:color-mix(in srgb,var(--brand) 55%,transparent)}.steps li[aria-current]{border-color:var(--brand);color:var(--text);font-weight:600}
    .pickGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:10px;margin:14px 0}.pickRoom,.pickRoom[aria-pressed=true]{display:flex;align-items:center;gap:12px;margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--tile);color:inherit;text-align:left;font-weight:400}.pickRoom[aria-pressed=true]{border-color:var(--brand);background:var(--wash)}
    .pickCell{position:relative;display:grid}.pickCell>.photoPick{position:absolute;left:10px;top:50%;width:64px;height:64px;margin:-32px 0 0;padding:0;border:0;border-radius:12px;background:none}.setupHead{display:flex;align-items:center;gap:12px}.setupHead .thumb{width:58px;height:58px}
    .photoPick{position:relative;cursor:pointer}.photoPick:hover{background:none}.photoPick>i{position:absolute;right:3px;bottom:3px;z-index:2;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#141619dd;color:#fff}.photoPick>i :is(ha-icon,.ic){--mdc-icon-size:13px;width:13px;height:13px}
    .stock{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin:12px 0}.stock button{display:grid;grid-template-rows:auto 1fr;justify-items:center;align-items:center;gap:0;margin:0;padding:0;overflow:hidden;border-radius:12px;font-size:12px;line-height:1.25;text-align:center}.stock img{display:block;width:100%;aspect-ratio:1.5;object-fit:cover}.stock span{padding:6px 4px;overflow-wrap:anywhere}.stock button>:is(ha-icon,.ic){height:auto;aspect-ratio:1.5;display:grid;place-items:center}.stock [aria-pressed=true]{border-color:var(--brand);outline:2px solid var(--brand);outline-offset:-1px;background:var(--wash);color:inherit}.stock [data-stock=new]{--mdc-icon-size:28px}.stock [data-stock=new]>.ic{width:28px}
    .dialogBar{position:sticky;bottom:-18px;z-index:3;margin:12px calc(-1 * var(--pad)) -18px;padding:10px var(--pad) 14px;background:var(--card);border-top:1px solid var(--line)}
    :is(.roomCover,.photoPreview) .roomPhoto[src^="/light_captain/rooms/"]{object-position:var(--x) calc(var(--y) + 14%)}
    .pickRoom .thumb{width:64px;height:64px}.pickRoom .thumb :is(ha-icon,.ic){--mdc-icon-size:24px}.pickText{display:grid;flex:1;min-width:0;gap:2px}.pickText strong{font-weight:600;overflow-wrap:anywhere}.tick{display:grid;place-items:center;width:26px;height:26px;flex:none;border-radius:50%;border:2px solid var(--edge);color:transparent}.tick :is(ha-icon,.ic){--mdc-icon-size:16px}[aria-pressed=true]>.tick{background:var(--brand);border-color:var(--brand);color:#261b09}
    .setupRoom{padding:14px 0;border-top:1px solid var(--line)}.setupRoom h3{margin:0;font-size:16px}.setupRoom .segment{width:max-content;max-width:100%;border-radius:22px}.setupRoom .segment button{min-height:36px}.setupLine{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:8px 0}.setupLine label{margin:0;font-size:13px}.setupLine label select{flex:0 1 auto}
    .setupRoom details label,.guardBox label{margin:4px 0;flex-wrap:nowrap}.setupRoom details label span,.guardBox label span{flex:1;min-width:0}.setupRoom details>strong{display:block;margin-top:10px;font-size:13px}.setupRoom summary{font-size:13px;color:var(--accent)}
    .guardBox{margin:10px 0 0;padding:10px 14px;border-radius:12px;background:var(--soft);border:1px solid color-mix(in srgb,var(--brand) 45%,transparent);font-size:13px}.guardBox p{margin:0 0 4px;color:inherit}
    .option{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 12px;align-items:start;margin:0;padding:14px 0;border-top:1px solid var(--line)}.option input[type=checkbox]{width:20px;height:20px;margin:1px 0 0;grid-row:1/3}.option span{flex:none}.option b{font-weight:600}.optionMore{display:flex;flex-wrap:wrap;gap:4px 20px;padding:0 0 12px 32px}.optionMore label{margin:4px 0}.optionMore label span{flex:none}
    .setupNav{display:flex;flex-wrap:wrap;align-items:center;gap:10px;position:sticky;bottom:10px;z-index:3;padding:12px 14px}.setupNav button{margin:0;min-height:42px;padding-inline:18px}.startWays{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;margin:14px 0 0}.startWays>div{display:grid;align-content:space-between;gap:10px;padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--tile)}.startWays p{margin:4px 0 0}.startWays button{margin:0;min-height:44px}
    .tip{display:flex;gap:10px;margin:12px 0;padding:11px 14px;border-radius:12px;background:var(--wash);color:var(--text);font-size:13px;line-height:1.5}.tip :is(ha-icon,.ic){color:var(--accent)}.help{margin:10px 0;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}.help summary{color:var(--accent);font-size:14px}.help dl{margin:10px 0 0;font-size:13px;line-height:1.5}.help dt{font-weight:600}.help dd{margin:0 0 9px;color:var(--dim)}
    .setupRoom>small{display:block;line-height:1.5}.setupRoom .why{display:block;margin-top:3px;color:var(--accent)}.tryOut{margin:0;padding-left:22px;line-height:1.6}.tryOut li{margin:4px 0}
    .setupTrial{margin-bottom:var(--gap)}.setupTrial button{vertical-align:middle}
    @container(max-width:600px){.steps li:not([aria-current]) span{display:none}.setupNav{gap:8px;padding:10px}.setupNav [data-su]{flex:1 1 auto;padding-inline:10px}.setupNav :is(small,.grow){display:none}.setupRoom .segment{width:100%}.setupRoom .segment button{flex:1 1 auto}}
    @container(max-width:900px){.lampLayout{grid-template-columns:minmax(0,1fr)}.picker{position:static}.lampLayout:has([data-lamp][aria-pressed=true]) .pickJump{display:flex;justify-content:center;position:sticky;bottom:12px;z-index:2;width:100%;margin:12px 0 0}}
    @container(max-width:500px){.lamps{grid-template-columns:minmax(0,1fr)}.facts{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(pointer:coarse){.swatches button{min-height:0}.sceneChip button{min-height:42px}}
    .tools{margin:14px 0}.tools input{flex:1 1 200px}.tools select,.tools input{height:40px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,358px),1fr));gap:14px;align-items:start}
    .grid article{margin:0}.zonehead{margin-bottom:10px}.pill{font-size:12px;font-weight:600;background:var(--soft);border-radius:20px;padding:4px 10px}
    .pill.on{background:var(--wash);color:var(--accent)}.pill.alert,[role=alert]:not(:empty){color:var(--red)}
    .row{padding:10px 0;border-top:1px solid var(--line)}.row span{flex:1 1 110px}.row button{font-size:13px;margin:0}.row input[type=range]{width:100%;height:13px;padding:0}
    .ruleline,.event{padding:12px 0;border-bottom:1px solid var(--line)}.ruleline small{display:block}
    .ruleline b{display:inline-block;margin-right:8px}.ruleline.inactive .plainRule{opacity:.6}.ruleline .pill{display:inline-block}
    .plainRule{margin:8px 0;display:grid;gap:6px}.plainRule>div{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px}
    .plainRule dt{color:var(--accent);font-weight:650;font-size:13px;line-height:1.5}.plainRule dd{margin:0;overflow-wrap:anywhere}
    .plainRule ul{margin:0;padding:0;list-style:none}.plainRule ul ul{padding-left:16px;list-style:disc}.plainRule li+li{margin-top:2px}
    .plainRule dd>small{display:block}.plainRule .met{color:var(--green)}.plainRule .unsure{color:var(--accent)}
    .ruleWords{border-bottom:1px solid var(--line);margin-bottom:4px}.baseRule{border-bottom:1px solid var(--line);margin-bottom:14px}
    .condition>*{min-width:0;flex:1 1 85px}.condition input:first-child{flex-basis:205px}
    details{padding:8px 0}summary{cursor:pointer;font-weight:600}label{margin:12px 0}label span{flex:1 1 180px}label select{flex:1 1 300px}select[multiple]{width:100%;height:148px}
    fieldset{border:1px solid var(--line);border-radius:14px;min-width:0;margin:12px 0;padding:16px}
    #comfort legend{color:var(--accent);font-weight:650;padding-inline:6px}
    .builderHeading,.nodeTools,.ruleTop,.times,.actionFields{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .testEvents,.eventFields,.timingFields{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));margin:12px 0}
    .testEvents[hidden],.testEvents label[hidden],#rules .timingFields[hidden]{display:none}
    #rules :is(.eventFields,.timingFields) label,.testEvents label{display:grid;min-width:0;gap:5px}
    .timingFields small,.eventFields small{grid-column:1/-1}
    .phaseBar{grid-column:1/-1;display:flex;gap:4px;overflow-x:auto;padding:3px;min-width:0}
    .phaseBar:empty,.phaseGuide:empty{display:none}
    #rules .phaseBar button{border-radius:7px;min-width:37px;flex-basis:0;padding:5px 4px;min-height:36px}
    #rules .phaseBar .activePhase{background:var(--brand);color:#181407}
    #rules .phaseBar .gapPhase{background:var(--card)}
    #rules .phaseBar .waitPhase{border:1px dashed var(--dim)}
    .ruleOptions{margin-top:12px}#rules .timedLabel{cursor:pointer;min-height:32px}
    .timingFields,.linkedZones[open],.eventFields{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:12px}
    .eventFields :is(input,select),.timingFields input{width:100%}
    .findTarget{display:block;width:100%;margin:8px 0}.targetList{max-height:195px;overflow:auto}
    #rules .targetList label{min-height:36px;color:var(--text);cursor:pointer;overflow-wrap:anywhere;flex-wrap:nowrap}
    .linkedZones summary{font-size:14px;color:var(--accent)}
    .linkedZones[open] summary{margin-bottom:8px}
    .builderHeading{justify-content:space-between}.builderHeading h2{margin-bottom:4px}
    .builderBody{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,28%);align-items:start;gap:16px}
    .testBench{position:sticky;top:10px;max-height:92dvh;overflow:auto}
    #assumptions label{margin:8px 0}#assumptions label span{overflow-wrap:anywhere}#assumptions input{width:100%}
    #ruleReport .ruleState{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;border-bottom:1px solid var(--line);padding-bottom:8px}
    .ruleState .hit{color:var(--green)}#ruleReport h3{margin-top:18px}
    #rules{container:rules / inline-size;min-width:0}
    #rules .flowRule{background:var(--card);padding:16px;margin:18px 0 0;border-radius:16px}
    #rules legend{color:var(--accent);padding:0 6px;font-weight:650;font-size:14px}
    #rules .foldRule{display:flex;align-items:center;gap:7px;padding:3px 0;background:none;color:var(--dim);border:none;text-align:left;margin-top:8px}
    #rules .foldRule:before{content:'▸';color:var(--accent)}#rules .foldRule[aria-expanded=true]:before{content:'▾'}
    #rules .foldRule:hover{color:var(--text)}.foldAll[hidden]{display:none}
    #rules .nodes:empty+.nodeTools .more{border-style:dashed}
    #rules label,.testBench label{margin:0;gap:5px;font-size:13px;color:var(--dim)}
    #rules :is(input,select),.testBench :is(input,select){color:var(--text);font-size:14px}
    #rules :is(.times,.ruleTop,.actionFields) label:not(.enableRule),.testBench label{display:grid;flex:1 1 98px;min-width:0}
    #rules .ruleTop label:first-child{flex:2 1 180px}#rules .rank{max-width:92px}
    #rules .ruleTop{align-items:flex-end}#rules .ruleTop :is(.enableRule,.nodeTools){min-height:38px}
    #rules .nodeTools{gap:5px}#rules button{margin:0;font-size:13px;min-width:34px;min-height:34px;padding:7px 10px}
    .flowStep{position:relative;padding:16px 0 4px 38px;min-width:0}
    .flowStep:not(:last-child):before{content:'';position:absolute;top:36px;bottom:-21px;left:13px;width:1px;background:var(--line)}
    .flowStep h3{display:flex;align-items:center;gap:10px;margin:0 0 9px -38px;font-size:15px}
    .flowStep h3 span{display:grid;place-items:center;border:1px solid var(--brand);color:var(--accent);border-radius:50%;width:28px;height:28px;font-size:12px;background:var(--card)}
    .flowRule.inactive .flowStep h3 span{border-color:var(--line);color:var(--dim)}
    #rules .days{margin:10px 0 4px;gap:6px}#rules .days label{border:1px solid var(--line);border-radius:8px;padding:6px 8px;cursor:pointer}
    #rules .days input{margin:0}#rules .days label:has(:checked){background:var(--wash);color:var(--accent);border-color:var(--brand)}
    #rules .times label:last-child{flex:2 1 168px}#rules .action{flex:2 1 165px;align-self:end}
    #rules .nodes+.nodeTools,.sourcePicker,.testBench #checkDraft{margin-top:10px}
    #rules .condition{display:grid;grid-template-columns:minmax(110px,2fr) minmax(90px,1.3fr) 104px minmax(72px,1fr) auto;gap:6px;margin-top:8px}
    #rules .condition:has(.entity[hidden]){grid-template-columns:1fr 104px 1fr}
    #rules .condition:has(.attr[hidden]){grid-template-columns:minmax(110px,2fr) 104px minmax(96px,1.2fr) auto}
    #rules .condition:has(.entity[hidden]):has(.attr[hidden]){grid-template-columns:104px minmax(0,1fr)}
    #rules .addAttr{grid-column:1/-1;justify-self:start;min-height:0;padding:0;border:none;background:none;color:var(--dim);font-size:12px;text-decoration:underline}
    #rules .reading{grid-column:1/-1;overflow-wrap:anywhere}#rules .reading:empty{display:none}
    #rules [hidden]{display:none!important}#rules .logicGroup{padding:10px;border:1px solid var(--line);border-left:2px solid var(--brand);border-radius:10px;margin-top:10px;container:logic / inline-size}
    @container rules (max-width:630px){#rules .condition,#rules .condition:has(.attr[hidden]),#rules .condition:has(.entity[hidden]),#rules .condition:has(.entity[hidden]):has(.attr[hidden]){grid-template-columns:104px minmax(0,1fr) 40px}#rules .condition :is(.entity,.attr){grid-column:1/-1}}
    @container logic (max-width:545px){#rules .condition,#rules .condition:has(.attr[hidden]){grid-template-columns:104px minmax(0,1fr) 40px}#rules .condition :is(.entity,.attr){grid-column:1/-1}}
    @container rules (max-width:420px){#rules .flowRule{padding:9px}#rules .flowStep{padding-left:0}#rules .flowStep:before{display:none}#rules .flowStep h3{margin-left:0}#rules .logicGroup{padding:7px 3px 7px 6px}#rules .days label{padding:7px}#rules :is(button,input,select):not([type=checkbox]){min-height:40px;padding-inline:6px}}
    @container(max-width:980px){.builderBody{grid-template-columns:minmax(0,1fr)}.testBench{position:static;max-height:none}}
    #groupEditor .triggerList{max-height:42vh}
    .groupCard .head{margin-bottom:6px;min-height:auto}
    .groupDim{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0}
    .groupDim span{font-size:13px;margin-right:auto}
    .groupDim label{flex-wrap:nowrap;gap:4px;margin:0}
    .groupDim button{margin:0}
    .groupCard input[type=number]{width:70px}
    .groupCard details{border-top:1px solid var(--line);font-size:13px;padding-block:12px 0}
    .groupCard h3,.groupCard details{overflow-wrap:anywhere}
    .groupCard h3{flex:1;min-width:0}
    .handover{padding:12px 14px;margin:12px 0;border:1px solid var(--line);border-left:3px solid var(--brand);border-radius:var(--radius);background:var(--soft)}.handover.warn{border-left-color:#f59e0b}.handover p{margin:4px 0 8px}
    .handoverDialog{max-height:88dvh;overflow:auto;width:min(94vw,620px)}.handoverDialog h2{margin:0 0 6px}.handoverDialog h3{margin:16px 0 4px}.handoverDialog label{display:grid;grid-template-columns:22px minmax(0,1fr);gap:4px 10px;align-items:start;min-height:44px;padding:9px 0;margin:0}
    .handoverDialog .change{padding:0 0 10px 32px}.handoverDialog .change.first{padding:4px 0 0}.handoverDialog .change p{margin:4px 0}.handoverDialog .change summary{font-size:13px}.handoverDialog .plainRule ul{margin:0;padding:0}.handoverDialog .plainRule ul ul{padding-left:16px}.handoverDialog .plainRule li{margin:0}.handoverDialog .change+label{border-top:1px solid var(--line)}.handoverDialog .fresh{border-left:3px solid #f59e0b;padding-left:10px;font-weight:600}
    .handoverDialog label+label{border-top:1px solid var(--line)}.handoverDialog label input{width:20px;height:20px;margin:1px 0 0}.handoverDialog label small{display:block;margin-top:2px}.handoverDialog ul{margin:6px 0;padding-left:20px}.handoverDialog li{margin:4px 0}
    .handoverDialog .ends{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.handoverDialog .ends button{min-height:44px;margin:0}.handoverDialog [role=alert]{color:var(--red)}.handoverDialog [role=alert]:empty{display:none}
    .virtualManager{max-height:88dvh;overflow:auto}.virtualManager .virtualHeading{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .virtualManager h2{margin:0}.virtualManager .closeVirtual{min-width:40px;font-size:20px}
    .virtualManager input,.virtualManager select{width:100%}.virtualManager label{display:grid;gap:6px;margin:12px 0}
    .virtualManager a,.virtualManager output{color:var(--accent);overflow-wrap:anywhere}
    .virtualManager summary{cursor:pointer}.virtualManager [role=alert]:empty{display:none}
    .fixtureEdit{display:inline-grid;place-items:center;min-height:38px;min-width:38px;padding:5px}
    .fixtureGlyph{pointer-events:none;color:var(--accent);flex-shrink:0}
    .row i.fixtureStar{display:inline;font-style:normal;color:var(--accent);background:none}
    .iconChoices{display:flex;flex-wrap:wrap;gap:8px}
    .iconChoices label{border:1px solid var(--line);border-radius:var(--radius);padding:10px;gap:6px;margin:0;font-size:13px}
    .iconChoices label:has(:checked){background:var(--wash);border-color:var(--brand)}
    #fixtureEditor{max-width:760px;margin:auto;overflow-wrap:anywhere}
    #fixtureEditor input{min-width:0;max-width:100%}
    #powerFields[hidden]{display:none}
    .triggerList{max-height:172px;overflow:auto;overscroll-behavior:contain;background:var(--soft);border-radius:var(--radius)}
    .triggerList label{display:flex;flex-wrap:nowrap;gap:8px;min-height:44px;margin:0;padding:7px 10px;cursor:pointer}
    .triggerList label[hidden]{display:none}
    .triggerList label:has(:checked){background:var(--wash);color:var(--accent)}
    .triggerList span{min-width:0;overflow-wrap:anywhere;line-height:1.35}
    .triggerList small{display:block;color:var(--dim)}
    #comfort input[type=search]{width:100%;margin:6px 0}
    .comfortTimes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px;margin-top:12px}
    .comfortTimes label{display:grid;gap:6px;margin:0;font-size:13px;min-width:0}
    .comfortTimes input{min-width:0;width:100%;max-width:100%}
    .arrivalRow{border-block-start:1px solid var(--line);margin-top:8px;padding:4px 0 8px;overflow-wrap:anywhere}
    .arrivalRow .comfortTimes[hidden]{display:none}
    #arrivalPreview select{min-width:0;max-width:100%}
    dialog{width:min(90vw,540px);margin:auto}dialog::backdrop{background:#0009}
    @container(max-width:1100px){
      main{display:block}aside{height:auto;top:0;z-index:5;flex-direction:row;align-items:center;border-right:0;border-bottom:1px solid var(--sideline)}
      .brand{flex-direction:row;gap:8px;padding:6px 4px 6px 8px}.brand ha-menu-button{position:static}.logo{width:38px;height:38px;border-radius:11px}
      .appname{font-size:16px;white-space:nowrap}.appname span{display:inline}.version,.sidefoot,.brand [data-collapse]{display:none}
      nav{flex-direction:row;overflow:auto hidden;padding:6px 8px}.tab{width:auto;gap:8px;padding:8px 12px;white-space:nowrap}
      .tab.active:before{left:12px;right:12px;top:auto;bottom:0;width:auto;height:3px}
      .workspace{padding:16px 16px 32px}.homeBar{top:66px}
    }
    @container(max-width:1100px){.width-wide,.w-rooms{grid-column:1/-1}.width-third{grid-column:span 3}}
    @container(max-width:700px){.dash>.dashWidget{grid-column:1/-1}.wtools .segment{display:none}}
    @container(max-width:900px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @container(max-width:700px){
      :host{--gap:12px;--pad:14px}article{padding:14px}.workspace{--gap:12px;--pad:14px;padding:12px 12px 28px}.appname{display:none}
      .top{min-height:0}.top.hero{padding:6px 0 2px}.top.hero h1{font-size:28px}.top.hero small{font-size:15px}.top .look{margin-left:0}
      .top .look{gap:6px}.top .look>button{margin:0;padding:8px 10px}.top [data-language] :is(ha-icon,.ic),.top [data-full] span{display:none}
      .metric{gap:10px;padding:11px}.kring{width:44px;height:44px}.kring :is(ha-icon,.ic){--mdc-icon-size:20px}
      .kb b{font-size:21px}.kb>span,.kb small{font-size:12px;line-height:1.3}.tools select{flex:1}.tools input{flex-basis:100%}
      .homeBar{position:static}.homeBar .chead button{flex:1 1 auto}.chead #find{flex:1 1 100%}.dashWidget.editing{padding:8px 6px}
    }
    @container(max-width:360px){.metric{flex-direction:column;align-items:flex-start}.thumb{width:62px;height:62px}}
    .grid{gap:var(--gap)}
    .roomCard{padding:0 var(--pad) var(--pad);overflow:hidden}
    .areaGrid{margin-bottom:var(--gap)}
    .roomCover,.photoPreview{position:relative;isolation:isolate;overflow:hidden;background:var(--soft)}
    .roomCover{display:flex;flex-direction:column;justify-content:space-between;margin:0 calc(-1 * var(--pad)) 12px;padding:14px var(--pad);gap:16px;border-bottom:1px solid var(--line)}
    .roomPhoto,.roomCover.framed:after,.photoPreview:after{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .roomPhoto{object-fit:cover;object-position:var(--x) var(--y);transform:scale(var(--zoom));transform-origin:var(--x) var(--y);filter:brightness(calc(100% - var(--shade)));z-index:-2}
    .framed .roomPhoto{opacity:var(--intensity,1)}
    .roomCover.framed,.photoPreview{min-height:176px;color:white;background:#15171b}
    .roomCover .coverTools :is(button,.pill){transition:none}
    .roomCover.framed .roomTitle{text-shadow:0 1px 3px #000}
    .roomCover.framed .coverTools button:focus-visible{outline-color:white}
    .roomControls output{white-space:nowrap}
    .roomCover.framed:after,.photoPreview:after{content:'';z-index:-1;background:linear-gradient(transparent 15%,#08090c33 38%,#08090ceb),rgb(0 0 0 / var(--overlay))}
    .photoPreview{aspect-ratio:2.25;display:grid;place-items:center;border-radius:var(--radius);min-height:0}
    #framing label{display:grid;grid-template-columns:30% 1fr 54px;margin:6px 0;font-size:13px}#framing input{width:100%;padding:0}output{text-align:right}
    .coverTools{display:flex;align-items:center;gap:8px;min-height:32px}
    .coverTools button{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;margin:0;padding:0}
    .coverTools svg{width:18px;height:18px}.coverTools [data-photo]{margin-left:auto}
    .coverTools .pill{background:var(--card);border:1px solid var(--line)}
    .framed .coverTools :is(button,.pill){background:#141619dd;border-color:#ffffff30;color:#fff}
    .framed .coverTools .pill.alert{color:#ffb1b8}
    .roomTitle h2{margin:2px 0;font-size:21px;letter-spacing:-.45px}
    .framed .roomTitle small{color:#eee}.roomTitle small{font-weight:550}
    .roomCover:has(.on) .roomTitle{border-left:3px solid var(--lamp,var(--brand));padding-left:12px}
    .coverTools button[aria-pressed=true],.framed .coverTools button[aria-pressed=true]{background:var(--primary);color:#16181b}
    .roomCover:has(.round) .coverTools{flex-direction:row-reverse}.roomCover:has(.round) .coverTools>span{margin-right:auto;font-size:13px;font-weight:600}.framed .coverTools>span[data-tile-count]{padding:5px 11px;border-radius:999px;background:#141619dd;color:#fff}.roomCover:has(.round) .coverTools [data-photo]{margin-left:0}.focusRoom .coverTools .round{width:42px;height:42px}
    .coverTools [data-power]{margin-left:0}.roomControls{display:flex;gap:8px;align-items:center;margin-bottom:8px}
    .roomControls input{min-width:50px;flex:1;padding:0}.roomControls button{font-size:13px}
    .roomControls output{min-width:44px}.roomControls button:last-child{margin-left:auto}
    [data-filters]{display:none}
    @container(max-width:700px){.tools:not(.filtersOpen) select{display:none}[data-filters]{display:block}.tools #find{flex:1 1 155px}}
    .focusRoom{max-width:1120px;margin:auto}.focusRoom .framed{min-height:clamp(170px,28cqw,345px)}
    .sections{margin:16px 0}.sections button{padding:9px}
    @container(max-width:360px){.roomControls{gap:4px}.roomControls button{padding-inline:6px;margin-right:0}.roomControls output{min-width:36px}}
    #curves svg{border-radius:var(--radius);max-height:300px}#curves circle{cursor:grab}
    .curveReadout{font-size:13px;font-variant-numeric:tabular-nums}
    .row .whyLight{border-radius:50%;width:32px;height:32px;padding:0;line-height:1;color:var(--dim)}
    #steps{border-left:2px solid var(--line);padding-left:12px}
    #steps fieldset{background:var(--soft);border-radius:var(--radius);padding:8px 14px;display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}
    #steps legend{font-weight:600}#steps legend output{color:var(--accent);margin-left:8px}
    #steps label{margin:4px 0;flex:1 1 270px;justify-content:space-between;font-size:13px}
    #steps input{width:85px}#steps select{flex:auto;min-width:100px;max-width:75%}
    #steps button{font-size:12px;margin-left:auto;padding:5px 9px}
    .frame{display:grid;grid-template-columns:1fr auto;gap:3px 8px;padding:8px 0;font-size:13px}
    .frame>div{grid-column:1/-1;background:var(--line)}.frame div{height:5px;border-radius:4px}

    article:has(#curves[open]) #dailyGraph{display:none}
    .forecast{border-left:3px solid var(--brand);padding:8px 12px;background:var(--soft);margin:12px 0}
    .playback,.sequence{padding:10px 12px;background:var(--soft);border-radius:var(--radius);margin:10px 0}
    .protectionNotice{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--card);border-radius:var(--radius);padding:12px;margin:0 0 14px}
    .protectionNotice select{min-width:0;max-width:100%;flex:1 1 12em}
    .protectionNotice,[data-blocked=true]{border-inline-start:4px solid var(--red)}
    .protectionNotice strong,[data-blocked=true] strong{color:var(--red)}
    .sequence{border-left:3px solid var(--brand)}.sequence p{margin:4px 0}.playback progress{height:8px;display:block;margin:8px 0}
    .explanation{color:var(--dim);font-size:13px;border-left:2px solid var(--line);margin:5px 0;padding-left:9px}
    label[hidden]{display:none}
    .trace{padding:12px;border-radius:10px;background:var(--soft);margin-bottom:8px;font-size:13px}
    .colour{width:100%;padding:0;font-size:13px}.colour summary{color:var(--dim)}.colour label input{flex:1}
    .effectControls{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
    .effectControls select{min-width:0;max-width:100%;flex:1 1 11em}
    .roomCard [data-dim]{accent-color:var(--muted)}
    .roomCard:has([data-power][aria-pressed=true]) [data-dim]{accent-color:var(--range)}
    @container(max-width:500px){.tools select{flex:auto;min-width:120px}.views button{padding:7px}.workspace .head:has(.views){gap:6px}.roomControls{flex-wrap:wrap}}
    @container(max-width:500px){.coverTools{gap:6px}.tools select{flex:1 1 125px}}
    .readings{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--dim);font-size:13px;margin:8px 0}
    .views{display:flex;gap:4px;flex-wrap:wrap}.views button{font-size:13px;padding:6px 10px;margin:0}
    .list .grid{grid-template-columns:1fr}
    .list .roomCover,.compact .roomCover{flex-direction:row-reverse;align-items:center;flex-wrap:wrap;gap:8px}
    .compact .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
    @container(min-width:1101px){
      main.closed{grid-template-columns:76px minmax(0,1fr)}.closed :is(.sidefoot,.appname,.version,.tab span){display:none}
      .closed .brand{padding:14px 8px}.closed .brand :is(ha-menu-button,[data-collapse]){position:static}.closed .logo{width:44px;height:44px;border-radius:13px}.closed .tab{justify-content:center}
      .list .roomCard{display:grid;grid-template-columns:minmax(230px,1fr) 1fr;column-gap:24px;padding-top:12px}
      .list .roomCover{margin:0;padding:0;background:none;border:0}.list .roomCard>:not(.roomCover,.roomControls){grid-column:1/-1}
    }
    @container(max-width:480px){nav{padding:6px 2px;gap:1px}.brand{padding:6px 0 6px 4px}.brand .logo{display:none}.tab{gap:5px;padding:8px 6px;font-size:13.5px}.tab :is(ha-icon,.ic){--mdc-icon-size:18px}.tab.active:before{left:6px;right:6px}}@container(max-width:380px){nav .tab :is(ha-icon,.ic){display:none}}
    @container(max-width:700px){.workspace{--gap:12px;--pad:14px}.roomCover.framed{min-height:155px}}
    @media(pointer:coarse){.tileTop:has(>[data-area-power]){min-height:50px;padding-right:58px}button,.coverTools button{min-height:42px}.coverTools button{width:42px}.tileName,.linkish{min-height:28px}.tileTools>button{width:42px;height:42px}.tileDim input{height:34px}.roomTile .round{width:50px;height:50px}.editing .round{width:42px;height:42px}}
    .homeEditing [data-language]{display:none}
    .guestNote{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:10px 16px;border-color:color-mix(in srgb,var(--brand) 45%,transparent)}.guestNote span{flex:1 1 260px}.guestNote button{margin:0}
    .choice{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:12px 0}.choice .segment button{min-height:40px}
    :host(:fullscreen){overflow:auto;background:var(--page)}:host(:fullscreen) ha-menu-button{display:none}
    @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
    ${this.studio?.css||''}</style><main class="${this.view} ${this.collapsed?'closed':''} ${this.homeEdit?'homeEditing':''}"><aside><div class="brand"><ha-menu-button></ha-menu-button><span class="logo"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 512 512">
<defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe4a3"/><stop offset="1" stop-color="#ffa420"/></linearGradient></defs>
<rect x="14" y="14" width="484" height="484" rx="118" fill="#112336"/>
<path fill="url(#gold)" d="M256 126a107 107 0 0 0-74 184q20 16 24 47h100q4-31 24-47a107 107 0 0 0-74-184"/>
<g fill="none" stroke="#ffca63" stroke-width="20" stroke-linecap="round">
<path d="M256 60v28M134 109l20 20M378 109l-20 20M85 232h26M427 232h-26M218 387h76M237 418h38"/>
</g><path fill="#112336" d="M256 154l18 57 56 19-56 17-18 83-18-83-56-17 56-19z"/>
<circle cx="256" cy="230" r="13" fill="#fff1cd"/></svg></span><div class="appname"><span>Light</span> <span>Captain</span></div><div class="version">v1.9.0</div>
    <button class="plain" data-collapse="1" aria-expanded="${!this.collapsed}" aria-label="Navigation">${this.collapsed?'»':'«'}</button></div>
    <nav>${(pages.length>1?pages:[]).map(i=>`<button title="${tabs[i]}" aria-label="${tabs[i]}" data-tab="${i}" class="tab ${page===i?'active':''}" aria-current="${page===i?'page':'false'}">${icon(icons[i])}<span>${tabs[i]}</span></button>`).join('')}</nav>
    <div class="sidefoot"><div><i></i><b>System OK</b></div><div><small>${this.language==='en'?'Last update':'Letzte Aktualisierung'}:<br>${this.loadedAt?this.loadedAt.toLocaleTimeString(this.language):'–'}</small>
    <button class="plain" data-refresh="1" title="${this.language==='en'?'Refresh':'Aktualisieren'}" aria-label="${this.language==='en'?'Refresh':'Aktualisieren'}">${icon('refresh')}</button></div></div></aside>
    <div class="workspace"><header class="top ${home&&!this.setup?'hero':''}"><div><h1>${this.setup?(this.language==='en'?'Setup':'Einrichtung'):titles[this.tab]}</h1><small>${this.setup?(this.language==='en'?'Automatic light in four short steps':'In vier kurzen Schritten zum automatischen Licht'):tags[this.tab]}</small></div>
    <div class="look">${document.fullscreenEnabled?'<button data-full="1"></button>':''}
    <captain-appearance-v1 lang="${this.language}"></captain-appearance-v1>
    <button data-language="1">${icon('translate')}${this.language==='de'?'EN':'DE'}</button></div></header>
    ${this.visiting?`<article class="guestNote"><span>${this.language==='en'?'This is what users without administrator rights see. Lamps and scenes really switch here.':'So sehen Benutzer ohne Admin-Rechte Light Captain. Leuchten und Szenen schalten hier wirklich.'}</span><button data-household="back">${icon('arrow-left')}${this.language==='en'?'Back to settings':'Zurück zu den Einstellungen'}</button></article>`:''}
    <div role="alert"></div><section>
    ${this.setup?this.setupPage():this.protectionOverview()}
    ${this.setup?'':focusedRoom?`<div class="focusRoom">${card(zones[selected],selected)}</div>`:openRoom?this.roomPage(openRoom):`
    ${this.tab===0?this.dashboard():''}
    ${this.tab===1?`<div class="views"><button data-collection="lights" aria-pressed="${!this.showGroups&&!this.favoritesOnly}">${this.language==='en'?'Devices':'Geräte'}</button><button data-collection="favorites" aria-pressed="${!!this.favoritesOnly}">${this.language==='en'?'Favorites':'Favoriten'} · ${Object.values(this.data.lightProfiles||{}).filter(p=>p.favorite).length}</button><button data-collection="groups" aria-pressed="${!!this.showGroups}">${this.language==='en'?'Light groups':'Lichtgruppen'} · ${this.data.lightGroups?.length||0}</button>${this.data.virtualRevision?`<button data-virtual="add">＋ ${this.language==='en'?'Add light':'Leuchte hinzufügen'}</button>`:''}</div>`:''}
    ${[1,3,5,6,7,8,10].includes(this.tab)&&!this.guest?this.settingsBack():''}
    ${this.studio?.bar(this.tab)||''}
    ${[1,3,5,7,8].includes(this.tab)&&!(this.tab===1&&this.showGroups)&&!studioPage?this.tools:''}
    ${studioPage?this.studioPage(studioPage):this.tab===7?this.automationList():this.tab===6?this.roomMap(card):this.tab===5?this.diagnostic():this.tab===4?this.journal():this.tab===3?this.analysis(zones):this.tab===0?'':this.tab===8?`
    <div class="head"><h2>Zonen · ${zones.length-(this.showAsleep?0:this.asleep)}</h2><div class="views">${['photo','compact','list'].map((v,j)=>`<button data-view="${v}" aria-pressed="${v===this.view}">${(this.language==='en'?['Photos','Compact','List']:['Fotos','Kompakt','Liste'])[j]}</button>`).join('')}</div><button data-su="open">${icon('auto-fix')}${this.language==='en'?'Setup assistant':'Einrichtungsassistent'}</button><button class="active" data-edit="-1">＋ Zone einrichten</button></div>
    ${!zones.length?'<article><h2>Deine erste Zone</h2>Wähle die Leuchten einer Zone aus. Ergänze bei Bedarf Präsenz, Luxsensor und vorhandene Szenen.</article>':''}
    <div class="grid">${this.visible.map(i=>card(zones[i],i)).join('')}</div>${this.asleepLine()}`:this.tab===1&&this.showGroups?this.lightGroups():this.tab===1?`<article>
      <small class="fixtureHint">${this.visible.length?
        (this.language==='en'?'Select a light icon to edit its profile or add a favorite.':'Über das Leuchtensymbol kannst du das Profil bearbeiten und Favoriten festlegen.'):
        this.favoritesOnly&&!Object.values(this.data.lightProfiles||{}).some(p=>p.favorite)?
        (this.language==='en'?'No favorites yet. Select a light icon under Devices and enable Favorite.':'Noch keine Favoriten. Öffne unter „Geräte“ das Leuchtensymbol und wähle „Favorit“.'):
        (this.language==='en'?'No matching lights.':'Keine passenden Leuchten.')}</small>
      ${this.visible.map(id=>this.row(id)).join('')}</article>`:
    this.tab===9?this.settingsPage():this.connectPage()}`}</section></div></main>`
    for(const node of kept)this.root.querySelector('#'+node.id)?.replaceWith(node)
    if(kept.some(node=>node.contains(focused)))focused.focus({preventScroll:true})
    this.root.querySelectorAll('details').forEach((el,i)=>el.open=expanded[i]??el.open)
    // A zone changes its place in the list when it is shared. It stays open there.
    if(rowsOpen)for(const el of this.root.querySelectorAll('[data-keep]')){
      el.open=rowsOpen.has(el.dataset.keep)
      if(el.open){const group=el.closest('.connectLocal');if(group)group.open=true}
    }
    for(const [key,i,value] of toggles){
      const button=this.root.querySelector('[data-'+key+'="'+i+'"]')
      if(!button)continue
      button.setAttribute('aria-expanded',value)
      button.closest('article').querySelector(key==='why'?'.trace':'.devices').hidden=value!=='true'
    }
    this.refresh()
    this.decorate()
    this.menuButton()
    this.fullButton()
    this.houseMode()
    this.root.querySelector('nav').scrollLeft=scrollNav
    if(keepFocus)this.root.querySelector(keepFocus)?.focus({preventScroll:true})
    if(keepSearch){
      const field=this.root.querySelector('#find')
      field?.focus({preventScroll:true});field?.setSelectionRange(caret,caret)
    }
    if(this.tab===2)this.partners()
    this.studio?.attach()
    this.clickHandler=async e=>{
      const d=e.target.dataset
      if(!d||e.target.closest('.studioForm'))return
      try{
        if(d.su!==undefined){await this.setupAction(...d.su.split('|'));return}
        if(d.photo){this.imageEditor(d.photo);return}
        if(d.full){await this.fullscreen();return}
        if(this.setup){
          if(d.language){this.language=this.language==='de'?'en':'de';preference('lc-language',this.language);this.setupDraw();return}
          if(d.tab===undefined&&!d.collapse)return
        }
        if(await this.homeAction(d)||await this.roomAction(d))return
        if((this.homeEdit||this.roomEdit)&&d.tab===undefined&&!d.affected&&!d.collapse)return
        if((d.tab!==undefined||d.affected)&&!this.homeLeave())return
        if(d.st!==undefined){await this.studio.action(d.st,e.target);return}
        if(d.cancel){this.editing=false;await this.load();return}
        if(d.refresh){await this.load();return}
        if(d.areaOpen!==undefined){
          this.homeTop=this.scrollTop
          this.openArea=d.areaOpen;this.focusZone=null;this.tab=0
          this.draw();this.scrollTop=0
          return
        }
        if(d.areaBack){this.openArea=null;this.draw();this.scrollTop=this.homeTop||0;return}
        if(d.block){await this.blockAction(d.block);return}
        if(d.quietBack){await this.h.callWS({type:'light_captain/quiet',zones:this.quietBlocks(),rule:''});await this.load();return}
        if(d.asleep){this.showAsleep=!this.showAsleep;this.page=0;this.draw();return}
        if(d.history){this.fullHistory=!this.fullHistory;this.draw();return}
        if(d.motion!==undefined||d.motionZone!==undefined){
          const button=e.target,one=d.motionZone!==undefined,rows=one?[{z:zones[+d.motionZone]}]:this.roomMotion(this.rooms.get(d.motion))?.rows
          if(!rows)return
          button.disabled=true
          try{await this.switchMotion(rows,button.getAttribute('aria-checked')!=='true',one)}finally{button.disabled=false}
          this.root.querySelector(`[data-motion${one?'-zone':''}="${CSS.escape(one?d.motionZone:d.motion)}"]`)?.focus({preventScroll:true})
          return
        }
        if(d.areaPower!==undefined){
          const locked=this.lockedLights()
          const ids=(this.rooms.get(d.areaPower)?.shown||[]).filter(id=>!locked.has(id)&&this.capabilities(id).online)
          if(ids.length)await this.h.callService('light',ids.some(id=>this.capabilities(id).on)?'turn_off':'turn_on',{entity_id:ids})
          return
        }
        if(d.collapse){this.collapsed=!this.collapsed;preference('lc-sidebar',this.collapsed?'closed':'open');this.draw()}
        if(d.view){this.view=d.view;preference('lc-view',this.view);this.draw()}
        if(d.panic!==undefined){
          const i=+d.panic,z=zones[i],active=!this.data.details[i].protection.active.includes('panic')
          const en=this.language==='en'
          if(z.protectionMode==='live'&&!confirm(z.name+' · '+(active?
            (en?'Switch on all reachable zone lights at full brightness?':'Alle erreichbaren Zonenleuchten mit voller Helligkeit einschalten?'):
            (en?'Release panic? Lights stay on.':'Panik aufheben? Die Leuchten bleiben an.'))))return
          await this.h.callWS({type:'light_captain/panic',zone:z.name,revision:this.data.revision,active})
          await this.load()
          if(z.protectionMode==='live')this.refreshInputs()
          return
        }
        if(d.connect){
          const [n,key]=d.connect.split('|'),next=structuredClone(this.data.zones)
          next[+n][key]=!next[+n][key]
          e.target.disabled=true
          try{await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones:next})}finally{e.target.disabled=false}
          await this.load()
          this.root.querySelector(`[data-connect="${d.connect}"]`)?.focus({preventScroll:true})
          return
        }
        if(d.deviation){await this.deviations({signature:d.deviation,accepted:d.accept==='true'});return}
        if(d.followSave!==undefined){const {followValues}=await import('/light_captain/captain-deviations.js?v=1.9.0');await this.follow(followValues(this.root.querySelector('.cc-follow')));return}
        if(d.virtual){this.virtualManager();return}
        if(d.handover){this.handover.act(d.handover);return}
        if(d.fixture){this.editFixture(d.fixture);return}
        if(d.collection){this.showGroups=d.collection==='groups';this.favoritesOnly=d.collection==='favorites';this.groupPage=this.page=0;this.groupQuery='';await this.load();return}
        if(d.gpage){this.groupPage+=Number(d.gpage);this.draw();return}
        if(d.groupEdit!==undefined){this.editGroup(+d.groupEdit);return}
        if(d.groupRun){
          const [i,action]=d.groupRun.split(','),g=this.data.lightGroups[i],info=this.data.groupDetails[i]
          const field=e.target.closest('article').querySelector('input[type=number]')
          if(action==='dim'&&!field.reportValidity())return
          const en=this.language==='en',count=action==='dim'?info.dim:info.online
          const label=action==='dim'?field.value+' %':action==='on'?(en?'On':'Ein'):(en?'Off':'Aus')
          const affected=action==='dim'?info.dimZones:info.zones,stopped=action==='dim'?info.dimSequences:info.sequences
          const impact=affected?'\n'+affected+(en?' affected zones':' betroffene Zonen'):''
          const sequences=stopped?'\n'+stopped+(en?' running sequences will stop':' laufende Szenenfolgen werden beendet'):''
          if(!confirm(g.name+' · '+count+(en?' lights · ':' Leuchten · ')+label+'?'+impact+sequences))return
          try{
            await this.h.callWS({type:'light_captain/group_run',name:g.name,action,token:info.token,
              revision:this.data.revision,groupRevision:this.data.groupRevision,...(action==='dim'?{level:+field.value}:{})})
            await this.load()
          }catch(err){await this.load();this.error(err)}
          return
        }
        if(d.all){
          const locked=this.lockedLights()
          const ids=this.homeRooms().shown.flatMap(r=>r.shown).filter(id=>!locked.has(id)&&this.capabilities(id).online)
          if(ids.length)await this.h.callService('light','turn_'+d.all,{entity_id:ids})
        }
        if(d.power!==undefined){
          const locked=this.lockedLights()
          const ids=this.leafTargets(zones[+d.power].lights).filter(id=>!locked.has(id)&&this.capabilities(id).online)
          if(ids.length)await this.h.callService('light',ids.some(id=>this.capabilities(id).on)?'turn_off':'turn_on',{entity_id:ids})
        }
        if(d.why!==undefined||d.expand!==undefined){
          const box=e.target.closest('article').querySelector(d.why!==undefined?'.trace':'.devices')
          box.hidden=!box.hidden
          e.target.setAttribute('aria-expanded',String(!box.hidden))
        }
        if(d.report)this.diagnosticExport()
        if(d.filters){
          this.filtersOpen=!e.target.closest('.tools').classList.contains('filtersOpen')
          e.target.closest('.tools').classList.toggle('filtersOpen',this.filtersOpen)
          e.target.setAttribute('aria-expanded',String(this.filtersOpen))
        }
        if(d.hold!==undefined){
          const mode=e.target.closest('.pauseTools').querySelector('select').value
          await this.h.callWS({type:'light_captain/hold',revision:this.data.revision,zone:zones[+d.hold].name,mode})
          await this.load()
        }
        if(d.affected){
          this.focusZone=zones[+this.root.querySelector('#affectedZone').value].name
          this.tab=8;this.openArea=null
          this.sub=this.scrollTop=0
          await this.load()
          return
        }
        if(d.open!==undefined){
          this.focusZone=focusedRoom?null:zones[+d.open].name
          this.sub=0
          this.scrollTop=0
          await this.load()
        }
        if(d.section!==undefined){this.sub=+d.section;await this.load()}
        if(d.csv)this.exportJournal()
        if(d.theme){
          const saved=preference(lookKey,d.theme==='default'?null:d.theme)
          window.dispatchEvent(new CustomEvent(lookEvent,{detail:{mode:d.theme,transient:!saved}}))
        }
        if(d.language&&!this.editing){this.language=this.language==='de'?'en':'de';preference('lc-language',this.language);this.draw();if(this.guest)await this.load()}
        if(d.page){this.page+=Number(d.page);this.scrollTop=0;this.draw()}
        if(d.clear||d.kpi){
          this.area=this.filterFloor=this.search=''
          this.statusFilter=['power','energy'].includes(d.kpi)?'':d.kpi||''
          if(d.kpi){
            this.tab=({on:1,offline:1,power:3,energy:3})[d.kpi]||8
            this.showGroups=this.favoritesOnly=false;this.scrollTop=0
          }
          this.page=0
          if(this.tab===3)await this.load()
          else this.draw()
        }
        if(d.reset!==undefined&&confirm(this.say('Lernwerte dieser Zone löschen?'))){
          await this.h.callWS({type:'light_captain/reset_learning',zone:zones[d.reset].name});await this.load()
        }
        if(d.preview){const [i,j]=d.preview.split(',');this.preview(zones[i],zones[i].presets[j])}
        if(d.tab!==undefined||d.plan){
          this.focusZone=this.openArea=null
          this.tab=d.plan?6:+d.tab;this.editing=false
          this.scrollTop=0
          this.page=0;this.area=this.filterFloor=this.search=this.statusFilter=''
          if(this.tab===6){
            this.floor=0;this.room=undefined;this.floorDoc=null
            if(captains.includes('fab3d')){
              try{this.floorDoc=(await this.h.callWS({type:'fab3d/get'})).doc}catch{}
            }
          }
          if(this.studio)this.studio.at[9]=''
          if([3,4,5].includes(this.tab)||this.studio&&[7,9,10].includes(this.tab))await this.load()
          else this.draw()
        }
        if(d.metric){this.metric=d.metric;this.draw()}
        if(d.floor!==undefined){this.floor=+d.floor;this.room=undefined;this.draw()}
        if(d.room!==undefined){this.room=+d.room;this.draw()}
        if(d.builder!==undefined){this.ruleWorkspace(+d.builder);return}
        if(d.edit!==undefined){
          this.scrollTop=0;this.edit(+d.edit)
          const pick=d.forArea&&this.root.querySelector('#area')
          if(pick){pick.value=d.forArea;pick.dispatchEvent(new Event('change'))}
        }
        if(d.sequence){this.scrollTop=0;this.sequenceEditor(...d.sequence.split(',').map(Number))}
        if(d.play){
          const [i,action,j]=d.play.split(','),z=zones[i]
          const msg={type:'light_captain/timeline',zone:z.name,action,revision:this.data.revision}
          if(action==='start'){
            const seq=z.timelines[j]
            const explain=this.language==='en'?'Start real lighting sequence?':'Lichter im Raum jetzt steuern?'
            const used=new Set(seq.steps.map(step=>step.preset))
            const effects=[...new Set(z.presets.filter(p=>used.has(p.name)).flatMap(p=>p.items.map(item=>item.effect).filter(Boolean)))]
            if(!confirm(explain+'\\n'+z.name+' · '+seq.name+' · '+seq.cycles+' × '+seq.steps.length+(effects.length?'\n'+(this.language==='en'?'Effects':'Effekte')+' · '+effects.join(', '):'')))return
            msg.name=seq.name
          }else msg.job=this.data.details[i].timeline?.id
          await this.h.callWS(msg)
          await this.load()
        }
        if(d.preset){this.scrollTop=0;this.preset(...d.preset.split(',').map(Number))}
        // Quick actions switch at once. The same mode on the Captain Connect page asks first.
        if(d.mode&&(e.target.closest('.quick')||confirm(this.say('Hausmodus '+d.mode+' für alle verbundenen Zonen und Geräte aktivieren?')))){
          await this.h.callService(d.source.split('.')[0],'select_option',{entity_id:d.source,option:d.mode})
        }
        if(d.profile!==undefined){
          const a=document.createElement('a')
          a.download='light-captain-profile.json'
          a.href=URL.createObjectURL(new Blob([JSON.stringify(profileOf(zones[+d.profile]),null,2)],{type:'application/json'}))
          a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
        }
        if(d.household==='show'||d.household==='back'){await this.guestView(d.household==='show');return}
        if(d.household){
          const {household:enabled,householdView:seen={}}=this.data,[what,value]=d.household.split('|')
          await this.h.callWS({type:'light_captain/household_release',enabled:what==='toggle'?!enabled:!!enabled,
            ...(what==='page'?{page:value}:what==='analysis'?{analysis:!seen.analysis}:{})})
          await this.load()
        }
        if(d.backup){
          const a=document.createElement('a')
          a.download='light-captain-'+new Date().toISOString().slice(0,10)+'.json'
          a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,zones,lightProfiles:this.data.lightProfiles||{},lightGroups:this.data.lightGroups||[],roomImages:this.data.roomImages||{},...(this.data.overview?{overview:this.data.overview}:{}),...(Object.keys(this.data.roomViews||{}).length?{roomViews:this.data.roomViews}:{})},null,2)],{type:'application/json'}))
          a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
        }
        if(d.run){
          const [i,j]=d.run.split(','),z=zones[i]
          if(this.guest){await this.guest.preset(z.name,z.presets[j].name);return}
          const p=z.presets[j],confirmed=[]
          if(p.privacy)confirmed.push('Sichtschutz · '+z.cover)
          if(p.heatZone&&p.profile)confirmed.push('Heizung · '+p.heatZone+' → '+p.profile)
          for(const item of p.items)if(item.effect)confirmed.push('Effekt · '+item.id+' → '+item.effect)
          if(confirmed.length&&!confirm(this.say('Zusätzlich ausführen?')+'\n'+confirmed.map(line=>this.say(line)).join('\n')))return
          await this.h.callWS({type:'light_captain/run',zone:z.name,preset:p.name,confirmed})
          await this.load()
        }
        if(d.whyLight)this.lightDecision(d.whyLight)
        if(d.effect){
          const c=this.capabilities(d.effect),effect=e.target.closest('details').querySelector('.effectPick').value
          if(this.lockedLights().has(d.effect)||!c.online||!c.effects.includes(effect)){
            await this.load()
            throw Error(this.language==='en'?'Effect unavailable or light protected':'Effekt nicht verfügbar oder Leuchte geschützt')
          }
          await this.h.callService('light','turn_on',{entity_id:d.effect,effect})
        }
        if(d.toggle&&!this.lockedLights().has(d.toggle))await this.h.callService('light','toggle',{entity_id:d.toggle})
        if(d.scene&&!this.protectedLights().size)await this.h.callService('scene','turn_on',{entity_id:d.scene})
      }catch(err){this.error(err)}
    }
    this.changeHandler=async e=>{
      if(this.homeEdit||e.target.closest?.('.studioForm'))return
      // Decided before any waiting, because the browser clears the target of an event afterwards.
      if(!this.setup&&!this.roomEdit&&this.studio?.owns(e.target)){
        try{await this.studio.changed(e.target)}catch(err){this.error(err)}
        return
      }
      if(this.setup){this.setupChange(e.target);return}
      if(this.roomEdit){
        const scene=e.target.id==='addScene'&&e.target.value
        if(!scene)return
        this.roomEdit.hidden=this.roomEdit.hidden.filter(k=>k!==scene)
        this.roomEdit.scenes.push(scene)
        this.redrawRoomEdit(scene)
        return
      }
      if(e.target.closest?.('.picker')){
        const {id,value}=e.target
        try{
          if(id==='pickFade')this.pickFade=Math.min(60,Math.max(0,+value||0))
          if(id==='pickDim')await this.sendPick(l=>l.dim,{brightness_pct:+value})
          if(id==='pickKelvin')await this.sendWhite(+value)
          if(id==='pickHex')await this.sendColor(rgbToHs(value.slice(1).match(/../g).map(x=>parseInt(x,16))))
        }catch(err){this.error(err)}
        return
      }
      const key=({floorPick:'filterFloor',areaPick:'area',statePick:'statusFilter'})[e.target.id]
      if(key){
        this[key]=e.target.value
        if(key==='filterFloor')this.area=''
        this.page=0;this.draw()
      }
      if(e.target.id==='filter'){this.filter=e.target.value;this.draw()}
      if(e.target.id==='restore'&&e.target.files[0]){
        try{
          const backup=JSON.parse(await e.target.files[0].text())
          const profiles=backup.lightProfiles,hasProfiles=profiles&&typeof profiles==='object'&&!Array.isArray(profiles)
          if(backup.version!==1||!Array.isArray(backup.zones)||(!backup.zones.length&&!backup.lightGroups?.length&&!(hasProfiles&&Object.keys(profiles).length)))throw Error('Ungültige Sicherung')
          const restoreProfiles=()=>hasProfiles&&confirm(this.say('Auch die privaten Leuchtenprofile ersetzen?'))?{lightProfiles:profiles,profileRevision:this.data.profileRevision}:{}
          if(!backup.zones.length){
            const lightGroups=Array.isArray(backup.lightGroups)&&confirm(this.say('Lichtgruppen ersetzen? Bestehende Zonen bleiben erhalten.'))?backup.lightGroups:null
            const settings=restoreProfiles()
            if(lightGroups||settings.lightProfiles){
              await this.h.callWS({type:'light_captain/groups',groupRevision:this.data.groupRevision,lightGroups:lightGroups||this.data.lightGroups||[],...settings})
              await this.load()
            }
          }else if(confirm(this.say('Alle Zonen ersetzen? '+backup.zones.length+' Zonen laden. Automatik und Freigaben werden deaktiviert.'))){
            await this.h.callWS({type:'light_captain/save',revision:this.data.revision,...restoreProfiles(),...(Array.isArray(backup.lightGroups)&&confirm(this.say('Auch die Lichtgruppen ersetzen?'))?{lightGroups:backup.lightGroups,groupRevision:this.data.groupRevision}:{}),...(backup.roomImages&&confirm(this.say('Auch die privaten Bildzuordnungen für diese Installation ersetzen? Bilddateien müssen bereits in Home Assistant vorhanden sein.'))?{roomImages:backup.roomImages}:{}),zones:backup.zones.map(z=>({...z,protectionMode:'off',auto:false,share:false,shareV3:false,control:false,simulate:false,sync:false,learn:false,trial:false}))})
            if(backup.overview&&confirm(this.say('Auch die Ansicht der Übersicht ersetzen?')))
              await this.h.callWS({type:'light_captain/overview',previous:this.data.overview||null,overview:backup.overview})
            const views=Object.entries(backup.roomViews&&typeof backup.roomViews==='object'?backup.roomViews:{}).filter(([area])=>!area||this.h.areas?.[area])
            if(views.length&&confirm(this.say('Auch die Ansicht der Räume ersetzen?')))
              for(const [area_id,view] of views)await this.h.callWS({type:'light_captain/room_view',area_id,previous:this.data.roomViews?.[area_id]||null,view})
            await this.load()
          }
        }catch(err){this.error(err)}
        return
      }
      const {dim,attr,entity,areaDim}=e.target.dataset
      const locked=this.lockedLights()
      if(locked.has(entity)||locked.has(e.target.dataset.light))return
      if(areaDim!==undefined){
        // Dimming a room keeps lamps off that are off, unless the whole room is dark.
        const free=(this.rooms.get(areaDim)?.shown||[]).filter(id=>{const c=this.capabilities(id);return !locked.has(id)&&c.online&&c.dim})
        const on=free.filter(id=>this.capabilities(id).on),ids=on.length?on:free
        if(ids.length)this.h.callService('light','turn_on',{entity_id:ids,brightness_pct:+e.target.value}).catch(err=>this.error(err))
      }
      if(dim!==undefined){
        const ids=this.leafTargets(zones[+dim].lights).filter(id=>{const c=this.capabilities(id);return !locked.has(id)&&c.online&&c.dim})
        if(ids.length)this.h.callService('light','turn_on',{entity_id:ids,brightness_pct:+e.target.value}).catch(err=>this.error(err))
      }
      if(attr){
        const c=this.capabilities(entity),v=e.target.value
        if(!c.online||!(attr==='kelvin'?c.temp:c.rgb))return
        const options=attr==='kelvin'?{color_temp_kelvin:+v}:{rgb_color:v.slice(1).match(/../g).map(x=>parseInt(x,16))}
        const seconds=+e.target.closest('details').querySelector('.transition')?.value
        if(c.fade&&seconds>0&&seconds<=60)options.transition=seconds
        this.h.callService('light','turn_on',{entity_id:entity,...options}).catch(err=>this.error(err))
      }
      const id=e.target.dataset.light
      if(id)this.h.callService('light','turn_on',{entity_id:id,brightness_pct:+e.target.value}).catch(err=>this.error(err))
    }
  }
  error(err){this.root.querySelector('[role=alert]').textContent=err.message||String(err)}
  arrivalEditor(form,z){
    const en=this.language==='en',rows=new Map()
    const box=form.querySelector('#arrivalOverrides'),test=form.querySelector('#comfortTest')
    const picker=form.querySelector('#arrivalSource'),sources=form.querySelector('[data-triggers="residents"]')
    const preview=()=>{picker.parentElement.hidden=test.value!=='arrival'||!rows.size||box.hidden}
    const update=()=>{
      const selected=new Set([...sources.querySelectorAll('input:checked')].map(i=>i.value))
      const last=picker.value
      picker.replaceChildren(new Option(en?'Zone defaults':'Zonenwerte',''))
      for(const id of selected){
        const label=this.h.states[id]?.attributes?.friendly_name||id
        picker.add(new Option(label===id?id:label+' · '+id,id))
        if(rows.has(id))continue
        const profile=z.arrivalProfiles[id]
        const row=document.createElement('div')
        row.className='arrivalRow'
        row.innerHTML=`<label><input type="checkbox" ${profile?'checked':''}><span>${esc(label)}
          ${label!==id?`<small> · ${esc(id)}</small>`:''}</span></label>
          <div class="comfortTimes">
            <label>${en?'Brightness (%)':'Helligkeit (%)'}<input type="number" min="1" max="100" required value="${Number(profile?.level??form.elements.arrivalLevel.value)}"></label>
            <label>${en?'Duration (s)':'Leuchtdauer (s)'}<input type="number" min="5" max="3600" required value="${Number(profile?.seconds??form.elements.arrivalSeconds.value)}"></label>
          </div>`
        const [use,level,seconds]=row.querySelectorAll('input')
        const sync=()=>{row.querySelector('.comfortTimes').hidden=level.disabled=seconds.disabled=row.hidden||!use.checked}
        use.onchange=sync
        rows.set(id,{row,use,level,seconds,sync})
        box.append(row)
      }
      for(const [id,item] of rows){
        item.row.hidden=!selected.has(id)
        item.sync()
      }
      box.hidden=!selected.size
      if(selected.has(last))picker.value=last
      preview()
    }
    test.onchange=preview
    sources.onchange=update
    update()
    return ()=>Object.fromEntries([...rows].filter(([,v])=>v.use.checked&&!v.row.hidden)
      .map(([id,v])=>[id,{level:+v.level.value,seconds:+v.seconds.value}]))
  }
  edit(i){
    this.editing=true
    const en=this.language==='en'
    const zones=[...this.data.zones],z={...fresh(),...zones[i]}
    const pick=(k,title,domains)=>{
      const multi=Array.isArray(z[k]),selected=multi?z[k]:[z[k]]
      const ids=[...new Set([...Object.keys(this.h.states),...selected])].filter(id=>domains.includes(id.split('.')[0]))
        .filter(id=>k!=='smokeSensor'||selected.includes(id)||this.h.states[id]?.attributes?.device_class==='smoke').sort()
      if(k==='residents'||k==='guideSensors'){
        const active=new Set(selected)
        ids.sort((a,b)=>Number(active.has(b))-Number(active.has(a))||domains.indexOf(a.split('.')[0])-domains.indexOf(b.split('.')[0]))
        return `<div data-triggers="${k}"><label for="find-${k}">${title}</label>
          <input type="search" id="find-${k}" autocomplete="off" placeholder="${en?'Search name or entity':'Name oder Entität suchen'}">
          <div class="triggerList">${ids.map(id=>`<label><input type="checkbox" name="${k}" value="${esc(id)}" ${active.has(id)?'checked':''}>
            <span>${this.name(id)}${this.h.states[id]?.attributes.friendly_name?`<small>${esc(id)}</small>`:''}</span></label>`).join('')}</div>
          <small aria-live="polite"></small></div>`
      }
      return `<label><span>${title}</span><select name="${k}" ${multi?'multiple':''} ${k==='lights'?'required':''}>
        ${multi?'':'<option value="">Keine</option>'}${ids.map(id=>`<option value="${esc(id)}" ${selected.includes(id)?'selected':''}>${this.name(id)}${this.h.states[id]?.attributes?.light_captain_virtual?(en?' · Virtual':' · Virtuell'):''} · ${esc(id)}</option>`).join('')}</select></label>`
    }
    const check=(k,t)=>`<label><input type="checkbox" name="${k}" ${z[k]?'checked':''}>${t}</label>`
    const num=(k,t,min,max)=>`<label><span>${t}</span><input type="number" step="${['watts','standby','luxFactor'].includes(k)?0.01:1}" required name="${k}" min="${min}" max="${max}" value="${z[k]}"></label>`
    const timing=k=>`<div class="comfortTimes">
      ${['Start','End'].map((suffix,n)=>`<label><span>${(en?['From','Until']:['Von','Bis'])[n]}</span><input type="time" required name="${k+suffix}" value="${esc(z[k+suffix])}"></label>`).join('')}
      ${num(k+'Level',en?'Brightness (%)':'Helligkeit (%)',1,100)}
      ${num(k+'Seconds',en?'Duration (s)':'Leuchtdauer (s)',5,3600)}</div>`
    this.root.querySelector('section').innerHTML=`<form><article><h2>1 · Lichtzone</h2>
    ${i<0?`<label>Bereich vorschlagen <select id="area"><option value="">Manuell</option>${this.areaOptions()}</select></label><small>Vorschläge vor dem Speichern prüfen, besonders Gruppen und Messgeräte.</small>`:''}
    <label>Name <input required maxlength="80" name="name" value="${esc(z.name)}"></label>
    <details><summary>Lichtvorlage auswählen</summary>
    <small>Übernimmt nur Helligkeit, Zeiten, Luxgrenze, Toleranz, Tagesprofil und Sonnenanpassung. Geräte, Freigaben und Betriebsart bleiben unverändert.</small>
    <label>Beispiele <select id="starter"><option value="">Auswählen</option><option value="basic">Standard</option><option value="path">Durchgang</option><option value="desk">Arbeitsplatz</option><option value="soft">Sanftes Abendlicht</option></select></label>
    <label>Neutrale Vorlage laden <input type="file" id="profileFile" accept=".json"></label><p id="profileStatus" role="alert"></p></details>
    <p>Mehrfachauswahl mit Strg. Gruppen und deren Mitglieder nicht zusammen verwenden.</p>
    ${pick('lights','Leuchten',['light'])}<p class="sequence" id="virtualNotice" hidden>${en?'Test zone with virtual lights. Connect sharing and consumption estimates are unavailable. Real lights and linked actions can still run.':'Testzone mit virtuellen Leuchten. Connect-Freigaben und Verbrauchsschätzungen sind hier deaktiviert. Reale Leuchten und verknüpfte Aktionen können weiterhin schalten.'}</p>${pick('scenes','HA-Szenen',['scene'])}</article>
    <article><h2>2 · Automatik</h2>${check('trial','Simulation ohne automatische Schaltbefehle')}
    <small>Manuelle Schaltflächen bleiben wirksam. Für Simulation die Automatik und die Übertragung an andere Captains ausschalten.</small>${check('auto','Automatik aktivieren')}
    ${check('schedule','Nur nach Zeitplan und Regeln steuern')}
    ${check('waitLinked',en?'Allow a schedule to wait for linked rules without a local start rule':'Zeitprogramm ohne eigene Startregel zulassen und auf verknüpfte Regeln warten')}
    <small>Für ein Zeitprogramm die Präsenzfelder leer lassen. Eine Profil- oder Lichtwertregel mit Zeitraum oder Bedingung festlegen. Danach gilt der Nachlauf.</small>
    ${pick('presence','Präsenz',['binary_sensor'])}${pick('lux','Helligkeit in Lux',['sensor'])}
    <details id="comfort"><summary>${en?'Arrival and path lighting':'Heimkehr und Orientierungslicht'}</summary>
    <p>${en?'Select triggers for automatic or simulated operation. Leave empty to disable. Room occupancy takes over when detected.':'Auslöser für Automatik oder Simulation auswählen. Leere Auswahl deaktiviert die Funktion. Bei erkannter Raumpräsenz übernimmt die normale Steuerung.'}</p>
    <fieldset><legend>${en?'Arrival':'Heimkehr'}</legend>
    ${pick('residents',en?'People, trackers or home sensors':'Personen, Tracker oder Anwesenheitsmelder',['person','device_tracker','binary_sensor','input_boolean'])}
    ${check('firstArrival',en?'Only when everyone was away':'Nur wenn zuvor alle abwesend waren')}
    <small>${en?'Triggers on not_home → home or off → on. No room occupancy is inferred.':'Start bei not_home → home oder aus → an. Daraus wird keine Raumbelegung abgeleitet.'}</small>
    ${timing('arrival')}
    <details id="arrivalOverrides"><summary>${en?'Individual arrival profiles':'Eigene Heimkehrprofile'}</summary>
    <small>${en?'Check a source to override the zone brightness and duration.':'Für eigene Helligkeit und Dauer die jeweilige Quelle ankreuzen. Sonst gelten die Zonenwerte.'}</small>
    </details></fieldset>
    <fieldset><legend>${en?'Path lighting':'Orientierungslicht'}</legend>
    ${pick('guideSensors',en?'Motion, contact or helper':'Bewegung, Kontakt oder Helfer',['binary_sensor','input_boolean'])}
    <small>${en?'Each new rising edge restarts the timer. Use a separate input from room occupancy.':'Jeder Wechsel von aus zu an startet die Dauer neu. Einen anderen Auslöser als für die Raumpräsenz wählen.'}</small>
    ${timing('guide')}</fieldset>
    <small>${en?'Equal times cover the full day. The zone lux limit and night level apply. Use the rule test for a preview.':'Gleiche Zeiten gelten ganztägig. Luxgrenze und Nachtlichtstufe der Zone gelten mit. Für eine Vorschau den Regeltest verwenden.'}</small>
    </details>
    ${num('warnAfterMinutes',this.language==='en'?'On-time warning after minutes (0 = off)':'Hinweis nach Minuten Dauerlicht (0 = aus)',0,10080)}
    <details><summary>${this.language==='en'?'Supplementary light · Panic, smoke and alarm':'Zusatzlicht · Panik, Rauch und Alarm'}</summary>
    <p>${this.language==='en'?'Optional smart home feature. It cannot replace a certified safety system.':'Ergänzende Smart-Home-Funktion. Kein Ersatz für zertifizierte Sicherheitsanlagen.'}</p>
    <label>${this.language==='en'?'Response':'Reaktion'}<select name="protectionMode">
      ${['off','preview','live'].map((m,j)=>`<option value="${m}" ${z.protectionMode===m?'selected':''}>${(this.language==='en'?['Off','Preview only','Switch lights']:['Aus','Nur Vorschau','Leuchten schalten'])[j]}</option>`).join('')}</select></label>
    ${check('panicEnabled',this.language==='en'?'Show panic button':'Paniktaste anzeigen')}
    ${pick('smokeSensor',this.language==='en'?'Smoke detector':'Rauchmelder',['binary_sensor'])}
    ${pick('alarmPanel',this.language==='en'?'Alarm panel':'Alarmanlage',['alarm_control_panel'])}
    <small>${this.language==='en'?'Preview shows triggers only. Live mode works even during automation pauses. It turns reachable lights on once at full brightness and leaves them on. Blocking automations still apply.':'Die Vorschau zeigt nur Auslöser. Im Schaltbetrieb reagiert das Zusatzlicht auch bei Automatikpause. Es schaltet erreichbare Leuchten einmal mit voller Helligkeit ein und lässt sie an. Blockierende Automationen gelten weiter.'}</small></details>
    <details><summary>Weitere Sensoren und Schutz vor Doppelsteuerung</summary>${pick('extra','Zusätzliche Präsenz',['binary_sensor'])}${pick('guard','Blockierende Automationen',['automation'])}
    ${check('requireAll','Alle Präsenzsensoren erforderlich (UND statt ODER)')}
    ${pick('holdOff','Ausschalten erst bei Aus',['light','binary_sensor','switch','input_boolean'])}
    ${pick('signal','Signalstärke zur Diagnose (dBm oder %)',['sensor'])}
    ${pick('uptime','Gerätelaufzeit oder letzter Start',['sensor'])}
    ${pick('secondLux','Zweiter Luxsensor (kleinerer Wert zählt)',['sensor'])}
    ${pick('trialOptional',this.language==='en'?'Optional lock, for example the TV':'Optionale Sperre, zum Beispiel der Fernseher',['media_player','binary_sensor','switch','input_boolean'])}
    <small>${this.language==='en'?'Some devices report “unavailable” when they are switched off. A blocking condition “= on” with this source then counts as not met and the light keeps working. All other missing values still block.':'Manche Geräte melden im ausgeschalteten Zustand „nicht verfügbar“. Eine Sperrbedingung „= on“ mit dieser Quelle gilt dann als nicht erfüllt und das Licht arbeitet weiter. Alle anderen fehlenden Werte sperren weiterhin.'}</small>
    </details>
    <details><summary>Zweiter Sensorsatz per Schalter</summary>
    ${pick('alternateSwitch','Umschalter (Ein = zweiter Sensorsatz)',['input_boolean','binary_sensor'])}
    ${pick('alternatePresence','Alternative Präsenz',['binary_sensor'])}
    ${pick('alternateLux','Alternativer Luxsensor',['sensor'])}
    ${num('alternateThreshold','Alternative Einschaltgrenze (lx)',1,100000)}
    </details>
    ${num('onDelay','Einschaltverzögerung (s)',0,3600)}${num('fade','Übergang (s)',0,60)}
    ${num('offLux','Abschalten ab Lux (0 = aus)',0,100000)}
    ${num('targetLux','Konstantlicht in Lux (0 = aus)',0,100000)}${num('band','Toleranz in Lux',0,100000)}
    <details><summary>Konstantlicht und Farbtemperatur abstimmen</summary>
    ${num('minDim','Untergrenze beim Nachregeln (%)',1,100)}
    ${num('maxStep','Maximaler Schritt (Prozentpunkte)',1,20)}
    ${num('interval','Mindestabstand der Korrekturen (s)',10,600)}
    ${num('luxFactor','Lux-Kalibrierfaktor',0.1,10)}
    ${check('luxMedian','Konstantlicht mit dem Median der letzten drei Messungen regeln')}
    <details id="calibration"><summary>Luxsensor kalibrieren</summary>
    <p>Referenz am gleichen Ort und bei gleichbleibendem Licht messen. Bei zwei Sensoren zählt der kleinere gültige Wert. Der Faktor gilt auch für das Alternativprofil.</p>
    <label>Referenz (lx)<input id="referenceLux" type="number" step="any"></label>
    <button type="button" id="calibrate">Faktor berechnen</button>
    <button type="button" id="useFactor" hidden>In Entwurf übernehmen</button><p id="factorResult" aria-live="polite"></p></details>
    <small>Referenzwert geteilt durch Sensorwert. Gilt für alle Lux-Grenzen der Zone.</small>
    <details><summary>Priorität der Helligkeitsregelung</summary>
    ${num('daylightPriority','Konstantlicht',1,49)}${num('adaptivePriority','Tagesprofil',1,49)}
    <small>Der höhere Wert gewinnt. Bei Gleichstand regelt Konstantlicht. Das Tagesprofil kann weiterhin die Farbtemperatur steuern.</small></details>
    ${num('warm','Wärmster automatischer Weißton (K)',1000,10000)}
    ${num('cool','Kühlster automatischer Weißton (K)',1000,10000)}
    <p>Werte für das automatische Profil. Feste Szenen und Lichtwertregeln behalten ihre Vorgaben. Die Leuchte begrenzt den nutzbaren Farbbereich.</p></details>
    ${num('threshold','Einschalten unter (lx)',1,100000)}${num('delay','Nachlauf (Sekunden)',0,3600)}
    ${num('level','Helligkeit (%)',1,100)}${check('night','Nachtlicht 22–6 Uhr')}${num('low','Nachts (%)',1,100)}
    <svg id="dailyGraph" viewBox="0 0 360 94" role="img" aria-label="Tageslichtprofil" style="max-width:480px;width:100%">
      <polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>
      <g fill="currentColor" font-size="10"><text x="5" y="90">00</text><text x="92" y="90">06</text><text x="180" y="90">12</text><text x="267" y="90">18</text><text x="342" y="90">24</text></g></svg>
    ${check('adaptive','Tagesprofil · alle 15 Minuten Helligkeit und Lichtfarbe anpassen')}
    <details id="curves"><summary>24-Stunden-Kurven</summary>
    <p>Helligkeit relativ zum Zonenmaximum. Punkte ziehen oder Werte eingeben. Nachtlicht und feste Regeln haben Vorrang.</p>
    <div id="curve"></div><div id="weekendCurve"></div></details>
    ${check('solar','Sonnenhöhe für Helligkeit und Weißton berücksichtigen')}
    ${check('learn','Manuelle Dimmwerte lokal lernen')}
    <small>Ab drei Tagen im selben Vierstundenfenster. Korrektur um höchstens 15 Prozentpunkte, begrenzt auf die Zonenhelligkeit.</small>
    ${num('pauseMinutes','Manuelle Pause (Minuten)',1,1440)}
    <p>Externe Änderungen pausieren die Zone. Die Automatik schaltet nur selbst eingeschaltete Leuchten aus.</p></article>
    <article><h2>Regeln</h2><p>Höchste passende Priorität zuerst. Gleiche Uhrzeiten gelten ganztägig. Ohne Wochentagauswahl gilt die Regel jeden Tag. Präsenz und Luxgrenze bleiben Voraussetzung.</p>
    <datalist id="entities">${Object.keys(this.h.states).map(id=>`<option value="${esc(id)}">${this.name(id)}</option>`).join('')}</datalist>
    <div id="rules"></div><button id="addRule" type="button">＋ Regel</button>
    <fieldset><legend>Regeltest</legend>
    <label>${en?'Assumed trigger':'Angenommener Auslöser'}<select id="comfortTest">
      <option value="">${en?'Current states':'Aktuelle Zustände'}</option>
      <option value="arrival">${en?'Arrival':'Heimkehr'}</option>
      <option value="guide">${en?'Path lighting':'Orientierungslicht'}</option>
    </select></label>
    <label id="arrivalPreview" hidden>${en?'Arrival profile':'Heimkehrprofil'}<select id="arrivalSource"></select></label>
    <p>Neuer Start mit aktuellen Sensorwerten, ohne Speichern oder Schalten. Manuelle Pausen und bereits laufende Nachlaufzeiten sind ausgenommen.</p>
    <div class="head"><select id="testDay" aria-label="Testtag"><option value="">Heute</option>${['Mo','Di','Mi','Do','Fr','Sa','So'].map((day,i)=>`<option value="${i}">${day}</option>`).join('')}</select>
    <input id="testClock" aria-label="Testzeit" type="time"><button id="checkDraft" type="button">Entwurf prüfen</button></div>
    <p id="decision" aria-live="polite"></p><div id="ruleReport"></div></fieldset></article>
    <article><h2>3 · Captain Connect</h2>${pick('cover','Rollladen',['cover'])}${pick('climate','Thermostat',['climate'])}
    ${pick('away','Abwesenheit (Ein sperrt Einschalten)',['input_boolean','binary_sensor','switch'])}
    ${pick('shade','Shutter Captain · Status',['sensor'])}${num('shadeLux','Luxgrenze bei Beschattung (0 = Standard)',0,100000)}
    ${pick('heating','Heating Captain · Präsenzschalter mit away-Attribut',['switch'])}
    ${pick('mode','Hausmodus',['input_select','select'])}
    ${check('daylightRequest','Tageslichtwunsch als Ereignis melden')}
    <p>Normal · Nacht · Manuell · Abwesend · Urlaub · Filmabend · Gäste · Homeoffice · Reinigung</p>
    <details ${z.sync?'open':''}><summary>Hausmodus mit anderen Captains synchronisieren</summary>
    ${check('sync','Modus automatisch übertragen, auch bei ausgeschalteter Lichtautomatik')}
    <p>Nur mit input_select. Start und Moduswechsel setzen die ausgewählten Ziele. Manuell pausiert die Übertragung.</p>
    ${pick('vacation','Shutter Captain · Urlaubsschalter',['switch'])}
    <label>Heizzone <input name="heatTarget" maxlength="80" value="${esc(z.heatTarget)}"></label>
    ${['Normal','Nacht','Abwesend','Urlaub','Filmabend','Gäste','Homeoffice','Reinigung'].map(m=>`<label>Profil für ${m} <input maxlength="80" name="map${m}" value="${esc(z.mapping?.[m])}"></label>`).join('')}</details>
    ${check('simulate','Im Urlaub abends Anwesenheit simulieren (nur bei freiem Raum)')}
    ${pick('tariff','Dynamischer Strompreis',['sensor'])}
    ${num('dailyWh','Tagesziel in Wh (0 = aus)',0,100000)}
    <small>Hinweis in der Analyse. Keine automatische Abschaltung. Quelle in der Reihenfolge Zähler, Leistungsmessung, Modell.</small>
    ${num('watts','Watt pro Leuchte (0 = kein Modell)',0,100000)}${num('standby','Stand-by pro Leuchte (W)',0,100000)}
    ${pick('power','Leistung (W oder kW)',['sensor'])}${pick('energy','Energiezähler',['sensor'])}${num('price','Strompreis (ct/kWh, 0 = aus)',0,1000)}
    ${check('control','Szenenstart inkl. freigegebener Heiz- und Sichtschutzaktionen in 3D zulassen')}
    ${check('shareV3',this.language==='en'?'Share measurements and room assignment with Captain Connect':'Messwerte und Raumzuordnung für Captain Connect freigeben')}
    <label>${this.language==='en'?'Local area':'Lokaler Bereich'}<select name="localArea"><option value="">Home Assistant</option>${this.areaOptions()}</select></label>
    ${check('share','Zonenname, Leuchten, Szenen, Status, Hausmodus, Lux und Präsenz für Connect freigeben (Admins)')}</article>
    <button class="active">Speichern</button><button type="button" data-cancel="1">Abbrechen</button>
    ${i>=0?'<button type="button" id="remove">Zone entfernen</button>':''}<p role="status"></p></form>`
    const form=this.root.querySelector('form')
    for(const box of form.querySelectorAll('[data-triggers]')){
      const search=box.querySelector('input[type=search]'),rows=[...box.querySelectorAll('.triggerList label')]
      const update=()=>{
        const term=search.value.trim().toLowerCase()
        let matches=0,checked=0
        for(const row of rows){
          row.hidden=!row.textContent.toLowerCase().includes(term)
          if(!row.hidden)matches++
          if(row.querySelector('input').checked)checked++
        }
        box.querySelector('[aria-live]').textContent=checked+(en?' selected · ':' ausgewählt · ')+matches+(en?' results':' Treffer')
      }
      search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
      box.oninput=update
      update()
    }
    const readArrivals=this.arrivalEditor(form,z)
    if(z.localArea&&!this.h.areas?.[z.localArea])form.elements.localArea.add(new Option(z.localArea,z.localArea))
    form.elements.localArea.value=z.localArea
    const readRules=this.ruleEditor(form,z)
    const calculate=form.querySelector('#calibrate'),apply=form.querySelector('#useFactor')
    const result=form.querySelector('#factorResult')
    let revision=0
    form.addEventListener('input',()=>{revision++;apply.hidden=true;result.textContent=''})
    calculate.onclick=async()=>{
      const current=++revision,reference=+form.querySelector('#referenceLux').value
      apply.hidden=true
      result.textContent=''
      if(!(reference>0))return void(result.textContent='Positive Referenz eingeben.')
      try{
        const {raw_lux:raw}=await this.h.callWS({type:'light_captain/preview',zone:draft()})
        if(current!==revision)return
        if(!Number.isFinite(raw)||raw<=0)throw Error('Keine gültige positive Luxmessung.')
        const factor=Math.round(reference/raw*100)/100
        if(factor<.1||factor>10)throw Error('Faktor außerhalb des Bereichs 0,1 bis 10. Messposition prüfen.')
        result.textContent=raw+' lx × '+factor+' ≈ '+(raw*factor).toFixed(1)+' lx'
        apply.hidden=false
        apply.onclick=()=>{
          form.elements.luxFactor.value=factor
          apply.hidden=true
          result.textContent='Faktor im Entwurf. Schaltschwellen prüfen und speichern.'
        }
      }catch(err){if(current===revision)result.textContent=err.message||'Messung fehlgeschlagen'}
    }
    const curve=this.curveEditor(form.querySelector('#curve'),z.curve,false)
    const weekend=this.curveEditor(form.querySelector('#weekendCurve'),z.weekendCurve,true)
    const notice=form.querySelector('#profileStatus')
    form.querySelector('#starter').onchange=e=>{
      if(!e.target.value)return
      this.applyProfile(form,profileOf({...fresh(),...starters[e.target.value]}))
      notice.textContent='Vorlage übernommen. Werte prüfen und speichern.'
    }
    form.querySelector('#profileFile').onchange=async e=>{
      const file=e.target.files[0]
      if(!file)return
      try{
        if(file.size>16384)throw Error('Vorlage zu groß')
        this.applyProfile(form,JSON.parse(await file.text()))
        notice.textContent='Vorlage übernommen. Werte prüfen und speichern.'
      }catch(err){notice.textContent=err.message}
    }
    this.decorate()
    const updateSchedule=()=>{
      const {schedule,waitLinked}=form.elements
      waitLinked.closest('label').hidden=!schedule.checked
      if(!schedule.checked)waitLinked.checked=false
    }
    form.elements.schedule.onchange=updateSchedule
    updateSchedule()
    const updateVirtual=()=>{
      const ids=[...form.elements.lights.selectedOptions].map(o=>o.value)
      const virtual=this.leafTargets(ids).some(id=>this.h.states[id]?.attributes?.light_captain_virtual||
        this.h.entities?.[id]?.platform==='light_captain')
      form.querySelector('#virtualNotice').hidden=!virtual
      for(const field of ['control','share','shareV3'])form.elements[field].disabled=virtual
    }
    form.elements.lights.onchange=updateVirtual
    updateVirtual()
    if(i<0)this.root.querySelector('#area').onchange=e=>{this.suggest(form,e.target.value);updateVirtual()}
    const save=async(confirm_protection=false)=>{
      try{await this.h.callWS({type:'light_captain/save',revision:this.data.revision,zones,confirm_protection})
        this.editing=false
        // A new zone started from the overview opens the zone list, otherwise it would stay out of sight.
        if(i<0&&this.tab===0&&this.openArea==null)this.tab=8
        if(i<0)this.showAsleep=true
        await this.load()
      }
      catch(err){form.querySelector('[role=status]').textContent=err.message||String(err)}
    }
    const draft=()=>{
      const f=new FormData(form),next=fresh()
      for(const [k,v] of Object.entries(next))next[k]=Array.isArray(v)?f.getAll(k):typeof v==='boolean'?f.has(k):typeof v==='number'?+f.get(k):f.get(k)
      next.rules=readRules()
      next.arrivalProfiles=readArrivals()
      next.curve=curve()
      next.weekendCurve=weekend()
      next.presets=z.presets
      next.timelines=z.timelines||[]
      next.mapping=Object.fromEntries(['Normal','Nacht','Abwesend','Urlaub','Filmabend','Gäste','Homeoffice','Reinigung'].map(m=>[m,f.get('map'+m).trim()]))
      return next
    }
    this.ruleTest(form,draft)
    form.onsubmit=e=>{
      e.preventDefault()
      const next=draft()
      if(next.auto&&(next.rules.some(r=>r.targets?.length||r.event||r.timing)||
          this.data.zones.some(a=>a.auto&&a.rules?.some(r=>r.targets?.includes(next.name))))&&!this.confirmRuleTargets(next))return
      if(next.sync&&!confirm(this.say('Hausmodus übertragen? Der Urlaubsschalter wird im Urlaub aktiviert und sonst deaktiviert. Zugeordnete Heizprofile werden angewendet.')))return
      const scope=v=>JSON.stringify([[...v.lights].sort(),v.panicEnabled,v.smokeSensor,v.alarmPanel,[...v.guard].sort()])
      const enable=next.protectionMode==='live'&&(z.protectionMode!=='live'||scope(z)!==scope(next))
      if(enable&&!confirm(next.name+' · '+(this.language==='en'?'Enable supplementary lighting? Active triggers can immediately switch on these lights.':'Zusatzlicht freigeben? Aktive Auslöser können diese Leuchten sofort einschalten.')+'\n'+next.lights.join(', ')))return
      zones[i<0?this.data.zones.length:i]=next
      save(enable)
    }
    if(i>=0)this.root.querySelector('#remove').onclick=()=>{if(confirm(this.say('Zone entfernen? Die Geräte bleiben unverändert.'))){zones.splice(i,1);save()}}
  }
}
if(!customElements.get('light-captain-panel'))customElements.define('light-captain-panel',LightCaptain)
