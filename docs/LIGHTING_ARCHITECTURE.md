# Architektur der Lichtsteuerung

## Ablauf eines Durchgangs

Ein Durchgang startet durch ein Ereignis (Sensor, Leuchte, Bedienung) oder spätestens nach zehn Sekunden durch den vorhandenen Timer des Controllers.

| Schritt | Aufgabe | Ort |
|---|---|---|
| 1 | Eingänge lesen: Zeit, Sonne, Hauszustände, Sensoren, Partner | `studio.Env`, `Partners.refresh` |
| 2 | Werte prüfen: Verfügbarkeit, Einheit, Ausfall | `sensing.usable`, `sensing.lux`, `sensing.presence` |
| 3 | Wünsche sammeln: Szenen, Sonderfunktionen, Profile, Handbedienung, Zonen | `Studio.collect`, `Studio.zone_requests` |
| 4 | Vorrang und Konflikte auflösen | `arbiter.resolve` |
| 5 | Sollzustand je Leuchte bilden | `arbiter.command`, `Studio.decide` |
| 6 | Fähigkeiten und Grenzen der Leuchte beachten | `lamps.convert` |
| 7 | Unnötige Änderungen verwerfen | `Studio.changed`, `Studio.adapt`, `Studio.finish` |
| 8 | Gleiche Befehle zusammenfassen und senden | `Studio.send` |
| 9 | Ergebnis und Grund festhalten | `Studio.log` |

Die Zonenengine aus `engine.py` läuft zwischen `Studio.begin` und `Studio.apply`. Bevor eine Zone sendet, fragt der Controller `Studio.arbitrate`. Hält eine höhere Anforderung die Leuchte, sendet die Zone nicht. Ihr letzter Wunsch bleibt gemerkt und gilt, sobald die Anforderung endet.

## Wünsche

Ein Wunsch hat Schlüssel, Klasse, Name, Ziele mit Werten, Priorität, Bereich, Startzeit und optional ein Ende. Er beansprucht nur die Eigenschaften, die er nennt: Ein und Aus, Helligkeit, Farbe, Effekt. So kann ein Profil die Lichtfarbe führen, während eine Regel die Helligkeit bestimmt.

| Priorität | Klasse | Quelle |
|---:|---|---|
| 100 | alarm | Alarmlicht |
| 95 | emergency | Zusatzlicht der Zonen |
| 90 | manual | Bedienung von Hand |
| 85 | mode | Sonderfunktionen |
| 80 | scene | Szenen |
| 75 | night | Nachtlicht der Zone, Profile für den Schlafmodus |
| 70 | resident | Heimkehr und Hausmodus |
| 60 | presence | Anwesenheit der Zone |
| 50 | adaptive | Lichtprofile |
| 40 | daylight | Konstantlicht |
| 30 | eco | Energiesparen |
| 10 | base | Grundeinstellung |

### Licht je Hausmodus

`house_light.py` übersetzt den Abschnitt `modes` der Studio-Einstellungen: Modus → Raum (HA-Bereich) oder `*` → `kind` (`values`, `scene`, `off`), `level`, `kelvin`, `color`, `lights`, `scene`, `now`. `Studio.tune` legt das Ergebnis als `house` in die Zone, `engine.evaluate` entscheidet damit über Einschalten, Helligkeit und Begründung. Ein eigener Eintrag des Raumes geht vor Regeln mit fester Helligkeit, `*` nicht. Sperrregeln und Schutz gehen immer vor, außer bei `now`, denn das Wählen eines Modus ist eine Bedienung von Hand. Eine Szene aus Home Assistant gilt für den ganzen Raum. Ihre Werte sind nicht lesbar, deshalb fehlt solange `lighting.target` in Captain Connect.

Bei gleicher Priorität gewinnt der engere Bereich (Leuchte vor Lichtbereich, Zone, Raum, Etage, Gebäude, Haus), dann der neuere Wunsch, dann der Schlüssel. Das Ergebnis ist damit immer gleich. Alarm und Notfall müssen über allen anderen Stufen liegen, sonst lehnt `arbiter.check_priorities` das Speichern ab. Energiesparen ist eine Obergrenze und wirkt nur auf automatische Werte.

Das bestehende Zusatzlicht (`protection.py`) steht außerhalb dieser Schleife. Ist es aktiv, lässt das Studio die Leuchte ganz in Ruhe.

## Handbedienung

Eigene Befehle erkennt Light Captain an der Kontextkennung. Meldungen während der eigenen Überblendung und acht Sekunden danach zählen nicht als Handbedienung, solange sie in Richtung des Sollwerts laufen und kein Benutzer genannt ist. Jede andere Änderung nimmt genau die geänderten Eigenschaften aus der Automatik. Einschalten von Hand beginnt mit den passenden Profilwerten, sofern das in „Tempo der Anpassung“ gewählt ist.

Rückkehr: nach Zeit, beim nächsten Betreten, beim Verlassen, beim nächsten Profilabschnitt, bei Sonnenaufgang, bei Sonnenuntergang, nur von Hand oder beim nächsten Einschalten. Die allgemeine Einstellung gilt für Leuchten ohne Zone. Eine Zone kann eine eigene haben, sonst gilt ihre bisherige Pausenzeit.

## Wiederherstellung

Übernimmt eine Szene oder Funktion eine Leuchte, merkt sich das Studio deren Zustand. Beim Ende gilt der Reihe nach: laufende Zonenautomatik, zwischenzeitlich leerer Raum, gewünschte Rückkehr. Bedient jemand die Leuchte dazwischen, wird der gemerkte Zustand gelöscht. Ein alter Zustand überschreibt also nie eine neuere Bedienung.

## Neustart

Laufende Szenen, Sonderfunktionen, Pausen und gemerkte Zustände liegen nur im Arbeitsspeicher. Nach einem Neustart läuft nichts weiter. Auslöser, die beim Start schon aktiv sind, lösen nicht aus. Ein Aufwachlicht startet nur, wenn sein Beginn während des Betriebs erreicht wird. Gespeichert werden Hauszustände, gewählte Aktivitäten mit Ablaufzeit, Protokoll, Zähler, Laufzeiten und die Aufzeichnung für das Urlaubslicht.

`ownership.py` hält außerdem je Zone fest, welche Leuchten die Automatik eingeschaltet hat und wie sie zuletzt leuchteten. Die Datei heißt `light_captain.owned.<Eintrag>` und wird geschrieben, wenn eine Leuchte dazukommt oder wegfällt, sonst alle fünf Minuten, solange Licht brennt, und beim Herunterfahren. Nach dem Start gilt:

- Geprüft wird erst, wenn Home Assistant läuft und alle Leuchten der Zone einen Zustand melden, längstens fünf Minuten lang. Danach zählen die erreichbaren.
- Stimmen Helligkeit, Farbe, Weißton und Effekt, gehört das Licht wieder der Zone, samt Sollwert, Regel und Hausmodus. Dabei wird nichts geschaltet.
- Weicht eine Leuchte ab, ist sie aus oder hat sie jemand während des Starts bedient, gibt die ganze Zone ihr Licht frei. Es bleibt an, bis es jemand ausschaltet.
- War Home Assistant länger als 30 Minuten weg, wird nichts übernommen. Leuchten, die eine Szene, eine Sonderfunktion oder ein Mensch hielt, werden nie gespeichert.

## Schutz vor Schleifen und Last

- Verglichen wird mit dem letzten Befehl, nicht mit dem gemeldeten Wert. Rundungen der Leuchte lösen nichts aus.
- Ein verlorener Schaltbefehl wird höchstens zweimal wiederholt.
- Nach einem Fehler pausiert die Leuchte eine Minute, danach doppelt so lange, höchstens eine halbe Stunde.
- Schlägt ein Sammelbefehl fehl, wird jede Leuchte einzeln angesprochen.
- Profile ändern nur bei sichtbarem Unterschied und höchstens einmal je Intervall.
- Das Studio beobachtet nur Entitäten, die in den Einstellungen vorkommen.
- Protokoll, Zähler und Aufzeichnungen haben feste Obergrenzen.

Mit 500 künstlichen Leuchten dauert eine Bewertung im Testlauf rund 15 ms. Gemessen in Pyodide, nicht auf einer Home-Assistant-Anlage.

## Simulator

`simulator.py` baut dieselbe Umgebung aus angenommenen Werten und ruft dieselben Funktionen auf. Er hat keinen Zugriff auf Dienste und arbeitet auf Kopien der Laufzeitdaten.

## Module

| Modul | Aufgabe |
|---|---|
| `arbiter.py` | Prioritäten und Auflösung |
| `solar.py`, `circadian.py` | Sonne und Lichtprofile |
| `sensing.py` | Anwesenheit und Helligkeit mit Gewichten |
| `releases.py` | Rückkehr zur Automatik |
| `scenes.py`, `scene.py` | Szenenabläufe und HA-Szenen |
| `functions.py` | Elf Sonderfunktionen |
| `lamps.py` | Fähigkeiten, Umrechnung, Zähler, Laufzeiten |
| `studio.py` | Laufzeit und Schleife |
| `studio_config.py` | Schema, Migration, Verweise |
| `studio_api.py` | WebSocket-Befehle und HA-Dienste |
| `health.py`, `simulator.py`, `library.py`, `partners.py` | Hinweise, Simulator, Vorlagen, Partnerwerte |
| `frontend/studio.js` | Seiten und Formulare, vom Panel bei Bedarf geladen |

## Einstellungen und Migration

Die Option `studio` trägt eine Versionsnummer. `migrate` hebt ältere Stände an und lehnt neuere ab. `load` prüft jeden Eintrag einzeln. Ein beschädigter Eintrag wird ausgelassen und unter Einstellungen → Diagnose → Hinweise genannt, der Rest arbeitet weiter. Beim Umbenennen einer Zone ziehen die Verweise mit. Ein Profil oder eine Szene lässt sich nicht löschen, solange etwas darauf verweist. Fehlt eine gelöschte Zone oder Leuchte als Ziel, nennt das die Diagnose.
