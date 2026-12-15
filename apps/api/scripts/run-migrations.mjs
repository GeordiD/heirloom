import { runMigrations } from '../src/testing/migrations.ts';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('ERROR: DATABASE_URL environment variable is not set');
  process.exit(1);
}

await runMigrations(connectionString);
console.log('Migrations applied successfully');
