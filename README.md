# ELM20261010_blokk1

## Beadandó: Ellátási folyamatok a saját világomban (`beadando/`)

Hallgatói beadandó weboldal, az eredmények Google Sheetsbe mentődnek.

**Beüzemelés (egyszer, kb. 5 perc)**

1. Nyisd meg a táblázatot, amelyikbe az eredményeket szeretnéd gyűjteni.
2. Bővítmények > Apps Script, illeszd be a `beadando/Kod.gs` tartalmát, mentsd.
3. Telepítés > Új telepítés > Webalkalmazás (futtatás: én, hozzáférés: bárki).
4. A kapott `https://script.google.com/macros/s/AZONOSÍTÓ/exec` címből az AZONOSÍTÓ kell.
5. A hallgatói link: `https://csarnold8011.github.io/ELM20261010_blokk1/beadando/?a=KÓD&s=AZONOSÍTÓ`
   (`KÓD` az alkalomkód, pl. `ELM-beadando`; ugyanaz a Neptun-kód + alkalomkód párosra egyetlen sor jön létre).

Ha ugyanabba a táblázatba szeretnéd, amelyiket a blokk órai oldala használ, a `Kod.gs` fejlécében a B módot találod (egy sor beillesztése a meglévő `doPost`-ba).

**Táblázat lapjai:** `Beadando` (hallgatónként az utolsó változat, az oktatói pont és megjegyzés oszlop újabb beadásnál sem íródik felül) és `Beadando_naplo` (minden beadás).

**Határidő:** a `Kod.gs` elején a `BEADANDO_HATARIDO` (szerveroldali ellenőrzés), az oldal `CONFIG.hatarido` mezője csak kiírás.
