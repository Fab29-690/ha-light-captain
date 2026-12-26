# Light Captain 1.9.0

Light Captain steuert die Leuchten in Home Assistant nach Anwesenheit, Tageslicht und Uhrzeit. Alles richtest du in einem eigenen Panel in der Seitenleiste ein.

[English](README.md)

https://github.com/user-attachments/assets/0e9e466d-5150-4b3b-8e9b-082bc87c506c

[Vorstellungsvideo, 1:50 Minuten, 9 MB](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/videos/Light-Captain-Deutsch.mp4). Stimme computergeneriert, das gezeigte Zuhause ist erfunden.

| Deutsch | English |
|---|---|
| [![Übersicht](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview.png) | [![Overview](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/overview-en.png) |
| [![Ein Raum](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room.png) | [![A room](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/room-en.png) |
| [![Lichtprofile](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles.png) | [![Light profiles](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/profiles-en.png) |

[Anleitung](docs/USER_GUIDE.md) · [Raumbilder](ROOM_IMAGE_MANAGEMENT.md) · [Schnittstellen](docs/API.md) · [Captain Connect](CAPTAIN_CONNECT.md) · [Architektur](ARCHITECTURE.md) · [Funktionsmatrix](FEATURE_MATRIX.md) · [Tests](TESTING.md) · [Änderungen](CHANGELOG.md)

## Intelligentes Lichtmanagement

Alle Lichtquellen melden Wünsche an eine gemeinsame Stelle: Zonen, Regeln, Szenen, Lichtprofile, Sonderfunktionen und die Bedienung von Hand. Einstellbare Prioritäten entscheiden je Leuchte getrennt über Ein und Aus, Helligkeit und Farbe.

- **Lichtprofile** mit Kurven über den Tag, Punkten an Sonnenauf- und -untergang, Zuordnung zu Haus, Raum, Lichtbereich oder Leuchte.
- **Szenen** für Raum oder Haus mit Abläufen, eigener Überblendung je Leuchte, Farbpaletten und Rückkehr zum vorherigen Licht. Auf Wunsch als Szene in Home Assistant.
- **Schalter je Raum** auf der Übersicht: Bewegungsautomatik aus und wieder ein.
- **Tageslicht und Anwesenheit** mit mehreren gewichteten Sensoren, gemessenem Anteil der Leuchten, wachsendem Nachlauf und Türkontakt.
- **Sonderfunktionen**: Aufwachlicht, Einschlaflicht, mitlaufendes Licht, Urlaubslicht, Nachtweg, Gästemodus, Reinigungslicht, Fernsehlicht, Alarmlicht, Lichtsignal, Energiesparen. Einschlaflicht und Reinigungslicht startest du von Hand oder mit einem Auslöser, zum Beispiel einem Schalter oder Taster.
- **Diagnose** mit Hinweisen, Simulator und einer Erklärung zu jeder Leuchte.
- **Vorlagen**, Raumaktivitäten, Hausaktionen, Laufzeit je Leuchte und Dienste für eigene Automationen.

Funktionen starten ausgeschaltet oder im Probelauf. Das Alarmlicht ersetzt keine zertifizierte Alarm-, Notbeleuchtungs- oder Brandschutzanlage.

Light Captain steuert Home-Assistant-Leuchten in frei definierbaren Zonen. Das lokale Panel bündelt Lichtszenen, Präsenzsteuerung, Sonnenstand und Verbrauch. Captain Connect verknüpft freigegebene Räume mit 3D Captain, Heating Captain und Shutter Captain.

Das Panel gibt es auf Deutsch und Englisch. Oben rechts lässt sich die Sprache umschalten.

## Umstieg von alten Automationen

| Deutsch | English |
|---|---|
| [![Eine Zone auf Light Captain umstellen](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move.png) | [![Moving a zone to Light Captain](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move-en.png)](https://raw.githubusercontent.com/Fab29-690/ha-light-captain/main/docs/images/move-en.png) |

- Unter **Automationen** und in jeder Zone steht **Auf Light Captain umstellen**. Vorher siehst du, welche Automationen dieselben Leuchten schalten, was sie sonst noch tun und welche Zonen daran hängen. Zu jeder Zone steht dort, was sie bisher schaltet und warum sie vorgeschlagen wird, und wie Light Captain sie danach schaltet. Geht ein Licht dadurch neu auch von selbst an, ist das hervorgehoben. Erst der letzte Knopf schaltet etwas.
- **Zurück zur alten Automation** schaltet nur die Automationen wieder ein, die für den Umstieg ausgeschaltet wurden. Zonen mit einer gemeinsamen Automation gehen gemeinsam zurück.
- Schaltet jemand die alte Automation wieder ein, wartet Light Captain, statt dagegen zu arbeiten.
- Node-RED, Skripte und Regeln in der Hue Bridge oder in Hersteller-Apps erkennt die Suche nicht.
- Eine Leuchte, die beim Ausschalten nicht erreichbar ist, geht aus, sobald sie wieder da ist und der Raum noch leer ist. Das gilt auch über einen Neustart von Home Assistant hinweg.
- Nach einem Neustart von Home Assistant erkennt Light Captain das Licht wieder, das es selbst eingeschaltet hat, und schaltet es wie gewohnt aus. Das gilt nur, wenn die Leuchte genau so leuchtet wie vorher und Home Assistant höchstens 30 Minuten weg war. Wurde eine Leuchte der Zone inzwischen verändert oder ausgeschaltet, bleiben alle Leuchten der Zone, wie sie sind. Wer während des Neustarts eine Leuchte aus- und mit gleicher Helligkeit wieder einschaltet, ist nicht zu erkennen.

## Schalter, Status und Bedienung im Haushalt

- Jede Zone ist in Home Assistant ein eigenes Gerät mit dem Sensor **Lichtstatus** und, sobald Automatik oder Probelauf eingerichtet ist, dem Schalter **Automatik**. Ein neuer Zonenname ändert das Gerät, die Entitäten bleiben. Für Sprachassistenten beide in Home Assistant freigeben.
- Unter **Einstellungen → Bedienung im Haushalt** entscheidest du, ob Benutzer ohne Admin-Rechte das Licht bedienen dürfen. Sie sehen die Übersicht und die Räume so, wie du sie eingerichtet hast, oder eine einfache Seite mit einer Karte je Zone. Die Analyse mit Verbrauch und Kosten ist wählbar und anfangs aus. Einstellungen, Zonen, Regeln und das Bearbeiten bleiben Administratoren vorbehalten, und Home Assistant prüft das bei jedem Befehl. Rechte einzelner Benutzer auf einzelne Leuchten gelten auch dort. Szenen, die zusätzlich Rollladen, Heizung oder Effekte schalten, bleiben im Admin-Panel. Dieselbe Freigabe gilt für die Aktionen wie `light_captain.activate_scene`, wenn ein Benutzer ohne Admin-Rechte sie aufruft. Automationen laufen immer.
- **Vor dem Rollladen heller werden:** in der Zone den Rollladen zuordnen und unter Tageslicht → Erweiterte Tageslichtregelung die Minuten eintragen. In Shutter Captain beim Rollladen „Status, Fensterkontakt, Sperren und Zeitprofil teilen“ freigeben. Ohne diese Freigabe kennt Light Captain keine geplanten Fahrten.

## Übersicht anpassen

Die Übersicht zeigt alle Räume aus Home Assistant, in denen es Leuchten gibt. Der Raum einer Leuchte ist ihr Bereich in Home Assistant oder der lokale Bereich ihrer Zone. Ein Tipp auf den Namen öffnet den Raum mit Leuchten, Szenen und Zonen.

1. Unter **Einstellungen** „Übersicht bearbeiten“ wählen. Mit dem Auge einen Raum ein- oder ausblenden.
2. Mit S, M, L oder XL die Größe eines Raums wählen, oben auch für alle Räume zugleich. Große Kacheln zeigen mehr Raumwerte und dazu Szenen. Bausteine lassen sich auf ein Drittel, die Hälfte, zwei Drittel oder die volle Breite stellen.
3. Räume und Bausteine am Griff ziehen oder mit den Pfeilen verschieben. Kennzahlen antippen, um sie zu wählen. Hinweise, Schnellzugriff und Lieblingsleuchten lassen sich als Baustein hinzufügen.
4. „Speichern“ übernimmt die Ansicht für alle Geräte. „Verwerfen“ behält den alten Stand. „Zurücksetzen“ zeigt wieder alle Räume.

Auf jeder Raumkachel steht, wie oft die Automatik das Licht heute eingeschaltet hat oder welche Regel sie sperrt. Hält eine Regel das Licht länger als zwölf Stunden und bei mindestens fünf Besuchen aus, erscheint darüber ein Hinweis. „Ist Absicht“ blendet ihn aus, unter **Einstellungen → Hinweise wieder zeigen** kommt er zurück.

Ausblenden ändert nur die Anzeige. Automatik und Zonen laufen weiter. Neue Räume erscheinen am Ende. Leuchten ohne Raum stehen als Hinweis unter den Räumen.

## Licht je Hausmodus

Unter **Einstellungen → Hausmodi** legst du fest, was Filmabend, Nacht, Gäste, Homeoffice und Reinigung mit dem Licht machen. Der gleiche Weg steht unter Captain Connect beim Hausmodus.

1. Oben den Modus wählen. „Alle Räume“ gilt überall, wo du nichts Eigenes festlegst. Ohne Auswahl bleiben die eingebauten Werte, zum Beispiel 15 % und 2400 K bei Filmabend.
2. Einen Raum antippen und wählen: wie alle Räume, eigene Helligkeit und Lichtfarbe für alle oder einzelne Lampen, eine Szene aus Light Captain oder Home Assistant, oder das Licht bleibt aus.
3. Der Modus schaltet leere Räume nicht ein. Das Licht geht wie gewohnt an, sobald jemand hereinkommt. „Sofort einstellen“ ändert den Raum gleich beim Wechsel, wenn dort jemand ist. Das wirkt auch, wenn eine Regel das Einschalten bei Bewegung gerade verhindert, und in Räumen ohne Automatik.

Eigene Werte eines Raumes gehen festen Helligkeiten aus Regeln vor, die Werte für alle Räume nicht. Eine Szene aus Home Assistant stellt den ganzen Raum. Sie startet nicht, wenn dort schon Licht brennt, das jemand selbst eingeschaltet hat. Leuchten, die nur die Szene eingeschaltet hat, gehen mit dem Raum wieder aus. Fehlt die Szene oder ist sie nicht erreichbar, gelten die Werte für alle Räume.

Normal nutzt die Werte jeder Zone. Abwesend und Urlaub schalten aus, Manuell pausiert die Automatik.

## Eigene Schnellzugriffe

Unter **Einstellungen → Schnellzugriff** oder mit „Bearbeiten“ im Baustein auf der Übersicht legst du fest, welche Knöpfe dort stehen und was sie bewirken.

1. „Schnellzugriff hinzufügen“ legt einen Knopf mit Name und Symbol an. Er schaltet Leuchten oder Räume, startet eine Szene oder Sonderfunktion, ändert einen Hauszustand oder löst ein Skript, eine Szene oder einen Schalter aus Home Assistant aus.
2. Die Pfeile ändern die Reihenfolge, das Auge blendet einen Knopf aus. Das gilt auch für die vorhandenen Knöpfe. „Anpassen“ macht aus „Angezeigte Räume an“ oder „aus“ einen eigenen Knopf.
3. Benutzer ohne Admin-Rechte sehen einen eigenen Knopf nur, wenn du ihn dafür freigibst und sie alles bedienen dürfen, was er schaltet.

Eigene Knöpfe wirken sofort, ohne Rückfrage. Die Leuchten gelten dabei als von Hand bedient.

## Räume bedienen und anpassen

Ein Tipp auf eine Raumkachel öffnet den Raum.

1. Leuchten antippen. Helligkeit und Farbe gelten dann für diese Auswahl. „Ganzer Raum“ hebt sie auf und ändert die eingeschalteten Leuchten. Ist alles aus, reagieren alle geeigneten Leuchten.
2. Unter „Farbe“ den Farbkreis, ein Farbfeld oder die genaue Farbe verwenden, unter „Weißton“ den Regler oder einen der vier Töne. Das Panel bietet nur an, was die Leuchten laut Home Assistant können.
3. Eine Szene mit einem Tipp starten. Der Stift bearbeitet eigene Lichtszenen. „Neue Szene aus aktuellem Licht“ füllt eine neue Szene mit den momentanen Einstellungen und braucht eine Zone im Raum.
4. „Raum bearbeiten“ wählen, um Leuchten, Szenen und Raumwerte ein- oder auszublenden oder eine weitere Szene aufzunehmen. Mit „Speichern“ gilt die Ansicht auf allen Geräten.

Ausgeblendete Leuchten lässt auch der Raumschalter aus. Zonen, Automatik und die Seite „Alle Leuchten“ bleiben unverändert.

Temperatur, Luftfeuchte, Sollwert, Heizung, Fenster und Rollladen kommen aus Captain Connect, sofern Heating, Shutter oder 3D Captain sie freigeben. Fehlen sie, verwendet der Raum den Temperatur- und Feuchtesensor, der dem Bereich in Home Assistant zugeordnet ist. Präsenz, Lichtmessung und Lichtleistung stammen aus den eigenen Zonen. Die Übersicht zeigt je nach Kachelgröße die ersten drei bis acht sichtbaren Werte.

## Eine Leuchte hinzufügen

Unter „Alle Leuchten“ → „Leuchte hinzufügen“ stehen zwei Wege zur Verfügung.

- **Lampe an einem Schalter oder einer Steckdose** – Den Schalter anhand von Name, Bereich und Entitäts-ID nachschlagen. „HA-Helfer öffnen“ führt zur lokalen Verwaltung. Dort den Helfer [Gerätetyp eines Schalters ändern](https://www.home-assistant.io/integrations/switch_as_x/) anlegen, den passenden Schalter und „Licht“ auswählen. Vorher prüfen, ob Automationen den ursprünglichen Schalter verwenden. Den Dialog anschließend schließen und die neue Leuchte unter „Geräte“ aufrufen. Light Captain schaltet beim Nachschlagen kein Gerät und legt keinen Helfer an.
- **Virtuelle Leuchte ohne Hardware** – Einen Namen eingeben, Ein/Aus, Dimmen, Weißtemperatur oder RGB auswählen und das Anlegen in HA bestätigen. Die Leuchte ist in HA auch für andere Automationen sichtbar. Sie startet nach jedem Neuladen ausgeschaltet. Für einen Test eine eigene Zone verwenden, deren Aktionen keine realen Geräte ansprechen.

Virtuelle Leuchten sind in der Geräteliste und in der Auswahl gekennzeichnet. Bei Bereichsvorschlägen bleiben sie abgewählt. Zonen mit solchen Leuchten erhalten weder eine modellierte Verbrauchsschätzung noch eine Connect-Freigabe. Bereits zugeordnete Messgeräte messen weiterhin ihren tatsächlichen Stromkreis. Direkte Aktionen auf andere Geräte in derselben Zone oder Gruppe bleiben wirksam.

Zum Entfernen im selben Dialog die virtuelle Leuchte auswählen und die Entitäts-ID prüfen. Zuerst Referenzen in Zonen, Gruppen und Profilen lösen und externe Automationen prüfen. Erst nach Bestätigung wird der Eintrag in HA entfernt. Die private JSON-Sicherung kann Verweise auf virtuelle Leuchten enthalten. Sie erzeugt beim Import keine neuen HA-Entitäten.

## Leuchtenprofile und Favoriten

1. Unter „Alle Leuchten“ → „Geräte“ auf das Symbol links neben einer Leuchte tippen. Das Profil zeigt den ursprünglichen Namen und die Entitäts-ID.
2. Nach Wunsch einen Anzeigenamen, ein Symbol oder „Favorit“ wählen und das Profil speichern. Favoriten stehen am Anfang der Liste und haben eine eigene Ansicht. Der Name in Home Assistant bleibt erhalten.
3. Optional „Eigene Leistungswerte verwenden“ aktivieren. Nennleistung und Standby in Watt eintragen. Standby darf die Nennleistung nicht überschreiten. Ohne Einzelwerte gilt die Vorgabe der Zone. Die Energieansicht meldet fehlende Werte. Zugeordnete Messgeräte haben Vorrang.

Ein Profil lässt sich auch bei einer fehlenden Leuchte nach Bestätigung zurücksetzen. Profiländerungen schalten kein Licht. Die private JSON-Sicherung enthält Leuchtenprofile und Lichtgruppen. Beim Import kann man beide getrennt übernehmen oder überspringen. Ältere Sicherungen ohne diese Abschnitte behalten die vorhandenen Einträge bei.

## Effekte

Bei unterstützten Leuchten „Farbe und Effekte“ öffnen, einen angebotenen Effekt auswählen und „Effekt anwenden“ drücken. Das kann die Leuchte einschalten. In einer Lichtszene lässt sich ein Effekt als Farbmodus wählen. Die Vorschau zeigt ihn auch vor dem Start einer Szenenfolge. Fällt die Unterstützung später weg, kann eine laufende Folge abbrechen. Bereits ausgeführte Schritte bleiben wirksam.

## Lichtgruppen

Unter „Alle Leuchten“ → „Lichtgruppen“ lassen sich Leuchten aus verschiedenen Räumen zusammenstellen. Die Suche findet Namen, Entitäten und Bereiche. Favoriten erscheinen zuerst. Speichern und Entfernen verändern nur die lokale Gruppendefinition.

Vor dem Schalten zeigt das Panel die Zahl der erreichbaren Ziele, der betroffenen Zonen und der endenden Szenenfolgen. Eine bestätigte Bedienung ist auch in einer simulierten Zone eine echte manuelle Aktion. Sie pausiert die betroffene Zonenautomatik. Das Dimmen betrifft ausschließlich dafür geeignete Leuchten. Bekannte Mitglieder verschachtelter HA-Gruppen werden einmal angesprochen. Geräte ohne offengelegte Mitgliedschaft können nicht sicher auf Überschneidungen geprüft werden.

## Heimkehr und Orientierungslicht

1. In „Zone bearbeiten“ unter „Automatik“ den Abschnitt „Heimkehr und Orientierungslicht“ öffnen. Beide Auswahllisten sind anfangs leer.
2. Für Heimkehr Personen, Tracker oder Anwesenheitsmelder auswählen. „Nur wenn zuvor alle abwesend waren“ schränkt den Start auf die erste Rückkehr ein. Unter „Eigene Heimkehrprofile“ lassen sich Helligkeit und Dauer für einzelne Quellen ändern. Der Regeltest bietet die ausgewählten Quellen zum Vergleich mit den Zonenwerten an.
3. Für Orientierungslicht einen Bewegungsmelder, Kontakt oder Helfer auswählen. Ein neuer Wechsel von aus zu an verlängert die Beleuchtung. Helligkeit, Leuchtdauer und Zeitfenster sind für beide Funktionen getrennt einstellbar. Gleiche Anfangs- und Endzeiten gelten ganztägig.
4. Im „Regeltest“ einen Auslöser und eine Uhrzeit annehmen. „Entwurf prüfen“ sendet keine Lichtbefehle. Für den Test mit echten Eingangssignalen die Simulation auswählen. Erst die aktivierte Automatik erlaubt die selbstständige Schaltung.

Die Zone braucht dafür keinen dauerhaften Raumpräsenzsensor. Ein separat eingerichteter Sensor kann die Beleuchtung bei Belegung übernehmen. Das reine Zeitprogramm ist mit diesen Auslösern nicht kombinierbar. Der Bereich „Warum?“ zeigt die gemeldeten Signale und den letzten Entscheidungsgrund. Weitere Hinweise stehen in [AUTOMATION_ENGINE.md](AUTOMATION_ENGINE.md).

## Zusatzlicht und Dauerlicht-Hinweis

Unter „Zone bearbeiten“ → „Automatik“ → „Zusatzlicht“ lassen sich Paniktaste, Rauchmelder und Alarmanlage einzeln auswählen. Die Funktion ist anfangs ausgeschaltet. „Nur Vorschau“ zeigt Meldungen und ermöglicht einen Test der Paniktaste. Andere bereits aktive Automationen laufen dabei weiter.

„Leuchten schalten“ erfordert eine Bestätigung. Auch ein bereits aktiver Auslöser kann sofort Licht einschalten. Das Zusatzlicht gilt auch bei pausierter oder ausgeschalteter Präsenzautomatik. Blockierende Automationen haben weiterhin Vorrang. Beim Aufheben der Panik bleiben andere Meldungen wirksam. Nach Ende aller Meldungen bleiben die Leuchten in ihrem Zustand. Das Zusatzlicht ergänzt das Smart Home und ersetzt keine zertifizierte Sicherheitsanlage.

„Hinweis nach Minuten Dauerlicht“ zeigt auf der Raumkarte und in der Diagnose, welche Leuchten laut Home Assistant durchgehend eingeschaltet sind. Der Wert 0 deaktiviert die Anzeige. Der Hinweis schaltet nichts.

## Lichtmanagement im Detail

Das Menü hat drei Einträge: **Übersicht**, **Verlauf** und **Einstellungen**. Zonen, Automationen, Szenen & Profile, Alle Leuchten, Raumkarte, Analyse, Diagnose, Captain Connect und die Sicherung stehen unter Einstellungen. Zonen ohne Automatik blendet die Liste aus, bis du sie anzeigen lässt oder danach suchst. „Vollbild“ blendet die Leisten von Home Assistant und Browser aus, sofern der Browser das unterstützt. Auf kleinen Bildschirmen wird die Navigation horizontal. Die Darstellung Hell, Dunkel oder Standard wird im selben Browser mit Heating und Shutter Captain geteilt. Bei Standard übernimmt Light Captain das Home-Assistant-Design.

| Aufgabe | Einrichtung und Verhalten |
|---|---|
| Adaptives Licht | Tagesprofil und Sonnenanpassung je Zone aktivieren. Warm- und Kaltgrenze begrenzen die automatisch gewählte Lichtfarbe innerhalb der Gerätefähigkeiten. |
| Konstantlicht | Luxsensor, Zielwert, Toleranz, Dimmgrenze, Schrittweite und Mindestabstand der Korrekturen wählen. Das Tagesprofil passt den Weißton weiter an. |
| Konflikte | Manuelle Bedienung und Szenen pausieren die Automatik. Aktive oder unbekannte Alt-Automationen blockieren die echte Übernahme. „Start sperren“ und „Eigenes Licht ausschalten“ haben unterschiedliche Auswirkungen auf bereits laufendes Licht. |
| Regelbau | Tages- und Wochenfenster, Prioritäten, UND/ODER-Bedingungen und Lichtwerte festlegen. „Entwurf prüfen“ zeigt die Entscheidung für eine Uhrzeit mit aktuellen Sensorwerten ohne Schreib- oder Schaltvorgang. |
| Grundriss | Räume lokal nach Home-Assistant-Bereich bedienen. Mit 3D Captain erscheinen freigegebene Zonen auf dem Grundriss mit Lux-, Präsenz- und Leistungsebene. |
| Energie | Ein Tagesziel in Wh dient als Hinweis. Verwendet wird zuerst die verfügbare Zählerdifferenz, sonst die Schätzung aus Leistungsmessungen oder das Modell. Die Anzeige löst keine Abschaltung aus. |
| Captain Connect | Unterstützte Hausmodi, freigegebene Szenen und optionale Heizungs- und Rollladenaktionen verbinden. Die Integrationen sind einzeln nutzbar. |

Die Suche berücksichtigt Zonen, Gerätebezeichnungen, Entitätskennungen und Bereiche. Etagenfilter erscheinen bei vorhandener Zuordnung. Die Übersicht zeigt zuerst 24 Räume, „Zonen“ zwölf Zonen und „Alle Leuchten“ 36 Einträge pro Seite. Die Kennzahlen der Übersicht beziehen sich auf das Gesamtsystem und zählen Gruppen über ihre Mitglieder. „Alle Leuchten“ führt auch die Gruppen als eigene Einträge.

Bei gemeinsamer Konfiguration erkennen aktuelle Panels konkurrierende Änderungen. Vor dem erneuten Bearbeiten den jüngsten Stand laden. Der WebSocket-Befehl light_captain/get unterstützt reduzierte Ansichten. Ohne Ansichtsparameter bleibt die vollständige Ausgabe erhalten.

## Zeitprogramme und Betriebsdiagnose

Für rein zeitgesteuerte Zonen die Präsenzfelder leer lassen, „Nur nach Zeitplan und Regeln steuern“ auswählen und eine zeit- oder bedingungsabhängige Profil- oder Lichtwertregel anlegen. Ohne passende Startregel endet die eigene Beleuchtung nach dem Nachlauf. Nur explizit freigegebene Automatik schaltet Geräte. Die Vorschau simuliert einen neuen Start, ohne laufende Pausen zu übernehmen. Sonnenstand, Messwerte und Geräte werden nicht in die Zukunft extrapoliert.

Die Diagnose zählt pro Zone beobachtete Ausfälle in sieben Kalendertagen. Eine Zone ist betroffen, sobald mindestens eine Leuchte keinen nutzbaren Zustand meldet. Bei fehlenden Messungen über 30 Sekunden und Neustarts wird keine Verfügbarkeit angenommen. Optional einen zur Zone passenden Signalstärkesensor und die Gerätelaufzeit zuordnen. Der letzte Ausfall zeigt gegebenenfalls den letzten innerhalb von 30 Sekunden beobachteten Signalwert. Dieser Wert allein belegt keine Ursache.

Die Tests test_building.py und scale.test.cjs prüfen synthetische Daten mit 500 Leuchten. Für eine reale Abnahme sind unter anderem die Latenzen der angeschlossenen Geräte, Ausfälle, die tatsächlichen Lichtverhältnisse und das Verhalten bei gleichzeitigen Befehlen vor Ort zu prüfen.

## Start in einem neuen Haushalt

Light Captain benötigt keine weiteren Captains. Nach der Einrichtung ist die Zonenliste leer. Ein einzelnes Licht mit Ein/Aus-Funktion genügt. Sensoren, Strommessung, Farbsteuerung, ein Hausmodus und die Verknüpfungen zu anderen Integrationen sind optional. Das Panel ist für Administratoren vorgesehen.

Beim ersten Öffnen startet der **Einrichtungsassistent**. Er lässt sich später unter **Einstellungen** wieder öffnen und ergänzt dann nur Räume mit freien Leuchten.

1. **Räume:** Räume auswählen. Leuchten und Sensoren stammen aus den Bereichen in Home Assistant. Nicht erreichbare Leuchten bleiben ausgelassen.
2. **Verhalten:** Je Raum „Bei Bewegung“, „Abends“ oder „Nur von Hand“ wählen. Die Raumart bestimmt Helligkeit und Leuchtdauer.
3. **Komfort:** Tagesprofil, Nachtlicht, Szenen und bei vorhandenen Captains die Freigabe für Captain Connect wählen.
4. **Prüfen:** Gefundene Automationen ansehen und mit „Probelauf starten“ oder „Automatik einschalten“ beginnen. Vorher wird nichts gespeichert. Node-RED und Skripte erkennt die Prüfung nicht.

Nach einem Probelauf schaltet „Automatik einschalten“ auf der Übersicht die Räume des Assistenten um.

### Zone von Hand anlegen

1. Unter Zonen eine Zone anlegen. Raum und Leuchten manuell wählen oder einen Bereich vorschlagen lassen. Gruppierte Leuchten und ihre Mitglieder nicht doppelt aufnehmen.
2. Bei Bedarf eine Lichtvorlage wählen. Die Beispiele verändern nur die vorgeschlagenen Werte. Automatik, Simulation und Connect-Freigaben sind beim Anlegen ausgeschaltet.
3. Optional einen Präsenzsensor auswählen und im Paralleltest beginnen. Vor dem Echtbetrieb alle Konflikte und die Reaktion bei fehlenden Sensordaten prüfen.

**Zum Weitergeben** das Installationsarchiv verwenden. Für eigene Einstellungen in der Zonenübersicht „Neutrale Vorlage speichern“ wählen. Diese Vorlage überträgt ausschließlich Lichtwerte, Verzögerungen und Profiloptionen. Beim Empfänger unter „Lichtvorlage auswählen“ laden. Die Geräte des Empfängers bleiben unverändert.

**Privat halten** sollte man die vollständige Sicherung aus Connect, das Entscheidungsprotokoll und dessen CSV-Export. Darin können persönliche Namen, Entitätskennungen und Belegungszeiten stehen. Der CSV-Export enthält die aktuell im Panel verfügbaren, gefilterten Einträge.

## Regeln ansehen und bearbeiten

Unter „Automationen“ steht je Zone in ganzen Sätzen, was das Licht schaltet: oben die **Grundregel** aus Melder, Helligkeit und Nachlauf, darunter deine eigenen Regeln mit **Wenn**, **Und wenn**, **Außer wenn** und **Dann**. Neben jeder Bedingung steht, wie es gerade ist, und „Wirkt gerade“ markiert die Regel, die im Moment entscheidet. Die obere passende Regel gewinnt.

Zum Ändern „Regeln bearbeiten“ öffnen. Der Satz über den Feldern ändert sich beim Bearbeiten mit. Bei einer leeren Installation zuerst eine Zone mit Leuchten anlegen. „Regeln speichern“ behält die bestehende Betriebsart der Zone bei. Bei einer aktiven Automatik können sich die Lichtwerte nach dem Bestätigen sofort ändern.

1. Über „＋ Regel“ starten oder eine Vorlage für Arbeitstage, Nachtlicht, Sonnenuntergang, Bewegung oder wenig Licht wählen. Vorlagen und Kopien starten inaktiv. Eine benötigte Quelle vor Ort auswählen.
2. Unter **Wenn** den Auslöser und den Zeitraum festlegen. Gleiche Uhrzeiten gelten ganztägig. Bei einem Fenster über Mitternacht zählt der Wochentag des Beginns. Optional einen Gerätezustand ergänzen, etwa einen Bewegungsmelder oder die Beleuchtungsstärke unter 100 lx. Der Zustand gilt im gewählten Zeitfenster, solange der Vergleich zutrifft.
3. Unter **Und wenn** weitere Bedingungen ergänzen und wählen, ob alle zutreffen müssen oder eine genügt. „＋ Gruppe“ erlaubt beispielsweise „Bewegung UND (dunkel ODER Gastmodus)“. Es zählt der Zustand der Entität, auf Wunsch stattdessen ein Attribut.
4. Unter **Dann** auswählen, was geschieht: Licht nicht einschalten, ausschalten, wie gewohnt oder mit festen Werten einschalten. „Nur die Helligkeit ändern“ und „Nur die Lichtfarbe ändern“ schalten selbst nichts ein.
5. Unter **Außer wenn** etwa einen Pausenschalter mit dem Zustand „an“ ergänzen. Trifft eine Ausnahme zu, wird diese Regel übersprungen. Andere Regeln bleiben möglich.
6. Wochentag und Uhrzeit im Testbereich einstellen. Unter „Testwerte“ bei Bedarf einen Zustand annehmen, etwa 20 für einen Luxsensor. Leere Felder verwenden den echten Zustand. Werte gelten auch bei geschlossenem Testabschnitt bis zum Zurücksetzen oder Verlassen des Editors. „Test starten“ sendet keine Gerätebefehle und speichert nichts.

**Beispiel** – Zwei zeitgleich passende Lichtwertregeln haben Priorität 50. „Abendlicht“ fordert 30 %, „Leselicht“ 75 %. Die frühere Regel in der Liste gewinnt. Mit den Pfeilen lässt sich die Reihenfolge ändern. Bei unterschiedlichen Prioritäten gewinnt der höhere Wert. Der Test unterscheidet mögliche Zeitüberschneidungen von zwei im Test gleichzeitig passenden Regeln. Geräteschutz und Zonenfreigaben gelten weiterhin.

### Ereignisse, Zeitachse und weitere Zielzonen

1. Als Auslöser eine HA-Szene, eine lokale Lichtszene, einen eigenen HA-Ereignistyp oder eine Änderung über Captain Connect wählen. Bei externen Ereignissen möglichst ein Datenfeld und den erwarteten Wert angeben. Ohne Filter zählt jedes Ereignis des gewählten Typs. Nur vertrauenswürdige Quellen verwenden.
2. Unter „Dann“ die Verzögerung, Wirkdauer, Durchläufe und Pausen einstellen. Beispielsweise startet eine Regel nach 10 Sekunden, wirkt dreimal für je 60 Sekunden und pausiert dazwischen jeweils 20 Sekunden. Nach 230 Sekunden endet der Ablauf. Ein neues passendes Ereignis startet ihn von vorn.
3. Für einen Test „Ereignis annehmen“ wählen oder einen Abschnitt der Zeitachse antippen. „Vergangen (s)“ bestimmt die Position im Ablauf. Die Vorschau prüft die Bedingungen zur gewählten Uhrzeit. Sie rekonstruiert keine früheren Sensorwerte.
4. Unter „Weitere Zielzonen“ bei Bedarf andere Zonen auswählen. Für einen gemeinsamen Probelauf beide Seiten auf Simulation stellen. Für echte Schaltungen müssen beide Seiten in Automatik sein. Pro Ziel zeigt der Test die Entscheidung, mögliche Konflikte oder eine inaktive Verbindung.

Die Regel wirkt auch in ihrer Ausgangszone. Jede Zone prüft ihre eigenen Freigaben. Eine Pause zwischen Durchläufen erzwingt kein Ausschalten. Andere Regeln, Einschaltverzögerung und Nachlauf können das Ergebnis ändern. Wer eine reine Empfangszone einrichten möchte, kann beim Zeitprogramm ausdrücklich das Warten auf verknüpfte Regeln erlauben. Vor dem Umbenennen oder Entfernen verknüpfter Zonen und Lichtszenen zuerst die Verweise lösen.

## Paralleltest und Regeln

Für den Paralleltest eine Zone mit Präsenzsensor auswählen und die Simulation aktivieren. Automatik und Modussynchronisierung bleiben dabei aus. Das Journal zeigt die berechneten Lichtwerte neben dem tatsächlichen Zustand. Manuell ausgelöste Szenen und Bedienbefehle wirken weiterhin auf echte Geräte. Vor einer späteren Umstellung die bisherigen Automationen als Konfliktschutz eintragen. Im Echtbetrieb blockiert auch ein unbekannter Zustand dieser Automationen die Steuerung.

Ohne Tagesauswahl gilt die Regel täglich. Fehlen entscheidende Sensordaten, sperrt eine Schaltregel den Start mit ihrer Priorität. Ein unbestimmter Zusatzwert entfällt. Der Entwurfstest simuliert einen neuen Start. Laufende Nachlaufzeiten und manuelle Pausen einer echten Zone werden dabei nicht übernommen.

Konstantlicht regelt bei ausreichender Abweichung standardmäßig in Schritten bis acht Prozentpunkten. Die Ausschaltgrenze muss oberhalb von Zielwert und beiden Einschaltgrenzen liegen. Nach 60 Sekunden darüber pausiert das Wiedereinschalten für zwei Minuten. Nennleistung und Standby gelten pro Leuchte. Modellwerte ersetzen keine Messung.

Ein zweiter Luxsensor kann den kleineren gültigen Messwert liefern. Ein Schalter kann stattdessen einen alternativen Präsenzsensor, einen Luxsensor und eine eigene Einschaltschwelle auswählen. Eine Ausschaltsperre hält automatisch übernommene Leuchten eingeschaltet, bis die ausgewählte Quelle ausdrücklich aus ist.

Unter **Weitere Sensoren** kann eine einzelne optionale Sperre ausgewählt werden, zum Beispiel ein Fernseher, der ausgeschaltet „unavailable“ meldet. Sie gilt dann im Paralleltest und im Echtbetrieb als inaktiv. Dies betrifft nur die Bedingung „= on“ ohne Attribut in einer Sperrregel. „unknown“ und fehlende Entitäten bleiben gesperrt.

## Installation

**Marketplace (Home Assistant ab 2026.11) oder HACS (ältere Versionen):** `https://github.com/Fab29-690/ha-light-captain` als eigenes Repository der Art „Integration“ hinzufügen, Light Captain installieren und Home Assistant neu starten.

**Von Hand:** `custom_components/light_captain` nach `/config/custom_components/` kopieren und neu starten. Bei einem Update den alten Ordner vorher außerhalb von custom_components sichern.

Danach unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach Light Captain suchen. Beim Löschen des Integrationseintrags gehen die Einstellungen verloren.

## Paralleltest auswerten

Die Diagnose vergleicht pro Zone die letzten sieben Kalendertage einschließlich heute. Als eingeschaltet gilt eine Zone, wenn mindestens eine ihrer Leuchten an ist. Die Prozentzahl bezieht sich ausschließlich auf Zeiten mit tatsächlichem oder virtuellem Licht. Die getrennten Laufzeiten zeigen, in welche Richtung die Simulation abweicht. Sie sind keine Freigabe zur automatischen Übernahme.

Manuelle Pausen und fehlende Messwerte werden gesondert ausgewiesen. Lücken von mehr als 30 Sekunden, Neustarts und Tageswechsel werden nicht überbrückt. Die Auswertung beginnt mit der ersten Messung nach Installation dieser Erweiterung. Änderungen an Regeln setzen die laufende Wochenstatistik derselben Leuchtengruppe nicht zurück.

## Raumkarte

Die Raumkarte lädt den aktiven Grundriss über fab3d/get. Für die Zuordnung zählt der Home-Assistant-Bereich der Leuchten oder ihrer Geräte. Sind keine Bereiche bekannt, dient der Präsenzsensor als Ersatz. Zonen mit mehreren unterschiedlichen Bereichen bleiben ausgeblendet. Die Karte mittelt unterschiedliche Luxsensoren, summiert unterschiedliche Leistungsmesser und zeigt Präsenz, sobald eine Zone belegt ist. Ein Raum öffnet seine freigegebenen Zonen. Der Grundriss bleibt unverändert.

## Erste Zone

Unter Zonen → Zone einrichten einen Home-Assistant-Bereich vorschlagen lassen. Die Zuordnung nutzt die Bereichsangaben der Entitäten und Geräte, soweit im Frontend verfügbar. Einzelne Sensoren werden bei eindeutigen Treffern vorausgewählt. Alle Zuordnungen prüfen. Keine Gruppe gleichzeitig mit ihren Mitgliedern verwenden. Zum Einstieg nur eine dimmbare Testleuchte einrichten und Automatik ausschalten.

Mit „＋ Szene“ pro Leuchte Helligkeit und optional RGB oder Kelvin festlegen. 0 % schaltet aus. Unterstützte Übergänge gelten in Sekunden. Einfache Ein/Aus-Leuchten ignorieren Helligkeits- und Farbwerte. Vorhandene Home-Assistant-Szenen lassen sich ebenfalls verknüpfen und können weitere Geräte betreffen.

## Automatik und Tagesprofil

Der Präsenzsensor meldet on bei Anwesenheit. Die Automatik reagiert auf Präsenzwechsel und prüft zusätzlich alle zehn Sekunden und startet nur, wenn alle Zonenleuchten aus sind. Der optionale Luxsensor begrenzt das Einschalten. Bei durchgehend freiem Raum endet die Beleuchtung nach dem Nachlauf. Nur automatisch übernommene Leuchten werden ausgeschaltet. Manuelle Änderungen und eigene Szenen geben diese Kontrolle ab. Pausendauer pro Zone einstellbar. Nach Ablauf der Pause bleiben manuell eingeschaltete Leuchten an. Manche Geräte melden Befehle mit abweichender Kontextkennung als manuell zurück.

Das Tagesprofil interpoliert lokale Uhrzeiten und aktualisiert automatisch übernommene Leuchten viertelstündlich. Die normale Helligkeit ist die Obergrenze. Das Nachtlicht hat von 22 bis 6 Uhr Vorrang. Beim Neustart gehen laufende Pausen verloren. Automatisch eingeschaltete Lampen werden wiedererkannt, wenn sie unverändert sind. Nach Deaktivierung oder Entfernen einer Zone Lichtzustand prüfen.

### Sonnenstand und Lernen

Die Sonnenoption nutzt die Elevation von sun.sun. Zwischen −6° und 30° steigt der Helligkeitsfaktor von 65 auf 100 Prozent. Gleichzeitig verschiebt sich der Weißton. Fehlt der Sonnenwert, bleibt das Zeitprofil maßgeblich. Eine laufende automatische Beleuchtung wird spätestens im nächsten Viertelstundenintervall angepasst.

Das optionale Lernen berücksichtigt direkt einem Benutzer zugeordnete Helligkeitsänderungen bei bereits eingeschalteter Leuchte. Pro Vierstundenfenster und Kalendertag zählt der letzte Dimmwert. Ab drei verschiedenen Tagen korrigiert der Median der letzten 14 beobachteten Tage die automatische Helligkeit um maximal 15 Prozentpunkte bis zur eingestellten Obergrenze. Nacht und Urlaub bleiben davon ausgenommen. Deaktivieren pausiert das Lernen. Nur verdichtete Werte werden gespeichert.

## Captain Connect

- Mit freigegebenen Zonen vergleicht Light Captain Raum, Etage, Fensterausrichtung, Thermostat, Fensterkontakt, Urlaub und Raumtemperatur mit den anderen Captains und Home Assistant. Unterschiede stehen unter Einstellungen → Captain Connect und als Hinweis in den Home-Assistant-Reparaturen. „Ist so gewollt“ gilt für alle Plugins.
- Weicht der Raum oder die Ausrichtung des zugeordneten Rollladens ab, pausieren nur die Tageslichtanfrage und die zweite Luxgrenze dieser Zone. Licht, Regeln, Präsenz und Szenen laufen weiter.
- Shutter Captain liefert über den zugeordneten Statussensor sun_protect oder heat_protect. Dann gilt die zweite Luxgrenze, sofern sie über null liegt. Ohne Luxsensor erfolgt keine beschattungsabhängige Messung.
- Heating Captain liefert über den Präsenzschalter das Attribut away. Fehlt bei konfiguriertem Schalter die aktive Anwesenheitserkennung oder ist away nicht ausdrücklich falsch, wird der normale automatische Lichtstart gesperrt. Den Präsenzschalter nicht zusätzlich als allgemeinen Abwesenheitsschalter verwenden.
- Gemeinsame Szenen können Sichtschutz für den zugeordneten Original-Rollladen über shutter_captain.privacy anfordern. Der Aussperrschutz bleibt eingeschaltet. Für heating_captain.set_profile sind Heizzone und Profil erforderlich. Beides vor dem Auslösen bestätigen. Das Heizprofil bleibt bestehen. Befehle laufen nacheinander. Fehler können eine teilweise ausgeführte Szene hinterlassen.
- Als Hausmodus kann ein vorhandener input_select oder select dienen. Erkannte Werte sind Normal, Nacht, Manuell, Abwesend, Urlaub, Filmabend, Gäste, Homeoffice und Reinigung. Unbekannte Werte pausieren die Regelung. Mehrere Zonen können denselben Helfer lesen. Für automatische Übertragung einen einzigen Auswahl-Helfer input_select mit den benötigten Optionen anlegen oder auswählen. Unter Zone bearbeiten → Captain Connect die Übertragung aktivieren. Dann den Urlaubsschalter aus Shutter Captain und bei Bedarf den Namen der Heating-Captain-Zone sowie die vier Basisprofile und optional weitere Profilnamen angeben. Die Prüfung des Urlaubsschalters erfolgt anhand der HA-Entitätsregistrierung. Im Connect-Tab lässt sich der Helfer nach Bestätigung umschalten.
- Die Quelle ist der Helfer. Light Captain übernimmt seinen Zustand beim Start und überträgt Änderungen binnen eines Prüfintervalls. Urlaub aktiviert den Shutter-Urlaubsschalter, Normal, Nacht und Abwesend deaktivieren ihn. Das jeweilige Heizprofil gilt nur für die gewählte Heizzone. Manuell setzt die Übertragung aus. Die externe Synchronisierung ist unabhängig von der Lichtautomatik. Änderungen an den Zielgeräten werden nicht zum Helfer zurückgeschrieben. Ein fehlgeschlagener Dienst wird nach zwei Minuten erneut angefordert. Deaktivieren stellt vorherige Einstellungen nicht wieder her.
- Im Urlaub ist die Simulation separat zu aktivieren. Bei freiem Raum nutzt sie drei täglich variierende Zeitfenster zwischen 18 und 23 Uhr. Sie ersetzt die normale Lux- und Abwesenheitsprüfung. Für die Simulation die Präsenzautomatik aktivieren und vor der Reise testen.
- 3D Captain → Captain Connect → Raumzuordnung bietet freigegebene Zonen an. Das Hinzufügen kopiert die Leuchten zum Raum. Die 3D-Darstellung nutzt Live-Helligkeit und Farbe für Raumtönung und platzierte Leuchten. Die Rollladenöffnung skaliert Lichtprojektion und nächtlichen Lichtaustritt, die Leuchtenhelligkeit bestimmt die räumliche Reichweite. Der Hausmodus erscheint im Raumfenster. Die Darstellung ist eine grafische Annäherung. Änderungen an der Zonenmitgliedschaft erfordern erneuten Abgleich. Bei vollständig zugeordneten Leuchten erscheinen im Raumfenster die freigegebenen eigenen Szenen, sofern die Bedienung aktiviert ist. Nach Freigabeänderungen das Raumfenster erneut öffnen.
- Freigaben filtern den Datenkatalog für Administratoren. Bestehende Gerätezuordnungen und HA-Rechte bleiben bei Entzug erhalten. Die WebSocket-Befehle light_captain/get, save, connect und run sind für Administratoren. Die Bedienfreigabe gilt für den 3D-Client und ist keine separate Benutzerrolle.

## Analyse und Sicherung

Die Analyse zeigt die Differenz gültiger Energiezählerstände getrennt von der Schätzung aus Leistungsmessungen. Diese Werte nicht addieren. Zählerwechsel, Rücksprünge, Tageswechsel und Lücken über 30 Sekunden beginnen einen neuen Vergleich. Ein dynamischer Tarif oder ein fester Preis ist optional.

Leistung in W oder kW und optional einen Energiezähler zuordnen. Das Panel summiert jeden Leistungssensor einmal. Zählerstände werden separat angezeigt. Laufzeit je Zone, Zeit ohne erkannte Präsenz, Verbrauch und Kosten werden täglich aggregiert und als Monatsverlauf dargestellt. Der Verbrauch ist das zeitliche Integral der Leistungsmesswerte. Lücken über 30 Sekunden werden ausgelassen. Preise gelten ab Änderung. Die lokale Speicherung erfolgt etwa alle fünf Minuten sowie beim Entladen. Pro aktiver Leuchtenkombination bleiben maximal 400 Kalendertage erhalten. Eine andere Kombination beginnt eine eigene Reihe. Alte Kombinationen und Lernwerte bleiben lokal bis zum Entfernen des Eintrags gespeichert. Die JSON-Sicherung enthält die Konfiguration, keine Historie. Mehrere Zonen mit demselben Zähler können denselben Verbrauch zeigen.

Unter Einstellungen → Sicherung die Zonen exportieren. Szenen, Profile und Sonderfunktionen haben eine eigene Datei unter Einstellungen → Szenen und Profile sichern. Beim Einlesen zeigt eine Vorschau die Änderungen, einzelne Teile lassen sich abwählen. Beim Import werden alle Zonen nach Bestätigung ersetzt. Automatik, Simulation und Connect-Freigaben werden deaktiviert. Gespeicherte Szenen vor Verwendung prüfen. Der Import ersetzt kein Home-Assistant-Backup.

## Entwicklung und Prüfumfang

- python build.py prüft Syntax, JSON und 28 Fälle für Automatik, Farbwerte, Energie und Tagesprofile und baut die ZIP-Datei. Ein optionaler Zielordner ist möglich.
- python -B test_controller.py prüft mit Voluptuous 0.15.2 und simulierten HA-Diensten unter anderem die Freigabe und Befehlsziele. In einem separaten Prozess ausführen.
- node panel.test.cjs braucht Playwright und Chrome. CHROME_PATH kann auf den Browser gesetzt werden. Der Test nutzt simulierte Zustände.
- python test_portable.py prüft das leere System, andere Gerätekombinationen und den Datenschutz. python package_release.py ZIELORDNER erstellt beide Pakete aus einer Positivliste. Für die Erzeugung fehlender Symbole werden Node.js, Playwright und Chromium benötigt.
- python test_features.py prüft Monatswechsel, Lerngrenzen, Modusübertragung und Sonnenstand. python test_rules.py prüft die Simulation, Konfliktschutz, Luxregelung, Tarifberechnung und Zeitfenster. Diese Tests verwenden simulierte Geräte.

## Lizenz

[GNU General Public License v3.0](LICENSE). Die mitgelieferten Raumbilder entstehen mit den Skripten in `room-art/` aus einfachen Formen und enthalten kein fremdes Material.
