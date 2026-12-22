# Umsetzungsplan 1.8.0

Hinweis: Die Versionsnummern von Light Captain in diesem Dokument stammen aus der Entwicklung vor der ersten Veröffentlichung. Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0.

Der bisherige Stand der Phasen steht weiter in [../IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md). Dieses Dokument beschreibt den Ausbau zum Lichtmanagement auf Grundlage von [FEATURE_AUDIT.md](FEATURE_AUDIT.md).

## Grundsätze

1. Die Zonenengine bleibt. Neue Quellen stellen nur Wünsche, eine Stelle entscheidet.
2. Ohne neue Einstellungen ist das Verhalten gleich. Die Prüfung `Studio.empty` überspringt dann alle neuen Schritte.
3. Alles Neue liegt in einer eigenen Option `studio`. Zonen, alte Sicherungen und Captain Connect sehen diese Schlüssel nicht.
4. Sonderfunktionen starten ausgeschaltet oder im Probelauf. Profile gelten erst nach Zuordnung und Freigabe, Hausaktionen erst nach Freigabe.

## Phasen

| Phase | Inhalt | Dateien | Prüfung | Stand |
|---|---|---|---|---|
| 0 | Ist-Soll-Abgleich | dieses Verzeichnis | Quellcode 1.7.0 | Abgeschlossen |
| 1 | Prioritäten, Konflikte, Handbedienung, Fähigkeiten | `arbiter.py`, `releases.py`, `lamps.py`, `studio.py` | `test_studio_core.py`, `test_studio.py` | Abgeschlossen |
| 2 | Profile, Tageslicht, Anwesenheit | `solar.py`, `circadian.py`, `sensing.py` | `test_studio_core.py`, `test_studio.py` | Abgeschlossen |
| 3 | Lichtprofil-Editor, Szenen, Paletten | `scenes.py`, `scene.py`, `frontend/studio.js` | `studio.test.cjs` | Abgeschlossen |
| 4 | Sonderfunktionen, Aktivitäten, Hausaktionen, Vorlagen | `functions.py`, `library.py` | `test_studio.py` | Abgeschlossen |
| 5 | Captain Connect | `connect31.py`, `connect_v3.py`, `partners.py` | `test_studio_connect.py`, `check.mjs` | Abgeschlossen, Verbundtest offen |
| 6 | Laufzeiten, Hinweise, Simulator, Erklärung | `health.py`, `simulator.py`, `lamps.py` | `test_studio.py`, `studio.test.cjs` | Abgeschlossen |
| 7 | Migration, Gesamttests, Dokumentation | `studio_config.py`, `test_release.py` | alle Testreihen | Abgeschlossen |

## Abweichungen von der vorgeschlagenen Reihenfolge

- Fähigkeiten, Protokoll und Erklärung entstanden schon in Phase 1. Prioritäten lassen sich ohne sie nicht prüfen.
- Die Oberfläche folgte nach den Hintergrundteilen der Phasen 1 bis 6 in einem Zug. So nutzen alle Seiten dieselben Formularbausteine.
- Captain Connect wurde vor der Oberfläche geprüft, damit kein Feld nachträglich geändert werden musste.

## Danach sinnvoll

1. In einer echten Installation im Probelauf beobachten, dann einzelne Funktionen freigeben.
2. Ergänzungen in Shutter, Heating und 3D Captain nach [CAPTAIN_CONNECTION.md](CAPTAIN_CONNECTION.md).
