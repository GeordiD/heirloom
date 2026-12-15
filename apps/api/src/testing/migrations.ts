import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

// Keep this file free of `#src` imports and non-erasable syntax: scripts/run-migrations.mjs
// loads it with plain Node.
const migrationsFolder = fileURLToPath(new URL('../db/migrations', import.meta.url));

export async function runMigrations(databaseUrl: string): Promise<void> {
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
  } finally {
    await pool.end();
  }
}
