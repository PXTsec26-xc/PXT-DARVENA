const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// Notifications
router.get('/notifications', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const notifications = await db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', userId);
  res.json({ notifications });
});

router.post('/notifications/mark-read', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  await db.run('UPDATE notifications SET read = 1 WHERE user_id = ?', userId);
  res.json({ success: true });
});

// Audit Logs
router.get('/audit-logs', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const logs = await db.all('SELECT * FROM audit_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50', userId);
  res.json({ logs });
});

// User Preferences (backed by user_preferences table in migration 003) + read-only provider availability booleans
router.get('/preferences', authenticateToken, async (req, res) => {
  const row = await db.get(
    'SELECT theme, export_format, notifications_enabled, updated_at FROM user_preferences WHERE user_id = ?',
    req.user.id
  );
  res.json({
    success: true,
    preferences: row
      ? {
          theme: row.theme || 'dark',
          exportFormat: row.export_format || 'markdown',
          notificationsEnabled: Boolean(row.notifications_enabled),
          updatedAt: row.updated_at
        }
      : {
          theme: 'dark',
          exportFormat: 'markdown',
          notificationsEnabled: true,
          updatedAt: null
        },
    providerStatus: {
      virustotalConfigured: Boolean((process.env.VIRUSTOTAL_API_KEY || '').trim()),
      shodanConfigured: Boolean((process.env.SHODAN_API_KEY || '').trim()),
      abuseipdbConfigured: Boolean((process.env.ABUSEIPDB_API_KEY || '').trim()),
      hibpConfigured: Boolean((process.env.HIBP_API_KEY || '').trim())
    }
  });
});

router.put('/preferences', authenticateToken, async (req, res) => {
  const { theme, exportFormat, notificationsEnabled } = req.body || {};
  const validThemes = new Set(['dark', 'light']);
  const validFormats = new Set(['markdown', 'html', 'json', 'docx']);

  const cleanTheme = theme !== undefined ? String(theme).toLowerCase() : 'dark';
  const cleanFormat = exportFormat !== undefined ? String(exportFormat).toLowerCase() : 'markdown';
  const cleanNotif = notificationsEnabled === undefined ? 1 : (notificationsEnabled ? 1 : 0);

  if (!validThemes.has(cleanTheme)) {
    return res.status(400).json({ error: 'Invalid theme preference. Allowed: dark, light.' });
  }
  if (!validFormats.has(cleanFormat)) {
    return res.status(400).json({ error: 'Invalid exportFormat preference. Allowed: markdown, html, json, docx.' });
  }

  await db.run(
    `INSERT INTO user_preferences (user_id, theme, export_format, notifications_enabled, updated_at)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(user_id) DO UPDATE SET
       theme = excluded.theme,
       export_format = excluded.export_format,
       notifications_enabled = excluded.notifications_enabled,
       updated_at = CURRENT_TIMESTAMP`,
    req.user.id,
    cleanTheme,
    cleanFormat,
    cleanNotif
  );

  res.json({
    success: true,
    preferences: {
      theme: cleanTheme,
      exportFormat: cleanFormat,
      notificationsEnabled: Boolean(cleanNotif)
    }
  });
});

module.exports = router;
