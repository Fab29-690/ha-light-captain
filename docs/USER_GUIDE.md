# Anleitung für die neuen Funktionen

Nichts davon läuft von selbst. Du entscheidest, was gilt.

## Wo finde ich was?

| Bereich | Inhalt |
|---|---|
| Szenen & Profile | Szenen, Lichtprofile, Lichtbereiche, Farbpaletten |
| Einstellungen → Automationen | Regeln, Sonderfunktionen, Raumaktivitäten, Ganzes Haus, Vorlagen |
| Einstellungen → Zonen → Zone öffnen | Anwesenheit, Tageslicht und Rückkehr zur Automatik genauer einstellen |
| Verlauf | Wann und warum die Automatik geschaltet hat, Szenen und Funktionen mit Grund. „Mit Messwerten“ zeigt jeden Eintrag und die CSV-Datei |
| Einstellungen → Analyse | Laufzeit je Leuchte, Empfehlungen |
| Einstellungen → Diagnose | Hinweise und Simulator |
| Einstellungen | Hausmodi, Prioritäten, Hauszustände, Grenzwerte, Sicherung |

Seltene Felder stehen in jedem Formular unter „Erweitert“.

## Ein Licht, das dem Tag folgt

1. Szenen & Profile → Lichtprofile → eine Vorlage wählen, zum Beispiel Natürliches Tageslicht.
2. Punkte in der Kurve ziehen oder Werte eintippen. Ein Punkt kann an einer Uhrzeit, am Sonnenaufgang, am Sonnenuntergang oder an einer Sonnenhöhe hängen.
3. „An Leuchten und an anderen Tagen ansehen“ zeigt den Verlauf auf einer Leuchte.
4. Speichern, dann Zuordnen: Haus, Etage, Raum, Lichtbereich oder Leuchte. Tage, Jahreszeit und Hauszustand sind optional.
5. Zuordnung aktiv schalten.

Ein Profil passt nur eingeschaltete Leuchten an. Helligkeit und Lichtfarbe lassen sich getrennt abwählen.

## Eine Szene mit Ablauf

1. Szenen → Neue Szene. Raum wählen oder leer lassen für das ganze Haus.
2. „Aktuelles Licht übernehmen aus“ oder Leuchten einzeln einstellen. Unter „Erweitert“ stehen eigene Überblendung und späterer Start.
3. Mit „Weiteren Schritt für einen Ablauf hinzufügen“ entsteht ein Ablauf. Wiederholungen und Pause sind möglich.
4. Unter „Automatik übernimmt wieder“ das Ende wählen: nach Zeit, beim Verlassen, bei Sonnenaufgang und weitere. „Am Ende den vorherigen Zustand wiederherstellen“ gilt nur, solange niemand das Licht bedient hat.
5. „In Home Assistant als Szene anbieten“ macht daraus eine Szene für Dashboards und Sprache.

Deine Szenen in den Zonen und in Home Assistant bleiben unverändert.

## Sonderfunktionen

| Funktion | Kurz erklärt |
|---|---|
| Aufwachlicht | Dimmt vor der Weckzeit hoch, Bedienung beendet es |
| Einschlaflicht | Dimmt ab und schaltet aus. Startet von Hand oder mit deinem Auslöser |
| Mitlaufendes Licht | Nächster Raum an, verlassener Raum aus |
| Urlaubslicht | Spielt deine aufgezeichneten Zeiten leicht verändert ab |
| Nachtweg | Dunkles, warmes Licht entlang eines Wegs |
| Gästemodus | Längerer Nachlauf, Automatik auf Wunsch aus |
| Reinigungslicht | Hell für eine begrenzte Zeit, danach wie vorher. Startet von Hand oder mit deinem Auslöser |
| Fernsehlicht | Folgt dem Medienspieler |
| Alarmlicht | Szene bei Alarm, nur nach ausdrücklicher Bestätigung |
| Lichtsignal | Sanfte Impulse, zum Beispiel bei der Türklingel |
| Energiesparen | Obergrenze für automatisches Licht |

Jede Funktion hat drei Stellungen. **Aus** tut nichts. **Probelauf** rechnet mit und schreibt in den Verlauf. **Aktiv** schaltet Leuchten.

**Auslöser:** Beim Bearbeiten wählst du unter „Auslöser“ ein Gerät oder einen Helfer aus Home Assistant und unter „Startet bei“ den passenden Zustand. Bei einem Taster wählst du jeden Tastendruck oder eine bestimmte Art. War der Auslöser beim Speichern schon an, zählt erst das nächste Einschalten. Aufwachlicht startet nach der Uhrzeit, Urlaubslicht mit dem Urlaubsmodus unter Einstellungen → Hauszustände.

Das Alarmlicht ist eine Komfortfunktion. Es ersetzt keine zertifizierte Alarmanlage, Notbeleuchtung oder Brandmeldeanlage.

## Bewegungsautomatik in einem Raum ausschalten

Auf der Raumkachel der Übersicht steht der Schalter „Automatik“. Aus heißt: Das Licht reagiert dort nicht mehr auf Bewegung und du bedienst es von Hand, bis du wieder einschaltest. Brennendes Licht bleibt an. „2 von 3“ bedeutet, dass zwei von drei Zonen des Raumes laufen. Einzelne Zonen schaltest du auf der Raumseite unter „Automatik in diesem Raum“. Ein Raum im Probelauf bekommt den Schalter, sobald du ihn dort scharf stellst.

## Wenn du das Licht von Hand bedienst

Die Automatik tritt zurück und fasst genau das nicht an, was du geändert hast. Wann sie zurückkehrt, stellst du unter Einstellungen → Prioritäten und Rückkehr ein, für eine Zone auch dort. „Automatik jetzt fortsetzen“ im Raum beendet die Pause sofort.

## Warum ist das Licht so?

Das Fragezeichen an der Leuchte zeigt, welche Funktion gerade gilt, mit welcher Priorität, was dahinter zurücksteht, welche Sensorwerte zählen und wann die Automatik zurückkehrt.

Der Simulator unter Einstellungen → Diagnose beantwortet „Was wäre, wenn?“ mit denselben Regeln, ohne zu schalten.

## Beispiele

**Büro mit gleichmäßiger Helligkeit.** Vorlagen → Tageslichtregelung im Büro. Zone, Helligkeitssensor und 500 lx wählen. Danach am Abend in der Zone „Anteil der Leuchten messen“ ausführen. Die Leuchten gehen dafür kurz aus und voll an.

**Bad, in dem es beim Duschen hell bleibt.** Vorlagen → Intelligente Badezimmerbeleuchtung. Türkontakt angeben. Nach einer Bewegung bei geschlossener Tür bleibt das Licht an.

**Gute Nacht.** Automationen → Ganzes Haus → Gute Nacht → Einrichten. Räume ausnehmen, die an bleiben sollen, dann freigeben. In der Übersicht erscheint der Knopf im Baustein „Schnellzugriff“.

**Eigener Knopf für den Leseabend.** Einstellungen → Schnellzugriff → Schnellzugriff hinzufügen. Name eingeben, „Leuchten schalten“ und „Einschalten“ wählen, Stehlampe ankreuzen, Helligkeit und Lichtfarbe einstellen, speichern. Der Knopf steht sofort im Baustein „Schnellzugriff“ der Übersicht.

**Szene per HA-Automation.**

```yaml
action: light_captain.activate_scene
data:
  scene: Filmabend
  minutes: 120
```

## Fehlerbehebung

| Beobachtung | Prüfen |
|---|---|
| Profil ändert nichts | Zuordnung aktiv? Leuchte an? Fragezeichen öffnen: Vielleicht gilt eine Bedienung von Hand oder eine Szene |
| Sonderfunktion startet nicht | Steht sie auf Aktiv? Im Probelauf schaltet sie nicht. Das Protokoll nennt den Grund |
| Licht regelt ständig nach | Einstellungen → Diagnose → Hinweise. Meist hilft es, den Anteil der Leuchten zu messen oder die erlaubte Abweichung zu erhöhen |
| Licht geht aus, obwohl jemand da ist | Nachlauf verlängern, „Nachlauf wächst mit der Nutzungsdauer“ einschalten oder einen Präsenzmelder ergänzen |
| „Befehl fehlgeschlagen“ | Leuchte ist nicht erreichbar. Light Captain versucht es mit wachsendem Abstand erneut |
| „Ausschalten wird nachgeholt“ | Die Leuchte war beim Ausschalten nicht erreichbar. Sie geht aus, sobald sie wieder da ist und niemand im Raum ist |
| Light Captain „wartet“ nach dem Umstieg | Die alte Automation ist wieder eingeschaltet. In der Zone „Erneut umstellen“ oder „Zurück zur alten Automation“ wählen |
| Bereits offene Seite zeigt alte Ansicht | Browser neu laden |
| Speichern wird abgelehnt | In einem anderen Fenster wurde etwas geändert. Seite neu laden |
