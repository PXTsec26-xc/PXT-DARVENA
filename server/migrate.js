/**
 * PXTDARVENA Database Migration Runner
 * Executes idempotent, version-controlled SQL migrations in sequence
 * against either local SQLite (better-sqlite3) or Turso/libSQL (@libsql/client).
 */

const fs = require('fs');
const path = require('path');
const { sanitizeErrorMessage } = require('./utils/sanitizeError');

async function runMigrations(dbAdapter = null) {
  const db = dbAdapter || require('./db');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  if (!fs.existsSync(migrationsDir)) {
    return { applied: [], totalApplied: 0, allFiles: [] };
  }

  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  const appliedList = [];

  for (const file of files) {
    const isApplied = await db.get('SELECT name FROM _migrations WHERE name = ?', file);
    if (!isApplied) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await db.runInTransaction(async (tx) => {
        await tx.exec(sql);
        await tx.run('INSERT INTO _migrations (name) VALUES (?)', file);
      });
      appliedList.push(file);
    }
  }

  const countRow = await db.get('SELECT count(*) as count FROM _migrations');
  const totalApplied = countRow ? countRow.count : 0;

  return {
    applied: appliedList,
    totalApplied,
    allFiles: files
  };
}

if (require.main === module) {
  (async () => {
    try {
      const db = require('./db');
      const result = await runMigrations(db);
      console.log('[PXTDARVENA Database Migrations]');
      if (result.applied.length > 0) {
        console.log(`Successfully applied ${result.applied.length} migration(s):`, result.applied.join(', '));
      } else {
        console.log(`Database schema is already up to date (${result.totalApplied} total migrations applied).`);
      }
      await db.close();
      process.exit(0);
    } catch (err) {
      console.error('Migration failed:', sanitizeErrorMessage(err));
      process.exit(1);
    }
  })();
}

module.exports = { runMigrations };
