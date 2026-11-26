
A demó indítása és kipróbálása: a szükséges programokat, az indítási lépéseket és a tesztfiókok belépési adatait a [DEMO.md](DEMO.md) tartalmazza.

# GuestRegister – Vendégregisztrációs rendszer

A GuestRegister szakdolgozati projektként fejlesztett webalkalmazás,
amely a vendégek regisztrációját és a portai ügyintézést támogatja.

## Fő funkciók

- Vendégek regisztrációja és látogatási adataik kezelése.
- Fogadó személy és osztály kiválasztása.
- Adatkezelési tájékoztató elfogadása.
- Aláírás rögzítése és PDF-dokumentum készítése.
- Vendégek kiléptetése.
- Admin és Porta szerepkörök szerinti hozzáférés.

## A demó kipróbálása

**A telepítési és indítási útmutató, valamint a tesztfiókok
belépési adatai a [DEMO.md](DEMO.md) fájlban találhatók.**

A demó céges hálózat nélkül futtatható. A fogadó személyek és osztályok
adatai kitalált mintaadatok, a bejelentkezést helyi Keycloak,
az adatok tárolását PostgreSQL biztosítja.

Az e-mail-küldés és a kártyaolvasás a demóban ki van kapcsolva.

## Technológiák

- Frontend: Vue 3, TypeScript, PrimeVue, Aura téma
- Backend: NestJS, TypeORM
- Adatbázis: PostgreSQL
- Hitelesítés: Keycloak
- Helyi Keycloak futtatása: Docker

## Verzió

A szakdolgozathoz tartozó demó a `develop` ágon található.