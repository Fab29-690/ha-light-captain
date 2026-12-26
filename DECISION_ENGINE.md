# Entscheidungen und Pausen

Der Controller führt Geräteschutz, Prüfung auf Verfügbarkeit, Pausen und die Erkennung externer Bedienung aus. engine.evaluate berechnet die Anforderung ohne Gerätezugriff zum Schreiben. Zeitfenster und Regeln werden nach Priorität geprüft. Die erste passende Regel entscheidet. Fehlende notwendige Eingaben blockieren. Dieselbe Leuchte darf nicht in mehreren Zonen konfiguriert sein.

## Attributsteuerung

Die Zone wertet eigene Regeln vor eingehenden Regeln aus. Bei gleichem Rang gewinnt damit die lokale Regel. Unter gleichrangigen eingehenden Regeln zählen Zonenreihenfolge und dann Regelreihenfolge in der Quelle. Eine höhere Priorität kann eine lokale Regel überstimmen. Die Zielzone prüft ihre Sensoren, Schutzvorgaben und Pausen selbst. Zwischen Automatik und Simulation findet keine Weitergabe statt. Ziele geben empfangene Regeln nicht erneut weiter.

Eine Zeitplanzone ohne eigene aktive Startregel kann mit `waitLinked` auf eine passende Freigabe warten. Ohne passende Startregel bleibt die Anforderung aus. Eine eingehende Freigabe für Zeitplanzonen braucht mindestens eine Begrenzung durch Wochentage, Zeitfenster, Bedingungen, Zustand, Ereignis oder endliche Wirkdauer. Eine reine Verzögerung reicht dafür nicht.

Die bisherige erste passende Schaltregel bleibt maßgeblich für Sperre, Ausschalten, Profilfreigabe und festen Lichtwert. Die zwei zusätzlichen Aktionen „Nur Helligkeit“ und „Nur Farbtemperatur“ nehmen an dieser Freigabe nicht teil. Ein Zeitplan braucht weiterhin mindestens eine gültige Regel zum Starten. Ein nicht erreichbarer Sensor einer reinen Zusatzregel schließt nur deren Beitrag aus. Fehlende notwendige Eingaben einer Schaltregel blockieren wie bisher.

Im Normalbetrieb mit freigegebenem Licht können mehrere Zusatzregeln gleichzeitig wirken. Pro Attribut gewinnt die höchste Priorität. Bei Gleichstand zählt die Reihenfolge im Editor, danach folgen Konstantlicht und Tagesprofil. Ein fester Lichtwert, ein Sondermodus oder Nachtlicht haben Vorrang vor den Zusatzregeln. Farbtemperaturen werden erst durch die Zone und dann durch die Gerätefähigkeiten begrenzt. Ohne neue Kelvin-Vorgabe bleibt die bestehende Farbe am Gerät erhalten.

An einem Arbeitsplatz mit Präsenz und Konstantlicht ersetzt eine Regel „Nur Farbtemperatur“ mit 3500 K und Priorität 50 die Farbtemperatur des Tagesprofils mit Priorität 30. Konstantlicht regelt weiterhin mit Priorität 40 die Helligkeit. Beim Wechsel der Farbtemperatur bleibt das bisherige Regelintervall für Lux erhalten. Der Controller sendet bei bereits eingeschalteten eigenen Leuchten nur geänderte unterstützte Attribute.

Unterdrückte Beiträge erscheinen mit dem jeweiligen Grund im Entwurfstest, unter Warum?, im Ereignisverlauf und im privaten CSV-Export. Regelbezeichnungen aus diesen Angaben werden nicht als neue Connect-Daten freigegeben. Der Lampendialog beschränkt seine Aussagen auf gemeldete Zustände und bekannte Zonenentscheidungen.

Präsenz oder Zeitprogramm kann das Schalten vorgeben. Bei konkurrierenden Helligkeitszielen erhält Konstantlicht standardmäßig 40 und das Tagesprofil 30. Beide Werte sind von 1 bis 49 konfigurierbar. Gleichstand bevorzugt Konstantlicht. Die adaptive Farbtemperatur kann dabei weiter nachgeführt werden. Die Grundentscheidung zum Einschalten, feste Szenen, manuelle Sperren und Gerätegrenzen stehen über dieser Auswahl. Es gibt noch keinen universellen Schiedsmechanismus für alle Prioritätsklassen.

Auf einer Zonenkarte zeigt Warum? den letzten bekannten Grund, Priorität, vorhandene Sollwerte, Regelabweichung und erkennbare Konflikte. Attributinformationen gelten für die beteiligten Regelpfade. Sie beweisen nicht, welches externe Gerät einen Befehl ausgeführt hat. Die Historie verwendet das bereits vorhandene, begrenzte Entscheidungsprotokoll.

## Pausen

Bei aktiver Automatik oder Simulation ist im Bereich Warum? eine ausdrückliche Pause möglich. Zeitpause verwendet die konfigurierte Dauer. Bis Raum frei erfordert aktuelle Präsenz und endet erst bei bestätigter Abwesenheit. Bis Tageswechsel wertet das lokale Datum aus. Bis zur Freigabe wartet auf Fortsetzen. Der Controller prüft die Bedingungen beim nächsten Zyklus. Eine Pause verändert den Lichtzustand nicht von sich aus.

Die bewusst gesetzte Pause liegt unter holds in den Entry-Optionen, mit dem vorhandenen Schlüssel der Leuchtenmenge. Ändern sich die Leuchten einer Zone, zieht die Pause über den Zonennamen mit um (`room_switch.carry`), solange die Automatik der Zone aktiv ist. Die Pause wird nicht in eine exportierte Zone übernommen. Fortsetzen hebt nur die ausdrückliche Pause auf. Unabhängige Szenenpausen, Schutzbedingungen und externe Eingriffe bleiben wirksam. Diese kurzlebigen automatischen Sperren können bei Neustart verloren gehen. Eine Pause schützt nicht vor manuellen Befehlen oder anderen HA-Automationen.

Der Schalter „Automatik“ eines Raumes setzt für jede Zone mit laufender Automatik die Pause bis zur Freigabe und merkt sich mit `room`, dass er sie gesetzt hat. Einschalten hebt nur diese Pausen auf. Eine Zone, die vorher einzeln pausiert wurde, bleibt pausiert. Sind alle Zonen einzeln pausiert, hebt Einschalten alle auf. Ein `input_boolean`, dessen Zustand „nicht an“ allein und den ganzen Tag über eine Sperrregel erfüllt, gilt als Schalter des Raumes. Ist er aus, ist der Raum aus, und Einschalten schaltet auch ihn ein. Zeitlich begrenzte oder verknüpfte Sperren zählen nicht dazu.

Eine Bedienung von außen pausiert die Automatik einer Zone. Ausgenommen ist das Ausschalten, wenn niemand zu Hause ist: Steht `zone.home` auf 0 und geht eine Leuchte aus, ohne dass ein Benutzer von Home Assistant sie geschaltet hat, zählt das als Weggehen und nicht als Bedienung. Eine laufende Pause endet dann ebenfalls, außer die Zone hat eine eigene Regel für die Rückkehr zur Automatik oder die Pause folgt auf eine Schutzmeldung. Das Licht bleibt aus, bis der Raum einmal leer war, wieder jemand zu Hause ist oder die eingestellte Pausendauer abgelaufen ist. So holt ein Sensor, der die letzte Person noch an der Tür sieht, das Licht nicht zurück. Der Grund heißt solange „Alle unterwegs“. Fehlt `zone.home`, gilt die normale Pause.

## Zusatzlicht vor den regulären Lichtentscheidungen

Bei bewusster Freigabe haben Panik und ein Rauchmelder der Geräteklasse smoke im Zustand on Priorität 100. Eine Alarmanlage im Zustand triggered hat Priorität 90. Beide Stufen fordern dieselbe Aktion an. Die höchste aktive Stufe erscheint in der lokalen Ansicht. Ein Stufenwechsel allein löst keinen neuen Befehl aus.

Unbekannte, lediglich wiederhergestellte oder unpassende Eingangszustände lösen kein Zusatzlicht aus. Wird eine zuvor aktive Quelle unbekannt, bleibt die normale Steuerung gesperrt. Ohne bestätigte aktive Quelle werden keine weiteren Befehle gesendet. Die Sperre endet bei eindeutiger Rückmeldung oder geänderter Freigabe. Bei aktiver oder unbekannter blockierender Automation wartet auch das Zusatzlicht.

Eine Meldung beendet die laufende Szenenfolge und verdrängt normale Zeit-, Präsenz- und Lichtwertvorgaben. Der Controller sendet pro erreichbarer Leuchte einmal turn_on, bei dimmbaren Geräten mit 100 Prozent. Fehlende Geräte können während der Meldung nachrücken. Nach einem Dienstfehler wartet der Controller mindestens 60 Sekunden bis zum erneuten Versuch. Eine erfolgreiche Anforderung wird nicht laufend wiederholt. Gerätebedienung außerhalb von Light Captain und bereits abgeschickte Befehle bleiben wirksam.

Nach Entwarnung gibt es weder Ausschaltbefehl noch Szenenfortsetzung. Der Controller gibt die Leuchten frei und pausiert die reguläre Automatik mindestens für die eingestellte manuelle Pausendauer. Längere bestehende Pausen bleiben erhalten. Die manuelle Paniktaste setzt ausschließlich die eigene Meldung zurück.

## Heimkehr und Orientierung

Das Zusatzlicht, externe Bedienung, Pausen, laufende Szenenfolgen und blockierende Automationen haben Vorrang. Ein während einer Sperre verworfener Auslöser wird nicht nachgeholt. Die Automatik übernimmt keine bereits eingeschaltete fremde Leuchte. Bei einer externen Geräteänderung entfallen die eigene Zuständigkeit und der zugehörige Ausschaltzeitpunkt.

Raumpräsenz übernimmt mit dem normalen Zonenprofil. Andernfalls geht Heimkehr einem gleichzeitigen Orientierungsimpuls vor. Eine Orientierung kann eine laufende Heimkehr nicht abkürzen. Ein Start setzt bei gewähltem Luxsensor einen gültigen Wert unterhalb der Einschaltgrenze voraus. Während der Laufzeit darf ein neuer Impuls die Dauer auch bei höherem Luxwert verlängern. Das eigene Licht kann den Sensor aufhellen.

Die kurzen Abläufe verwenden ihre eigene Helligkeit und Dauer. Der Nachtwert begrenzt die Helligkeit, wenn die Nachtfunktion greift. Konstantlicht, adaptive Kurven, feste Lichtwertvorgaben, Einschaltverzögerung und regulärer Nachlauf beziehen sich auf die normale Raumsteuerung. Sperrregeln verhindern einen neuen Start. Die Aktion „Freigabe beenden“ kann einen laufenden Zeitraum beenden. Das Zusatzlicht und die Komfortfunktionen lösen keine zusätzlichen Partneraktionen aus.

Die Abschaltung erfordert eine eindeutige Freigabe der gewählten Ausschaltsperre und bei eingerichtetem Raumpräsenzsensor einen freien Raum. Bei unklarer Belegung wartet die Steuerung. Zwischen Geräteaufrufen prüft der Controller die Sperren erneut. Ein bereits ausgeführter Befehl wird nicht zurückgenommen.

## Ausnahmen und Konfliktprüfung

Deaktivierte Regeln und zutreffende Ausnahmen überspringen die jeweilige Regel vollständig. Fehlende oder wiederhergestellte Werte gelten als unbekannt. Bei UND entscheidet bereits ein falscher Vergleich, bei ODER ein wahrer. Bleibt das Ergebnis unbekannt, wird eine Schaltregel zur Startsperre mit derselben Priorität. Ein Zusatzwert wird als fehlend ausgewiesen. Eine ausdrücklich ausgewählte optionale Sperre (`trialOptional`) gilt bei „unavailable“ in der Simulation und im Echtbetrieb als nicht erfüllt, auch nach einem Neustart mit wiederhergestelltem Zustand. Das betrifft nur die Bedingung „= on“ in Sperrregeln. „unknown“ und fehlende Entitäten sperren weiter.

Die Vorschau vergleicht die Wochenfenster aktiver Regeln getrennt für Schalten, Helligkeit und Farbtemperatur. Der Anfang zählt, das Ende ist ausgeschlossen. Sonntagabend kann sich mit Montagmorgen überschneiden. Zeitüberschneidungen zeigen mögliche Konkurrenz. „Beide treffen zu“ verlangt zusätzlich zwei positive Ergebnisse für den gewählten Zeitpunkt und die Testwerte. Der Vergleich erklärt die Reihenfolge des jeweiligen Paars. Die Gesamtentscheidung berücksichtigt zusätzlich andere Regeln, Betriebsmodi und Zonenbedingungen. Höchstens 60 Paare erscheinen im Bericht, zuerst aktuelle Überschneidungen und Gleichstände. Die Gesamtzahl bleibt sichtbar.

## Virtuelle Leuchten

Die Softwareleuchte ändert ausschließlich ihren eigenen HA-Zustand. Ihre Fähigkeiten begrenzen die verfügbaren Befehle. Sie verwendet dieselben manuellen Pausen und Prioritäten wie andere Leuchten. Eine virtuelle Leuchte aktiviert keinen Simulationsmodus für ihre Zone. Andere adressierte Geräte, Partneraktionen und externe HA-Automationen können reale Befehle ausführen.

## Geräteeffekte

Ein Szenenschritt mit Effekt benötigt eine eingeschaltete Leuchte und schließt feste RGB- oder Kelvinwerte aus. Die Auswahl stammt aus der aktuellen HA-Eigenschaft `effect_list`. Beim Szenenstart prüft der Controller die ausgewählten Effekte vor dem ersten Befehl und beim Senden erneut. Eine geänderte Verfügbarkeit kann eine Szenenfolge stoppen. Vorherige Befehle werden nicht zurückgenommen. Ein externer Effektwechsel kann wie eine manuelle Helligkeitsänderung die Zonenautomatik pausieren.

## Manuelle Gruppenbedienung

Gruppen erzeugen keine eigene Automatik. Der Controller entfernt bekannte doppelte Ziele und lässt nicht erreichbare sowie vom Zusatzlicht geschützte Leuchten aus. Für das Dimmen fällt die Auswahl gegebenenfalls kleiner aus als für Ein und Aus. Nur Zonen mit tatsächlich adressierten Leuchten geben ihre Zuständigkeit ab. Die Pause gilt wie bei anderer manueller Bedienung für die ganze betroffene Zone. Aktive Folgen und verbleibende Komfortzeiten dieser Zonen enden. Bei einem Dienstfehler kann eine Teilmenge bereits geschaltet haben. Deshalb bleibt die Pause auch dann erhalten.

## Gemeinsame Entscheidung

Die Reihenfolge der Prioritäten, die Behandlung gleicher Werte und die neun Schritte eines Durchgangs stehen in [docs/LIGHTING_ARCHITECTURE.md](docs/LIGHTING_ARCHITECTURE.md). Die Erklärung im Leuchtendialog kommt aus `light_captain/studio_explain`.
