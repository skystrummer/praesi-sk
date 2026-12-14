# akt III – hs 26 · Präsentation (SK)

Stand: 14.12.2026

Online: https://skystrummer.github.io/praesi-sk/
(GitHub Pages zeigt immer den Stand des Branches `main`.)

## Bearbeiten (lokal in Brave)

1. `index.html` im Projektordner mit Brave öffnen (Doppelklick oder in Brave ziehen).
2. Taste **E** oder Maus an den linken Rand → Menü → „Bearbeitung“.
3. „HTML speichern“ oder **Ctrl + S** → Die alte `index.html` überschreiben.
   Neu hinzugefügte Bilder werden gleich mit heruntergeladen → in den Ordner `links/` verschieben.
   Tipp: Brave → Einstellungen → Downloads → „Vor dem Download nach Speicherort fragen“,
   dann direkt in den Projektordner speichern.
4. In VS Code: Quellcodeverwaltung → Nachricht → „Commit“ → „Änderungen synchronisieren“.
   Nach etwa einer Minute online.

Der Editor läuft nur lokal. Online nur mit `?bearbeiten` am Ende der Adresse.

## Auf einem anderen Laptop bearbeiten

Alles (auch `links/`) liegt im Repo. Einmalig: VS Code → „Repository klonen“ →
`https://github.com/skystrummer/praesi-sk`. Danach jedes Mal **zuerst „Synchronisieren“/Pull**,
dann bearbeiten, am Schluss Commit und Synchronisieren – so arbeiten beide Laptops am selben Stand.
Raster- und Menüeinstellungen merkt sich jeder Browser selbst.

## Bearbeitungsansicht

- Das Menü bleibt eingeblendet, die Webseite steht verkleinert daneben.
  Gruppen im Menü lassen sich per Klick auf den Titel einklappen.
- Videos ruhen in der Bearbeitung (flüssigeres Verschieben).
- Ziehen verschiebt Bilder, Videos und Texte (Alt = ohne Einrasten).
- **Shift + Klick** wählt mehrere Elemente aus (nochmals Shift + Klick wählt ab, Esc hebt die Auswahl auf).
  Ziehen, Pfeiltasten, Löschen, Kopieren und Duplizieren gelten für alle.
- **Skalieren:** an den Ecken ziehen (Bilder und Videos proportional, Texte nur breiter/schmaler;
  die Kante rastet an Spalten ein, Alt = frei). Oder im Menü „Skalieren (%)“: −10 %, +10 % oder
  eigener Wert. Bei mehreren Elementen wird alles gemeinsam ab oben links skaliert.
- Pfeiltasten schieben fein (Shift = 10 px), Entf löscht, **Ctrl + Z** macht rückgängig.
- **Rechtsklick** auf ein Bild → Anordnen (vor/hinter überlappende Bilder), Duplizieren, Löschen.
  Tasten: Alt + ↑ / ↓ (eine Ebene), mit Shift ganz nach vorne/hinten, Ctrl + D dupliziert.
  Texte und Bildunterschriften liegen immer über den Bildern.
- **Ctrl + C / X / V** kopiert, schneidet aus, fügt ein (eine Rasterzeile tiefer).
  Text aus anderen Programmen wird als neuer Textblock eingefügt.
- Texte: „Text hinzufügen“, Doppelklick (oder Enter) bearbeitet, Esc beendet.
  Neue Texte brechen am Rahmenende automatisch um, der Rahmen wird höher (Haken
  „Zeilen automatisch umbrechen“; die bestehenden Texte brechen nur bei <br> um).
  Wörter markieren → Farbe wählen; weiss entfernt die Farbe. Ausrichtung links/mitte/rechts.
- Bildunterschrift und Nordpfeil direkt nach einem Bild/Video im HTML gehören zu diesem
  und wandern mit.
- **Orange/pinke Rechtecke** = Einrastpunkte der Präsentation: so viel ist auf einem
  1920 × 1080-Bildschirm sichtbar, wenn auf das Bild eingerastet wird. Sie wandern mit dem Bild.
  Abwechselnd orange/pink und versetzt, Nummer oben und unten (▲). Option „nur beim ausgewählten Bild“.
- **Seite:** Seitenhöhe im Menü, grüne Linie = Seitenende. Ragt etwas darüber hinaus, wächst die
  Seite von selbst; „Höhe an Inhalt anpassen“ kürzt sie. **Rechtsklick auf eine leere Stelle** →
  „Platz einfügen“ (Menge im Menü, Standard 1080 px) oder „Leeren Platz entfernen“: alles unterhalb
  der Linie rutscht mit.
- Ungespeicherte Änderungen: Brave warnt beim Schliessen oder Neuladen.

## Raster

Passend zum InDesign-Layout 1920 × 1080 (7 × 7), Hilfslinien nur im Satzspiegel:

| | |
|---|---|
| Rand links/rechts | 200 px (Satzspiegel 200–1720) |
| Spalten | 7 × 200 px, Abstand 20 px |
| Zeilen | 7 pro 1080 px = 154.3 px |

Eingerastet wird linke Kante, rechte Kante oder Mitte, je nachdem, was am nächsten liegt.
Die Seitenmitte (960) ist die Mitte der 4. Spalte. Im Menü änderbar, „Raster zurücksetzen“
stellt diese Werte wieder her.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Präsentation: Inhalte, Positionen (`--x`, `--y`, `--b`), Seitenhöhe (`--hoehe` an `.leinwand`), Präsentations-Script |
| `bearbeiten.css` | Aussehen der Bearbeitungsansicht (graues Menü, Raster, Rahmen) |
| `bearbeiten.js` | Bearbeitungsansicht; Einstellungen oben in `CONFIG` |
| `links/` | Bilder, Videos und Schrift |
