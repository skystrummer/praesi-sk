# akt II – hs 26 · Präsentation

Online: https://skystrummer.github.io/praesi-sk/
(GitHub Pages zeigt immer den Stand des Branches `main`.)

## In VS Code weiterarbeiten

1. **Repository holen** (einmalig): In VS Code `Ctrl/Cmd + Shift + P` → „Git: Clone“ →
   `https://github.com/skystrummer/praesi-sk` eingeben → Ordner wählen → „Öffnen“.
2. **Erweiterung installieren:** VS Code fragt unten rechts nach den empfohlenen
   Erweiterungen → „Installieren“ (das ist **Live Preview** von Microsoft).
3. **Vorschau starten:** `index.html` öffnen → oben rechts auf das Vorschau-Symbol klicken
   (oder `Ctrl/Cmd + Shift + P` → „Live Preview: Show Preview“).
   Nach jedem Speichern aktualisiert sich die Vorschau.
4. **Änderungen hochladen:** Links „Quellcodeverwaltung“ → Nachricht eingeben →
   „Commit“ → „Änderungen synchronisieren“. Was auf `main` landet, ist nach etwa
   einer Minute online.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Präsentation: Inhalte, Positionen (`--x`, `--y`, `--b`), Präsentations-Script |
| `bearbeiten.css` | Aussehen der Bearbeitungsansicht (Menü, Raster, Rahmen) |
| `bearbeiten.js` | Bearbeitungsansicht: Menü, Raster, Ziehen, Bilder hinzufügen/löschen, Speichern |
| `links/` | Bilder, Videos und Schrift |

## Bearbeitungsansicht

- Maus an den linken Rand → Menü. Taste **E** wechselt Präsentation ⇄ Bearbeitung.
- Raster: 5 Spalten × 5 Zeilen pro Bildschirmhöhe, im Menü änderbar.
- Ziehen verschiebt Bilder, Videos und Texte (Alt = ohne Einrasten), Pfeiltasten schieben fein,
  Doppelklick bearbeitet Text, Entf löscht.
- „HTML speichern“ lädt eine neue `index.html` herunter. Damit die Datei im Projekt ersetzen
  (neue Bilder zusätzlich in `links/` kopieren) und dann committen.
