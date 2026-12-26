# Lokale Qualitätssicherung

`test_design.py` prüft zusätzlich Schema, Konflikt, Zurücksetzen und Bereinigung der gespeicherten Übersicht und der Raumansichten. `test_connect.py` prüft die Raumwerte der anderen Captains. `overview.test.cjs` und `roomview.test.cjs` prüfen Übersicht und Raumseite im Browser. Alle sieben Browser-Testreihen laufen mit synthetischen Haushalten.

`test_connect.py` prüft zusätzlich eine inaktive Heizung mit gültigem booleschem Messwert, die Auswahl der flachen Heizungsdaten bei aktivierter Wärmeauswertung und die Ablehnung einer abweichenden Eintragskennung. Die separaten Verbundtests laufen mit synthetischen Daten und verwenden keine HA-Zugangsdaten.

`test_connect.py` prüft zusätzlich gruppierte Rollladendaten mit einem gemeinsamen Geräteeintrag, fehlender Position, ungültigen Prozentwerten und abweichender Eintragskennung. Die Tests verwenden synthetische Quellen. Die Prüfung realer Partnerereignisse wird getrennt im privaten Anlagenbericht geführt.

Zusätzliche Tageslichttests prüfen Ausreißer, Sensorausfall, Begrenzung auf 121 Werte, Ablauf nach einer Stunde, unterbrochene Diagrammlinien und die bewusste Übernahme des Kalibrierfaktors. Alle 15 Python- und fünf Browser-Testreihen bestanden lokal.

Alle Ergebnisse stammen aus synthetischen Haushalten. Keine echte Leuchte und kein produktiver Home Assistant wurden angesprochen. Die Prüfungen benötigen Python mit Voluptuous sowie für die Browserfälle Node, Playwright und Chromium.

| Prüfung | Umfang |
|---|---|
| test_controller.py, test_features.py, test_rules.py | Controller, Lernen, Solarprofil, Modi, Simulation, getrennte Lichtwerte, Prioritäten, Prognosen und verschachtelte Gruppen |
| test_portable.py, test_building.py | Leere Einrichtung, Ausfälle, Schutzregeln, Timer, Zeitpläne, 250 Zonen und 500 simulierte Leuchten |
| test_connect.py, test_design.py | Versionen, Freigaben, gruppierte Werte, RGB, Bildoptionen, konkurrierende Saves, erneut erzeugter Controller, Pausen, Sensorlogik, Prioritäten und Kurven |
| test_timeline.py | Zeitablauf, Wiederholung, Pause, Stopp, konkurrierende Befehle, Geräteausfall, Partnerausschluss und Neustart ohne Fortsetzung |
| test_protection.py | Fünf Leuchten, Freigabe, Vorschau, Meldungen, Sperren, konkurrierende Szenen, Gerätefehler, Entwarnung während einer Aktion, Controller-Neustart, Dauerlichtgrenze und 500 simulierte Leuchten |
| test_presence.py | Heimkehr, erste Rückkehr, Tracker, Helfer, Kontakte, Mitternacht, erneuter Impuls, Nachtgrenze, Lux, Pausen, Sperren, externe Bedienung, Übergabe an Raumpräsenz, Simulation und Neustart |
| test_groups.py | Gruppen ohne Zonen, doppelte Ziele, verschachtelte Gruppen, Zyklen, Revisionskonflikte, Schutzlicht, geänderte Szenenfolgen, Gerätefehler und 500 eindeutige Ziele |
| test_fixtures.py | Eingabeprüfung, konkurrierende Profiländerungen, Leistungsmodell, fehlende Zustände, Quellenwechsel, Datenschutz und Effekte beim Szenenstart |
| test_virtual.py | HA-Plattform mit Testobjekten, leere Einrichtung, vier Farbmodi, Startfehler, Neustart, Entladen, fremde Einträge, Bestätigung, veraltete Revisionen, Gruppen und Ausschluss aus Connect und Modellwerten |
| test_builder.py | Altregeln, dreiwertige Bedingungen, verschachtelte Ausnahmen, wiederhergestellte Werte, Zeitfenster über die Wochengrenze, Gleichstände, maximal 1225 Regelpaare, Testwerte und 250 synthetische Zonen |
| builder.test.cjs | Vier Ansichtsbreiten, leere Installation, Quellenfilter, Erstellen, Kopieren, Reihenfolge, Testwerte, Konfliktanzeige, überholte Antworten, Speichern und erneutes Öffnen |
| test_connect31.py | Freigabe, Werte und Einheiten im Format 3.1, kein Wunsch aus einer Simulation, Pause bei Abweichung ohne Einfluss auf das Licht, Speichern einer Bestätigung |
| test_dispatch.py | Ereignisfilter, Szenenwechsel, Connect 3.0, simulierte Zeit, erneut ausgelöste Abläufe, begrenzte Startregeln, Zielzonen, Priorität und Abmeldung der Listener mit bis zu 500 synthetischen Leuchten |
| dispatch.test.cjs | Fünf synthetische Leuchten, Szenenauswahl, Partnerabfrage, externe Filter, Zeitachse, Zielsuche, Konflikte, Speichern und erneutes Öffnen bei 320, 390, 1024 und 1440 Pixeln |
| panel.test.cjs | Einrichtung, Kurvenpunkte und Sonnenmarker, Regelaktionen, Szenenfolgen und Energieübersicht, Konfiguration, Navigation, Profile, Protokoll und Partnerdiagnose |
| rooms.test.cjs | Fünf Leuchten, gültiges und defektes Testbild, MIME-Prüfung und Dekodierung, Bildvorschau, Zoom, Upload und Löschen mit simuliertem HA, Gerätefilterung, Farbschemata, neun Detailregister, Startbestätigung und Wiedergabesteuerung, Leuchtendialog, Wandtablet, Widgets und anonymer Bericht |
| overview.test.cjs | Räume nach HA-Bereichen und Etagen, jede Leuchte einmal trotz Gruppen, ausgeblendete und technische Entitäten, Schalten und Dimmen pro Raum, Raumseite, Bearbeiten-Modus mit Ziehen, Pfeilen, Verwerfen und Konflikt, Übernahme der alten Browserauswahl, gelöschte und neue Bereiche, geschützte Leuchten, Haushalt ohne Bereiche und ohne Leuchten, vier Ansichtsbreiten in Hell und Dunkel |
| roomview.test.cjs | Auswahl einzelner, mehrerer und aller Leuchten, Farbkreis mit Zeiger und Tasten, Schutz vor Neuzeichnen beim Ziehen, Farbfelder, genaue Farbe, Weißton im Bereich jeder Leuchte, Effekte, Übergang, Szenen des Raums, neue Szene aus dem aktuellen Licht, Raumwerte und Ersatz über Bereichssensoren, Raum bearbeiten mit Konflikt, Verwerfen und Zurücksetzen, geschützte Leuchten, 50 Szenen, vier Ansichtsbreiten in Hell und Dunkel |
| test_setup.py | Speichert die Zonen aus contracts/setup-zones.json im Controller. Probelauf ohne Schaltbefehl, Start, Warten auf eine vorhandene Automation, Abendlicht nach Sonnenstand, Anwesenheit und Uhrzeit, veralteter Stand und Freigabe für Connect |
| setup.test.cjs | Assistent beim ersten Öffnen, Vorschläge, Hilfen, Sensorauswahl, Suche nach doppelter Steuerung, Konflikt beim Speichern, Probelauf, Übergang zur Automatik, erneuter Lauf, Haushalt ohne Bereiche, 250 Räume und vier Ansichtsbreiten. Prüft, dass die erzeugten Zonen contracts/setup-zones.json entsprechen |
| scale.test.cjs | 250 Räume auf der Übersicht, 500 Leuchten mit Profilen, 250 Zonen, 250 Lichtgruppen, fünf Etagen, Suche, Favoriten, Seitennavigation, Darstellung, UI-Befehle und Sprung zu einer betroffenen Zone auf einer anderen Seite bei zwei gleichzeitigen Meldungen |

Die Browserfälle für Leuchtenprofile prüfen die Bearbeitung ohne Umbenennung in HA, ungültige Leistungswerte, Favoriten, Zurücksetzen mit Abbruch und Bestätigung sowie die Übernahme älterer Sicherungen und das Überspringen von Profilen. Geräteeffekte werden mit gültiger Auswahl, Sperre und geänderter Verfügbarkeit geprüft. Alle Dienstaufrufe laufen gegen Testobjekte.

Der Builder-Test verwendet fünf synthetische Leuchten und simulierte WebSocket-Antworten. Die Backend-Prüfung wertet dieselben Regeltypen zusätzlich mit 500 Leuchten auf fünf Etagen aus. Sie prüft, dass der Entwurfstest Zustände, Konfiguration, Laufzeitdaten und Statistik unverändert lässt. Gerätebefehle und reale HA-Ereignisse wurden dabei nicht ausgelöst.

Der virtuelle Leuchtendialog wurde mit 320, 390, 1024 und 1440 Pixeln Breite geprüft. Abbruch, Anlage, Entfernung, gesperrte Connect-Felder, Ausschluss von Bereichsvorschlägen und die Auswahl des letzten von 500 synthetischen Einträgen sind abgedeckt. Der Schaltertest prüft die Liste und das lokale Linkziel. Das tatsächliche Einrichten des HA-Helfers, die asynchrone Registry-Verarbeitung und die Reaktion externer Automationen sind im Praxistest offen.

Jede Python-Datei einzeln mit Python und jede Browserdatei mit Node ausführen. Für abweichende Browserpfade kann CHROME_PATH gesetzt werden. ROOM_SHOTS ermöglicht bei rooms.test.cjs die Ausgabe gerenderter Testbilder im Speicher. Verteilbare Quellen werden getrennt von privaten Arbeitsdateien geprüft.

Der Gruppentest wählt fünf Etagen mit je 100 Leuchten und dieselben 500 Leuchten einzeln aus. Der simulierte Dienst erhält einen Aufruf mit genau 500 eindeutigen Zielen. rooms.test.cjs prüft Anlegen, Filtern, Favoriten, Anzeige auf vier Bildschirmbreiten, Abbruch, Dimmwert nach Aktualisierung und bestätigtes Entfernen.

Im Heimkehrtest erzeugte ein gemeinsamer Auslöser für 250 synthetische Zonen mit 500 Leuchten auf fünf Etagen insgesamt 500 Einschaltbefehle. Ein zweiter Takt zum gleichen Zeitpunkt erzeugte keinen weiteren Befehl. Nach Ablauf folgten 500 Ausschaltbefehle. Der Test mit fünf Leuchten prüft auch eine während der Abschaltung eintretende Sperre und die Freigabe der restlichen vier Geräte. Die simulierten Dienste bilden keine realen Funk- oder Netzlaufzeiten ab.

Der Browser prüft den Abschnitt für Heimkehr und Orientierung mit 320, 390, 1024 und 1440 Pixeln Breite. Die Prüfung umfasst Suche, erhaltene Auswahl, leere Installation, Regeltest, erneutes Bearbeiten, neutrale Vorlagen sowie deutsche und englische Statusangaben. COMFORT_SHOT ermöglicht eine zusätzliche Ansicht des Editors im Speicher.

Heimkehrprofile wurden mit abweichender Helligkeit und Dauer, einer zweiten Quelle ohne Profil, einer ungültigen Zuordnung und einer Nachtbegrenzung geprüft. Die lokale Vorschau sendet keinen Gerätebefehl. Die Prüfungen für Connect V1 und V3 schließen die Weitergabe der Heimkehrquellen und ihrer Profile aus.

Beim synthetischen Alarm in 250 Zonen mit 500 Leuchten zählte der Test 500 Einschaltaufrufe. Der Folgetakt und die Entwarnung erzeugten keine weiteren Befehle. Die Browserprüfungen decken den ausgeschalteten Ausgangszustand, Rauchmelderfilter, abgebrochene und bestätigte Freigabe, Vorschau, gesperrte Direktbedienung, Sammelaktionen und Dauerlichtanzeige ab. Offen sind insbesondere reale Melderzustände bei HA-Start, Dienstlatenzen, Hardwareausfälle und ein längerer Betrieb. Diese Prüfungen sind keine Abnahme einer Sicherheitsanlage.

Die lokalen Tests bestanden einschließlich JavaScript-Syntax und der 11 Entscheidungs- und 17 Profilprüfungen aus build.py. Der archivierende Teil von build.py wurde ausgelassen. Die gerenderten Ansichten mit 320, 390, 1024 und 1440 Pixeln Breite wurden geprüft. Sie verwenden eine synthetische Grafik. Der lokale 3D-Leser erkannte 1000 Werte für 500 Leuchten ohne Installation des Partners. Die Messung belegt weder reale Netzlaufzeiten noch die Abnahme des vollständigen Schemas.

Die Szenenfolgen wurden mit kontrollierter Uhr und simulierten Diensten geprüft. Auf 390 Pixeln Breite wurden Kurveneditor und die Vorschau einer dreistufigen Szenenfolge zusätzlich als gerenderte Oberfläche kontrolliert. Die Energieprüfungen decken zu kurze Messreihen, eine gewechselte Quelle, einen Ausreißer, Doppelzählung, Gruppenzyklen und einen fehlenden Tarif ab.

Offene Prüfungen umfassen einen vollständigen HA-Neustart mit realer Registry, Benutzerrechte, echte Bildübertragung, Sicherungsrücksicherung, Gerätehersteller, den Zeitwechsel in einem laufenden Scheduler und reale Partnerausfälle. Tests der Tageskurven prüfen gleiche lokale Stundenwerte auch bei unterschiedlichem fold. Sie simulieren keinen realen Kalenderdurchlauf.

## Raumbilder

pictures.test.cjs prüft die Erkennung nach deutschen und englischen Raumnamen, den Vorrang des Bereichsbilds, die Auswahl beim Bearbeiten der Übersicht, im Raum und im Assistenten, ein eigenes Foto mit simuliertem Upload, einen Speicherkonflikt und die Anzeige auf vier Bildschirmbreiten. PICTURE_SHOTS nennt einen Ordner für Bildschirmfotos. distribution.py prüft Format und fehlende Metadaten der Bilddateien.

## Größen, Einstellungen und Vollbild

overview.test.cjs prüft Kachelgrößen und Breiten samt Speichern, die Namen belegter Räume, den Menüpunkt Einstellungen mit dem Weg zu Captain Connect und den Wechsel in den Vollbildmodus und zurück. test_design.py prüft die erlaubten Größen auf dem Server und das Entfernen gelöschter Bereiche.

## Lichtmanagement

| Prüfung | Umfang |
|---|---|
| test_studio_core.py | Prioritäten, Gleichstand, Grenzen, Rückkehrstrategien, Sonnenzeiten, Kurven, Zeitumstellung, Sensorgewichte, Szenenablauf, Schema, Migration, beschädigte Einträge |
| test_studio.py | Laufzeit mit künstlichem Home Assistant: Handbedienung, Wiederherstellung, Regelstabilität, alle Sonderfunktionen und ihre Auslöser, eigene Schnellzugriffe, Ausfälle, Neustart, Simulator, Hinweise, Import, 500 Leuchten |
| test_studio_connect.py | Captain Connect mit und ohne Partner, Freigaben, Szenen, Dienste, Entitäten |
| test_studio_panel.py | Jede im Browsertest gesendete Nachricht gegen das echte Schema und den echten Befehl |
| test_startup.py | Start, Neustart und Entladen mit einem strengen Ersatz für Home Assistant: Rückrufe, speicherbare Daten, abgemeldete Beobachter, nichts läuft nach dem Neustart weiter |
| test_release.py | Versionsnummer an allen Stellen, vollständige Paketliste, Texte der Dienste in beiden Sprachen |
| connect.test.cjs | Seite Captain Connect: Namen statt technischer Kennungen, jeder Status mit nächstem Schritt, Namen für alle Felder des Vertrags, Freigabe je Zone, ungespeicherte Eingaben beim Hausmodus, vier Ansichtsbreiten |
| studio.test.cjs | 18 Seiten in Deutsch und Englisch, hell und dunkel, von 360 bis 1280 Pixeln, alle Formulare, Kurveneditor, Simulator, Erklärung, Sicherung, eigene Schnellzugriffe anlegen, sortieren, ausblenden und löschen |

`studio_fixture.py` zeichnet Antworten der echten Befehle für den Browsertest auf. `STUDIO_RECORD=1 node studio.test.cjs` schreibt die gesendeten Nachrichten nach `studio_sent.json`, `STUDIO_SHOTS` nennt einen Ordner für Bildschirmfotos. Nach Änderungen an Formularen beides neu aufzeichnen und danach test_studio_panel.py ausführen.

Auf dem Entwicklungsrechner fehlt Python. Die Python-Tests liefen deshalb in Pyodide mit einem verkleinerten Ersatz für Voluptuous. Vor einer Weitergabe müssen sie einmal mit Voluptuous 0.15.2 laufen, so wie in `.github/workflows/check.yml`. Nicht ausgeführt wurden der gemeinsame Verbundtest mit dem Home-Assistant-Testkern, hassfest, der Paketbau mit package_release.py und Prüfungen mit echten Leuchten.

## Schalter, Haushalt und Rollladen

| Prüfung | Umfang |
|---|---|
| test_optional_lock.py | Nicht erreichbarer Fernseher als optionale Sperre, übrige Quellen sperren weiter |
| test_ahead.py | Licht vor der geplanten Schließfahrt, mit und ohne Konstantlicht, leerer Raum, geänderter Plan, ausgefallene Fahrt |
| household.test.cjs | Seite für Benutzer ohne Admin-Rechte in Deutsch und Englisch, 320 bis 1280 Pixel, Freigabe im Admin-Panel |
| test_household.py | Freigabe und Auswahl der Seite, Inhalt der Übersicht und Analyse für Benutzer, Rechte je Leuchte und Sensor. Prüft, dass jeder andere Befehl einen Administrator verlangt |
| guest.test.cjs | Übersicht, Raum und Analyse für Benutzer ohne Admin-Rechte in Deutsch und Englisch, 320 bis 1280 Pixel, HTML in Namen und Einheiten, Auswahl und Vorschau für Administratoren. Die Antworten stehen in household_fixture.json und werden mit `python test_household.py --write` erneuert |
| test_studio.py, household_services | Die acht Aktionen ohne Freigabe, mit Freigabe, mit Rechten auf einzelne Leuchten, als Administrator und aus Automationen |
| test_house_light.py | Licht je Hausmodus: eingebaute Werte, eigene Werte und Lampen, Vorrang gegenüber Regeln, Szenen aus Light Captain und Home Assistant, sofortiges Einstellen, Räume ohne Automatik, Sichern und Wiederherstellen |
| test_studio.py, last_changed | „Zuletzt geändert durch“ nach Zonenautomatik, später Meldung der Leuchte, Bedienung, anderer Automation und Ausfall |
| test_unreachable.py | Leuchte während des Betriebs oder beim Ausschalten nicht erreichbar, Rückkehr mit leerem und belegtem Raum, Handbedienung, Sperren, mehrere Leuchten |
| test_room_switch.py | Schalter je Raum: aus und ein, einzeln pausierte Zonen, Helfer und deren Freigabe, Probelauf, Neustart, geänderte Leuchten und Namen, Weggehen, Angaben für Captain Connect |
| motion.test.cjs | Schalter auf Kachel und Raumseite mit Maus, Tastatur und Finger, Hinweis auf den Helfer, Fehlermeldung, „Scharf stellen“, alle Kachelgrößen bei 320 bis 1440 Pixel, hell und dunkel, Englisch. MOTION_SHOTS nennt einen Ordner für Bildschirmfotos |
| test_leaving.py | Ausschalten durch eine Automation, wenn alle gegangen sind: Rückkehr, Sensor an der Tür, hängender Sensor, frühere Pause, Pause nach einer Schutzmeldung, eigene Rückkehrregel, Bedienung aus der Ferne, Probelauf und fehlendes zone.home |
| test_restart.py | Neustart mit eigenem, fremdem und verändertem Licht, Absturz ohne Speichern, späte und fehlende Leuchten, Bedienung während des Starts, lange Pause, beschädigte Datei, Konstantlicht, Regeln, Hausmodus, Szenen, Orientierungslicht und Zahl der Schreibvorgänge |
| test_watch.py | Schaltungen heute, letzte Schaltung, dauerhaft sperrende Regel, „Ist Absicht“ und Rückweg, Probelauf ohne Aussage |
| slim.test.cjs | Menü mit drei Einträgen, Rückweg aus jeder Seite, Hinweis zur sperrenden Regel mit seinen drei Knöpfen, Verlauf in Sätzen, ausgeblendete Zonen, fünf Ansichten in Hell und Dunkel. SLIM_SHOTS nennt einen Ordner für Bildschirmfotos |
| test_handover.py | Umstieg und Rückweg, gemeinsame Automationen, Fehler mit Rücknahme, gelöschte Zonen und Automationen, Entfernen der Integration |
| english.test.cjs | Alle Seiten, Formulare, Dialoge, Rückfragen und Fehlermeldungen des Panels auf Deutsch und Englisch, kein Text bleibt unübersetzt |
| handover.test.cjs | Suche, Auswahl, Fehler und Rückweg im Panel, Deutsch und Englisch, 320 bis 1280 Pixel, hell und dunkel |
| captain-connect-check/joint/test_light.py | Entitäten, Rechte und Zusammenspiel mit Shutter Captain im echten Home-Assistant-Testkern |

Stand 26.12.2026 (1.9.0): Alle 34 Python- und 18 Browser-Testreihen bestanden lokal. Gemeinsamer Verbundtest im Home-Assistant-Testkern 2026.2 mit 3D Captain 1.40.0, Shutter Captain 4.13.0 und dem Arbeitsstand Heating Captain 1.11.0: 86 von 92 bestanden. Dieselben 6 schlagen auch mit 1.8.0 fehl, fünf davon erwarten Antworten älterer Versionen, dazu `test_switch_off_is_made_up_for`. Der Befehl `room_automation` lief dort über die echte WebSocket-Schnittstelle, mit Helfer, Neuladen und fehlenden Rechten. Nicht ausgeführt wurden Prüfungen mit echten Leuchten.

Stand 26.12.2026 (1.8.0): Alle 32 Python- und 17 Browser-Testreihen bestanden lokal. Zusammengeführt aus 1.7.2 und „Urlaub mit Rückkehr“. Gemeinsamer Verbundtest im Home-Assistant-Testkern 2026.2 mit 3D Captain 1.40.0 und den Arbeitsständen Shutter Captain 4.13.0 und Heating Captain 1.11.0: 113 von 114 bestanden, offen ist weiter nur `test_switch_off_is_made_up_for` (siehe 1.7.2). Mit Shutter Captain 4.10.2 zeigt 1.8.0 keine Fehler, die 1.7.2 dort nicht auch hat.

Stand 25.12.2026 (1.7.2): Alle Python-Tests liefen mit echtem Voluptuous. Der gemeinsame Verbundtest lief im Home-Assistant-Testkern 2026.2 mit 3D Captain 1.39.1, Shutter Captain 4.11.0 und dem Arbeitsstand Heating Captain 1.10.0, dazu Neuladen, Herunterfahren und Entfernen mit dem echten Speicher von Home Assistant. Dort schlägt `test_switch_off_is_made_up_for` fehl, seit 1.6.0 unverändert: Eine zurückgekehrte Leuchte bekommt den Ausschaltbefehl doppelt. Nicht ausgeführt wurden Prüfungen mit echten Leuchten.
