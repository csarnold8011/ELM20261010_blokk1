/**
 * Beadandó (Ellátási folyamatok a saját világomban) fogadása és mentése Google Sheetsbe.
 *
 * KÉT HASZNÁLATI MÓD
 *
 * A) Külön webalkalmazás (legegyszerűbb)
 *    1. Nyisd meg azt a táblázatot, amelyikben az eredményeket gyűjteni szeretnéd.
 *    2. Bővítmények > Apps Script, illeszd be ezt a fájlt, mentsd.
 *    3. Telepítés > Új telepítés > Webalkalmazás. Futtatás: én. Hozzáférés: bárki.
 *    4. A kapott .../macros/s/AZONOSÍTÓ/exec címből az AZONOSÍTÓ kell a hallgatói linkhez.
 *
 * B) A meglévő blokk-szkriptbe (ha ugyanabban a táblázatban akarod)
 *    Másold át a beadandoKezel_ és a hozzá tartozó segédfüggvényeket (minden, ami
 *    "BEADANDÓ" kommenttel kezdődő rész alatt van) a meglévő Kod.gs-be, és a meglévő
 *    doPost elejére írd be:
 *        if (adat.api === 'beadando') return beadandoValasz_(beadandoKezel_(adat));
 *    A saját doPost / doGet függvényeket (a fájl alján) ilyenkor ne másold át.
 *
 * A lapok: "Beadando" (egy sor hallgatónként, az utolsó beadott változat)
 *          "Beadando_naplo" (minden beadás, időrendben)
 */

// Határidő (ISO formátum, pl. '2026-12-18T23:59:00+01:00'). Üresen nincs korlát.
var BEADANDO_HATARIDO = '';
var BEADANDO_MAX_MEZO = 6000; // egy szövegmező legnagyobb hossza karakterben

/* ================= BEADANDÓ ================= */

var BEADANDO_FEJLEC = [
  'Időbélyeg', 'Alkalom', 'Név', 'Neptun', 'Beadások száma', 'Szavak', 'Terület', 'Melyik folyamat',
  'Lánc', 'Áramlások', '1. Mit gondolok',
  'Készlethelyek', 'Választott hely', 'Készletfajta', 'Miért ott', '2. Mit gondolok',
  'EOQ kereslet', 'EOQ rendelési ktg', 'EOQ tartási ktg', 'EOQ Q*', 'EOQ megjegyzés',
  'Szállítási szakasz', 'Mód', 'Szempontok', 'Alternatíva', '3. Mit gondolok',
  'Beszerzés 1', 'Kraljic 1', 'Indoklás 1', 'Beszerzés 2', 'Kraljic 2', 'Indoklás 2', 'TCO rejtett költség',
  '5. Mit gondolok', '6. Záró gondolat', 'Pont (oktató)', 'Megjegyzés (oktató)', 'Teljes adat (JSON)'
];
var BEADANDO_OKTATO_OSZLOP = [36, 37]; // 1-alapú: ezeket az oszlopokat az újabb beadás nem írja felül

function beadandoKezel_(be) {
  var ad = be.adat || {};
  var alk = String(be.a || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (!alk) return { ok: false, hiba: 'hiányzik az alkalomkód' };
  if (BEADANDO_HATARIDO && new Date() > new Date(BEADANDO_HATARIDO)) return { ok: false, hiba: 'a határidő lejárt' };

  var neptun = String(ad.neptun || '').toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(neptun)) return { ok: false, hiba: 'érvénytelen Neptun-kód' };
  var nev = t_(ad.nev, 120);
  if (!nev) return { ok: false, hiba: 'hiányzik a név' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lap = lapKell_(ss, 'Beadando'), naplo = lapKell_(ss, 'Beadando_naplo');

    var lanc = (ad.lanc || []).filter(function (x) { return x && String(x.nev || '').trim(); })
      .map(function (x) { return String(x.nev).trim().slice(0, 80) + (x.bizt ? ' (?)' : ''); }).join(' > ');
    var besz = ad.besz || [{}, {}];
    function b(i, k) { return besz[i] ? t_(besz[i][k]) : ''; }
    function beszNev(i) { return besz[i] ? [t_(besz[i].ki, 80), t_(besz[i].mit, 120)].filter(String).join(': ') : ''; }
    var d = parseFloat(ad.eD), s = parseFloat(ad.eS), h = parseFloat(ad.eH);
    var q = (d > 0 && s > 0 && h > 0) ? Math.round(Math.sqrt(2 * d * s / h)) : '';

    var sor = [
      new Date(), alk, nev, neptun, 1, Number(be.szavak) || 0, [t_(ad.kontextus, 40), t_(ad.termek, 200)].filter(String).join(': '), t_(ad.termekIndok, 400),
      lanc, t_(ad.aramlasok), t_(ad.t1),
      (ad.kHelyek || []).join(', ').slice(0, 600), t_(ad.kValasztott, 120), t_(ad.kFajta, 60), t_(ad.kMiert), t_(ad.t2),
      num_(ad.eD), num_(ad.eS), num_(ad.eH), q, t_(ad.eMegj),
      t_(ad.szakasz, 200), t_(ad.mod, 60), (ad.szSzempont || []).join(', ').slice(0, 300), t_(ad.alt, 60), t_(ad.t3),
      beszNev(0), b(0, 'kraljic'), b(0, 'indok'), beszNev(1), b(1, 'kraljic'), b(1, 'indok'), t_(ad.tco),
      t_(ad.t5), t_(ad.t6), '', '', ''
    ];
    // JSON csak ellenőrzésre; 50 000 karakter a cellakorlát
    var json = JSON.stringify(ad); sor[sor.length - 1] = json.length > 49000 ? json.slice(0, 49000) : json;

    // a naplóba mindig új sor kerül
    naplo.appendRow(sor);

    // a fő lapon hallgatónként egy sor (alkalom + Neptun alapján)
    var n = lap.getLastRow(), sorSzam = 0, szam = 1;
    if (n > 1) {
      var kulcsok = lap.getRange(2, 2, n - 1, 3).getValues(); // B: alkalom, C: név, D: neptun
      for (var i = 0; i < kulcsok.length; i++) {
        if (String(kulcsok[i][0]) === alk && String(kulcsok[i][2]).toUpperCase() === neptun) { sorSzam = i + 2; break; }
      }
    }
    if (sorSzam) {
      szam = (Number(lap.getRange(sorSzam, 5).getValue()) || 0) + 1;
      sor[4] = szam;
      var reg = lap.getRange(sorSzam, 1, 1, sor.length).getValues()[0];
      BEADANDO_OKTATO_OSZLOP.forEach(function (c) { sor[c - 1] = reg[c - 1]; }); // oktatói pont és megjegyzés marad
      lap.getRange(sorSzam, 1, 1, sor.length).setValues([sor]);
    } else {
      lap.appendRow(sor);
    }
    return { ok: true, szam: szam, ido: Utilities.formatDate(new Date(), 'Europe/Budapest', 'yyyy.MM.dd. HH:mm') };
  } finally {
    lock.releaseLock();
  }
}

function lapKell_(ss, nev) {
  var lap = ss.getSheetByName(nev);
  if (!lap) {
    lap = ss.insertSheet(nev);
    lap.getRange(1, 1, 1, BEADANDO_FEJLEC.length).setValues([BEADANDO_FEJLEC]).setFontWeight('bold').setBackground('#e2f1e8');
    lap.setFrozenRows(1);
    lap.getRange(2, 1, 1, 1).setNumberFormat('yyyy.mm.dd. hh:mm');
  }
  return lap;
}
function t_(v, max) {
  var s = (v == null ? '' : String(v)).trim().slice(0, max || BEADANDO_MAX_MEZO);
  // táblázatkezelő-képlet beszúrása ellen: a =, +, -, @ karakterrel kezdődő szöveg elé aposztróf kerül
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function num_(v) { var x = parseFloat(v); return isFinite(x) ? x : ''; }
function beadandoValasz_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ===== önálló webalkalmazásként (A mód): ezt a részt a B módban ne másold át ===== */
function doPost(e) {
  try {
    var adat = JSON.parse(e.postData.contents);
    if (adat.api === 'beadando') return beadandoValasz_(beadandoKezel_(adat));
    return beadandoValasz_({ ok: false, hiba: 'ismeretlen kérés' });
  } catch (err) {
    return beadandoValasz_({ ok: false, hiba: String(err && err.message || err) });
  }
}
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.api === 'beadandoTeszt') return beadandoValasz_({ ok: true, verzio: 'beadando-v1', hatarido: BEADANDO_HATARIDO });
  return beadandoValasz_({ ok: true, uzenet: 'Beadandó fogadó, működik.' });
}
