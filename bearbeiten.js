/* =========================================================
   BEARBEITUNGSANSICHT
   ---------------------------------------------------------
   Maus an den linken Rand  → Menü erscheint
   Taste E                  → Präsentation ⇄ Bearbeitung

   In der Bearbeitung:
     Ziehen                 → Bild, Video oder Text verschieben (rastet am Raster ein)
     Alt beim Ziehen        → ohne Einrasten verschieben
     Klick                  → Element auswählen (Werte erscheinen im Menü)
     Pfeiltasten            → ausgewähltes Element um 1 px schieben (Shift = 10 px)
     Entf / Backspace       → ausgewähltes Element löschen
     Doppelklick auf Text   → Text bearbeiten (Esc oder Klick daneben = fertig)
     "HTML speichern"       → lädt die geänderte index.html herunter
   ========================================================= */
(() => {
  const html     = document.documentElement;
  const leinwand = document.querySelector('.leinwand');
  const VERSCHIEBBAR = '.bild, .video-rahmen, .text';
  const SPEICHER = 'praesi-editor';   // Rastereinstellungen im Browser merken

  /* ---------- Einstellungen ---------- */
  const einstellungen = Object.assign(
    { spalten: 5, zeilen: 5, rasterAn: true, einrasten: true },
    JSON.parse(localStorage.getItem(SPEICHER) || '{}')
  );
  function speichereEinstellungen() {
    localStorage.setItem(SPEICHER, JSON.stringify(einstellungen));
  }

  /* ---------- Menü und Raster anlegen ---------- */
  const ausloeser = document.createElement('div');
  ausloeser.className = 'editor-ausloeser';
  ausloeser.dataset.editor = '';

  const menu = document.createElement('aside');
  menu.className = 'editor-menu';
  menu.dataset.editor = '';
  menu.innerHTML = `
    <h2>Layout</h2>
    <div class="editor-modus">
      <button type="button" data-modus="praesentation">Präsentation</button>
      <button type="button" data-modus="bearbeiten">Bearbeitung</button>
    </div>
    <p class="editor-hinweis">Taste E wechselt die Ansicht.</p>

    <div class="editor-nur-bearbeiten">
      <h3>Raster</h3>
      <label class="haken"><input type="checkbox" id="ed-raster-an"> Raster anzeigen</label>
      <label class="haken"><input type="checkbox" id="ed-einrasten"> Am Raster einrasten</label>
      <label>Spalten (Breite)        <input type="number" id="ed-spalten" min="1" max="48"></label>
      <label>Zeilen (pro Bildschirm) <input type="number" id="ed-zeilen"  min="1" max="48"></label>

      <h3>Auswahl</h3>
      <p class="editor-hinweis" id="ed-auswahl-info">Nichts ausgewählt – Element anklicken.</p>
      <label>x       <input type="number" id="ed-x" step="1"></label>
      <label>y       <input type="number" id="ed-y" step="1"></label>
      <label>Breite  <input type="number" id="ed-b" step="1" min="10"></label>
      <button type="button" class="gefahr" id="ed-loeschen">Ausgewähltes löschen</button>

      <h3>Bilder</h3>
      <button type="button" id="ed-neu">Bild hinzufügen …</button>
      <input type="file" id="ed-datei" accept="image/*" multiple hidden>
      <p class="editor-hinweis">Neue Bilder zusätzlich in den Ordner „links“ kopieren.</p>

      <h3>Speichern</h3>
      <button type="button" id="ed-speichern">HTML speichern</button>
      <p class="editor-hinweis">Lädt die geänderte index.html herunter. Damit die alte Datei ersetzen.</p>
    </div>`;

  const raster = document.createElement('div');
  raster.className = 'editor-raster';
  raster.dataset.editor = '';

  document.body.append(ausloeser, menu);
  leinwand.append(raster);

  const $ = (id) => menu.querySelector('#' + id);
  const feld = {
    rasterAn: $('ed-raster-an'), einrasten: $('ed-einrasten'),
    spalten: $('ed-spalten'), zeilen: $('ed-zeilen'),
    x: $('ed-x'), y: $('ed-y'), b: $('ed-b'),
    info: $('ed-auswahl-info'), loeschen: $('ed-loeschen'),
    neu: $('ed-neu'), datei: $('ed-datei'), speichern: $('ed-speichern'),
  };

  /* ---------- Menü ein-/ausblenden ---------- */
  let schliessTimer;
  function menuAuf()  { clearTimeout(schliessTimer); menu.classList.add('offen'); }
  function menuZu()   { schliessTimer = setTimeout(() => menu.classList.remove('offen'), 300); }
  ausloeser.addEventListener('mouseenter', menuAuf);
  menu.addEventListener('mouseenter', menuAuf);
  menu.addEventListener('mouseleave', menuZu);

  /* ---------- Ansicht wechseln ---------- */
  const istBearbeiten = () => html.classList.contains('bearbeiten');

  function setzeModus(bearbeiten) {
    html.classList.toggle('bearbeiten', bearbeiten);
    menu.querySelectorAll('[data-modus]').forEach(b =>
      b.classList.toggle('aktiv', (b.dataset.modus === 'bearbeiten') === bearbeiten));
    if (!bearbeiten) { textFertig(); waehle(null); }
  }
  menu.querySelectorAll('[data-modus]').forEach(b =>
    b.addEventListener('click', () => setzeModus(b.dataset.modus === 'bearbeiten')));

  /* ---------- Raster ---------- */
  function rasterAnwenden() {
    html.style.setProperty('--spalten', einstellungen.spalten);
    html.style.setProperty('--zeilen',  einstellungen.zeilen);
    html.classList.toggle('raster-an', einstellungen.rasterAn);
    feld.spalten.value      = einstellungen.spalten;
    feld.zeilen.value       = einstellungen.zeilen;
    feld.rasterAn.checked   = einstellungen.rasterAn;
    feld.einrasten.checked  = einstellungen.einrasten;
  }
  function zahl(wert, min, max) {
    const n = Math.round(Number(wert));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
  }
  feld.spalten.addEventListener('input', () => {
    einstellungen.spalten = zahl(feld.spalten.value, 1, 48); speichereEinstellungen(); rasterAnwenden();
  });
  feld.zeilen.addEventListener('input', () => {
    einstellungen.zeilen = zahl(feld.zeilen.value, 1, 48); speichereEinstellungen(); rasterAnwenden();
  });
  feld.rasterAn.addEventListener('change', () => {
    einstellungen.rasterAn = feld.rasterAn.checked; speichereEinstellungen(); rasterAnwenden();
  });
  feld.einrasten.addEventListener('change', () => {
    einstellungen.einrasten = feld.einrasten.checked; speichereEinstellungen();
  });
  rasterAnwenden();

  /* ---------- Umrechnung Bildschirm ⇄ Design-Pixel ---------- */
  // 1 Design-Pixel in Bildschirm-Pixeln (berücksichtigt den Zoom)
  function u() {
    const z = parseFloat(getComputedStyle(html).getPropertyValue('--zoom')) || 1;
    return html.clientWidth / 1920 * z;
  }
  const spaltenBreite = () => 1920 / einstellungen.spalten;                    // Design-Pixel
  const zeilenHoehe   = () => window.innerHeight / u() / einstellungen.zeilen; // Design-Pixel

  // Kante (links/oben) oder gegenüberliegende Kante am nächsten Rasterstrich ausrichten
  function rasten(pos, groesse, schritt) {
    const a = Math.round(pos / schritt) * schritt;                         // Anfang am Raster
    const e = Math.round((pos + groesse) / schritt) * schritt - groesse;   // Ende am Raster
    return Math.abs(a - pos) <= Math.abs(e - pos) ? a : e;
  }

  const wert = (el, name) => parseFloat(el.style.getPropertyValue(name)) || 0;
  function setze(el, name, v) { el.style.setProperty(name, Math.round(v)); }

  /* ---------- Auswahl ---------- */
  let auswahl = null;

  function beschreibung(el) {
    if (el.classList.contains('bild')) return 'Bild: ' + decodeURIComponent((el.dataset.datei || el.getAttribute('src')).split('/').pop());
    if (el.classList.contains('video-rahmen')) return 'Video: ' + el.querySelector('video').getAttribute('src').split('/').pop();
    return 'Text: „' + el.textContent.trim().slice(0, 30) + '…“';
  }

  function waehle(el) {
    if (auswahl) auswahl.classList.remove('editor-auswahl');
    auswahl = el;
    if (el) el.classList.add('editor-auswahl');
    auswahlAnzeigen();
  }

  function auswahlAnzeigen() {
    const an = !!auswahl;
    [feld.x, feld.y, feld.b, feld.loeschen].forEach(f => f.disabled = !an);
    feld.info.textContent = an ? beschreibung(auswahl) : 'Nichts ausgewählt – Element anklicken.';
    feld.x.value = an ? wert(auswahl, '--x') : '';
    feld.y.value = an ? wert(auswahl, '--y') : '';
    feld.b.value = an ? wert(auswahl, '--b') : '';
  }

  [['x', '--x'], ['y', '--y'], ['b', '--b']].forEach(([f, name]) => {
    feld[f].addEventListener('input', () => {
      if (!auswahl || feld[f].value === '') return;
      setze(auswahl, name, Number(feld[f].value));
    });
  });

  function loeschen() {
    if (!auswahl) return;
    const el = auswahl;
    waehle(null);
    if (el.dataset.datei && el.src.startsWith('blob:')) URL.revokeObjectURL(el.src);
    el.remove();
  }
  feld.loeschen.addEventListener('click', loeschen);

  /* ---------- Ziehen ---------- */
  let zug = null;

  leinwand.addEventListener('pointerdown', (e) => {
    if (!istBearbeiten() || e.button !== 0) return;
    const el = e.target.closest(VERSCHIEBBAR);
    if (!el || el.isContentEditable) return;
    if (bearbeiteterText && el !== bearbeiteterText) textFertig();
    e.preventDefault();
    waehle(el);
    const r = el.getBoundingClientRect(), f = u();
    zug = {
      el, f,
      startMausX: e.clientX, startMausY: e.clientY,
      startX: wert(el, '--x'), startY: wert(el, '--y'),
      breite: r.width / f, hoehe: r.height / f,
    };
    el.setPointerCapture(e.pointerId);
  });

  leinwand.addEventListener('pointermove', (e) => {
    if (!zug) return;
    let x = zug.startX + (e.clientX - zug.startMausX) / zug.f;
    let y = zug.startY + (e.clientY - zug.startMausY) / zug.f;
    if (einstellungen.einrasten && !e.altKey) {
      x = rasten(x, zug.breite, spaltenBreite());
      y = rasten(y, zug.hoehe,  zeilenHoehe());
    }
    setze(zug.el, '--x', x);
    setze(zug.el, '--y', y);
    auswahlAnzeigen();
  });

  function zugEnde() { zug = null; }
  leinwand.addEventListener('pointerup', zugEnde);
  leinwand.addEventListener('pointercancel', zugEnde);

  // Klick aufs Video hält es in der Bearbeitung nicht an
  leinwand.addEventListener('click', (e) => { if (istBearbeiten()) e.stopPropagation(); }, true);

  // Bilder nicht als Datei aus dem Browser ziehen
  leinwand.addEventListener('dragstart', (e) => { if (istBearbeiten()) e.preventDefault(); });

  // Klick ins Leere hebt die Auswahl auf
  document.addEventListener('pointerdown', (e) => {
    if (!istBearbeiten() || menu.contains(e.target)) return;
    if (!e.target.closest(VERSCHIEBBAR)) { textFertig(); waehle(null); }
  });

  /* ---------- Text bearbeiten (Doppelklick) ---------- */
  let bearbeiteterText = null;

  leinwand.addEventListener('dblclick', (e) => {
    if (!istBearbeiten()) return;
    const el = e.target.closest('.text');
    if (!el) return;
    textFertig();
    bearbeiteterText = el;
    el.contentEditable = 'true';
    el.focus();
  });

  function textFertig() {
    if (!bearbeiteterText) return;
    bearbeiteterText.removeAttribute('contenteditable');
    bearbeiteterText = null;
    window.getSelection().removeAllRanges();
  }

  /* ---------- Tastatur ---------- */
  document.addEventListener('keydown', (e) => {
    const imFeld = e.target.closest && (e.target.closest('input, textarea') || e.target.isContentEditable);

    if (bearbeiteterText && e.key === 'Escape') { textFertig(); e.preventDefault(); return; }
    if (imFeld) { e.stopImmediatePropagation(); return; }   // Tippen in Feldern/Texten nicht abfangen
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'e' || e.key === 'E') {
      setzeModus(!istBearbeiten());
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (!istBearbeiten()) return;

    // In der Bearbeitung steuern die Tasten das ausgewählte Element, nicht die Präsentation
    e.stopImmediatePropagation();
    if (!auswahl) return;
    const s = e.shiftKey ? 10 : 1;
    const schiebe = { ArrowLeft: ['--x', -s], ArrowRight: ['--x', s], ArrowUp: ['--y', -s], ArrowDown: ['--y', s] }[e.key];
    if (schiebe) {
      setze(auswahl, schiebe[0], wert(auswahl, schiebe[0]) + schiebe[1]);
      auswahlAnzeigen();
      e.preventDefault();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      loeschen();
      e.preventDefault();
    }
  }, true);   // vor den Tasten der Präsentation

  /* ---------- Mausrad: in der Bearbeitung normal scrollen ---------- */
  window.addEventListener('wheel', (e) => {
    if (istBearbeiten() && !e.ctrlKey) e.stopImmediatePropagation();
  }, { capture: true, passive: true });

  /* ---------- Bilder hinzufügen ---------- */
  feld.neu.addEventListener('click', () => feld.datei.click());

  feld.datei.addEventListener('change', () => {
    const f = u();
    const spalte = spaltenBreite();
    // oben links in der Rasterzelle, die gerade im Bildschirm oben ist
    let y = rasten((window.scrollY - leinwand.offsetTop) / f + zeilenHoehe(), 0, zeilenHoehe());
    let x = spalte;
    [...feld.datei.files].forEach((datei, i) => {
      const img = document.createElement('img');
      img.className = 'bild';
      img.src = URL.createObjectURL(datei);
      img.dataset.datei = 'links/' + datei.name;          // so steht es später in der HTML
      img.style.cssText = `--x:${Math.round(x + i * 40)}; --y:${Math.round(y + i * 40)}; --b:${Math.round(spalte * 2)}`;
      leinwand.insertBefore(img, raster);
      waehle(img);
    });
    feld.datei.value = '';
  });

  /* ---------- HTML speichern ---------- */
  function sauberesHtml() {
    const kopie = html.cloneNode(true);

    // alles, was nur der Editor oder die Scripts beim Laden erzeugen, entfernen
    kopie.querySelectorAll('[data-editor]').forEach(el => el.remove());
    const leiste = kopie.querySelector('#namen');
    if (leiste) leiste.replaceChildren();
    kopie.removeAttribute('class');
    kopie.removeAttribute('style');
    kopie.querySelectorAll('.editor-auswahl, .maus-aktiv, .pausiert').forEach(el =>
      el.classList.remove('editor-auswahl', 'maus-aktiv', 'pausiert'));
    kopie.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));

    // neue Bilder zeigen auf den Ordner "links"
    kopie.querySelectorAll('img[data-datei]').forEach(img => {
      img.setAttribute('src', img.dataset.datei);
      img.removeAttribute('data-datei');
    });
    kopie.querySelectorAll('.bild, .video-rahmen, .text').forEach(el => {
      if (el.getAttribute('class') === '') el.removeAttribute('class');
    });

    return '<!DOCTYPE html>\n' + kopie.outerHTML + '\n';
  }

  feld.speichern.addEventListener('click', () => {
    textFertig();
    const blob = new Blob([sauberesHtml()], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'index.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // Zum Testen von aussen erreichbar
  window.editor = { setzeModus, sauberesHtml };

  setzeModus(false);
})();
