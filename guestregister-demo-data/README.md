# Otthoni demóhoz használható JSON-minták

Minden érték kitalált. Nincsenek benne céges személyadatok, tokenek, jelszavak vagy API-kulcsok.

## SIS API

- `departments.json`: a GET `/departments`, illetve az alkalmazás GET `/sysapi/departments` válaszának mintája (`DepartmentList`).
- `persons.json`: a GET `/persons`, illetve GET `/sysapi/persons` válaszának mintája (`PersonList`).

A mezők szerkezetét a működő SIS API 2026-09-18-án lekért válaszainak első elemein ellenőriztük. A további elemekben előforduló eltérések és a null mezők lehetséges típusai nem lettek teljeskörűen felmérve. A `null` érték nem azt jelenti, hogy a mező mindig üres.

A személy `DepID` mezője a hozzá tartozó osztály `ID` mezőjére hivatkozik. Az alkalmazás jelenlegi TypeScript-modellje személyeknél az `ID`, `DepID`, `Name`, `Phone` mezőket; osztályoknál az `ID`, `StateCode`, `TypeCode`, `Code`, `Name`, `Description` mezőket használja. A minták az API további megfigyelt mezőit is tartalmazzák.

A `DEMO` típus- és állapotkódok helykitöltők, nem igazolt SIS kódok. A telefonszám szándékosan fiktív. Ezek a fájlok demóválaszokhoz készültek, élő SIS-be nem importálandók.

## Keycloak

Ezek a minták a projekt hitelesítési kódjából készültek; nem az élő Keycloak teljes válaszának vagy konfigurációjának exportjai.

- `keycloak-profile.json`: a frontend `loadUserProfile()` hívásához illő profilminta.
- `keycloak-token-payload.json`: egy dekódolt hozzáférési token tartalmának szemléltető mintája. Nem aláírt JWT, nem használható Bearer tokenként; az időbélyegek is példaértékek.
- `keycloak-app-user.json`: a profilból a frontend által előállított felhasználó, kiegészítve névvel, monogrammal és szerepkörökkel.
- `keycloak-demo-settings.json`: javasolt helyi beállítások és szerepkörök. Ez saját dokumentációs formátum, nem közvetlenül importálható Keycloak realm-export.

A szerepkörök helye: `resource_access[clientId].roles`. A frontend `VITE_AUTH_CLIENT` és a backend `AUTH_CLIENT` értékének egyeznie kell ezzel a kulccsal. A program kliensszerepköröket olvas, nem a `realm_access.roles` mezőt.

Az API az aláírást, kibocsátót, lejáratot, `sub`, `iat`, `azp` mezőket és a `typ: Bearer` értéket is ellenőrzi. A JSON-fájl önmagában nem helyettesíti a helyi Keycloak szervert. A `localhost` címek helyi, böngészőből és API-ból elérhető Keycloakot feltételeznek; konténeres telepítésnél a hálózati elérést külön kell beállítani.

## Hazavitel és későbbi használat

Másold az egész `guestregister-demo-data` mappát a projekttel együtt. Ha a ZIP már korábban elkészült, azt újra kell készíteni, hogy ez a mappa is belekerüljön.

Demó módban az alkalmazás a két SIS JSON-ból szolgálja ki a névjegyzéket. Az indítási útmutató a projekt gyökerében lévő [DEMO.md](../DEMO.md) fájlban található; a kártyakezelés demóban ki van kapcsolva.

## Aktuális demóadatok

A névjegyzék nyolc kitalált személyt tartalmaz négy osztályban (HR, IT, logisztika, minőségbiztosítás), osztályonként két fővel. A telefonszámok hiányoznak; a korábbi +00 helykitöltőket az adapter üres értékké alakítja. A helyi osztályok összerendelését az `npm run demo:setup` frissíti.
