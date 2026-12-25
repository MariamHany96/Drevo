import { closeDatabase } from '../db/client.ts';
import { appliedMigrations, migrateDown, migrateUp, readMigrations } from '../db/migrate.ts';

const command = process.argv[2] ?? 'up';
try {
  if (command === 'up') {
    const ran = await migrateUp();
    console.log(ran.length ? `Applied: ${ran.join(', ')}` : 'Database is already up to date.');
  } else if (command === 'down') {
    const name = await migrateDown(process.argv.includes('--allow-data-loss'));
    console.log(name ? `Reverted: ${name}` : 'Nothing to revert.');
  } else if (command === 'status') {
    const done = new Set((await appliedMigrations()).map((r) => r.version));
    for (const m of readMigrations()) console.log(`${done.has(m.version) ? 'applied' : 'pending'}  ${m.name}`);
  } else throw new Error(`Unknown command "${command}". Use up, down or status.`);
} catch (err: any) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
