# Umsetzungsstand

Hinweis: Die Versionsnummern von Light Captain in diesem Dokument stammen aus der Entwicklung vor der ersten Veröffentlichung. Der Entwicklungsstand 1.12.0 wurde zu Version 1.0.0.

Die Phasen und offenen Arbeiten sind in [FEATURE_MATRIX.md](FEATURE_MATRIX.md) zugeordnet. Die vorhandene Integration wurde erweitert. Die gemeinsame Grundlage bilden HA-Identitäten, getrennte Darstellungseinstellungen und die bestehende Prüf- und Befehlslogik.

1. Bestand und Designsystem prüfen, Kamera- und Geräteaktionen voneinander trennen. Die Darstellung verwendet ausschließlich die vom Nutzer gewählten Bilder.
2. Dashboard, Raumkarten und Gerätebedienung mit synthetischen Anlagen integrieren. Eine Bildänderung darf keine Steuerung neu starten.
3. Regeln, Tageskurven, Anwesenheit, Pausen und Lichtregelung gemeinsam testen. Helligkeit und Farbtemperatur können unterschiedliche Quellen haben.
4. Szenen, Energie, Komfort und Datenaustausch auf den bestehenden Code aufsetzen. Die lokale Partnerprüfung erfolgte vor Abschluss der Bedienoberfläche, weil das Gruppenformat den gemeinsamen Vertrag betrifft.
5. Tests und Dokumentation fortlaufend aktualisieren. Kein Release und keine Installation im Rahmen dieses Schritts.

Umgesetzt sind getrennte Vorgaben für Helligkeit und Farbtemperatur, die Erklärungen im Leuchtendialog und zeitgesteuerte Folgen aus vorhandenen Lichtszenen. Der Kurveneditor unterstützt zusätzliche Punkte. Die Energieanalyse prüft bekannte Gruppenüberschneidungen und die Abdeckung von Messreihen.

Offen bleiben insbesondere die Prüfung realer Gerätekontexte bei Überblendungen, die Erkennung nicht offengelegter Gruppen und das Zusammenwirken mehrerer Captain-Installationen. Neue schreibende Funktionen weiter getrennt von Partnerdiagnose und reinen Vorschauen prüfen.

## Fortschritt bei Präsenz und Komfort

Die Phasen 6 und 12 nutzen jetzt dieselbe Auswertung für Anwesenheitszustände. Personen, Tracker und binäre Helfer können eine Heimkehr auslösen. Orientierung hat eine eigene Impulsdauer. Beide Abläufe sind lokal mit fünf und 500 simulierten Leuchten geprüft. Der bestehende Controller behält die Kontrolle über Gerätebefehle und Prioritäten.

Eigene Helligkeiten und Laufzeiten je ausgewählter Heimkehrquelle sind umgesetzt. Offen bleiben benannte Aufenthaltszonen und ein Test mit real verzögerten Zuständen. Die reale Prüfung erfordert einen getrennten Praxistest.

## Geräte, Szenen und Energie

Für die Phasen 4, 9 und 11 sind manuelle Lichtgruppen, Leuchtenprofile, Favoriten, Geräteeffekte und individuelle Leistungswerte lokal umgesetzt. Die gemeinsame Geräteprüfung berücksichtigt auch nachträglich entfallene Effekte. Private Sicherungen können Profile und Gruppen getrennt übernehmen.

Virtuelle Leuchten mit vier Funktionsprofilen ergänzen Phase 4. Die erste lokale Prüfung umfasst leere Einträge, Plattformstart, simulierte Neustarts, Entladen und die Verwaltung von 500 Einträgen. Der Schalterhelfer wird in HA eingerichtet.

Im Praxistest bleiben der HA-Lebenszyklus der virtuellen Leuchten, Gruppen ohne bekannte Mitglieder, die Rückmeldung von Effekten und die Abweichung der Leistungsschätzung von realen Messwerten zu prüfen.

## Phase 10 · Grafischer Regel-Builder

Zeitfenster, Zustandsvergleiche und Ereignisse aus Szenen, lokalen HA-Quellen und Captain Connect sind lokal umgesetzt. Beide Editoren teilen Eingabekomponenten, Bedingungsprüfung und Testvorschau. Die Zeitachse zeigt Verzögerung, Durchläufe und Pausen. Der Wochenvergleich erfasst Konflikte in der eigenen Zone und mit den weitergegebenen Regeln in ausgewählten Zielen. Vorlagen enthalten keine persönlichen Quellen.

Offen ist die Prüfung des neuen Stands in HA. Zuerst in Simulation einen wiederholten Szenenaufruf, eine passende und eine unpassende Partnermeldung sowie einen Neustart während der Wartezeit beobachten. Dann die Diagnose bei einer gesperrten Zielzone mit dem tatsächlichen Zustand der anderen Steuerung vergleichen. Fremde Automationen ohne konfiguriertes Sperrsignal lassen sich aus einem Wochenplan allein nicht vorhersagen.

## Lichtmanagement 1.8.0

Der Ausbau mit Phasen, Prüfungen und Abweichungen steht in [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).
