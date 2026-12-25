# Obsidian Gold

Die Oberfläche folgt der gemeinsamen Captain-Gestaltung von Heating und Shutter Captain. Dazu gehören die Seitenleiste mit zentriertem Logo, zweizeiligem Namen und Versionsangabe, der leuchtende Balken am aktiven Eintrag, Kennzahlen mit Ring, Karten mit Verlauf und das Statusfeld unten links. captain-appearance-v1 ist der gemeinsame Umschalter. Das zuerst geladene Captain-Panel stellt ihn bereit. Symbole kommen über ha-icon aus Home Assistant. Ohne ha-icon zeichnet das Panel eigene Umrisse.

3D Captain bleibt in der Partnerliste unter seinem Anzeigenamen sichtbar. Die interne Kennung `fab3d` dient der Zuordnung. Diagnose und Freigabe bleiben getrennt von Geräteschaltern. Ein nicht gemeldeter Messwert bleibt leer. Eine bestätigte Position von 0 % ist ein Messwert.

Die Connect-Ansicht zählt einen Rollladen mit zwei Messwerten als ein Gerät. Fehlende Positionswerte bleiben als fehlende Werte sichtbar. Die Freigabe erteilt keine Fahrbefehle.

Im Register Tageslicht zeigt Gold den kalibrierten Messwert, Grün bei aktiviertem Filter den Median und die gestrichelte Linie den Sollwert. Datenlücken bleiben offen. Im Zoneneditor unter „Konstantlicht und Farbtemperatur abstimmen“ lässt sich der Faktor berechnen und ausdrücklich in den Entwurf übernehmen.

Die zentrale Farbdefinition liegt im Shadow DOM unter `:host` und `:host([light])`. Beide Modi verwenden dieselben Elemente. Das Logo und die Schreibweise Light Captain bleiben erhalten.

| Rolle | Dunkel | Hell |
|---|---|---|
| Hintergrund und Navigation | #141619 und #1A1D21 bis #15171A | #F7F4ED und #FFFEFA bis #F8F2E7 |
| Karten und Eingaben | #212429 bis #1C1F23 und #17191C | #FFFEFA bis #FFFFFF und #FFFFFF |
| Primärfarbe | #FFB53E | #FFB53E |
| Text und Hilfstext | #F5F5F4 und #AFB5BF | #24221D und #6B6257 |
| Rahmen | Weiß mit 8 % | #E6DFD0 |

Für Goldtext auf hellen Flächen wird #895000 eingesetzt. Aktive Schaltflächen tragen dunkle Schrift. Der Moduswechsel animiert keine Flächenfarben. 18 px Kartenradius, 16 px Abstand und tabellarische Ziffern bilden die Grundlage. Roboto und Systemschriften werden lokal aufgelöst. Die Fotofläche verwendet eine dunkle Textunterlage. Der farbige Strich zeigt die erste aktuell farbig leuchtende RGB-Quelle oder Gold. Das Bild wird bei ausgeschaltetem Licht gedämpft. Die Visualisierung ist symbolisch.

Die Methoden appearance, dashboard, directory, roomHeader, row, zoneSection, trace, imageEditor, curveEditor, ruleEditor und partners bilden die wiederverwendbaren Komponenten. Darstellung über captain.appearance.v1 und captain-appearance-change. Standard folgt dem HA-Modus und ersatzweise der Betriebssystempräferenz. Zonenansicht, Navigation und Wandtablet werden pro Browser gespeichert. Die Zusammenstellung der Übersicht liegt in Home Assistant. Im Wandtablet-Modus ist die Navigation reduziert. Er ist keine Zugriffskontrolle.

Bis 1100 px wird die Navigation horizontal und bleibt beim Scrollen oben. Unter 700 px sind Filter einklappbar. Kleine Bildschirme nutzen einspaltige Karten. Die Oberfläche unterstützt Fokusmarkierungen, native Dialoge, numerische Kurveneingabe und reduzierte Bewegung. Ausstehend sind ein vollständiger Kontrast- und Screenreader-Audit sowie die Übersetzung aller älteren und neuen Fachdialoge.

## Übersicht und Räume

Eine Raumkachel zeigt links Foto oder Standardbild, ohne Bild das Bereichssymbol, daneben Name, Zahl der eingeschalteten Leuchten, Belegung, Lux und Helligkeit, rechts den Schalter. Das Bild wird bei ausgeschaltetem Licht dunkler. Im Bearbeiten-Modus umrahmt eine gestrichelte Linie jeden Baustein. Augen, Pfeile, Griffe und Kennzahlen sind Schaltflächen ab 34 px, bei Touch ab 42 px. Verschieben geht mit Maus, Finger und Tastatur, Escape bricht das Ziehen ab. Ein Seitenwechsel mit ungespeicherten Änderungen fragt nach.

Die Raumseite besteht aus Kopfbild mit Raumwerten, Szenen, Leuchten, Lichtwahl und Automatik. Ab 900 px Inhaltsbreite steht die Lichtwahl neben den Leuchten und bleibt beim Scrollen sichtbar, darunter folgt sie den Leuchten. Eine ausgewählte Leuchte trägt Rahmen und aria-pressed, ihr Symbol leuchtet in der gemeldeten Farbe. Der Farbkreis zeigt den Farbton als Winkel und die Sättigung als Abstand zur Mitte. Er ist auch mit den Pfeiltasten bedienbar. Während des Ziehens zeichnet das Panel die Seite nicht neu.

**Details** öffnet die gewählte Lichtzone im größeren Format. Die neun Register verwenden dieselben Geräte-, Szenen- und Einstellungsfunktionen. Energie und Verlauf holen ihre zusätzlichen Daten erst beim Öffnen ab. Die Übersicht und die Raumansicht bieten Zugriff auf den Fotoeditor. Mehrere Zonen eines Bereichs teilen das Foto, behalten jedoch eigene Geräte- und Automatikdaten.

## Einrichtungsassistent

Der Assistent ersetzt den Inhaltsbereich und nutzt Karten, Segmente und Schaltflächen der übrigen Seiten. Oben zeigt eine Leiste die vier Schritte, unten bleibt die Navigation beim Scrollen sichtbar. Die Texte richten sich an Menschen ohne Vorwissen: Jeder Schritt erklärt zuerst, worum es geht. Aufklappbare Hilfen erläutern Begriffe mit Beispielen, goldene Hinweise geben Tipps, und ein Vorschlag nennt seinen Grund. Fachwörter wie Zone, Nachlauf oder Simulation kommen vor dem Abschluss nicht ohne Erklärung vor.

## Entscheidungen, Kurven und Szenenfolgen

Die Fragezeichen-Schaltfläche an der Leuchte öffnet ein beschriftetes Dialogfenster. Es trennt den Istzustand von den für diese Leuchte relevanten Zonenentscheidungen. Die Zonenansicht Warum? enthält auch ausgelassene Regeln mit Grund. Im Editor für Einzelwerte wird jeweils nur das passende Feld angeboten.

Der Kurveneditor zeigt die relative Helligkeit in Gold und Kelvin in Grün. Senkrechte Linien markieren die aktuelle Zeit und verfügbare Sonnenereignisse. Im geschlossenen Zustand zeigt die kleine Grafik die tatsächlich gewählte Tageskurve. Hinzufügen und Entfernen von Stützpunkten ist auch per Tastatur möglich.

Der Szenenfolgen-Editor zeigt Zeitmarken relativ zum Start eines Durchlaufs und eine Vorschau der geplanten Helligkeit pro Leuchte. Die Farbbalken veranschaulichen Sollwerte. Geräte können sie je nach Fähigkeiten anders umsetzen. Während der Wiedergabe bleiben Pause und Stopp an der Karte erreichbar. Der optionale Dashboard-Baustein Energie heute weist fehlende und doppelte Quellen gesondert aus.

## Zusatzlicht und Dauerlicht

Das aufklappbare Feld im Zoneneditor verwendet die vorhandenen Eingaben und die gemeinsame Captain-Präferenz für Standard, Hell und Dunkel. Ein Rauchmelder wird nur bei passender Geräteklasse angeboten. Eine schon gespeicherte Quelle bleibt auch bei Ausfall sichtbar. Die Bereichserkennung wählt keinen Auslöser vor.

Die Raumkarte nennt Vorschau oder Schaltbetrieb, aktive und unbekannte Quellen, Priorität, Konfliktschutz und die Zahl gesendeter Befehle. Dieser Zähler bestätigt keinen physischen Lichtzustand. Die Paniktaste trägt eine Textbeschriftung und meldet ihren Zustand über aria-pressed. Im Schaltbetrieb haben Auslösen und Aufheben je eine Bestätigung. Während der Meldung bleiben Bedienelemente für die betroffenen Lichter gesperrt. Die anderen Zonen bleiben einzeln steuerbar.

Ein aufklappbarer Dauerlicht-Hinweis nennt die betroffenen Leuchten mit Stunden und Minuten, längste Dauer zuerst. Er ist auch in der lokalen Diagnose sichtbar.

Für aktive Meldungen zeigt das Panel über der aktuellen Ansicht die Zahl der betroffenen Zonen und eine direkte Auswahl. So bleibt eine Zone außerhalb der gefilterten oder sichtbaren Seite erreichbar. Die Vorschau erzeugt keinen globalen Hinweis. Ein laufender Editor behält seinen Entwurf.

## Heimkehr und Orientierung

Im Zoneneditor verwenden beide Abschnitte native Kontrollkästchen mit einer Suche nach Anzeigename oder Entitäts-ID. Ausgewählte Einträge bleiben beim Filtern erhalten. Eine Rückmeldung nennt die Anzahl ausgewählter Quellen und Treffer. Die Zeitfelder und Zahlen passen sich der verfügbaren Breite an. Die Bedienelemente verwenden die vorhandenen Farben und Fokuszustände für Hell, Dunkel und Standard.

„Eigene Heimkehrprofile“ erscheint nach Auswahl der ersten Quelle. Die individuellen Eingaben sind erst nach dem Ankreuzen der jeweiligen Quelle aktiv. Bei einer Abwahl bleiben die Eingaben bis zum Verlassen des Entwurfs verfügbar. Gespeichert werden ausschließlich Profile ausgewählter Quellen.

Die Raumkarte zeigt während eines Ablaufs dessen Art und die verbleibenden Sekunden. Die Anzeige zählt lokal herunter und fragt zum Ablauf den Controller erneut ab. „Wartet“ kennzeichnet einen abgelaufenen Zeitraum, dessen Abschaltung aussteht. „Warum?“ trennt Gebäudeanwesenheit, erkannte Bewegung, Kontakt und Belegungssensor. Bei mehreren Signalen gleicher Geräteklasse zeigt die Auskunft, ob mindestens eines aktiv ist. Die tatsächliche Zonenentscheidung verwendet die eingestellte UND- oder ODER-Verknüpfung.

## Grafischer Regel-Builder

Im Schritt „Auslöser“ erscheinen nur die Eingaben für die gewählte Quelle. Partnerfähigkeiten werden bei Bedarf einmal je Editor geladen. Der Schritt „Aktion“ enthält die Zeitachse und die durchsuchbare Auswahl weiterer Zielzonen. Die Zeitachse zeichnet die Wartezeit gestrichelt, nummeriert die Durchläufe und kennzeichnet Pausen mit einem eigenen Zeichen. Jede Schaltfläche prüft den jeweiligen Beginn. Lange Reihen lassen sich innerhalb der Karte horizontal verschieben.

Der Entwurfstest trennt das Ergebnis der Ausgangszone von den Ergebnissen der Ziele. Pro Ziel stehen Name, Betriebsbereitschaft, mögliche Überschneidungen und der Vorrang als Text. Ein inaktives Ziel erhält einen Hinweis zu den Betriebsarten. Die Option zum Warten auf verknüpfte Regeln erscheint nur bei aktivierter Zeitplansteuerung.

Vier nummerierte Schritte mit einer schmalen Verbindungslinie führen durch jede Regel. Die Zusammenfassung zeigt Zeitfenster, Aktion und Lichtwerte. Eingeklappte Regeln lassen sich weiterhin benennen, sortieren und deaktivieren. Bei ungültigen Eingaben öffnet sich die betroffene Regel. Eine leere Installation bietet die Zonenanlage an.

Auf breiten Ansichten steht die Testvorschau rechts neben dem Ablauf und bleibt beim Scrollen sichtbar. Bei schmalen Ansichten folgt sie unterhalb der Regeln. Wochentage und Eingabefelder brechen um. Auf kleinen Karten entfallen die seitlichen Einzüge der Hauptschritte. „Trifft zu“, „Ausnahme greift“ und weitere Statusmeldungen sind in Textform erkennbar. Die vorhandenen Obsidian-Gold-Farben für Standard, Hell und Dunkel bleiben maßgeblich.

## Leuchten hinzufügen

Die Aktion neben den Gerätefiltern öffnet einen zweisprachigen Dialog im Shadow DOM. Ein aufklappbarer Abschnitt führt zur lokalen Helferverwaltung. Name und Funktionsumfang einer virtuellen Leuchte stehen direkt darunter. Auch bei langen Listen bleibt die Verwaltung auf eine Auswahl mit sichtbarer HA-Entitäts-ID begrenzt. Anlegen und Entfernen erfordern eine Bestätigung.

Der Text „Virtuell“ kennzeichnet Testleuchten unabhängig von der Farbe. Im Zonenformular erläutert ein Hinweis die deaktivierten Freigaben. Der Profildialog blendet die Leistungsfelder für Testleuchten aus. Standard, Hell und Dunkel nutzen die bestehenden Farben und Abstände.

## Geräte und Favoriten

„Alle Leuchten“ zeigt bis zu 36 Geräte pro Seite. Das Symbol am Zeilenanfang öffnet das Leuchtenprofil. Eine kurze Anleitung erklärt den Einstieg auch bei leerer Favoritenliste. Der Schalter bleibt eine eigene Aktion. Die Suche berücksichtigt lokalen Anzeigenamen, HA-Namen und Entitäts-ID.

Das Profil verwendet das vorhandene Formular im Shadow DOM und die gemeinsame Darstellung für Standard, Hell und Dunkel. Zur Auswahl stehen die Standarddarstellung und sechs lokale SVG-Symbole. Das Profil zeigt zur Orientierung immer die ursprüngliche HA-Bezeichnung. Leistungsfelder werden erst durch bewusste Auswahl aktiv. Zurücksetzen erfordert eine Bestätigung.

## Gruppenansicht

„Alle Leuchten“ wechselt zwischen Geräten und Gruppen. Pro Seite erscheinen bis zu zwölf Gruppenkarten. Favoriten tragen einen Stern und werden zuerst angezeigt. Die Karten nennen erreichbare, geschützte und fehlende Ziele. Die Dimmsteuerung erscheint nur bei geeigneten Zielen. Eingegebene Prozentwerte bleiben während der regelmäßigen Aktualisierung erhalten, bis die Gruppenkonfiguration wechselt.

## Szenen, Profile und Sonderfunktionen

Die Seiten aus `frontend/studio.js` verwenden Karten, Schaltflächen, Segmente, Listen und Farbtoken des Panels. Eigene Farben gibt es nur für Lichtwerte und Paletten. Unterseiten erscheinen als Schaltflächenreihe unter dem Seitenkopf. Ein Formular zeigt zuerst die nötigen Felder, alle übrigen stehen unter „Erweitert“. Speichern und Abbrechen bleiben beim Scrollen sichtbar.

Die Kurve zeigt Helligkeit in Gold und Lichtfarbe in Grün wie der Zonen-Editor. Punkte lassen sich ziehen, mit den Pfeiltasten bewegen und als Zahl eingeben. Sonderfunktionen tragen immer das Segment Aus, Probelauf und Aktiv. Zustände stehen als Text neben dem Symbol, nie nur als Farbe.

## Seite für den Haushalt

`frontend/household.js` erbt die Farben des Panels und kommt ohne Navigation und Fachwörter aus. Eine Karte je Zone zeigt Name, Zustand in Worten, Schalter und Helligkeit, darunter Szenen und die Pause der Automatik. Alle Bedienflächen sind mindestens 44 px hoch. Einzelne Leuchten stehen eingeklappt darunter. Eine abgelehnte Aktion erscheint als Text am unteren Rand.

Die Übersicht für Benutzer ohne Admin-Rechte nutzt die Bausteine der normalen Übersicht. Alle Knöpfe zum Bearbeiten entfallen, statt gesperrt zu erscheinen. Die Navigation zeigt nur Übersicht und Analyse, weil Benutzer keine Einstellungen haben, und entfällt bei einer einzigen Seite. In der Vorschau für Administratoren steht darüber ein Hinweis mit dem Rückweg zu den Einstellungen.

Die Umstiegshilfe steht als ruhiger Hinweis `.handover` in der Zone, mit gelbem Rand nur, wenn dort gerade niemand automatisch schaltet. Der Dialog nennt Folgen neben jeder Automation und zählt im Knopf die betroffenen Zonen.
