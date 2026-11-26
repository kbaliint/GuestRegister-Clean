import assert from 'node:assert/strict';
import { jsPDF } from 'jspdf';

const base = process.env.DEMO_API_URL || 'http://127.0.0.1:3000';
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'Only a local demo can be tested.');
let accessToken;
async function call(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}), ...options.headers },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(path + ': ' + response.status + ' ' + await response.text());
  return response.headers.get('content-type')?.includes('application/json') ? response.json() : Buffer.from(await response.arrayBuffer());
}
const json = (method, value) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
const keycloak = process.env.DEMO_AUTH_MODE !== 'mock';
if (keycloak) assert.ok(process.env.DEMO_ADMIN_TOKEN && process.env.DEMO_PORTA_TOKEN, 'Keycloak test requires DEMO_ADMIN_TOKEN and DEMO_PORTA_TOKEN from local signed-in browser sessions. For mock mode set DEMO_AUTH_MODE=mock.');
const session = keycloak ? { user: { username: 'demo.admin' }, accessToken: process.env.DEMO_ADMIN_TOKEN } : await call('/demo/session', json('POST', { role: 'admin' }));
assert.equal(session.user.username, 'demo.admin');
accessToken = session.accessToken;
const [{ DepartmentList }, { PersonList }, localDepartments, purposes, points] = await Promise.all([
  call('/sysapi/departments'), call('/sysapi/persons'), call('/host-departments'), call('/visit-purposes'), call('/declaration-points'),
]);
const person = PersonList[0];
const externalDepartment = DepartmentList.find(d => d.ID === person.DepID);
const department = localDepartments.find(d => d.organizationCode === externalDepartment.Code);
assert.ok(department, 'Demo SIS department maps to a local host department');
assert.ok(purposes.length);
assert.ok(Array.isArray(points), 'Declaration list may be empty: privacy acceptance is separate');
for (const path of ['/email-list', '/email-list/weekly-report/preview']) {
  const response = await fetch(base + path, { headers: { Authorization: 'Bearer ' + accessToken } });
  assert.equal(response.status, 404, 'Email functionality must not be mounted in demo mode');
}
const created = await call('/guest-visits/bulk', json('POST', {
  names: ['Demo Smoke Elek'], phoneNumber: person.Phone, companyName: 'Fictional Demo Company',
  arrivalAt: new Date().toISOString(), departureAt: new Date(Date.now() + 3600000).toISOString(),
  hostPersonId: person.ID, hostPersonName: person.Name, hostDepartmentId: department.id,
  visitPurposeId: purposes[0].id, requiresWorkwear: false, requiresParking: false,
  requiresPlantAccess: false, requiresVisitorCorridor: false,
}));
const guest = created.guestVisits[0];
assert.equal(guest.phoneNumber, '');
await call('/guest-visits/' + guest.id + '/declarations', json('POST', {
  declarationPointIds: points.map(p => p.id), privacyNoticeAccepted: true,
}));
const completed = await call('/guest-visits/' + guest.id + '/signature', json('PATCH', {
  signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==',
}));
assert.equal(completed.registrationStatus, 'COMPLETED');
assert.equal(completed.sysApiID, null);
assert.equal(completed.cardNumber, null);
const unauthorized = await fetch(base + '/guest-visits/' + guest.id + '/pdf-data');
assert.equal(unauthorized.status, 401);
await call('/guest-visits/' + guest.id + '/present', json('PATCH', { firstName: 'Demo' }));
await call('/guest-visits/' + guest.id + '/pdf-data');
const pdf = new jsPDF();
pdf.text('Fictional GuestRegister demo smoke test', 15, 20);
const bytes = Buffer.from(pdf.output('arraybuffer'));
const stored = await call('/guest-visits/' + guest.id + '/pdf', { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: bytes });
assert.deepEqual(stored, bytes);
assert.deepEqual(await call('/guest-visits/' + guest.id + '/pdf'), bytes);
assert.ok((await call('/guest-visits/' + guest.id + '/pdf-info')).savedAt);
const departed = await call('/guest-visits/' + guest.id + '/check-out', { method: 'PATCH' });
assert.ok(departed.checkedOutAt);
assert.equal(departed.sisSyncState, null);
const porta = keycloak ? { accessToken: process.env.DEMO_PORTA_TOKEN } : await call('/demo/session', json('POST', { role: 'porta' }));
const adminToken = accessToken;
accessToken = porta.accessToken;
await call('/guest-visits');
await call('/host-departments');
const forbidden = await fetch(base + '/declaration-points/admin', { headers: { Authorization: 'Bearer ' + accessToken } });
assert.equal(forbidden.status, 403);
if (!keycloak) {
await call('/demo/session', { method: 'DELETE' });
assert.equal((await fetch(base + '/demo/session', { headers: { Authorization: 'Bearer ' + accessToken } })).status, 401);
accessToken = adminToken;
await call('/demo/session');
await call('/demo/session', { method: 'DELETE' });
}
console.log('PASS: fixture mapping, auth, registration, declarations, card-free signature/editing, PDF archive/download, checkout and disabled email endpoints.');
console.log('Completed fictional test visit retained in the demo database: ' + guest.id);
