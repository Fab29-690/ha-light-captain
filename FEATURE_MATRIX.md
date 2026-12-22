# Funktionsmatrix · Obsidian Gold

Connect 3.0 unterstützt die Live-Diagnose von 3D Captain unter der HA-Kennung `fab3d`. Die vorhandene Raumansicht und die bisherige Schnittstelle für Lichtzonen bleiben verfügbar. Freigaben für Licht, Geometrie, Heizung und Rollläden werden getrennt verwaltet.

Die Connect-Diagnose unterstützt die gruppierten Angaben für Zustand und Position von Shutter Captain 4.6.1. Für reine Statusfreigaben sind weder Fahrrechte noch automatische Beschattung nötig.

Die ausführliche Bewertung steht in [docs/FEATURE_AUDIT.md](docs/FEATURE_AUDIT.md).

Vollständig bedeutet im angegebenen Teilumfang lokal getestet. Es liegt keine Freigabe für eine reale Anlage vor.

| Phase | Stand | Vorhanden und ergänzt | Ausstehend |
|---|---|---|---|
| 1 Bestand | Vollständig im Projekt | Module, HA-Optionen, Zugriff, Panel, Tests und lokaler 3D-Adapter geprüft | Gegenprüfung mit Heating und Shutter bei vorliegenden Quellen |
| 2 Design | Teilweise implementiert | Tokens, Hell/Dunkel/Standard, gemeinsame Captain-Gestaltung, aufklappbare Navigation, Vollbild, Raumkacheln in vier Größen, Bausteine in vier Breiten, responsive Filter | Einheitliche Übersetzung |
| 3 Raumfotos | Vollständig im Einzelbildumfang | 14 Standardbilder nach Raumname, Auswahl auch im Einrichtungsassistenten, HA-Bild, Upload, Austausch, Vorschau, Zoom, Position, Ton, Ausblenden, bestätigte Löschung, drei Ansichten | Optionale Mehrfachbilder und automatischer Wechsel |
| 3a Raumseite | Vollständig | Einzel- und Mehrfachauswahl von Leuchten, Farbkreis, Farbfelder, genaue Farbe, Weißton, Effekte, Übergang, Szenen aus dem aktuellen Licht, Werte aus Captain Connect oder HA-Bereichssensoren, Ausblenden von Leuchten, Szenen und Werten | Eigene Reihenfolge der Leuchten |
| 3b Einrichtung | Lokal implementiert und getestet | Assistent in vier Schritten mit Vorschlägen und Erklärungen, Suche nach doppelter Steuerung, Probelauf und Umschalten auf Automatik | Prüfung in einer echten Installation, Erkennung von Node-RED und Skripten |
| 3 Dashboard | Teilweise implementiert | Räume nach HA-Bereichen, Bearbeiten-Modus mit Speicherung in Home Assistant, Räume und Zonen schalten, Modi, neun Register pro Zone, Warum | Alle Zonen eines Bereichs in gemeinsamen Registern, eigene frei belegbare Aktionen und weitere Kennzahlen |
| 4 Geräte | Lokal implementiert | Gerätesuche, HA-Bereiche, Zonen, Schalten, Dimmen, RGB, Kelvin, Übergänge, Effekte, Leuchtenprofile, unabhängige Lichtgruppen, Favoriten, virtuelle HA-Leuchten und Zugang zum HA-Schalterhelfer | Auf echter HA-Installation Registry, Schalterhelfer und Gerätefähigkeiten prüfen |
| 5 Entscheidungen | Teilweise implementiert | Getrennte Freigabe und Lichtwerte, Vorrang für Zusatzlicht mit 100 und 90, unterdrückte Regeln, Leuchten- und Zonendialog, dauerhafte Zonenpausen, zwölf einstellbare Prioritäten je Leuchte und Eigenschaft | Rechte pro Einzelgerät |
| 6 Präsenz | Teilweise implementiert | UND und ODER, Nachlauf, Sensorwechsel, Ausfallprüfung, Heimkehrprofile für Personen, Tracker und virtuelle Auslöser, erste Heimkehr, getrennte Auskunft zu Gebäude, Bewegung, Kontakt und Belegung, gewichtete Melder, wachsender Nachlauf und Türkontakt | Benannte Aufenthaltszonen und reale Trackerwechsel prüfen |
| 7 Adaptiv | Teilweise implementiert | 24-Stunden-Editor, 2 bis 24 Stützpunkte, Tages- und Wochenendkurven, Zeit- und Sonnenmarker, benannte Profile mit Sonnenpunkten, Jahreszeiten und Zuordnung | Prüfung im Alltag |
| 8 Tageslicht | Teilweise implementiert | Zwei Sensoren, geführte Kalibrierung, optionaler Median, Regelgrenzen, Sperren und Stundenverlauf | Abgleich mit realem Referenzmessgerät und Langzeitprüfung |
| 9 Szenen | Teilweise implementiert | 11 Vorlagen, Zeitabläufe aus Lichtszenen, Geräteeffekte, Vorschau, Wiederholung, Pause, Fortsetzen und Stopp, Szenen für Raum und Haus mit Abläufen, Farbpaletten und HA-Szenen | Getrennte Szenenbilder |
| 10 Regeln | Lokal implementiert und getestet | Grafischer Builder, Zeit, Zustände, HA- und Lichtszenen, externe und Connect-Ereignisse, UND/ODER, Ausnahmen, Vorlagen, Prioritäten, interaktive Zeitachse, Wiederholungen, weitere Zielzonen und Konflikttest | Praxistest der neuen Version mit Partnerereignissen, Neustart und konkurrierenden Steuerungen |
| 11 Energie | Teilweise implementiert | Kosten, Verbrauch heute, Schätzung mit individuellen Leistungswerten, Erkennung bekannter Gruppenüberschneidungen und 7-Tage-Prognose, Laufzeit und berechneter Verbrauch je Leuchte | Nicht offengelegte Gruppenzuordnungen, Modellgenauigkeit und Prognosegüte im realen Betrieb prüfen |
| 12 Komfort | Teilweise implementiert | Heimkehr, Orientierungslicht, Nacht, Abwesenheit, Urlaub, Modi, Offline-Warnungen, Paniklicht, Rauch- und Alarmreaktion mit Vorschau, Dauerlicht-Hinweis, elf Sonderfunktionen, Raumaktivitäten, Hausaktionen, Schalter und Lichtstatus je Zone, Seite für den Haushalt, Licht vor der Schließfahrt des Rollladens, Umstiegshilfe je Zone und nachgeholtes Ausschalten nicht erreichbarer Leuchten | Reale Neustart- und Ausfallprüfung, Laufzeiten bei verzögerten Dienstaufrufen |
| 13 Connect | Implementiert und im HA-Testkern geprüft | V1, V3.0, V3.1 mit allen vier Captains, Abweichungen, Bestätigung und Pause | Prüfung in einer echten Installation |
| 14 Qualität | Teilweise implementiert | Automatisierte Python- und Browserprüfungen mit fünf und 500 simulierten Leuchten | HA-Lebenszyklus, echte Geräte, Last- und Langzeittest im Betrieb |

Als fehlerhaft erkannt und korrigiert wurden die unvollständige Übernahme gruppierter Partnerdaten und vorübergehend unlesbare Buttons beim Themewechsel. Ein abgebrochener Upload nach erfolgreicher HA-Speicherung kann eine unzugeordnete Datei hinterlassen. Die Benutzerschnittstelle kann fremde Verwendungen von Bildlinks nicht vollständig erkennen.
