# Funktionsaudit · Bestand 1.7.0 und Ergebnis 1.8.0

Hinweis: Die Versionsnummern von Light Captain in diesem Dokument stammen aus der Entwicklung vor der ersten Veröffentlichung. Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0.

Bewertet wurde der Quellcode von 1.7.0, nicht die Beschreibung in README oder Menü. Der Ist-Zustand gilt für 1.7.0. Version 1.7.1 ergänzte nur den Hausmodus in Captain Connect und ist enthalten. Die Spalte Maßnahme nennt, was 1.8.0 daraus macht. Alle Dateien ohne Pfad liegen in `custom_components/light_captain/`.

Statuswerte: Vollständig vorhanden, Teilweise vorhanden, Vorhanden aber verbesserungswürdig, Nicht vorhanden, Technisch nicht unterstützt, Optionale Erweiterung.

## Bestand nach Bereichen

| Bereich | Befund in 1.7.0 | Nachweis |
|---|---|---|
| Backend | Ein Config Entry, ein Controller, reine Module für Entscheidungen. Schreibzugriffe liegen an wenigen Stellen des Controllers | `__init__.py`, `engine.py`, `logic.py`, `profiles.py` |
| Frontend | Eine native Web Component mit Shadow DOM, eigene Tokens, Hell, Dunkel und Standard | `panel.js` |
| Datenmodell | Zonen mit Voluptuous-Schema, fehlende Felder erhalten Standardwerte | `engine.py` (Schema), `fixtures.py`, `groups.py` |
| Persistenz | Entry-Optionen für Einstellungen, Store für Tageswerte, Lernen und Protokoll | `__init__.py`, `insights.py` |
| Schnittstellen | 20 Admin-WebSockets, keine REST-Endpunkte, keine HA-Dienste, keine Szenen-Entitäten | `__init__.py` |
| Ereignisse | `captain_connect_updated`, `light_captain_daylight_request` | `connect_v3.py`, `__init__.py` |
| Fehlerbehandlung | Zeitgrenzen je Dienstaufruf, Fehler je Zone getrennt, keine Zähler je Leuchte | `__init__.py` |
| Sicherheit | Alle Befehle nur für Administratoren, Schutzlicht mit eigener Freigabe | `__init__.py`, `protection.py` |
| Tests | 17 Python- und 9 Browserdateien mit künstlichen Haushalten bis 500 Leuchten | Projektordner |
| Übersetzungen | Panel zweisprachig über Wortlisten, HA-Texte in de und en | `panel.js`, `translations/` |
| Migration | Zonen über Schemastandards, private Sicherung Version 1 | `__init__.py`, `engine.py` |

## Funktionsmatrix

| Funktion | Ist-Zustand | Vollständigkeit | Betroffene Komponenten | Verbesserungspotenzial | Maßnahme | Priorität |
|---|---|---|---|---|---|---|
| Zentrale Lichtengine | Jede Zone entscheidet für sich, Szenen und Gruppen schalten direkt | Teilweise vorhanden | `engine.py`, `__init__.py` | Kein gemeinsamer Ort für mehrere Quellen je Leuchte | Neue Schleife in `studio.py` um die Zonenengine herum, neun nachvollziehbare Schritte | P0 |
| Trennung von Logik und Geräten | Entscheidung und Dienstaufruf bereits getrennt | Vollständig vorhanden | `logic.py`, `engine.py` | Fähigkeiten nur teilweise geprüft | `lamps.py` rechnet Wünsche in passende Befehle um | P0 |
| Sonnenauf- und -untergang | Sonnenhöhe aus `sun.sun` | Teilweise vorhanden | `profiles.py` | Keine Ereigniszeiten, keine Zukunft | `solar.py` rechnet lokal Höhe, Azimut, Ereignisse und Jahreszeit | P0 |
| Wetter und Außensensoren | Als Bedingung im Regel-Builder über jede Entität nutzbar | Vollständig vorhanden | `builder.py` | Keine | Keine, bewusst nicht doppelt gebaut | P2 |
| Prioritäten | Prioritäten zwischen Regeln einer Zone | Teilweise vorhanden | `engine.py`, `builder.py` | Kein Vorrang zwischen Hand, Szene, Automatik und Sonderfunktion | `arbiter.py` mit zwölf einstellbaren Stufen | P0 |
| Gültigkeitsbereiche | Zone und Zielzonen | Teilweise vorhanden | `dispatch.py` | Haus, Gebäude, Etage, Raum, Lichtbereich, Leuchte | `Studio.expand`, `studio_config.TARGET` | P0 |
| Getrennte Eigenschaften | Helligkeit und Lichtfarbe können aus verschiedenen Regeln kommen | Vorhanden, aber verbesserungswürdig | `engine.py` | Nur innerhalb einer Zone | Gewinner je Eigenschaft in `arbiter.resolve` | P0 |
| Ablauf und Wiederherstellung | Pausen und Impulse mit Dauer | Teilweise vorhanden | `__init__.py` | Kein vorheriger Zustand | Ablauf je Wunsch, gemerkter Zustand in `Studio.back` | P0 |
| Konflikterkennung | Überschneidungen von Regeln | Teilweise vorhanden | `builder.py` | Szenen, Profile, Funktionen, Schleifen | `health.conflicts` | P0 |
| Handbedienung erkennen | Abgleich mit HA-Kontext und letztem Sollwert | Vorhanden, aber verbesserungswürdig | `__init__.py` | Eigene Überblendungen konnten als Handbedienung zählen | `lamps.echo` und `lamps.origin` | P0 |
| Rückkehr zur Automatik | Zeit, bis morgen, bei leerem Raum, von Hand | Teilweise vorhanden | `__init__.py` | Betreten, Profilwechsel, Sonne, nächstes Einschalten | `releases.py` mit acht Strategien | P0 |
| Adaptive Helligkeit und Farbe | Tageskurve je Zone in Schritten von 15 Minuten | Vorhanden, aber verbesserungswürdig | `profiles.py`, `engine.py` | Nicht getrennt abschaltbar, nur linear, keine Sonnenbindung | `circadian.py`, Zuordnungen im Studio | P1 |
| Profile für Räume, Bereiche, Leuchten | Nur je Zone, Werktag und Wochenende | Teilweise vorhanden | `profiles.py` | Namen, Zuordnung, Jahreszeit, Urlaub, Schlaf | `studio_config.ASSIGNMENT` | P1 |
| Ausgeschaltete Leuchten bleiben aus | Erfüllt | Vollständig vorhanden | `engine.py` | Keine | Auch für neue Profile geprüft | P1 |
| Schwellen und Intervalle | Hysterese bei Lux, feste Schrittweiten | Teilweise vorhanden | `engine.py` | Einstellbar | Bereich „Tempo der Anpassung“ | P1 |
| Konstantlicht | Sollwert, Totband, Kalibrierfaktor, Medianfilter | Vorhanden, aber verbesserungswürdig | `engine.py` | Zwei Sensoren ohne Gewicht, kein Nacht- oder Aktivitätswert | `sensing.lux`, `setpoint`, `regulate` | P1 |
| Eigenlicht des Sensors | Faktor für den Messwert | Teilweise vorhanden | `engine.py` | Anteil der Leuchten nicht bekannt | Messung `studio_calibrate`, Tageslicht wird herausgerechnet | P1 |
| Rollladen beim Tageslicht | Zweite Luxgrenze bei Beschattung | Teilweise vorhanden | `engine.py` | Bewegung und Pläne | `Studio.shutter`, optional `partners.py` | P1 |
| Mehrere Melder | UND und ODER | Teilweise vorhanden | `presence.py` | Gewichte, Ausfall, Türkontakt | `sensing.presence` | P1 |
| Nachlauf | Feste Zeit je Zone | Teilweise vorhanden | `engine.py` | Wächst mit Nutzung, je Tageszeit, Vorwarnung | `sensing.presence`, `Studio.finish` | P1 |
| Orientierung und Nachtlicht | Vorhanden | Vollständig vorhanden | `presence.py`, `engine.py` | Keine | Unverändert | P1 |
| Lichtprofil-Editor | Kurve je Zone mit 2 bis 24 Punkten | Vorhanden, aber verbesserungswürdig | `panel.js` | Sonnenpunkte, Farbe, Vorschau, Vorlagen, Austausch | Seite „Lichtprofile“ in `frontend/studio.js` | P1 |
| Lichtbereiche im Raum | Nur manuelle Gruppen ohne Raumbezug | Teilweise vorhanden | `groups.py` | Decke, Wand, Arbeit, Akzent und weitere | Seite „Lichtbereiche“, `studio_config.GROUP` | P1 |
| Szenen | Szenen je Zone mit Helligkeit und Farbe je Leuchte, Effekte | Vorhanden, aber verbesserungswürdig | `__init__.py`, `panel.js` | Raum und Haus, Verzögerung, eigene Überblendung, Favorit, Kategorie | Seite „Szenen“, `scenes.py`. Zonenszenen bleiben | P1 |
| Dynamische Szenen | Zeitfolgen aus Zonenszenen | Teilweise vorhanden | `timeline.py` | Ablaufzeit, Rückkehr zum alten Licht | Schritte, Wiederholung und Ende in `scenes.py` | P1 |
| Farbpaletten | Nicht vorhanden | Nicht vorhanden | | | Paletten, Harmonien, Farben aus Bildern im Browser | P1 |
| HA-Szenen verwenden | Als Auslöser und Aktion im Builder | Vollständig vorhanden | `dispatch.py` | LC-Szenen in HA fehlten | `scene.py`, `services.yaml` | P1 |
| Regel-Builder: Auslöser, Bedingungen, Zeiten, Wiederholung, Vorlagen, Prioritäten, Protokoll | Bedingungsbäume, Ereignisse, Zeitachse, Zielzonen, Test | Vollständig vorhanden | `builder.py`, `dispatch.py` | Regeln kannten Szenen und Sonderfunktionen nicht | Regeln laufen als Wunsch der Zone durch `arbiter.py` | P1 |
| Captain Connect | V1, 3.0 und 3.1 mit Freigabe, Versionen, Abweichungen | Vollständig vorhanden | `connect_v3.py`, `connect31.py`, `captain_exchange.py` | Siehe [CAPTAIN_CONNECTION.md](CAPTAIN_CONNECTION.md) | Zusatzmethode `get_lighting`, Leser `partners.py` | P1 |
| Energie: Zone, Raum, Kosten, Verlauf, Prognose, Standby, gemessen und geschätzt | Vorhanden | Vollständig vorhanden | `insights.py`, `engine.py`, `fixtures.py` | Je Leuchte fehlte | Unverändert | P2 |
| Energie: Betriebsstunden und Verbrauch je Leuchte | Nicht vorhanden | Nicht vorhanden | | | `lamps.measure`, Seite „Laufzeit je Leuchte“ | P2 |
| Einsparung durch Dimmen | Nicht vorhanden | Nicht vorhanden | | | Vergleich mit gleicher Laufzeit bei Bezugshelligkeit, als Schätzung gekennzeichnet | P2 |
| 14.1 Aufwachlicht | Nicht vorhanden | Nicht vorhanden | | | `functions.wake` | P1 |
| 14.2 Mitlaufendes Licht | Nicht vorhanden | Nicht vorhanden | | | `functions.follow` | P1 |
| 14.3 Urlaubslicht | Zufällige Zeitfenster je Zone | Teilweise vorhanden | `engine.py` | Eigene Gewohnheiten | `functions.replay`, `Studio.record` | P1 |
| 14.4 Nachtweg | Orientierungslicht je Zone | Teilweise vorhanden | `presence.py` | Weg über mehrere Räume | `functions.path` | P1 |
| 14.5 Gästemodus | Fester Wert im Hausmodus | Teilweise vorhanden | `modes.py` | Nachlauf, Räume, Ende | `functions.guest` | P1 |
| 14.6 Reinigungslicht | Fester Wert im Hausmodus | Teilweise vorhanden | `modes.py` | Raum, Zeit, Rückkehr | `functions.cleaning` | P2 |
| 14.7 TV und Kino | Fester Wert im Hausmodus | Teilweise vorhanden | `modes.py` | Medienspieler, Rückkehr | `functions.tv` | P1 |
| 14.8 Alarmlicht | Zusatzlicht bei Rauch, Alarm und Panik | Vorhanden, aber verbesserungswürdig | `protection.py` | Eigene Alarmszenen | `functions.alarm`. Das bestehende Zusatzlicht hat weiter Vorrang | P1 |
| 14.9 Lichtsignale | Nicht vorhanden | Nicht vorhanden | | | `functions.notify` | P2 |
| 14.10 Diagnose | Nicht erreichbare Geräte, Dauerlicht | Teilweise vorhanden | `panel.js`, `__init__.py` | Fehlerzähler, alte Werte, Flattern | `health.py`, Seite „Hinweise“ | P1 |
| 14.11 Fähigkeiten erkennen | Teilweise bei Effekten und Farbe | Teilweise vorhanden | `fixtures.py`, `profiles.py` | Einheitlich | `lamps.abilities`, `lamps.convert` | P0 |
| 14.12 Simulator | Test eines Regelentwurfs | Teilweise vorhanden | `builder.py` | Ganzes Haus | `simulator.py` mit dem echten Entscheidungscode | P1 |
| 14.13 Konfliktmanager | Regelpaare | Teilweise vorhanden | `builder.py` | Alles Weitere | `health.conflicts` mit Ursache und Vorschlag | P1 |
| 14.14 Entscheidungen erklären | Begründung je Zone und Regel | Vorhanden, aber verbesserungswürdig | `panel.js`, `engine.py` | Priorität, Verworfenes, Ende der Pause | `studio_explain`, Protokoll mit Aufbewahrung | P1 |
| 14.15 Sicherung | Vollständiger Export, Import ersetzt alles | Teilweise vorhanden | `__init__.py`, `panel.js` | Auswahl, Vorschau | `studio_import`, Seite „Sichern“ | P2 |
| 14.16 Vorlagen | Regelvorlagen | Teilweise vorhanden | `panel.js` | Fertige Lösungen | `library.py` mit 13 Vorlagen | P2 |
| Raumaktivitäten | Nicht vorhanden | Nicht vorhanden | | | `studio_config.ACTIVITY`, Auswahl im Raum | P2 |
| Hausaktionen | Hausmodus für Zonen | Teilweise vorhanden | `modes.py` | Alles aus, Ausnahmen | `Studio.run_home` mit sieben Aktionen | P2 |
| Empfehlungen | Lernvorschläge für Werte | Teilweise vorhanden | `insights.py` | Hinweise aus Messwerten | `health.advice`, ändert nichts | P2 |
| Standort, Zeitzone, Sommerzeit | Lokale HA-Zeit | Vollständig vorhanden | `__init__.py` | Keine | Umstellungstage in `test_studio_core.py` geprüft | P0 |
| Zertifizierte Alarm- oder Notbeleuchtung | Nicht vorgesehen | Technisch nicht unterstützt | `protection.py` | Keine | Hinweis in Oberfläche und Anleitung | |
| Mehrere Fotos je Raum | Ein Bild | Optionale Erweiterung | `panel.js` | | Nicht Teil dieses Auftrags | |

## Ergebnis Soll und Ist

| Abschnitt | Stand in 1.8.0 | Offen |
|---|---|---|
| 4 Engine | Umgesetzt | |
| 5 Prioritäten und Handbedienung | Umgesetzt | Home Assistant nennt die Quelle nicht immer. Wandschalter, Sprache und App sind dann nicht unterscheidbar, werden aber als Bedienung von Hand erkannt |
| 6 Adaptives Licht | Umgesetzt | Der Raumtyp wählt kein Profil von selbst. Dafür gibt es Vorlagen |
| 7 Tageslicht | Umgesetzt | Abgleich mit einem echten Messgerät |
| 8 Anwesenheit | Umgesetzt | Personen und Tracker gelten für das Haus und als Melder, eine Ortung im Raum liefert Home Assistant damit nicht |
| 9 Lichtprofile | Umgesetzt | |
| 10 Szenen, Paletten, HA-Szenen | Umgesetzt | |
| 11 Regel-Builder | Geprüft und angebunden | |
| 12 Captain Connect | In Light Captain umgesetzt | Rollladenfahrt zum Wecken, gemeinsamer TV-Modus, gemeinsames Urlaubslicht und 3D-Anzeige brauchen Änderungen in den anderen Plugins |
| 13 Energie | Umgesetzt | Verbrauch je Leuchte ist aus der Nennleistung berechnet, nicht gemessen |
| 14.1 bis 14.16 | Umgesetzt | Ein Zirkel über fremde Automationen lässt sich nicht erkennen |
| 15 Komfort | Umgesetzt | |
| 16 Oberfläche | Umgesetzt, ein neuer Menüpunkt „Szenen & Profile“ | |
| 17 Qualität | Umgesetzt | Dauerlauf mit echten Geräten |
| 18 Migration | Umgesetzt | |
| 19 Tests | Umgesetzt mit künstlichem Home Assistant | Echtes Home Assistant und gemeinsamer Verbundtest, siehe [TESTING.md](../TESTING.md) |
| 21 Dokumentation | Umgesetzt | |
