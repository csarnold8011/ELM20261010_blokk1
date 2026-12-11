# ELM20261010_blokk1

## Kutatási beadandó: Egy ellátási lánc nyomában (`beadando/`)

A hallgató a munkájához vagy hobbijához kapcsolódó termék ellátási láncát kutatja internetes források alapján: kutatási kérdés, legalább 5 értékelt forrás, a lánc leírása [F#] hivatkozásokkal, két elemzési szempont (készlet, szállítás, beszerzés), egy valós zavaresemény, következtetés, MI-nyilatkozat. Az eredmények Google Sheetsbe mentődnek.

**Beüzemelés (egyszer, kb. 5 perc)**

1. Nyisd meg a táblázatot, amelyikbe az eredményeket szeretnéd gyűjteni.
2. Bővítmények > Apps Script, illeszd be a `beadando/Kod.gs` tartalmát, mentsd.
3. Telepítés > Új telepítés > Webalkalmazás (futtatás: én, hozzáférés: bárki).
4. A kapott `https://script.google.com/macros/s/AZONOSÍTÓ/exec` címből az AZONOSÍTÓ kell.
5. Hallgatói link: `https://csarnold8011.github.io/ELM20261010_blokk1/beadando/?a=KÓD&s=AZONOSÍTÓ`

Ha a blokk órai táblázatába szeretnéd, a `Kod.gs` fejlécében a B módot találod.

**Lapok:** `Kutatas` (hallgatónként az utolsó változat; az oktatói pont és megjegyzés újrabeadáskor megmarad), `Kutatas_forrasok` (minden forrás külön sorban, URL-lel, „Ellenőrizve (oktató)” oszloppal), `Kutatas_naplo` (minden beadás).

**Határidő:** `Kod.gs` elején `KUTATAS_HATARIDO` (szerveroldali), az oldalon `CONFIG.hatarido` (csak kiírás).

## Online teszt (`teszt/`)

15 kérdés (egyszeres és többszörös választás, igaz/hamis, párosítás) a blokk két órai anyagából. 1. forduló: 30 mp/kérdés, 2. forduló: 20 mp/kérdés a válasz módosítására. A kérdések és a válaszlehetőségek sorrendje Neptun-kódonként keveredik.

- Hallgatói link: `https://csarnold8011.github.io/ELM20261010_blokk1/teszt/` (csoportkód: `?a=KÓD`, alapértelmezés `ELM-teszt`)
- A megoldókulcs és a pontozás a `beadando/Kod.gs`-ben van (`TESZT_KULCS`), az oldalon nem látszik.
- Az eredmények a táblázat `Teszt` lapjára kerülnek (pont, 1. forduló szerinti pont, változtatások száma, lapváltások, ellenőrző kód, kérdésenkénti válasz és pont).
- A hallgató a végén letölti a válaszait (`ELM_teszt_NEPTUN.txt`), és e-mailben elküldi a csonka.arnold@uni-mate.hu címre. Az ellenőrző kód a fájlban és a táblázatban is szerepel.
- A teszthez a frissített `Kod.gs`-t be kell illeszteni, és **új verziót** kell telepíteni (a cím nem változik).
