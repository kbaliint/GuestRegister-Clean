# Sys API

Import `SysApiModule` in the module that needs the client, then inject
`SysApiService` into its service constructor.

Configure these environment variables:

```dotenv
SYS_API_URL=https://your-sys-api.example
SYS_API_USERNAME=your-user
SYS_API_PASSWORD=your-password
SYS_API_VID=your-vid
```

```ts
constructor(private readonly sysApi: SysApiService) {}

async getItems() {
  return this.sysApi.get('/items', { params: { page: 1 } });
}

async createItem() {
  return this.sysApi.request('/items', {
    method: 'POST',
    data: { name: 'Example' },
  });
}
```

Every call first posts `UserName`, `Password`, and `VID` to `/login` and
uses the returned string in the `apikey` header. Keys are never cached.
The client returns response data; login or request failures throw a sanitized
502 error. Endpoints must be relative to `SYS_API_URL`; redirects are disabled.
Both calls have a 30-second timeout. HTTPS certificate verification is disabled
for this client to match the provided login implementation.

## HTTP endpoints

- `GET /sysapi/persons` calls the upstream `/persons` endpoint.
- `GET /sysapi/departments` calls the upstream `/departments` endpoint.

Both routes return the upstream response data and authenticate before each call.

## Card number lookup

`await sysApi.getCardIdByNumber(cardNumber)` fetches `/credentials` with GET
and returns the first matching `CredentialList` entry's `ID` by numeric `Number`.
Returns `undefined` when no card matches. API errors remain errors rather than
being treated as missing cards. The existing login flow is used for each call.
For a four-digit UI string, use `Number(cardNumber)` (e.g. `"0001"` becomes `1`)
after validating the input; keep the original string for display and storage.

## SIS visitor lifecycle

Signing a guest registration creates the visitor using `POST /visitors` after
resolving the numeric card via `/credentials`. The upstream response is expected
to be a **JSON number** or an object with a numeric **ID** field (visitor ID), stored as `GuestVisit.sysApiID` in
`guest_visits.sis_api_id`. Apply `AddSisVisitorIntegration1789700000000` on each
installation before deploying the code. The migration also adds `host_person_id`
and `sis_sync_state`.

The full name is split at its first space: the first part goes to `FirstName`
and the entire remainder to `LastName`, following the supplied SIS contract.
`ValidFrom` is the current instant, `ValidTo` is planned departure plus 24 hours.
Missing or expired departure prevents the external POST. Only visit purpose `Külső partner munkavégzés` selects entitlement 1380; all others, including `Szerviz`, select 1200. The legacy `isExternalMaintenance` database field is retained but no longer controls SIS entitlement or appears in the form.
The registration UI now stores the host's SIS ID. Older visits use a unique exact
host-name match from `/persons`; missing or ambiguous names are rejected.

Manual and automatic checkout call `DELETE /visitors` with `{ "ID": sysApiID }`
before setting the local checkout timestamp. Historical guests without a SIS ID
can still be checked out locally. Signature and manual checkout endpoints require
a porta/admin/superadmin bearer token.

A durable conditional claim (`creating` / `deleting`) prevents concurrent duplicate
requests. A successful result becomes `created` / `deleted`; the ID is retained.
If the API call or subsequent database update fails, the pending state is kept
because the remote outcome may be unknown. It blocks automatic retries; an
operator must reconcile the actual SIS visitor and its ID before retrying.
Do not simply clear a pending state: that could create a second SIS visitor.
A confirmed saved creation/deletion is reused if local completion is retried.

Editing a visitor already checked in still changes local data only; this contract
provides no SIS update endpoint. Such edits are not sent as an extra POST.

### Nem kiadható kártya

A SIS HTTP 400, ErrorCode 5 és `Credential is valid, can't be issued.` válasza azt jelzi, hogy a kártya már érvényes, és nem adható ki újra. Ezt érthető magyar hibaüzenet jelzi. Ennél az egyértelmű elutasításnál a helyi létrehozási foglalás felszabadul, így kiadható vendégkártyával újra lehet próbálni. A kártya SIS-beli állapotát az alkalmazás nem módosítja. Más, bizonytalan hibánál továbbra is ellenőrzés szükséges az ismétlés előtt.

A HTTP 400, ErrorCode 5 és `HostPersonID is person but does not have a host category.` válasz fogadói jogosultság hiányát jelzi. Ennél a biztos elutasításnál is felszabadul a helyi foglalás, és a felület a fogadó személy javítását kéri.

A HTTP 400, ErrorCode 5 és `The type of entitlement is not a guest type!` válasz a beállított EntitlementID típusának hibáját jelzi. A foglalás felszabadul; a jogosultság SIS-beli beállítását ellenőrizni kell. Az alkalmazás nem cseréli más jogosultságra automatikusan.

A HTTP 400, ErrorCode 5 és `The stock of the credential is not of guest type.` válasz azt jelzi, hogy a kártya készlete nem vendég típusú. Ennél az explicit elutasításnál felszabadul a helyi foglalás. A nem aktív kártyaállapot önmagában nem igazolja a vendégként kiadhatóságot; a megfelelő készletet a SIS kezelőjével kell ellenőrizni.
