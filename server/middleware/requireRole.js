/**
 * PXTDARVENA Role-Based Access Control Middleware
 *
 * Role hierarchy (lowest → highest privilege):
 *   analyst       — registered user; access to own data and public tools
 *   lead_analyst  — senior analyst; same scope as analyst for now
 *   developer     — restricted admin; diagnostics, audit logs, read-only admin views
 *   owner         — full administrative control; user management, role assignment, bootstrap
 *
 * Usage:
 *   router.get('/admin/users', authenticateToken, requireRole('owner'), handler);
 *   router.get('/admin/stats', authenticateToken, requireRole('owner', 'developer'), handler);
 */

function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions. This action requires elevated role access.'
      });
    }
    next();
  };
}

module.exports = { requireRole };
