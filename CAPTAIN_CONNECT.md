# Captain Connect · Integration der Suite

Der Einrichtungsassistent bietet die Freigabe nur an, wenn ein weiterer Captain geladen ist. Sie ist anfangs aus. Beim Anhaken setzt er je Zone shareV3 und localArea. Datenfelder, Ereignis und Methoden bleiben unverändert.

## Captain Connect 3.1

`captain_contract.py`, `captain_exchange.py` und `frontend/captain-deviations.js` sind in allen Plugins gleich und werden nur gemeinsam geändert. `connect31.py` enthält die Light-Captain-Seite. Der Adapter bietet zusätzlich `get_snapshot_v31(area_id=None)`. Die Freigabe je Zone gilt für beide Formate.

Gesendet werden lighting.state, lighting.brightness, room.occupancy, room.illuminance, energy.power, energy.consumption, building.vacation, device.area für Leuchten und Rollladen sowie shutter.recommendation „open“, solange die Automatik einer Zone Tageslicht wünscht. Eine Simulation sendet keinen Wunsch. Das zugeordnete Thermostat dient der Anzeige und wird deshalb nicht als Zuordnung gemeldet.

`light_captain/connect_deviations` liefert Administratoren die Abweichungen und speichert mit signature und accepted eine Bestätigung in den Optionen unter connectAccepted. Ohne freigegebene Zone wird nichts gelesen oder verglichen.

Ab 1.9.0: Ist die Automatik eines Raumes ausgeschaltet, meldet `light_captain/studio_scenes` für ihn `automation` „manual“ und kein `override`. Während einer Pause entfällt `shutter.recommendation`. Felder, Werte und Version bleiben gleich.

Ab 1.8.0: 3D Captain ab 1.40.0 kann im Block `house` das optionale Feld `until` senden, die Rückkehr aus dem Urlaub in UTC. Light Captain zeigt sie an und sendet sie zurück, wenn es den Urlaub übernommen hat. Das Licht ändert sich dadurch nicht. Ältere Versionen überlesen das Feld, die Version bleibt 3.1.

## Captain Connect 3.0

Bei 3D Captain ist `fab3d` die Anbieterkennung. Eine Freigabe der Raumfläche benötigt eine eindeutige HA-Bereichszuordnung im aktiven Plan. Nur freigegebene Räume werden angeboten. Die Detailfreigabe für weitere Geometriedaten bleibt separat. Das Freigeben erteilt keine Steuerrechte. In Light Captain bleibt die bisherige Schnittstelle für die ältere 3D-Ansicht unabhängig von Connect 3.0 verfügbar.

Für einen ersten Test die Lesefreigabe passender Lichtzonen, die Basisfreigabe von Heating Captain und die Zustandsfreigabe einzelner Rollläden auswählen. Die Fähigkeiten `shutter.state` und `room.temperature` können in einer Simulationszone geprüft werden. Schon eine Änderung der Freigabe kann eine Meldung erzeugen. Ein tatsächlicher Positionswechsel lässt sich daraus allein nicht ableiten.

Der grafische Regel-Builder kann auf eine ausgewählte Änderung über Captain Connect 3.0 reagieren. Partner und Fähigkeit sind erforderlich, ein Bereich ist optional. Ohne Partner bleiben lokale Auslöser verfügbar. Regelbäume, Ausnahmen, Testwerte, Verknüpfungen, Zeitabläufe und Konfliktberichte bleiben außerhalb der Connect-Verträge. Durch die Auswahl erhält der Partner keine Steuerrechte.

Zonen mit virtuellen Light-Captain-Leuchten bleiben lokal. Das gilt auch für gemischte Zonen und erkennbare Mitglieder verschachtelter HA-Lichtgruppen. Die von HA aus Schaltern erzeugten realen Leuchten können wie andere physische Leuchten ausdrücklich freigegeben werden.

Leuchtenprofile und manuelle Lichtgruppen bleiben lokal. Partner erhalten keine neuen Steuerrechte. Bei ausdrücklich freigegebenen und steuerbaren V1-Szenen nennt die vorhandene Bestätigungsliste auch die enthaltenen Geräteeffekte.

Die [technische Dokumentation](docs/CAPTAIN-CONNECT.md) beschreibt Versionen, Rechte, Ereignisse und Grenzen. Die Integration bleibt ohne Partner nutzbar. Es gibt keine eigene 3D-Engine.

Zusätzlich zur bisherigen Liste rooms[].values enthält ein Raum jetzt capabilities. Dort verweist jeder Fähigkeitsname auf Messungen mit value, unit, kind, measured_at, quality und einer strukturierten source. Diese enthält plugin_id, config_entry_id und verfügbare Entitäts- und Gerätekennungen. Aktive RGB-Leuchten können lighting.rgb als hexadezimale Farbangabe liefern. Simulierte Ziele bleiben im bisherigen Format ausdrücklich markiert. Sie werden nicht in die gruppierten Live-Werte übernommen.

Die Diagnose liest auch rein gruppierte Antworten von 3D Captain. Bei berechneten Geometrien ohne Messzeit erfolgt die Aktualitätskontrolle über den Snapshot. Die lokale Prüfung des dortigen Lesecodes akzeptierte die gruppierten Werte. Die zusätzlichen Light-Captain-Felder können bei externen Validatoren mit einem strikten Verbot weiterer Felder abgewiesen werden. Ein gemeinsames endgültiges JSON-Schema ist offen.

Es werden keine Fotoverweise, Benutzerfotos oder Upload-Daten an Partner gesendet. Die bisherigen Freigaben bleiben getrennt. Das Hinzufügen einer Partnerintegration erteilt keine Steuerrechte.

Heimkehr und Orientierungslicht liefern keine neuen Connect-Felder. Personen, Tracker, Auslöserlisten, der Gebäudestatus und die Restzeit bleiben lokal. V1 beschreibt die Entscheidung allgemein als Automatik. V3 behält die vorhandenen Quellen für Raumpräsenz und Lichtwerte. Eine Heimkehr erzeugt keine künstliche Raumbelegung und kein Ereignis für den Rollladen. Eine freigegebene Leuchte kann weiterhin ihren geänderten Istwert und ihr angefordertes Ziel melden.

Die Raumseite zeigt freigegebene Werte der anderen Captains: room.temperature, room.humidity oder room.climate, heating.target, heating.demand, window.state und shutter.state. Light Captain steuert darüber weder Heizung noch Rollläden. Die gewählte Raumansicht wird nicht über Connect geteilt. Nach der Freigabe unter Bedienung im Haushalt sehen auch Benutzer ohne Admin-Rechte diese Raumwerte, sofern sie in Home Assistant alle Entitäten lesen dürfen. Die Felder und Freigaben von Captain Connect ändern sich dadurch nicht.

## Ergänzung

`get_lighting(area_id=None)` liefert zusätzlich Lichtbereiche, Profil, Automatikstatus, Handbedienung und freigegebene Szenen. Bestehende Felder und Methoden bleiben gleich. Prüfung, Zuständigkeiten und nötige Ergänzungen der anderen Plugins stehen in [docs/CAPTAIN_CONNECTION.md](docs/CAPTAIN_CONNECTION.md).
