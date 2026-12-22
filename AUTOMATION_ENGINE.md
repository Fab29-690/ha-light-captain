# Lichtautomatisierung

Die bestehenden Entscheidungsschritte verwenden Zonen aus dem Config Entry. Die reguläre Steuerung erfordert bewusst aktivierte Automatik. Die Simulation modelliert Entscheidungen ohne automatische Lichtbefehle. Manuelle Bedienung bleibt auch im Simulationsmodus eine reale Aktion.

Das separat freigegebene Zusatzlicht arbeitet unabhängig von der Präsenzautomatik. In der Zonensimulation ist nur die Zusatzlicht-Vorschau zulässig. Eine reine Vorschau verändert laufende reguläre Entscheidungen nicht. Details zum Vorrang und zur Rückgabe der Leuchten stehen in [DECISION_ENGINE.md](DECISION_ENGINE.md).

Während aktiver Meldungen lässt das Panel die betroffenen Leuchten bei Sammelaktionen aus. Das Panel sperrt HA-Szenen in dieser Zeit insgesamt, weil deren Ziele nicht zuverlässig bekannt sind. Über Light Captain aufgerufene eigene Szenen und Szenenfolgen sind zonenbezogen gesperrt. Ein direkt in Home Assistant ausgelöster Dienst oder andere Integrationen unterliegen diesen Einschränkungen nicht.

## Auslöser und Bedingungen im Regel-Builder

Pro Zone sind bis zu 50 Regeln möglich. Eine Regel prüft das lokale Wochenfenster, optional einen Zustand als Auslöser und eine Bedingungsgruppe. Für Bedingungen und Ausnahmen gelten getrennt jeweils höchstens 32 Einträge einschließlich Gruppen. Bis zu drei Untergruppenebenen sind möglich. Auf oberster Ebene genügt eine passende Ausnahme. Leere Untergruppen werden abgewiesen.

Die Auswahl für Bewegung, Anwesenheit, Beleuchtungsstärke, Sonnenstand und Gebäudemodus bezieht ihre Quellen aus HA. Für Beleuchtungsstärke werden Sensoren mit der Einheit lx angeboten. Über den Gerätezustand können andere Entitäten und skalare Attribute verglichen werden. Bei Zustandstriggern zählt der aktuelle Wert. Die Einschaltverzögerung der Zone gilt zusätzlich zur Regelverzögerung.

### Zeitliche Auswertung

Eine HA-Szene braucht einen neuen plausiblen Zeitstempel ihrer Aktivierung. Erstmeldungen und als wiederhergestellt markierte Werte lösen nichts aus. Lokale Lichtszenen melden einen erfolgreichen Aufruf auch aus einer Szenenfolge. Die laufende Folge und die manuelle Pause schützen die Quellzone. Externe Ereignisse benötigen einen genauen Typ. Ein optionaler Filter vergleicht den Textwert eines einzelnen Datenfelds. Für Connect gelten die Filter in [Captain Connect](CAPTAIN_CONNECT.md).

Eine Regel kann bis zu 3600 Sekunden warten. Ereignisse und wiederholte Abläufe benötigen eine positive Wirkdauer. Maximal zwölf Durchläufe mit mindestens einer Sekunde Pause müssen einschließlich Verzögerung in 24 Stunden passen. Bei einer einmaligen Zustandsregel bedeutet eine Dauer von null, dass die Regel nach der Wartezeit gilt, solange ihre Bedingungen erfüllt bleiben.

Ein neues passendes Ereignis startet die Wartezeit erneut. Entfällt eine Bedingung, endet der Ablauf bei der Prüfung. Eine abgelaufene Zustandsregel wartet auf einen erneuten Wechsel von unzutreffend zu zutreffend. Die Zeitachse beschreibt die Gültigkeit einer Regel. Die Auswertung holt übersprungene Zeitfenster nicht nach. Kurze Fenster können daher ohne Schaltung verstreichen. Bei einem Neustart verfallen ausstehende Ereignisse. Aktuelle Zustände werden wieder neu bewertet.

Die Testansicht kann bis zu 32 Zustände aus dem Entwurf vorgeben. Zulässig sind Hauptpräsenz, zusätzliche Präsenz, Luxquelle, Modus und direkte Zustandsvergleiche der Regeln. Attribute und Einheiten stammen weiter aus HA. Testwerte gelangen weder in die Zonenoptionen noch in die Historie. Änderungen am Entwurf verwerfen frühere Ergebnisse und verspätete Antworten.

## Anwesenheit

Der Hauptsensor und zusätzliche Binärsensoren werden standardmäßig über ODER zusammengeführt. Bei UND müssen alle gültig und aktiv sein. Fehlende Daten führen in diesem Modus zu unbekannter Präsenz. Ein explizit konfigurierter alternativer Sensor ersetzt diese Auswahl im entsprechenden Betriebszustand. Ein Zeitprogramm kann ohne Präsenzsensor arbeiten. Es meldet keine erfundene Anwesenheit.

## Tageskurve

Unter Zone bearbeiten das Tagesprofil aktivieren und die 24-Stunden-Kurven öffnen. Eigene Kurve anlegen stellt neun Stützpunkte bereit. Gold steht für relative Helligkeit, Grün für Kelvin. Punkte können verschoben oder nach Auswahl numerisch geändert werden. Anfang und Ende bleiben bei 0 und 1440 Minuten. Zeitpunkte müssen streng aufsteigen. Die Helligkeit liegt zwischen 1 und 100 Prozent des Zonenmaximums. Wochenenden ohne eigene Kurve nutzen das Tagesprofil. Ohne eigene Kurven gilt die ursprüngliche Kurve.

Die lineare Interpolation folgt der lokalen Uhrzeit. Der Controller aktualisiert das Profil in Viertelstundenfenstern. Die wiederholte Stunde im Herbst erhält denselben Sollwert. Sonnenhöhe, Lernen, Nachtlicht und feste Regeln können das Ergebnis ändern. Die Lichtbefehle berücksichtigen unterstützte Modi und Kelvin-Grenzen.

Punkt einfügen legt zwischen dem ausgewählten und dem folgenden Zeitpunkt einen interpolierten Zwischenwert an. Anschließend die Minute oder den Wert verändern. Zwei bis 24 Stützpunkte sind erlaubt. Die Endpunkte bleiben erhalten. Die Zeitmarkierungen verwenden die eingestellte HA-Zeitzone, ersatzweise die Browserzeit. Angezeigt werden die Uhrzeiten des jeweils nächsten verfügbaren Sonnenereignisses. Dieses kann am Folgetag liegen. Die Marker verschieben keine Automatisierung.

## Tageslicht

Bei zwei Luxquellen zählt der kleinste gültige, nichtnegative Messwert. Der Faktor 0,1 bis 10 multipliziert diesen Wert vor der Regelung. Vor der Aktivierung ein Referenzmessgerät verwenden und die Einschaltgrenze, das Totband sowie den Sollwert prüfen. Ungeeignete Sensoren können falsche Entscheidungen verursachen. Die Quelle muss Lux liefern. Widersprüchliche Einheiten und Geräteklassen sowie wiederhergestellte Ersatzwerte werden verworfen. Für vorhandene manuelle Vorlagen bleiben messbare Werte ohne Einheitenangabe zulässig. Die Connect-Messwerte bleiben bei der jeweiligen Rohquelle.

Die Regelung begrenzt Schrittweite und Anpassungshäufigkeit, berücksichtigt Übergangszeit und hält die Untergrenze ein. Vor Freigabe mit Regeltest und Simulation prüfen. Ein Wechsel der Quelle setzt die Kalibrierung nicht automatisch zurück.

## Szenenfolgen

1. In einer Zone reine Lichtszenen anlegen, etwa „Frühlicht“ und „Arbeitslicht“. Die Zielwerte und Übergangszeiten werden in diesen Szenen definiert.
2. Unter Details → Szenen → ＋ Szenenfolge die Szenen auswählen. Der erste Schritt startet sofort. Alle weiteren Abstände gelten ab Beginn des vorherigen Schritts. Die Vorschau zeigt die aufsummierten Zeitpunkte pro Durchlauf.
3. Optional mehrere Durchläufe und eine Pause zwischen den Durchläufen festlegen. Jede Zone unterstützt bis zu 16 Folgen mit je 2 bis 32 Schritten, 1 bis 12 Durchläufen und maximal 24 Stunden bis zum letzten Befehl. Der Abstand muss mindestens eine Sekunde und mindestens so lang wie der vorangehende Übergang sein.
4. Speichern und später mit Start und Bestätigung ausführen. Die Wiedergabe ist eine reale Bedienaktion. In Simulation und bei ausdrücklich pausierter Automatik ist sie gesperrt. Pausieren hält die verbleibende Zeit bis zum nächsten Schritt fest. Fortsetzen verwendet diese Restzeit. Stopp nimmt bereits übertragene Befehle nicht zurück.

Szenen mit Partneraktionen sind ausgeschlossen. Bei einer externen Lichtänderung, einer neuen manuellen Szene, einem blockierenden Zustand, fehlender Erreichbarkeit oder einem Neustart läuft die Folge nicht weiter. Bei unsicherer Kontextzuordnung kann ein Gerät auch einen vorzeitigen Abbruch auslösen. Überblendungen am Gerät können zu Ende laufen. Bei verzögerten Aufrufen wird höchstens ein Schritt ausgeführt. Die Laufzeit kann dadurch länger als die Vorschau ausfallen.

## Energie und Prognose

Virtuelle Light-Captain-Leuchten können von Regeln und Szenen wie andere HA-Leuchten angesprochen werden. Eine Zone mit einer solchen Leuchte liefert keine modellierte Leistung. Ein echter, ausdrücklich zugeordneter Zähler oder Leistungssensor bleibt eine unabhängige Quelle. Für Vergleichstests virtuelle und physische Geräte in getrennten Zonen halten.

Ohne zugeordneten Zähler oder Leistungssensor kann eine Leuchte eigene Werte für Nennleistung und Standby verwenden. Für die übrigen Leuchten gilt der konfigurierte Zonenwert pro Leuchte. Die Schätzung setzt vollständige Leistungsangaben und aktuelle Zustände für alle einzeln erkennbaren Leuchten voraus. Wiederhergestellte oder nicht verfügbare Zustände ergeben keine Schätzung.

Im ausgeschalteten Zustand zählt Standby. Im eingeschalteten Zustand wird linear zwischen Standby und Nennleistung interpoliert. Die HA-Helligkeit reicht von 0 bis 255. Ohne Helligkeitsattribut gilt die volle Leistung. Das Modell bildet den tatsächlichen Verlauf beim Dimmen sowie den Einfluss von Farbe und Effekten nur näherungsweise ab.

Eine Änderung der wirksamen Leistungswerte wechselt die Modellquelle. Tage mit erfassten Werten aus verschiedenen Quellen werden für Tagessumme und Wochenprognose ausgeschlossen. Eine erstmals vollständige Konfiguration kann am selben Tag beginnen, falls noch keine Werte vorliegen. Messlücken über 30 Sekunden werden nicht überbrückt.

Die Tagessumme bevorzugt je Zone den konfigurierten Energiezähler, danach integrierte Leistung und schließlich die konfigurierte Modellleistung. Ist die gewählte Quelle ausgefallen, wird keine Ersatzmessung erfunden. Gemeinsame Zähler werden einmal gezählt. Überlappungen in bekannten verschachtelten Leuchtengruppen werden von der Summe ausgeschlossen. Die zuerst berücksichtigte Zone zählt. Bei Gerätegruppen ohne offengelegte Mitglieder sind Überschneidungen nicht sicher erkennbar. Ein Modellwert pro Lampe wird bei erkannten Gruppen nicht pauschal multipliziert.

Die Wochenprognose ist eine Schätzung pro Zone. Sie entspricht dem Siebenfachen des Medians der gültigen Tagesverbräuche aus den letzten 28 abgeschlossenen Kalendertagen. Mindestens sieben Tage mit je mindestens 22 erfassten Stunden derselben Quelle sind erforderlich. Tage mit erkannten Zählerrücksetzungen gehen nicht in die Zählerprognose ein. Preisangaben fehlen bei unvollständigem Tarif. Die Prognose ist keine Abrechnung und berücksichtigt keine geplanten Änderungen oder Wettervorhersagen.

## Heimkehr und Orientierungslicht

Heimkehr reagiert bei Personen und Trackern auf den bestätigten Übergang von `not_home` zu `home`. Bei einem binären Anwesenheitsmelder oder einem Eingabehelfer gilt `off` zu `on`. Eine benannte Aufenthaltszone, ein fehlender Zustand oder ein als wiederhergestellt markierter Wert liefert keine bestätigte Abwesenheit. Wer andere Ortswerte nutzen möchte, kann in Home Assistant einen passenden binären Anwesenheitsmelder konfigurieren.

Bei „Nur wenn zuvor alle abwesend waren“ müssen die anderen ausgewählten Quellen zum Wechsel eindeutig abwesend sein. Pro Person möglichst eine Quelle auswählen. Eine Person und ihr Tracker zählen als getrennte Eingänge. Das Zeitfenster gilt für die ganze Zone. Helligkeit und Dauer können pro Quelle abweichen. Bei mehreren zulässigen Heimkehrmeldungen vor derselben Auswertung gilt das zuletzt eingegangene Profil. Die Nachtbegrenzung gilt auch für individuelle Profile.

Orientierungslicht reagiert auf einen neuen Wechsel von `off` zu `on`. Ein weiterhin geöffneter Kontakt hält das Licht nicht auf Dauer eingeschaltet. Ein neuer Impuls während der Laufzeit startet die Dauer erneut. Ein separater, dauerhaft aktiver Raumpräsenzsensor übernimmt die normale Regelung. Für einen Durchgang genügt ein einzelner Auslöser ohne weitere Raumpräsenz.

Die Vorgaben für eine neu ausgewählte Heimkehr sind 65 Prozent für 180 Sekunden, ganztägig. Für Orientierung gelten zunächst 12 Prozent für 60 Sekunden von 22 bis 6 Uhr. Einstellbar sind 5 bis 3600 Sekunden, jeweils länger als die Überblendung. Die Grenze am Ende eines Zeitfensters schließt neue Starts aus. Bereits laufende Zeiten dürfen enden. Dimmbare Leuchten verwenden die vorgegebene Helligkeit, reine Schalter erhalten einen Einschaltbefehl. Die Farbe bleibt unverändert.

Der Regeltest setzt einen bereits gültigen Wechsel voraus. Er prüft Uhrzeit und aktuelle Bedingungen. Die Simulation verarbeitet tatsächliche Wechsel ohne selbstständige Gerätebefehle. Ausgeschaltete Automatik ohne Simulation beobachtet keine Wechsel für eine spätere Ausführung.

## Zusammenspiel mit Szenen und Sonderfunktionen

Regeln laufen wie bisher in der Zonenengine. Ihr Ergebnis wird ein Wunsch der Zone mit den Prioritäten Anwesenheit, Nacht, Bewohner oder Grundeinstellung. Szenen, Sonderfunktionen und Handbedienung stehen darüber. Endet eine höhere Anforderung, gilt sofort wieder der letzte Wunsch der Zone.
