import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pg from 'pg';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const localDir = join(root, '.demo');
const databaseUrl = process.env.DEMO_DATABASE_URL || 'postgresql://guestregister_demo:guestregister_demo@127.0.0.1:55432/guestregister_demo';
const dbUrl = new URL(databaseUrl);
if (!['localhost', '127.0.0.1', '[::1]'].includes(dbUrl.hostname) || !dbUrl.pathname.endsWith('_demo')) {
  throw new Error('Demo requires a loopback database whose name ends in _demo. Use DEMO_DATABASE_URL.');
}
const authMode = process.env.DEMO_AUTH_MODE || 'keycloak';
if (!['keycloak', 'mock'].includes(authMode)) throw new Error('DEMO_AUTH_MODE must be keycloak or mock');
const env = { ...process.env, DEMO_MODE: 'true', AUTH_MODE: authMode, AUTH_ISSUER: 'http://127.0.0.1:8080/realms/guestregister-demo', AUTH_CLIENT: 'guestregister-demo', AUTH_AUDIENCE: 'guestregister-demo', DATABASE_URL: databaseUrl, WEEKLY_REPORT_ENABLED: 'false', PORT: process.env.DEMO_API_PORT || '3000' };
const apiDir = join(root, 'apps/api');
const webDir = join(root, 'apps/web-app');
const apiUrl = 'http://127.0.0.1:' + env.PORT;
const webEnv = { ...env, VITE_DEMO_MODE: 'true', VITE_AUTH_MODE: authMode, VITE_AUTH_URL: 'http://127.0.0.1:8080', VITE_AUTH_REALM: 'guestregister-demo', VITE_AUTH_CLIENT: 'guestregister-demo', VITE_API_URL: apiUrl };
const node = process.execPath;
const apiRequire = createRequire(join(apiDir, 'package.json'));
const webRequire = createRequire(join(webDir, 'package.json'));
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit', windowsHide: true, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ' exited with ' + result.status);
}
function pgBinary(name) {
  const bin = process.env.PG_BIN || (process.platform === 'win32' ? 'C:/Program Files/PostgreSQL/18/bin' : '');
  return bin ? join(bin, name + (process.platform === 'win32' ? '.exe' : '')) : name;
}
const cluster = join(localDir, 'postgres');
async function database(action) {
  if (process.env.DEMO_DATABASE_URL) throw new Error('Native database commands use the default local cluster. Manage a custom DEMO_DATABASE_URL separately.');
  mkdirSync(localDir, { recursive: true });
  if (action === 'db-stop') {
    run(pgBinary('pg_ctl'), ['-D', cluster, '-m', 'fast', '-w', 'stop']);
    return;
  }
  if (!existsSync(join(cluster, 'PG_VERSION'))) {
    const pwfile = join(localDir, 'init-password');
    writeFileSync(pwfile, 'guestregister_demo');
    try {
      run(pgBinary('initdb'), ['-D', cluster, '-U', 'guestregister_demo', '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C', '--pwfile=' + pwfile]);
    } finally { unlinkSync(pwfile); }
  }
  const status = spawnSync(pgBinary('pg_ctl'), ['-D', cluster, 'status'], { windowsHide: true, stdio: 'ignore' });
  if (status.status !== 0) run(pgBinary('pg_ctl'), ['-D', cluster, '-l', join(localDir, 'postgres.log'), '-o', '-h 127.0.0.1 -p 55432', '-w', 'start']);
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: adminUrl.toString() });
  await client.connect();
  try {
    if (!(await client.query("SELECT 1 FROM pg_database WHERE datname = 'guestregister_demo'")).rowCount) await client.query('CREATE DATABASE guestregister_demo');
  } finally { await client.end(); }
  console.log('Demo PostgreSQL ready on 127.0.0.1:55432.');
}
async function setup() {
  run(node, ['-r', 'ts-node/register', '-r', 'tsconfig-paths/register', join(root, 'node_modules/typeorm/cli.js'), 'migration:run', '-d', 'src/database/data-source.ts'], { cwd: apiDir });
  const dataDir = process.env.DEMO_DATA_DIR || join(root, 'guestregister-demo-data');
  const { DepartmentList } = JSON.parse(readFileSync(join(dataDir, 'departments.json'), 'utf8'));
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('BEGIN');
    for (const department of DepartmentList) {
      await client.query('INSERT INTO host_departments (name_hu, name_en, organization_code) SELECT $1::varchar, $1::varchar, $2::varchar WHERE NOT EXISTS (SELECT 1 FROM host_departments WHERE organization_code = $2::varchar)', [department.Name, department.Code]);
      await client.query('UPDATE host_departments SET name_hu = $1::varchar, name_en = $1::varchar WHERE organization_code = $2::varchar', [department.Name, department.Code]);
    }
    // Retire only unchanged copies created by the old demo seed; preserve acceptance history and PDF originals.
    await client.query("UPDATE declaration_points AS copied SET is_active = false, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE copied.usage = 'DECLARATION' AND copied.section = 'GENERAL' AND copied.deleted_at IS NULL AND EXISTS (SELECT 1 FROM declaration_points AS original WHERE original.usage = 'PDF' AND original.section = 'VISITOR_DECLARATION' AND original.sort_order > 10 AND original.sort_order = copied.sort_order AND original.text_hu = copied.text_hu AND original.text_en = copied.text_en)");
    const { privacyNoticeHu } = await import(pathToFileURL(join(webDir, 'src/porta/content/privacy-notice.hu.ts')).href);
    const { privacyNoticeEn } = await import(pathToFileURL(join(webDir, 'src/porta/content/privacy-notice.en.ts')).href);
    await client.query('INSERT INTO privacy_notices (content_hu, content_en) SELECT $1::jsonb, $2::jsonb WHERE NOT EXISTS (SELECT 1 FROM privacy_notices)', [JSON.stringify(privacyNoticeHu), JSON.stringify(privacyNoticeEn)]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { await client.end(); }
  console.log('Demo migrations and fictional departments are ready.');
}
async function start() {
  if (authMode === 'keycloak') {
    run('docker', ['compose', '-f', 'compose.keycloak.yml', 'up', '-d']);
    let ready = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      try { ready = (await fetch(env.AUTH_ISSUER + '/.well-known/openid-configuration', { signal: AbortSignal.timeout(2000) })).ok; } catch {}
      if (ready) break;
      if (attempt % 10 === 0) console.log('Waiting for local Keycloak...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    if (!ready) throw new Error('Keycloak did not start. Check Docker Desktop and docker compose -f compose.keycloak.yml logs.');
  }
  const children = [];
  let stopping = false;
  const stop = (code = 0) => {
    if (stopping) return;
    stopping = true;
    for (const child of children) child.kill();
    process.exitCode = code;
  };
  const launch = (args, cwd, childEnv) => {
    const child = spawn(node, args, { cwd, env: childEnv, stdio: 'inherit', windowsHide: true });
    children.push(child);
    child.on('error', error => { console.error(error.message); stop(1); });
    child.on('exit', code => stop(code ?? 0));
  };
  // Execute the built backend directly so Ctrl+C also stops it on Windows.
  run(node, [apiRequire.resolve('@nestjs/cli/bin/nest.js'), 'build'], { cwd: apiDir });
  launch([join(apiDir, 'dist/main.js')], apiDir, env);
  launch([join(dirname(webRequire.resolve('vite/package.json')), 'bin/vite.js'), '--mode', 'demo', '--host', '127.0.0.1'], webDir, webEnv);
  process.on('SIGINT', () => stop());
  process.on('SIGTERM', () => stop());
  console.log('Demo: http://127.0.0.1:5173 | API: ' + apiUrl);
}
try {
  const action = process.argv[2] || 'start';
  if (action === 'db' || action === 'db-stop') await database(action);
  else if (action === 'setup') await setup();
  else if (action === 'start') await start();
  else throw new Error('Unknown demo command: ' + action);
} catch (error) { console.error(error.message); process.exitCode = 1; }
