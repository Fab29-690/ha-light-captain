# Captain Connect 3.0 für Light Captain

Hinweis: Die Versionsnummern von Light Captain in diesem Dokument stammen aus der Entwicklung vor der ersten Veröffentlichung. Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0.

## Virtuelle Leuchten

Die lokale Inventarliste wird nicht übertragen. Der Controller prüft Zustandsmarkierung und HA-Registry, auch bei bekannten Untergruppen. Bei einem Treffer wird die ganze Zone aus V1 und V3 ausgelassen. Szenenaufrufe mit `remote=true` werden abgewiesen. Damit werden Testwerte auch bei nachträglich geänderten Gruppen nicht als Raumwerte gemeldet. Verborgene Mitglieder einer fremden Gruppe lassen sich nicht erkennen. Die Vertragsschemata bleiben unverändert.

## Leuchtenprofile, Gruppen und Szeneneffekte

Die privaten Optionen `lightProfiles` und `lightGroups` sind keine Partnerdaten. Die V3-Schnittstelle bleibt unverändert. Gruppenbedienung und Profilbearbeitung sind lokale Admin-Aktionen.

Die V1-Szenenvorschau bleibt auf `id`, `level`, `color` und `kelvin` begrenzt. Bei einer zur Steuerung freigegebenen Szene enthält die vorhandene Liste `effects` für jeden Geräteeffekt zusätzlich den Text „Effekt · Entitäts-ID → Effektname“. Partner müssen die aktuelle Liste zur Bestätigung vorlegen und vollständig als `confirmed` zurückgeben. Eine veraltete Bestätigung oder ein inzwischen fehlender Effekt verhindert den Start.

## Bestand und Änderungen

Ausgangspunkt ist Light Captain 1.1.0. Der Controller liest Zonen aus den Optionen eines einzelnen Config Entry und hält Laufzeiten und Messreihen im lokalen Store. Die bisherigen Admin-WebSockets get, connect (Version 1), preview, save, run und reset_learning bleiben erhalten. Die bisherige Partnerliste erkennt drei Domains. Der Grundriss verwendet fab3d/get und ordnet Leuchten im Browser über HA-Bereiche zu. modes.py überträgt ausdrücklich konfigurierte Modi. run prüft die Freigabe und Bestätigung von Zusatzaktionen.

Für den Austausch fehlen bisher ein öffentlicher Adapter, serverseitig aufgelöste Bereichsidentitäten, Messqualität, Versionsprüfung und Änderungsereignisse. Diese Aufgaben werden getrennt von der Lichtentscheidung und den schreibenden Diensten ergänzt. Die bisherigen Aufrufe, der Store und die Regelschemata bleiben kompatibel.

## Einrichten und aktualisieren

Im Zoneneditor „Messwerte für Captain Connect 3.0 freigeben“ aktivieren und speichern. Damit werden die Leuchten und die unten aufgeführten konfigurierten Sensoren der Zone für lokale Partner lesbar. Die Freigabe umfasst auch Anwesenheit und Betriebsmodus, sofern vorhanden. Der Reiter Captain Connect zeigt Freigaben, erkannte Partner und Probleme auf Deutsch und Englisch.

Die Config-Entry-Optionen erhalten beim Validieren alter Zonen die Vorgaben `shareV3=false` und `localArea=""`. Die neuen Felder werden beim nächsten Speichern übernommen. Keine Umschreibung des Stores oder Änderung der Eintragsversion erforderlich. Die alte Freigabe `share` gilt ausschließlich für Version 1. Beim Import einer Sicherung deaktiviert das Panel beide Freigaben. Zum vollständigen Widerruf beide separat ausschalten. Andere Freigaben für Aktionen bleiben eigenständig.

## Partner anbinden

Geladene Einträge können auf dem HA-Eventloop über die öffentliche Eigenschaft `entry.runtime_data.captain_connect` gelesen werden. Den Adapter bei Reload neu ermitteln. Die Methoden von Light Captain sind synchron und führen keine Netzwerkanfragen aus. Die Diagnose akzeptiert auch asynchrone Antworten. Ein Partner darf fehlen.

```python
adapter = getattr(getattr(entry, "runtime_data", None), "captain_connect", None)
if adapter is not None:
    manifest = adapter.get_manifest()
    if manifest["connect_version"] == "3.0" and manifest["status"] == "connected":
        snapshot = adapter.get_snapshot(area_id=None)
```

Der Admin-WebSocket `light_captain/connect_v3` liefert denselben Snapshot. Ohne `area_id` werden alle freigegebenen Räume gelesen. Eine konkrete ID beschränkt das Ergebnis auf genau diesen Raum. Mit `diagnostics: true` wird stattdessen eine Partnerübersicht für die Installation zurückgegeben. Der native Adapter ist für vertrauenswürdige Integrationen im selben HA-Prozess vorgesehen. Alle lokalen Partner erhalten dieselbe Freigabe. Es gibt keine individuellen Zugriffslisten.

Die Diagnose erkennt bekannte Domains, installierte Custom Components mit der Endung `_captain` und geladene Anbieter mit öffentlichem Adapter. Sie prüft Version, Antwortformat und Aktualität. Version 1 und 2 sowie geladene Partner ohne Adapter gelten als eingeschränkt kompatibel. Unbekannte Protokollversionen werden nicht ausgelesen. Das Zeitlimit von zwei Sekunden pro Partner gilt für kooperative asynchrone Aufrufe. Synchrone Partner müssen selbst blockierungsfrei arbeiten. Kontaktzeiten gelten seit dem letzten Laden. Die Diagnose zeigt Geräteanzahl und Raumbezug, keine vollständigen Partnerantworten oder Ausnahmetexte.

## Vertrag 3.0

Die Feldlisten in [contract.json](../contracts/3.0/contract.json) werden durch ein [Manifest](../contracts/3.0/fixture.json) und einen [Snapshot](../contracts/3.0/snapshot.json) ergänzt. Zeitangaben verwenden ISO 8601 in UTC. Light Captain liefert zusätzlich die Config-Entry-ID. Die verfügbaren Fähigkeiten ergeben sich aus den freigegebenen Quellen und Lampenattributen.

Ergänzung für die Suite im Abschnitt [Gruppierte Messwerte](../CAPTAIN_CONNECT.md). Neben values wird capabilities mit strukturierter Quelle geliefert. Bei farbig eingeschalteten RGB-Leuchten kann lighting.rgb in der Einheit RGB als hexadezimale Farbangabe vorkommen.

Die Bereichszuordnung der Entität hat Vorrang vor der des Geräts. Stimmen alle Leuchten überein, gilt dieser Bereich für die Zone. Bei gemischter oder fehlender Zuordnung einen lokalen HA-Bereich auswählen. Unbekannte Bereiche werden ausgelassen und in `issues` gemeldet. Die lokale Wahl ändert keine Registry. Die tatsächliche Quellzuordnung bleibt am Wert erhalten. Abweichungen stehen in `conflicts`. Fehlende Etagen und Registry-IDs bleiben null. Pro Raum wird jede Kombination aus Entität und Fähigkeit einmal geliefert.

| Fähigkeit | Wert und Einheit |
|---|---|
| lighting.state | on oder off, state |
| lighting.brightness | aus 0 bis 255 berechnet, % |
| lighting.temperature | Farbtemperatur, K |
| lighting.target | letzte Anforderung, %, im Test mit simulated=true |
| room.occupancy | boolean |
| room.illuminance | lx |
| building.mode | bekannter Modus, state |
| energy.power | W |
| energy.consumption | kWh |

Die Herkunft steht in `source`. `kind` unterscheidet measured, calculated, estimated und requested. Light Captain exportiert derzeit keine Schätzwerte. Eine Anforderung bestätigt keine Ausführung. Der Zeitstempel basiert bei Zuständen auf der letzten HA-Meldung oder Aktualisierung. Auch unveränderte Leuchten können nach einer Stunde als veraltet gelten. Veraltete oder mehr als 60 Sekunden in der Zukunft liegende Messungen liefern null mit stale. Fehlende, nicht verfügbare oder unbrauchbare Werte liefern null mit unavailable. Partner-Snapshots dürfen höchstens fünf Minuten alt sein.

## Änderungen und Steuerung

Das Ereignis `captain_connect_updated` enthält Version, Quelle, UTC-Zeit, betroffene Bereichs-IDs, geänderte Fähigkeiten und eine Korrelations-ID. Empfänger lesen bei Bedarf erneut. Zustands- und Registry-Änderungen werden 750 ms gebündelt. Der Vergleich ignoriert reine Zeitstempeländerungen. Bei Widerruf oder Entladen können die zuvor betroffenen IDs ein letztes Mal zur Cache-Invalidierung erscheinen. Light Captain spiegelt keine Partnerereignisse zurück.

Der Regel-Builder prüft beim Empfang `schema_version` auf `3.0`, die genaue `source`, die gewählte Fähigkeit in `changed_capabilities` und optional den Bereich in `area_ids`. Eigene Meldungen von Light Captain und ein Umweg über den allgemeinen Ereignisauslöser sind ausgeschlossen. Die beiden Listen einer gebündelten Meldung belegen keine eindeutige Zuordnung der Änderung zu einem einzelnen Bereich. Bei Bedarf zusätzlich den aktuellen Zustand als Bedingung prüfen. Der Filter authentifiziert keinen Absender. Nur vertrauenswürdige lokale Ereignisquellen verwenden.

Der Adapter löst keine Dienste aus. Bestehende validierte Aktionen, manuelle Prioritäten, Sperren und Geräteschutz bleiben im Controller. Es gibt keine neue automatische Kopplung an Partnerdaten.

## Lokaler Prüfstand und offene Punkte

Die Python-Tests für Controller, Funktionen, Regeln, Gebäude, Portabilität und Connect sowie die Entscheidungs- und Profilprüfungen aus build.py bestanden. test_connect.py prüft unter anderem leere Freigaben, Bereichsfilter, Widerruf, Entladen, Versionsabweichungen, Berechtigungsfehler, veraltete Daten und synthetische Anlagen mit fünf und 500 Leuchten. Die Browserprüfungen panel.test.cjs und scale.test.cjs verwenden simulierte HA-Daten mit 390, 1024 und 1440 Pixeln Breite. Der große Paneltest umfasst 250 Zonen auf fünf Etagen.

Ausstehend sind ein realer Neustart und Reload, die Prüfung der Admin-Rechte in Home Assistant und die Gegenprobe mit separat implementierten Partneradaptern. Nach einer Umbenennung kann die bisherige Entitäts-ID ausfallen. In diesem Fall die Quelle im Zoneneditor neu zuordnen. Es erfolgt keine automatische Ersatzwahl.

## Lokale Anwesenheitsprofile

Die Felder des lokalen Zoneneditors für Heimkehr und Orientierung gehören nicht zum versionierten Datenaustausch. Die bestehende Freigabe für Raumbelegung bleibt auf die dafür konfigurierten Raumquellen beschränkt. Der Test in test_presence.py prüft die Trennung von Heimkehr und Raumbelegung sowie die V1-Ausgabe. Der V3-Vertrag und die Testdaten benötigen keine Änderung.
