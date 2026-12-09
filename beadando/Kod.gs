/**
 * Kutatási beadandó (Egy ellátási lánc nyomában) fogadása és mentése Google Sheetsbe.
 *
 * KÉT HASZNÁLATI MÓD
 *
 * A) Külön webalkalmazás (legegyszerűbb)
 *    1. Nyisd meg azt a táblázatot, amelyikbe az eredményeket gyűjteni szeretnéd.
 *    2. Bővítmények > Apps Script, illeszd be ezt a fájlt, mentsd.
 *    3. Telepítés > Új telepítés > Webalkalmazás. Futtatás: én. Hozzáférés: bárki.
 *    4. A kapott .../macros/s/AZONOSÍTÓ/exec címből az AZONOSÍTÓ kell a hallgatói linkhez.
 *
 * B) A meglévő blokk-szkriptbe (ha ugyanabban a táblázatban akarod)
 *    Másold át a "KUTATÁSI BEADANDÓ" és az "ÖNÁLLÓ" jelölés közötti részt a meglévő
 *    Kod.gs-be, és a meglévő doPost elejére írd be:
 *        if (adat.api === 'kutatas') return kutatasValasz_(kutatasKezel_(adat));
 *    Utána készíts új telepítési verziót (Telepítés > Telepítések kezelése > Szerkesztés > Új verzió).
 *
 * Lapok:
 *   "Kutatas"          hallgatónként egy sor, az utolsó beadott változat
 *   "Kutatas_forrasok" minden forrás külön sorban (URL-lel, típussal, értékeléssel)
 *   "Kutatas_naplo"    minden beadás időrendben
 */

// Határidő ISO formátumban, pl. '2026-12-18T23:59:00+01:00'. Üresen nincs korlát.
var KUTATAS_HATARIDO = '';
var KUTATAS_MAX_MEZO = 8000;

/* ================= KUTATÁSI BEADANDÓ ================= */

var KUTATAS_LENCSEK = [['keszlet', 'Készlet'], ['szallitas', 'Szállítás'], ['beszerzes', 'Beszerzés']];
var KUTATAS_FEJLEC = (function () {
  var f = ['Időbélyeg', 'Alkalom', 'Név', 'Neptun', 'Beadások száma', 'Szavak', 'Kapcsolódás', 'Termék / szolgáltatás',
    'Hogyan kapcsolódik hozzá', 'Kutatási kérdés', 'Kész források', 'Forrástípusok', 'Hivatkozott források',
    'Lánc', 'Földrajz', 'Lánc: mit gondolok', 'Választott szempontok'];
  KUTATAS_LENCSEK.forEach(function (l) { f.push(l[1] + ': megállapítások', l[1] + ': adat', l[1] + ': mit gondolok'); });
  return f.concat(['Zavaresemény', 'Mikor', 'Zavar: hatás', 'Zavar: mit gondolok', 'Válasz a kérdésre',
    'Mit csinálna másképp', 'Korlátok', 'MI-használat', 'MI leírás', 'Pont (oktató)', 'Megjegyzés (oktató)', 'Teljes adat (JSON)']);
})();
var KUTATAS_OKTATO = ['Pont (oktató)', 'Megjegyzés (oktató)'];
var KUTATAS_FORRAS_FEJLEC = ['Időbélyeg', 'Alkalom', 'Név', 'Neptun', 'Forrás', 'Cím', 'URL', 'Típus',
  'Megbízhatóság (1-5)', 'Megbízhatóság indoklása', 'Mit tudott meg belőle', 'Hivatkozva a szövegben', 'Ellenőrizve (oktató)'];

function kutatasKezel_(be) {
  var ad = be.adat || {};
  var alk = String(be.a || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (!alk) return { ok: false, hiba: 'hiányzik az alkalomkód' };
  if (KUTATAS_HATARIDO && new Date() > new Date(KUTATAS_HATARIDO)) return { ok: false, hiba: 'a határidő lejárt' };
  var neptun = String(ad.neptun || '').toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(neptun)) return { ok: false, hiba: 'érvénytelen Neptun-kód' };
  var nev = kt_(ad.nev, 120);
  if (!nev) return { ok: false, hiba: 'hiányzik a név' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lap = klap_(ss, 'Kutatas', KUTATAS_FEJLEC);
    var flap = klap_(ss, 'Kutatas_forrasok', KUTATAS_FORRAS_FEJLEC);
    var naplo = klap_(ss, 'Kutatas_naplo', KUTATAS_FEJLEC);
    var most = new Date();

    // hivatkozások a szövegben
    var lencsek = ad.lencsek || {};
    var szovegek = [ad.lanc, ad.foldrajz, ad.lancGondolat, ad.zHatas, ad.zGondolat, ad.valasz, ad.javaslat, ad.korlat];
    KUTATAS_LENCSEK.forEach(function (l) { var L = lencsek[l[0]] || {}; if (L.be) szovegek.push(L.megallapitas, L.adat, L.gondolat); });
    var hiv = {}, re = /\[F\s*(\d{1,2})\]/gi, m, osszes = szovegek.join('\n');
    while ((m = re.exec(osszes))) hiv[Number(m[1])] = true;

    var forrasok = (ad.forrasok || []).slice(0, 20);
    var kesz = 0, tipus = {};
    forrasok.forEach(function (f) {
      if (f && String(f.cim || '').trim() && /^https?:\/\//i.test(String(f.url || '')) && f.tipus) { kesz++; tipus[f.tipus] = 1; }
    });

    var o = {
      'Időbélyeg': most, 'Alkalom': alk, 'Név': nev, 'Neptun': neptun, 'Beadások száma': 1, 'Szavak': Number(be.szavak) || 0,
      'Kapcsolódás': kt_(ad.kontextus, 60), 'Termék / szolgáltatás': kt_(ad.termek, 200), 'Hogyan kapcsolódik hozzá': kt_(ad.kapcsolat),
      'Kutatási kérdés': kt_(ad.kerdes, 500), 'Kész források': kesz,
      'Forrástípusok': Object.keys(tipus).map(function (t) { return t.replace(/\s*\(.*$/, ''); }).join(', '),
      'Hivatkozott források': Object.keys(hiv).sort(function (a, b) { return a - b; }).map(function (n) { return 'F' + n; }).join(', '),
      'Lánc': kt_(ad.lanc), 'Földrajz': kt_(ad.foldrajz), 'Lánc: mit gondolok': kt_(ad.lancGondolat),
      'Választott szempontok': KUTATAS_LENCSEK.filter(function (l) { return (lencsek[l[0]] || {}).be; }).map(function (l) { return l[1]; }).join(', '),
      'Zavaresemény': kt_(ad.zEsemeny, 200), 'Mikor': kt_(ad.zIdo, 100), 'Zavar: hatás': kt_(ad.zHatas), 'Zavar: mit gondolok': kt_(ad.zGondolat),
      'Válasz a kérdésre': kt_(ad.valasz), 'Mit csinálna másképp': kt_(ad.javaslat), 'Korlátok': kt_(ad.korlat),
      'MI-használat': (ad.mi || []).join(', ').slice(0, 300) + (ad.nyilatkozat ? '' : ' (NYILATKOZAT NINCS ELFOGADVA)'),
      'MI leírás': kt_(ad.miLeiras)
    };
    KUTATAS_LENCSEK.forEach(function (l) {
      var L = lencsek[l[0]] || {};
      if (!L.be) return;
      o[l[1] + ': megállapítások'] = kt_(L.megallapitas); o[l[1] + ': adat'] = kt_(L.adat, 600); o[l[1] + ': mit gondolok'] = kt_(L.gondolat);
    });
    var json = JSON.stringify(ad); o['Teljes adat (JSON)'] = json.length > 49000 ? json.slice(0, 49000) : json;

    // fő lap: alkalom + Neptun szerint egy sor
    var n = lap.getLastRow(), sorSzam = 0, szam = 1;
    if (n > 1) {
      var kulcs = lap.getRange(2, 2, n - 1, 3).getValues();
      for (var i = 0; i < kulcs.length; i++) if (String(kulcs[i][0]) === alk && String(kulcs[i][2]).toUpperCase() === neptun) { sorSzam = i + 2; break; }
    }
    if (sorSzam) {
      var reg = lap.getRange(sorSzam, 1, 1, KUTATAS_FEJLEC.length).getValues()[0];
      szam = (Number(reg[KUTATAS_FEJLEC.indexOf('Beadások száma')]) || 0) + 1;
      KUTATAS_OKTATO.forEach(function (h) { o[h] = reg[KUTATAS_FEJLEC.indexOf(h)]; });
    }
    o['Beadások száma'] = szam;
    var sor = KUTATAS_FEJLEC.map(function (h) { return o[h] === undefined ? '' : o[h]; });
    if (sorSzam) lap.getRange(sorSzam, 1, 1, sor.length).setValues([sor]); else lap.appendRow(sor);
    naplo.appendRow(sor);

    // forráslap: a hallgató korábbi forrássorai helyett az újak (az oktatói ellenőrzés megmarad, ha az URL ugyanaz)
    var ellenorzott = {}, fn = flap.getLastRow();
    if (fn > 1) {
      var fv = flap.getRange(2, 1, fn - 1, KUTATAS_FORRAS_FEJLEC.length).getValues();
      for (var r = fv.length - 1; r >= 0; r--) {
        if (String(fv[r][1]) === alk && String(fv[r][3]).toUpperCase() === neptun) {
          if (fv[r][12] !== '') ellenorzott[String(fv[r][6])] = fv[r][12];
          flap.deleteRow(r + 2);
        }
      }
    }
    var fsorok = [];
    forrasok.forEach(function (f, k) {
      if (!f || !(String(f.cim || '').trim() || String(f.url || '').trim())) return;
      var url = kt_(f.url, 1000);
      fsorok.push([most, alk, nev, neptun, 'F' + (k + 1), kt_(f.cim, 400), url, kt_(f.tipus, 120), kt_(f.megb, 2),
        kt_(f.megbIndok, 1500), kt_(f.tanulsag, 1500), hiv[k + 1] ? 'igen' : 'nem', ellenorzott[url] !== undefined ? ellenorzott[url] : '']);
    });
    if (fsorok.length) flap.getRange(flap.getLastRow() + 1, 1, fsorok.length, KUTATAS_FORRAS_FEJLEC.length).setValues(fsorok);

    return { ok: true, szam: szam, ido: Utilities.formatDate(most, 'Europe/Budapest', 'yyyy.MM.dd. HH:mm') };
  } finally {
    lock.releaseLock();
  }
}

function klap_(ss, nev, fejlec) {
  var lap = ss.getSheetByName(nev);
  if (!lap) {
    lap = ss.insertSheet(nev);
    lap.getRange(1, 1, 1, fejlec.length).setValues([fejlec]).setFontWeight('bold').setBackground('#e2f1e8');
    lap.setFrozenRows(1);
  }
  return lap;
}
function kt_(v, max) {
  var s = (v == null ? '' : String(v)).trim().slice(0, max || KUTATAS_MAX_MEZO);
  return /^[=+\-@]/.test(s) ? "'" + s : s; // képletbeszúrás ellen
}
function kutatasValasz_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ===== ÖNÁLLÓ webalkalmazás (A mód): a B módban ezt a részt ne másold át ===== */
function doPost(e) {
  try {
    var adat = JSON.parse(e.postData.contents);
    if (adat.api === 'kutatas') return kutatasValasz_(kutatasKezel_(adat));
    return kutatasValasz_({ ok: false, hiba: 'ismeretlen kérés' });
  } catch (err) {
    return kutatasValasz_({ ok: false, hiba: String(err && err.message || err) });
  }
}
function doGet() {
  return kutatasValasz_({ ok: true, uzenet: 'Kutatási beadandó fogadó, működik.', verzio: 'kutatas-v1', hatarido: KUTATAS_HATARIDO });
}
