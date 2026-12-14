/* =========================================================
   BEARBEITUNGSANSICHT
   ---------------------------------------------------------
   Läuft nur lokal (Datei im Browser geöffnet) oder online mit
   "?bearbeiten" am Ende der Adresse.

   Maus an den linken Rand  → Menü erscheint (in der Bearbeitung immer)
   Taste E                  → Präsentation ⇄ Bearbeitung
   Ctrl + S                 → HTML speichern (lädt die geänderte index.html und neue Bilder herunter)

   In der Bearbeitung:
     Ziehen                 → Bild, Video oder Text verschieben (rastet am Raster ein)
     Alt beim Ziehen        → ohne Einrasten verschieben
     Klick                  → Element auswählen (Werte erscheinen im Menü)
     Shift + Klick          → mehrere Elemente auswählen / wieder abwählen
     Ecken ziehen           → skalieren (Bilder proportional, Texte nur breiter/schmaler)
     Pfeiltasten            → Auswahl um 1 px schieben (Shift = 10 px)
     Entf / Backspace       → Auswahl löschen
     Esc                    → Auswahl aufheben
     Rechtsklick Element    → Anordnen (vor/hinter andere Bilder), Duplizieren, Löschen
     Rechtsklick leer       → Platz einfügen / leeren Platz entfernen (alles darunter rutscht mit)
     Alt + ↑ / ↓            → eine Ebene vor / zurück (mit Shift: ganz nach vorne / hinten)
     Ctrl + D               → duplizieren
     Ctrl + C / X / V       → kopieren / ausschneiden / einfügen
                              (Text aus anderen Programmen wird ein neuer Text)
     Ctrl + Z               → letzten Schritt rückgängig
     Doppelklick auf Text   → Text bearbeiten (Esc oder Klick daneben = fertig)

   Bildunterschriften (.beschriftung) und Nordpfeile, die im HTML direkt
   nach einem Bild/Video stehen, gehören zu diesem: Sie wandern beim
   Verschieben und Skalieren mit und werden mit ihm gelöscht und kopiert.

   Orange Rechtecke = Einrastpunkte der Präsentation: So viel ist auf
   einem 1920 × 1080-Bildschirm zu sehen, wenn auf das Bild eingerastet wird.
   ========================================================= */
(() => {
  /* ---------- EINSTELLUNGEN ---------- */
  const CONFIG = {
    // Raster passend zum InDesign-Layout (1920 × 1080):
    // Satzspiegel 200–1720 px, 7 Spalten à 200 px, 20 px Abstand, 7 Zeilen pro 1080 px.
    raster: { rand: 200, spalten: 7, abstand: 20, zeilen: 7, an: true, einrasten: true, stationen: true, nurAuswahl: false },
    format: { breite: 1920, hoehe: 1080 },   // Präsentationsformat in Design-Pixeln
    zugSchwelle: 4,                          // Bildschirm-Pixel Mausweg, bevor ein Klick zum Ziehen wird
    rueckgaengigMax: 100,                    // so viele Schritte merkt sich Ctrl + Z
    neuerText: 'Neuer Text',                 // Inhalt von "Text hinzufügen"
    platz: 1080,                             // so viel Platz fügt "Platz einfügen" ein (Design-Pixel, im Menü änderbar)
    seiteStandard: 14600,                    // Seitenhöhe, wenn im HTML keine steht (wie in index.html)
    minBreite: 20,                           // kleinste Breite beim Skalieren (Design-Pixel)
    kantenFang: 30,                          // Skalieren: so nah (Design-Pixel) rastet die Kante an einer Spalte ein
    // Textfarben aus index.html (Klasse → Anzeige im Menü)
    farben: { rot: '#e05f47', blau: '#3e5aa8', gruen: '#527353', violett: '#807dac', knallrot: '#ff0000' },
  };

  /* ---------- Nur lokal oder mit ?bearbeiten ---------- */
  const lokal = location.protocol === 'file:' ||
                ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!lokal && !new URLSearchParams(location.search).has('bearbeiten')) return;

  const html     = document.documentElement;
  const leinwand = document.querySelector('.leinwand');
  const VERSCHIEBBAR = '.bild, .video-rahmen, .text';
  const BILDER = '.bild, .video-rahmen';
  const EDITOR_KLASSEN = ['editor-auswahl', 'editor-anhang', 'editor-zieht', 'maus-aktiv', 'pausiert'];
  const SPEICHER = 'praesi-editor-raster-7x7';   // Einstellungen im Browser merken

  const einstellungen = Object.assign({ platz: CONFIG.platz }, CONFIG.raster,
    JSON.parse(localStorage.getItem(SPEICHER) || '{}'));
  function speichereEinstellungen() {
    localStorage.setItem(SPEICHER, JSON.stringify(einstellungen));
  }

  /* ---------- Menü, Raster und Einrastpunkte anlegen ---------- */
  const ausloeser = document.createElement('div');
  ausloeser.className = 'editor-ausloeser';
  ausloeser.dataset.editor = '';

  const farbKnoepfe = Object.entries(CONFIG.farben).map(([klasse, farbe]) =>
    `<button type="button" class="editor-farbe" data-farbe="${klasse}" title="${klasse}"><span style="background:${farbe}"></span></button>`
  ).join('') + `<button type="button" class="editor-farbe" data-farbe="" title="weiss (Farbe entfernen)"><span style="background:#fff"></span></button>`;

  const menu = document.createElement('aside');
  menu.className = 'editor-menu';
  menu.dataset.editor = '';
  menu.innerHTML = `
    <h2>Layout</h2>
    <div class="editor-modus">
      <button type="button" data-modus="praesentation">Präsentation</button>
      <button type="button" data-modus="bearbeiten">Bearbeitung</button>
    </div>
    <p class="editor-hinweis">Taste E wechselt die Ansicht. Ctrl + S speichert.</p>

    <div class="editor-nur-bearbeiten">
      <details data-gruppe="raster" open><summary><h3>Raster</h3></summary>
      <label class="haken"><input type="checkbox" id="ed-raster-an"> Raster anzeigen</label>
      <label class="haken"><input type="checkbox" id="ed-einrasten"> Am Raster einrasten</label>
      <label>Spalten              <input type="number" id="ed-spalten" min="1" max="10"></label>
      <label>Spaltenabstand (px)  <input type="number" id="ed-abstand" min="0" max="200"></label>
      <label>Rand links/rechts    <input type="number" id="ed-rand"    min="0" max="600"></label>
      <label>Zeilen pro 1080 px   <input type="number" id="ed-zeilen"  min="1" max="48"></label>
      <p class="editor-hinweis" id="ed-raster-info"></p>
      <button type="button" id="ed-raster-standard">Raster zurücksetzen</button>
      </details>

      <details data-gruppe="einrasten" open><summary><h3>Einrastpunkte Präsentation</h3></summary>
      <label class="haken"><input type="checkbox" id="ed-stationen"> Rechtecke anzeigen</label>
      <label class="haken"><input type="checkbox" id="ed-nur-auswahl"> nur beim ausgewählten Bild</label>
      <p class="editor-hinweis">Ein Rechteck = ein Bildschirm 1920 × 1080, wenn die Präsentation
        auf dieses Bild einrastet. Nummer oben und unten (▲).</p>
      </details>

      <details data-gruppe="auswahl" open><summary><h3>Auswahl</h3></summary>
      <p class="editor-hinweis" id="ed-auswahl-info">Nichts ausgewählt – Element anklicken.</p>
      <label>x       <input type="number" id="ed-x" step="1"></label>
      <label>y       <input type="number" id="ed-y" step="1"></label>
      <label>Breite  <input type="number" id="ed-b" step="1" min="${CONFIG.minBreite}"></label>
      <label>Skalieren (%) <input type="number" id="ed-prozent" min="1" max="1000" step="1" value="100"></label>
      <div class="editor-reihe">
        <button type="button" data-prozent="90">−10 %</button>
        <button type="button" data-prozent="110">+10 %</button>
        <button type="button" data-prozent="feld" title="Prozentwert aus dem Feld anwenden (auch Enter)">Anwenden</button>
      </div>
      <button type="button" class="gefahr" id="ed-loeschen">Ausgewähltes löschen</button>
      <button type="button" id="ed-zurueck">Rückgängig (Ctrl + Z)</button>
      <p class="editor-hinweis">Shift + Klick = mehrere auswählen. Ecken ziehen = skalieren
        (Alt = ohne Einrasten). Rechtsklick → Anordnen.</p>
      </details>

      <details data-gruppe="seite" open><summary><h3>Seite</h3></summary>
      <label>Seitenhöhe (px) <input type="number" id="ed-hoehe" min="1080" step="1"></label>
      <button type="button" id="ed-hoehe-anpassen">Höhe an Inhalt anpassen</button>
      <label>Platz (px)      <input type="number" id="ed-platz" min="1" step="1"></label>
      <p class="editor-hinweis">Rechtsklick auf eine leere Stelle → Platz einfügen oder leeren
        Platz entfernen. Alles darunter rutscht mit. Ragt etwas über das Seitenende hinaus,
        wächst die Seite von selbst.</p>
      </details>

      <details data-gruppe="text" open><summary><h3>Text</h3></summary>
      <button type="button" id="ed-text-neu">Text hinzufügen</button>
      <label class="haken"><input type="checkbox" id="ed-umbruch"> Zeilen automatisch umbrechen</label>
      <div class="editor-reihe" id="ed-ausrichtung">
        <button type="button" data-ausrichtung="" title="linksbündig">links</button>
        <button type="button" data-ausrichtung="mitte" title="zentriert">mitte</button>
        <button type="button" data-ausrichtung="rechts" title="rechtsbündig">rechts</button>
      </div>
      <div class="editor-reihe">${farbKnoepfe}</div>
      <p class="editor-hinweis">Doppelklick in einen Text, Wörter markieren, Farbe wählen.
        Ausrichtung und Umbruch gelten für die ausgewählten Texte.</p>
      </details>

      <details data-gruppe="bilder" open><summary><h3>Bilder</h3></summary>
      <button type="button" id="ed-neu">Bild hinzufügen …</button>
      <input type="file" id="ed-datei" accept="image/*" multiple hidden>
      <p class="editor-hinweis">Neue Bilder lädt „HTML speichern“ mit herunter – in den Ordner „links“ verschieben.</p>
      </details>

      <details data-gruppe="speichern" open><summary><h3>Speichern</h3></summary>
      <button type="button" id="ed-speichern">HTML speichern (Ctrl + S)</button>
      <p class="editor-hinweis" id="ed-speicher-info">Lädt die geänderte index.html herunter. Damit die alte Datei ersetzen.</p>
      </details>
    </div>`;

  // Rechtsklick-Menü: ein Teil für Elemente, einer für leere Stellen
  const kontext = document.createElement('div');
  kontext.className = 'editor-kontext';
  kontext.dataset.editor = '';
  kontext.hidden = true;
  kontext.innerHTML = `
    <div data-teil="element">
      <p>Anordnen</p>
      <button type="button" data-ebene="ganz-vorne">In den Vordergrund <kbd>Alt+Shift+↑</kbd></button>
      <button type="button" data-ebene="vorne">Eine Ebene nach vorne <kbd>Alt+↑</kbd></button>
      <button type="button" data-ebene="hinten">Eine Ebene nach hinten <kbd>Alt+↓</kbd></button>
      <button type="button" data-ebene="ganz-hinten">In den Hintergrund <kbd>Alt+Shift+↓</kbd></button>
      <hr>
      <button type="button" data-aktion="text">Text bearbeiten <kbd>Enter</kbd></button>
      <button type="button" data-aktion="duplizieren">Duplizieren <kbd>Ctrl+D</kbd></button>
      <button type="button" data-aktion="loeschen">Löschen <kbd>Entf</kbd></button>
    </div>
    <div data-teil="leer">
      <p>Seite ab dieser Linie</p>
      <button type="button" data-platz="einfuegen">Platz einfügen <kbd></kbd></button>
      <button type="button" data-platz="entfernen">Leeren Platz entfernen <kbd></kbd></button>
    </div>`;
  const kontextElement = kontext.querySelector('[data-teil="element"]');
  const kontextLeer    = kontext.querySelector('[data-teil="leer"]');

  // Raster: Spalten und Zeilen im Satzspiegel
  const raster = document.createElement('div');
  raster.className = 'editor-raster';
  raster.dataset.editor = '';
  raster.innerHTML = '<div class="editor-spalten"></div>';

  // Einrastpunkte: ein Rechteck pro Bild/Video
  const stationenEbene = document.createElement('div');
  stationenEbene.className = 'editor-stationen';
  stationenEbene.dataset.editor = '';

  // Anfasser an den Ecken des ausgewählten Elements (skalieren)
  const griffe = document.createElement('div');
  griffe.className = 'editor-griffe';
  griffe.dataset.editor = '';
  griffe.hidden = true;
  griffe.innerHTML = ['nw', 'ne', 'sw', 'se'].map(e => `<i class="editor-griff" data-ecke="${e}"></i>`).join('');

  // Linie, ab der beim Rechtsklick Platz eingefügt / entfernt wird
  const platzLinie = document.createElement('div');
  platzLinie.className = 'editor-platzlinie';
  platzLinie.dataset.editor = '';
  platzLinie.hidden = true;

  document.body.append(ausloeser, menu, kontext);

  // Gruppen im Menü: auf-/zugeklappt merken
  const GRUPPEN = 'praesi-editor-gruppen';
  const gruppenZu = JSON.parse(localStorage.getItem(GRUPPEN) || '[]');
  menu.querySelectorAll('details[data-gruppe]').forEach(d => {
    if (gruppenZu.includes(d.dataset.gruppe)) d.open = false;
    d.addEventListener('toggle', () => localStorage.setItem(GRUPPEN, JSON.stringify(
      [...menu.querySelectorAll('details[data-gruppe]:not([open])')].map(x => x.dataset.gruppe))));
  });
  leinwand.append(stationenEbene, raster, griffe, platzLinie);

  const $ = (id) => menu.querySelector('#' + id);
  const feld = {
    rasterAn: $('ed-raster-an'), einrasten: $('ed-einrasten'), stationen: $('ed-stationen'), nurAuswahl: $('ed-nur-auswahl'),
    spalten: $('ed-spalten'), abstand: $('ed-abstand'), rand: $('ed-rand'), zeilen: $('ed-zeilen'),
    rasterInfo: $('ed-raster-info'), rasterStandard: $('ed-raster-standard'),
    x: $('ed-x'), y: $('ed-y'), b: $('ed-b'), prozent: $('ed-prozent'),
    info: $('ed-auswahl-info'), loeschen: $('ed-loeschen'), zurueck: $('ed-zurueck'),
    hoehe: $('ed-hoehe'), hoeheAnpassen: $('ed-hoehe-anpassen'), platz: $('ed-platz'),
    textNeu: $('ed-text-neu'), umbruch: $('ed-umbruch'),
    neu: $('ed-neu'), datei: $('ed-datei'),
    speichern: $('ed-speichern'), speicherInfo: $('ed-speicher-info'),
  };
  const prozentKnoepfe = [...menu.querySelectorAll('[data-prozent]')];

  /* ---------- Menü ein-/ausblenden (nur in der Präsentation) ---------- */
  let schliessTimer;
  function menuAuf()  { clearTimeout(schliessTimer); menu.classList.add('offen'); }
  function menuZu()   { schliessTimer = setTimeout(() => menu.classList.remove('offen'), 300); }
  ausloeser.addEventListener('mouseenter', menuAuf);
  menu.addEventListener('mouseenter', menuAuf);
  menu.addEventListener('mouseleave', menuZu);

  /* ---------- Umrechnung Bildschirm ⇄ Design-Pixel ---------- */
  // 1 Design-Pixel in Bildschirm-Pixeln (Breite der Leinwand, berücksichtigt den Zoom)
  function u() {
    const z = parseFloat(getComputedStyle(html).getPropertyValue('--zoom')) || 1;
    return leinwand.clientWidth / CONFIG.format.breite * z;
  }
  // Lage eines Elements in Design-Pixeln (oben, unten) – so, wie es gerade dargestellt wird
  function lage(el) {
    const f = u(), oben = leinwand.getBoundingClientRect().top, r = el.getBoundingClientRect();
    return { oben: (r.top - oben) / f, unten: (r.bottom - oben) / f, hoehe: r.height / f };
  }

  // Rechtecke, Anfasser und Seitenhöhe nur neu zeichnen, wenn sich etwas geändert hat (höchstens 1× pro Bild)
  let zeichnenGeplant = false;
  function neuZeichnen() {
    if (zeichnenGeplant) return;
    zeichnenGeplant = true;
    requestAnimationFrame(() => {
      zeichnenGeplant = false;
      if (!istBearbeiten()) return;
      seiteWachsen();
      if (einstellungen.stationen) stationenZeichnen();
      griffeZeichnen();
    });
  }

  /* ---------- Ansicht wechseln ---------- */
  const istBearbeiten = () => html.classList.contains('bearbeiten');

  function setzeModus(bearbeiten) {
    // Bildschirmmitte merken, weil sich die Seitenbreite ändert
    const mitte = (window.scrollY + window.innerHeight / 2) / u();
    html.classList.toggle('bearbeiten', bearbeiten);
    menu.classList.remove('offen');
    menu.querySelectorAll('[data-modus]').forEach(b =>
      b.classList.toggle('aktiv', (b.dataset.modus === 'bearbeiten') === bearbeiten));
    if (!bearbeiten) { textFertig(); waehle(null); kontextZu(); }
    // In der Bearbeitung ruhen die Videos: 4K-Videos zu dekodieren bremst das Verschieben
    if (bearbeiten) leinwand.querySelectorAll('video').forEach(v => v.pause());
    neuZeichnen();
    window.scrollTo({ top: mitte * u() - window.innerHeight / 2, behavior: 'instant' });
  }
  menu.querySelectorAll('[data-modus]').forEach(b =>
    b.addEventListener('click', () => setzeModus(b.dataset.modus === 'bearbeiten')));

  /* ---------- Raster ---------- */
  // Spaltenbreite in Design-Pixeln (aus Rand, Spaltenzahl und Abstand)
  const spaltenBreite = () =>
    (CONFIG.format.breite - 2 * einstellungen.rand - (einstellungen.spalten - 1) * einstellungen.abstand) / einstellungen.spalten;
  const zeilenHoehe = () => CONFIG.format.hoehe / einstellungen.zeilen;

  // Raster zeichnen. felderAuch = false, solange jemand in einem Feld tippt
  function rasterAnwenden(felderAuch = true) {
    html.style.setProperty('--raster-rand',    einstellungen.rand);
    html.style.setProperty('--raster-spalte',  spaltenBreite());
    html.style.setProperty('--raster-abstand', einstellungen.abstand);
    html.style.setProperty('--raster-zeile',   zeilenHoehe());
    html.classList.toggle('raster-an', einstellungen.an);
    html.classList.toggle('stationen-an', einstellungen.stationen);
    html.classList.toggle('stationen-nur-auswahl', einstellungen.nurAuswahl);
    neuZeichnen();
    feld.rasterInfo.textContent =
      `Spalte ${+spaltenBreite().toFixed(1)} px · Zeile ${+zeilenHoehe().toFixed(1)} px`;
    if (!felderAuch) return;
    feld.spalten.value     = einstellungen.spalten;
    feld.abstand.value     = einstellungen.abstand;
    feld.rand.value        = einstellungen.rand;
    feld.zeilen.value      = einstellungen.zeilen;
    feld.platz.value       = einstellungen.platz;
    feld.rasterAn.checked  = einstellungen.an;
    feld.einrasten.checked = einstellungen.einrasten;
    feld.stationen.checked = einstellungen.stationen;
    feld.nurAuswahl.checked = einstellungen.nurAuswahl;
  }

  // Zahlenfelder: beim Tippen nur gültige Werte übernehmen, das Feld aber nicht überschreiben
  [['spalten', 1, 10], ['abstand', 0, 200], ['rand', 0, 600], ['zeilen', 1, 48], ['platz', 1, 20000]].forEach(([name, min, max]) => {
    feld[name].addEventListener('input', () => {
      const n = Math.round(Number(feld[name].value));
      if (feld[name].value === '' || !Number.isFinite(n) || n < min || n > max) return;
      const alt = einstellungen[name];
      einstellungen[name] = n;
      if (spaltenBreite() < 10) { einstellungen[name] = alt; return; }   // Spalten wären zu schmal
      speichereEinstellungen();
      rasterAnwenden(false);
    });
    feld[name].addEventListener('change', () => rasterAnwenden());      // Feld verlassen → gültigen Wert zeigen
  });
  [['rasterAn', 'an'], ['einrasten', 'einrasten'], ['stationen', 'stationen'], ['nurAuswahl', 'nurAuswahl']].forEach(([f, name]) => {
    feld[f].addEventListener('change', () => {
      einstellungen[name] = feld[f].checked; speichereEinstellungen(); rasterAnwenden();
    });
  });
  feld.rasterStandard.addEventListener('click', () => {
    Object.assign(einstellungen, CONFIG.raster); speichereEinstellungen(); rasterAnwenden();
  });
  rasterAnwenden();

  // Waagrecht: linke Kante an Spaltenanfang, rechte Kante an Spaltenende
  // oder Mitte an Spaltenmitte – was am wenigsten verschiebt
  function rastenX(x, breite) {
    const w = spaltenBreite(), schritt = w + einstellungen.abstand;
    let beste = Infinity;
    for (let i = 0; i < einstellungen.spalten; i++) {
      const anfang = einstellungen.rand + i * schritt;
      [anfang - x, anfang + w - (x + breite), anfang + w / 2 - (x + breite / 2)].forEach(d => {
        if (Math.abs(d) < Math.abs(beste)) beste = d;
      });
    }
    return x + beste;
  }

  // Senkrecht: Oberkante oder Unterkante an die nächste Rasterzeile
  function rastenY(y, hoehe) {
    const h = zeilenHoehe();
    const oben  = Math.round(y / h) * h;
    const unten = Math.round((y + hoehe) / h) * h - hoehe;
    return Math.abs(oben - y) <= Math.abs(unten - y) ? oben : unten;
  }

  // Skalieren: Kante an den nächsten Spaltenanfang / das nächste Spaltenende (oder den Seitenrand),
  // aber nur, wenn sie näher als CONFIG.kantenFang liegt
  function rastenKante(k) {
    const w = spaltenBreite(), schritt = w + einstellungen.abstand;
    const kanten = [0, CONFIG.format.breite];
    for (let i = 0; i < einstellungen.spalten; i++) {
      const anfang = einstellungen.rand + i * schritt;
      kanten.push(anfang, anfang + w);
    }
    const naechste = kanten.reduce((a, b) => Math.abs(b - k) < Math.abs(a - k) ? b : a);
    return Math.abs(naechste - k) <= CONFIG.kantenFang ? naechste : k;
  }

  const wert = (el, name) => parseFloat(el.style.getPropertyValue(name)) || 0;
  function setze(el, name, v) { el.style.setProperty(name, Math.round(v)); neuZeichnen(); }

  // Oberer Bildschirmrand in Design-Pixeln, auf die nächste Rasterzeile darunter + 1 Zeile
  function neueY() {
    return Math.ceil(window.scrollY / u() / zeilenHoehe()) * zeilenHoehe() + zeilenHoehe();
  }

  /* ---------- Einrastpunkte der Präsentation zeichnen ---------- */
  // Wie in der Präsentation: Bildmitte = Bildschirmmitte, aber nie über Anfang/Ende der Seite hinaus
  function stationenZeichnen() {
    const f = u(), oben = leinwand.getBoundingClientRect().top;
    const seitenHoeheJetzt = leinwand.offsetHeight / f;
    const liste = [...leinwand.querySelectorAll(BILDER)]
      .map(el => ({ el, r: el.getBoundingClientRect() }))
      .sort((a, b) => a.r.top - b.r.top);
    while (stationenEbene.children.length < liste.length) {
      const d = document.createElement('div');
      d.className = 'editor-station';
      d.innerHTML = '<b></b>';
      d.classList.toggle('gerade', stationenEbene.children.length % 2 === 1);   // jedes zweite: pink, weiter eingerückt
      stationenEbene.append(d);
    }
    while (stationenEbene.children.length > liste.length) stationenEbene.lastChild.remove();
    liste.forEach(({ el, r }, i) => {
      const mitte = (r.top - oben + r.height / 2) / f;
      const y = Math.max(0, Math.min(seitenHoeheJetzt - CONFIG.format.hoehe, mitte - CONFIG.format.hoehe / 2));
      const d = stationenEbene.children[i];
      if (d.dataset.y !== y.toFixed(1)) {            // nur bei Änderung neu setzen
        d.dataset.y = y.toFixed(1);
        d.style.setProperty('--y', d.dataset.y);
      }
      d.classList.toggle('aktiv', auswahlListe.includes(el));
      if (d.dataset.nr !== String(i + 1)) { d.dataset.nr = i + 1; d.firstChild.textContent = i + 1; }
    });
  }
  // Neu zeichnen, wenn Bilder fertig geladen sind oder sich die Fenstergrösse ändert
  leinwand.addEventListener('load', neuZeichnen, true);
  window.addEventListener('resize', neuZeichnen);

  /* ---------- Angehängte Bildunterschriften / Nordpfeile ---------- */
  function anhang(el) {
    const liste = [];
    if (!el.matches(BILDER)) return liste;
    let n = el.nextElementSibling;
    while (n && n.matches('.beschriftung, .nordpfeil')) { liste.push(n); n = n.nextElementSibling; }
    return liste;
  }

  // Element senkrecht verschieben, Anhang wandert um gleich viel mit
  function schiebeY(el, neuY) {
    const d = Math.round(neuY) - wert(el, '--y');
    setze(el, '--y', neuY);
    anhang(el).forEach(a => setze(a, '--y', wert(a, '--y') + d));
  }

  /* ---------- Rückgängig (Ctrl + Z) ---------- */
  // Jeder Schritt merkt sich den Zustand der betroffenen Elemente vorher
  const verlauf = [];
  let geaendert = false;

  function zustand(el, inhalt) {
    return { el, eltern: el.parentNode, nach: el.nextSibling, drin: el.isConnected,
             style: el.getAttribute('style'), klasse: el.getAttribute('class'),
             inhalt: inhalt !== undefined ? inhalt : (el.matches('.text') ? el.innerHTML : undefined),
             video: el.classList.contains('ausschnitt') ? el.querySelector('video').getAttribute('style') : undefined };
  }
  function schrittMerken(zustaende) {
    verlauf.push(zustaende);
    if (verlauf.length > CONFIG.rueckgaengigMax) verlauf.shift();
    geaendert = true;
    feld.zurueck.disabled = false;
  }
  const merke = (elemente) => schrittMerken(elemente.map(el => zustand(el)));

  function rueckgaengig() {
    textFertig();
    const schritt = verlauf.pop();
    if (!schritt) return;
    schritt.forEach(z => {
      if (z.drin && !z.el.isConnected) {
        z.eltern.insertBefore(z.el, z.nach && z.nach.parentNode === z.eltern ? z.nach : stationenEbene);
      } else if (!z.drin && z.el.isConnected) {
        z.el.remove();
      }
      if (z.style === null) z.el.removeAttribute('style'); else z.el.setAttribute('style', z.style);
      if (z.klasse !== null) z.el.setAttribute('class', z.klasse);
      if (z.inhalt !== undefined) z.el.innerHTML = z.inhalt;
      if (z.video !== undefined) z.el.querySelector('video').setAttribute('style', z.video);
    });
    geaendert = true;
    feld.zurueck.disabled = verlauf.length === 0;
    waehle(auswahlListe);                 // nicht mehr vorhandene fallen weg
    hoeheAnzeigen();
  }
  feld.zurueck.addEventListener('click', rueckgaengig);
  feld.zurueck.disabled = true;

  // Warnung beim Schliessen/Neuladen, solange nicht gespeichert wurde
  window.addEventListener('beforeunload', (e) => {
    if (geaendert) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- Auswahl (eine oder mehrere) ---------- */
  let auswahl = null;      // zuletzt angeklicktes Element: seine Werte stehen im Menü
  let auswahlListe = [];   // alle ausgewählten Elemente (Shift + Klick = mehrere)

  // Ausgewählte Elemente samt ihren Bildunterschriften / Nordpfeilen
  const mitAnhang = (liste = auswahlListe) => [...new Set(liste.flatMap(el => [el, ...anhang(el)]))];

  function beschreibung(el) {
    if (el.classList.contains('bild')) return 'Bild: ' + decodeURIComponent((el.dataset.datei || el.getAttribute('src')).split('/').pop());
    if (el.classList.contains('video-rahmen')) return 'Video: ' + el.querySelector('video').getAttribute('src').split('/').pop();
    const t = el.textContent.trim().replace(/\s+/g, ' ');
    return 'Text: „' + (t.length > 30 ? t.slice(0, 30) + '…' : t) + '“';
  }

  // waehle(null) = nichts, waehle(el) = ein Element, waehle([a, b]) = mehrere (das letzte zeigt seine Werte)
  function waehle(x) {
    const liste = !x ? [] : Array.isArray(x) ? x : [x];
    document.querySelectorAll('.editor-auswahl, .editor-anhang').forEach(e =>
      e.classList.remove('editor-auswahl', 'editor-anhang'));
    auswahlListe = liste.filter(el => el.isConnected);
    auswahl = auswahlListe[auswahlListe.length - 1] || null;
    auswahlListe.forEach(el => {
      el.classList.add('editor-auswahl');
      anhang(el).forEach(a => a.classList.add('editor-anhang'));
    });
    auswahlAnzeigen();
    neuZeichnen();
  }

  // Shift + Klick: dazunehmen oder wieder abwählen
  function umschalten(el) {
    if (auswahlListe.includes(el)) waehle(auswahlListe.filter(x => x !== el));
    else waehle([...auswahlListe, el]);
  }

  function auswahlAnzeigen() {
    const an = !!auswahl, mehrere = auswahlListe.length > 1;
    [feld.x, feld.y, feld.prozent, feld.loeschen, ...prozentKnoepfe].forEach(f => f.disabled = !an);
    feld.b.disabled = !an || mehrere;
    feld.info.textContent = !an ? 'Nichts ausgewählt – Element anklicken.'
      : mehrere ? `${auswahlListe.length} Elemente ausgewählt – x / y verschieben alle, Prozent skaliert alle.`
      : beschreibung(auswahl);
    if (document.activeElement !== feld.x) feld.x.value = an ? wert(auswahl, '--x') : '';
    if (document.activeElement !== feld.y) feld.y.value = an ? wert(auswahl, '--y') : '';
    if (document.activeElement !== feld.b) feld.b.value = an && !mehrere ? wert(auswahl, '--b') : '';
    // Textoptionen gelten für alle ausgewählten Texte, angezeigt wird der Zustand des zuletzt angeklickten
    const texte = auswahlListe.filter(el => el.matches('.text'));
    const vorlage = auswahl && auswahl.matches('.text') ? auswahl : texte[0];
    menu.querySelectorAll('[data-ausrichtung]').forEach(b => {
      b.disabled = !vorlage;
      const k = b.dataset.ausrichtung;
      b.classList.toggle('aktiv', !!vorlage &&
        (k ? vorlage.classList.contains(k) : !vorlage.classList.contains('mitte') && !vorlage.classList.contains('rechts')));
    });
    feld.umbruch.disabled = !vorlage;
    feld.umbruch.checked = !!vorlage && vorlage.classList.contains('umbruch');
  }

  /* ---------- Skalieren ---------- */
  // Ausgangslage eines Elements merken (Design-Pixel) – skaliert wird immer von hier aus
  function massVon(el) {
    const m = { el, x: wert(el, '--x'), y: wert(el, '--y'), b: wert(el, '--b'), h: lage(el).hoehe,
                text: el.matches('.text'), anhang: anhang(el).map(a => ({ el: a, y: wert(a, '--y') })) };
    if (el.classList.contains('ausschnitt')) {      // Video-Ausschnitt: Rahmenhöhe und Video mitskalieren
      const v = el.querySelector('video');
      m.ausschnitt = { v, h: wert(el, '--h'), vx: wert(v, '--vx'), vy: wert(v, '--vy'), vb: wert(v, '--vb') };
    }
    return m;
  }

  // Element um Faktor p skalieren; der Bezugspunkt (ax, ay) bleibt stehen.
  // Texte werden nur breiter/schmaler, die Schriftgrösse bleibt.
  function skaliere(m, p, ax, ay) {
    p = Math.max(CONFIG.minBreite, m.b * p) / m.b;
    const y = ay + (m.y - ay) * p;
    setze(m.el, '--x', ax + (m.x - ax) * p);
    setze(m.el, '--y', y);
    setze(m.el, '--b', m.b * p);
    if (m.ausschnitt) {
      const a = m.ausschnitt;
      setze(m.el, '--h', a.h * p);
      setze(a.v, '--vx', a.vx * p); setze(a.v, '--vy', a.vy * p); setze(a.v, '--vb', a.vb * p);
    }
    // Bildunterschrift / Nordpfeil bleiben an der Unterkante
    const d = (y + m.h * p) - (m.y + m.h);
    m.anhang.forEach(a => setze(a.el, '--y', a.y + d));
  }

  // Ganze Auswahl um Faktor p skalieren (Bezugspunkt: oben links der Auswahl, wie in InDesign)
  function skaliereAuswahl(p) {
    if (!auswahl || !(p > 0)) return;
    const masse = auswahlListe.map(massVon);
    const ax = Math.min(...masse.map(m => m.x)), ay = Math.min(...masse.map(m => m.y));
    merke(mitAnhang());
    masse.forEach(m => skaliere(m, p, ax, ay));
    auswahlAnzeigen();
  }
  prozentKnoepfe.forEach(b => b.addEventListener('click', () => {
    const p = b.dataset.prozent === 'feld' ? Number(feld.prozent.value) : Number(b.dataset.prozent);
    if (p > 0) skaliereAuswahl(p / 100);
  }));
  feld.prozent.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && Number(feld.prozent.value) > 0) skaliereAuswahl(Number(feld.prozent.value) / 100);
  });

  // Anfasser über das ausgewählte Element legen (nur bei genau einem Element)
  function griffeZeichnen() {
    const zeigen = auswahlListe.length === 1 && !bearbeiteterText && !(zug && zug.laeuft);
    griffe.hidden = !zeigen;
    if (!zeigen) return;
    const l = leinwand.getBoundingClientRect(), r = auswahl.getBoundingClientRect();
    griffe.style.left   = (r.left - l.left) + 'px';
    griffe.style.top    = (r.top - l.top) + 'px';
    griffe.style.width  = r.width + 'px';
    griffe.style.height = r.height + 'px';
  }

  // Ziehen an einer Ecke: die gegenüberliegende Ecke bleibt stehen
  let skal = null;
  function skalStart(e, griff) {
    e.preventDefault();
    if (menu.contains(document.activeElement)) document.activeElement.blur();
    skal = { m: massVon(auswahl), ecke: griff.dataset.ecke, f: u(), mausX: e.clientX, mausY: e.clientY, gemerkt: false };
    griff.setPointerCapture(e.pointerId);
  }
  function skalBewegen(e) {
    const { m, ecke, f } = skal;
    if (!skal.gemerkt) { merke(mitAnhang([m.el])); skal.gemerkt = true; }
    const dx = (e.clientX - skal.mausX) / f, dy = (e.clientY - skal.mausY) / f;
    const west = ecke.includes('w'), nord = ecke.includes('n');
    let b;
    if (m.text) {
      b = m.b + (west ? -dx : dx);                       // Text: nur die Breite
    } else {
      // Bild: proportional – Mausweg auf die Bilddiagonale umrechnen
      const bw = m.b + (west ? -dx : dx), bh = m.h + (nord ? -dy : dy);
      b = (bw * m.b + bh * m.h) / (m.b * m.b + m.h * m.h) * m.b;
    }
    if (einstellungen.einrasten && !e.altKey) {         // bewegte Kante an einer Spalte einrasten
      const kante = rastenKante(west ? m.x + m.b - b : m.x + b);
      b = west ? m.x + m.b - kante : kante - m.x;
    }
    b = Math.max(CONFIG.minBreite, b);
    const ax = west ? m.x + m.b : m.x;
    const ay = m.text || !nord ? m.y : m.y + m.h;
    skaliere(m, b / m.b, ax, ay);
    auswahlAnzeigen();
  }

  /* ---------- Felder x / y / Breite ---------- */
  // Ein Rückgängig-Schritt pro Feldbesuch; gerechnet wird ab dem Stand beim ersten Tippen
  let feldStart = null;
  [['x', '--x'], ['y', '--y'], ['b', '--b']].forEach(([f, name]) => {
    feld[f].addEventListener('focus',  () => { feldStart = null; });
    feld[f].addEventListener('change', () => { feldStart = null; auswahlAnzeigen(); });
    feld[f].addEventListener('input', () => {
      if (!auswahl || feld[f].value === '' || !Number.isFinite(Number(feld[f].value))) return;
      if (!feldStart) {
        merke(mitAnhang());
        feldStart = auswahlListe.map(el => ({ el, x: wert(el, '--x'), y: wert(el, '--y'), m: massVon(el) }));
      }
      const v = Number(feld[f].value);
      const haupt = feldStart.find(s => s.el === auswahl);
      if (name === '--b') {
        // Breite: Bild wird proportional skaliert, Bildunterschrift bleibt an der Unterkante
        if (v >= CONFIG.minBreite) skaliere(haupt.m, v / haupt.m.b, haupt.m.x, haupt.m.y);
        return;
      }
      // x / y: alle ausgewählten Elemente um gleich viel verschieben
      const d = v - (name === '--x' ? haupt.x : haupt.y);
      feldStart.forEach(s => {
        if (name === '--x') setze(s.el, '--x', s.x + d); else schiebeY(s.el, s.y + d);
      });
    });
  });

  function loeschen() {
    if (!auswahl) return;
    const alle = mitAnhang();
    merke(alle);
    waehle(null);
    alle.forEach(e => e.remove());   // Bild-Datei (blob) bleibt für Rückgängig erhalten
  }
  feld.loeschen.addEventListener('click', loeschen);

  // Neue Elemente vor den Editor-Ebenen einfügen (als ein Rückgängig-Schritt)
  function einfuegen(elemente) {
    merke(elemente);                                  // vorher: nicht vorhanden
    elemente.forEach(el => leinwand.insertBefore(el, stationenEbene));
    waehle(elemente.filter(el => !el.matches('.beschriftung, .nordpfeil')));
  }

  /* ---------- Seite: Höhe und Platz ---------- */
  // Seitenhöhe in Design-Pixeln (steht als --hoehe am div.leinwand)
  const seitenHoehe = () => wert(leinwand, '--hoehe') || CONFIG.seiteStandard;
  function setzeHoehe(h) {
    leinwand.style.setProperty('--hoehe', Math.max(CONFIG.format.hoehe, Math.ceil(h)));
    hoeheAnzeigen();
    neuZeichnen();
  }
  function hoeheAnzeigen() {
    if (document.activeElement !== feld.hoehe) feld.hoehe.value = seitenHoehe();
  }

  // Alle Elemente des Layouts (alles mit --y), ohne Editor-Teile
  const layoutElemente = () => [...leinwand.children].filter(el =>
    !el.hasAttribute('data-editor') && el.style.getPropertyValue('--y') !== '');

  // So hoch muss die Seite mindestens sein: bis zur Unterkante des untersten Elements,
  // bei Bildern/Videos so weit, dass ihr Einrast-Rechteck ganz Platz hat
  function noetigeHoehe() {
    let h = CONFIG.format.hoehe;
    layoutElemente().forEach(el => {
      const l = lage(el);
      h = Math.max(h, l.unten);
      if (el.matches(BILDER)) h = Math.max(h, l.oben + l.hoehe / 2 + CONFIG.format.hoehe / 2);
    });
    return Math.ceil(h);
  }
  // Ragt etwas über das Seitenende hinaus → Seite verlängern (kürzer wird sie nur per Knopf)
  function seiteWachsen() {
    const n = noetigeHoehe();
    if (n > seitenHoehe()) setzeHoehe(n);
  }

  let hoeheGemerkt = false;
  feld.hoehe.addEventListener('focus',  () => { hoeheGemerkt = false; });
  feld.hoehe.addEventListener('change', () => { hoeheGemerkt = false; hoeheAnzeigen(); });
  feld.hoehe.addEventListener('input', () => {
    const v = Number(feld.hoehe.value);
    if (!Number.isFinite(v) || v < CONFIG.format.hoehe) return;
    if (!hoeheGemerkt) { merke([leinwand]); hoeheGemerkt = true; }
    leinwand.style.setProperty('--hoehe', Math.round(v));
    neuZeichnen();
  });
  feld.hoeheAnpassen.addEventListener('click', () => {
    const n = noetigeHoehe();
    if (n === seitenHoehe()) return;
    merke([leinwand]);
    setzeHoehe(n);
  });

  // Alles, was ab Höhe y beginnt (Oberkante); Bildunterschriften zählen zu ihrem Bild
  function abHoehe(y) {
    const angehaengt = new Set(layoutElemente().flatMap(anhang));
    return layoutElemente()
      .filter(el => !angehaengt.has(el) && lage(el).oben >= y - 0.5)
      .flatMap(el => [el, ...anhang(el)]);
  }

  // Leerer Platz ab Höhe y: beginnt unter allem, was über die Linie ragt,
  // und endet am nächsten Element darunter (höchstens so viel wie im Feld "Platz")
  function leererPlatz(y) {
    const teile = layoutElemente().map(lage);
    let start = y, weiter = true;
    while (weiter) {
      weiter = false;
      teile.forEach(t => { if (t.oben < start + 0.5 && t.unten > start + 0.5) { start = t.unten; weiter = true; } });
    }
    const naechstes = Math.min(seitenHoehe(), ...teile.filter(t => t.oben >= start - 0.5).map(t => t.oben));
    return { start: Math.round(start), menge: Math.max(0, Math.min(einstellungen.platz, Math.floor(naechstes - start))) };
  }

  // Alles ab Höhe y um "menge" nach unten (+) oder oben (−) schieben, Seite wächst/schrumpft mit
  function platz(y, menge) {
    if (!menge) return;
    const liste = abHoehe(y);
    merke([...liste, leinwand]);
    liste.forEach(el => setze(el, '--y', wert(el, '--y') + menge));
    setzeHoehe(seitenHoehe() + menge);
    auswahlAnzeigen();
  }

  /* ---------- Ziehen ---------- */
  let zug = null;

  leinwand.addEventListener('pointerdown', (e) => {
    if (!istBearbeiten() || e.button !== 0) return;
    const griff = e.target.closest('.editor-griff');
    if (griff) { skalStart(e, griff); return; }
    const el = e.target.closest(VERSCHIEBBAR);
    if (!el || el.isContentEditable) return;
    if (bearbeiteterText && el !== bearbeiteterText) textFertig();
    e.preventDefault();
    // Fokus aus den Menüfeldern nehmen, damit Tasten (Pfeile, Ctrl+C …) das Element steuern
    if (menu.contains(document.activeElement)) document.activeElement.blur();
    let nurDiesesBeiKlick = false;
    if (e.shiftKey) {
      umschalten(el);
      if (!auswahlListe.includes(el)) return;          // abgewählt → nicht ziehen
    } else if (!auswahlListe.includes(el)) {
      waehle(el);
    } else {
      // Klick in eine Mehrfachauswahl: Ziehen bewegt alle, ein Klick ohne Ziehen wählt nur dieses
      nurDiesesBeiKlick = auswahlListe.length > 1;
      waehle([...auswahlListe.filter(x => x !== el), el]);
    }
    const f = u(), l = lage(el);
    zug = {
      el, f, laeuft: false, nurDiesesBeiKlick,
      startMausX: e.clientX, startMausY: e.clientY,
      startX: wert(el, '--x'), startY: wert(el, '--y'),
      breite: el.getBoundingClientRect().width / f, hoehe: l.hoehe,
    };
    el.setPointerCapture(e.pointerId);
  });

  // Während des Ziehens werden die Elemente nur verschoben DARGESTELLT (CSS "translate"):
  // Der Browser muss die Seite dabei nicht neu berechnen → flüssig.
  // Erst beim Loslassen werden --x / --y geschrieben.
  leinwand.addEventListener('pointermove', (e) => {
    if (skal) { skalBewegen(e); return; }
    if (!zug) return;
    const dx = e.clientX - zug.startMausX, dy = e.clientY - zug.startMausY;
    if (!zug.laeuft) {
      // Erst ab einigen Pixeln Mausweg wird gezogen – ein Klick zum Auswählen verschiebt nichts
      if (Math.hypot(dx, dy) < CONFIG.zugSchwelle) return;
      zug.laeuft = true;
      zug.teile = auswahlListe.map(el => ({ el, x: wert(el, '--x'), y: wert(el, '--y'), anhang: anhang(el) }));
      merke(mitAnhang());
      mitAnhang().forEach(el => el.classList.add('editor-zieht'));
    }
    // Das angefasste Element rastet ein, die übrigen ausgewählten wandern um gleich viel mit
    let x = zug.startX + dx / zug.f;
    let y = zug.startY + dy / zug.f;
    if (einstellungen.einrasten && !e.altKey) {
      x = rastenX(x, zug.breite);
      y = rastenY(y, zug.hoehe);
    }
    zug.dx = Math.round(x) - zug.startX;
    zug.dy = Math.round(y) - zug.startY;
    const sx = zug.dx * zug.f, sy = zug.dy * zug.f;
    zug.teile.forEach(t => {
      t.el.style.translate = `${sx}px ${sy}px`;
      t.anhang.forEach(a => { a.style.translate = `0px ${sy}px`; });   // Unterschrift nur senkrecht mit
    });
    feld.x.value = zug.startX + zug.dx;
    feld.y.value = zug.startY + zug.dy;
    neuZeichnen();
  });

  function zugEnde() {
    if (skal) { skal = null; auswahlAnzeigen(); neuZeichnen(); return; }
    if (zug && zug.laeuft) {
      zug.teile.forEach(t => {
        [t.el, ...t.anhang].forEach(el => {
          el.style.removeProperty('translate');
          el.classList.remove('editor-zieht');
        });
        setze(t.el, '--x', t.x + zug.dx);
        schiebeY(t.el, t.y + zug.dy);
      });
      zug = null;
      auswahlAnzeigen();
    } else if (zug && zug.nurDiesesBeiKlick) {
      const el = zug.el;
      zug = null;
      waehle(el);
    }
    zug = null;
    neuZeichnen();
  }
  leinwand.addEventListener('pointerup', zugEnde);
  leinwand.addEventListener('pointercancel', zugEnde);

  // Klick aufs Video hält es in der Bearbeitung nicht an
  leinwand.addEventListener('click', (e) => { if (istBearbeiten()) e.stopPropagation(); }, true);

  // Bilder nicht als Datei aus dem Browser ziehen
  leinwand.addEventListener('dragstart', (e) => { if (istBearbeiten()) e.preventDefault(); });

  // Klick ins Leere hebt die Auswahl auf (mit Shift bleibt sie)
  document.addEventListener('pointerdown', (e) => {
    if (!istBearbeiten() || menu.contains(e.target) || kontext.contains(e.target) || griffe.contains(e.target)) return;
    kontextZu();
    if (!(e.target.closest && e.target.closest(VERSCHIEBBAR))) {
      textFertig();
      if (!e.shiftKey) waehle(null);
    }
  });

  /* ---------- Anordnen: Bild vor / hinter andere Bilder ----------
     Betrachtet werden nur Bilder/Videos, die das ausgewählte überlappen.
     Ihre Reihenfolge wird neu als z-index (1, 2, 3 …) vergeben.
     Texte, Bildunterschriften und Namen liegen immer darüber (z-index 500). */
  const ebeneVon = (el) => parseInt(getComputedStyle(el).zIndex, 10) || 0;
  function stapelOrdnung(a, b) {          // unten → oben, wie der Browser zeichnet
    return ebeneVon(a) - ebeneVon(b) ||
      (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  }
  function ueberlappende(el) {
    const r = el.getBoundingClientRect();
    return [...leinwand.querySelectorAll(BILDER)].filter(o => {
      if (o === el) return true;
      const q = o.getBoundingClientRect();
      return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
    });
  }
  function anordnen(art) {
    if (!auswahl || !auswahl.matches(BILDER)) return;
    const gruppe = ueberlappende(auswahl).sort(stapelOrdnung);
    if (gruppe.length < 2) return;
    const basis = Math.max(1, ebeneVon(gruppe[0]));
    const i = gruppe.indexOf(auswahl);
    gruppe.splice(i, 1);
    const ziel = { 'ganz-vorne': gruppe.length, 'vorne': Math.min(i + 1, gruppe.length),
                   'hinten': Math.max(i - 1, 0), 'ganz-hinten': 0 }[art];
    gruppe.splice(ziel, 0, auswahl);
    const aendern = gruppe.filter((el, k) => ebeneVon(el) !== basis + k);
    if (!aendern.length) return;
    merke(aendern);
    gruppe.forEach((el, k) => { if (ebeneVon(el) !== basis + k) el.style.zIndex = Math.min(499, basis + k); });
  }

  /* ---------- Duplizieren ---------- */
  function duplizieren() {
    if (!auswahl) return;
    const teile = mitAnhang().map(saubereKopie);
    teile.forEach(k => setze(k, '--y', wert(k, '--y') + zeilenHoehe()));   // eine Rasterzeile tiefer
    einfuegen(teile);
  }

  /* ---------- Rechtsklick-Menü ---------- */
  let kontextY = 0, kontextPlatz = null;
  function kontextZu() { kontext.hidden = true; platzLinie.hidden = true; }

  leinwand.addEventListener('contextmenu', (e) => {
    if (!istBearbeiten()) return;
    if (bearbeiteterText && bearbeiteterText.contains(e.target)) { kontextZu(); return; }   // im Text: Browser-Menü
    e.preventDefault();
    textFertig();
    const el = e.target.closest(VERSCHIEBBAR);
    kontextElement.hidden = !el;
    kontextLeer.hidden = !!el;
    platzLinie.hidden = !!el;
    if (el) {
      if (!auswahlListe.includes(el)) waehle(el);
      const bild = el.matches(BILDER);
      const anordenbar = bild && auswahlListe.length === 1 && ueberlappende(el).length > 1;
      kontext.querySelectorAll('[data-ebene]').forEach(b => {
        b.disabled = !anordenbar;
        b.title = !bild ? 'Texte liegen immer über Bildern' : auswahlListe.length > 1 ? 'Nur mit einem Bild'
                : anordenbar ? '' : 'Überlappt kein anderes Bild';
      });
      kontext.querySelector('[data-aktion="text"]').disabled = !el.matches('.text') || auswahlListe.length > 1;
    } else {
      // Leere Stelle: Linie zeigen, ab der Platz eingefügt / entfernt wird
      kontextY = Math.round((e.clientY - leinwand.getBoundingClientRect().top) / u());
      kontextPlatz = leererPlatz(kontextY);
      platzLinie.style.setProperty('--y', kontextY);
      kontextLeer.querySelector('[data-platz="einfuegen"] kbd').textContent = `+ ${einstellungen.platz} px`;
      const minus = kontextLeer.querySelector('[data-platz="entfernen"]');
      minus.disabled = kontextPlatz.menge <= 0;
      minus.querySelector('kbd').textContent = kontextPlatz.menge > 0 ? `− ${kontextPlatz.menge} px` : 'kein Platz frei';
    }
    kontext.hidden = false;
    const k = kontext.getBoundingClientRect();
    kontext.style.left = Math.min(e.clientX, window.innerWidth  - k.width  - 4) + 'px';
    kontext.style.top  = Math.min(e.clientY, window.innerHeight - k.height - 4) + 'px';
  });
  kontext.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    kontextZu();
    if (b.dataset.ebene) anordnen(b.dataset.ebene);
    else if (b.dataset.aktion === 'loeschen') loeschen();
    else if (b.dataset.aktion === 'duplizieren') duplizieren();
    else if (b.dataset.aktion === 'text' && auswahl) textStart(auswahl, false);
    else if (b.dataset.platz === 'einfuegen') platz(kontextY, einstellungen.platz);
    else if (b.dataset.platz === 'entfernen') platz(kontextPlatz.start, -kontextPlatz.menge);
  });
  window.addEventListener('scroll', kontextZu);

  /* ---------- Texte: bearbeiten, hinzufügen, formatieren ---------- */
  let bearbeiteterText = null;
  let textVorher = '';

  function textStart(el, allesMarkieren) {
    textFertig();
    waehle(el);
    bearbeiteterText = el;
    textVorher = el.innerHTML;
    el.contentEditable = 'true';
    el.focus();
    if (allesMarkieren) window.getSelection().selectAllChildren(el);
    neuZeichnen();
  }

  leinwand.addEventListener('dblclick', (e) => {
    if (!istBearbeiten()) return;
    const el = e.target.closest('.text');
    if (el) textStart(el, false);
  });

  // Enter = Zeilenumbruch (<br>) wie in den übrigen Texten, kein neuer Absatz
  leinwand.addEventListener('keydown', (e) => {
    if (bearbeiteterText && e.key === 'Enter') {
      document.execCommand('insertLineBreak');
      e.preventDefault();
    }
  });
  // Beim Schreiben wächst der Rahmen mit → Anfasser und Seitenhöhe nachführen
  leinwand.addEventListener('input', () => { if (bearbeiteterText) neuZeichnen(); });

  function textFertig() {
    if (!bearbeiteterText) return;
    const el = bearbeiteterText;
    bearbeiteterText = null;
    el.removeAttribute('contenteditable');
    window.getSelection().removeAllRanges();
    // Der Browser setzt beim Tippen teils geschützte Leerzeichen (&nbsp;) – an denen bricht
    // die Zeile nie um. Deshalb wieder normale Leerzeichen daraus machen.
    const gang = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = gang.nextNode(); n; n = gang.nextNode()) {
      if (n.data.includes(' ')) n.data = n.data.replace(/ /g, ' ');
    }
    if (el.innerHTML !== textVorher) schrittMerken([zustand(el, textVorher)]);   // nur echte Änderungen
    if (auswahl === el) auswahlAnzeigen();
    neuZeichnen();
  }

  // Neuer Textblock (leer = "Neuer Text" zum Überschreiben), bricht am Rahmenende automatisch um
  function neuerText(inhalt) {
    const el = document.createElement('div');
    el.className = 'text umbruch';
    el.setAttribute('style', `--x:${einstellungen.rand}; --y:${Math.round(neueY())}; --b:${Math.round(spaltenBreite() * 2 + einstellungen.abstand)}`);
    if (inhalt) {
      el.innerHTML = inhalt.trim().split(/\r?\n/)
        .map(z => z.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
        .join('<br>\n');
    } else {
      el.textContent = CONFIG.neuerText;
    }
    einfuegen([el]);
    return el;
  }
  feld.textNeu.addEventListener('click', () => textStart(neuerText(), true));

  const ausgewaehlteTexte = () => auswahlListe.filter(el => el.matches('.text'));

  // Ausrichtung der ausgewählten Texte
  menu.querySelectorAll('[data-ausrichtung]').forEach(b => b.addEventListener('click', () => {
    const texte = ausgewaehlteTexte();
    if (!texte.length) return;
    const offen = bearbeiteterText;
    merke(texte);
    texte.forEach(t => {
      t.classList.remove('mitte', 'rechts');
      if (b.dataset.ausrichtung) t.classList.add(b.dataset.ausrichtung);
    });
    auswahlAnzeigen();
    if (offen) offen.focus();
  }));

  // Automatischer Zeilenumbruch: Text bricht am Rahmenende um, der Rahmen wird höher
  feld.umbruch.addEventListener('change', () => {
    const texte = ausgewaehlteTexte();
    if (!texte.length) return;
    merke(texte);
    texte.forEach(t => t.classList.toggle('umbruch', feld.umbruch.checked));
    auswahlAnzeigen();
    neuZeichnen();
  });

  // Farbe für markierte Wörter (nur beim Schreiben); weiss = Farbe entfernen
  menu.querySelectorAll('[data-farbe]').forEach(b => {
    b.addEventListener('mousedown', (e) => e.preventDefault());   // Markierung im Text behalten
    b.addEventListener('click', () => {
      const sel = window.getSelection();
      if (!bearbeiteterText || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      if (!bearbeiteterText.contains(range.commonAncestorContainer)) return;
      const klasse = b.dataset.farbe;
      // Markierung liegt in einem farbigen Wort → dieses umfärben bzw. entfärben
      let n = range.commonAncestorContainer;
      const span = (n.nodeType === 3 ? n.parentElement : n).closest('span');
      if (span && bearbeiteterText.contains(span) && (range.collapsed || span.textContent === range.toString() || !klasse)) {
        if (klasse) span.className = klasse; else span.replaceWith(...span.childNodes);
        return;
      }
      if (range.collapsed || !klasse) return;
      const teil = range.extractContents();
      teil.querySelectorAll('span').forEach(s => s.replaceWith(...s.childNodes));   // keine verschachtelten Farben
      const neu = document.createElement('span');
      neu.className = klasse;
      neu.append(teil);
      range.insertNode(neu);
      sel.selectAllChildren(neu);
    });
  });

  /* ---------- Kopieren / Ausschneiden / Einfügen ---------- */
  let ablage = null;   // { teile: [Kopien], text, versatz }

  function saubereKopie(el) {
    const k = el.cloneNode(true);
    k.classList.remove(...EDITOR_KLASSEN);
    k.removeAttribute('contenteditable');
    k.removeAttribute('id');
    k.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));   // IDs gibt es nur einmal
    return k;
  }
  const imEingabefeld = (t) => t && t.closest && t.closest('input, textarea');

  function kopieren(e) {
    if (!istBearbeiten() || bearbeiteterText || imEingabefeld(e.target) || !auswahl) return false;
    const teile = mitAnhang().map(saubereKopie);
    const text = auswahlListe.map(el => el.textContent.trim() || beschreibung(el)).join('\n');
    ablage = { teile, text, versatz: 0 };
    e.clipboardData.setData('text/plain', text);
    e.preventDefault();
    return true;
  }
  document.addEventListener('copy', kopieren);
  document.addEventListener('cut', (e) => { if (kopieren(e)) loeschen(); });

  document.addEventListener('paste', (e) => {
    if (!istBearbeiten()) return;
    const text = e.clipboardData.getData('text/plain');
    if (bearbeiteterText) {                       // im Text: nur reinen Text einfügen, ohne fremde Formatierung
      e.preventDefault();
      document.execCommand('insertText', false, text);
      return;
    }
    if (imEingabefeld(e.target)) return;
    e.preventDefault();
    if (ablage && text === ablage.text) {
      // Kopie eine Rasterzeile unter dem Original – oder oben im Bildschirm, wenn das Original nicht sichtbar ist
      const teile = ablage.teile.map(k => k.cloneNode(true));
      const yOrig = wert(teile[0], '--y');
      const oben = window.scrollY / u(), unten = oben + window.innerHeight / u();
      ablage.versatz += zeilenHoehe();
      let ziel = yOrig + ablage.versatz;
      if (ziel < oben || ziel > unten) { ziel = neueY(); ablage.versatz = ziel - yOrig; }
      teile.forEach(k => setze(k, '--y', wert(k, '--y') + (ziel - yOrig)));
      einfuegen(teile);
    } else if (text.trim()) {
      neuerText(text);                            // Text aus einem anderen Programm
    }
  });

  /* ---------- Tastatur ---------- */
  document.addEventListener('keydown', (e) => {
    // Ctrl + S = HTML speichern – überall, auch beim Schreiben
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
      speichern();
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }

    const imFeld = e.target.closest && (e.target.closest('input, textarea') || e.target.isContentEditable);

    if (bearbeiteterText && e.key === 'Escape') { textFertig(); e.preventDefault(); return; }
    if (imFeld) { e.stopImmediatePropagation(); return; }   // Tippen in Feldern/Texten nicht abfangen

    if (istBearbeiten() && (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
      rueckgaengig();
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (e.key === 'Escape' && !kontext.hidden) { kontextZu(); e.preventDefault(); return; }
    if (istBearbeiten() && auswahl) {
      // Alt + ↑ / ↓ = eine Ebene vor / zurück, mit Shift ganz nach vorne / hinten
      if (e.altKey && !e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        anordnen((e.shiftKey ? 'ganz-' : '') + (e.key === 'ArrowUp' ? 'vorne' : 'hinten'));
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
      // Ctrl + D = duplizieren
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'd' || e.key === 'D')) {
        duplizieren();
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'e' || e.key === 'E') {
      setzeModus(!istBearbeiten());
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (!istBearbeiten()) return;

    // In der Bearbeitung steuern die Tasten die Auswahl, nicht die Präsentation
    e.stopImmediatePropagation();
    if (!auswahl) return;
    const s = e.shiftKey ? 10 : 1;
    const schiebe = { ArrowLeft: ['--x', -s], ArrowRight: ['--x', s], ArrowUp: ['--y', -s], ArrowDown: ['--y', s] }[e.key];
    if (schiebe) {
      merke(mitAnhang());
      auswahlListe.forEach(el => {
        const neu = wert(el, schiebe[0]) + schiebe[1];
        if (schiebe[0] === '--y') schiebeY(el, neu); else setze(el, '--x', neu);
      });
      auswahlAnzeigen();
      e.preventDefault();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      loeschen();
      e.preventDefault();
    } else if (e.key === 'Escape') {
      waehle(null);
      e.preventDefault();
    } else if (e.key === 'Enter' && auswahl.matches('.text') && auswahlListe.length === 1) {
      textStart(auswahl, false);                  // Enter = ausgewählten Text bearbeiten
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
    const w = spaltenBreite();
    const y = neueY(), x = einstellungen.rand;     // linke Spalte, oben im Bildschirm, 2 Spalten breit
    [...feld.datei.files].forEach((datei, i) => {
      const img = document.createElement('img');
      img.className = 'bild';
      img.src = URL.createObjectURL(datei);
      img.dataset.datei = 'links/' + datei.name;          // so steht es später in der HTML
      img.setAttribute('style', `--x:${Math.round(x + i * 40)}; --y:${Math.round(y + i * 40)}; --b:${Math.round(w * 2 + einstellungen.abstand)}`);
      einfuegen([img]);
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
    kopie.querySelectorAll(EDITOR_KLASSEN.map(k => '.' + k).join(',')).forEach(el =>
      el.classList.remove(...EDITOR_KLASSEN));
    kopie.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));

    // neue Bilder zeigen auf den Ordner "links"
    kopie.querySelectorAll('img[data-datei]').forEach(img => {
      img.setAttribute('src', img.dataset.datei);
      img.removeAttribute('data-datei');
    });
    kopie.querySelectorAll('[class=""]').forEach(el => el.removeAttribute('class'));

    // Neue Elemente je auf eine eigene, eingerückte Zeile (gut lesbar im Code)
    const lw = kopie.querySelector('.leinwand');
    [...lw.children].forEach(el => {
      const vor = el.previousSibling;
      if (vor && vor.nodeType === 3 && /\n *$/.test(vor.data)) {
        if (/\n$/.test(vor.data)) vor.data += '  ';
      } else {
        lw.insertBefore(document.createTextNode('\n  '), el);
      }
    });
    if (!(lw.lastChild && lw.lastChild.nodeType === 3 && /\n\s*$/.test(lw.lastChild.data))) lw.append('\n\n');

    return '<!DOCTYPE html>\n' + kopie.outerHTML + '\n';
  }

  // Datei herunterladen (Adresse + Dateiname)
  function herunterladen(adresse, name) {
    const a = document.createElement('a');
    a.href = adresse;
    a.download = name;
    a.click();
  }

  // Neu hinzugefügte Bilder, die noch nicht heruntergeladen wurden (Dateiname → Bild-Adresse)
  const bilderGeladen = new Set();
  function neueBildDateien() {
    const dateien = new Map();
    leinwand.querySelectorAll('img[data-datei]').forEach(img => {
      const name = img.dataset.datei.split('/').pop();
      if (img.src.startsWith('blob:') && !bilderGeladen.has(name)) dateien.set(name, img.src);
    });
    return dateien;
  }

  function speichern() {
    textFertig();
    const blob = new Blob([sauberesHtml()], { type: 'text/html' });
    const adresse = URL.createObjectURL(blob);
    herunterladen(adresse, 'index.html');
    setTimeout(() => URL.revokeObjectURL(adresse), 1000);

    // Neue Bilder gleich mit herunterladen – jedes nur einmal, kurz nacheinander
    // (die Bild-Adressen bleiben gültig, die Bilder werden ja noch angezeigt)
    const bilder = neueBildDateien();
    [...bilder].forEach(([name, src], i) => {
      bilderGeladen.add(name);
      setTimeout(() => herunterladen(src, name), 300 * (i + 1));
    });

    geaendert = false;
    feld.speicherInfo.textContent = 'Gespeichert ' + new Date().toLocaleTimeString('de-CH') +
      ' – index.html über die alte kopieren' +
      (bilder.size ? `, ${bilder.size === 1 ? 'das neue Bild' : 'die ' + bilder.size + ' neuen Bilder'} (${[...bilder.keys()].join(', ')}) in den Ordner „links“.` : '.');
  }
  feld.speichern.addEventListener('click', speichern);

  // Zum Testen von aussen erreichbar
  window.editor = { setzeModus, sauberesHtml, rueckgaengig, stationenZeichnen, anordnen,
                    waehle, umschalten, skaliereAuswahl, platz, leererPlatz, noetigeHoehe, seitenHoehe };

  hoeheAnzeigen();
  setzeModus(false);
})();
