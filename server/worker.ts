// Runs the background jobs on their own. Use it with RUN_WORKER=false on the web servers.
import { closeDatabase } from './db/client.ts';
import { startWorker } from './jobs/worker.ts';

const stop = startWorker();
const end = async () => { await stop(); await closeDatabase(); process.exit(0); };
process.on('SIGTERM', () => void end());
process.on('SIGINT', () => void end());
