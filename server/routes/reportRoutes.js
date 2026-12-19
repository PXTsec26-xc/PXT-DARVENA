const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseReportRow(row) {
  let parsedFindings = [];
  let analysisSnapshot = null;
  try {
    const raw = JSON.parse(row.findings_json || '[]');
    if (Array.isArray(raw)) {
      parsedFindings = raw;
    } else if (raw && typeof raw === 'object') {
      parsedFindings = Array.isArray(raw.findings) ? raw.findings : [];
      analysisSnapshot = raw.analysis || null;
    }
  } catch (e) {}

  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    scope: row.scope,
    status: row.status,
    created_at: row.created_at,
    findings: parsedFindings,
    analysis: analysisSnapshot
  };
}

// List Reports (User sees only their own reports; owner can view ?all=1 if auditing)
router.get('/', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const rows = await db.all('SELECT id, user_id, title, scope, findings_json, status, created_at FROM reports WHERE user_id = ? ORDER BY created_at DESC', userId);
  const reports = rows.map(parseReportRow);
  res.json({ success: true, requestId: req.requestId, reports });
});

// Get Single Report (Strictly scoped to report owner, or platform owner role)
router.get('/:id', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const row = await db.get('SELECT * FROM reports WHERE id = ?', req.params.id);
  if (!row) {
    return res.status(404).json({
      success: false,
      error: { code: 'REPORT_NOT_FOUND', message: 'Report not found.' },
      requestId: req.requestId
    });
  }
  if (row.user_id !== userId && req.user.role !== 'owner') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Access denied: you do not own this security report.' },
      requestId: req.requestId
    });
  }
  res.json({
    success: true,
    requestId: req.requestId,
    ...parseReportRow(row)
  });
});

// Export Report in HTML, JSON, or Markdown format
router.get('/:id/export', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const format = (req.query.format || 'json').toLowerCase();
  const row = await db.get('SELECT * FROM reports WHERE id = ?', req.params.id);

  if (!row) {
    return res.status(404).json({
      success: false,
      error: { code: 'REPORT_NOT_FOUND', message: 'Report not found for export.' },
      requestId: req.requestId
    });
  }
  if (row.user_id !== userId && req.user.role !== 'owner') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Access denied: you cannot export another user’s report.' },
      requestId: req.requestId
    });
  }

  const parsed = parseReportRow(row);
  const findings = parsed.findings;
  const integritySha256 = crypto
    .createHash('sha256')
    .update(JSON.stringify({
      reportId: parsed.id,
      title: parsed.title,
      scope: parsed.scope,
      status: parsed.status,
      findings,
      analysis: parsed.analysis
    }))
    .digest('hex');

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${parsed.id}.json"`);
    return res.json({
      brand: 'PXTDARVENA',
      attribution: 'PXT sec26 · Provided by Elliot PXT',
      reportId: parsed.id,
      title: parsed.title,
      scope: parsed.scope,
      status: parsed.status,
      integritySha256,
      createdAt: parsed.created_at,
      findings,
      analysis: parsed.analysis
    });
  }

  if (format === 'markdown' || format === 'md') {
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${parsed.id}.md"`);
    let md = `# PXTDARVENA Security Analysis Report\n\n`;
    md += `**Platform:** PXTDARVENA (PXT sec26 · Provided by Elliot PXT)  \n`;
    md += `**Report ID:** \`${parsed.id}\`  \n`;
    md += `**Title:** ${parsed.title}  \n`;
    md += `**Target Scope:** \`${parsed.scope}\`  \n`;
    md += `**Status:** \`${parsed.status}\`  \n`;
    md += `**Integrity SHA-256:** \`${integritySha256}\`  \n`;
    md += `**Generated (UTC):** \`${new Date(parsed.created_at).toISOString()}\`  \n\n`;
    md += `## Verified Findings\n`;
    if (findings.length === 0) {
      md += `- No matching suspicious indicator was identified by the checks performed within current scope.\n`;
    } else {
      findings.forEach((f, i) => {
        md += `${i + 1}. **[${f.severity || 'INFO'}] ${f.title || f.indicator || 'Observation'}**: ${f.description || f.impact || ''}\n`;
      });
    }
    return res.send(md);
  }

  if (format === 'html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${parsed.id}.html"`);
    let html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(parsed.title)}</title><style>body{font-family:Inter,sans-serif;background:#FFFFFF;color:#0F172A;padding:2.5rem;max-width:900px;margin:0 auto;} h1{color:#DC2626;} .meta{background:#F8FAFC;border:1px solid #CBD5E1;border-left:4px solid #EF4444;padding:1rem;border-radius:8px;margin-bottom:1.5rem;} .card{background:#FFFFFF;padding:1.25rem;border-radius:8px;border:1px solid #CBD5E1;margin-top:1rem;} ul{line-height:1.6;} footer{margin-top:2rem;font-size:12px;color:#475569;border-top:1px dashed #CBD5E1;padding-top:0.75rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;}</style></head><body>`;
    html += `<h1>PXTDARVENA Security Analysis Report</h1><div class="meta"><strong>Platform:</strong> PXTDARVENA (PXT sec26 · Provided by Elliot PXT)<br><strong>Report ID:</strong> ${escapeHtml(parsed.id)}<br><strong>Scope:</strong> ${escapeHtml(parsed.scope)}<br><strong>Status:</strong> ${escapeHtml(parsed.status)}<br><strong>Generated (UTC):</strong> ${escapeHtml(new Date(parsed.created_at).toISOString())}<br><strong>Integrity SHA-256:</strong> <code>${escapeHtml(integritySha256)}</code></div>`;
    html += `<div class="card"><h2>${escapeHtml(parsed.title)}</h2><ul>`;
    if (findings.length === 0) {
      html += `<li>No findings were identified by the checks performed within the current scope.</li>`;
    } else {
      findings.forEach(f => {
        html += `<li><strong>[${escapeHtml(f.severity || 'INFO')}] ${escapeHtml(f.title || f.indicator || 'Finding')}</strong>: ${escapeHtml(f.description || f.impact || '')}</li>`;
      });
    }
    html += `</ul></div><footer><span>PXTDARVENA — Global Security Intelligence &amp; Technology Platform</span><span>PXT sec26 · Provided by Elliot PXT</span></footer></body></html>`;
    return res.send(html);
  }

  res.status(400).json({
    success: false,
    error: { code: 'UNSUPPORTED_FORMAT', message: 'Unsupported export format. Supported formats: json, markdown, html.' },
    requestId: req.requestId
  });
});

// Save New Security Report from actual analysis results
router.post('/', authenticateToken, async (req, res) => {
  const { title, scope, findings, analysis, scanId, status } = req.body || {};
  const userId = req.user.id;

  if (!title || !scope) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Report title and scope are required.' },
      requestId: req.requestId
    });
  }

  // Reject saving fabricated empty "success" report without either real findings, analysis payload, or linked scanId
  let verifiedAnalysis = analysis || null;
  if (!verifiedAnalysis && scanId) {
    const scanRow = await db.get('SELECT results_json FROM scans WHERE id = ? AND user_id = ?', scanId, userId);
    if (!scanRow) {
      return res.status(404).json({
        success: false,
        error: { code: 'SCAN_NOT_FOUND', message: 'Referenced scan record not found for report generation.' },
        requestId: req.requestId
      });
    }
    try { verifiedAnalysis = JSON.parse(scanRow.results_json || '{}'); } catch (e) {}
  }

  const normalizedFindings = Array.isArray(findings) ? findings : (verifiedAnalysis?.riskIndicators || []);
  const reportStatus = status || (verifiedAnalysis?.status === 'UNAVAILABLE' || verifiedAnalysis?.status === 'BLOCKED' ? 'diagnostic' : 'final');

  if (!verifiedAnalysis && normalizedFindings.length === 0) {
    return res.status(400).json({
      success: false,
      error: { code: 'ANALYSIS_REQUIRED', message: 'Cannot generate a report without completed analysis data or verified findings.' },
      requestId: req.requestId
    });
  }

  const storedPayload = {
    findings: normalizedFindings,
    analysis: verifiedAnalysis
  };

  const id = `rep_${generateId()}`;
  await db.runInTransaction(async (tx) => {
    await tx.run(
      'INSERT INTO reports (id, user_id, title, scope, findings_json, status) VALUES (?, ?, ?, ?, ?, ?)',
      id, userId, String(title).trim(), String(scope).trim(), JSON.stringify(storedPayload), reportStatus
    );
    await tx.run(
      'INSERT INTO audit_logs (id, user_id, action, target, ip_address) VALUES (?, ?, ?, ?, ?)',
      `aud_${generateId()}`, userId, 'REPORT_GENERATED', `${id} (${String(scope).trim()})`, req.ip || '127.0.0.1'
    );
  });

  res.status(201).json({
    success: true,
    requestId: req.requestId,
    id,
    title: String(title).trim(),
    scope: String(scope).trim(),
    status: reportStatus,
    message: 'Security report generated and saved successfully.'
  });
});

module.exports = router;
