# Captain Connection · Stand und Erweiterung 1.9.0

Hinweis: Die Versionsnummern von Light Captain in diesem Dokument stammen aus der Entwicklung vor der ersten Veröffentlichung. Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0.

Captain Connection ist das vorhandene Captain Connect. Es gibt kein zweites Verbindungssystem. Der Vertrag 3.0 steht in [CAPTAIN-CONNECT.md](CAPTAIN-CONNECT.md), die Fassung 3.1 in [../CAPTAIN_CONNECT.md](../CAPTAIN_CONNECT.md).

## Prüfung des Bestands

| Punkt | Ergebnis | Nachweis |
|---|---|---|
| Erkennung und Verfügbarkeit | Geladene Config Entries der Captains, Status je Partner | `connect_v3.py`, `captain_exchange.py` |
| Versionen und Fähigkeiten | `get_manifest`, Schema 3.0 und 3.1, unbekannte Felder neuerer Partner werden übergangen | `connect_v3.py`, `connect31.py` |
| Räume und Entitäten | HA-Bereiche und Registrierungskennungen, Abweichungen mit Bestätigung | `captain_exchange.py` |
| Ereignisse | `captain_connect_updated` ohne Messwerte | `connect_v3.py` |
| Befehle | Nur über HA-Dienste und mit Bestätigung, kein eigener Befehlskanal | `modes.py`, `__init__.py` |
| Veraltete Daten | Zeitangabe je Wert, Grenze beim Anzeigen und beim Verwenden | `captain_contract.py` |
| Berechtigungen | Freigabe je Zone, anfangs aus | `connect_v3.py` |
| Rückkopplung | Partner lesen Werte, Entscheidungen fallen nur im zuständigen Plugin | siehe Zuständigkeiten |

Version 1.8.0 ändert keine Felder, Einheiten, Statuswerte oder Methoden. Die gemeinsamen Dateien `captain_contract.py`, `captain_exchange.py` und `frontend/captain-deviations.js` entsprechen dem Stand mit Hausmodus aus 1.7.1, der in allen vier Plugins gleich ist.

Der Schalter für die Bewegungsautomatik je Raum (Stand 26.12.2026) nutzt nur vorhandene Felder. Partner erfahren daraus „Automatik aus“ in `light_captain/studio_scenes`. Die Namen der Helfer gibt Light Captain nicht weiter.

Version 1.9.0 ergänzt in 3.1 die Felder `room.activity`, `shutter.next_open`, `shutter.next_close` und `building.sleep` sowie im Block `house` die Angaben `modes` und `follows`. Alle vier Plugins haben dieselben gemeinsamen Dateien. Ältere Fassungen melden die neuen Felder als unbekannt und lesen alle übrigen Werte weiter.

Light Captain 1.7.0 ändert keine Felder. Welches Licht zu einem Hausmodus gehört, bleibt in Light Captain. Solange eine Szene aus Home Assistant einen Raum stellt, fehlt `lighting.target`, weil der Zielwert unbekannt ist. `lighting.state`, `lighting.brightness` und `house` melden weiter den echten Zustand.

## Zuständigkeiten

| Daten | Zuständig | Andere |
|---|---|---|
| Leuchten, Szenen, Lichtprofile, Rückkehr nach Handbedienung | Light Captain | lesen, Szenen über `scene.turn_on` |
| Rollladenposition, Beschattung, Blendschutz | Shutter Captain | lesen, Wünsche äußern |
| Heizprofile, Komfort, Sparbetrieb der Heizung | Heating Captain | lesen |
| Geometrie, Positionen im Plan | 3D Captain | lesen |
| Urlaub | jedes Plugin für sich, Abgleich über `building.vacation` | Hinweis bei Abweichung |
| Hausmodus | Auswahl in 3D Captain, seit 1.7.1 im Snapshot 3.1 unter `house` | melden den eigenen Modus, Hinweis bei Abweichung. Seit 1.9.0 kann jedes Plugin ihn übernehmen, wenn der Benutzer das dort einschaltet |

## Was Light Captain zusätzlich liest

Nur wenn der Benutzer unter Hauszustände „Urlaub und Energiesparen aus Heating Captain und Shutter Captain übernehmen“ oder in einer Zone „Rollladenstellung berücksichtigen“ einschaltet. Gelesen wird über 3.1, höchstens einmal je Minute und nach `captain_connect_updated`. Werte älter als 15 Minuten zählen nicht.

| Quelle | Feld | Verwendung |
|---|---|---|
| Shutter Captain | `shutter.position`, `shutter.shading` | Anzeige und Erklärung der Tageslichtregelung |
| Shutter Captain | `shutter.recommendation` | Hinweis auf eine geplante Fahrt |
| Shutter Captain | `shutter.next_open`, `shutter.next_close` | Zeitpunkt der nächsten Fahrt in der Erklärung |
| Heating Captain | `building.sleep` | Hauszustand Schlafen |
| Shutter und Heating Captain | `building.vacation` | Hauszustand Urlaub |
| Heating Captain | `heating.eco` | Hauszustand Energiesparen, wenn alle freigegebenen Räume sparen |

Fährt der Rollladen, wartet die Konstantlichtregelung bis zum Stillstand und regelt dann sofort nach. Dafür genügt der Zustand der Rollladen-Entität in Home Assistant. Ohne andere Captains fehlt also keine Funktion. Weichen die Zuordnungen eines Rollladens ab, pausiert nur das gemeinsame Verhalten für diesen Rollladen.

## Was Light Captain zusätzlich anbietet

`get_lighting(area_id=None)` am vorhandenen Adapter ergänzt die Snapshots. Der gleiche Inhalt steht Administratoren über `light_captain/studio_scenes` offen.

```json
{"version": 1,
 "rooms": [{"area_id": "wohnzimmer", "floor_id": "eg", "lights": ["light.beispiel"],
            "groups": [{"id": "decke", "name": "Deckenlicht", "kind": "ceiling", "lights": ["light.beispiel"]}],
            "automation": "automatic", "override": false, "profile": "Mein Tag", "unavailable": 0}],
 "scenes": [{"id": "abend", "name": "Abend", "area_id": "wohnzimmer", "active": false,
             "entity_id": "scene.abend", "lights": ["light.beispiel"]}]}
```

Enthalten sind nur freigegebene Zonen und Szenen, die der Benutzer in Home Assistant anbietet und deren Leuchten alle freigegeben sind. Personen, Sensornamen, Regeln und Fotos fehlen bewusst.

Neue Ereignisse auf dem HA-Bus: `light_captain_scene`, `light_captain_function`, `light_captain_wake`, `light_captain_home`. Bei einem Aufwachlicht mit gewählter Rollladenbeteiligung entsteht zusätzlich `light_captain_daylight_request` mit `area_id` und `reason: "wake"`. Das bisherige Ereignis mit `zone` und `cover` bleibt gleich.

## Gegenstellen in den anderen Plugins

Seit Shutter Captain 4.10.0, Heating Captain 1.7.0 und 3D Captain 1.30.0 vorhanden. Alles ist anfangs aus oder braucht eine Freigabe. Light Captain setzt keine davon voraus.

| Plugin | Gegenstelle | Nutzen |
|---|---|---|
| Shutter Captain | Reagiert auf `light_captain_daylight_request`, mit eigener Freigabe je Rollladen | Rollladen öffnet zum Aufwachlicht oder bei Tageslichtbedarf |
| Shutter Captain | Sendet den Zeitpunkt der nächsten Fahrt | Anzeige in der Erklärung. Das Licht passt sich danach noch nicht vorausschauend an |
| Shutter Captain | Reagiert auf `light_captain_function` mit `kind: "tv"`, wenn eine Szene gewählt ist | Gemeinsamer TV-Modus |
| Shutter Captain | Gibt aufgezeichnete Fahrten im Urlaub wieder | Gemeinsames Urlaubslicht |
| Heating Captain | Sendet `building.sleep`, solange die Vorgabe Nacht für alle Räume gilt | Gemeinsamer Nachtmodus |
| Heating Captain | Liest `room.activity` als Auslöser und Bedingung seiner Regeln | Gemeinsame Komfortprofile |
| 3D Captain | Liest `light_captain/studio_scenes`, nur für Administratoren | Lichtbereiche, Profil, Automatik, Handbedienung und Szenen im Plan zeigen |
| 3D Captain | Startet Szenen über `scene.turn_on` | Kein zweiter Steuerweg |

Neue Felder in 3.1 betreffen `captain_contract.py` und müssen in allen vier Plugins gemeinsam eingeführt werden.
