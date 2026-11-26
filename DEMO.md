## Gyors indítás – Windows

Az alkalmazás céges hálózati hozzáférés nélkül, helyi demókörnyezetben futtatható. A vendég- és dolgozói adatok kitalált tesztadatok, a bejelentkezést helyi Keycloak biztosítja.

### 1. Szükséges programok

- Node.js 24
- Docker Desktop (elindítva, Linux-konténerekkel)
- Git a repók letöltéséhez

### 2. A projekt letöltése

PowerShell-terminálban:

```powershell
git clone https://github.com/kbaliint/GuestRegister-Clean.git
cd GuestRegister-Clean
```

A projekt tartalmazza a működéshez szükséges kitalált demóadatokat is a guestregister-demo-data mappában, ezért nincs szükség külön repó letöltésére.

### 3. Függőségek telepítése

```powershell
npm ci
```

### 4. Docker-adatbázis elindítása

```powershell
docker compose -f compose.demo.yml up -d --wait
```

### 5. Adatbázis előkészítése és alkalmazás indítása

```powershell
$env:DEMO_DATABASE_URL = "postgresql://guestregister_demo:guestregister_demo@127.0.0.1:55432/guestregister_demo"
npm run demo:setup
npm run demo
```

Megjegyzés: Ha az 55432-es port foglalt, a compose.demo.yml fájlban és a fenti adatbázis-kapcsolati címben is ugyanarra a másik szabad portra kell átállni (például 55433-ra).

### 6. Alkalmazás megnyitása

Böngészőben:

http://127.0.0.1:5173

**Tesztfelhasználók**

| Szerepkör | Felhasználónév | Jelszó |
|---|---|---|
| Admin | `demo.admin` | `DemoAdmin123!` |
| Porta | `demo.porta` | `DemoPorta123!` |

Ezek kizárólag helyi demófelhasználók.

A sikeres indítás után kipróbálható a vendégregisztráció, a portai beléptetés, a nyilatkozatok elfogadása, az elektronikus aláírás és a PDF-generálás.

A részletes konfigurációs, Keycloak- és hibakeresési információk a dokumentum további fejezeteiben találhatók.

## Részletes dokumentáció

A demó céges hálózat nélkül fut. A SIS-t a kitalált JSON-adatok helyettesítik, a belépést **valódi, helyi Keycloak** végzi Dockerben. Nincs e-mail-küldés vagy kártyaolvasás.

# Alternatív indítás – Windowsra telepített PostgreSQL-lel
Az alábbi módszer a Dockeres gyorsindítás alternatívája, amely helyben telepített PostgreSQL 18-at használ. A két adatbázis-indítási módot nem szükséges egyszerre használni.

Előfeltétel: Node.js 24, PostgreSQL 18 és elindított Docker Desktop (Linux konténerek, működő Docker motor).
A projekt gyökerében, első alkalommal:

~~~powershell
npm ci
npm run demo:db
npm run demo:setup
npm run demo
~~~

A már előkészített projektnél elég a Docker Desktop elindítása, majd:

~~~powershell
npm run demo:db
npm run demo
~~~

Megnyitás: http://127.0.0.1:5173. A bejelentkezés átirányít a helyi Keycloakra (127.0.0.1:8080), utána vissza az alkalmazásba.

| Fiók | Felhasználónév | Jelszó | Hozzáférés |
| --- | --- | --- | --- |
| Admin | demo.admin | DemoAdmin123! | Regisztráció, adminisztráció, porta |
| Porta | demo.porta | DemoPorta123! | Csak portai folyamat |

A szerepkört a Keycloakban beállított fiók határozza meg. A backend is ellenőrzi a jogosultságot. Másik fiókhoz a fejléc felhasználói menüjében jelentkezz ki, majd lépj be a másik névvel. Az oldalfrissítés a Keycloak munkamenetét használja; a backend újraindítása nem jelentkeztet ki.

Az npm run demo automatikusan indítja a compose.keycloak.yml szolgáltatását, megvárja a Keycloakot, buildeli a backendet és elindítja a frontendet. Első alkalommal internet kell a konténer letöltéséhez; utána nem szükséges céges kapcsolat. A frontend mentésre frissül, backendmódosítás után Ctrl+C és npm run demo szükséges.

Ha Docker engine / named pipe hibát kapsz, fejezd be a Docker Desktop első indítását és várd meg az Engine running állapotot. WSL-hiba esetén a Docker által jelzett telepítési lépést kell elvégezni. Keycloak napló:

~~~powershell
docker compose -f compose.keycloak.yml logs --tail 100
~~~

## Keycloak és leállítás

Helyi kezelőfelület: http://127.0.0.1:8080/admin (local-admin / LocalKeycloak123!). Ez külön kezelőfiók, nem az alkalmazás Admin felhasználója. Realm és kliens: guestregister-demo.

A docker/keycloak/guestregister-demo-realm.json hozza létre a szerepköröket, a két felhasználót és a böngészős klienst. Authorization Code + PKCE S256 folyamatot használ; a közvetlen jelszavas tokenkérés tiltott. A backend ellenőrzi az aláírást, lejáratot, kibocsátót, klienst, audience-t és jogosultságot. Keycloak módban a korábbi jelszó nélküli /demo/session belépés tiltott.

A tesztjelszavak csak ehhez a loopback címen elérhető helyi demóhoz valók. A Keycloak adatainak külön Docker-kötete van. Az import csak még nem létező realm esetén fut: a JSON későbbi átírása nem írja felül a már létrehozott felhasználókat; azokat a kezelőfelületen módosíthatod.

Ctrl+C leállítja az alkalmazást. A külön szolgáltatások leállítása adatvesztés nélkül:

~~~powershell
docker compose -f compose.keycloak.yml stop
npm run demo:db:stop
~~~

## Adatbázis és demóadatok

A demo:db külön PostgreSQL-klasztert használ a .demo/postgres mappában, az 55432 porton. A meglévő céges/egyéb adatbázishoz nem nyúl. A PG_BIN felülírhatja a PostgreSQL bin könyvtárát. Adatbázis/felhasználó/jelszó: guestregister_demo.

A demo:setup futtatja a migrációkat és a demóosztályok betöltését. Üres adatbázisban betölti a frontend magyar/angol adatkezelési tájékoztatóját. A PDF nyilatkozataiból nem készít külön jelölőnégyzeteket. A korábbi demó által létrehozott, változatlan PDF-másolatokat archiválja; a PDF eredeti szövege és a korábbi elfogadások megmaradnak. A nyilatkozati lépésben az adatkezelési elfogadás marad kötelező. Meglévő szerkesztett tartalmat nem ír felül.

Dockeres adatbázis is használható a natív demo:db HELYETT: docker compose -f compose.demo.yml up -d --wait. A két adatbázist ne indítsd egyszerre ugyanazon az 55432 porton. A Keycloak ettől független szolgáltatás.

A guestregister-demo-data/persons.json és departments.json adja a SIS-listákat. A +00 helykitöltő telefonszám hiányzó számként jelenik meg. A nyolc kitalált fogadó személy négy osztályhoz tartozik, osztályonként két fővel: HR, IT, logisztika és minőségbiztosítás. A DEMO-HR/DEMO-IT/DEMO-LOG/DEMO-QA kódok kapcsolják össze a fogadókat a helyi osztályokkal. A vendég kiválasztása után a nyilatkozat, aláírás és PDF következik, kártyaszám nélkül. A céges dokumentumszövegek megmaradnak. A .demo mappa nem kerül Gitbe.

## Konfiguráció és korábbi belépési mód

| Változó | Jelentés |
| --- | --- |
| DEMO_MODE=true | Backend: fiktív SIS, kártya és e-mail nélkül, API jogosultságvédelemmel |
| VITE_DEMO_MODE=true | Frontend: demófelület |
| AUTH_MODE=keycloak | Backend: valódi aláírt token; egyébként a régi demómunkamenet |
| VITE_AUTH_MODE=keycloak | Frontend: Keycloak; egyébként demóban a régi fiókválasztó |
| DEMO_AUTH_MODE | Az indító mindkét oldali auth módot beállítja; alapérték keycloak, alternatíva mock |
| DEMO_DATABASE_URL | Saját loopback adatbázis, kötelező _demo névvégződéssel |
| DEMO_API_PORT | API port, alapból 3000 |
| DEMO_DATA_DIR | Alternatív JSON-mintakönyvtár |

A régi, jelszó nélküli fiókválasztó továbbra is használható:

~~~powershell
$env:DEMO_AUTH_MODE = 'mock'
npm run demo
~~~

Visszatérés: Ctrl+C, Remove-Item Env:DEMO_AUTH_MODE, majd npm run demo. A mock mód a korábbi keycloak-*.json profil- és tokenmintákat használja; ezek nem valódi tokenek és nem realm exportok.

Normál/céges indításnál ne állítsd be a demóváltozókat; a megszokott DATABASE_URL, SYS_API_* és AUTH_*/VITE_AUTH_* értékek maradnak érvényben. Az indító saját helyi címeket használ, nem veszi át a céges adatbázis- vagy Keycloak-címet. Normál build: npm run build; demó frontend build: npm run build:demo -w web-app.

## Ellenőrzés

Kézzel: Admin belépés → vendég regisztrálása → kijelentkezés → Porta belépés → vendég kiválasztása → nyilatkozat → aláírás/PDF → kiléptetés. Portával a /admin címnek a /porta oldalra kell irányítania. Ellenőrizd az oldalfrissítést és a kijelentkezés utáni új belépést is.

Az npm run demo:test a teljes vendégfolyamatot, PDF-et és API-jogosultságokat ellenőrzi, és egy kitalált tesztlátogatást hagy az adatbázisban. Keycloak módban a DEMO_ADMIN_TOKEN és DEMO_PORTA_TOKEN környezeti változókban friss, helyi böngészős munkamenetből származó access token szükséges (ne mentsd Gitbe). Mock módban DEMO_AUTH_MODE=mock mellett automatikusan belép és kijelentkezik. Más API-porthoz DEMO_API_URL használható.

Backendtesztek:

~~~powershell
node --experimental-vm-modules apps/api/node_modules/jest/bin/jest.js --config apps/api/package.json --runInBand
~~~

A tesztek helyi JWKS szerverrel és valóban aláírt teszttokenekkel ellenőrzik a jogosultságokat, a lejárt/hamis tokenek elutasítását és a mock belépés tiltását Keycloak módban.

A konténerbeállítás alapja a [Keycloak hivatalos Docker útmutatója](https://www.keycloak.org/getting-started/getting-started-docker) és [realm import dokumentációja](https://www.keycloak.org/server/importExport).

### Hiányzó név vagy 401 a Keycloak-belépés után

A kliens Default client scopes listájában a basic scope is szükséges: ez biztosítja többek között a sub mezőt, amelyet az API kötelezően ellenőriz. A javított realm import már tartalmazza. Korábban importált realm esetén a Keycloak kezelőfelületén: guestregister-demo realm → Clients → guestregister-demo → Client scopes → Add client scope → basic → Default. Ezután frissítsd az alkalmazást, hogy új tokent kapjon. A helyi demó a nevet és szerepköröket a tokenből olvassa, nem igényel hozzáférést a Keycloak Account API-hoz.

