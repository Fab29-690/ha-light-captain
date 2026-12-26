# Light Captain · Architektur

Für Heating Captain mit Wärmeauswertung nutzt der Leser die öffentliche Methode `get_snapshot_flat`, falls sie vorhanden ist. Die Prüfung der Eintragskennung bleibt aktiv. Bei berechneten Raumflächen ohne Entität dient die Anbieterkennung als Quelle. Die Partner lesen nur freigegebene, nach Fähigkeiten gruppierte Werte. Die lokale Anpassung ihrer Leser bleibt getrennt vom Installationspaket für Light Captain.

Für gruppierte Shutter-Werte mit einfacher Entitätsreferenz prüft der Diagnoseadapter die gemeinsame Eintragskennung im Manifest und Snapshot gegen den geladenen HA-Eintrag. Er ordnet die Zeitangabe `observed_at` der Messung zu. Die reguläre Prüfung einzelner Quellreferenzen bleibt erhalten. Der Ereignisempfang läuft unabhängig von der Diagnose.

Der Controller hält pro Luxzone höchstens 121 Messpunkte im Arbeitsspeicher. Der Admin-Abruf get mit daylight_zone liefert nur die letzte Stunde der gewünschten Zone. Ein Neustart leert diesen Verlauf. Der optionale Median wirkt nur auf die laufende Konstantlichtkorrektur.

## Bestand und Erweiterungen

Die Integration bleibt ein einzelner lokaler Config Entry. Der HA-Controller in `custom_components/light_captain/__init__.py` verwaltet Start, Entladen, Eingabeprüfung, Admin-WebSockets und die Übergabe an HA-Dienste. Die native Seitenleiste öffnet ein Web Component mit Shadow DOM in `panel.js`. Es gibt keinen zusätzlichen Server, keine externe Bildverarbeitung und keine neue Laufzeitabhängigkeit.

| Baustein | Verantwortung |
|---|---|
| config_flow, manifest, Übersetzungen | Einrichtung, HA-Metadaten und Texte |
| logic und profiles | Anwesenheitsentscheidung, Tagesprofil, Urlaub, Gerätegrenzen |
| fixtures | Private Leuchtenprofile, Prüfung der Geräteeffekte und Leistungswerte je Leuchte |
| groups | Auflösen bekannter HA-Gruppen, Ermittlung der Ziele und der betroffenen Zonen |
| light und virtual | HA-Lichtplattform, lokale virtuelle Entitäten, Registrierungs- und Verwendungsprüfung |
| engine | Regeln, Sensorkombination, Konstantlicht, Beobachtung, Verlauf |
| builder | Begrenzte Bedingungsbäume, Regelstatus und Wochenvergleich für Entwürfe |
| insights | Tageswerte, Auswertungen und bewusst aktiviertes Lernen |
| modes | Nur explizit konfigurierte Synchronisierung |
| timeline | Validierung und zeitliche Ausführung lokaler Szenenfolgen |
| connect_v3 | Lesender Austausch und Diagnose, getrennt von Steuerdiensten |
| panel | Darstellung, Konfiguration, Vorschau, manuelle HA-Aktionen |

HA meldet Zustände an das Panel. Ein zusätzlicher 15-Sekunden-Abruf aktualisiert Konfiguration und Auswertungen. Die Übersicht fasst Leuchten nach HA-Bereichen zusammen. Die Zonenseite zeigt zwölf Zonen, die Geräteliste 36 Einträge pro Seite. Das Panel aktualisiert Status, Helligkeit und Lichtakzente bei Zustandsänderungen. Die Regelung verarbeitet Eingabeereignisse und hat einen 10-Sekunden-Takt. Pro Zone werden Fehler isoliert. Die Zustandsdaten liegen im lokalen Store, Bilder im HA-Bildspeicher. Zonen, Raumfoto-Einstellungen und ausdrückliche Pausen liegen in den Entry-Optionen. Die Optionsänderungen für Fotos lösen keine Neukonfiguration der Lichtregelung aus.

## Kompatibilität

Bestehende Zonen erhalten Standardwerte beim Einlesen mit Voluptuous. Leere Kurven wählen das bisherige Tagesprofil, der Luxfaktor ist 1, Präsenz nutzt ODER. Bestehende Store-Version und private Sicherungen der Version 1 bleiben lesbar. Neue optionale Felder erfordern beim Einlesen alter Daten keine Umschreibung. Eine alte Integration kann neue Felder zurückweisen. Vor einem Downgrade eine passende vollständige HA-Sicherung verwenden.

Der lokal lesbare 3D-Captain-Quellcode wurde auf Farbschemata, Kartenbezug und Adapterstruktur geprüft. Heating und Shutter lagen im Projekt-Arbeitsbereich nicht als Quellprojekte vor. Die Familienkonventionen folgen dem bestehenden Light-Captain-Panel und der Obsidian-Gold-Vorgabe. Es wurde kein Partnerprojekt verändert.

Technische Schulden bleiben das umfangreiche Einzelmodul im Frontend, die teilweise vollständige Neuerzeugung des DOM beim Abruf und die an Leuchtenmengen gekoppelten Statistikschlüssel. Neue Komponenten zunächst durch eigene Methoden und Browserprüfungen abgrenzen.

## Aktuelle Erweiterungen

Der Regelkern trennt die Freigabe zum Schalten von konkurrierenden Vorgaben für die Helligkeit und die Farbtemperatur. Die Regelvorschau und der Controller verwenden dieselbe Auswertung. Nur der Controller besitzt Schreibzugriff auf Leuchten. Eine Vorschau berücksichtigt keine laufende Übernahme von Geräten und weist separat auf Konflikte hin.

Szenenfolgen stehen im optionalen Zonenfeld timelines. Ältere Zonen erhalten eine leere Liste. Wiederhergestellte Konfigurationen starten keine Wiedergabe. Die Ausführung verwendet den vorhandenen Controller-Timer und monotone Zeit. Der Admin-WebSocket light_captain/timeline prüft die Konfigurationsrevision und bei Steuerung einer laufenden Folge zusätzlich deren Laufkennung. Ein aktiver Vorgang bleibt nur im Arbeitsspeicher. Unveränderte Zonen behalten ihren Ablauf, wenn eine andere Zone bearbeitet wird. Änderungen an der laufenden Zone verwerfen den Ablauf. Details siehe [Automatisierung](AUTOMATION_ENGINE.md).

Der lokale Store ergänzt Tageswerte um Beobachtungszeiten je Verbrauchsquelle, den Quellbezug und gegebenenfalls Kosten aus Zählerdifferenzen. Ältere unvollständige Tage bleiben im Verlauf und fließen ohne Nachweis der Messdauer nicht in Prognosen ein. Das bestehende get-Kommando liefert die Teilsumme energyToday. Prognosen werden nur für die vollständige Abfrage und die Analyse errechnet.

Die Startseite liest die optionale Entry-Option overview mit den Feldern widgets, kpis, order, hidden und unassigned. Fehlt sie, gilt der Standard mit allen Räumen. Der Admin-WebSocket light_captain/overview vergleicht den vorherigen Stand, lehnt parallele Änderungen ab und entfernt gelöschte Bereiche. Er ändert keine Zonen und schaltet keine Geräte. roomIndex ordnet jede Leuchte genau einem Raum zu. Der lokale Bereich einer Zone hat Vorrang vor dem HA-Bereich. Gruppen werden aufgelöst, versteckte Leuchten sowie Diagnose- und Konfigurationsentitäten entfallen ohne Zonenzuordnung. Die Ansicht steht in der privaten Sicherung und wird nicht über Connect geteilt.

Was ein einzelner Raum zeigt, steht in der Entry-Option roomViews, je Bereich mit den Listen hidden und scenes. Der leere Schlüssel steht für Leuchten ohne Raum. Ausgeblendet werden Entitätskennungen, preset:<Zone>/<Szene> und value:<Raumwert>. Der Admin-WebSocket light_captain/room_view ändert genau einen Bereich, vergleicht den vorherigen Stand und entfernt Ansichten gelöschter Bereiche. Eine leere Ansicht wird nicht gespeichert.

Der Einrichtungsassistent hält seinen Entwurf nur im Panel. setupStart ermittelt Räume, freie Leuchten und Sensoren, setupZones erzeugt vollständige Zonen im vorhandenen Schema, setupCheck fragt mit light_captain/preview die Entscheidung des Controllers ab. Für die Suche nach doppelter Steuerung liest das Panel jede eingeschaltete Automation über den HA-Befehl automation/config und vergleicht die Lichtaktionen mit Leuchten, Gruppen, Szenen, Geräten, Bereich und Etage. Treffer stehen im vorhandenen Zonenfeld guard. Gespeichert wird einmal über light_captain/save. Das optionale Feld setup legt im selben Schritt den Fortschritt ab: state mit later, trial oder done und die Namen der Zonen im Probelauf. light_captain/setup ändert nur diesen Fortschritt. Von selbst öffnet sich der Assistent nur ohne Zonen und ohne gespeicherten Fortschritt. Der Fortschritt wird nicht über Connect geteilt.

Der Admin-WebSocket light_captain/room_values liest die Snapshots der geladenen Captains nacheinander mit je zwei Sekunden Frist. Er übernimmt nur Messwerte mit Qualität ok, passender Einheit und höchstens einer Stunde Alter. Melden mehrere Captains dieselbe Größe, gilt Heating vor Shutter und 3D Captain. Mehrere Geräte eines Anbieters werden gemittelt, bei Fenstern und Heizung genügt eine aktive Meldung. Die Werte dienen nur der Anzeige. Das Panel wartet höchstens 0,6 Sekunden darauf und kommt ohne sie aus.

## Optionales Zusatzlicht

`protection.py` wertet die Zonenoptionen `protectionMode`, `smokeSensor`, `alarmPanel` und `panicEnabled` aus. Alte und neue Zonen starten mit `off`. Die Vorschau `preview` arbeitet nur mit dem aktuellen Status. Für einen neuen Schaltumfang in `live` prüft der Admin-WebSocket beim Speichern die Revision, die ausdrückliche Freigabe, die gewählten Quellen und den Ausschluss einer Zonensimulation. Änderungen an Leuchten, Meldern, Panikfreigabe oder blockierenden Automationen erfordern eine erneute Freigabe. Der Import privater Sicherungen setzt das Zusatzlicht auf `off`.

Der Controller beobachtet die gewählten Eingänge auch in manuellen Zonen. Er bearbeitet aktive Meldungen vor Modusübertragung und normalen Zonen. Die Paniktaste verwendet `light_captain/panic` mit Zone, Revision und gewünschtem Zustand. Nur Administratoren dürfen sie benutzen. Das Panel erhält Quelldetails ausschließlich über den lokalen Admin-Abruf. Connect erhält keine zusätzlichen Melderfelder, Schaltfunktionen oder Laufzeitlisten. Der bestehende V1-Status kann allgemein „Zusatzlicht“ anzeigen. Eine private Zonensicherung enthält die Konfiguration.

Die aktuelle Meldung mit erfolgreich angesprochenen Leuchten, Fehlerfristen und manueller Panik bleibt im Arbeitsspeicher. Unveränderte Freigaben bleiben bei Änderungen an anderen Zonen erhalten. Nach Neustart werden aktuelle gültige Melderzustände neu ausgewertet. Das kann bei weiterhin aktiver Meldung erneut Befehle auslösen. Eine manuelle Panik wird nicht wiederhergestellt. Es gibt keine garantierte Reaktionszeit. Laufende Dienstaufrufe und Warteschlangen in Home Assistant können die Verarbeitung verzögern.

`warnAfterMinutes` liegt zwischen 0 und 10080. Der lokale Abruf berechnet die Dauer aus dem HA-Zeitstempel `last_changed` in UTC. Nur aktive Leuchten mit gültigem Zeitstempel zählen. Ausfallzeiten und frühere Zustände werden nicht rekonstruiert.


## Präsenz und kurze Lichtabläufe

`presence.py` bündelt die UND- und ODER-Auswertung, die Zuordnung von HA-Zuständen sowie die Auswertung von Heimkehr und Orientierung. Die Felder `residents` und `guideSensors` sind bei fehlender Konfiguration leer. Beide Funktionen bleiben dann inaktiv. Die bestehende Struktur der Config Entries und die Speicherversion bleiben erhalten. Es gibt keine neue Abhängigkeit.

Der Controller ordnet eine ausgewählte Quelle direkt den betroffenen Zonen zu. Nur Automatik und Simulation registrieren diese Auslöser. Die Ereignisverarbeitung prüft alten und neuen Zustand. Ein gültiger Wechsel wartet maximal fünf Sekunden auf die Auswertung und wird dort einmalig verbraucht. Nachfolgende Zyklen erzeugen aus einem unveränderten Signal keinen neuen Start. Bei hoher Last können späte Auswertungen dadurch ausfallen.

Die optionale Zuordnung `arrivalProfiles` enthält je ausgewählter Heimkehrquelle Helligkeit und Dauer. Der Server verwirft Speicherversuche mit Profilen für nicht ausgewählte Quellen. Der Regeltest kann eine ausgewählte Quelle über `arrival_source` annehmen und liefert die Dauer in Sekunden. Das laufende Zeitfenster speichert nur die Art des Ablaufs und die Endezeit. Die Zuordnung ist Teil der privaten Konfiguration und ihrer privaten Sicherung.

Die Laufzeit verwendet die monotone Uhr des Controllers. Der vorhandene Timer weckt die Zone zum Ablauf. Das lokale Panel erhält die verbleibenden Sekunden über den Admin-Abruf. Die Auslöser ersetzen keine gemessene Raumbelegung. Der Regeltest kann mit `comfort_event` eine gültige Flanke für `arrival` oder `guide` im Entwurf annehmen. Er greift weder auf aktive Timer schreibend zu noch startet er eine Szene.

Aktive Zeiträume und wartende Ereignisse liegen ausschließlich im Arbeitsspeicher. Die Zuordnung selbst geschalteter Leuchten sichert `ownership.py`, siehe [Neustart](docs/LIGHTING_ARCHITECTURE.md#neustart). Unveränderte Zonen behalten ihre Laufzeit beim Speichern anderer Zonen. Nach einem Neustart übernimmt der Controller nur unveränderte Leuchten, die er vorher selbst eingeschaltet hatte. Jedes andere leuchtende Gerät bleibt eingeschaltet. Erst ein neuer gültiger Wechsel kann einen neuen Ablauf starten.

## Gemeinsame Regelauswertung

Zonenformular und eigenständiger Regel-Builder verwenden dieselben Funktionen `ruleEditor` und `ruleTest` im nativen Panel. Der Builder ersetzt beim Speichern nur das Regelfeld der betroffenen Zone und sendet die vorhandene Zonenrevision. Die bisherigen flachen Regeln benötigen keine Migration. Neu sind die optionalen Felder `when`, `except` und `disabled`. Ein Blatt bleibt ein Vergleich aus Entität, Attribut, Operator und Wert. Eine Untergruppe enthält `join` und `conditions`.

Die Konfiguration ermittelt alle Eingänge aktiver Regeln rekursiv. Zustands- und Attributänderungen stoßen den bestehenden Controller an. `engine.matching_rules` nutzt `builder.status` im Echtbetrieb und in der Simulation. Nur beim Admin-Aufruf `light_captain/preview` entstehen die Statusliste in Eingabereihenfolge und der paarweise Wochenvergleich. Die Vorschau hält eigene Laufzeitdaten und verwendet für angenommene Zustände temporäre Objekte. Es entstehen keine neuen Dienste, Partnerrechte oder Aufgaben im Hintergrund.

### Ereignisse und Zielzonen

`dispatch.py` validiert die optionalen Regelfelder `event`, `timing` und `targets`. Beim Konfigurieren ordnet der Controller die aktiven Regeln ihren Ereignistypen, Szenenentitäten und lokalen Lichtszenen zu. Pro HA-Ereignistyp gibt es einen Listener. Eine Neukonfiguration und das Entladen lösen die bisherigen Abonnements. Szenenentitäten nutzen die vorhandene Zustandsüberwachung. Nur Simulation und Automatik empfangen Auslöser. Die Laufzeit speichert Startzeitpunkte je Regelindex und keine empfangenen Ereignisdaten.

Der Controller verwendet die monotone Uhr und seinen vorhandenen Timer. Geänderte Zuordnungen verwerfen alte Zeitpositionen. Die ursprünglichen Regeln bleiben in der Quellzone gespeichert. `dispatch.links` erstellt beim Konfigurieren und für Entwürfe eine einstufige Zuordnung nach Zonennamen. Bis zu 50 eigene Regeln, 500 Ziele je Regel und insgesamt 100 wirksame und eigene Regeln je Zone begrenzen die Auswertung. Fehlende Verweise verhindern das Speichern. Das optionale Zonenfeld `waitLinked` ist standardmäßig aus.

Der Aufruf `light_captain/preview` nimmt optional den nullbasierten Regelindex `test_event` und die verstrichenen Sekunden `elapsed` entgegen. Der angenommene Impuls kann auch andere Regeln mit passenden Filtern treffen. Pro Ziel vergleicht der Entwurfstest nur Paare mit Beteiligung der bearbeiteten Quelle. Der Test sendet weder Ereignisse noch Gerätebefehle. Die Fortschrittsanzeige im Admin-Panel verwendet Phasen und Restzeiten aus dem Controller.

## Virtuelle Leuchten

Der Config Entry lädt die Plattform `light` nach dem Setzen von `runtime_data`. Die Plattform verwendet den HA-Rückruf zum Hinzufügen beim Start und für spätere Panelaktionen. Eine leere Installation erzeugt keine Entitäten. Schlägt die Weiterleitung beim Start fehl, entfernt der Controller Listener und Panel. Verweigert HA das Entladen, bleibt der Controller verfügbar.

Die lokale Option `virtualLights` enthält Name, Farbmodus und eine zufällige stabile Kennung je Leuchte. Die tatsächliche Entitäts-ID kommt aus der HA-Registry. Die [HA-Lichtplattform](https://developers.home-assistant.io/docs/core/entity/light/) meldet pro Leuchte genau einen unterstützten Farbmodus. Zustände liegen nur im Arbeitsspeicher. Es gibt weder Polling noch Weiterleitung von Befehlen an physische Geräte.

Der Admin-Aufruf `light_captain/virtual_light` prüft die Inventarrevision und akzeptiert genau eine Operation. Vor dem Entfernen müssen Bestätigung, Kennung, Entitäts-ID, Plattform und Config Entry übereinstimmen. Verwendungen in lokalen Optionen und erkennbaren HA-Lichtgruppen sperren die Aktion. Externe Skripte und nicht offengelegte Gruppen sind nicht vollständig prüfbar. Die Inventarliste ist vom JSON-Import getrennt. Bestehende Zonen werden beim Anlegen nicht neu konfiguriert.

Für reale Schaltsteckdosen zeigt das Panel passende Schalter zum Nachschlagen und öffnet die lokale HA-Helferverwaltung. Die Typumwandlung bleibt beim HA-Helfer `switch_as_x`. Alle vorhandenen Lichtpfade arbeiten weiterhin mit `light.*`.

## Lokale Leuchtenprofile

Die optionalen `lightProfiles` liegen nach Entitäts-ID in den Optionen des Config Entry. Der Admin-Aufruf `light_captain/light_profile` vergleicht den zuletzt gelesenen Wert `previous` mit dem gespeicherten Profil derselben Leuchte. So können verschiedene Leuchten unabhängig bearbeitet werden. Eine veraltete Bearbeitung derselben Leuchte wird abgewiesen. Die HA-Registry bleibt unverändert. Nach einer Änderung der Entitäts-ID wandert das Profil nicht automatisch mit.

Gruppen und Profile besitzen eigene Revisionen für die Wiederherstellung aus einer privaten Sicherung der Version 1. Fehlende und übersprungene Abschnitte bleiben erhalten. Die Zonenrevision schließt beide Sammlungen aus, damit Änderungen an der Darstellung keine Automatik neu starten. Vorlagen, anonyme Berichte und Connect erhalten keine Profil- oder Gruppendefinitionen.

`fixtures.energy_zone` ergänzt bei Bedarf eine temporäre Kopie der Zone um die effektiven Leistungswerte. Für die Vergleichbarkeit der Tagesreihen zählt die Kombination der verwendeten Leistungswerte. Eine Änderung von Symbol, Favorit oder Anzeigename verändert diese Zuordnung nicht.

## Manuelle Lichtgruppen

Die optionalen `lightGroups` liegen getrennt von den Zonen in den lokalen HA-Optionen. Der Admin-Aufruf `light_captain/groups` prüft die Gruppenrevision und aktualisiert diese Liste ohne Neuinitialisierung der Zonen. Der Controller behält laufende Timer. Beim Entfernen einer Gruppe bleiben Leuchten, Szenen und Räume bestehen.

`groups.expand` wertet bekannte Mitgliederlisten iterativ aus. Ein Zyklus, eine leere Mitgliederliste oder ein fremder Entitätstyp verhindert die Ausführung. In einer manuellen Gruppe werden gleiche Ziele zusammengeführt. Bei einer geänderten Auswahl der Zonenleuchten und bei der Verbrauchssumme gelten dagegen mehrdeutige Zuordnungen als Konflikt. Die Prüfung bestehender Zonenkonfigurationen verschiebt keine Leuchten. Nicht offengelegte Gruppen bleiben eine technische Grenze.

Der Admin-Aufruf `light_captain/group_run` prüft Zonen- und Gruppenrevision, verfügbare und dimmbare Ziele, betroffene Zonen und laufende Folgen vor dem HA-Dienstaufruf erneut. Ändert sich der Stand, muss die aktuelle Auswahl neu bestätigt werden. Der Aufruf nutzt den Benutzerkontext. Die Gruppen werden nur in der privaten Sicherung mitgeführt.

## Captain Connect 3.1

`connect31.py` baut den Snapshot aus denselben freigegebenen Zonen wie `connect_v3.py`. `captain_exchange.Exchange` liest geladene Partner, vergleicht einmal pro Minute und meldet Abweichungen. Der Controller fragt vor der Bewertung einer Zone `connect31.paused`. Nur die Tageslichtanfrage und die Luxgrenze bei Beschattung hängen davon ab.

## Raumbilder

`imageSource` in panel.js wählt das Bild: eigene Auswahl aus `roomImages`, Bereichsbild, dann `stockKind` nach Name, Alias und Symbol des Bereichs. Die Standardbilder sind statische WebP-Dateien der Integration. Der Bilddialog öffnet sich auch über dem Assistenten und den Bearbeiten-Ansichten und stellt deren Zustand danach wieder her. Er speichert sofort über `light_captain/room_image`.

## Größen in der Übersicht

`overview` in den Optionen kennt neben Reihenfolge und Sichtbarkeit die freien Felder `sizes` (Bereich zu s, m, l oder xl, leerer Schlüssel für Leuchten ohne Raum) und `widths` (Baustein zu third, half, wide oder full). Fehlt ein Eintrag, gilt `roomSize` oder `homeWidth` in panel.js. Auf schmalen Bildschirmen belegt jeder Baustein die volle Breite. Die Größe der Raumkacheln richtet sich nach der Breite ihres Bausteins, nicht nach dem Bildschirm.

## Lichtmanagement

`studio.py` legt eine gemeinsame Entscheidung um die vorhandene Zonenengine. Ablauf, Prioritäten, Neustartverhalten und Module stehen in [docs/LIGHTING_ARCHITECTURE.md](docs/LIGHTING_ARCHITECTURE.md). Einstellungen liegen in der Entry-Option `studio`, Protokoll, Zähler und Aufzeichnungen in einem zweiten Store `light_captain.studio.<Eintrag>`. Die neuen Seiten stehen als eigenes Modul in `frontend/studio.js` und werden vom Panel geladen. So wächst `panel.js` nur um die Einstiegspunkte.

## Umstieg und nicht erreichbare Leuchten

`handover.py` schaltet Automationen über `automation.turn_off` und `automation.turn_on` und prüft danach ihren Zustand. Reagiert eine nicht, wird alles zurückgenommen. Der Beleg liegt in der Option `handover` je dauerhaftem Zonenschlüssel aus `zoneIds`: Zeitpunkt, vorheriger Betrieb, ausgeschaltete Automationen und aus dem Konfliktschutz entfernte Einträge. Die umgestellten Automationen bleiben im Konfliktschutz `guard`. Beim Entfernen der Integration schaltet `restore` sie wieder ein. Die Suche läuft im Panel (`scanAutomations`, `automationsFor`), weil nur dort die Konfiguration der Automationen gelesen wird. `frontend/handover.js` zeigt Hinweis und Dialoge.

Im Laufzeitzustand einer Zone stehen neben `owned` drei Listen: `gone` sind gerade nicht erreichbare eigene Leuchten, `late` wartet auf ein nachzuholendes Ausschalten, `missed` hat eine Änderung verpasst. `returned` wertet sie aus, sobald eine Leuchte wieder da ist. Die normale Entscheidung bestimmt dann, ob ausgeschaltet wird. Die Listen liegen nur im Arbeitsspeicher.

## Zonen als Entitäten und Bedienung im Haushalt

`watch.py` liest aus dem Protokoll jeder Zone mit laufender Automatik, wann sie zuletzt geschaltet hat, wie oft heute und ob seit mindestens fünf Besuchen und zwölf Stunden dieselbe Regel sperrt. Das Ergebnis steht als `watch` in den Details von `light_captain/get`, nur für Administratoren. `light_captain/quiet` merkt sich in der Option `quietBlocks` je Zone den Namen der Regel, die so gewollt ist. Das Modul entscheidet und schaltet nichts, Captain Connect gibt nichts davon weiter.

`room_switch.py` schaltet die Automatik eines ganzen Raumes für Übersicht und Raumseite. Es nutzt dieselbe Pause wie das Panel (`set_hold`), erkennt Helfer, die eine Sperrregel als Schalter verwendet, und behält eine Pause, wenn sich die Leuchten einer Zone ändern. Der Zustand steht als `motion` in den Details von `light_captain/get` und `light_captain/household_overview`.

`zone_entities.py` hält Schalter (`switch.py`) und Sensor (`sensor.py`) im Gleichschritt mit den Zonen. Die Option `zoneIds` gibt jeder Zone eine feste Kennung. Zugeordnet wird zuerst nach Namen, dann nach Leuchten. Der Controller ruft nach `configure()` die Aktualisierung und nach jedem Durchlauf die Zustandsmeldung auf (`views`). Der Schalter nutzt dieselbe Pause wie das Panel (`set_hold`). Er gehört zur Kategorie Konfiguration, damit „alles aus“ in einem Raum nur Leuchten schaltet.

`household.py` ist die einzige Schnittstelle für Benutzer ohne Admin-Rechte: `light_captain/household` liefert Namen, Leuchten und Zustand, `light_captain/household_run` pausiert, setzt fort und startet freigegebene Szenen. `light_captain/household_overview` liefert die Übersicht, die Räume und auf Wunsch die Analyse, `light_captain/household_values` die Raumwerte aus Captain Connect. Alle prüfen die Option `household` und die Home-Assistant-Rechte je Leuchte. Alle übrigen Befehle verlangen weiterhin einen Administrator. `test_household.py` sichert das für jeden Befehl ab.

Die Option `householdView` (`page`: overview oder simple, `analysis`) bestimmt, was die Freigabe zeigt. Fehlt sie bei bereits freigegebener Bedienung, gilt die einfache Seite, sonst die Übersicht ohne Analyse. Die einfache Seite steht in `frontend/household.js`. Die Übersicht zeichnet `panel.js` mit demselben Code wie für Administratoren. Die Klasse `Guest` aus `frontend/household.js` tritt dabei an die Stelle von `Studio` und schickt jede Aktion über `household_run`.

Die Antwort ist gekürzt: Regeln, Namen von Sensoren und fremden Automationen, gelernte Werte, Probeläufe und nicht freigegebene Szenen fehlen. Jeder Messwert setzt das Leserecht des Benutzers für seine Quelle voraus. Verbrauchssumme und Werte aus Captain Connect haben keine einzelne Quelle und verlangen das Leserecht für alle Entitäten.

`Studio.ahead` rechnet kurz vor einer geplanten Schließfahrt nur noch mit dem Licht der eigenen Leuchten. Die Vorschau endet, sobald der Rollladen steht, der Plan sich ändert oder fünf Minuten nach der geplanten Zeit.

## Sprachen des Panels

Texte im Panel stehen auf Deutsch und Englisch. Kurze Texte stehen meist als Paar direkt im Code (`en?'English':'Deutsch'`). Alle übrigen deutschen Texte sowie Status, Begründungen und Fehlermeldungen aus Home Assistant übersetzt `panel.js` über die Liste `english`, Texte mit Zahlen über `englishParts`. `decorate()` wendet beides auf die Seite an, auch auf spätere Änderungen. `say()` gilt für Rückfragen und den CSV-Export. Gespeicherte Werte und übertragene Daten bleiben deutsch. `english.test.cjs` meldet jeden Text, der in beiden Sprachen gleich ist.
