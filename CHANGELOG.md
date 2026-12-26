# 1.9.0 · Bewegungsautomatik je Raum

- **Neu:** Auf jeder Raumkachel der Übersicht schaltest du die Bewegungsautomatik dieses Raumes aus und wieder ein. Ausgeschaltet geht das Licht dort nur noch von Hand an und aus, bis du wieder einschaltest, auch nach einem Neustart. Licht, das gerade an ist, bleibt an.
- Auf der Raumseite steht derselbe Schalter unter „Automatik in diesem Raum“. Hat der Raum mehrere Zonen, schaltest du sie dort auch einzeln.
- Sperrt eine Regel den Raum, solange ein Helfer wie „Bewegungsmelder Wohnzimmer“ aus ist, steht das auf der Kachel. Einschalten schaltet den Helfer mit ein.
- Räume im Probelauf haben noch keinen Schalter, weil dort nichts von selbst schaltet. „Scharf stellen“ steht jetzt direkt auf der Raumseite.
- Hast du die Übersicht für andere Benutzer freigegeben, sehen sie den Schalter ebenfalls. Bedienen können sie ihn nur für Leuchten, die sie steuern dürfen.
- Eine ausgeschaltete Zone bleibt aus, wenn du ihre Leuchten änderst. Bisher lief sie danach wieder los.
- **Behoben:** Schaltet eine Automation wie „Leaving Home“ das Licht aus, weil alle gegangen sind, zählt das nicht mehr als Handbetrieb. Kommt jemand zurück, geht das Licht sofort wieder von selbst an. Bisher blieb es bis zu 60 Minuten aus.
- Eine Pause, die vor dem Weggehen lief, endet dabei ebenfalls. Eigene Regeln für die Rückkehr zur Automatik gelten weiter, und ein ausgeschalteter Raum bleibt ausgeschaltet.
- **Captain Connect:** keine neuen oder geänderten Felder. Einen ausgeschalteten Raum zeigt 3D Captain als „Automatik aus“ und nicht mehr als „Von Hand eingestellt“. Solange ein Raum ausgeschaltet oder pausiert ist, bittet Light Captain Shutter Captain dort nicht mehr um Tageslicht. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.8.0 · Urlaub mit Rückkehr

- **Neu:** Der Hausmodus auf der Übersicht zeigt, wann du aus dem Urlaub zurückkommst. Administratoren und Benutzer, die den Hausmodus wählen dürfen, tragen Tag und Uhrzeit dort ein oder ändern sie. Gespeichert wird in 3D Captain, es gilt für das ganze Haus.
- Zur Rückkehr steht das Haus von selbst wieder auf „Anwesend“. Folgt Light Captain dem Hausmodus, endet damit auch hier der Urlaub.
- Die Anzeige braucht 3D Captain ab 1.40.0.
- **Captain Connect:** neues Feld `until` im Hausmodus. 3D Captain ab 1.40.0 sendet es. Shutter Captain und Heating Captain ohne dieses Feld überlesen es und arbeiten weiter wie bisher.

# 1.7.2 · Eigenes Licht nach einem Neustart

- **Behoben:** Startete Home Assistant neu, während die Automatik ein Licht eingeschaltet hatte, galt es danach als von Hand eingeschaltet und blieb an. Light Captain erkennt sein eigenes Licht jetzt wieder und schaltet es wie gewohnt aus, wenn niemand mehr da ist.
- Licht, das du von Hand eingeschaltet oder verändert hast, bleibt unberührt. Leuchtet eine Lampe anders als vor dem Neustart oder war Home Assistant länger als 30 Minuten weg, bleibt sie sicherheitshalber an.
- Eine Lampe, die vor dem Neustart zum Ausschalten nicht erreichbar war, geht auch danach noch aus.
- Light Captain merkt sich das erst ab dieser Version. Bei der Aktualisierung selbst gilt noch das alte Verhalten.
- **Captain Connect:** keine neuen oder geänderten Felder. Nach einem Neustart nennt Light Captain den Sollwert für wiedererkanntes Licht sofort weiter. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.7.1 · Lampenauswahl im Hausmodus

- **Behoben:** Unter Einstellungen → Hausmodi standen Hue-Gruppen wie „Wohnzimmer“ neben den einzelnen Lampen. Wer eine Lampe abwählte, bekam sie mit „Sofort einstellen“ über die Gruppe trotzdem an. Jetzt stehen dort nur noch die Lampen, die die Automatik des Raumes schaltet.
- **Behoben:** Solche Gruppen zählen auch in Szenen, Lichtprofilen und Laufzeiten nicht mehr als eigene Lampen.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.7.0 · Licht je Hausmodus

- **Neu:** Unter Einstellungen → Hausmodi legst du für Filmabend, Nacht, Gäste, Homeoffice und Reinigung fest, wie das Licht angeht. Für jeden Raum wählst du Helligkeit und Lichtfarbe, einzelne Lampen, eine Szene aus Light Captain oder Home Assistant, oder dass es dunkel bleibt. „Alle Räume“ gilt überall, wo du nichts Eigenes festlegst.
- **Neu:** „Sofort einstellen“ ändert einen Raum gleich beim Wechsel des Modus, wenn dort jemand ist. Ohne diese Auswahl geht das Licht wie bisher erst an, wenn jemand hereinkommt.
- Ohne eigene Auswahl bleibt alles wie bisher, zum Beispiel 15 % und 2400 K bei Filmabend.
- **Captain Connect:** keine neuen oder geänderten Felder. Der Hausmodus und sein Abgleich mit 3D Captain bleiben gleich. Solange eine Szene aus Home Assistant einen Raum stellt, nennt Light Captain keinen Zielwert für die Helligkeit, weil Home Assistant ihn nicht verrät. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.6.0 · Aufgeräumt

- **Geändert:** Das Menü hat nur noch drei Einträge: Übersicht, Verlauf und Einstellungen. Zonen, Automationen, Szenen & Profile, Alle Leuchten und Raumkarte stehen jetzt unter Einstellungen, geordnet nach Automatik, Übersicht, Auswertung und Feineinstellung. Von jeder Seite führt ein Knopf zurück.
- **Neu:** Auf jeder Raumkachel steht, was die Automatik bringt, zum Beispiel „Heute 14-mal von selbst an, zuletzt 13:22 Uhr“. Hausmodus, Kennzahlen, Räume und Schnellzugriff bleiben, wie du sie eingerichtet hast.
- **Neu:** Hält eine Regel das Licht dauerhaft aus, obwohl immer wieder jemand da ist, steht das auf der Übersicht, mit dem Grund, der gerade zutrifft. Ist ein Helfer die einzige Ursache, schaltest du ihn dort um. „Ist Absicht“ blendet den Hinweis aus.
- **Geändert:** Der Verlauf erzählt in kurzen Sätzen, wann das Licht an und aus ging und warum. „Mit Messwerten“ zeigt das bisherige Protokoll mit allen Werten und der CSV-Datei.
- **Geändert:** Zonen, die nur Leuchten zusammenfassen und keine Automatik haben, sind in den Listen ausgeblendet. Ein Tipp zeigt sie, die Suche findet sie immer. Gelöscht oder geändert wird nichts.
- Auf dem Handy passt das Menü ganz auf den Bildschirm.
- **Behoben:** Im Schnellzugriff war der gerade aktive Hausmodus kaum lesbar.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.5.0 · Kürzeres Menü, Schnellzugriff ohne Rückfrage

- **Geändert:** Analyse und Diagnose stehen nicht mehr im Hauptmenü, sondern unter Einstellungen. Oben auf beiden Seiten führt ein Knopf zurück zu den Einstellungen. Ein Tipp auf die Leistung oder den Verbrauch in der Übersicht öffnet die Analyse weiterhin direkt.
- Benutzer ohne Admin-Rechte haben keine Einstellungen. Hast du ihnen die Analyse freigegeben, bleibt sie bei ihnen im Menü.
- **Geändert:** Alle Knöpfe im Schnellzugriff schalten sofort, jetzt auch Hausmodus und Hausaktionen wie „Haus verlassen“. Auf den Einstellungsseiten fragen sie weiterhin nach.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.4.0 · Regeln in ganzen Sätzen

- **Neu:** Unter Automationen steht je Zone, was das Licht schaltet: die Grundregel der Zone und deine eigenen Regeln mit „Wenn“, „Und wenn“, „Außer wenn“ und „Dann“. Neben jeder Bedingung steht, wie es gerade ist. „Wirkt gerade“ markiert die Regel, die im Moment entscheidet.
- **Neu:** „Regeln bearbeiten“ hat denselben Aufbau. Der Satz über den Feldern ändert sich beim Bearbeiten mit. Zustände wie „an“, „aus“ oder „zu Hause“ wählst du aus einer Liste, Vergleiche stehen in Worten da.
- **Neu:** „Auf Light Captain umstellen“ nennt je Zone, welche Automation sie bisher schaltet und warum sie vorgeschlagen wird, zum Beispiel weil die Automation den ganzen Bereich schaltet. Dazu steht dort, wie Light Captain danach schaltet. Geht ein Licht dadurch neu auch von selbst an, ist das hervorgehoben.
- Gespeicherte Regeln und ihr Verhalten bleiben gleich.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.3.0 · Eigene Schnellzugriffe

- **Neu:** Unter Einstellungen → Schnellzugriff legst du eigene Knöpfe mit Name und Symbol an und bestimmst, was sie bewirken: Leuchten oder Räume schalten, auf Wunsch mit Helligkeit und Lichtfarbe, eine Szene oder Sonderfunktion starten, einen Hauszustand ändern oder ein Skript, eine Szene oder einen Schalter aus Home Assistant auslösen.
- **Neu:** Der Baustein „Schnellzugriff“ auf der Übersicht hat einen Knopf „Bearbeiten“, der direkt dorthin führt.
- Alle Knöpfe lassen sich sortieren und ausblenden, auch „Haus verlassen“, „Gute Nacht“ und die Knöpfe für die angezeigten Räume. „Anpassen“ macht aus „Angezeigte Räume an“ oder „aus“ einen eigenen Knopf an derselben Stelle.
- Eigene Knöpfe wirken sofort, ohne Rückfrage. Geschaltete Leuchten gelten wie von Hand bedient, die Automatik tritt also wie gewohnt zurück. Ein zweiter Tipp beendet eine laufende Szene oder Sonderfunktion.
- Benutzer ohne Admin-Rechte sehen einen eigenen Knopf nur, wenn du ihn dafür freigibst und sie alles bedienen dürfen, was er schaltet.
- Wird eine Szene oder Sonderfunktion noch von einem Knopf verwendet, lässt sie sich erst löschen, wenn der Knopf geändert ist. Findet ein Knopf keine Leuchten mehr, steht das in der Diagnose.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.2.1 · Captain Connect übersichtlich

- Die Seite Einstellungen → Captain Connect ist neu aufgebaut. Oben steht, ob alles verbunden ist, darunter je Captain eine Zeile mit Status, gelieferten Werten und Räumen. Version und weitere Angaben erscheinen erst nach einem Klick.
- **Behoben:** Dort standen die technischen Kennungen, zum Beispiel „fab3d“. Jetzt stehen überall die Namen 3D Captain, Heating Captain und Shutter Captain.
- Fehlt etwas, nennt die Zeile den nächsten Schritt, zum Beispiel die Freigabe im anderen Captain.
- **Neu:** Was Light Captain teilt, schaltest du je Zone direkt auf der Seite um. Das lange Zonenformular ist dafür nicht mehr nötig. Zonen, die nur in Light Captain bleiben, sind zusammengeklappt.
- Der Hausmodus steht an einer Stelle: der aktuelle Modus deiner Lichtzonen und darunter die Übernahme aus 3D Captain.
- **Behoben:** Noch nicht gespeicherte Eingaben beim Hausmodus gingen nach höchstens 15 Sekunden verloren, weil sich die Seite selbst aktualisiert.
- „Angezeigte Räume an“ und „Angezeigte Räume aus“ im Schnellzugriff schalten sofort, ohne Rückfrage.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.2.0 · Auslöser für Einschlaflicht und Reinigungslicht

- **Neu:** Einschlaflicht und Reinigungslicht haben ein Feld „Auslöser“. Wähle zum Beispiel einen Schalter, Taster, Melder oder eine Auswahlliste aus Home Assistant und den Zustand, bei dem es startet. Eine eigene Automation ist dafür nicht mehr nötig. Der Start von Hand und über `light_captain.start_function` bleibt.
- **Neu:** Auf Wunsch endet die Funktion, sobald der Auslöser endet, zum Beispiel wenn du den Schalter ausschaltest. Bei Tastern gibt es das nicht, weil ein Tastendruck kein Ende hat.
- Ein Auslöser, der beim Start von Home Assistant oder beim Speichern schon an ist, startet nichts. Erst die nächste Änderung zählt.
- Beim Gästemodus und beim Energiesparen stand der Auslöser unter „Erweitert“. Jetzt ist er gleich zu sehen. Das Urlaubslicht nennt die Stelle, an der du den Urlaubsmodus verknüpfst.
- **Behoben:** Das Lichtsignal reagierte nicht auf Taster und Klingeln, die Home Assistant als Ereignis meldet. Jetzt löst jeder Tastendruck es aus, oder nur eine bestimmte Art wie „lang gedrückt“.
- Der gewählte Auslöser steht auf der Karte der Sonderfunktion. Ein noch nie gedrückter Taster gilt in der Diagnose nicht als Störung.
- Light Captain nutzt eine Gerätesuche nicht mehr, die Home Assistant 2027.8 entfernt. Ältere Versionen werden weiter unterstützt.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.1.0 · Übersicht und Analyse für Benutzer ohne Admin-Rechte

- **Neu:** Benutzer ohne Admin-Rechte sehen nach der Freigabe die Übersicht und die Räume so, wie du sie eingerichtet hast. Sie schalten und dimmen Leuchten, starten freigegebene Szenen und pausieren die Automatik. Einstellungen, Regeln, Zonen und das Bearbeiten der Übersicht fehlen dort.
- **Neu:** Unter Einstellungen → Bedienung im Haushalt wählst du zwischen „Übersicht“ und „Einfache Seite“. Auf Wunsch kommt die Analyse mit Stromverbrauch und Kosten dazu. „Seite ansehen“ zeigt dir, was Benutzer sehen.
- Wer die Bedienung schon freigegeben hatte, behält die einfache Seite, bis du etwas anderes auswählst.
- Messwerte und Leuchten erscheinen nur, wenn der Benutzer sie in Home Assistant lesen darf. Werte der anderen Captains und die Verbrauchssumme des Hauses brauchen das Leserecht für alle Entitäten.
- Einstellungen ändern weiterhin nur Administratoren. Das prüft Home Assistant bei jedem Befehl, nicht nur die Seite.
- **Captain Connect:** keine neuen oder geänderten Felder. 3D Captain, Heating Captain und Shutter Captain brauchen keine Anpassung.

# 1.0.3 · Laufende Szenen lesbar, „Warum?“ nennt die richtige Ursache

- **Behoben:** Der Name einer laufenden Szene war im Raum bei dunkler Darstellung kaum lesbar.
- **Behoben:** Hatte Light Captain eine Leuchte geschaltet, stand unter „Warum?“ trotzdem „Schalter, App oder Gerät“. Jetzt steht dort „Light Captain“, auch wenn sich die Leuchte danach noch einmal meldet.
- Nach einem Neustart oder wenn eine Leuchte nicht erreichbar war, macht „Warum?“ dazu keine Angabe, bis sich die Leuchte wieder ändert.

# 1.0.2 · Panel vollständig auf Englisch

- Das Panel gibt es jetzt vollständig auf Englisch. Bisher standen dort noch deutsche Texte, zum Beispiel „An“ und „Aus“, die Einstellungen der Zonen, Analyse, Protokoll, Diagnose, Rückfragen und Fehlermeldungen.
- Status und Begründungen der Automatik erscheinen ebenfalls auf Englisch, auch wenn sie sich ändern, während die Seite offen ist. Gleiches gilt für den CSV-Export des Protokolls.
- Die deutsche Ansicht, gespeicherte Daten und die Zusammenarbeit mit den anderen Captains sind unverändert.

# 1.0.1 · Aktionen folgen der Freigabe für den Haushalt

- **Behoben:** Benutzer ohne Admin-Rechte konnten die acht Aktionen von Light Captain, zum Beispiel `light_captain.activate_scene` und `light_captain.set_house_state`, auch ohne die Freigabe unter Einstellungen → Bedienung im Haushalt aufrufen. Jetzt gilt die Freigabe auch dort.
- Nach der Freigabe gelten für sie dieselben Grenzen wie auf der einfachen Seite: Szenen nur mit „In Home Assistant als Szene anbieten“ und nur Leuchten, die der Benutzer schalten darf.
- Automationen und Administratoren sind nicht betroffen. Ein Skript oder Dashboard-Knopf läuft mit den Rechten des Benutzers, der ihn drückt, und braucht für Benutzer ohne Admin-Rechte die Freigabe.

# 1.0.0 · Erste Version

Light Captain steuert die Leuchten in Home Assistant nach Anwesenheit, Tageslicht und Uhrzeit.

- **Zonen und Automatik** mit Bewegung, Helligkeit, Nachlauf und Konstantlicht. Ein Probelauf zeigt vorher, was Light Captain tun würde.
- **Umstieg von alten Automationen**: Light Captain findet je Zone die Automationen, die dieselben Leuchten schalten, und schaltet sie auf Wunsch aus. Ein Knopf stellt den alten Zustand wieder her.
- **Lichtprofile und Szenen** für Haus, Raum, Lichtbereich oder Leuchte, mit Kurven über den Tag, Abläufen und Farbpaletten.
- **Sonderfunktionen** wie Aufwachlicht, Nachtweg, Urlaubslicht, Gästemodus und Fernsehlicht. Alle sind anfangs aus.
- **Bedienung im Haushalt**: eine einfache Seite für Benutzer ohne Admin-Rechte, dazu je Zone der Schalter „Automatik“ und der Sensor „Lichtstatus“.
- **Nicht erreichbare Leuchten**: Eine Leuchte, die beim Ausschalten nicht erreichbar war, geht aus, sobald sie wieder da ist und der Raum noch leer ist.
- **Captain Connect 3.1** tauscht freigegebene Daten mit 3D Captain, Heating Captain und Shutter Captain aus. Light Captain läuft auch ohne sie.

Für Testinstallationen aus der Entwicklung: 1.0.0 entspricht dem Entwicklungsstand 1.12.0. Die kleinere Nummer ist gewollt, Einstellungen und Freigaben bleiben erhalten. Die früheren Stände stehen in [docs/DEVELOPMENT_HISTORY.md](docs/DEVELOPMENT_HISTORY.md).
