# Signed PDF archive

The gatehouse PDF step uploads the generated signed PDF before enabling download or starting another registration. The server stores the first PDF for each visit as bytes in `guest_visit_pdfs`, with a SHA-256 digest, timestamp and authenticated Keycloak subject. Retried or concurrent uploads cannot overwrite it. An upload returns only the current operator's archived document; another operator must ask an admin to download an existing archive.

Admin → Details → Accepted declarations shows the archive's timestamp and download button. A missing historical PDF is reported explicitly; old PDFs are not reconstructed from today's declaration text. Closing the browser before the PDF step has saved successfully can leave a completed visit without an archive; the admin view exposes that state.

## Configuration

Set API environment variables using the same realm and client as the existing frontend:

- `AUTH_ISSUER`: `<VITE_AUTH_URL>/realms/<VITE_AUTH_REALM>` (no trailing slash).
- `AUTH_CLIENT`: the value of `VITE_AUTH_CLIENT`.
- `AUTH_AUDIENCE` (optional): an additional required audience when configured in Keycloak.

The API verifies RS256 signatures through the realm's JWKS endpoint, issuer, expiry, required subject/issued-at claims, `typ=Bearer`, and `azp=AUTH_CLIENT`. Only roles under `resource_access[AUTH_CLIENT]` are accepted. Missing configuration fails closed. No client secret is needed. Production issuer/JWKS must use HTTPS with a trusted certificate.

The frontend refreshes its token before PDF requests. Bearer tokens are sent in the Authorization header, never in URLs.

- `PUT /guest-visits/:id/pdf`: porta/admin/superadmin; signed, completed visits only; `application/pdf`, maximum 10 MB. Returns the operator's saved file for preview.
- `GET /guest-visits/:id/pdf` and `/pdf-info`: admin/superadmin only.
- Existing `GET /guest-visits/:id/pdf-data`: porta/admin/superadmin.

All new routes have a controller-level guard; download and metadata methods explicitly require admin roles. Download responses use `private, no-store` and attachment disposition. Other existing application APIs retain their prior access controls.

## Database and verification

Apply migration `AddGuestVisitPdfs1789000000000` before using the archive. Inspect pending migrations before running the project's normal migration command so unrelated pending work is not applied accidentally. Restart the API after setting environment variables.

Run `NODE_OPTIONS=--experimental-vm-modules npm test -- --runInBand guest-pdfs` from `apps/api`. The authorization tests use real signed tokens and a local JWKS server, with no production credentials.

References: [Keycloak certificate endpoint](https://www.keycloak.org/securing-apps/oidc-layers), [jose token verification](https://github.com/panva/jose).
