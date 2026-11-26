# Napi érkezővendég-összesítő

Az API minden nap, hétvégén is 06:30-kor, `Europe/Budapest` időzónában küldi az érkező vendégek listáját. Az időzítő 30 másodpercenként ellenőriz, a nyári/téli időszámítást automatikusan kezeli. A küldés a 06:30-as percben indul; ezen kívül nincs visszamenőleges pótlás. Az API-nak ekkor futnia kell.

A lista a porta „Érkező vendégek” közül a `DRAFT` állapotú, gyártási területi vagy látogatói folyosós belépést igénylő személyeket tartalmazza, érkezési dátumtól függetlenül. Akik egyik belépést sem kérik, kimaradnak. A korábbi 14 napos időablak és a gyártási belépésre korlátozás megszűnt. A már beléptetett (`COMPLETED`) és megszakított (`CANCELLED`) regisztrációk kimaradnak.

A HTML- és szöveges levél tartalmazza a nevet, céget, belépési területet (gyártási terület vagy látogatói folyosó), érkezést, várható távozást, látogatási célt, fogadó személyt és osztályt. Üres listánál „Nincs érkező vendég” értesítés készül. A címzettek az admin email-listájából érkeznek BCC-ben; üres címzettlistára nincs küldés.

## Beállítás

A meglévő telepítésekkel való kompatibilitás miatt a kapcsoló neve továbbra is `WEEKLY_REPORT_ENABLED`, de már a napi küldést vezérli. A szolgáltatás, végpont és adatbázistábla korábbi neve szintén megmaradt; új migráció nem szükséges.

```dotenv
WEEKLY_REPORT_ENABLED=true
SMTP_HOST=192.168.0.218
SMTP_PORT=25
SMTP_SECURE=false
SMTP_REQUIRE_TLS=false
SMTP_FROM=guestregister@example.com
SMTP_USER=
SMTP_PASSWORD=
```

A belső relayhez az `ignoreTLS: true` közvetlenül a kódban szerepel. A környezeti fájl nem kerülhet Gitbe. A beállításváltozások után API-újraindítás szükséges.

## Előnézet és tesztelés

`GET /email-list/weekly-report/preview`: admin/superadmin Bearer tokennel küldés nélküli előnézet. A `start` az összesítés magyar dátuma; az `endExclusive` a következő naptári nap (kompatibilitási mező), nem a vendégszűrés határa.

```bash
npx jest --runInBand src/weekly-report/weekly-report.spec.ts
```

A tesztekben az SMTP és az adatbázis mockolt, valódi levél nem megy ki.

## Ismételt küldés és hibák

A `weekly_report_runs.week_start` mező most a napi küldés dátumát tárolja. Az egyedi dátumfoglalás több API-példány és újraindítás mellett is legfeljebb egy automatikus kísérletet enged naponta. A korábbi heti futásrekordok megmaradnak. Állapotok: `sending`, `sent`, `partial`, `failed`. A `sent` az SMTP-szerver általi elfogadást jelenti, nem igazolt postaládába kézbesítést.

SMTP-kísérlet után nincs automatikus újrapróbálás, mert bizonytalan válasznál az ismétlés duplikált levelet okozhatna. A `sending`, `partial` és `failed` állapot üzemeltetői ellenőrzést igényel.
