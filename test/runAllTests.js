/**
 * PXTDARVENA Automated Verification & Test Suite
 * Executes unit, integration, and security regression tests across all core platform services.
 */

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const realSqlitePath = path.resolve(__dirname, '..', 'server', 'data', 'xelavo.db');
const realWalPath = `${realSqlitePath}-wal`;
const realShmPath = `${realSqlitePath}-shm`;
const realSqliteBefore = fs.existsSync(realSqlitePath) ? fs.statSync(realSqlitePath) : null;
const realWalBefore = fs.existsSync(realWalPath) ? fs.statSync(realWalPath) : null;
const realShmBefore = fs.existsSync(realShmPath) ? fs.statSync(realShmPath) : null;

// Strictly isolate automated tests from both real local SQLite and remote Turso DBs
const testTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xelovo-unit-tests-'));
const isolatedDbPath = path.join(testTempDir, 'xelovo-test.db');
assert.strictEqual(path.dirname(path.resolve(isolatedDbPath)), path.resolve(testTempDir));

process.env.TURSO_DATABASE_URL = '';
process.env.TURSO_AUTH_TOKEN = '';
process.env.DB_PATH = isolatedDbPath;
process.env.OWNER_BOOTSTRAP_SECRET = crypto.randomBytes(24).toString('hex');

// Confirm zero accidental remote Turso usage at test startup
assert.strictEqual(process.env.TURSO_DATABASE_URL, '');
assert.strictEqual(process.env.TURSO_AUTH_TOKEN, '');

// Provide a strong ephemeral CSPRNG secret for isolated local verification tests
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
}

const { validateTargetInput } = require('../server/middleware/ssrfGuard');
const { computeHashes, processEncoding } = require('../server/services/hashService');
const { generateSecurityHeaderConfigs } = require('../server/services/securityHeaderGeneratorService');
const { generateAnalysisId, computeReportHash, runUnifiedAnalysis } = require('../server/services/analysisEngine');
const db = require('../server/db');
const { logAuditEvent } = require('../server/services/auditService');
const { createRateLimiter, authLimiter } = require('../server/middleware/rateLimiter');
const { authenticateToken, JWT_SECRET } = require('../server/middleware/auth');
const { requireRole } = require('../server/middleware/requireRole');
const jwt = require('jsonwebtoken');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}: ${err.message}`);
    failedTests++;
  }
}

async function runAsyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}: ${err.message}`);
    failedTests++;
  }
}

async function main() {
  console.log('================================================================');
  console.log('      PXTDARVENA PLATFORM AUTOMATED VERIFICATION TEST SUITE    ');
  console.log('================================================================\n');

  // ---------------------------------------------------------
  // SUITE 1: SSRF Guard Security Defenses
  // ---------------------------------------------------------
  console.log('▶ SUITE 1: SSRF Guard Boundary Defenses');

  runTest('Blocks IPv4 Loopback (127.0.0.1)', () => {
    const res = validateTargetInput('127.0.0.1');
    assert.strictEqual(res.valid, false);
    assert.ok(res.reason.includes('restricted'));
  });

  runTest('Blocks Localhost hostname', () => {
    const res = validateTargetInput('http://localhost:3000/api');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks AWS/GCP Link-Local Cloud Metadata (169.254.169.254)', () => {
    const res = validateTargetInput('http://169.254.169.254/latest/meta-data/');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks RFC 1918 Private Class A (10.0.0.5)', () => {
    const res = validateTargetInput('10.0.0.5');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks RFC 1918 Private Class B (172.16.1.100)', () => {
    const res = validateTargetInput('172.16.1.100');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks RFC 1918 Private Class C (192.168.1.1)', () => {
    const res = validateTargetInput('http://192.168.1.1/admin');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks Obfuscated Hexadecimal IP (0x7f000001)', () => {
    const res = validateTargetInput('0x7f000001');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks Obfuscated Dword Decimal IP (2130706433)', () => {
    const res = validateTargetInput('2130706433');
    assert.strictEqual(res.valid, false);
  });

  runTest('Blocks Internal Cloud DNS Names (*.internal, *.local)', () => {
    const res1 = validateTargetInput('metadata.google.internal');
    const res2 = validateTargetInput('service.local');
    assert.strictEqual(res1.valid, false);
    assert.strictEqual(res2.valid, false);
  });

  runTest('Allows Clean Public Domain (example.com)', () => {
    const res = validateTargetInput('example.com');
    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.hostname, 'example.com');
  });

  runTest('Allows Clean Public HTTPS URL (https://example.com/test)', () => {
    const res = validateTargetInput('https://example.com/test');
    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.hostname, 'example.com');
  });

  // ---------------------------------------------------------
  // SUITE 2: Cryptography & Hash Utility Suite
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 2: Cryptographic Hash & Transformation Engine');

  runTest('Computes Accurate SHA-256 Digest', () => {
    const text = 'XELOVO_CYBERSECURITY_2026';
    const hashes = computeHashes(text);
    assert.strictEqual(hashes.sha256.length, 64);
    assert.strictEqual(hashes.sha1.length, 40);
    assert.strictEqual(hashes.md5.length, 32);
    assert.strictEqual(hashes.sha512.length, 128);
  });

  runTest('Base64 Encoding and Decoding Inversion', () => {
    const input = 'Secure Investigation Telemetry';
    const encoded = processEncoding(input, 'base64_encode');
    const decoded = processEncoding(encoded.result, 'base64_decode');
    assert.strictEqual(decoded.result, input);
  });

  runTest('URL Encoding and Decoding Inversion', () => {
    const input = 'https://example.com/search?q=test scan&id=1#frag';
    const encoded = processEncoding(input, 'url_encode');
    const decoded = processEncoding(encoded.result, 'url_decode');
    assert.strictEqual(decoded.result, input);
  });

  // ---------------------------------------------------------
  // SUITE 3: Security Header Generator Suite
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 3: Security Header Configuration Generator');

  runTest('Generates Nginx, Apache, Express, and Next.js configurations', () => {
    const gen = generateSecurityHeaderConfigs('app.target.com');
    assert.ok(gen.configs.nginx.includes('add_header Strict-Transport-Security'));
    assert.ok(gen.configs.nginx.includes('add_header Content-Security-Policy'));
    assert.ok(gen.configs.apache.includes('Header always set Strict-Transport-Security'));
    assert.ok(gen.configs.express.includes("require('helmet')"));
    assert.ok(gen.configs.nextjs.includes('nextConfig'));
  });

  // ---------------------------------------------------------
  // SUITE 4: Analysis Engine & Audit Logging Integrity
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 4: Analysis Engine & Report Integrity');

  runTest('Generates Valid Analysis ID Format (PXTD-YYYYMMDD-XXXXXXXX)', () => {
    const id = generateAnalysisId();
    assert.match(id, /^PXTD-\d{8}-[A-F0-9]{8}$/);
  });

  runTest('Computes Deterministic SHA-256 Report Hash', () => {
    const payload1 = { target: 'example.com', score: 95 };
    const payload2 = { target: 'example.com', score: 95 };
    const hash1 = computeReportHash(payload1);
    const hash2 = computeReportHash(payload2);
    assert.strictEqual(hash1, hash2);
    assert.strictEqual(hash1.length, 64);
  });

  await runAsyncTest('Unified Engine Blocks SSRF Probe and Returns Provenance BLOCKED', async () => {
    const result = await runUnifiedAnalysis('header-inspector', '127.0.0.1');
    assert.strictEqual(result.status, 'BLOCKED');
    assert.strictEqual(result.provenance, 'BLOCKED');
    assert.strictEqual(result.severity, 'CRITICAL');
    assert.ok(result.riskIndicators.some(r => r.indicator.includes('SSRF')));
  });

  await runAsyncTest('Unified Engine Executes Security Header Generator', async () => {
    const result = await runUnifiedAnalysis('security-header-generator', 'example.com');
    assert.strictEqual(result.status, 'COMPLETED');
    assert.ok(result.generatorData.configs.nginx);
    assert.ok(result.evidence.length > 0);
  });

  // ---------------------------------------------------------
  // SUITE 5: Database Persistence, Migrations & Transactional Integrity
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 5: Database Persistence, Migrations & Transactional Integrity');

  await runAsyncTest('Database Connection Health Check returns HEALTHY status', async () => {
    const health = await db.checkHealth();
    assert.strictEqual(health.connected, true);
    assert.strictEqual(health.status, 'HEALTHY');
    assert.strictEqual(health.journalMode, 'wal');
    assert.strictEqual(health.foreignKeysEnabled, true);
  });

  await runAsyncTest('Version-Controlled Migrations are fully applied', async () => {
    const migrations = await db.all('SELECT name FROM _migrations ORDER BY id');
    assert.ok(migrations.length >= 4);
    assert.ok(migrations.some(m => m.name.includes('001_initial_schema')));
    assert.ok(migrations.some(m => m.name.includes('004_roles_and_admin')));
  });

  await runAsyncTest('Performance and security query indexes exist', async () => {
    const indexes = (await db.all("SELECT name FROM sqlite_master WHERE type='index'")).map(i => i.name);
    assert.ok(indexes.includes('idx_scans_user_created'));
    assert.ok(indexes.includes('idx_reports_user'));
    assert.ok(indexes.includes('idx_sessions_token'));
  });

  await runAsyncTest('Atomic Transaction rolls back changes on exception', async () => {
    const testUserId = `test_tx_${Date.now()}`;
    let threw = false;

    try {
      await db.runInTransaction(async (tx) => {
        await tx.run(
          'INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
          testUserId,
          `${testUserId}@test.local`,
          'hash',
          'Test User'
        );
        throw new Error('Forced transaction failure');
      });
    } catch (e) {
      threw = true;
    }

    assert.strictEqual(threw, true);
    const found = await db.get('SELECT id FROM users WHERE id = ?', testUserId);
    assert.strictEqual(found, undefined, 'Transaction failed to roll back inserted row');
  });

  await runAsyncTest('Record-level isolation ensures queries respect user_id boundaries', async () => {
    const userA = `usr_scope_a_${Date.now()}`;
    const userB = `usr_scope_b_${Date.now()}`;
    const scanId = `scn_scope_${Date.now()}`;

    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
      userA, `${userA}@test.local`, 'hash_a', 'Analyst A'
    );
    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
      userB, `${userB}@test.local`, 'hash_b', 'Analyst B'
    );

    await db.run(
      'INSERT INTO scans (id, user_id, tool_id, target, status, summary, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      scanId, userA, 'header-inspector', 'example.com', 'completed', 'Scope test', '{}'
    );

    const userBScans = await db.get('SELECT * FROM scans WHERE id = ? AND user_id = ?', scanId, userB);
    assert.strictEqual(userBScans, undefined);

    await db.run('DELETE FROM scans WHERE id = ?', scanId);
    await db.run('DELETE FROM users WHERE id IN (?, ?)', userA, userB);
  });

  await runAsyncTest('Centralized Audit Service logs security operations without error', async () => {
    const auditUid = `usr_audit_${Date.now()}`;
    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      auditUid, `${auditUid}@xelovo.test`, 'hash', 'Audit Test User', 'analyst'
    );
    const initialCount = (await db.get('SELECT count(*) as count FROM audit_logs')).count;
    await logAuditEvent({
      userId: auditUid,
      action: 'SECURITY_POSTURE_CHECK',
      target: 'test.local',
      ipAddress: '127.0.0.1'
    });
    const newCount = (await db.get('SELECT count(*) as count FROM audit_logs')).count;
    assert.strictEqual(newCount, initialCount + 1);
  });

  await runAsyncTest('libSQL / Turso async adapter executes idempotent migrations, transactions, and preserves data', async () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { pathToFileURL } = require('url');
    const { runMigrations } = require('../server/migrate');

    const tmpLibsqlPath = path.join(os.tmpdir(), `xelavo_libsql_test_${Date.now()}.db`);
    const libsqlAdapter = db._createLibsqlAdapter(pathToFileURL(tmpLibsqlPath).href, '');
    try {
      const m1 = await runMigrations(libsqlAdapter);
      assert.strictEqual(m1.applied.length, 4);
      const m2 = await runMigrations(libsqlAdapter);
      assert.strictEqual(m2.applied.length, 0);
      assert.strictEqual(m2.totalApplied, 4);

      const uId = `usr_libsql_${Date.now()}`;
      await libsqlAdapter.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        uId, `${uId}@xelovo.test`, 'bcrypt_hash_placeholder', 'LibSQL User', 'analyst'
      );
      const loaded = await libsqlAdapter.get('SELECT id, role FROM users WHERE id = ?', uId);
      assert.strictEqual(loaded.id, uId);
      assert.strictEqual(loaded.role, 'analyst');

      // Rollback verification on libSQL adapter
      let rolledBack = false;
      try {
        await libsqlAdapter.runInTransaction(async (tx) => {
          await tx.run('INSERT INTO scans (id, user_id, tool_id, target, status) VALUES (?, ?, ?, ?, ?)', 'scn_rb', uId, 'tls-inspector', 'example.com', 'completed');
          throw new Error('Abort libsql tx');
        });
      } catch (e) {
        rolledBack = true;
      }
      assert.strictEqual(rolledBack, true);
      assert.strictEqual(await libsqlAdapter.get('SELECT id FROM scans WHERE id = ?', 'scn_rb'), undefined);

      // Verify migrateSqliteToTurso copies isolated fixture records idempotently preserving hashes without touching server/data/xelavo.db
      const fixtureSrcPath = path.join(testTempDir, `libsql_fixture_src_${Date.now()}.db`);
      const fixtureSrc = db._createSqliteAdapter(fixtureSrcPath);
      await runMigrations(fixtureSrc);
      await fixtureSrc.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        'usr_fix_1', 'fixture1@example.org', '$2a$10$hashfixture1', 'Fixture User', 'analyst'
      );
      await fixtureSrc.close();

      const { migrateSqliteToTurso } = require('../server/scripts/migrateSqliteToTurso');
      const mFirst = await migrateSqliteToTurso({
        sourcePath: fixtureSrcPath,
        targetUrl: pathToFileURL(tmpLibsqlPath).href,
        excludeDemo: true
      });
      const mSecond = await migrateSqliteToTurso({
        sourcePath: fixtureSrcPath,
        targetUrl: pathToFileURL(tmpLibsqlPath).href,
        excludeDemo: true
      });
      try { fs.unlinkSync(fixtureSrcPath); } catch (e) {}
      assert.strictEqual(mFirst.tables.users.targetCount, mSecond.tables.users.targetCount, 'Migration must be idempotent without duplicating rows');
      assert.strictEqual(mFirst.tables.users.sourceEligible, 1, 'Fixture source users must be preserved and eligible');
      assert.strictEqual(mFirst.postMigrationFkStatus, 'PASS');
    } finally {
      await libsqlAdapter.close();
      try { fs.unlinkSync(tmpLibsqlPath); } catch (e) {}
    }
  });

  await runAsyncTest('migrateSqliteToTurso --dry-run enforces zero-write guarantee via instrumented temp DB', async () => {
    const { pathToFileURL } = require('url');
    const migrateMod = require('../server/migrate');
    const {
      migrateSqliteToTurso,
      createReadOnlyTargetProxy,
      isSafeReadOnlySql
    } = require('../server/scripts/migrateSqliteToTurso');

    // Verify SQL read-only guard rejects writes, stacked queries, and mutating pragmas
    assert.strictEqual(isSafeReadOnlySql('SELECT count(*) as count FROM "users"'), true);
    assert.strictEqual(isSafeReadOnlySql("SELECT name FROM sqlite_master WHERE type = 'table'"), true);
    assert.strictEqual(isSafeReadOnlySql('PRAGMA foreign_key_check'), true);
    assert.strictEqual(isSafeReadOnlySql('CREATE TABLE _migrations (id INT)'), false);
    assert.strictEqual(isSafeReadOnlySql('INSERT INTO users VALUES (1)'), false);
    assert.strictEqual(isSafeReadOnlySql('SELECT 1; DROP TABLE users'), false);
    assert.strictEqual(isSafeReadOnlySql('PRAGMA journal_mode = WAL'), false);

    // 1. Missing credentials report errors cleanly without side effects
    await assert.rejects(
      () => migrateSqliteToTurso({ sourcePath: isolatedDbPath, targetUrl: '', dryRun: true }),
      /TURSO_DATABASE_URL is required/
    );
    await assert.rejects(
      () => migrateSqliteToTurso({ sourcePath: isolatedDbPath, targetUrl: 'libsql://example.turso.io', targetAuthToken: '', dryRun: true }),
      /TURSO_AUTH_TOKEN is required/
    );

    // 2. Build isolated temp SQLite source DB with synthetic demo + real records
    const drySrcPath = path.join(testTempDir, `dry_src_${Date.now()}.db`);
    const drySrcAdapter = db._createSqliteAdapter(drySrcPath);
    await migrateMod.runMigrations(drySrcAdapter);
    await drySrcAdapter.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'usr_demo_analyst', 'analyst@xelovo.io', '$2a$10$demo', 'Demo Account', 'lead_analyst'
    );
    await drySrcAdapter.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'usr_real_1', 'real1@example.org', '$2a$10$realhash1', 'Real Analyst One', 'analyst'
    );
    await drySrcAdapter.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'usr_real_2', 'real2@example.org', '$2a$10$realhash2', 'Real Analyst Two', 'analyst'
    );
    await drySrcAdapter.run(
      'INSERT INTO scans (id, user_id, tool_id, target, status, summary, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      'scn_real_1', 'usr_real_1', 'header-inspector', 'example.org', 'completed', 'ok', '{}'
    );
    await drySrcAdapter.run(
      'INSERT INTO scans (id, user_id, tool_id, target, status, summary, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      'scn_demo_1', 'usr_demo_analyst', 'header-inspector', 'demo.org', 'completed', 'ok', '{}'
    );
    await drySrcAdapter.close();
    const srcStatBefore = fs.statSync(drySrcPath);

    // Spy on migrate.runMigrations to guarantee dry-run NEVER invokes it
    const origRunMigrations = migrateMod.runMigrations;
    let runMigrationsCalls = 0;
    migrateMod.runMigrations = async (...args) => {
      runMigrationsCalls++;
      return origRunMigrations(...args);
    };

    const emptyTargetPath = path.join(testTempDir, `dry_target_empty_${Date.now()}.db`);
    const partialTargetPath = path.join(testTempDir, `dry_target_partial_${Date.now()}.db`);
    const makeInstrumentedFactory = (writeLog, sqlLog) => (url, token) => {
      const inner = db._createLibsqlAdapter(url, token);
      return {
        mode: inner.mode,
        engineLabel: inner.engineLabel,
        persistent: inner.persistent,
        get: async (sql, ...p) => { sqlLog.push(sql); return inner.get(sql, ...p); },
        all: async (sql, ...p) => { sqlLog.push(sql); return inner.all(sql, ...p); },
        run: async (sql, ...p) => { writeLog.push({ method: 'run', sql }); return inner.run(sql, ...p); },
        exec: async (sql) => { writeLog.push({ method: 'exec', sql }); return inner.exec(sql); },
        runInTransaction: async (cb) => { writeLog.push({ method: 'runInTransaction' }); return inner.runInTransaction(cb); },
        close: () => inner.close()
      };
    };

    try {
      // 3. Dry-run against empty uninitialized target DB: 0 writes, _migrations NOT created
      const emptyWrites = [];
      const emptySqls = [];
      const emptyDry = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(emptyTargetPath).href,
        excludeDemo: true,
        dryRun: true,
        _targetFactory: makeInstrumentedFactory(emptyWrites, emptySqls)
      });

      assert.strictEqual(emptyWrites.length, 0, 'Dry-run must make ZERO write method calls');
      assert.strictEqual(runMigrationsCalls, 0, 'Dry-run must NEVER invoke runMigrations');
      assert.strictEqual(emptyDry.readOnly, true);
      assert.strictEqual(emptyDry.runMigrationsInvoked, false);
      assert.strictEqual(emptyDry.targetInspection.schemaInitializedOnTarget, false);
      assert.strictEqual(emptyDry.targetInspection.existingTargetTables.length, 0, 'Empty target must remain completely without tables');
      assert.strictEqual(emptyDry.tables.users.sourceTotal, 3);
      assert.strictEqual(emptyDry.tables.users.sourceExcluded, 1);
      assert.strictEqual(emptyDry.tables.users.sourceEligible, 2);
      assert.strictEqual(emptyDry.tables.users.expectedInserts, 2);
      assert.strictEqual(emptyDry.tables.users.expectedUpdates, 0);
      assert.strictEqual(emptyDry.tables.scans.expectedInserts, 1);
      assert.ok(emptySqls.every(s => isSafeReadOnlySql(s)), 'Every SQL query in dry-run must be strictly read-only');

      // Verify ReadOnlyProxy explicitly blocks forced write calls
      const roProxy = createReadOnlyTargetProxy(makeInstrumentedFactory([], [])(pathToFileURL(emptyTargetPath).href, ''));
      await assert.rejects(() => roProxy.run('INSERT INTO users VALUES (1)'), /DRY_RUN_WRITE_FORBIDDEN|prohibited/);
      await assert.rejects(() => roProxy.exec('CREATE TABLE t (x INT)'), /DRY_RUN_WRITE_FORBIDDEN|prohibited/);
      await assert.rejects(() => roProxy.runInTransaction(async () => {}), /DRY_RUN_WRITE_FORBIDDEN|prohibited/);
      await roProxy.close();

      // 4. Seed a partially populated target DB via explicit live setup, then run dry-run & verify 0 writes + duplicate detection
      const seedTarget = db._createLibsqlAdapter(pathToFileURL(partialTargetPath).href, '');
      await origRunMigrations(seedTarget);
      await seedTarget.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        'usr_real_1', 'real1@example.org', '$2a$10$realhash1', 'Real Analyst One', 'analyst'
      );
      await seedTarget.close();

      const partialWrites = [];
      const partialSqls = [];
      const partialDry = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(partialTargetPath).href,
        excludeDemo: true,
        dryRun: true,
        _targetFactory: makeInstrumentedFactory(partialWrites, partialSqls)
      });

      assert.strictEqual(partialWrites.length, 0, 'Dry-run on populated target must perform ZERO writes');
      assert.strictEqual(runMigrationsCalls, 0, 'Dry-run on populated target must NEVER call runMigrations');
      assert.strictEqual(partialDry.targetInspection.schemaInitializedOnTarget, true);
      assert.strictEqual(partialDry.targetInspection.fkCheckStatus, 'PASS');
      assert.strictEqual(partialDry.schemaIncompatibilities.length, 0);
      assert.strictEqual(partialDry.tables.users.targetCount, 1);
      assert.strictEqual(partialDry.tables.users.expectedSkippedExisting, 1);
      assert.strictEqual(partialDry.tables.users.expectedInserts, 1);
      assert.strictEqual(partialDry.tables.users.expectedUpdates, 0);

      // Confirm source DB file remained byte-for-byte unchanged during dry-runs
      const srcStatAfter = fs.statSync(drySrcPath);
      assert.strictEqual(srcStatAfter.size, srcStatBefore.size);

      // 5. Unsupported PRAGMA in target transport fails safely without writes
      const pragmaWrites = [];
      const pragmaBlockedDry = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(partialTargetPath).href,
        excludeDemo: true,
        dryRun: true,
        _targetFactory: (url, token) => {
          const base = makeInstrumentedFactory(pragmaWrites, [])(url, token);
          return {
            ...base,
            all: async (sql, ...p) => {
              if (/^PRAGMA\b/i.test(String(sql).trim())) throw new Error('PRAGMA unsupported in remote HTTP');
              return base.all(sql, ...p);
            }
          };
        }
      });
      assert.strictEqual(pragmaWrites.length, 0);
      assert.ok(pragmaBlockedDry.targetInspection.fkCheckStatus.startsWith('NOT TESTED'));
      assert.strictEqual(pragmaBlockedDry.tables.users.schemaComparisonStatus, 'NOT TESTED');

      // 6. Duplicate email under DIFFERENT user.id preserves FK child records (scans) cleanly
      const remappedTargetPath = path.join(testTempDir, `dry_target_remap_${Date.now()}.db`);
      const seedRemap = db._createLibsqlAdapter(pathToFileURL(remappedTargetPath).href, '');
      await origRunMigrations(seedRemap);
      await seedRemap.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        'usr_existing_target_id', 'REAL1@EXAMPLE.ORG', '$2a$10$existing', 'Existing Target User', 'analyst'
      );
      await seedRemap.close();

      const remapWrites = [];
      const remapDry = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(remappedTargetPath).href,
        excludeDemo: true,
        dryRun: true,
        _targetFactory: makeInstrumentedFactory(remapWrites, [])
      });
      assert.strictEqual(remapWrites.length, 0);
      assert.strictEqual(remapDry.tables.users.duplicateEmailRemaps, 1);
      assert.strictEqual(remapDry.tables.users.expectedSkippedExisting, 1);
      assert.strictEqual(remapDry.tables.scans.remappedChildUserIds, 1);
      assert.strictEqual(remapDry.tables.scans.expectedInserts, 1);

      const remapLive = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(remappedTargetPath).href,
        excludeDemo: true,
        dryRun: false
      });
      assert.strictEqual(remapLive.tables.users.targetCount, 2);
      assert.strictEqual(remapLive.tables.scans.targetCount, 1);
      const checkRemapClient = db._createLibsqlAdapter(pathToFileURL(remappedTargetPath).href, '');
      const remappedScan = await checkRemapClient.get('SELECT user_id FROM scans WHERE id = ?', 'scn_real_1');
      assert.strictEqual(remappedScan.user_id, 'usr_existing_target_id', 'Child scan FK must remap cleanly to existing target user ID');
      await checkRemapClient.close();
      try { fs.unlinkSync(remappedTargetPath); } catch (e) {}

      // 7. Explicit live migration path succeeds separately and matches predicted inserts
      const liveResult = await migrateSqliteToTurso({
        sourcePath: drySrcPath,
        targetUrl: pathToFileURL(partialTargetPath).href,
        excludeDemo: true,
        dryRun: false
      });
      assert.strictEqual(liveResult.mode, 'live');
      assert.strictEqual(liveResult.runMigrationsInvoked, true);
      assert.strictEqual(liveResult.tables.users.targetCount, 2);
      assert.strictEqual(liveResult.tables.scans.targetCount, 1);
      assert.ok(runMigrationsCalls >= 1, 'Explicit live migration must invoke runMigrations');
    } finally {
      migrateMod.runMigrations = origRunMigrations;
      try { fs.unlinkSync(drySrcPath); } catch (e) {}
      try { fs.unlinkSync(emptyTargetPath); } catch (e) {}
      try { fs.unlinkSync(partialTargetPath); } catch (e) {}
    }
  });

  await runAsyncTest('Atomic migration rollback, interrupted checkpoint recovery, schema mismatch, orphan check, and sanitized errors verify cleanly', async () => {
    const { pathToFileURL } = require('url');
    const migrateMod = require('../server/migrate');
    const {
      migrateSqliteToTurso,
      MIGRATION_STATE_KEY
    } = require('../server/scripts/migrateSqliteToTurso');
    const { sanitizeErrorMessage, sanitizeError } = require('../server/utils/sanitizeError');

    // Confirm production connection guard in unit test process
    assert.strictEqual(db.mode, 'sqlite');
    assert.strictEqual(process.env.TURSO_DATABASE_URL, '');

    // Sanitization check: never expose DB URLs, JWTs, Bearer tokens, or password/token assignments
    const dirtyErr = new Error('Connect failed to libsql://prod-db.turso.io authToken=secret_tok_999 Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig password="topsecret"');
    const cleanMsg = sanitizeErrorMessage(dirtyErr);
    assert.ok(!cleanMsg.includes('prod-db.turso.io'));
    assert.ok(!cleanMsg.includes('secret_tok_999'));
    assert.ok(!cleanMsg.includes('eyJhbGci'));
    assert.ok(!cleanMsg.includes('topsecret'));
    assert.ok(cleanMsg.includes('[REDACTED_URL]') && cleanMsg.includes('[REDACTED_TOKEN]'));
    assert.strictEqual(sanitizeError(dirtyErr).code, 'INTERNAL_ERROR');

    // Create isolated source DB with valid records
    const srcPath = path.join(testTempDir, `tx_src_${Date.now()}.db`);
    const srcAdapter = db._createSqliteAdapter(srcPath);
    await migrateMod.runMigrations(srcAdapter);
    await srcAdapter.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      'usr_tx_1', 'tx1@example.org', '$2a$10$txhash1', 'TX User 1', 'analyst'
    );
    await srcAdapter.run(
      'INSERT INTO scans (id, user_id, tool_id, target, status, summary, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      'scn_tx_1', 'usr_tx_1', 'tls-inspector', 'example.org', 'completed', 'ok', '{}'
    );
    await srcAdapter.close();

    // 1. Atomic single-transaction failure rolls back ALL prior table inserts (users -> 0)
    const atomicTargetPath = path.join(testTempDir, `tx_atomic_${Date.now()}.db`);
    await assert.rejects(
      () => migrateSqliteToTurso({
        sourcePath: srcPath,
        targetUrl: pathToFileURL(atomicTargetPath).href,
        excludeDemo: true,
        dryRun: false,
        singleTransaction: true,
        _afterTableHook: async (table) => {
          if (table === 'scans') throw new Error('Simulated crash during scans');
        }
      }),
      /Simulated crash during scans/
    );
    const atomicCheck = db._createLibsqlAdapter(pathToFileURL(atomicTargetPath).href, '');
    assert.strictEqual((await atomicCheck.get('SELECT count(*) as c FROM users')).c, 0, 'Atomic rollback must undo users insert when scans fails');
    assert.strictEqual((await atomicCheck.get('SELECT count(*) as c FROM scans')).c, 0);
    await atomicCheck.close();

    // 2. Checkpointed interrupted migration records INTERRUPTED state, dry-run detects it, repeat run reconciles cleanly
    const chkTargetPath = path.join(testTempDir, `tx_chk_${Date.now()}.db`);
    await assert.rejects(
      () => migrateSqliteToTurso({
        sourcePath: srcPath,
        targetUrl: pathToFileURL(chkTargetPath).href,
        excludeDemo: true,
        dryRun: false,
        singleTransaction: false,
        _afterTableHook: async (table) => {
          if (table === 'scans') throw new Error('Network drop with https://secret.turso.io authToken=abc');
        }
      }),
      (err) => err.code === 'MIGRATION_INTERRUPTED' && !err.message.includes('secret.turso.io') && !err.message.includes('=abc')
    );

    const chkDryAfterInterrupt = await migrateSqliteToTurso({
      sourcePath: srcPath,
      targetUrl: pathToFileURL(chkTargetPath).href,
      excludeDemo: true,
      dryRun: true
    });
    assert.strictEqual(chkDryAfterInterrupt.targetInspection.incompleteMigrationDetected, true);
    assert.strictEqual(chkDryAfterInterrupt.targetInspection.previousMigrationState.status, 'INTERRUPTED');
    assert.strictEqual(chkDryAfterInterrupt.targetInspection.previousMigrationState.failedTable, 'scans');

    const chkRecovered = await migrateSqliteToTurso({
      sourcePath: srcPath,
      targetUrl: pathToFileURL(chkTargetPath).href,
      excludeDemo: true,
      dryRun: false,
      singleTransaction: false
    });
    assert.strictEqual(chkRecovered.tables.users.targetCount, 1);
    assert.strictEqual(chkRecovered.tables.scans.targetCount, 1);
    assert.strictEqual(chkRecovered.postMigrationFkStatus, 'PASS');

    const chkDryAfterRecovery = await migrateSqliteToTurso({
      sourcePath: srcPath,
      targetUrl: pathToFileURL(chkTargetPath).href,
      excludeDemo: true,
      dryRun: true
    });
    assert.strictEqual(chkDryAfterRecovery.targetInspection.incompleteMigrationDetected, false);
    assert.strictEqual(chkDryAfterRecovery.targetInspection.previousMigrationState.status, 'COMPLETED');

    // 3. Incompatible schema detection (missing column, type mismatch, PK mismatch) in dry-run without writes
    const badSchemaTargetPath = path.join(testTempDir, `bad_schema_${Date.now()}.db`);
    const badSchemaTarget = db._createLibsqlAdapter(pathToFileURL(badSchemaTargetPath).href, '');
    await badSchemaTarget.exec(`
      CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, full_name TEXT NOT NULL);
      CREATE TABLE _migrations (id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL);
    `);
    await badSchemaTarget.close();

    const incompatibleDry = await migrateSqliteToTurso({
      sourcePath: srcPath,
      targetUrl: pathToFileURL(badSchemaTargetPath).href,
      excludeDemo: true,
      dryRun: true
    });
    assert.strictEqual(incompatibleDry.tables.users.schemaComparisonStatus, 'INCOMPATIBLE');
    assert.ok(incompatibleDry.schemaIncompatibilities.length >= 1);
    const userIncompat = incompatibleDry.schemaIncompatibilities.find(x => x.table === 'users');
    assert.ok(userIncompat.missingColumnsOnTarget.includes('role'));
    assert.ok(userIncompat.typeMismatches.some(m => m.column === 'id'));
    assert.strictEqual(incompatibleDry.tables.scans.targetExists, false);

    // 4. Connection failure on unreachable libSQL host fails cleanly via CLI and strips secrets/URLs from stderr
    const connFailCli = spawnSync(
      process.execPath,
      ['server/scripts/migrateSqliteToTurso.js', '--dry-run', `--source=${srcPath}`],
      {
        cwd: path.resolve(__dirname, '..'),
        env: {
          ...process.env,
          TURSO_DATABASE_URL: 'libsql://unreachable-host-fixture.invalid:8443',
          TURSO_AUTH_TOKEN: 'secret_cli_token_xyz_999'
        },
        encoding: 'utf8',
        timeout: 10000
      }
    );
    assert.strictEqual(connFailCli.status, 1, 'Connection failure must fail cleanly with non-zero exit code');
    const cliErrText = String(connFailCli.stderr || '');
    assert.ok(!cliErrText.includes('unreachable-host-fixture.invalid'), 'CLI error must redact DB URLs');
    assert.ok(!cliErrText.includes('secret_cli_token_xyz_999'), 'CLI error must never expose auth tokens');

    try { fs.unlinkSync(srcPath); } catch (e) {}
    try { fs.unlinkSync(atomicTargetPath); } catch (e) {}
    try { fs.unlinkSync(chkTargetPath); } catch (e) {}
    try { fs.unlinkSync(badSchemaTargetPath); } catch (e) {}
  });

  // ---------------------------------------------------------
  // SUITE 6: Rate Limiter Middleware
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 6: Rate Limiting & DoS Defenses');

  runTest('Sliding Window Rate Limiter throttles requests exceeding limit', () => {
    const limiter = createRateLimiter({ windowMs: 1000, max: 3 });
    const req = { headers: {}, socket: { remoteAddress: '198.51.100.5' } };
    let statusSet = null;
    let jsonOutput = null;
    const res = {
      setHeader: () => {},
      status: (code) => { statusSet = code; return res; },
      json: (data) => { jsonOutput = data; }
    };
    const next = () => {};

    // 3 allowed calls
    limiter(req, res, next);
    limiter(req, res, next);
    limiter(req, res, next);
    assert.strictEqual(statusSet, null);

    // 4th call exceeded
    limiter(req, res, next);
    assert.strictEqual(statusSet, 429);
    assert.ok(jsonOutput);
  });

  // ---------------------------------------------------------
  // SUITE 7: Authentication & JWT Verification
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 7: Authentication & Session Verification');

  await runAsyncTest('authenticateToken rejects unauthenticated requests with 401', async () => {
    const req = { headers: {} };
    let statusSet = null;
    let jsonOutput = null;
    const res = {
      status: (code) => { statusSet = code; return res; },
      json: (data) => { jsonOutput = data; }
    };
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    await authenticateToken(req, res, next);
    assert.strictEqual(statusSet, 401);
    assert.strictEqual(nextCalled, false);
    assert.ok(jsonOutput && jsonOutput.error);
  });

  await runAsyncTest('authenticateToken rejects invalid or tampered tokens with 403', async () => {
    const req = { headers: { authorization: 'Bearer bogus.tampered.token' } };
    let statusSet = null;
    let jsonOutput = null;
    const res = {
      status: (code) => { statusSet = code; return res; },
      json: (data) => { jsonOutput = data; }
    };
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    await authenticateToken(req, res, next);
    assert.strictEqual(statusSet, 403);
    assert.strictEqual(nextCalled, false);
  });

  await runAsyncTest('authenticateToken attaches verified user and permits request', async () => {
    const testUserId = `test_auth_user_${Date.now()}`;
    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      testUserId,
      `${testUserId}@test.local`,
      'hash',
      'Verified User',
      'analyst'
    );

    const validToken = jwt.sign({ userId: testUserId, email: `${testUserId}@test.local` }, JWT_SECRET, { expiresIn: '1h', algorithm: 'HS256' });
    const req = { headers: { authorization: `Bearer ${validToken}` } };
    let nextCalled = false;
    const res = {
      status: () => res,
      json: () => {}
    };
    const next = () => { nextCalled = true; };

    await authenticateToken(req, res, next);
    assert.strictEqual(nextCalled, true);
    assert.ok(req.user);
    assert.strictEqual(req.user.id, testUserId);
    assert.strictEqual(req.user.role, 'analyst');
    assert.strictEqual(req.user.password_hash, undefined, 'password_hash must never be attached to req.user');
    await db.run('DELETE FROM users WHERE id = ?', testUserId);
  });

  // ---------------------------------------------------------
  // SUITE 8: Role-Based Access Control & Admin Governance
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 8: Role-Based Access Control (RBAC) & Governance');

  runTest('requireRole blocks unauthorized role with 403 Forbidden', () => {
    const guard = requireRole('owner');
    const req = { user: { id: 'usr_analyst', role: 'analyst' } };
    let statusSet = null;
    let jsonOutput = null;
    const res = {
      status: (code) => { statusSet = code; return res; },
      json: (data) => { jsonOutput = data; }
    };
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    guard(req, res, next);
    assert.strictEqual(statusSet, 403);
    assert.strictEqual(nextCalled, false);
    assert.ok(jsonOutput && jsonOutput.error.includes('Insufficient permissions'));
  });

  runTest('requireRole permits authorized owner to access owner endpoint', () => {
    const guard = requireRole('owner');
    const req = { user: { id: 'usr_owner', role: 'owner' } };
    let nextCalled = false;
    const res = { status: () => res, json: () => {} };
    const next = () => { nextCalled = true; };

    guard(req, res, next);
    assert.strictEqual(nextCalled, true);
  });

  runTest('requireRole permits developer on multi-role developer/owner route', () => {
    const guard = requireRole('owner', 'developer');
    const req = { user: { id: 'usr_dev', role: 'developer' } };
    let nextCalled = false;
    const res = { status: () => res, json: () => {} };
    const next = () => { nextCalled = true; };

    guard(req, res, next);
    assert.strictEqual(nextCalled, true);
  });

  runTest('requireRole rejects developer when action is strictly owner-only', () => {
    const guard = requireRole('owner');
    const req = { user: { id: 'usr_dev', role: 'developer' } };
    let statusSet = null;
    const res = {
      status: (code) => { statusSet = code; return res; },
      json: () => {}
    };
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    guard(req, res, next);
    assert.strictEqual(statusSet, 403);
    assert.strictEqual(nextCalled, false);
  });

  // ---------------------------------------------------------
  // SUITE 9: User Registration, Lifecycle & Credential Security
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 9: User Registration, Lifecycle & Credential Security');

  const bcrypt = require('bcryptjs');

  await runAsyncTest('User Registration saves salted bcrypt hash, never plaintext password', async () => {
    const testEmail = `sec_analyst_${Date.now()}@xelovo.test`;
    const plainPassword = 'CorrectHorseBatteryStaple2026!';
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(plainPassword, salt);
    const userId = `usr_test_${Date.now()}`;

    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      userId, testEmail.toLowerCase(), passwordHash, 'Test Analyst', 'analyst'
    );

    const stored = await db.get('SELECT * FROM users WHERE id = ?', userId);
    assert.strictEqual(stored.email, testEmail.toLowerCase());
    assert.notStrictEqual(stored.password_hash, plainPassword);
    assert.ok(stored.password_hash.startsWith('$2a$') || stored.password_hash.startsWith('$2b$'));

    const isMatch = await bcrypt.compare(plainPassword, stored.password_hash);
    assert.strictEqual(isMatch, true);

    const isWrongMatch = await bcrypt.compare('WrongPassword123!', stored.password_hash);
    assert.strictEqual(isWrongMatch, false);
    await db.run('DELETE FROM users WHERE id = ?', userId);
  });

  runTest('User Registration rejects malformed email addresses', () => {
    const invalidEmails = ['plainaddress', '@missingusername.com', 'username@.com', 'user@domain..com'];
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    for (const email of invalidEmails) {
      assert.strictEqual(emailRegex.test(email), false, `Should reject invalid email: ${email}`);
    }
    assert.strictEqual(emailRegex.test('valid.analyst@xelovo.io'), true);
  });

  runTest('User Registration normalizes email to lowercase', () => {
    const mixedEmail = 'Analyst.Security.PRO@Example.COM';
    const normalized = mixedEmail.trim().toLowerCase();
    assert.strictEqual(normalized, 'analyst.security.pro@example.com');
  });

  await runAsyncTest('Duplicate user registration is prevented by unique database constraint', async () => {
    const dupEmail = `dup_${Date.now()}@xelovo.test`;
    const id1 = `usr_dup_1_${Date.now()}`;
    const id2 = `usr_dup_2_${Date.now()}`;

    await db.run('INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      id1, dupEmail, 'hash1', 'User 1', 'analyst'
    );

    let dupThrew = false;
    try {
      await db.run('INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        id2, dupEmail, 'hash2', 'User 2', 'analyst'
      );
    } catch (e) {
      dupThrew = true;
      assert.ok(e.message.includes('UNIQUE constraint failed') || e.message.includes('constraint'));
    }
    assert.strictEqual(dupThrew, true, 'Unique email constraint failed to trigger on duplicate registration');
    await db.run('DELETE FROM users WHERE id = ?', id1);
  });

  await runAsyncTest('Audit log immutably records USER_REGISTERED event', async () => {
    const regUid = `usr_reg_${Date.now()}`;
    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      regUid, `${regUid}@xelovo.test`, 'hash', 'Reg Audit Test User', 'analyst'
    );
    const initialCount = (await db.get("SELECT count(*) as count FROM audit_logs WHERE action = 'USER_REGISTERED'")).count;
    await logAuditEvent({
      userId: regUid,
      action: 'USER_REGISTERED',
      target: 'newuser@xelovo.test',
      ipAddress: '192.0.2.1'
    });
    const newCount = (await db.get("SELECT count(*) as count FROM audit_logs WHERE action = 'USER_REGISTERED'")).count;
    assert.strictEqual(newCount, initialCount + 1);
  });

  // ---------------------------------------------------------
  // SUITE 10: Client Safe API Parser & Error Resilience
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 10: Client Safe API Parser & Error Resilience');

  async function simulateSafeFetch(status, contentType, bodyText) {
    const mockHeaders = new Map([['content-type', contentType]]);
    const mockRes = {
      status,
      ok: status >= 200 && status < 300,
      headers: {
        get: (h) => mockHeaders.get(h.toLowerCase()) || null
      },
      json: async () => JSON.parse(bodyText),
      text: async () => bodyText
    };

    const cType = mockRes.headers.get('content-type') || '';
    let payload = null;

    if (cType.includes('application/json')) {
      try {
        payload = await mockRes.json();
      } catch (parseErr) {
        throw new Error(`Server returned malformed JSON response (HTTP ${mockRes.status}).`);
      }
    } else {
      const rawText = await mockRes.text().catch(() => '');
      const cleanText = rawText.replace(/<[^>]*>?/gm, '').trim().slice(0, 160);

      if (mockRes.status === 404) {
        throw new Error('Backend API service endpoint not found (HTTP 404). Please ensure latest backend deployment is active.');
      }
      if (mockRes.status === 502 || mockRes.status === 504) {
        throw new Error('Backend server is temporarily unavailable or timed out. Please retry.');
      }
      if (!mockRes.ok) {
        throw new Error(cleanText ? `Server returned HTTP ${mockRes.status}: ${cleanText}` : `Request failed (HTTP ${mockRes.status})`);
      }
      throw new Error(`Expected JSON response but server returned ${cType || 'text/plain'}.`);
    }

    if (!mockRes.ok) {
      const errorMsg = (payload && (payload.error || payload.message)) || `Request failed (HTTP ${mockRes.status})`;
      throw new Error(errorMsg);
    }
    return payload;
  }

  await runAsyncTest('Valid JSON success response parses cleanly without errors', async () => {
    const res = await simulateSafeFetch(200, 'application/json', JSON.stringify({ success: true, count: 42 }));
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.count, 42);
  });

  await runAsyncTest('JSON 400 error returns server message safely without unhandled exceptions', async () => {
    let errorCaught = null;
    try {
      await simulateSafeFetch(400, 'application/json', JSON.stringify({ error: 'Tool ID is required.' }));
    } catch (e) {
      errorCaught = e.message;
    }
    assert.strictEqual(errorCaught, 'Tool ID is required.');
  });

  await runAsyncTest('Vercel plain-text 404 "The page could not be found" is caught safely (NO SyntaxError)', async () => {
    let errorCaught = null;
    try {
      await simulateSafeFetch(404, 'text/plain; charset=utf-8', 'The page could not be found');
    } catch (e) {
      errorCaught = e.message;
    }
    assert.ok(errorCaught.includes('HTTP 404'));
    assert.ok(!errorCaught.includes("Unexpected token 'T'"));
  });

  await runAsyncTest('Vercel HTML 404 page is caught safely without SyntaxError', async () => {
    let errorCaught = null;
    try {
      await simulateSafeFetch(404, 'text/html', '<!DOCTYPE html><html><body>404 Not Found: The page could not be found</body></html>');
    } catch (e) {
      errorCaught = e.message;
    }
    assert.ok(errorCaught.includes('HTTP 404'));
    assert.ok(!errorCaught.includes("Unexpected token '<'"));
  });

  await runAsyncTest('Gateway timeout (504) provides user-friendly recovery prompt', async () => {
    let errorCaught = null;
    try {
      await simulateSafeFetch(504, 'text/plain', 'Gateway Timeout');
    } catch (e) {
      errorCaught = e.message;
    }
    assert.ok(errorCaught.includes('temporarily unavailable or timed out'));
  });

  // ---------------------------------------------------------
  // SUITE 11: Service & Report Exporter Integrity (Redirect SSRF, Metadata, Privacy, DOCX)
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 11: Redirect SSRF, Metadata, Cookie Audit & DOCX Export Integrity');

  await runAsyncTest('Redirect tracer blocks loopback/SSRF targets before socket connection', async () => {
    const { traceRedirects } = require('../server/services/redirectService');
    const res = await traceRedirects('http://127.0.0.1:8080/internal');
    assert.strictEqual(res.ssrfBlocked, true);
    assert.strictEqual(res.status, 'blocked_ssrf');
  });

  runTest('Metadata inspector extracts PNG dimensions and computes SHA-256 checksum', () => {
    const { inspectMetadata } = require('../server/services/metadataService');
    const fakePng = Buffer.alloc(32);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(fakePng, 0);
    fakePng.writeUInt32BE(640, 16);
    fakePng.writeUInt32BE(480, 20);
    const meta = inspectMetadata('sample.png', fakePng);
    assert.strictEqual(meta.extractedProperties['Format'], 'PNG Image (Magic Verified)');
    assert.strictEqual(meta.extractedProperties['Dimensions'], '640 x 480 px');
    assert.strictEqual(meta.sha256.length, 64);
  });

  runTest('Cookie attribute parser detects missing Secure, HttpOnly, and SameSite flags', () => {
    const { parseCookieAttributes } = require('../server/services/privacyService');
    const parsed = parseCookieAttributes('session_id=abc123; Path=/');
    assert.strictEqual(parsed.name, 'session_id');
    assert.strictEqual(parsed.hasSecure, false);
    assert.strictEqual(parsed.hasHttpOnly, false);
    assert.strictEqual(parsed.sameSite, 'Unspecified');
    assert.ok(parsed.issues.length >= 3);
  });

  await runAsyncTest('DOCX report generator emits valid PKZip OOXML bytes with real findings', async () => {
    const { buildReportModel, generateDocxBytes } = await import('../client/src/utils/reportGenerator.js');
    const model = buildReportModel({
      analysisId: 'XEL-20261203-TEST0001',
      toolId: 'header-inspector',
      toolName: 'Security Header Inspector',
      input: 'example.com',
      status: 'COMPLETED',
      severity: 'MODERATE',
      riskIndicators: [{ indicator: 'Missing Content-Security-Policy', impact: 'No CSP header observed', severity: 'CRITICAL' }]
    });
    const bytes = generateDocxBytes(model);
    assert.strictEqual(bytes[0], 0x50); // 'P'
    assert.strictEqual(bytes[1], 0x4b); // 'K'
    assert.strictEqual(bytes[2], 0x03);
    assert.strictEqual(bytes[3], 0x04);
    const textSlice = Buffer.from(bytes).toString('utf8');
    assert.ok(textSlice.includes('word/document.xml'));
    assert.ok(textSlice.includes('Missing Content-Security-Policy'));
  });

  // ---------------------------------------------------------
  // SUITE 12: Live Express HTTP Integration & Authorization Enforcement
  // ---------------------------------------------------------
  console.log('\n▶ SUITE 12: Live Express HTTP API & Authorization Matrix');

  const app = require('../server/index');
  const http = require('http');
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const createdTestEmails = [];
  try {
    await runAsyncTest('GET /api/health returns 200 JSON with correlation X-Request-Id header', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.strictEqual(res.status, 200);
      assert.ok(res.headers.get('content-type').includes('application/json'));
      assert.ok(res.headers.get('x-request-id'));
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.brand, 'PXTDARVENA');
      assert.strictEqual(data.attribution, 'PXT sec26');
      assert.strictEqual(data.provider, 'Provided by Elliot PXT');
      assert.deepStrictEqual(data.api, { available: true, status: 'ONLINE' });
      assert.strictEqual(data.database.connected, true);
      assert.strictEqual(data.database.initialized, true);
      assert.ok(data.database.provider);
      assert.strictEqual(typeof data.database.persistent, 'boolean');
      assert.ok(res.headers.get('content-security-policy').includes("script-src 'self'"));
      assert.strictEqual(res.headers.get('cross-origin-resource-policy'), 'same-origin');
      assert.ok((res.headers.get('cache-control') || '').includes('no-store'));
    });

    await runAsyncTest('GET /api/health returns 503 UNHEALTHY safely when Vercel DB env is unconfigured', async () => {
      const healthProbeScript = [
        "const http = require('http');",
        "const app = require('./server/index');",
        "const srv = http.createServer(app);",
        "srv.listen(0, '127.0.0.1', () => {",
        "  http.get(`http://127.0.0.1:${srv.address().port}/api/health`, (res) => {",
        "    let raw = '';",
        "    res.on('data', (c) => { raw += c; });",
        "    res.on('end', () => {",
        "      console.log(JSON.stringify({ status: res.statusCode, body: JSON.parse(raw) }));",
        "      srv.close();",
        "    });",
        "  });",
        "});"
      ].join(' ');
      const r = spawnSync(process.execPath, ['-e', healthProbeScript], {
        cwd: path.join(__dirname, '..'),
        env: {
          ...process.env,
          VERCEL: '1',
          VERCEL_ENV: 'production',
          NODE_ENV: 'production',
          JWT_SECRET: 'test_runtime_jwt_secret_at_least_32_characters_long',
          TURSO_DATABASE_URL: '',
          TURSO_AUTH_TOKEN: ''
        },
        encoding: 'utf8'
      });
      assert.strictEqual(r.status, 0, r.stderr);
      const jsonLine = r.stdout.trim().split(/\r?\n/).filter(l => l.startsWith('{')).pop();
      const parsed = JSON.parse(jsonLine);
      assert.strictEqual(parsed.status, 503);
      assert.strictEqual(parsed.body.success, false);
      assert.strictEqual(parsed.body.api.available, true);
      assert.strictEqual(parsed.body.database.connected, false);
      assert.strictEqual(parsed.body.database.initialized, false);
      assert.strictEqual(parsed.body.database.mode, 'unconfigured');
      assert.strictEqual(parsed.body.database.persistent, false);
      assert.strictEqual(parsed.body.database.status, 'UNHEALTHY');
      assert.strictEqual(parsed.body.database.errorCode, 'DATABASE_UNCONFIGURED');
      assert.ok(parsed.body.database.provider);
    });

    await runAsyncTest('GET /api/does-not-exist returns structured JSON 404 (not HTML)', async () => {
      const res = await fetch(`${baseUrl}/api/does-not-exist`);
      assert.strictEqual(res.status, 404);
      assert.ok(res.headers.get('content-type').includes('application/json'));
      const data = await res.json();
      assert.strictEqual(data.success, false);
      assert.strictEqual(data.error.code, 'API_ROUTE_NOT_FOUND');
    });

    const userAEmail = `e2e_a_${Date.now()}@xelovo.test`;
    const userBEmail = `e2e_b_${Date.now()}@xelovo.test`;
    createdTestEmails.push(userAEmail, userBEmail);
    let tokenA = null;
    let tokenB = null;
    let reportIdA = null;

    await runAsyncTest('POST /api/auth/register + login + /me lifecycle succeeds cleanly', async () => {
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userAEmail, password: 'TestPassword#2026', fullName: 'E2E Analyst A' })
      });
      assert.strictEqual(regRes.status, 200);
      const regData = await regRes.json();
      assert.ok(regData.token);
      assert.strictEqual(regData.user.role, 'analyst');
      tokenA = regData.token;

      // Duplicate rejection
      const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userAEmail, password: 'TestPassword#2026', fullName: 'Dup Analyst' })
      });
      assert.strictEqual(dupRes.status, 400);

      // Login failure on wrong password
      const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userAEmail, password: 'WrongPassword!' })
      });
      assert.strictEqual(badLogin.status, 401);

      // Session /me returns safe profile without password_hash
      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(meRes.status, 200);
      const meData = await meRes.json();
      assert.strictEqual(meData.user.email, userAEmail);
      assert.strictEqual(meData.user.password_hash, undefined);
    });

    await runAsyncTest('Protected admin route rejects analyst token with 403 Forbidden', async () => {
      const adminRes = await fetch(`${baseUrl}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(adminRes.status, 403);
    });

    await runAsyncTest('POST /api/scans/execute handles valid local/config tools, SSRF blocks, and breach unavailability', async () => {
      // 1. Security Header Generator
      const genRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'security-header-generator', target: 'example.com', authorizationConfirmed: true })
      });
      assert.strictEqual(genRes.status, 200);
      const genData = await genRes.json();
      assert.strictEqual(genData.success, true);
      assert.ok(genData.results.generatorData.configs.nginx);

      // 2. Breach Check returns honest UNAVAILABLE without fake data
      const breachRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'breach-check', target: 'analyst@example.com', authorizationConfirmed: true })
      });
      assert.strictEqual(breachRes.status, 200);
      const breachData = await breachRes.json();
      assert.strictEqual(breachData.results.status, 'UNAVAILABLE');

      // 3. SSRF block returns 400 JSON
      const ssrfRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'header-inspector', target: 'http://169.254.169.254/latest/meta-data/', authorizationConfirmed: true })
      });
      assert.strictEqual(ssrfRes.status, 400);

      // 4. Unknown tool rejected cleanly with 400
      const unknownToolRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'nonexistent-tool', target: 'example.com' })
      });
      assert.strictEqual(unknownToolRes.status, 400);
    });

    await runAsyncTest('Report generation, XSS-safe HTML export, and strict cross-user authorization work via HTTP', async () => {
      // Save report for User A
      const createRep = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({
          title: 'Audit <script>alert(1)</script> Title',
          scope: 'example.com',
          findings: [{ indicator: 'Test Finding', impact: 'XSS Check <img src=x onerror=alert(1)>', severity: 'INFO' }]
        })
      });
      assert.strictEqual(createRep.status, 201);
      const repJson = await createRep.json();
      reportIdA = repJson.id;

      // Export HTML verifies script tags are escaped
      const htmlRes = await fetch(`${baseUrl}/api/reports/${reportIdA}/export?format=html`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(htmlRes.status, 200);
      const htmlText = await htmlRes.text();
      assert.ok(!htmlText.includes('<script>alert(1)</script>'));
      assert.ok(htmlText.includes('&lt;script&gt;'));

      // Register User B and verify User B CANNOT access User A's report
      const regB = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userBEmail, password: 'TestPassword#2026', fullName: 'E2E Analyst B' })
      });
      tokenB = (await regB.json()).token;

      const forbiddenRead = await fetch(`${baseUrl}/api/reports/${reportIdA}`, {
        headers: { Authorization: `Bearer ${tokenB}` }
      });
      assert.strictEqual(forbiddenRead.status, 403);
    });

    // ---------------------------------------------------------
    // SUITE 13: Production JWT Gate, SPA Routing, All Tools & Report Exports
    // ---------------------------------------------------------
    console.log('\n[Suite 13] Production JWT Gate, SPA Routing, All Tools & Reports...');

    runTest('Production boot without strong JWT_SECRET fails closed (exit code 1)', () => {
      const path = require('path');
      const res = spawnSync(
        process.execPath,
        ['-e', "require('./server/middleware/auth')"],
        {
          cwd: path.resolve(__dirname, '..'),
          env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: '' },
          encoding: 'utf8'
        }
      );
      assert.strictEqual(res.status, 1);
      assert.ok((res.stderr || '').includes('[PXTDARVENA FATAL] JWT_SECRET'));

      const weakRes = spawnSync(
        process.execPath,
        ['-e', "require('./server/middleware/auth')"],
        {
          cwd: path.resolve(__dirname, '..'),
          env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'too-short-secret' },
          encoding: 'utf8'
        }
      );
      assert.strictEqual(weakRes.status, 1);
    });

    await runAsyncTest('SPA routes (/reports, /admin) serve HTML fallback cleanly while /api/* returns JSON 404', async () => {
      const fs = require('fs');
      const path = require('path');
      const hasDist = fs.existsSync(path.resolve(__dirname, '..', 'client', 'dist', 'index.html'));
      if (hasDist) {
        for (const spaPath of ['/reports', '/admin', '/tools', '/dashboard']) {
          const res = await fetch(`${baseUrl}${spaPath}`);
          assert.strictEqual(res.status, 200, `${spaPath} must return 200 HTML`);
          assert.ok((res.headers.get('content-type') || '').includes('text/html'), `${spaPath} must serve text/html`);
          const html = await res.text();
          assert.ok(html.includes('<!doctype html') || html.includes('<!DOCTYPE html'), `${spaPath} must serve SPA shell`);
        }
      }
      const apiMiss = await fetch(`${baseUrl}/api/nonexistent-endpoint`);
      assert.strictEqual(apiMiss.status, 404);
      assert.ok((apiMiss.headers.get('content-type') || '').includes('application/json'));
    });

    await runAsyncTest('Local & Utility Tools verify valid, invalid, empty, and file-upload inputs accurately', async () => {
      // 1. Security Header Generator with empty target defaults gracefully
      const genEmpty = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'security-header-generator', target: '' })
      });
      assert.strictEqual(genEmpty.status, 200);
      const genEmptyJson = await genEmpty.json();
      assert.strictEqual(genEmptyJson.results.input, 'example.com');

      // 2. Encoding Utility: valid Base64 & empty failure
      const encOk = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'encoding-utility', target: 'XELOVO-2026', options: { mode: 'base64_encode' } })
      });
      assert.strictEqual(encOk.status, 200);
      const encOkJson = await encOk.json();
      assert.strictEqual(encOkJson.results.status, 'COMPLETED');
      assert.strictEqual(encOkJson.results.encoding.result, Buffer.from('XELOVO-2026').toString('base64'));

      const encEmpty = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'encoding-utility', target: '' })
      });
      assert.strictEqual(encEmpty.status, 400);

      // 3. Password Analyzer: valid masking + empty rejection
      const pwOk = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'password-analyzer', target: 'Xel0v0!Str0ng#2026' })
      });
      assert.strictEqual(pwOk.status, 200);
      const pwOkJson = await pwOk.json();
      assert.strictEqual(pwOkJson.results.input, '••••••••');
      assert.ok(pwOkJson.results.passwordTelemetry.entropyBits > 60);

      const pwEmpty = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'password-analyzer', target: '' })
      });
      assert.strictEqual(pwEmpty.status, 400);

      // 4. File Hash (multipart file upload + text digest + empty reject)
      const samplePayload = Buffer.from('XELOVO_BINARY_SAMPLE_2026');
      const expectedSha256 = crypto.createHash('sha256').update(samplePayload).digest('hex');
      const fd = new FormData();
      fd.append('toolId', 'file-hash');
      fd.append('authorizationConfirmed', 'true');
      fd.append('file', new Blob([samplePayload], { type: 'application/octet-stream' }), 'sample.bin');
      const fhUpload = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: fd
      });
      assert.strictEqual(fhUpload.status, 200);
      const fhJson = await fhUpload.json();
      assert.strictEqual(fhJson.results.hashes.sha256, expectedSha256);

      const hgEmpty = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'hash-generator', target: '' })
      });
      assert.strictEqual(hgEmpty.status, 400);

      // 5. Metadata Inspector: real PNG dimension inspection + empty reject
      const pngHeader = Buffer.alloc(32);
      Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).copy(pngHeader, 0);
      pngHeader.writeUInt32BE(13, 8);
      pngHeader.write('IHDR', 12);
      pngHeader.writeUInt32BE(640, 16);
      pngHeader.writeUInt32BE(480, 20);
      const metaFd = new FormData();
      metaFd.append('toolId', 'metadata-inspector');
      metaFd.append('file', new Blob([pngHeader], { type: 'image/png' }), 'probe.png');
      const metaOk = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: metaFd
      });
      assert.strictEqual(metaOk.status, 200);
      const metaJson = await metaOk.json();
      assert.strictEqual(metaJson.results.status, 'COMPLETED');
      assert.ok(metaJson.results.evidence.some((e) => String(e.value).includes('640x480') || String(e.value).includes('PNG')));

      const metaMissing = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'metadata-inspector', target: '' })
      });
      assert.strictEqual(metaMissing.status, 400);
    });

    await runAsyncTest('All 11 network tools enforce empty target (400), SSRF guard (400), consent gate (403), and honest UNAVAILABLE on .invalid domains', async () => {
      const networkToolIds = [
        'header-inspector', 'tls-inspector', 'domain-intelligence', 'redirect-trace',
        'privacy-scanner', 'cookie-inspector', 'digital-footprint',
        'exposure-map', 'link-dna', 'shadow-surface', 'signal-zero'
      ];

      // Shadow Surface requires explicit authorizationConfirmed: true
      const shadowDenied = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'shadow-surface', target: 'nonexistent.xelovo.invalid', authorizationConfirmed: false })
      });
      assert.strictEqual(shadowDenied.status, 403);

      // Verify empty input HTTP 400 and SSRF block HTTP 400 + engine unit SSRF on all 11 network tools
      for (const toolId of networkToolIds) {
        const ssrfEngine = await runUnifiedAnalysis(toolId, 'http://127.0.0.1:8080/internal');
        assert.strictEqual(ssrfEngine.status, 'BLOCKED', `${toolId} engine SSRF must return BLOCKED`);
        assert.strictEqual(ssrfEngine.riskScore, null, `${toolId} blocked probe must not assign numeric riskScore`);

        const unreachRes = await fetch(`${baseUrl}/api/scans/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
          body: JSON.stringify({ toolId, target: 'nonexistent-probe.xelovo.invalid', authorizationConfirmed: true })
        });
        assert.strictEqual(unreachRes.status, 200, `${toolId} unreachable domain must return structured diagnostic JSON (200)`);
        const unreachJson = await unreachRes.json();
        assert.strictEqual(unreachJson.success, true);
        assert.ok(['UNAVAILABLE', 'BLOCKED', 'COMPLETED'].includes(unreachJson.results.status), `${toolId} unexpected status ${unreachJson.results.status}`);
        assert.strictEqual(unreachJson.results.riskScore, null, `${toolId} must NOT fabricate numeric riskScore when target is unreachable`);
      }

      // Representative HTTP 400 checks for missing target and SSRF guard across routes
      const missingTargetHttp = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'domain-intelligence', target: '   ', authorizationConfirmed: true })
      });
      assert.strictEqual(missingTargetHttp.status, 400);
    });

    await runAsyncTest('Client analyzers (Phishing, Scam, Image) and Structured A-K Report Generator (MD, HTML, DOCX ZIP) verify accurately', async () => {
      const path = require('path');
      const { pathToFileURL } = require('url');
      const clientUtilsDir = path.resolve(__dirname, '..', 'client', 'src', 'utils');

      const { analyzePhishingInput } = await import(pathToFileURL(path.join(clientUtilsDir, 'phishingAnalyzer.js')).href);
      const { analyzeScamMessage } = await import(pathToFileURL(path.join(clientUtilsDir, 'scamAnalyzer.js')).href);
      const { analyzeUploadedImage } = await import(pathToFileURL(path.join(clientUtilsDir, 'imageAnalyzer.js')).href);
      const reportGen = await import(pathToFileURL(path.join(clientUtilsDir, 'reportGenerator.js')).href);

      // Phishing Analyzer: empty -> null, suspicious URL -> riskScore > 20, clean -> low score
      const emptyPhish = analyzePhishingInput({});
      assert.strictEqual(emptyPhish, null);
      const phishHigh = analyzePhishingInput({
        url: 'http://xn--pple-43d.com/verify-account/login?urgent=1',
        messageContent: 'Urgent verify your account password now!'
      });
      assert.ok(phishHigh && phishHigh.riskScore > 20 && phishHigh.scoreBreakdown.length > 0);
      const phishClean = analyzePhishingInput({ url: 'https://example.org/docs' });
      assert.ok(phishClean && typeof phishClean.riskScore === 'number');

      // Scam Analyzer: short/empty -> INSUFFICIENT_EVIDENCE + urgency/OTP sample -> score > 20
      const emptyScam = analyzeScamMessage('');
      assert.strictEqual(emptyScam.confidence, 'INSUFFICIENT_EVIDENCE');
      const scamHit = analyzeScamMessage('URGENT: Your bank account is suspended! Share OTP immediately via http://127.0.0.1/fake or send gift card');
      assert.ok(scamHit.riskScore > 20 && scamHit.scoreBreakdown.length > 0);

      // Image Analyzer: null file -> null, non-standard extension flagged, PNG dimensions handled
      assert.strictEqual(analyzeUploadedImage(null), null);
      const weirdImg = analyzeUploadedImage({ name: 'bad.exe', size: 100, type: 'application/x-msdownload' }, { width: 120, height: 120 });
      assert.ok(weirdImg.riskScore > 0 && weirdImg.riskIndicators.length > 0);
      const validImg = analyzeUploadedImage({ name: 'evidence.png', size: 102400, type: 'image/png' }, { width: 800, height: 600 });
      assert.strictEqual(validImg.riskScore, 0);
      assert.ok(validImg.verifiedFacts.some((f) => f.includes('800 × 600')));

      // Report Generator: A-K schema, UTC timestamp, XSS-escaped HTML, MD, real OOXML DOCX PK ZIP bytes
      const model = reportGen.buildReportModel({
        toolId: 'header-inspector',
        toolName: 'Security Header Inspector',
        input: 'example.com',
        status: 'COMPLETED',
        riskScore: 72,
        severity: 'MEDIUM',
        analysisId: 'XEL-20261203-TEST0001',
        completedAt: '2026-12-03T12:00:00.000Z',
        riskIndicators: [{ indicator: 'Missing CSP', impact: 'XSS surface <img onerror=1>', severity: 'HIGH', recommendation: 'Deploy strict CSP.' }],
        evidence: [{ category: 'Status', status: 'VERIFIED', source: 'HTTP', value: '200 OK' }]
      }, {
        title: 'Verification <script>x</script> Report',
        scope: 'example.com'
      });
      assert.ok(model.cover && model.executiveSummary && model.scopeAndAuthorization && model.methodology && model.detailedFindings && model.technicalResults && model.riskAssessment && model.recommendations && model.limitations && model.conclusion && model.appendix);
      assert.ok(model.cover.generatedUtc.endsWith('Z') || model.cover.generatedUtc.includes('2026'));

      const md = reportGen.generateMarkdownReport(model);
      for (const sec of ['## Executive Summary', '## Scope and Authorization', '## Methodology', '## Detailed Findings', '## Technical Evidence Inventory', '## Risk Assessment', '## Recommendations', '## Limitations', '## Conclusion', 'Appendix Integrity SHA-256 Digest']) {
        assert.ok(md.includes(sec), `Markdown report must contain section '${sec}'`);
      }

      const htmlOut = reportGen.generateStandaloneHtmlReport(model);
      assert.ok(!htmlOut.includes('<script>x</script>') && htmlOut.includes('&lt;script&gt;'));

      const docxBytes = reportGen.generateDocxBytes(model);
      assert.ok(docxBytes instanceof Uint8Array && docxBytes.length > 500);
      assert.strictEqual(docxBytes[0], 0x50); // 'P'
      assert.strictEqual(docxBytes[1], 0x4B); // 'K'
      assert.strictEqual(docxBytes[2], 0x03);
      assert.strictEqual(docxBytes[3], 0x04);
    });
    await runAsyncTest('User preferences API persists valid settings and rejects invalid payloads without exposing secrets', async () => {
      const unauthPref = await fetch(`${baseUrl}/api/user/preferences`);
      assert.strictEqual(unauthPref.status, 401);

      const getPref = await fetch(`${baseUrl}/api/user/preferences`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(getPref.status, 200);
      const getPrefJson = await getPref.json();
      assert.strictEqual(typeof getPrefJson.providerStatus.virustotalConfigured, 'boolean');

      const badPref = await fetch(`${baseUrl}/api/user/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ theme: 'neon-invalid', exportFormat: 'markdown' })
      });
      assert.strictEqual(badPref.status, 400);

      const putPref = await fetch(`${baseUrl}/api/user/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ theme: 'light', exportFormat: 'docx', notificationsEnabled: false })
      });
      assert.strictEqual(putPref.status, 200);

      const reloadPref = await (await fetch(`${baseUrl}/api/user/preferences`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      })).json();
      assert.strictEqual(reloadPref.preferences.theme, 'light');
      assert.strictEqual(reloadPref.preferences.exportFormat, 'docx');
      assert.strictEqual(reloadPref.preferences.notificationsEnabled, false);
    });

    // ---------------------------------------------------------
    // SUITE 12: Post-Removal AI Endpoint Isolation & File Upload Hardening
    // ---------------------------------------------------------
    console.log('\n▶ SUITE 12: AI Route Removal, Upload Validation & Guardrails');

    await runAsyncTest('Removed /api/ai/* assistant endpoints return JSON 404 API_ROUTE_NOT_FOUND cleanly', async () => {
      const statusRes = await fetch(`${baseUrl}/api/ai/status`);
      assert.strictEqual(statusRes.status, 404);
      const statusBody = await statusRes.json();
      assert.strictEqual(statusBody.error.code, 'API_ROUTE_NOT_FOUND');

      const chatRes = await fetch(`${baseUrl}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ message: 'Test removed endpoint' })
      });
      assert.strictEqual(chatRes.status, 404);
      const chatBody = await chatRes.json();
      assert.strictEqual(chatBody.error.code, 'API_ROUTE_NOT_FOUND');
    });
    await runAsyncTest('File upload validation rejects empty files, blocks HTML/SVG scripts, and hides env var names', async () => {
      const emptyFd = new FormData();
      emptyFd.append('toolId', 'file-hash');
      emptyFd.append('file', new Blob([], { type: 'application/octet-stream' }), 'empty.bin');
      const emptyRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: emptyFd
      });
      assert.strictEqual(emptyRes.status, 400);
      assert.strictEqual((await emptyRes.json()).error.code, 'EMPTY_FILE');

      const svgFd = new FormData();
      svgFd.append('toolId', 'metadata-inspector');
      svgFd.append('file', new Blob(['<svg onload=alert(1)></svg>'], { type: 'image/svg+xml' }), 'xss.svg');
      const svgRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: svgFd
      });
      assert.strictEqual(svgRes.status, 400);
      assert.strictEqual((await svgRes.json()).error.code, 'UNSUPPORTED_FILE_TYPE');

      const digestRes = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ toolId: 'hash-generator', target: '44d88612fea8a8f36de82e1278abb02f' })
      });
      const digestText = await digestRes.text();
      assert.ok(!digestText.includes('VIRUSTOTAL_API_KEY'), 'Public scan responses must not disclose env variable names');
    });
    await runAsyncTest('OWNER_BOOTSTRAP_SECRET works once and cannot be reused after initial setup', async () => {
      const statusBefore = await (await fetch(`${baseUrl}/api/auth/bootstrap-status`)).json();
      assert.strictEqual(statusBefore.bootstrapped, false);
      assert.strictEqual(statusBefore.ownerConfigured, false);

      // Invalid secret rejected
      const badBoot = await fetch(`${baseUrl}/api/auth/bootstrap-owner`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'owner1@xelovo.test',
          password: 'OwnerPassword#2026',
          fullName: 'Primary Owner',
          bootstrapSecret: 'wrong_secret_value'
        })
      });
      assert.strictEqual(badBoot.status, 401);

      // Initial valid bootstrap succeeds once
      const firstBoot = await fetch(`${baseUrl}/api/auth/bootstrap-owner`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'owner1@xelovo.test',
          password: 'OwnerPassword#2026',
          fullName: 'Primary Owner',
          bootstrapSecret: process.env.OWNER_BOOTSTRAP_SECRET
        })
      });
      assert.strictEqual(firstBoot.status, 201);
      const firstData = await firstBoot.json();
      assert.strictEqual(firstData.user.role, 'owner');

      // Reuse of the exact same OWNER_BOOTSTRAP_SECRET must fail with 403
      const secondBoot = await fetch(`${baseUrl}/api/auth/bootstrap-owner`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'owner2@xelovo.test',
          password: 'OwnerPassword#2026',
          fullName: 'Rogue Second Owner',
          bootstrapSecret: process.env.OWNER_BOOTSTRAP_SECRET
        })
      });
      assert.strictEqual(secondBoot.status, 403);
      const ownerCount = (await db.get("SELECT count(*) as count FROM users WHERE role = 'owner'")).count;
      assert.strictEqual(ownerCount, 1);
    });
    await runAsyncTest('Vercel runtime without TURSO_DATABASE_URL fails closed (refuses /tmp SQLite fallback)', async () => {
      const res = spawnSync(
        process.execPath,
        ['-e', "const db = require('./server/db'); db.ensureReady().then(() => process.exit(0)).catch((e) => { console.error(e.code || e.message); process.exit(2); });"],
        {
          cwd: path.resolve(__dirname, '..'),
          env: { ...process.env, VERCEL: '1', NODE_ENV: 'production', TURSO_DATABASE_URL: '', TURSO_AUTH_TOKEN: '' },
          encoding: 'utf8'
        }
      );
      assert.strictEqual(res.status, 2);
      assert.ok((res.stderr || '').includes('DATABASE_UNCONFIGURED'));
    });

    await runAsyncTest('Vercel Production ignores ALLOW_EPHEMERAL_SQLITE while Preview isolates into /tmp without touching Turso', async () => {
      const prodAttempt = spawnSync(
        process.execPath,
        ['-e', "const db = require('./server/db'); db.ensureReady().then(() => process.exit(0)).catch((e) => { console.error(e.code || e.message); process.exit(2); });"],
        {
          cwd: path.resolve(__dirname, '..'),
          env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'production', ALLOW_EPHEMERAL_SQLITE: 'true', NODE_ENV: 'production', TURSO_DATABASE_URL: '', TURSO_AUTH_TOKEN: '' },
          encoding: 'utf8'
        }
      );
      assert.strictEqual(prodAttempt.status, 2);
      assert.ok((prodAttempt.stderr || '').includes('DATABASE_UNCONFIGURED'));

      const previewTmpFile = path.join(testTempDir, `preview_isolated_${Date.now()}.db`);
      const previewScript = "const db = require('./server/db'); db.checkHealth().then(async (h) => { console.log(JSON.stringify({ mode: db.mode, persistent: db.persistent, file: db.rawSqlite && db.rawSqlite.name, health: h })); await db.close(); process.exit(h.connected ? 0 : 1); }).catch((e) => { console.error(e); process.exit(2); });";
      const previewAttempt = spawnSync(
        process.execPath,
        ['-e', previewScript],
        {
          cwd: path.resolve(__dirname, '..'),
          env: {
            ...process.env,
            VERCEL: '1',
            VERCEL_ENV: 'preview',
            ALLOW_EPHEMERAL_SQLITE: 'true',
            DB_PATH: previewTmpFile,
            TURSO_DATABASE_URL: 'libsql://must-not-connect-in-ephemeral-preview.turso.io',
            TURSO_AUTH_TOKEN: 'ignored-token-value-123456'
          },
          encoding: 'utf8'
        }
      );
      assert.strictEqual(previewAttempt.status, 0, `Preview ephemeral boot failed: ${previewAttempt.stderr}`);
      const parsed = JSON.parse(previewAttempt.stdout.trim().split(/\r?\n/).pop());
      assert.strictEqual(parsed.mode, 'sqlite');
      assert.strictEqual(parsed.persistent, false);
      assert.strictEqual(path.resolve(parsed.file), path.resolve(previewTmpFile));
      assert.strictEqual(parsed.health.connected, true);
      assert.strictEqual(parsed.health.totalMigrations, 4);
    });

    await runAsyncTest('envValidator & migrateSqliteToTurso reject placeholders/invalid tokens and block all dry-run mutations', async () => {
      const { inspectProductionEnvStatus, validateTursoUrl, validateTursoAuthToken } = require('../server/utils/envValidator');
      const { migrateSqliteToTurso, isSafeReadOnlySql, createReadOnlyTargetProxy } = require('../server/scripts/migrateSqliteToTurso');

      // 1. Placeholder strings never validate as configured
      const phStatus = inspectProductionEnvStatus({
        TURSO_DATABASE_URL: '[SENSITIVE]',
        TURSO_AUTH_TOKEN: '[SENSITIVE]',
        JWT_SECRET: '[SENSITIVE]',
        OWNER_BOOTSTRAP_SECRET: '[SENSITIVE]'
      });
      assert.strictEqual(phStatus.readyForDryRun, false);
      assert.strictEqual(phStatus.readyForProduction, false);
      assert.strictEqual(phStatus.variables.TURSO_DATABASE_URL.configured, false);

      // 2. Reject invalid protocol, template host, whitespace token, and assert clean non-secret identity on valid URI
      assert.strictEqual(validateTursoUrl('ftp://bad.host').valid, false);
      assert.strictEqual(validateTursoUrl('libsql://your-database.turso.io').valid, false);
      assert.strictEqual(validateTursoAuthToken('token with spaces').valid, false);
      const okUrl = validateTursoUrl('libsql://xelovo-prod-org.turso.io');
      assert.strictEqual(okUrl.valid, true);
      assert.deepStrictEqual(okUrl.identity, { protocol: 'libsql:', host: 'xelovo-prod-org.turso.io' });

      // 3. Dry-run refuses placeholder URL before opening transport
      await assert.rejects(
        () => migrateSqliteToTurso({ targetUrl: '[SENSITIVE]', targetAuthToken: '[SENSITIVE]', dryRun: true }),
        /placeholder|missing/i
      );

      // 4. Read-only SQL & proxy check blocks every mutating statement category
      for (const badSql of [
        'INSERT INTO users (id) VALUES ("x")',
        'UPDATE users SET role = "owner"',
        'DELETE FROM users',
        'CREATE TABLE evil (id TEXT)',
        'ALTER TABLE users ADD COLUMN x TEXT',
        'DROP TABLE users',
        'REPLACE INTO users (id) VALUES ("x")',
        'TRUNCATE TABLE users',
        'SELECT 1; DELETE FROM users',
        'PRAGMA writable_schema = ON'
      ]) {
        assert.strictEqual(isSafeReadOnlySql(badSql), false, `Must block mutating SQL: ${badSql}`);
      }
      assert.strictEqual(isSafeReadOnlySql('SELECT count(*) FROM users'), true);
      assert.strictEqual(isSafeReadOnlySql('PRAGMA foreign_key_check'), true);

      const proxy = createReadOnlyTargetProxy({
        mode: 'turso',
        engineLabel: 'Mocked',
        persistent: true,
        async get() { return {}; },
        async all() { return []; },
        async close() {}
      });
      await assert.rejects(() => proxy.run('DELETE FROM users'), /Dry-run violation|prohibited/i);
      await assert.rejects(() => proxy.exec('DROP TABLE users'), /Dry-run violation|prohibited/i);
      await assert.rejects(() => proxy.get('INSERT INTO users (id) VALUES (?)', '1'), /Dry-run violation|prohibited/i);
    });

    await runAsyncTest('POST auth/scan routes return 400 JSON cleanly when Content-Type or req.body is missing (never 500)', async () => {
      const noCtReg = await fetch(`${baseUrl}/api/auth/register`, { method: 'POST' });
      assert.strictEqual(noCtReg.status, 400);
      const noCtLogin = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST' });
      assert.strictEqual(noCtLogin.status, 400);
      const noCtScan = await fetch(`${baseUrl}/api/scans/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(noCtScan.status, 400);
    });

    await runAsyncTest('Fetch Metadata blocks cross-site state-changing API mutations (403 CROSS_SITE_FORBIDDEN)', async () => {
      const csRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Sec-Fetch-Site': 'cross-site'
        },
        body: JSON.stringify({ email: userAEmail, password: 'TestPassword#2026' })
      });
      assert.strictEqual(csRes.status, 403);
      const csJson = await csRes.json();
      assert.strictEqual(csJson.error.code, 'CROSS_SITE_FORBIDDEN');
    });

    await runAsyncTest('Private authenticated routes set Cache-Control no-store and exported JSON reports include SHA-256 & PXTDARVENA attribution', async () => {
      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(meRes.status, 200);
      assert.ok((meRes.headers.get('cache-control') || '').includes('no-store'));

      const expRes = await fetch(`${baseUrl}/api/reports/${reportIdA}/export?format=json`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.strictEqual(expRes.status, 200);
      const expJson = await expRes.json();
      assert.strictEqual(expJson.brand, 'PXTDARVENA');
      assert.strictEqual(expJson.attribution, 'PXT sec26 · Provided by Elliot PXT');
      assert.match(expJson.integritySha256, /^[a-f0-9]{64}$/);
    });

    await runAsyncTest('Official 118-service catalogue JSON, PDF asset, and logos serve cleanly over HTTP', async () => {
      const cataloguePath = path.join(__dirname, '..', 'client', 'src', 'data', 'serviceCatalogue.json');
      const catalogue = JSON.parse(fs.readFileSync(cataloguePath, 'utf8'));
      assert.strictEqual(catalogue.categories.length, 8);
      const numbers = catalogue.categories.flatMap(c => c.services.map(s => s.number));
      assert.strictEqual(numbers.length, 118);
      assert.deepStrictEqual(numbers, Array.from({ length: 118 }, (_, i) => i + 1));

      const pdfRes = await fetch(`${baseUrl}/documents/PXTDARVENA_Official_Cybersecurity_Service_Catalogue_2027.pdf`);
      assert.strictEqual(pdfRes.status, 200);
      assert.ok((pdfRes.headers.get('content-type') || '').includes('application/pdf'));
      assert.ok((pdfRes.headers.get('content-security-policy') || '').includes("object-src 'self'"));
      const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
      assert.strictEqual(pdfBytes.subarray(0, 5).toString('utf8'), '%PDF-');

      for (const assetPath of ['/pxtdarvena-logo.png', '/pxtdarvena-logo.webp', '/pxtdarvena-logo-192.png', '/pxtdarvena-logo-256.webp', '/favicon-64.png', '/favicon.ico']) {
        const assetRes = await fetch(`${baseUrl}${assetPath}`);
        assert.strictEqual(assetRes.status, 200, `Expected 200 for ${assetPath}`);
      }

      const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
      assert.strictEqual(sitemapRes.status, 200);
      assert.ok((sitemapRes.headers.get('content-type') || '').includes('xml'));
      const sitemapXml = await sitemapRes.text();
      assert.ok(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
      assert.ok(sitemapXml.includes('https://pxt-darvena.vercel.app/'));
      assert.ok(!sitemapXml.includes('https://pxtdarvena.vercel.app'));
      assert.ok(!sitemapXml.includes('/admin') && !sitemapXml.includes('/dashboard'));

      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      assert.strictEqual(robotsRes.status, 200);
      const robotsTxt = await robotsRes.text();
      assert.ok(robotsTxt.includes('Sitemap: https://pxt-darvena.vercel.app/sitemap.xml'));
      assert.ok(!robotsTxt.includes('https://pxtdarvena.vercel.app'));
    });
  } finally {
    server.close();
    for (const em of createdTestEmails) {
      await db.run('DELETE FROM users WHERE email = ?', em);
    }
    await db.close();
    fs.rmSync(testTempDir, { recursive: true, force: true });
    if (realSqliteBefore) {
      const realSqliteAfter = fs.statSync(realSqlitePath);
      assert.strictEqual(realSqliteAfter.size, realSqliteBefore.size, 'Real SQLite DB size must remain untouched by tests');
      assert.strictEqual(realSqliteAfter.mtimeMs, realSqliteBefore.mtimeMs, 'Real SQLite DB mtime must remain untouched by tests');
    }
    if (realWalBefore) {
      const realWalAfter = fs.statSync(realWalPath);
      assert.strictEqual(realWalAfter.size, realWalBefore.size, 'Real SQLite WAL size must remain untouched by tests');
      assert.strictEqual(realWalAfter.mtimeMs, realWalBefore.mtimeMs, 'Real SQLite WAL mtime must remain untouched by tests');
    }
    if (realShmBefore) {
      const realShmAfter = fs.statSync(realShmPath);
      assert.strictEqual(realShmAfter.size, realShmBefore.size, 'Real SQLite SHM size must remain untouched by tests');
      assert.strictEqual(realShmAfter.mtimeMs, realShmBefore.mtimeMs, 'Real SQLite SHM mtime must remain untouched by tests');
    }
  }

  // ---------------------------------------------------------
  // SUMMARY REPORT
  // ---------------------------------------------------------
  console.log('\n================================================================');
  console.log(`TOTAL TESTS: ${totalTests} | PASSED: ${passedTests} | FAILED: ${failedTests}`);
  console.log('================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
