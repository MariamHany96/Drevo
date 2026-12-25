/** Starts the real server process on a spare port with a temporary database and checks that it answers. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const port = 39_000 + Math.floor(Math.random() * 900);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drevo-smoke-'));
const child = spawn(process.execPath, ['server/index.ts'], {
  env: { ...process.env, NODE_ENV: 'development', APP_ENV: 'development', PAYMENT_MODE: 'mock', DATABASE_URL: '', PGLITE_DIR: path.join(dir, 'pg'), PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '', failure = '';
child.stdout.on('data', (d) => (output += d));
child.stderr.on('data', (d) => (output += d));
const url = `http://127.0.0.1:${port}`;
const check = async (p: string, status: number) => {
  const r = await fetch(url + p);
  if (r.status !== status) throw new Error(`${p} answered ${r.status}, expected ${status}`);
};
try {
  const end = Date.now() + 60_000;
  while (!(await fetch(`${url}/api/health/ready`).then((r) => r.ok, () => false))) {
    if (child.exitCode !== null || Date.now() > end) throw new Error('The server did not start.');
    await new Promise((r) => setTimeout(r, 300));
  }
  await check('/', 200);
  await check('/api/packages', 200);
  await check('/api/admin/finance', 401);
  await check('/api/does-not-exist', 404);
  console.log('Smoke check passed.');
} catch (err: any) {
  failure = err.message;
}
const closed = new Promise((r) => (child.exitCode !== null ? r(0) : child.once('exit', r)));
child.kill('SIGTERM');
await closed;
fs.rmSync(dir, { recursive: true, force: true });
if (failure) { console.error(`Smoke check failed: ${failure}\n${output.slice(-3000)}`); process.exit(1); }
