const express = require('express');
const router = express.Router();
const os = require('os');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { sanitizeErrorMessage } = require('../utils/sanitizeError');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

// All admin routes require authentication
router.use(authenticateToken);

/**
 * GET /api/admin/overview
 * Overview telemetry and high-level platform health
 * Accessible by: owner, developer
 */
router.get('/overview', requireRole('owner', 'developer'), async (req, res) => {
  try {
    const totalUsers = (await db.get('SELECT count(*) as count FROM users')).count;
    const ownersCount = (await db.get("SELECT count(*) as count FROM users WHERE role = 'owner'")).count;
    const developersCount = (await db.get("SELECT count(*) as count FROM users WHERE role = 'developer'")).count;
    const analystsCount = (await db.get("SELECT count(*) as count FROM users WHERE role IN ('analyst', 'lead_analyst')")).count;

    const totalScans = (await db.get('SELECT count(*) as count FROM scans')).count;
    const totalReports = (await db.get('SELECT count(*) as count FROM reports')).count;
    const totalAuditLogs = (await db.get('SELECT count(*) as count FROM audit_logs')).count;

    // Recent 5 security audit logs
    const recentLogs = await db.all(`
      SELECT a.id, a.user_id, a.action, a.target, a.ip_address, a.timestamp, u.email as user_email
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.timestamp DESC
      LIMIT 5
    `);

    const dbHealth = db.checkHealth ? await db.checkHealth() : { status: 'ONLINE', connected: true };

    const diagnostics = {
      platform: os.platform(),
      release: os.release(),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      memoryUsageMB: {
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
      },
      environment: process.env.NODE_ENV || 'development'
    };

    res.json({
      metrics: {
        totalUsers,
        roleBreakdown: {
          owners: ownersCount,
          developers: developersCount,
          analysts: analystsCount
        },
        totalScans,
        totalReports,
        totalAuditLogs
      },
      database: dbHealth,
      diagnostics,
      recentAuditTrail: recentLogs,
      caller: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role
      }
    });
  } catch (err) {
    console.error('[PXTDARVENA Admin Overview Error]', sanitizeErrorMessage(err));
    res.status(500).json({ error: 'Admin overview query failed.' });
  }
});

/**
 * GET /api/admin/users
 * Returns list of platform accounts with activity metrics (never returns password_hash)
 * Accessible by: owner, developer
 */
router.get('/users', requireRole('owner', 'developer'), async (req, res) => {
  try {
    const users = await db.all(`
      SELECT
        u.id,
        u.email,
        u.full_name,
        u.role,
        u.created_at,
        (SELECT count(*) FROM scans WHERE user_id = u.id) as scan_count,
        (SELECT count(*) FROM reports WHERE user_id = u.id) as report_count
      FROM users u
      ORDER BY u.created_at DESC
    `);

    res.json({ users });
  } catch (err) {
    console.error('[PXTDARVENA Admin Users Error]', sanitizeErrorMessage(err));
    res.status(500).json({ error: 'Failed to query platform accounts.' });
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Assign or update a user's role (least privilege)
 * Accessible ONLY by: owner
 */
router.patch('/users/:id/role', requireRole('owner'), async (req, res) => {
  const { id } = req.params;
  const { role } = req.body || {};

  const validRoles = ['owner', 'developer', 'lead_analyst', 'analyst'];
  if (!role || !validRoles.includes(role)) {
    return res.status(400).json({
      error: `Invalid role specified. Permitted roles: ${validRoles.join(', ')}`
    });
  }

  try {
    const targetUser = await db.get('SELECT id, email, role FROM users WHERE id = ?', id);
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user account not found.' });
    }

    // Safety guard: if target is the only owner, prevent demoting or changing their role
    if (targetUser.role === 'owner' && role !== 'owner') {
      const ownerCount = (await db.get("SELECT count(*) as count FROM users WHERE role = 'owner'")).count;
      if (ownerCount <= 1) {
        return res.status(400).json({
          error: 'Safety lock: Cannot remove the primary owner role when only one owner exists.'
        });
      }
    }

    await db.runInTransaction(async (tx) => {
      await tx.run('UPDATE users SET role = ? WHERE id = ?', role, id);
      await tx.run(`
        INSERT INTO audit_logs (id, user_id, action, target, ip_address)
        VALUES (?, ?, ?, ?, ?)
      `,
        generateId(),
        req.user.id,
        'USER_ROLE_UPDATED',
        `${targetUser.email} [${targetUser.role} -> ${role}]`,
        req.ip || '127.0.0.1'
      );
    });

    res.json({
      success: true,
      message: `User ${targetUser.email} role updated to ${role}.`,
      user: {
        id: targetUser.id,
        email: targetUser.email,
        previousRole: targetUser.role,
        newRole: role
      }
    });
  } catch (err) {
    console.error('[PXTDARVENA Role Update Error]', sanitizeErrorMessage(err));
    res.status(500).json({ error: 'Role update failed.' });
  }
});

/**
 * GET /api/admin/audit-logs
 * Fetch system audit trail with pagination and user attribution
 * Accessible by: owner, developer
 */
router.get('/audit-logs', requireRole('owner', 'developer'), async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);

  try {
    const logs = await db.all(`
      SELECT
        a.id,
        a.user_id,
        a.action,
        a.target,
        a.ip_address,
        a.timestamp,
        u.email as actor_email,
        u.role as actor_role
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.timestamp DESC
      LIMIT ?
    `, limit);

    res.json({ logs });
  } catch (err) {
    console.error('[PXTDARVENA Admin Audit Error]', sanitizeErrorMessage(err));
    res.status(500).json({ error: 'Failed to fetch audit records.' });
  }
});

module.exports = router;
