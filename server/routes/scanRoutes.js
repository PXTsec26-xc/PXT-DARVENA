const express = require('express');
const router = express.Router();
const multer = require('multer');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { validateTargetInput } = require('../middleware/ssrfGuard');
const { TOOL_NAMES, runUnifiedAnalysis, computeReportHash } = require('../services/analysisEngine');
const { sanitizeErrorMessage } = require('../utils/sanitizeError');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

// Import security services
const { buildExposureMap } = require('../services/exposureMapService');
const { analyzeLinkDNA } = require('../services/linkDnaService');
const { analyzeShadowSurface } = require('../services/shadowSurfaceService');
const { generateSignalZeroTimeline } = require('../services/signalZeroService');
const { computeHashes, processEncoding, queryHashReputationLive } = require('../services/hashService');
const { inspectMetadata } = require('../services/metadataService');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

// Master Scan Execution Router
router.post('/execute', authenticateToken, upload.single('file'), async (req, res) => {
  const { toolId, target, authorizationConfirmed, options } = req.body || {};
  const userId = req.user.id;

  if (!toolId || !TOOL_NAMES[toolId]) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_TOOL', message: toolId ? `Unsupported security tool ID: '${toolId}'.` : 'Tool ID is required.' },
      requestId: req.requestId
    });
  }

  if (req.file && req.file.size === 0) {
    return res.status(400).json({
      success: false,
      error: { code: 'EMPTY_FILE', message: 'Uploaded file is empty (0 bytes).' },
      requestId: req.requestId
    });
  }

  const isAuthConfirmed = authorizationConfirmed === true || authorizationConfirmed === 'true';
  let parsedOptions = {};
  try { parsedOptions = typeof options === 'string' ? JSON.parse(options) : (options || {}); } catch (e) {}

  // Required target validation by tool type
  const domainUrlRequiredTools = [
    'exposure-map', 'link-dna', 'shadow-surface', 'signal-zero',
    'header-inspector', 'tls-inspector', 'domain-intelligence', 'redirect-trace',
    'privacy-scanner', 'cookie-inspector', 'digital-footprint', 'breach-check'
  ];

  if (domainUrlRequiredTools.includes(toolId) && (!target || !String(target).trim())) {
    return res.status(400).json({
      success: false,
      error: { code: 'MISSING_TARGET', message: 'A valid target input is required for this security tool.' },
      requestId: req.requestId
    });
  }

  // SSRF Protection Guard for network tools
  const networkTools = [
    'exposure-map', 'link-dna', 'shadow-surface', 'signal-zero',
    'header-inspector', 'tls-inspector', 'domain-intelligence', 'redirect-trace',
    'privacy-scanner', 'cookie-inspector', 'digital-footprint'
  ];
  if (target && networkTools.includes(toolId)) {
    const ssrfCheck = validateTargetInput(target);
    if (!ssrfCheck.valid) {
      return res.status(400).json({
        success: false,
        error: { code: 'SSRF_BLOCKED', message: `Scan blocked by PXTDARVENA SSRF Guard: ${ssrfCheck.reason}` },
        requestId: req.requestId
      });
    }
  }

  // Shadow Surface authorization enforcement
  if (toolId === 'shadow-surface' && !isAuthConfirmed) {
    return res.status(403).json({
      success: false,
      error: { code: 'AUTHORIZATION_REQUIRED', message: 'Explicit authorization confirmation is required for Shadow Surface scan.' },
      requestId: req.requestId
    });
  }

  try {
    const effectiveTarget = target && String(target).trim()
      ? String(target).trim()
      : (req.file ? req.file.originalname : (toolId === 'security-header-generator' ? 'example.com' : ''));

    const unifiedAnalysis = await runUnifiedAnalysis(toolId, effectiveTarget, parsedOptions);
    let scanResults = unifiedAnalysis;

    switch (toolId) {
      case 'exposure-map':
        scanResults = { ...unifiedAnalysis, mapData: unifiedAnalysis.mapData || (await buildExposureMap(target, parsedOptions.orgName, parsedOptions.usernames)) };
        break;

      case 'link-dna':
        scanResults = { ...unifiedAnalysis, dnaData: unifiedAnalysis.dnaData || (await analyzeLinkDNA(target)) };
        break;

      case 'shadow-surface':
        scanResults = { ...unifiedAnalysis, shadowData: unifiedAnalysis.shadowData || (await analyzeShadowSurface(target, isAuthConfirmed)) };
        break;

      case 'signal-zero':
        scanResults = { ...unifiedAnalysis, signalData: unifiedAnalysis.signalData || (await generateSignalZeroTimeline(target, parsedOptions.targetUrl)) };
        break;

      case 'file-hash':
      case 'hash-generator': {
        if (!req.file && !effectiveTarget) {
          return res.status(400).json({
            success: false,
            error: { code: 'MISSING_INPUT', message: 'File upload, text payload, or hash string is required.' },
            requestId: req.requestId
          });
        }

        const ts = new Date().toISOString();
        const isHexDigest = !req.file && /^[a-f0-9]{32}$|^[a-f0-9]{40}$|^[a-f0-9]{64}$/i.test(effectiveTarget);
        const hashes = req.file
          ? computeHashes(req.file.buffer)
          : (isHexDigest ? null : computeHashes(effectiveTarget));
        const lookupHash = req.file ? hashes.sha256 : (isHexDigest ? effectiveTarget : hashes.sha256);
        const reputation = await queryHashReputationLive(lookupHash);

        const obs = [];
        const ev = [];
        const risks = [];

        if (req.file) {
          obs.push({ type: 'OBSERVED', text: `Computed cryptographic checksums for uploaded file '${req.file.originalname}' (${req.file.size} bytes).` });
        } else if (isHexDigest) {
          obs.push({ type: 'USER_PROVIDED', text: `Submitted ${reputation.hashes.hashType} hash digest for reputation inspection.` });
        } else {
          obs.push({ type: 'LOCAL_ANALYSIS', text: `Computed cryptographic checksums for text payload (${hashes.sizeBytes} bytes).` });
        }

        if (hashes) {
          ev.push({ category: 'SHA-256 Digest', status: 'VERIFIED', source: 'Node.js Crypto Engine', value: hashes.sha256, timestamp: ts });
          ev.push({ category: 'SHA-1 Digest', status: 'VERIFIED', source: 'Node.js Crypto Engine', value: hashes.sha1, timestamp: ts });
          ev.push({ category: 'MD5 Digest', status: 'VERIFIED', source: 'Node.js Crypto Engine', value: hashes.md5, timestamp: ts });
          ev.push({ category: 'SHA-512 Digest', status: 'VERIFIED', source: 'Node.js Crypto Engine', value: hashes.sha512, timestamp: ts });
        } else {
          ev.push({ category: reputation.hashes.hashType, status: 'USER_PROVIDED', source: 'Analyst Input', value: lookupHash, timestamp: ts });
        }

        if (reputation.status === 'UNAVAILABLE') {
          obs.push({ type: 'UNAVAILABLE', text: `${reputation.verdict} (${reputation.reason})` });
        } else {
          obs.push({ type: 'OBSERVED', text: reputation.verdict });
          ev.push({ category: 'Malware Reputation', status: reputation.status, source: 'VirusTotal v3 API', value: reputation.verdict, timestamp: ts });
          if (reputation.stats && (reputation.stats.malicious > 0 || reputation.stats.suspicious > 0)) {
            risks.push({ indicator: 'Malicious Hash Reputation Detected', impact: reputation.verdict, severity: 'CRITICAL' });
          }
        }

        const hashStatus = isHexDigest && reputation.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'COMPLETED';
        scanResults = {
          ...unifiedAnalysis,
          status: hashStatus,
          filename: req.file ? req.file.originalname : undefined,
          fileSizeBytes: req.file ? req.file.size : undefined,
          hashes,
          hash: lookupHash,
          reputation,
          classifiedObservations: obs,
          evidence: ev,
          riskIndicators: risks,
          severity: risks.length > 0 ? 'CRITICAL' : 'LOW',
          assessment: hashStatus === 'UNAVAILABLE'
            ? 'Hash reputation lookup unavailable (external threat intelligence provider unconfigured)'
            : (risks.length > 0 ? reputation.verdict : 'Cryptographic hash computation completed cleanly')
        };
        scanResults.reportHash = computeReportHash(scanResults);
        break;
      }

      case 'encoding-utility': {
        if (!effectiveTarget) {
          return res.status(400).json({
            success: false,
            error: { code: 'MISSING_INPUT', message: 'Input text is required.' },
            requestId: req.requestId
          });
        }
        const encMode = parsedOptions.mode || parsedOptions.encodingMode || 'base64_encode';
        const encOut = processEncoding(effectiveTarget, encMode);
        scanResults = {
          ...unifiedAnalysis,
          encoding: encOut,
          classifiedObservations: [
            { type: 'LOCAL_ANALYSIS', text: `Processed ${effectiveTarget.length} characters with transformation '${encMode}'.` },
            { type: 'OBSERVED', text: `Output: ${encOut.result}` }
          ],
          evidence: [
            { category: 'Encoding Output', status: 'VERIFIED', source: `Mode: ${encMode}`, value: encOut.result, timestamp: new Date().toISOString() }
          ],
          assessment: `Completed '${encMode}' transformation cleanly.`
        };
        scanResults.reportHash = computeReportHash(scanResults);
        break;
      }

      case 'metadata-inspector': {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            error: { code: 'MISSING_FILE', message: 'File upload is required for metadata inspection.' },
            requestId: req.requestId
          });
        }
        const blockedMimes = new Set(['text/html', 'application/javascript', 'text/javascript', 'image/svg+xml', 'application/x-msdownload', 'application/x-sh']);
        const lowerFile = String(req.file.originalname || '').toLowerCase();
        if (blockedMimes.has(String(req.file.mimetype || '').toLowerCase()) || /\.(html?|svg|exe|bat|cmd|sh|js)$/i.test(lowerFile)) {
          return res.status(400).json({
            success: false,
            error: { code: 'UNSUPPORTED_FILE_TYPE', message: 'Active scripts, HTML, and SVG uploads are rejected for security inspection safety.' },
            requestId: req.requestId
          });
        }
        const meta = inspectMetadata(req.file.originalname, req.file.buffer);
        const ts = new Date().toISOString();
        const obs = [
          { type: 'OBSERVED', text: `Inspected '${meta.filename}' (${meta.fileSizeBytes} bytes) | SHA-256: ${meta.sha256}` }
        ];
        const ev = [
          { category: 'File Integrity', status: 'VERIFIED', source: 'Uploaded File Buffer', value: `SHA-256: ${meta.sha256}`, timestamp: ts }
        ];
        const risks = [];

        Object.entries(meta.extractedProperties || {}).forEach(([k, v]) => {
          obs.push({ type: 'OBSERVED', text: `${k}: ${v}` });
          ev.push({ category: k, status: 'VERIFIED', source: 'File Binary / Header Parser', value: String(v), timestamp: ts });
        });

        if (meta.hasGpsData) {
          risks.push({ indicator: 'GPS Location Metadata Detected', impact: 'Embedded EXIF GPS tags can disclose physical coordinates.', severity: 'HIGH' });
        }
        if (meta.hasSensitiveExif) {
          risks.push({ indicator: 'Sensitive Author / Software Metadata Detected', impact: 'Embedded authoring or camera software identifiers present in file headers.', severity: 'MODERATE' });
        }

        scanResults = {
          ...unifiedAnalysis,
          metadata: meta,
          classifiedObservations: obs,
          evidence: ev,
          riskIndicators: risks,
          recommendedActions: meta.recommendations,
          severity: meta.hasGpsData ? 'HIGH' : (meta.hasSensitiveExif ? 'MODERATE' : 'LOW'),
          assessment: risks.length > 0
            ? `Metadata Inspection Completed — ${risks.length} privacy metadata indicator(s) detected`
            : 'Metadata Inspection Completed — No sensitive EXIF/Author tags found in signature check'
        };
        scanResults.reportHash = computeReportHash(scanResults);
        break;
      }

      case 'password-analyzer': {
        if (!effectiveTarget) {
          return res.status(400).json({
            success: false,
            error: { code: 'MISSING_INPUT', message: 'Password string is required.' },
            requestId: req.requestId
          });
        }
        const len = effectiveTarget.length;
        const hasUpper = /[A-Z]/.test(effectiveTarget);
        const hasLower = /[a-z]/.test(effectiveTarget);
        const hasNum = /[0-9]/.test(effectiveTarget);
        const hasSpec = /[^A-Za-z0-9]/.test(effectiveTarget);
        const poolSize = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasNum ? 10 : 0) + (hasSpec ? 32 : 0);
        const entropy = Math.round(len * Math.log2(poolSize || 1));

        scanResults = {
          ...unifiedAnalysis,
          input: '••••••••',
          passwordTelemetry: {
            length: len,
            entropyBits: entropy,
            characterDiversity: { hasUpper, hasLower, hasNum, hasSpec },
            strength: entropy > 80 ? 'Very Strong' : entropy > 60 ? 'Strong' : entropy > 40 ? 'Moderate' : 'Weak',
            warning: 'Passwords are never persisted in plaintext or audit history.'
          },
          assessment: entropy > 60 ? 'Strong structural password entropy' : 'Low or moderate password entropy detected'
        };
        break;
      }

      default:
        scanResults = unifiedAnalysis;
        break;
    }

    const scanId = scanResults.analysisId || `scn_${generateId()}`;
    const storedTarget = toolId === 'password-analyzer' ? '••••••••' : (effectiveTarget || 'File Assessment');
    const persistedStatus = (scanResults.status || 'COMPLETED').toLowerCase();
    const summaryText = JSON.stringify({ assessment: scanResults.assessment, status: scanResults.status }).substring(0, 200);

    await db.runInTransaction(async (tx) => {
      await tx.run(`
        INSERT INTO scans (id, user_id, tool_id, target, status, summary, results_json, authorization_confirmed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, scanId, userId, toolId, storedTarget, persistedStatus, summaryText, JSON.stringify(scanResults), isAuthConfirmed ? 1 : 0);

      await tx.run(`
        INSERT INTO tool_history (id, user_id, tool_id, target)
        VALUES (?, ?, ?, ?)
      `, generateId(), userId, toolId, storedTarget);
    });

    res.json({
      success: true,
      requestId: req.requestId,
      scanId,
      analysisId: scanResults.analysisId,
      toolId,
      target: storedTarget,
      status: persistedStatus,
      results: scanResults
    });

  } catch (err) {
    console.error('[PXTDARVENA Scan Execution Error]', req.requestId, sanitizeErrorMessage(err));
    res.status(500).json({
      success: false,
      error: { code: 'SCAN_EXECUTION_ERROR', message: 'Scan execution failed.' },
      requestId: req.requestId
    });
  }
});

// Fetch scan history (with summary metadata so ReportsPage can generate reports directly from real scans!)
router.get('/history', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const rows = await db.all('SELECT id, tool_id, target, status, summary, results_json, authorization_confirmed, created_at FROM scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', userId);
  const scans = rows.map(r => {
    let parsedResults = null;
    try { parsedResults = JSON.parse(r.results_json || '{}'); } catch (e) {}
    return {
      id: r.id,
      tool_id: r.tool_id,
      target: r.target,
      status: r.status,
      summary: r.summary,
      authorization_confirmed: !!r.authorization_confirmed,
      created_at: r.created_at,
      results: parsedResults
    };
  });
  res.json({ success: true, requestId: req.requestId, scans });
});

// Fetch single scan details
router.get('/:scanId', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const isOwner = req.user.role === 'owner';
  const scan = isOwner
    ? await db.get('SELECT * FROM scans WHERE id = ?', req.params.scanId)
    : await db.get('SELECT * FROM scans WHERE id = ? AND user_id = ?', req.params.scanId, userId);

  if (!scan) {
    return res.status(404).json({
      success: false,
      error: { code: 'SCAN_NOT_FOUND', message: 'Scan record not found.' },
      requestId: req.requestId
    });
  }
  res.json({
    success: true,
    requestId: req.requestId,
    ...scan,
    results: JSON.parse(scan.results_json || '{}')
  });
});

module.exports = router;
