/**
 * PXTDARVENA Authentication Middleware
 *
 * Security hardening applied:
 *  - JWT_SECRET must be set via environment variable (>= 32 chars, non-placeholder);
 *    server refuses to start in production without it.
 *  - No hardcoded fallback secret exists in source code; non-production runs
 *    without JWT_SECRET receive a unique per-process CSPRNG ephemeral key.
 *  - Explicit HS256 algorithm enforcement prevents algorithm confusion attacks.
 *  - Token verification selects only safe, non-sensitive columns from the DB.
 */

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../db');

try {
  require('dotenv').config({ quiet: true });
} catch (e) {}

const INSECURE_PLACEHOLDER_SECRETS = new Set([
  'xelovo_secure_jwt_secret_key_change_in_production',
  'pxtdarvena_secure_jwt_secret_key_change_in_production',
  'changeme',
  'secret',
  'jwt_secret'
]);

function resolveJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    if (!configured || configured.length < 32 || INSECURE_PLACEHOLDER_SECRETS.has(configured)) {
      console.error(
        '[PXTDARVENA FATAL] JWT_SECRET is missing, too short (<32 chars), or uses an insecure placeholder in production. ' +
        'Set a strong random secret in your hosting environment variables.'
      );
      process.exit(1);
    }
    return configured;
  }

  if (configured && !INSECURE_PLACEHOLDER_SECRETS.has(configured)) {
    return configured;
  }

  // Non-production ephemeral CSPRNG secret (never hardcoded, rotated every process boot)
  console.warn('[PXTDARVENA DEV NOTICE] JWT_SECRET not configured; generated ephemeral per-process CSPRNG key for local dev.');
  return crypto.randomBytes(48).toString('hex');
}

const JWT_SECRET = resolveJwtSecret();

/**
 * Express middleware: verifies the Bearer JWT (HS256) and attaches the DB user to req.user.
 * Returns 401 if no token is present, 403 if the token is invalid or expired.
 */
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { code: 'AUTH_REQUIRED', message: 'Authentication token required.' },
      requestId: req.requestId
    });
  }

  let decoded;
  try {
    decoded = await new Promise((resolve, reject) => {
      jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }, (err, payload) => {
        if (err) return reject(err);
        resolve(payload);
      });
    });
  } catch (err) {
    return res.status(403).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token. Please log in again.' },
      requestId: req.requestId
    });
  }

  try {
    await db.ensureReady();
    // Select only safe, non-sensitive columns — never return password_hash
    const user = await db.get(
      'SELECT id, email, full_name, role, created_at FROM users WHERE id = ?',
      decoded.userId
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User account not found. Please sign in or register again.' },
        requestId: req.requestId
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.code === 'DATABASE_UNCONFIGURED') {
      return res.status(503).json({
        success: false,
        error: { code: 'DATABASE_UNCONFIGURED', message: 'Database service unavailable.' },
        requestId: req.requestId
      });
    }
    next(err);
  }
}

module.exports = { authenticateToken, JWT_SECRET };
