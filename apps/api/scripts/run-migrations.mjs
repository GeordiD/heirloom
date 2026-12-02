import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('ERROR: DATABASE_URL environment variable is not set');
  process.exit(1);
}

const pool = new Pool({ connectionString });
const db = drizzle(pool);

try {
  const migrationsFolder = fileURLToPath(new URL('../src/server/db/migrations', import.meta.url));
  await migrate(db, { migrationsFolder });
  console.log('Migrations applied successfully');
} finally {
  await pool.end();
}
