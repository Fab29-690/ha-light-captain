# Entwicklung vor der ersten Veröffentlichung

Diese Stände liefen nur lokal. Mit der ersten Veröffentlichung begann die Zählung neu: Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0. Eine spätere Version kann deshalb dieselbe Nummer tragen wie ein Stand auf dieser Seite, hat aber nichts mit ihm zu tun.

## 1.12.0 · Umstiegshilfe und nachgeholtes Ausschalten, unveröffentlicht

- Behoben: War eine Leuchte kurz nicht erreichbar, während Light Captain sie eingeschaltet hatte, ging sie danach nicht mehr automatisch aus. Jetzt bleibt sie der Zone zugeordnet und geht wie gewohnt aus.
- Neu: Ist eine Leuchte genau beim Ausschalten nicht erreichbar, merkt sich Light Captain das und schaltet sie aus, sobald sie wieder da ist. Das geschieht nur, wenn sie dann immer noch aus sein soll: nicht, wenn wieder jemand im Raum ist, sie von Hand geschaltet wurde, eine Szene läuft oder das Ausschalten gesperrt ist. Die übrigen Leuchten der Zone gehen sofort aus.
- Neu: Umstiegshilfe je Zone unter Automationen und in der Zone. „Auf Light Captain umstellen“ sucht die Automationen, die dieselben Leuchten schalten, schaltet die ausgewählten aus und startet die Automatik der Zone. „Zurück zur alten Automation“ macht genau das rückgängig. Automationen werden nie geändert oder gelöscht.
- Die Suche erkennt zusätzlich Hue-Szenen, Labels und Leuchten hinter einem Schalter. Das gilt auch für den Einrichtungsassistenten.
- Wird Light Captain aus Home Assistant entfernt, schaltet es die dafür ausgeschalteten Automationen wieder ein.
- Captain Connect: keine neuen oder geänderten Felder.

## 1.11.1 · Haushaltsseite im Admin-Panel, unveröffentlicht

- Behoben: „Seite ansehen“ unter Einstellungen → Bedienung im Haushalt blieb leer, wenn vorher die Übersicht mit dem Hausmodus offen war. Haushaltsmitglieder ohne Admin-Rechte waren davon nicht betroffen.
- Captain Connect: keine Änderung.

## 1.11.0 · Bedienung für den ganzen Haushalt, unveröffentlicht

- Behoben: Eine Sperrregel mit einem ausgewählten Fernseher hielt das Licht aus, solange der Fernseher nicht erreichbar war. Viele Fernseher melden sich ausgeschaltet gar nicht. Eine als „Optionale Sperre“ gewählte Quelle wird dann übersprungen, jetzt auch im Automatikbetrieb. Alle anderen Quellen sperren bei Ausfall weiterhin.
- Neu: je Zone mit Automatik oder Probelauf ein Schalter „Automatik“ und je Zone ein Sensor „Lichtstatus“ mit Grund. Beides geht in Dashboards, Automationen und mit Sprache. Aus bedeutet Pause bis zum Wiedereinschalten. Der Schalter startet nie eine Automatik, die nicht eingerichtet ist, und macht aus einem Probelauf keinen echten Betrieb.
- Neu: eine einfache Seite für Haushaltsmitglieder ohne Admin-Rechte mit Licht, Helligkeit, freigegebenen Szenen und Pause der Automatik. Sie ist aus, bis ein Administrator sie unter Einstellungen → Bedienung im Haushalt freigibt. Einstellungen, Regeln und Freigaben bleiben Administratoren vorbehalten. 3D Captain ab 1.33.0 zeigt mit derselben Freigabe auch diesen Benutzern die Szenen.
- Neu: Das Licht wird auf Wunsch schon heller, bevor Shutter Captain einen Rollladen schließt. Einstellung je Zone unter Tageslicht → Erweiterte Tageslichtregelung. Ein leerer Raum bleibt dunkel, ein Rollladen wird nie bewegt.
- Captain Connect: keine neuen oder geänderten Felder. Gelesen wird das vorhandene `shutter.next_close`.

## 1.10.1 · Hausmodus klein auf der Übersicht, unveröffentlicht

- Der Hausmodus auf der Übersicht ist jetzt klein: Du siehst nur noch den Modus für das ganze Haus. Ein Tipp öffnet ein Fenster mit der Auswahl. Darunter steht, in welchem Modus Heizung, Licht und Rollläden sind, mit „Übernehmen“ und „So lassen“.
- Steht ein Captain anders als das Haus, zeigt das ein kleiner Hinweis neben dem Hausmodus.
- Captain Connect: keine neuen oder geänderten Felder. Die gemeinsame Anzeige ist in allen vier Plugins gleich.

## 1.10.0 · Hausmodus auf der Übersicht, unveröffentlicht

- Neu auf der Übersicht: der Hausmodus mit Auswahlmenü. Deine Wahl gilt für das ganze Haus, genau wie in 3D Captain.
- Daneben siehst du, in welchem Modus Heizung, Licht und Rollläden gerade sind und ob er zum Hausmodus passt. Ein Tipp öffnet den anderen Captain. Passt etwas nicht, kannst du gleich hier „Übernehmen“ oder „So lassen“ wählen.
- Die Anzeige braucht 3D Captain ab 1.32.0. Ohne 3D Captain erscheint sie nicht, Light Captain arbeitet wie bisher.
- Captain Connect: Die gemeinsamen Dateien sind in allen vier Plugins gleich. Alle vier gemeinsam aktualisieren.

## 1.9.1 · Hausmodus erst nachfragen, unveröffentlicht

- Hast du den Lichtmodus von Hand geändert und passt er nicht zum Hausmodus, bleibt er auch beim nächsten Hausmodus stehen. In 3D Captain wählst du „Übernehmen“ oder „So lassen“. Nacht, Filmabend und Reinigung passen zu jedem Modus, in dem jemand zu Hause ist.
- Captain Connect: Die gemeinsamen Dateien sind in allen vier Plugins gleich. Alle vier gemeinsam aktualisieren.

## 1.9.0 · Hausmodus übernehmen, unveröffentlicht

- Unter Einstellungen → Captain Connect kann Light Captain den Hausmodus aus 3D Captain übernehmen. Je Modus wählst du, welcher Lichtmodus gilt. Eigene Modi aus 3D Captain erscheinen ebenfalls. Das Übernehmen ist aus, bis du es einschaltest.
- Captain Connect: Freigegebene Zonen melden die Aktivität ihres Raums, zum Beispiel Lesen oder Fernsehen. Heating Captain kann sie in Regeln nutzen, Shutter Captain für seine Szene bei Wiedergabe.
- Der Hauszustand Schlafen kann aus Heating Captain kommen.
- Die Erklärung der Tageslichtregelung nennt die nächste geplante Fahrt des Rollladens, wenn Shutter Captain sie freigibt.

## 1.8.0 · Intelligentes Lichtmanagement, unveröffentlicht

- Neue zentrale Entscheidung mit zwölf einstellbaren Prioritäten. Sie gilt je Leuchte getrennt für Ein und Aus, Helligkeit und Farbe.
- Rückkehr zur Automatik nach Zeit, Betreten, Verlassen, Profilwechsel, Sonnenaufgang, Sonnenuntergang, von Hand oder beim nächsten Einschalten.
- Neuer Menüpunkt „Szenen & Profile“ mit Szenen, Lichtprofilen, Lichtbereichen und Farbpaletten.
- Elf Sonderfunktionen unter Automationen, jeweils mit Aus, Probelauf und Aktiv. Dazu Raumaktivitäten, Hausaktionen und 13 Vorlagen.
- Erweiterte Anwesenheit und Tageslichtregelung je Zone, mit Messung des Lichtanteils der Leuchten.
- Diagnose mit Hinweisen und Lösungsvorschlägen, Simulator und ausführlicher Erklärung je Leuchte. Laufzeit und berechneter Verbrauch je Leuchte.
- Acht Dienste und auf Wunsch Szenen in Home Assistant.
- Captain Connect: zusätzliche Methode get_lighting für Räume, Lichtbereiche und freigegebene Szenen. Alle bisherigen Felder und Methoden sind unverändert.
- Behoben: Meldungen einer Leuchte während ihrer eigenen Überblendung zählten als Bedienung von Hand und lösten eine Pause aus.

### Migrationshinweise

- Zonen, Regeln, Szenen, Gruppen, Leuchtenprofile, Raumbilder, Übersicht und Freigaben bleiben erhalten. Es ist keine Umstellung nötig.
- Die neuen Einstellungen liegen in einer eigenen Option. Solange sie leer ist, entscheidet Light Captain wie in 1.7.1. Einzige Ausnahme ist die oben genannte Korrektur bei Überblendungen.
- Zurück zu 1.7.1: alten Ordner und die Home-Assistant-Sicherung wiederherstellen. Nur die Dateien zurückzuspielen genügt ebenfalls, 1.7.1 lässt die neue Option unbeachtet. Danach gespeicherte Szenen und Profile sind dann nicht nutzbar.
- Alte Sicherungsdateien der Zonen bleiben lesbar.

## 1.7.1 · Hausmodus in Captain Connect

- Light Captain meldet den Hausmodus freigegebener Zonen über Captain Connect 3.1. Passt er nicht zum gewählten Hausmodus in 3D Captain, erscheint unter Abweichungen ein Hinweis. Umgestellt wird nichts.

## 1.7.0 · Große Raumkacheln und Einstellungen, unveröffentlicht

- Die Übersicht zeigt Räume als große Bildkacheln mit Lichtzustand, Automatik, Raumwerten und Helligkeit. Große Kacheln zeigen bis zu acht Werte und zusätzlich Szenen.
- Jede Raumkachel hat eine Größe: S, M, L oder XL. Bausteine wie Kennzahlen, Hinweise und Schnellzugriff lassen sich auf ein Drittel, die Hälfte, zwei Drittel oder die volle Breite stellen. Ab 13 Räumen beginnt die Übersicht mit kleinen Kacheln.
- „Räume belegt“ und „Räume beleuchtet“ nennen die Räume beim Namen.
- Neuer Menüpunkt Einstellungen mit Übersicht bearbeiten, Captain Connect, Einrichtungsassistent und Sicherung. Captain Connect steht nicht mehr im Hauptmenü.
- Vollbild ersetzt die Ansicht Wandtablet. Es blendet die Leisten von Home Assistant und Browser aus. Browser ohne Vollbildfunktion, etwa auf dem iPhone, zeigen den Knopf nicht.
- Bereits gespeicherte Ansichten der Übersicht bleiben gültig.

## 1.6.0 · Standardbilder für Räume, unveröffentlicht

- Jeder Raum zeigt von Anfang an ein passendes Bild. Light Captain bringt 14 Bilder mit: Wohnzimmer, Küche, Essbereich, Schlafzimmer, Kinderzimmer, Badezimmer, WC, Flur, Abstellraum, Arbeitszimmer, Waschküche, Garage, Garten und ein neutrales Bild.
- Die Auswahl richtet sich nach dem Namen des Bereichs, seinen Aliasnamen und seinem Symbol. Ein Bereichsbild aus Home Assistant und ein eigenes Foto haben Vorrang.
- Das Bild lässt sich im Raum, beim Bearbeiten der Übersicht, unter Zonen → Fotos und im Einrichtungsassistenten ändern. Zur Wahl stehen die Standardbilder, ein eigenes Foto oder kein Bild. Im Assistenten gilt ein geändertes Bild sofort, alles andere erst nach dem letzten Schritt.
- Die Bilder liegen in der Integration und werden ohne Internet geladen. Vorhandene Fotos und die Einstellung „Ohne Bild“ bleiben erhalten.

## 1.5.0 · Einrichtungsassistent, unveröffentlicht

- Beim ersten Öffnen führt ein Assistent in vier Schritten durch die Einrichtung: Räume wählen, Verhalten festlegen, Komfort auswählen, prüfen und starten. Er schlägt Leuchten, Bewegungsmelder und Helligkeitssensoren aus den Bereichen von Home Assistant vor und erklärt jeden Schritt in einfachen Worten.
- Je Raum stehen „Bei Bewegung“, „Abends“ und „Nur von Hand“ zur Wahl. Vier Raumarten bringen passende Werte für Helligkeit und Leuchtdauer mit. Auf Wunsch entstehen die Szenen Hell, Entspannen und Nacht.
- Vor dem Start sucht der Assistent nach eingeschalteten Automationen, die dieselben Leuchten schalten. Der Raum wartet, solange eine angehakte Automation eingeschaltet ist.
- Ein Probelauf schaltet nichts. Die Übersicht bietet danach an, die Automatik für diese Räume einzuschalten.
- Der Assistent lässt sich unter „Zonen“ und in Räumen ohne Zone erneut öffnen. Vorhandene Zonen bleiben unverändert. Die Freigabe für Captain Connect ist ausgeschaltet, bis sie jemand anhakt.
- Bereichsvorschläge übergehen jetzt auch Entitäten, die in Home Assistant verborgen sind.

## 1.4.0 · Captain Connect 3.1, unveröffentlicht

- Alle Captains verwenden ein gemeinsames Datenformat. Die bisherige Schnittstelle 3.0 bleibt daneben verfügbar.
- Neuer Abschnitt Captain Connect → Abweichungen. Er zeigt, wenn Raum, Etage, Fensterausrichtung, Thermostat, Fensterkontakt, Urlaub oder Raumtemperatur in einem anderen Plugin anders hinterlegt sind. „Ist so gewollt“ bestätigt einen Unterschied für alle Plugins.
- Bei einem Unterschied am zugeordneten Rollladen pausieren nur die Tageslichtanfrage und die Luxgrenze bei Beschattung. Die Lichtsteuerung läuft weiter.
- Die Zonenfreigabe umfasst jetzt auch die Raumzuordnung der Leuchten und des Rollladens, den Urlaubsstatus des Hausmodus und bei laufender Automatik den Tageslichtwunsch. Neue Installationen teilen weiterhin nichts.

## 1.3.0 · Lokaler Entwicklungsstand, unveröffentlicht

- Die Übersicht zeigt die Räume aus Home Assistant statt aller Zonen. Jede Leuchte erscheint einmal, auch wenn sie zusätzlich in einer Gruppe steckt. Pro Raum gibt es Schalter, Helligkeit, Belegung und Lux. Ein Raum öffnet seine Leuchten, Szenen und Zonen.
- „Bearbeiten“ auf der Übersicht blendet Räume, Kennzahlen und Bausteine ein oder aus und ändert ihre Reihenfolge. Die Ansicht liegt in Home Assistant und gilt auf allen Geräten. Eine frühere Auswahl im Browser gilt weiter, bis eine Ansicht gespeichert wird.
- Die ganze Raumkachel öffnet den Raum. Dort lassen sich Leuchten einzeln oder gemeinsam auswählen und in Helligkeit, Farbe und Weißton ändern. Dazu gibt es einen Farbkreis, Farbfelder, eine genaue Farbwahl und vier Weißtöne. Effekte und Übergang stehen darunter.
- Der Raum zeigt eigene Lichtszenen, Szenen aus Home Assistant und auf Wunsch weitere. „Neue Szene aus aktuellem Licht“ übernimmt die momentanen Einstellungen der Leuchten.
- Der Raum zeigt Werte wie Temperatur, Luftfeuchte, Fenster, Heizung und Rollladen aus Captain Connect. Ohne andere Captains dienen die Bereichssensoren aus Home Assistant.
- „Raum bearbeiten“ legt fest, welche Leuchten, Szenen und Raumwerte ein Raum zeigt.
- Die Zonen haben eine eigene Seite. Suche, Filter, Fotoansichten und die Einrichtung sind dorthin umgezogen.
- Farben, Seitenleiste, Karten, Kennzahlen und Schaltflächen folgen Heating und Shutter Captain. Der Umschalter für Hell, Dunkel und Standard ist derselbe. Auf dem Smartphone öffnet die Menütaste die Seitenleiste von Home Assistant.
- Die Raumkarte erscheint nur mit geladenem 3D Captain. „Alle an“ und „Alle aus“ wirken auf die angezeigten Räume.

## 1.2.2 · Lokaler Praxistest, unveröffentlicht

- Die Diagnose liest die Basiswerte von Heating Captain auch bei erweiterter Wärmeauswertung. Sie erkennt einen gemeldeten Heizbetrieb ohne Maßeinheit und berechnete Raumflächen aus 3D Captain. Bei ausgeschalteten Leuchten entfallen leere Helligkeits- und Farbtemperaturwerte in der gruppierten Schnittstelle.

## 1.2.1 · Lokaler Praxistest, unveröffentlicht

- Die Connect-Diagnose versteht die getrennten Messwerte für Zustand und Position aus Shutter Captain 4.6.1. Die Berechtigungen bleiben bei einer neuen Installation ausgeschaltet.

## 1.2.0 · Lokaler Praxistest, unveröffentlicht

- Szenen, eigene HA-Ereignisse und ausgewählte Captain-Connect-Meldungen können eine Regel auslösen. Die interaktive Zeitachse prüft Verzögerung, Wirkdauer und bis zu zwölf Durchläufe.
- Regeln können weitere Zonen einbeziehen. Der Entwurfstest zeigt dort Freigaben, Hindernisse und konkurrierende Regeln. Eine Zeitplanzone kann ausdrücklich auf verknüpfte Startregeln warten.

- Unter Automationen öffnet sich je Zone ein grafischer Regel-Builder mit vier Schritten. Regeln lassen sich verschachteln, mit Ausnahmen versehen, kopieren, deaktivieren, sortieren und aus fünf Vorlagen erstellen.
- Der Entwurfstest erklärt pro Regel den aktuellen Status und zeigt konkurrierende Wochenfenster. Eigene Testwerte wirken ausschließlich in der Vorschau. Ältere flache Regeln bleiben lesbar.

- Virtuelle HA-Leuchten lassen sich mit vier Funktionsprofilen anlegen und nach einer Verwendungsprüfung entfernen. Für echte Schaltsteckdosen führt das Panel zur HA-Helferverwaltung.
- Testleuchten bleiben bei der automatischen Bereichsauswahl abgewählt. Zonen mit erkannten virtuellen Leuchten sind von Connect-Raumdaten und modellierten Verbrauchsschätzungen ausgeschlossen.

- Lokale Leuchtenprofile ergänzen Anzeigenamen, Symbole, Favoriten und optionale Leistungswerte. Die Energieansicht unterscheidet vollständige Schätzungen von fehlenden Angaben.
- Unterstützte Geräteeffekte stehen in der Direktbedienung, in Lichtszenen und in Szenenfolgen zur Verfügung.
- Die private Sicherung unterstützt eine getrennte Übernahme von Profilen und Gruppen. Ein Fehler beim Zugriff auf das bereits ersetzte Importformular wurde behoben.

- Eigene Lichtgruppen können mehrere Räume umfassen. Sie unterstützen Favoriten, Ein, Aus und Dimmen. Das Panel warnt vor betroffenen Szenenfolgen und prüft vor der Ausführung die aktuelle Auswahl.

- Heimkehr und Orientierungslicht lassen sich je Zone mit eigenen Auslösern, Zeitfenstern, Helligkeiten und Laufzeiten konfigurieren. Der Regeltest kann beide Auslöser annehmen. Bestehende Zonen erhalten leere Auswahllisten.
- Für einzelne Personen und Heimkehrmelder können eigene Helligkeiten und Laufzeiten gewählt und im Entwurf geprüft werden.
- Das Panel ergänzt eine durchsuchbare Mehrfachauswahl, Restzeit und eine getrennte Auskunft über Gebäudeanwesenheit, Bewegung, Kontakte und Belegung. Als wiederhergestellt markierte Präsenzwerte gelten bis zur Bestätigung als unbekannt.

- Optionales Zusatzlicht pro Zone mit Paniktaste, Rauchmelder und Alarmanlage. Vorschau, ausdrückliche Schaltfreigabe, Vorrang vor Szenen und Automatik sowie getrennte Rückmeldungen zu Quellen und Geräten.
- Der Dauerlicht-Hinweis nennt Leuchten mit langer Einschaltdauer auf der Raumkarte und in der Diagnose. Die Schwelle ist je Zone einstellbar.

- Tageslicht erhält eine Kalibrierhilfe, einen optionalen Medianfilter und einen lokalen Stundenverlauf mit sichtbaren Messlücken.

### Regelprioritäten, Szenenfolgen und Verbrauch

- Regeln können ausschließlich Helligkeit oder Farbtemperatur vorgeben. Die Auswertung nennt unterdrückte Vorgaben und begrenzt Folgekommandos auf geänderte Geräteattribute.
- Lokale Szenenfolgen unterstützen zeitlich versetzte Lichtszenen, Wiederholungen, Vorschau, Pause, Fortsetzung und Abbruch. Sie starten ausschließlich nach Bedienung und Bestätigung im Panel.
- Der Kurveneditor bietet zusätzliche Stützpunkte, aktuelle Profilwerte und Zeitmarker. Das Fragezeichen an einer Leuchte öffnet ihre Zustands- und Entscheidungsauskunft.
- Die Tagesübersicht kennzeichnet Teilsummen und ausgelassene Quellen. Die Analyse zeigt bei ausreichender Datenabdeckung eine Wochenprognose.

### Obsidian Gold

- Farbmodi, einklappbare Navigation, Wandtablet, konfigurierbare Widgets sowie Foto-, Kompakt- und Listenansicht.
- HA-Bereichsbilder und individuelle Fotos mit Vorschau, Ausschnitt, Abdunkelung, Wechsel, Ausblenden und bestätigter Dateilöschung. Private Sicherungen können die Zuordnungen übernehmen.
- Zonenschalter und Dimmer, unterstützte Farb- und Kelvinsteuerung, Szenenvorlagen, Entscheidungsauskunft und dauerhaft gespeicherte ausdrückliche Pausen.
- UND-Präsenz, Luxkalibrierung, Prioritäten für Helligkeit, Tages- und Wochenendkurven sowie anonymer Diagnosebericht.
- Gruppierte Connect-Werte und RGB für die Suite. Die bisherige flache Liste bleibt erhalten.

Captain Connect 3.0 ergänzt einen optionalen Leseadapter, Änderungsereignisse und Partnerdiagnose. Die Freigabe erfolgt getrennt je Zone. Die bestehende Schnittstelle bleibt erhalten.
