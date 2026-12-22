# Raumbilder einrichten

Jeder Raum zeigt ohne weitere Einstellung ein Bild. Die Reihenfolge ist: eigene Auswahl, Bereichsbild aus Home Assistant, Standardbild passend zu Name, Alias oder Symbol des Bereichs, neutrales Bild. „Ohne Bild“ schaltet das Bild für einen Raum ab. Zonen ohne gültigen Bereich zeigen kein Bild.

Die 14 Standardbilder liegen in custom_components/light_captain/rooms und werden unter /light_captain/rooms ausgeliefert. Sie sind mit room-art/render.cjs und room-art/scenes.cjs aus einfachen Formen berechnet. Fremde Fotos oder Modelle sind nicht enthalten. Bei einer Änderung an den Bildern in panel.js die Zahl hinter ?v= in stockUrl erhöhen. Eine Auswahl wird als std:Name in roomImages gespeichert. Ein unbekannter Name zeigt das neutrale Bild.

1. Einer Zone Leuchten eines eindeutigen HA-Bereichs zuweisen oder im Zoneneditor den lokalen Bereich auswählen. Ohne gültigen Bereich bleibt die Zone bedienbar. Es wird keine Fotozuordnung nach Namen geraten.
2. In der Übersicht den Raum öffnen und das Bildsymbol wählen. Unter Zonen → Fotos steht es auch auf der Karte. Beim Bearbeiten der Übersicht und im Einrichtungsassistenten genügt ein Tipp auf das Bild. Alle Zonen mit derselben Bereichs-ID verwenden dieselbe Fotoeinstellung.
3. Automatisch, ein Standardbild, ein eigenes Foto oder Ohne Bild auswählen. Bei einem eigenen Foto die Vorschau prüfen. Zoom, horizontale und vertikale Position, Abdunkelung und Überlagerung verändern nur die Darstellung. Speichern übernimmt den Ausschnitt, Abbrechen überträgt keine ausgewählte Datei.
4. Zum Entfernen der Zuordnung wieder Automatisch wählen und den Ausschnitt zurücksetzen. Ohne Bild unterdrückt auch Bereichsbild und Standardbild. Ein veraltetes oder fehlendes Bild lässt die Bedienelemente verfügbar.

## Verarbeitung und Datenschutz

JPEG, PNG und WebP bis 10 MiB werden anhand von MIME-Typ, Dateisignatur und Browserdekodierung geprüft. Der Browser zeichnet eine Kopie mit maximal 1280 Pixeln Kantenlänge und kodiert sie als JPEG. Dateiname und ursprüngliche EXIF-Daten werden nicht übernommen. Ein vollständig transparenter Hintergrund kann im JPEG dunkel erscheinen.

Bei ausdrücklichem Speichern wird [Home Assistants Bild-Upload](https://github.com/home-assistant/frontend/blob/dev/src/data/image_upload.ts) verwendet. Die Bildkomponente muss dafür verfügbar sein. Die Karte lädt eine 512er Vorschau bei Bedarf. Als Bereichsbild werden lokale /local/-Pfade oder passende Bilddienstpfade auf derselben Installation unterstützt. Keine externen Bilder, Daten-URLs oder Kamera-Token. [Home Assistant liefert Bilder über ihren Link ohne Anmeldung aus](https://github.com/home-assistant/core/blob/dev/homeassistant/components/image_upload/__init__.py). Nur entsprechend geeignete Fotos verwenden.

Der Admin-Befehl light_captain/room_image überprüft Bereich, bisherige Einstellung und Wertebereiche. Er speichert die Bild-ID und Darstellung pro area_id in roomImages. Keine Bilddaten in Connect, Lernprotokollen, neutralen Profilen oder Diagnoseexporten. Beim Wechsel ist eine zusätzliche Dateilöschung nur nach Auswahl und Bestätigung möglich. Andere bekannte Zuordnungen verhindern die Löschung. Verwendungen in externen Dashboards vorab selbst prüfen.

Die private JSON-Sicherung enthält die Zuordnungen. Die Dateien erfordern eine zusätzliche vollständige HA-Sicherung einschließlich Bildspeicher und gegebenenfalls lokaler Dateien. Bei Wiederherstellung zuerst Dateien und Bereiche bereitstellen und dann die Übernahme der Zuordnungen bestätigen. Ein Import auf einer fremden Installation soll ohne private Bildzuordnungen erfolgen. Die reale Wiederherstellung wurde noch nicht getestet.
