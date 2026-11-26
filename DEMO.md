## Gyors indÃ­tÃ¡s â€“ Windows

Az alkalmazÃ¡s cÃ©ges hÃ¡lÃ³zati hozzÃ¡fÃ©rÃ©s nÃ©lkÃ¼l, helyi demÃ³kÃ¶rnyezetben futtathatÃ³. A vendÃ©g- Ã©s dolgozÃ³i adatok kitalÃ¡lt tesztadatok, a bejelentkezÃ©st helyi Keycloak biztosÃ­tja.

### 1. SzÃ¼ksÃ©ges programok

- Node.js 24
- Docker Desktop (elindÃ­tva, Linux-kontÃ©nerekkel)
- Git a repÃ³k letÃ¶ltÃ©sÃ©hez

### 2. A projekt letÃ¶ltÃ©se

PowerShell-terminÃ¡lban:

```powershell
git clone https://github.com/kbaliint/GuestRegister-Clean.git
cd GuestRegister-Clean
```

A projekt tartalmazza a mÅ±kÃ¶dÃ©shez szÃ¼ksÃ©ges kitalÃ¡lt demÃ³adatokat is a guestregister-demo-data mappÃ¡ban, ezÃ©rt nincs szÃ¼ksÃ©g kÃ¼lÃ¶n repÃ³ letÃ¶ltÃ©sÃ©re.

### 3. FÃ¼ggÅ‘sÃ©gek telepÃ­tÃ©se

```powershell
npm ci
```

### 4. Docker-adatbÃ¡zis elindÃ­tÃ¡sa

```powershell
docker compose -f compose.demo.yml up -d --wait
```

### 5. AdatbÃ¡zis elÅ‘kÃ©szÃ­tÃ©se Ã©s alkalmazÃ¡s indÃ­tÃ¡sa

```powershell
$env:DEMO_DATABASE_URL = "postgresql://guestregister_demo:guestregister_demo@127.0.0.1:55432/guestregister_demo"
npm run demo:setup
npm run demo
```

MegjegyzÃ©s: Ha az 55432-es port foglalt, a compose.demo.yml fÃ¡jlban Ã©s a fenti adatbÃ¡zis-kapcsolati cÃ­mben is ugyanarra a mÃ¡sik szabad portra kell Ã¡tÃ¡llni (pÃ©ldÃ¡ul 55433-ra).

### 6. AlkalmazÃ¡s megnyitÃ¡sa

BÃ¶ngÃ©szÅ‘ben:

http://127.0.0.1:5173

**TesztfelhasznÃ¡lÃ³k**

| SzerepkÃ¶r | FelhasznÃ¡lÃ³nÃ©v | JelszÃ³ |
|---|---|---|
| Admin | `demo.admin` | `DemoAdmin123!` |
| Porta | `demo.porta` | `DemoPorta123!` |

Ezek kizÃ¡rÃ³lag helyi demÃ³felhasznÃ¡lÃ³k.

A sikeres indÃ­tÃ¡s utÃ¡n kiprÃ³bÃ¡lhatÃ³ a vendÃ©gregisztrÃ¡ciÃ³, a portai belÃ©ptetÃ©s, a nyilatkozatok elfogadÃ¡sa, az elektronikus alÃ¡Ã­rÃ¡s Ã©s a PDF-generÃ¡lÃ¡s.

A rÃ©szletes konfigurÃ¡ciÃ³s, Keycloak- Ã©s hibakeresÃ©si informÃ¡ciÃ³k a dokumentum tovÃ¡bbi fejezeteiben talÃ¡lhatÃ³k.

## RÃ©szletes dokumentÃ¡ciÃ³

A demÃ³ cÃ©ges hÃ¡lÃ³zat nÃ©lkÃ¼l fut. A SIS-t a kitalÃ¡lt JSON-adatok helyettesÃ­tik, a belÃ©pÃ©st **valÃ³di, helyi Keycloak** vÃ©gzi Dockerben. Nincs e-mail-kÃ¼ldÃ©s vagy kÃ¡rtyaolvasÃ¡s.

# AlternatÃ­v indÃ­tÃ¡s â€“ Windowsra telepÃ­tett PostgreSQL-lel
Az alÃ¡bbi mÃ³dszer a Dockeres gyorsindÃ­tÃ¡s alternatÃ­vÃ¡ja, amely helyben telepÃ­tett PostgreSQL 18-at hasznÃ¡l. A kÃ©t adatbÃ¡zis-indÃ­tÃ¡si mÃ³dot nem szÃ¼ksÃ©ges egyszerre hasznÃ¡lni.

ElÅ‘feltÃ©tel: Node.js 24, PostgreSQL 18 Ã©s elindÃ­tott Docker Desktop (Linux kontÃ©nerek, mÅ±kÃ¶dÅ‘ Docker motor).
A projekt gyÃ¶kerÃ©ben, elsÅ‘ alkalommal:

~~~powershell
npm ci
npm run demo:db
npm run demo:setup
npm run demo
~~~

A mÃ¡r elÅ‘kÃ©szÃ­tett projektnÃ©l elÃ©g a Docker Desktop elindÃ­tÃ¡sa, majd:

~~~powershell
npm run demo:db
npm run demo
~~~

MegnyitÃ¡s: http://127.0.0.1:5173. A bejelentkezÃ©s Ã¡tirÃ¡nyÃ­t a helyi Keycloakra (127.0.0.1:8080), utÃ¡na vissza az alkalmazÃ¡sba.

| FiÃ³k | FelhasznÃ¡lÃ³nÃ©v | JelszÃ³ | HozzÃ¡fÃ©rÃ©s |
| --- | --- | --- | --- |
| Admin | demo.admin | DemoAdmin123! | RegisztrÃ¡ciÃ³, adminisztrÃ¡ciÃ³, porta |
| Porta | demo.porta | DemoPorta123! | Csak portai folyamat |

A szerepkÃ¶rt a Keycloakban beÃ¡llÃ­tott fiÃ³k hatÃ¡rozza meg. A backend is ellenÅ‘rzi a jogosultsÃ¡got. MÃ¡sik fiÃ³khoz a fejlÃ©c felhasznÃ¡lÃ³i menÃ¼jÃ©ben jelentkezz ki, majd lÃ©pj be a mÃ¡sik nÃ©vvel. Az oldalfrissÃ­tÃ©s a Keycloak munkamenetÃ©t hasznÃ¡lja; a backend ÃºjraindÃ­tÃ¡sa nem jelentkeztet ki.

Az npm run demo automatikusan indÃ­tja a compose.keycloak.yml szolgÃ¡ltatÃ¡sÃ¡t, megvÃ¡rja a Keycloakot, buildeli a backendet Ã©s elindÃ­tja a frontendet. ElsÅ‘ alkalommal internet kell a kontÃ©ner letÃ¶ltÃ©sÃ©hez; utÃ¡na nem szÃ¼ksÃ©ges cÃ©ges kapcsolat. A frontend mentÃ©sre frissÃ¼l, backendmÃ³dosÃ­tÃ¡s utÃ¡n Ctrl+C Ã©s npm run demo szÃ¼ksÃ©ges.

Ha Docker engine / named pipe hibÃ¡t kapsz, fejezd be a Docker Desktop elsÅ‘ indÃ­tÃ¡sÃ¡t Ã©s vÃ¡rd meg az Engine running Ã¡llapotot. WSL-hiba esetÃ©n a Docker Ã¡ltal jelzett telepÃ­tÃ©si lÃ©pÃ©st kell elvÃ©gezni. Keycloak naplÃ³:

~~~powershell
docker compose -f compose.keycloak.yml logs --tail 100
~~~

## Keycloak Ã©s leÃ¡llÃ­tÃ¡s

Helyi kezelÅ‘felÃ¼let: http://127.0.0.1:8080/admin (local-admin / LocalKeycloak123!). Ez kÃ¼lÃ¶n kezelÅ‘fiÃ³k, nem az alkalmazÃ¡s Admin felhasznÃ¡lÃ³ja. Realm Ã©s kliens: guestregister-demo.

A docker/keycloak/guestregister-demo-realm.json hozza lÃ©tre a szerepkÃ¶rÃ¶ket, a kÃ©t felhasznÃ¡lÃ³t Ã©s a bÃ¶ngÃ©szÅ‘s klienst. Authorization Code + PKCE S256 folyamatot hasznÃ¡l; a kÃ¶zvetlen jelszavas tokenkÃ©rÃ©s tiltott. A backend ellenÅ‘rzi az alÃ¡Ã­rÃ¡st, lejÃ¡ratot, kibocsÃ¡tÃ³t, klienst, audience-t Ã©s jogosultsÃ¡got. Keycloak mÃ³dban a korÃ¡bbi jelszÃ³ nÃ©lkÃ¼li /demo/session belÃ©pÃ©s tiltott.

A tesztjelszavak csak ehhez a loopback cÃ­men elÃ©rhetÅ‘ helyi demÃ³hoz valÃ³k. A Keycloak adatainak kÃ¼lÃ¶n Docker-kÃ¶tete van. Az import csak mÃ©g nem lÃ©tezÅ‘ realm esetÃ©n fut: a JSON kÃ©sÅ‘bbi Ã¡tÃ­rÃ¡sa nem Ã­rja felÃ¼l a mÃ¡r lÃ©trehozott felhasznÃ¡lÃ³kat; azokat a kezelÅ‘felÃ¼leten mÃ³dosÃ­thatod.

Ctrl+C leÃ¡llÃ­tja az alkalmazÃ¡st. A kÃ¼lÃ¶n szolgÃ¡ltatÃ¡sok leÃ¡llÃ­tÃ¡sa adatvesztÃ©s nÃ©lkÃ¼l:

~~~powershell
docker compose -f compose.keycloak.yml stop
npm run demo:db:stop
~~~

## AdatbÃ¡zis Ã©s demÃ³adatok

A demo:db kÃ¼lÃ¶n PostgreSQL-klasztert hasznÃ¡l a .demo/postgres mappÃ¡ban, az 55432 porton. A meglÃ©vÅ‘ cÃ©ges/egyÃ©b adatbÃ¡zishoz nem nyÃºl. A PG_BIN felÃ¼lÃ­rhatja a PostgreSQL bin kÃ¶nyvtÃ¡rÃ¡t. AdatbÃ¡zis/felhasznÃ¡lÃ³/jelszÃ³: guestregister_demo.

A demo:setup futtatja a migrÃ¡ciÃ³kat Ã©s a demÃ³osztÃ¡lyok betÃ¶ltÃ©sÃ©t. Ãœres adatbÃ¡zisban betÃ¶lti a frontend magyar/angol adatkezelÃ©si tÃ¡jÃ©koztatÃ³jÃ¡t. A PDF nyilatkozataibÃ³l nem kÃ©szÃ­t kÃ¼lÃ¶n jelÃ¶lÅ‘nÃ©gyzeteket. A korÃ¡bbi demÃ³ Ã¡ltal lÃ©trehozott, vÃ¡ltozatlan PDF-mÃ¡solatokat archivÃ¡lja; a PDF eredeti szÃ¶vege Ã©s a korÃ¡bbi elfogadÃ¡sok megmaradnak. A nyilatkozati lÃ©pÃ©sben az adatkezelÃ©si elfogadÃ¡s marad kÃ¶telezÅ‘. MeglÃ©vÅ‘ szerkesztett tartalmat nem Ã­r felÃ¼l.

Dockeres adatbÃ¡zis is hasznÃ¡lhatÃ³ a natÃ­v demo:db HELYETT: docker compose -f compose.demo.yml up -d --wait. A kÃ©t adatbÃ¡zist ne indÃ­tsd egyszerre ugyanazon az 55432 porton. A Keycloak ettÅ‘l fÃ¼ggetlen szolgÃ¡ltatÃ¡s.

A guestregister-demo-data/persons.json Ã©s departments.json adja a SIS-listÃ¡kat. A +00 helykitÃ¶ltÅ‘ telefonszÃ¡m hiÃ¡nyzÃ³ szÃ¡mkÃ©nt jelenik meg. A nyolc kitalÃ¡lt fogadÃ³ szemÃ©ly nÃ©gy osztÃ¡lyhoz tartozik, osztÃ¡lyonkÃ©nt kÃ©t fÅ‘vel: HR, IT, logisztika Ã©s minÅ‘sÃ©gbiztosÃ­tÃ¡s. A DEMO-HR/DEMO-IT/DEMO-LOG/DEMO-QA kÃ³dok kapcsoljÃ¡k Ã¶ssze a fogadÃ³kat a helyi osztÃ¡lyokkal. A vendÃ©g kivÃ¡lasztÃ¡sa utÃ¡n a nyilatkozat, alÃ¡Ã­rÃ¡s Ã©s PDF kÃ¶vetkezik, kÃ¡rtyaszÃ¡m nÃ©lkÃ¼l. A cÃ©ges dokumentumszÃ¶vegek megmaradnak. A .demo mappa nem kerÃ¼l Gitbe.

## KonfigurÃ¡ciÃ³ Ã©s korÃ¡bbi belÃ©pÃ©si mÃ³d

| VÃ¡ltozÃ³ | JelentÃ©s |
| --- | --- |
| DEMO_MODE=true | Backend: fiktÃ­v SIS, kÃ¡rtya Ã©s e-mail nÃ©lkÃ¼l, API jogosultsÃ¡gvÃ©delemmel |
| VITE_DEMO_MODE=true | Frontend: demÃ³felÃ¼let |
| AUTH_MODE=keycloak | Backend: valÃ³di alÃ¡Ã­rt token; egyÃ©bkÃ©nt a rÃ©gi demÃ³munkamenet |
| VITE_AUTH_MODE=keycloak | Frontend: Keycloak; egyÃ©bkÃ©nt demÃ³ban a rÃ©gi fiÃ³kvÃ¡lasztÃ³ |
| DEMO_AUTH_MODE | Az indÃ­tÃ³ mindkÃ©t oldali auth mÃ³dot beÃ¡llÃ­tja; alapÃ©rtÃ©k keycloak, alternatÃ­va mock |
| DEMO_DATABASE_URL | SajÃ¡t loopback adatbÃ¡zis, kÃ¶telezÅ‘ _demo nÃ©vvÃ©gzÅ‘dÃ©ssel |
| DEMO_API_PORT | API port, alapbÃ³l 3000 |
| DEMO_DATA_DIR | AlternatÃ­v JSON-mintakÃ¶nyvtÃ¡r |

A rÃ©gi, jelszÃ³ nÃ©lkÃ¼li fiÃ³kvÃ¡lasztÃ³ tovÃ¡bbra is hasznÃ¡lhatÃ³:

~~~powershell
$env:DEMO_AUTH_MODE = 'mock'
npm run demo
~~~

VisszatÃ©rÃ©s: Ctrl+C, Remove-Item Env:DEMO_AUTH_MODE, majd npm run demo. A mock mÃ³d a korÃ¡bbi keycloak-*.json profil- Ã©s tokenmintÃ¡kat hasznÃ¡lja; ezek nem valÃ³di tokenek Ã©s nem realm exportok.

NormÃ¡l/cÃ©ges indÃ­tÃ¡snÃ¡l ne Ã¡llÃ­tsd be a demÃ³vÃ¡ltozÃ³kat; a megszokott DATABASE_URL, SYS_API_* Ã©s AUTH_*/VITE_AUTH_* Ã©rtÃ©kek maradnak Ã©rvÃ©nyben. Az indÃ­tÃ³ sajÃ¡t helyi cÃ­meket hasznÃ¡l, nem veszi Ã¡t a cÃ©ges adatbÃ¡zis- vagy Keycloak-cÃ­met. NormÃ¡l build: npm run build; demÃ³ frontend build: npm run build:demo -w web-app.

## EllenÅ‘rzÃ©s

KÃ©zzel: Admin belÃ©pÃ©s â†’ vendÃ©g regisztrÃ¡lÃ¡sa â†’ kijelentkezÃ©s â†’ Porta belÃ©pÃ©s â†’ vendÃ©g kivÃ¡lasztÃ¡sa â†’ nyilatkozat â†’ alÃ¡Ã­rÃ¡s/PDF â†’ kilÃ©ptetÃ©s. PortÃ¡val a /admin cÃ­mnek a /porta oldalra kell irÃ¡nyÃ­tania. EllenÅ‘rizd az oldalfrissÃ­tÃ©st Ã©s a kijelentkezÃ©s utÃ¡ni Ãºj belÃ©pÃ©st is.

Az npm run demo:test a teljes vendÃ©gfolyamatot, PDF-et Ã©s API-jogosultsÃ¡gokat ellenÅ‘rzi, Ã©s egy kitalÃ¡lt tesztlÃ¡togatÃ¡st hagy az adatbÃ¡zisban. Keycloak mÃ³dban a DEMO_ADMIN_TOKEN Ã©s DEMO_PORTA_TOKEN kÃ¶rnyezeti vÃ¡ltozÃ³kban friss, helyi bÃ¶ngÃ©szÅ‘s munkamenetbÅ‘l szÃ¡rmazÃ³ access token szÃ¼ksÃ©ges (ne mentsd Gitbe). Mock mÃ³dban DEMO_AUTH_MODE=mock mellett automatikusan belÃ©p Ã©s kijelentkezik. MÃ¡s API-porthoz DEMO_API_URL hasznÃ¡lhatÃ³.

Backendtesztek:

~~~powershell
node --experimental-vm-modules apps/api/node_modules/jest/bin/jest.js --config apps/api/package.json --runInBand
~~~

A tesztek helyi JWKS szerverrel Ã©s valÃ³ban alÃ¡Ã­rt teszttokenekkel ellenÅ‘rzik a jogosultsÃ¡gokat, a lejÃ¡rt/hamis tokenek elutasÃ­tÃ¡sÃ¡t Ã©s a mock belÃ©pÃ©s tiltÃ¡sÃ¡t Keycloak mÃ³dban.

A kontÃ©nerbeÃ¡llÃ­tÃ¡s alapja a [Keycloak hivatalos Docker ÃºtmutatÃ³ja](https://www.keycloak.org/getting-started/getting-started-docker) Ã©s [realm import dokumentÃ¡ciÃ³ja](https://www.keycloak.org/server/importExport).

### HiÃ¡nyzÃ³ nÃ©v vagy 401 a Keycloak-belÃ©pÃ©s utÃ¡n

A kliens Default client scopes listÃ¡jÃ¡ban a basic scope is szÃ¼ksÃ©ges: ez biztosÃ­tja tÃ¶bbek kÃ¶zÃ¶tt a sub mezÅ‘t, amelyet az API kÃ¶telezÅ‘en ellenÅ‘riz. A javÃ­tott realm import mÃ¡r tartalmazza. KorÃ¡bban importÃ¡lt realm esetÃ©n a Keycloak kezelÅ‘felÃ¼letÃ©n: guestregister-demo realm â†’ Clients â†’ guestregister-demo â†’ Client scopes â†’ Add client scope â†’ basic â†’ Default. EzutÃ¡n frissÃ­tsd az alkalmazÃ¡st, hogy Ãºj tokent kapjon. A helyi demÃ³ a nevet Ã©s szerepkÃ¶rÃ¶ket a tokenbÅ‘l olvassa, nem igÃ©nyel hozzÃ¡fÃ©rÃ©st a Keycloak Account API-hoz.

