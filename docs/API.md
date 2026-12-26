# Schnittstellen

Alle WebSocket-Befehle sind Administratoren vorbehalten. Schreibende Befehle vergleichen eine Revision und lehnen veraltete Stände ab.

## Neue WebSocket-Befehle

| Befehl | Felder | Antwort |
|---|---|---|
| `light_captain/studio` | `view`: full, runtime oder log | Einstellungen, Laufzeit, Fähigkeiten der Leuchten, Vorlagen |
| `light_captain/studio_save` | `revision`, `changes` nach Abschnitten | Neue Revision |
| `light_captain/studio_import` | `revision`, `data`, `sections`, `merge`, `apply` | Vorschau der Änderungen, mit `apply` auch gespeichert |
| `light_captain/studio_run` | `action`, `key`, `active`, `area`, `hours`, `minutes` | Ergebnis |
| `light_captain/studio_preview` | `scene` und `step` oder `profile`, `minute`, `lights`, dazu `seconds` | Leuchten der Vorschau. Der alte Zustand kehrt zurück |
| `light_captain/studio_curve` | `profile`, `date` | Verlauf in 15 Minuten, Sonnenzeiten |
| `light_captain/studio_capture` | `lights` | Aktuelles Licht als Szeneneinträge |
| `light_captain/studio_explain` | `entity_id` | Gründe, Prioritäten, Verworfenes, Verlauf |
| `light_captain/studio_simulate` | Datum, Zeit, Sonnenhöhe, Zustände, Ausfälle, Szene, Funktion | Erwartete Befehle, ohne zu schalten |
| `light_captain/studio_check` | | Hinweise und Empfehlungen |
| `light_captain/studio_energy` | `month` | Laufzeit, berechneter Verbrauch, geschätzte Einsparung |
| `light_captain/studio_calibrate` | `zone`, `settle` | Anteil der Leuchten am Sensorwert |
| `light_captain/studio_draft` | `template`, `values` | Geprüfter Entwurf einer Vorlage, nicht gespeichert |
| `light_captain/studio_scenes` | | Freigegebene Räume und Szenen für andere Captains |

`action` in `studio_run`: scene_start, scene_stop, function_start, function_stop, state, activity, home, shortcut, release, zone_release, preview_stop. Bei `shortcut` ist `key` die Kennung des Schnellzugriffs. Die Schnellzugriffe stehen im Abschnitt `shortcuts`, Reihenfolge und ausgeblendete Knöpfe im Abschnitt `quick` von `studio_save`.

Fehler tragen einen Code: unloaded, stale, invalid, refused, empty, date, missing, busy, sensor, stopped, range.

Die 20 ursprünglichen Befehle bleiben unverändert.

Für alle Benutzer nach der Freigabe unter Bedienung im Haushalt: `light_captain/household` (optional `language`), `light_captain/household_overview` (optional `language`, `view`: overview, analysis), `light_captain/household_values`, `light_captain/household_run` (`action`: pause, resume, preset, scene, scene_stop, home, shortcut, automation, dazu `zone`, `key`, `mode`: timed, day, manual, bei automation `zones` und `active`) und `light_captain/studio_scenes`. Nur für Administratoren: `light_captain/household_release` (`enabled`, optional `page`: overview, simple, und `analysis`). Die Antwort nennt `enabled`, `page` und `analysis`. `light_captain/get` liefert den Stand als `household` und `householdView`. Ist die einfache Seite gewählt, antwortet `household_overview` nur mit `page`.

Nur für Administratoren: `light_captain/room_automation` (`zones` mit Zonennamen, `active`, optional `alone` für eine einzelne Zone). Zonen im Probelauf werden abgelehnt. Die Details in `light_captain/get` nennen je Zone `motion` mit `on` und `helpers`, ohne laufende Automatik ist `motion` leer.

Nur für Administratoren: `light_captain/handover_take` (`revision`, `zones` mit `name`, `off`, `keep`) und `light_captain/handover_back` (`revision`, `keys`). `light_captain/get` enthält dazu `handover` mit `zones` (`key`, `ready`, `record`) und `left` für gelöschte Zonen. Die Antwort auf `handover_back` nennt Automationen, die es nicht mehr gibt.

## Dienste

| Dienst | Felder |
|---|---|
| `light_captain.activate_scene` | `scene` (Name oder Kennung), optional `minutes` |
| `light_captain.stop_scene` | optional `scene`, sonst alle |
| `light_captain.start_function`, `light_captain.stop_function` | `function` |
| `light_captain.set_house_state` | `state`: sleep, vacation, guest, eco, dazu `active`, optional `hours` |
| `light_captain.set_activity` | `area`, optional `activity`. Ohne Aktivität endet die laufende |
| `light_captain.home_action` | `action`: all_off, leave, arrive, night, morning, vacation, guest |
| `light_captain.release_override` | optional `light`, sonst alle |

Dienste unterliegen denselben Regeln wie das Panel. Eine nicht freigegebene Hausaktion wird abgelehnt.

Für Benutzer ohne Admin-Rechte gilt die Freigabe unter Bedienung im Haushalt. Ohne sie endet der Aufruf mit `unauthorized`. Mit ihr sind nur Szenen mit „In Home Assistant als Szene anbieten“ und nur Leuchten erlaubt, die der Benutzer schalten darf. Hauszustände und Hausaktionen brauchen das Recht auf alle Leuchten. Automationen laufen ohne Benutzer und sind nicht eingeschränkt. Ein Skript läuft mit den Rechten des Benutzers, der es startet.

## Entitäten

Szenen mit „In Home Assistant als Szene anbieten“ erscheinen als `scene.*`. Ohne diese Auswahl entsteht keine Entität.

Je Zone gibt es `sensor.*` „Lichtstatus“ mit den Zuständen ready, on, trial, paused, override, scene, blocked, conflict, fault, extra_light und manual sowie den Attributen reason, automation, light, brightness, color_temp_kelvin, occupancy, unavailable_lights und paused_until. Zonen mit Automatik oder Probelauf haben zusätzlich `switch.*` „Automatik“.

## Ereignisse

| Ereignis | Daten |
|---|---|
| `light_captain_scene` | `id`, `name`, `phase`: start oder end |
| `light_captain_function` | `id`, `name`, `kind`, `phase` |
| `light_captain_wake` | `id`, `name`, `phase`: start oder full |
| `light_captain_home` | `action` |
| `light_captain_daylight_request` | wie bisher `zone` und `cover`, beim Aufwachlicht `area_id` und `reason` |
| `captain_connect_updated` | unverändert |
