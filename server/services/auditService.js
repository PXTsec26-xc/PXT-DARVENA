/**
 * PXTDARVENA Centralized Security Audit Logging Service
 * Records security-sensitive operations (authentication, scans, report creation) to audit_logs.
 */

const db = require('../db');
const { sanitizeErrorMessage } = require('../utils/sanitizeError');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

async function logAuditEvent({ userId = null, action, target = null, ipAddress = null }) {
  if (!action) return;
  try {
    const id = `aud_${generateId()}`;
    await db.run(`
      INSERT INTO audit_logs (id, user_id, action, target, ip_address)
      VALUES (?, ?, ?, ?, ?)
    `, id, userId, action, target, ipAddress);
  } catch (err) {
    console.error('[PXTDARVENA Audit Log Error]', sanitizeErrorMessage(err));
  }
}

module.exports = { logAuditEvent };
