import path from 'node:path';
import express from 'express';
import { env } from './config/env.ts';
import { createApp, errorHandler } from './app.ts';
import { closeDatabase } from './db/client.ts';
import { appliedMigrations, migrateUp, readMigrations } from './db/migrate.ts';
import { log } from './http/logger.ts';
import { startWorker } from './jobs/worker.ts';
import { closeAllStreams } from './services/notificationHub.ts';

if (env.isDeployed) {
  // Deployed databases are changed only by the explicit migration step.
  const done = new Set((await appliedMigrations()).map((m) => m.version));
  const missing = readMigrations().filter((m) => !done.has(m.version));
  if (missing.length) {
    console.error(`Database is not up to date. Run "npm run db:migrate" first. Missing: ${missing.map((m) => m.name).join(', ')}`);
    process.exit(1);
  }
} else {
  const ran = await migrateUp();
  if (ran.length) console.log(`Database prepared: ${ran.join(', ')}`);
}

const { app } = createApp();
if (env.isDeployed) {
  const dist = path.resolve('dist');
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } }));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(`Drevo is running on http://localhost:${env.PORT} (${env.APP_ENV}, payments: ${env.PAYMENT_MODE})`);
});
server.requestTimeout = 60_000;
const stopWorker = env.RUN_WORKER ? startWorker() : async () => {};

let stopping = false;
async function stop(signal: string) {
  if (stopping) return;
  stopping = true;
  log('info', 'stopping', { signal });
  const force = setTimeout(() => process.exit(1), 15_000);
  force.unref();
  closeAllStreams();
  await new Promise((r) => server.close(r));
  await stopWorker();
  await closeDatabase();
  process.exit(0);
}
process.on('SIGTERM', () => void stop('SIGTERM'));
process.on('SIGINT', () => void stop('SIGINT'));
process.on('unhandledRejection', (err: any) => log('error', 'unhandled_rejection', { message: err?.message, stack: err?.stack }));
