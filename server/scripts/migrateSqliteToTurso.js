/**
 * PXTDARVENA Safe Idempotent SQLite -> Turso/libSQL Data Migration Utility
 *
 * Security, Isolation & Reliability Guarantees:
 * - --dry-run strictly read-only: opens source SQLite { readonly: true }, creates
 *   target adapter with { readOnly: true } (no .run/.exec/.runInTransaction methods),
 *   wraps target in createReadOnlyTargetProxy (blocking non-SELECT/PRAGMA SQL),
 *   and never imports server/db.js or server/migrate.js during dry-run.
 * - Live Schema Phase: executes idempotent migrations 001-004 before data load.
 * - Live Data Phase (atomic by default): transfers all eligible rows across all
 *   tables inside ONE write transaction alongside writing turso_migration_state
 *   in system_telemetry_meta; any failure rolls back the entire data transfer.
 *   Optional checkpointMode supports per-table checkpoint/INTERRUPTED recovery.
 * - Sanitized error reporting: all DB/CLI errors pass through sanitizeError.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { createClient: createLibsqlClient } = require('@libsql/client');
const { sanitizeError, sanitizeErrorMessage } = require('../utils/sanitizeError');
const { validateTursoUrl, validateTursoAuthToken } = require('../utils/envValidator');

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

/**
 * Isolated libSQL target client with zero module-load side effects (avoids importing server/db.js).
 * When readOnly === true, write methods are omitted completely at the transport wrapper level.
 */
function createStandaloneLibsqlAdapter(url, authToken, { readOnly = false } = {}) {
  const client = createLibsqlClient({ url, authToken: authToken || undefined });

  const base = {
    mode: 'turso',
    engineLabel: url.startsWith('file:') ? 'libSQL (Local File)' : 'Turso / libSQL Serverless',
    persistent: true,
    async get(sql, ...params) {
      const res = await client.execute({ sql, args: params });
      return res.rows && res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
    },
    async all(sql, ...params) {
      const res = await client.execute({ sql, args: params });
      return (res.rows || []).map(normalizeRow);
    },
    async close() {
      client.close();
    }
  };

  if (readOnly) {
    return base;
  }

  let fkEnforced = false;
  async function ensureForeignKeysOnConnection() {
    if (fkEnforced) return;
    try {
      await client.execute('PRAGMA foreign_keys = ON');
    } catch (e) {
      // Remote Turso enforces FKs server-side cleanly
    }
    fkEnforced = true;
  }

  return {
    ...base,
    async run(sql, ...params) {
      await ensureForeignKeysOnConnection();
      const res = await client.execute({ sql, args: params });
      return {
        changes: normalizeValue(res.rowsAffected ?? 0),
        lastInsertRowid: res.lastInsertRowid !== undefined ? normalizeValue(res.lastInsertRowid) : null
      };
    },
    async exec(sql) {
      await ensureForeignKeysOnConnection();
      await client.executeMultiple(sql);
    },
    async runInTransaction(callback) {
      await ensureForeignKeysOnConnection();
      const tx = await client.transaction('write');
      try {
        const txAdapter = {
          async get(sql, ...params) {
            const res = await tx.execute({ sql, args: params });
            return res.rows && res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
          },
          async all(sql, ...params) {
            const res = await tx.execute({ sql, args: params });
            return (res.rows || []).map(normalizeRow);
          },
          async run(sql, ...params) {
            const res = await tx.execute({ sql, args: params });
            return {
              changes: normalizeValue(res.rowsAffected ?? 0),
              lastInsertRowid: res.lastInsertRowid !== undefined ? normalizeValue(res.lastInsertRowid) : null
            };
          },
          async exec(sql) {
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
    }
  };
}

// Ordered parent-before-child so every FK parent is inserted prior to referencing child tables
const TABLE_MIGRATION_ORDER = [
  'users',
  'system_config',
  'system_telemetry_meta',
  'user_preferences',
  'sessions',
  'scans',
  'tool_history',
  'reports',
  'favorites',
  'investigations',
  'notifications',
  'audit_logs'
];

const TABLE_CONFLICT_KEY_SETS = {
  users: [['id'], ['email']],
  system_config: [['key']],
  system_telemetry_meta: [['key']],
  user_preferences: [['user_id']],
  sessions: [['id']],
  scans: [['id']],
  tool_history: [['id']],
  reports: [['id']],
  favorites: [['user_id', 'tool_id']],
  investigations: [['id']],
  notifications: [['id']],
  audit_logs: [['id']]
};

const EXPECTED_INDEXES_BY_TABLE = {
  users: ['idx_users_role'],
  scans: ['idx_scans_user_created', 'idx_scans_tool', 'idx_scans_target'],
  tool_history: ['idx_tool_history_user'],
  reports: ['idx_reports_user'],
  investigations: ['idx_investigations_user'],
  notifications: ['idx_notifications_user_read'],
  audit_logs: ['idx_audit_logs_user_time'],
  sessions: ['idx_sessions_token']
};

const TIMESTAMP_COLUMNS = new Set(['created_at', 'updated_at', 'expires_at', 'timestamp']);
const MIGRATION_STATE_KEY = 'turso_migration_state';

const MUTATING_SQL_PATTERN = /\b(?:INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|REPLACE|TRUNCATE|ATTACH|DETACH|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)\b/i;

function isSafeReadOnlySql(sql) {
  const cleaned = String(sql || '')
    .replace(/--[^\r\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim()
    .replace(/;+\s*$/, '');

  if (!cleaned) return false;
  if (cleaned.includes(';')) return false;
  if (MUTATING_SQL_PATTERN.test(cleaned)) return false;
  if (/^SELECT\b/i.test(cleaned)) return true;
  if (!cleaned.includes('=') && /^PRAGMA\s+[a-zA-Z_][a-zA-Z0-9_]*(?:\s*\(\s*(?:"[^"]*"|'[^']*'|[a-zA-Z_][a-zA-Z0-9_]*)\s*\))?$/i.test(cleaned)) {
    return true;
  }
  return false;
}

/**
 * Defense-in-depth read-only proxy for dry-run inspection.
 * Fails closed on any write method or non-SELECT/PRAGMA query.
 */
function createReadOnlyTargetProxy(target) {
  const blockedWrite = (methodName) => async () => {
    const err = new Error(`Dry-run violation: write operation '${methodName}' is strictly prohibited in --dry-run mode.`);
    err.code = 'DRY_RUN_WRITE_FORBIDDEN';
    throw err;
  };

  const assertReadOnlySql = (sql) => {
    if (!isSafeReadOnlySql(sql)) {
      const err = new Error('Dry-run violation: non-read-only SQL query blocked.');
      err.code = 'DRY_RUN_WRITE_FORBIDDEN';
      throw err;
    }
  };

  return {
    mode: target.mode,
    engineLabel: target.engineLabel,
    persistent: target.persistent,

    async get(sql, ...params) {
      assertReadOnlySql(sql);
      return target.get(sql, ...params);
    },

    async all(sql, ...params) {
      assertReadOnlySql(sql);
      return target.all(sql, ...params);
    },

    run: blockedWrite('run'),
    exec: blockedWrite('exec'),
    runInTransaction: blockedWrite('runInTransaction'),

    async close() {
      return target.close();
    }
  };
}

function getLocalMigrationFiles() {
  const migrationsDir = path.join(__dirname, '..', 'migrations');
  if (!fs.existsSync(migrationsDir)) return [];
  return fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
}

function makeTupleKey(row, cols) {
  return JSON.stringify(cols.map(c => (c === 'email' && row[c] != null ? String(row[c]).toLowerCase() : row[c])));
}

function normalizeColumnType(typeStr) {
  return String(typeStr || 'TEXT').trim().toUpperCase();
}

function compareTableSchemas(srcColsInfo, tgtColsInfo) {
  const tgtMap = new Map(tgtColsInfo.map(c => [c.name, c]));
  const missingColumnsOnTarget = [];
  const typeMismatches = [];
  const nullabilityMismatches = [];
  const defaultMismatches = [];
  const pkMismatches = [];

  for (const s of srcColsInfo) {
    const t = tgtMap.get(s.name);
    if (!t) {
      missingColumnsOnTarget.push(s.name);
      continue;
    }
    const srcType = normalizeColumnType(s.type);
    const tgtType = normalizeColumnType(t.type);
    if (srcType !== tgtType) {
      typeMismatches.push({ column: s.name, sourceType: srcType, targetType: tgtType });
    }
    if (Number(s.notnull) !== Number(t.notnull)) {
      nullabilityMismatches.push({ column: s.name, sourceNotNull: Boolean(s.notnull), targetNotNull: Boolean(t.notnull) });
    }
    if (Number(s.pk) !== Number(t.pk)) {
      pkMismatches.push({ column: s.name, sourcePk: Number(s.pk), targetPk: Number(t.pk) });
    }
    if (String(s.dflt_value ?? '') !== String(t.dflt_value ?? '')) {
      defaultMismatches.push({ column: s.name, sourceDefault: s.dflt_value ?? null, targetDefault: t.dflt_value ?? null });
    }
  }

  const compatible =
    missingColumnsOnTarget.length === 0 &&
    typeMismatches.length === 0 &&
    nullabilityMismatches.length === 0 &&
    pkMismatches.length === 0;

  return {
    compatible,
    missingColumnsOnTarget,
    typeMismatches,
    nullabilityMismatches,
    pkMismatches,
    defaultMismatches
  };
}

function validateEligibleRowsIntegrity(rows, colsInfo, table) {
  let notNullViolations = 0;
  let invalidTimestamps = 0;
  let invalidIds = 0;

  const requiredCols = colsInfo.filter(c => Number(c.notnull) === 1 && c.dflt_value === null).map(c => c.name);
  const pkCols = colsInfo.filter(c => Number(c.pk) > 0).map(c => c.name);
  const tsCols = colsInfo.filter(c => TIMESTAMP_COLUMNS.has(c.name)).map(c => c.name);

  for (const row of rows) {
    for (const col of requiredCols) {
      if (row[col] === null || row[col] === undefined) {
        notNullViolations++;
      }
    }
    for (const pk of pkCols) {
      const val = row[pk];
      if (val === null || val === undefined || (typeof val === 'string' && val.trim() === '')) {
        invalidIds++;
      }
    }
    for (const tsCol of tsCols) {
      const tsVal = row[tsCol];
      if (tsVal !== null && tsVal !== undefined && tsVal !== '') {
        const normalized = String(tsVal).includes('T') ? String(tsVal) : String(tsVal).replace(' ', 'T') + 'Z';
        if (Number.isNaN(Date.parse(normalized))) {
          invalidTimestamps++;
        }
      }
    }
  }

  return {
    table,
    notNullViolations,
    invalidIds,
    invalidTimestamps
  };
}

function prepareTableRows(src, table, userState, excludeDemo) {
  const exists = src.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(table);
  if (!exists) {
    return {
      existsInSource: false,
      sourceTotal: 0,
      sourceExcluded: 0,
      eligibleRows: [],
      remappedAuditLogUserIds: 0,
      remappedChildUserIds: 0,
      duplicateEmailRemaps: 0,
      orphanedSourceRecords: 0,
      sourceDuplicates: 0
    };
  }

  const allRows = src.prepare(`SELECT * FROM "${table}"`).all();
  let rows = allRows;
  let remappedAuditLogUserIds = 0;
  let remappedChildUserIds = 0;
  let duplicateEmailRemaps = 0;
  let orphanedSourceRecords = 0;

  if (table === 'users') {
    for (const u of allRows) {
      userState.allSourceUserIds.add(u.id);
    }
    if (excludeDemo) {
      rows = allRows.filter(r => r.id !== 'usr_demo_analyst' && !String(r.email || '').toLowerCase().endsWith('@xelovo.test'));
    }

    const seenSourceEmails = new Map();
    const dedupedUsers = [];
    for (const r of rows) {
      const normEmail = String(r.email || '').toLowerCase();
      if (userState.targetUserIds.has(r.id)) {
        userState.effectiveUserIds.add(r.id);
        dedupedUsers.push(r);
      } else if (normEmail && userState.targetUserIdByEmail.has(normEmail)) {
        const targetId = userState.targetUserIdByEmail.get(normEmail);
        userState.sourceIdToTargetId.set(r.id, targetId);
        userState.effectiveUserIds.add(targetId);
        duplicateEmailRemaps++;
        dedupedUsers.push(r);
      } else if (normEmail && seenSourceEmails.has(normEmail)) {
        const canonicalId = seenSourceEmails.get(normEmail);
        userState.sourceIdToTargetId.set(r.id, canonicalId);
        userState.effectiveUserIds.add(canonicalId);
        duplicateEmailRemaps++;
        dedupedUsers.push(r);
      } else {
        if (normEmail) seenSourceEmails.set(normEmail, r.id);
        userState.effectiveUserIds.add(r.id);
        dedupedUsers.push(r);
      }
    }
    rows = dedupedUsers;
  } else if (table === 'audit_logs') {
    rows = allRows.map((r) => {
      if (!r.user_id) return r;
      if (!userState.allSourceUserIds.has(r.user_id)) orphanedSourceRecords++;
      const mapped = userState.sourceIdToTargetId.get(r.user_id) || r.user_id;
      const isKnown = userState.effectiveUserIds.has(mapped);
      if (!isKnown) {
        remappedAuditLogUserIds++;
        return { ...r, user_id: null };
      }
      if (mapped !== r.user_id) remappedChildUserIds++;
      return { ...r, user_id: mapped };
    });
  } else if (!['system_config', 'system_telemetry_meta'].includes(table)) {
    rows = allRows
      .map((r) => {
        if (!r.user_id) {
          orphanedSourceRecords++;
          return null;
        }
        if (!userState.allSourceUserIds.has(r.user_id)) {
          orphanedSourceRecords++;
        }
        const mapped = userState.sourceIdToTargetId.get(r.user_id) || r.user_id;
        if (!userState.effectiveUserIds.has(mapped)) return null;
        if (mapped !== r.user_id) remappedChildUserIds++;
        return mapped !== r.user_id ? { ...r, user_id: mapped } : r;
      })
      .filter(Boolean);
  }

  const keySets = TABLE_CONFLICT_KEY_SETS[table] || [['id']];
  const seenPerKeySet = keySets.map(() => new Set());
  let sourceDuplicates = 0;
  for (const row of rows) {
    let dup = false;
    keySets.forEach((cols, idx) => {
      const k = makeTupleKey(row, cols);
      if (seenPerKeySet[idx].has(k)) dup = true;
      seenPerKeySet[idx].add(k);
    });
    if (dup) sourceDuplicates++;
  }

  return {
    existsInSource: true,
    sourceTotal: allRows.length,
    sourceExcluded: allRows.length - rows.length,
    eligibleRows: rows,
    remappedAuditLogUserIds,
    remappedChildUserIds,
    duplicateEmailRemaps,
    orphanedSourceRecords,
    sourceDuplicates
  };
}

async function loadTargetUserState(targetExecutor, hasUsersTable) {
  const targetUserIds = new Set();
  const targetUserIdByEmail = new Map();
  if (hasUsersTable) {
    const existingUsers = await targetExecutor.all('SELECT id, email FROM users');
    for (const u of existingUsers) {
      if (u.id) targetUserIds.add(u.id);
      if (u.email) targetUserIdByEmail.set(String(u.email).toLowerCase(), u.id);
    }
  }
  return {
    allSourceUserIds: new Set(),
    targetUserIds,
    targetUserIdByEmail,
    sourceIdToTargetId: new Map(),
    effectiveUserIds: new Set(targetUserIds)
  };
}

function verifyMigrationOrder(src) {
  const orderIndex = new Map(TABLE_MIGRATION_ORDER.map((t, idx) => [t, idx]));
  const orderViolations = [];
  for (const table of TABLE_MIGRATION_ORDER) {
    const fkList = src.prepare(`PRAGMA foreign_key_list("${table}")`).all();
    for (const fk of fkList) {
      const parentIdx = orderIndex.get(fk.table);
      const childIdx = orderIndex.get(table);
      if (parentIdx === undefined || parentIdx >= childIdx) {
        orderViolations.push({ child: table, parent: fk.table });
      }
    }
  }
  return orderViolations;
}

/**
 * Strictly read-only dry-run analyzer. Never invokes runMigrations or any write path.
 */
async function inspectDryRunPlan({ src, target, sourcePath, excludeDemo }) {
  // Enforce fail-closed read-only proxy
  const roTarget = createReadOnlyTargetProxy(target);

  const sourceIntegrity = src.pragma('integrity_check', { simple: true });
  const sourceFkViolations = src.pragma('foreign_key_check').length;
  const orderViolations = verifyMigrationOrder(src);

  const targetTableRows = await roTarget.all(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );
  const targetTableSet = new Set(targetTableRows.map(r => r.name));
  const localMigrationFiles = getLocalMigrationFiles();

  let appliedMigrations = [];
  if (targetTableSet.has('_migrations')) {
    const migRows = await roTarget.all('SELECT name FROM _migrations ORDER BY id');
    appliedMigrations = migRows.map(r => r.name);
  }
  const appliedSet = new Set(appliedMigrations);
  const pendingMigrations = localMigrationFiles.filter(f => !appliedSet.has(f));

  // Read checkpoint / incomplete migration state without writing
  let previousMigrationState = null;
  if (targetTableSet.has('system_telemetry_meta')) {
    const stateRow = await roTarget.get('SELECT value, updated_at FROM system_telemetry_meta WHERE key = ?', MIGRATION_STATE_KEY);
    if (stateRow && stateRow.value) {
      try {
        previousMigrationState = { ...JSON.parse(stateRow.value), updatedAt: stateRow.updated_at };
      } catch (e) {
        previousMigrationState = { status: 'UNPARSEABLE', updatedAt: stateRow.updated_at };
      }
    }
  }
  const incompleteMigrationDetected = Boolean(
    previousMigrationState && ['IN_PROGRESS', 'INTERRUPTED', 'UNPARSEABLE'].includes(previousMigrationState.status)
  );

  let targetFkCheckStatus = 'NOT TESTED';
  let targetFkViolations = null;
  if (targetTableSet.size === 0) {
    targetFkCheckStatus = 'NOT TESTED (target has no tables yet)';
  } else {
    try {
      const fkRows = await roTarget.all('PRAGMA foreign_key_check');
      targetFkViolations = fkRows.length;
      targetFkCheckStatus = fkRows.length === 0 ? 'PASS' : 'FAIL';
    } catch (err) {
      targetFkCheckStatus = `NOT TESTED (${sanitizeErrorMessage(err)})`;
    }
  }

  let targetIndexSet = new Set();
  if (targetTableSet.size > 0) {
    const idxRows = await roTarget.all("SELECT name FROM sqlite_master WHERE type = 'index'");
    targetIndexSet = new Set(idxRows.map(i => i.name));
  }

  const userState = await loadTargetUserState(roTarget, targetTableSet.has('users'));
  const tables = {};
  const schemaIncompatibilities = [];
  const dataQualityIssues = [];
  const totals = {
    sourceTotal: 0,
    sourceExcluded: 0,
    sourceEligible: 0,
    expectedInserts: 0,
    expectedUpdates: 0,
    expectedSkippedExisting: 0,
    duplicateEmailRemaps: 0,
    remappedChildUserIds: 0,
    orphanedSourceRecords: 0,
    sourceDuplicates: 0
  };

  for (const table of TABLE_MIGRATION_ORDER) {
    const prep = prepareTableRows(src, table, userState, excludeDemo);
    if (!prep.existsInSource) continue;

    const srcColsInfo = src.prepare(`PRAGMA table_info("${table}")`).all();
    const rowValidation = validateEligibleRowsIntegrity(prep.eligibleRows, srcColsInfo, table);
    if (rowValidation.notNullViolations > 0 || rowValidation.invalidIds > 0 || rowValidation.invalidTimestamps > 0) {
      dataQualityIssues.push(rowValidation);
    }

    const existsOnTarget = targetTableSet.has(table);
    let targetCount = null;
    let targetCountStatus = 'NOT TESTED (table not created on target yet)';
    let schemaComparisonStatus = 'PENDING_LIVE_MIGRATION';
    let schemaDetails = null;
    let missingIndexes = [];
    let existingCollisionCount = 0;

    if (existsOnTarget) {
      const countRow = await roTarget.get(`SELECT count(*) as count FROM "${table}"`);
      targetCount = countRow ? Number(countRow.count) : 0;
      targetCountStatus = 'READ_ONLY_VERIFIED';

      const expectedIdx = EXPECTED_INDEXES_BY_TABLE[table] || [];
      missingIndexes = expectedIdx.filter(idx => !targetIndexSet.has(idx));

      try {
        const tgtColsInfo = await roTarget.all(`PRAGMA table_info("${table}")`);
        schemaDetails = compareTableSchemas(srcColsInfo, tgtColsInfo);
        schemaComparisonStatus = schemaDetails.compatible && missingIndexes.length === 0 ? 'COMPATIBLE' : 'INCOMPATIBLE';
        if (!schemaDetails.compatible || missingIndexes.length > 0) {
          schemaIncompatibilities.push({ table, ...schemaDetails, missingIndexes });
        }
      } catch (err) {
        schemaComparisonStatus = 'NOT TESTED';
      }

      const keySets = TABLE_CONFLICT_KEY_SETS[table] || [['id']];
      const neededCols = Array.from(new Set(keySets.flat()));
      const existingRows = await roTarget.all(`SELECT ${neededCols.map(c => `"${c}"`).join(', ')} FROM "${table}"`);
      const targetKeySets = keySets.map((cols) => new Set(existingRows.map(r => makeTupleKey(r, cols))));

      for (const row of prep.eligibleRows) {
        const alreadyExists = keySets.some((cols, idx) => targetKeySets[idx].has(makeTupleKey(row, cols)));
        if (alreadyExists) existingCollisionCount++;
      }
    }

    const expectedInserts = Math.max(0, prep.eligibleRows.length - existingCollisionCount - prep.sourceDuplicates);
    const expectedUpdates = 0;

    tables[table] = {
      sourceTotal: prep.sourceTotal,
      sourceExcluded: prep.sourceExcluded,
      sourceEligible: prep.eligibleRows.length,
      targetExists: existsOnTarget,
      targetCount,
      targetCountStatus,
      schemaComparisonStatus,
      missingColumnsOnTarget: schemaDetails ? schemaDetails.missingColumnsOnTarget : [],
      missingIndexes,
      sourceDuplicates: prep.sourceDuplicates,
      expectedInserts,
      expectedUpdates,
      expectedSkippedExisting: existingCollisionCount,
      duplicateEmailRemaps: prep.duplicateEmailRemaps,
      remappedChildUserIds: prep.remappedChildUserIds,
      orphanedSourceRecords: prep.orphanedSourceRecords,
      remappedAuditLogUserIds: prep.remappedAuditLogUserIds,
      rowValidation
    };

    totals.sourceTotal += prep.sourceTotal;
    totals.sourceExcluded += prep.sourceExcluded;
    totals.sourceEligible += prep.eligibleRows.length;
    totals.expectedInserts += expectedInserts;
    totals.expectedUpdates += expectedUpdates;
    totals.expectedSkippedExisting += existingCollisionCount;
    totals.duplicateEmailRemaps += prep.duplicateEmailRemaps;
    totals.remappedChildUserIds += prep.remappedChildUserIds;
    totals.orphanedSourceRecords += prep.orphanedSourceRecords;
    totals.sourceDuplicates += prep.sourceDuplicates;
  }

  return {
    mode: 'dry-run',
    readOnly: true,
    zeroTargetWritesGuaranteed: true,
    runMigrationsInvoked: false,
    sourcePath,
    excludeDemo,
    migrationOrderValid: orderViolations.length === 0,
    orderViolations,
    sourceIntegrity: {
      integrityCheck: sourceIntegrity,
      fkViolations: sourceFkViolations
    },
    targetInspection: {
      engine: target.engineLabel,
      targetIdentity: target.targetIdentity || null,
      schemaInitializedOnTarget: targetTableSet.has('_migrations'),
      existingTargetTables: Array.from(targetTableSet),
      appliedMigrations,
      pendingMigrations,
      fkCheckStatus: targetFkCheckStatus,
      fkViolations: targetFkViolations,
      incompleteMigrationDetected,
      previousMigrationState
    },
    schemaIncompatibilities,
    dataQualityIssues,
    totals,
    tables
  };
}

/**
 * Explicit live migration path (requires dryRun === false).
 * Default singleTransaction = true commits all 12 table transfers and the COMPLETED
 * checkpoint atomically inside ONE write transaction (full rollback on any error).
 * When checkpointMode = true (singleTransaction = false), persists IN_PROGRESS /
 * INTERRUPTED / COMPLETED states in system_telemetry_meta for restartable recovery.
 */
async function executeLiveMigration({
  src,
  target,
  sourcePath,
  excludeDemo,
  singleTransaction = true,
  _afterTableHook = null
}) {
  const { runMigrations } = require('../migrate');
  const schemaResult = await runMigrations(target);
  const runId = `mig_${crypto.randomBytes(6).toString('hex')}`;
  const startedAt = new Date().toISOString();

  const report = {
    mode: 'live',
    readOnly: false,
    runMigrationsInvoked: true,
    transactionMode: singleTransaction ? 'atomic_single_tx' : 'checkpointed_per_table',
    runId,
    sourcePath,
    schemaMigrationsApplied: schemaResult.totalApplied,
    excludeDemo,
    tables: {}
  };

  const userState = await loadTargetUserState(target, true);
  const preparedTables = [];
  for (const table of TABLE_MIGRATION_ORDER) {
    const prep = prepareTableRows(src, table, userState, excludeDemo);
    if (!prep.existsInSource) continue;
    const rowsToInsert = table === 'users'
      ? prep.eligibleRows.filter(u => !userState.sourceIdToTargetId.has(u.id))
      : prep.eligibleRows;
    preparedTables.push({ table, prep, rowsToInsert });
  }

  async function saveMigrationState(executor, stateObj) {
    await executor.run(
      'INSERT OR REPLACE INTO system_telemetry_meta (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
      MIGRATION_STATE_KEY,
      JSON.stringify(stateObj)
    );
  }

  async function writeTableRows(executor, table, rowsToInsert) {
    if (rowsToInsert.length > 0) {
      const columns = Object.keys(rowsToInsert[0]);
      const colList = columns.map(c => `"${c}"`).join(', ');
      const placeholders = columns.map(() => '?').join(', ');
      const sql = `INSERT OR IGNORE INTO "${table}" (${colList}) VALUES (${placeholders})`;
      for (const row of rowsToInsert) {
        const values = columns.map(c => row[c]);
        await executor.run(sql, ...values);
      }
    }
    if (typeof _afterTableHook === 'function') {
      await _afterTableHook(table, executor);
    }
  }

  if (singleTransaction) {
    await target.runInTransaction(async (tx) => {
      for (const item of preparedTables) {
        await writeTableRows(tx, item.table, item.rowsToInsert);
      }
      await saveMigrationState(tx, {
        runId,
        status: 'COMPLETED',
        transactionMode: 'atomic_single_tx',
        startedAt,
        completedAt: new Date().toISOString(),
        completedTables: preparedTables.map(t => t.table)
      });
    });
  } else {
    const completedTables = [];
    await saveMigrationState(target, {
      runId,
      status: 'IN_PROGRESS',
      transactionMode: 'checkpointed_per_table',
      startedAt,
      completedTables
    });

    for (const item of preparedTables) {
      try {
        await target.runInTransaction(async (tx) => {
          await writeTableRows(tx, item.table, item.rowsToInsert);
          completedTables.push(item.table);
          await saveMigrationState(tx, {
            runId,
            status: 'IN_PROGRESS',
            transactionMode: 'checkpointed_per_table',
            startedAt,
            completedTables: [...completedTables]
          });
        });
      } catch (err) {
        const safe = sanitizeError(err, 'Table transfer failed.');
        await saveMigrationState(target, {
          runId,
          status: 'INTERRUPTED',
          transactionMode: 'checkpointed_per_table',
          startedAt,
          interruptedAt: new Date().toISOString(),
          failedTable: item.table,
          completedTables: [...completedTables],
          errorCode: safe.code,
          errorMessage: safe.message
        });
        const wrapped = new Error(`Migration interrupted at table '${item.table}': ${safe.message}`);
        wrapped.code = 'MIGRATION_INTERRUPTED';
        throw wrapped;
      }
    }

    await saveMigrationState(target, {
      runId,
      status: 'COMPLETED',
      transactionMode: 'checkpointed_per_table',
      startedAt,
      completedAt: new Date().toISOString(),
      completedTables
    });
  }

  for (const item of preparedTables) {
    const targetCountRow = await target.get(`SELECT count(*) as count FROM "${item.table}"`);
    report.tables[item.table] = {
      sourceEligible: item.prep.eligibleRows.length,
      targetCount: targetCountRow ? Number(targetCountRow.count) : 0
    };
  }

  report.postMigrationFkStatus = 'NOT TESTED';
  try {
    const fkRows = await target.all('PRAGMA foreign_key_check');
    report.postMigrationFkViolations = fkRows.length;
    report.postMigrationFkStatus = fkRows.length === 0 ? 'PASS' : 'FAIL';
  } catch (err) {
    report.postMigrationFkStatus = `NOT TESTED (${sanitizeErrorMessage(err)})`;
  }

  return report;
}

async function migrateSqliteToTurso({
  sourcePath = path.join(__dirname, '..', 'data', 'xelavo.db'),
  targetUrl = (process.env.TURSO_DATABASE_URL || '').trim(),
  targetAuthToken = (process.env.TURSO_AUTH_TOKEN || '').trim(),
  excludeDemo = true,
  dryRun = false,
  singleTransaction = true,
  _targetFactory = null,
  _afterTableHook = null
} = {}) {
  const urlValidation = validateTursoUrl(targetUrl);
  if (!urlValidation.valid) {
    throw new Error(urlValidation.reason || 'Invalid TURSO_DATABASE_URL.');
  }
  const tokenValidation = validateTursoAuthToken(targetAuthToken, Boolean(urlValidation.isLocalFile));
  if (!tokenValidation.valid) {
    throw new Error(tokenValidation.reason || 'Invalid TURSO_AUTH_TOKEN.');
  }

  const src = new Database(sourcePath, { readonly: true });
  const target = typeof _targetFactory === 'function'
    ? _targetFactory(targetUrl, targetAuthToken, { readOnly: dryRun })
    : createStandaloneLibsqlAdapter(targetUrl, targetAuthToken, { readOnly: dryRun });
  target.targetIdentity = urlValidation.identity;

  try {
    if (dryRun) {
      return await inspectDryRunPlan({ src, target, sourcePath, excludeDemo });
    }
    return await executeLiveMigration({ src, target, sourcePath, excludeDemo, singleTransaction, _afterTableHook });
  } finally {
    src.close();
    await target.close();
  }
}

if (require.main === module) {
  require('dotenv').config({ quiet: true });
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const includeDemo = args.includes('--include-demo');
  const checkpointMode = args.includes('--checkpoint-mode');
  const sourceArg = args.find(a => a.startsWith('--source='));
  const cliSourcePath = sourceArg ? path.resolve(sourceArg.slice('--source='.length)) : undefined;
  migrateSqliteToTurso({
    ...(cliSourcePath ? { sourcePath: cliSourcePath } : {}),
    dryRun,
    excludeDemo: !includeDemo,
    singleTransaction: !checkpointMode
  })
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[PXTDARVENA Data Migration Error]', sanitizeErrorMessage(err));
      process.exit(1);
    });
}

module.exports = {
  migrateSqliteToTurso,
  inspectDryRunPlan,
  executeLiveMigration,
  createReadOnlyTargetProxy,
  isSafeReadOnlySql,
  compareTableSchemas,
  verifyMigrationOrder,
  TABLE_MIGRATION_ORDER,
  TABLE_CONFLICT_KEY_SETS,
  EXPECTED_INDEXES_BY_TABLE,
  MIGRATION_STATE_KEY
};
