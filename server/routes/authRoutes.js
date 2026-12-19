const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { sanitizeErrorMessage } = require('../utils/sanitizeError');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function safeCompareSecret(provided, expected) {
  const hashA = crypto.createHash('sha256').update(String(provided || ''), 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(String(expected || ''), 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Seed default demo analyst account strictly in local development (never in production or Turso)
async function seedDemoUserIfLocalDev() {
  if (process.env.NODE_ENV === 'production' || process.env.TURSO_DATABASE_URL || process.env.VERCEL === '1') {
    return;
  }
  try {
    await db.ensureReady();
    const row = await db.get('SELECT count(*) as cnt FROM users');
    const count = row ? row.cnt : 0;
    if (count === 0) {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync('pxtdarvena2026', salt);
      const demoId = 'usr_demo_analyst';
      await db.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        demoId, 'analyst@pxtdarvena.io', hash, 'Security Analyst', 'lead_analyst'
      );

      await db.run(
        'INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
        generateId(),
        demoId,
        'Welcome to PXTDARVENA',
        'Platform initialized. 18 Security Intelligence tools ready for authorized investigation.',
        'success'
      );
    }
  } catch (err) {
    // Non-fatal in local startup
  }
}

if (process.env.NODE_ENV !== 'production' && !process.env.TURSO_DATABASE_URL && process.env.VERCEL !== '1') {
  seedDemoUserIfLocalDev();
}

/**
 * GET /api/auth/bootstrap-status
 * Public inquiry to detect if initial owner has been provisioned
 */
router.get('/bootstrap-status', async (req, res) => {
  try {
    const ownerRow = await db.get("SELECT count(*) as cnt FROM users WHERE role = 'owner'");
    const ownerCount = ownerRow ? ownerRow.cnt : 0;
    let isBootstrapped = ownerCount > 0;

    try {
      const cfg = await db.get("SELECT value FROM system_config WHERE key = 'owner_bootstrapped'");
      if (cfg && cfg.value === 'true') {
        isBootstrapped = true;
      }
    } catch (e) {}

    res.json({
      bootstrapped: isBootstrapped,
      ownerConfigured: ownerCount > 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to query bootstrap status' });
  }
});

/**
 * POST /api/auth/bootstrap-owner
 * One-time server-side initial owner account provisioning
 */
router.post('/bootstrap-owner', authLimiter, async (req, res) => {
  const { email, password, fullName, bootstrapSecret } = req.body || {};
  const providedSecret = req.headers['x-bootstrap-secret'] || bootstrapSecret;

  const expectedSecret = process.env.OWNER_BOOTSTRAP_SECRET;

  if (!expectedSecret) {
    return res.status(403).json({
      error: 'Owner bootstrap is disabled.'
    });
  }

  if (!providedSecret || !safeCompareSecret(providedSecret, expectedSecret)) {
    await new Promise(r => setTimeout(r, 600));
    return res.status(401).json({ error: 'Invalid or missing bootstrap authorization secret.' });
  }

  const bootstrapFlag = await db.get("SELECT value FROM system_config WHERE key = 'owner_bootstrapped'");
  const existingOwner = await db.get("SELECT id FROM users WHERE role = 'owner' LIMIT 1");
  if ((bootstrapFlag && bootstrapFlag.value === 'true') || existingOwner) {
    return res.status(403).json({
      error: 'Initial owner bootstrap is already completed. Further bootstrap calls are prohibited.'
    });
  }

  if (!email || !password || !fullName) {
    return res.status(400).json({ error: 'Full name, email address, and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (password.length < 10) {
    return res.status(400).json({ error: 'Owner password must be at least 10 characters in length.' });
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return res.status(400).json({ error: 'Owner password must contain uppercase, lowercase, and numeric characters.' });
  }

  try {
    const existingUser = await db.get('SELECT id FROM users WHERE email = ?', cleanEmail);
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = `usr_owner_${generateId()}`;

    await db.runInTransaction(async (tx) => {
      // Re-verify inside serialized write transaction to prevent race reuse of bootstrap secret
      const txFlag = await tx.get("SELECT value FROM system_config WHERE key = 'owner_bootstrapped'");
      const txOwner = await tx.get("SELECT id FROM users WHERE role = 'owner' LIMIT 1");
      if ((txFlag && txFlag.value === 'true') || txOwner) {
        const err = new Error('Initial owner bootstrap is already completed. Further bootstrap calls are prohibited.');
        err.code = 'ALREADY_BOOTSTRAPPED';
        throw err;
      }

      await tx.run(
        'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
        userId, cleanEmail, passwordHash, fullName.trim(), 'owner'
      );
      await tx.run("INSERT OR REPLACE INTO system_config (key, value) VALUES ('owner_bootstrapped', 'true')");
      await tx.run(
        'INSERT INTO audit_logs (id, user_id, action, target, ip_address) VALUES (?, ?, ?, ?, ?)',
        generateId(), userId, 'OWNER_ACCOUNT_PROVISIONED', cleanEmail, req.ip || '127.0.0.1'
      );
    });

    const token = jwt.sign(
      { userId, email: cleanEmail, role: 'owner' },
      JWT_SECRET,
      { expiresIn: '7d', algorithm: 'HS256' }
    );

    res.status(201).json({
      success: true,
      message: 'Platform owner account provisioned successfully.',
      token,
      user: {
        id: userId,
        email: cleanEmail,
        fullName: fullName.trim(),
        role: 'owner'
      }
    });
  } catch (err) {
    if (err.code === 'ALREADY_BOOTSTRAPPED') {
      return res.status(403).json({ error: err.message });
    }
    if (String(err.message || '').includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }
    console.error('[PXTDARVENA Bootstrap Error]', sanitizeErrorMessage(err));
    res.status(500).json({ error: 'Bootstrap execution failed.' });
  }
});

/**
 * POST /api/auth/register
 * Register a standard analyst account
 */
router.post('/register', authLimiter, async (req, res) => {
  const { email, password, fullName } = req.body || {};
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: 'All fields (email, password, fullName) are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters in length.' });
  }

  const existing = await db.get('SELECT id FROM users WHERE email = ?', cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);
  const userId = `usr_${generateId()}`;

  await db.runInTransaction(async (tx) => {
    await tx.run(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      userId, cleanEmail, passwordHash, fullName.trim(), 'analyst'
    );
    await tx.run(
      'INSERT INTO audit_logs (id, user_id, action, target, ip_address) VALUES (?, ?, ?, ?, ?)',
      generateId(), userId, 'USER_REGISTERED', cleanEmail, req.ip || '127.0.0.1'
    );
  });

  const token = jwt.sign(
    { userId, email: cleanEmail, role: 'analyst' },
    JWT_SECRET,
    { expiresIn: '7d', algorithm: 'HS256' }
  );

  res.json({
    token,
    user: { id: userId, email: cleanEmail, fullName: fullName.trim(), role: 'analyst' }
  });
});

/**
 * POST /api/auth/login
 * Authenticate with email and password
 */
router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const user = await db.get('SELECT * FROM users WHERE email = ?', cleanEmail);
  if (!user) {
    await bcrypt.compare(password, '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr');
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d', algorithm: 'HS256' }
  );

  await db.run(
    'INSERT INTO audit_logs (id, user_id, action, target, ip_address) VALUES (?, ?, ?, ?, ?)',
    generateId(), user.id, 'USER_LOGGED_IN', user.email, req.ip || '127.0.0.1'
  );

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role
    }
  });
});

/**
 * POST /api/auth/logout
 * Terminate user session
 */
router.post('/logout', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
      if (decoded && decoded.userId) {
        await db.run(
          'INSERT INTO audit_logs (id, user_id, action, target, ip_address) VALUES (?, ?, ?, ?, ?)',
          generateId(), decoded.userId, 'USER_LOGGED_OUT', decoded.email, req.ip || '127.0.0.1'
        );
      }
    } catch (e) {}
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * GET /api/auth/me
 * Retrieve profile of currently authenticated session
 */
router.get('/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
