/**
 * PXTDARVENA Dual-Mode Database Abstraction Engine
 *
 * - Production / Serverless: Connects to persistent Turso/libSQL via @libsql/client
 *   when TURSO_DATABASE_URL is configured (or fails closed on Vercel without it).
 * - Local Development & Tests: Uses SQLite 3 (better-sqlite3) at DB_PATH or
 *   server/data/xelavo.db wrapped in the identical async interface so existing
 *   local data is preserved without alteration.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { sanitizeErrorMessage } = require('./utils/sanitizeError');
const { validateTursoUrl, validateTursoAuthToken } = require('./utils/envValidator');

let Database = null;
let createLibsqlClient = null;

function isVercelEnvironment() {
  return process.env.VERCEL === '1' || process.env.VERCEL === 'true' || Boolean(process.env.VERCEL_ENV);
}

function normalizeValue(val) {
  if (typeof val === 'bigint') {
    if (val <= BigInt(Number.MAX_SAFE_INTEGER) && val >= BigInt(Number.MIN_SAFE_INTEGER)) {
      return Number(val);
    }
    return val.toString();
  }
  return val;
}

function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const key of Object.keys(row)) {
    out[key] = normalizeValue(row[key]);
  }
  return out;
}

function createSqliteAdapter(dbPath) {
  if (!Database) Database = require('better-sqlite3');
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('synchronous = NORMAL');

  let txQueue = Promise.resolve();

  const isEphemeralPath =
    dbPath.startsWith('/tmp') ||
    path.resolve(dbPath).startsWith(path.resolve(os.tmpdir()));

  const adapter = {
    mode: 'sqlite',
    engineLabel: 'SQLite 3 (better-sqlite3)',
    persistent: !isEphemeralPath,
    rawSqlite: sqlite,

    async get(sql, ...params) {
      const row = sqlite.prepare(sql).get(...params);
      return row ? normalizeRow(row) : undefined;
    },

    async all(sql, ...params) {
      const rows = sqlite.prepare(sql).all(...params);
      return rows.map(normalizeRow);
    },

    async run(sql, ...params) {
      const info = sqlite.prepare(sql).run(...params);
      return {
        changes: normalizeValue(info.changes),
        lastInsertRowid: normalizeValue(info.lastInsertRowid)
      };
    },

    async exec(sql) {
      sqlite.exec(sql);
    },

    async runInTransaction(callback) {
      const runTx = async () => {
        sqlite.exec('BEGIN IMMEDIATE');
        try {
          const result = await callback(adapter);
          sqlite.exec('COMMIT');
          return result;
        } catch (err) {
          try { sqlite.exec('ROLLBACK'); } catch (rbErr) {}
          throw err;
        }
      };

      const next = txQueue.then(runTx, runTx);
      txQueue = next.catch(() => {});
      return next;
    },

    async close() {
      sqlite.close();
    }
  };

  return adapter;
}

function createLibsqlAdapter(url, authToken) {
  if (!createLibsqlClient) {
    ({ createClient: createLibsqlClient } = require('@libsql/client'));
  }

  const client = createLibsqlClient({
    url,
    authToken: authToken || undefined
  });

  let fkEnforced = false;
  async function ensureForeignKeys() {
    if (fkEnforced) return;
    try {
      await client.execute('PRAGMA foreign_keys = ON');
    } catch (e) {}
    fkEnforced = true;
  }

  function wrapExecutor(execTarget) {
    return {
      mode: 'turso',
      engineLabel: url.startsWith('file:') ? 'libSQL (Local File)' : 'Turso / libSQL Serverless',
      persistent: true,
      rawClient: client,

      async get(sql, ...params) {
        const res = await execTarget.execute({ sql, args: params });
        return res.rows && res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
      },

      async all(sql, ...params) {
        const res = await execTarget.execute({ sql, args: params });
        return (res.rows || []).map(normalizeRow);
      },

      async run(sql, ...params) {
        if (execTarget === client) await ensureForeignKeys();
        const res = await execTarget.execute({ sql, args: params });
        return {
          changes: normalizeValue(res.rowsAffected ?? 0),
          lastInsertRowid: res.lastInsertRowid !== undefined ? normalizeValue(res.lastInsertRowid) : null
        };
      },

      async exec(sql) {
        if (execTarget === client) await ensureForeignKeys();
        await execTarget.executeMultiple(sql);
      }
    };
  }

  const rootExecutor = wrapExecutor(client);

  return {
    ...rootExecutor,

    async runInTransaction(callback) {
      await ensureForeignKeys();
      const tx = await client.transaction('write');
      try {
        const txAdapter = {
          ...wrapExecutor(tx),
          async exec(sql) {
            // Split standalone statements cleanly when executed inside a libSQL transaction
            const statements = String(sql)
              .split(/;\s*(?:\r?\n|$)/)
              .map(s => s.trim())
              .filter(s => s.split(/\r?\n/).some(line => {
                const t = line.trim();
                return t.length > 0 && !t.startsWith('--');
              }));
            for (const stmt of statements) {
              await tx.execute(stmt);
            }
          }
        };
        const result = await callback(txAdapter);
        await tx.commit();
        return result;
      } catch (err) {
        try { await tx.rollback(); } catch (rbErr) {}
        throw err;
      } finally {
        try { tx.close(); } catch (closeErr) {}
      }
    },

    async close() {
      client.close();
    }
  };
}

function createUnconfiguredAdapter(reason) {
  const errFn = async () => {
    const err = new Error(reason);
    err.code = 'DATABASE_UNCONFIGURED';
    err.statusCode = 503;
    throw err;
  };
  return {
    mode: 'unconfigured',
    engineLabel: 'Unconfigured (Persistent Database Required)',
    persistent: false,
    get: errFn,
    all: errFn,
    run: errFn,
    exec: errFn,
    runInTransaction: errFn,
    async close() {}
  };
}

function initAdapter() {
  const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
  const tursoAuthToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
  const isPreviewEphemeral =
    isVercelEnvironment() &&
    process.env.VERCEL_ENV !== 'production' &&
    process.env.ALLOW_EPHEMERAL_SQLITE === 'true';

  // Isolated ephemeral Preview mode: strictly bind to os.tmpdir() and never connect to Turso
  if (isPreviewEphemeral) {
    const requestedPath = (process.env.DB_PATH || '').trim();
    const tmpRoot = path.resolve(os.tmpdir());
    const validTmpRequested = requestedPath && path.resolve(requestedPath).startsWith(tmpRoot);
    const ephemeralDbPath = validTmpRequested
      ? path.resolve(requestedPath)
      : path.join(os.tmpdir(), 'xelavo-preview-ephemeral.db');
    return createSqliteAdapter(ephemeralDbPath);
  }

  if (tursoUrl) {
    const urlValidation = validateTursoUrl(tursoUrl);
    if (!urlValidation.valid) {
      console.error(`[PXTDARVENA DB Config Error] ${urlValidation.reason}`);
      return createUnconfiguredAdapter('Persistent database service is not configured.');
    }
    const tokenValidation = validateTursoAuthToken(tursoAuthToken, Boolean(urlValidation.isLocalFile));
    if (!tokenValidation.valid) {
      console.error(`[PXTDARVENA DB Config Error] ${tokenValidation.reason}`);
      return createUnconfiguredAdapter('Persistent database service is not configured.');
    }
    return createLibsqlAdapter(tursoUrl, tursoAuthToken);
  }

  if (isVercelEnvironment()) {
    console.error('[PXTDARVENA DB Config Error] Persistent database not configured on Vercel; ephemeral /tmp SQLite is disallowed in production.');
    return createUnconfiguredAdapter('Persistent database service is not configured.');
  }

  const dbPath = (process.env.DB_PATH || '').trim() || path.join(__dirname, 'data', 'xelavo.db');
  return createSqliteAdapter(dbPath);
}

const adapter = initAdapter();
const { runMigrations } = require('./migrate');

let readyPromise = null;

async function ensureReady() {
  if (adapter.mode === 'unconfigured') {
    const err = new Error('Persistent database service is unavailable.');
    err.code = 'DATABASE_UNCONFIGURED';
    err.statusCode = 503;
    throw err;
  }
  if (!readyPromise) {
    readyPromise = runMigrations(adapter).catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

// Kick off local migrations immediately at module load for non-serverless local dev parity
if (adapter.mode === 'sqlite') {
  ensureReady().catch((err) => {
    console.error('[PXTDARVENA DB Migration Error]', sanitizeErrorMessage(err));
  });
}

async function checkHealth() {
  let initialized = false;
  try {
    await ensureReady();
    initialized = true;
    const ping = await adapter.get('SELECT 1 as alive');
    const isConnected = Boolean(ping && ping.alive === 1);
    if (!isConnected) {
      return {
        connected: false,
        initialized,
        mode: adapter.mode,
        provider: adapter.engineLabel,
        engine: adapter.engineLabel,
        persistent: adapter.persistent,
        errorCode: 'DATABASE_PING_FAILED',
        status: 'UNHEALTHY'
      };
    }

    const tableRows = await adapter.all(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );
    const tables = tableRows.map(t => t.name);
    const migRow = await adapter.get('SELECT count(*) as count FROM _migrations');
    const migrationCount = migRow ? migRow.count : 0;

    let journalMode = 'turso-managed';
    let foreignKeysEnabled = true;
    if (adapter.mode === 'sqlite' && adapter.rawSqlite) {
      journalMode = adapter.rawSqlite.pragma('journal_mode', { simple: true });
      foreignKeysEnabled = adapter.rawSqlite.pragma('foreign_keys', { simple: true }) === 1;
    }

    return {
      connected: true,
      initialized: true,
      mode: adapter.mode,
      provider: adapter.engineLabel,
      engine: adapter.engineLabel,
      persistent: adapter.persistent,
      journalMode,
      foreignKeysEnabled,
      totalMigrations: migrationCount,
      tables,
      status: 'HEALTHY'
    };
  } catch (err) {
    console.error('[PXTDARVENA DB Health Error]', sanitizeErrorMessage(err));
    const errorCode = adapter.mode === 'unconfigured'
      ? 'DATABASE_UNCONFIGURED'
      : (initialized ? 'DATABASE_CONNECTION_FAILED' : 'DATABASE_INITIALIZATION_FAILED');
    return {
      connected: false,
      initialized,
      mode: adapter.mode,
      provider: adapter.engineLabel,
      engine: adapter.engineLabel,
      persistent: adapter.persistent,
      errorCode,
      status: 'UNHEALTHY'
    };
  }
}

const db = {
  get mode() { return adapter.mode; },
  get engineLabel() { return adapter.engineLabel; },
  get persistent() { return adapter.persistent; },
  get rawSqlite() { return adapter.rawSqlite; },
  get rawClient() { return adapter.rawClient; },
  get: (...args) => adapter.get(...args),
  all: (...args) => adapter.all(...args),
  run: (...args) => adapter.run(...args),
  exec: (...args) => adapter.exec(...args),
  runInTransaction: (...args) => adapter.runInTransaction(...args),
  ensureReady,
  checkHealth,
  close: () => adapter.close(),
  // Helper for tests to create isolated adapter instances cleanly
  _createLibsqlAdapter: createLibsqlAdapter,
  _createSqliteAdapter: createSqliteAdapter
};

module.exports = db;
