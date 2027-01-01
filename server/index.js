const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const scanRoutes = require('./routes/scanRoutes');
const intelligenceRoutes = require('./routes/intelligenceRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const db = require('./db');
const { sanitizeErrorMessage } = require('./utils/sanitizeError');

const { apiLimiter, scanLimiter } = require('./middleware/rateLimiter');

const app = express();
const PORT = process.env.PORT || 5000;

// Security Hardening: Disable Express fingerprint
app.disable('x-powered-by');

// Security & CORS Middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : [
      'https://pxt-darvena.vercel.app',
      'https://pxtdarvena.vercel.app',
      'https://xelovo.vercel.app',
      'http://localhost:3000',
      'http://localhost:5000',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5000'
    ];

app.use(cors({
  origin: function (origin, callback) {
    // Allow same-origin or tools with no origin header (like mobile apps, curl)
    if (!origin) return callback(null, true);
    let isVercel = false;
    try {
      const hostname = new URL(origin).hostname;
      if (hostname.endsWith('.vercel.app') || hostname === 'vercel.app') {
        isVercel = true;
      }
    } catch (e) {}

    if (allowedOrigins.includes(origin) || isVercel || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('CORS access denied for origin: ' + origin), false);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request Correlation ID & Safe Diagnostic Telemetry (Never logs bodies, tokens, or credentials)
app.use((req, res, next) => {
  const start = Date.now();
  const incomingId = req.headers['x-request-id'];
  const requestId = (typeof incomingId === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incomingId))
    ? incomingId
    : `pxtd-${crypto.randomBytes(6).toString('hex')}`;

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const cleanPath = (req.originalUrl || req.path || '/').split('?')[0];
    if (cleanPath.startsWith('/api') || cleanPath.startsWith('/auth') || cleanPath.startsWith('/admin') || cleanPath.startsWith('/scans') || cleanPath.startsWith('/reports')) {
      const durationMs = Date.now() - start;
      const actor = req.user && req.user.id ? req.user.id : 'anonymous';
      console.info(JSON.stringify({
        ts: new Date().toISOString(),
        requestId,
        method: req.method,
        path: cleanPath,
        status: res.statusCode,
        durationMs,
        actor
      }));
    }
  });
  next();
});

// Custom OWASP Security Headers & Strict Content Security Policy
const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join('; ');

app.use((req, res, next) => {
  const isDocumentRoute = (req.path || '').startsWith('/documents/');
  res.setHeader(
    'Content-Security-Policy',
    isDocumentRoute
      ? "default-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'self'"
      : CSP_POLICY
  );
  res.setHeader('X-Frame-Options', isDocumentRoute ? 'SAMEORIGIN' : 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// Fetch Metadata Cross-Site Request Protection for state-changing /api/* routes
app.use('/api/', (req, res, next) => {
  res.setHeader('Vary', 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const fetchSite = req.get('Sec-Fetch-Site');
    if (fetchSite === 'cross-site') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'CROSS_SITE_FORBIDDEN',
          message: 'Cross-site state-changing API requests are blocked by PXTDARVENA security policy.'
        },
        requestId: req.requestId
      });
    }
  }
  next();
});

function noStorePrivateCache(req, res, next) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
}

// Ensure persistent database readiness only on valid mounted DB routers (runs after auth where applicable, never on /api/health or unknown 404 routes)
async function requireDatabaseReady(req, res, next) {
  try {
    await db.ensureReady();
    next();
  } catch (err) {
    res.status(err.statusCode || 503).json({
      success: false,
      error: {
        code: err.code || 'DATABASE_UNAVAILABLE',
        message: 'Database service unavailable.'
      },
      requestId: req.requestId
    });
  }
}

// Rate Limiting (Strictly under /api/* so React SPA routes like /reports, /admin, /tools never collide)
app.use('/api/', apiLimiter);
app.use('/api/scans/execute', scanLimiter);

// API Routes (Mounted exclusively under /api/* to avoid colliding with React SPA routes /reports and /admin)
app.use('/api/auth', noStorePrivateCache, requireDatabaseReady, authRoutes);
app.use('/api/admin', noStorePrivateCache, adminRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/reports', noStorePrivateCache, reportRoutes);
app.use('/api/user', noStorePrivateCache, userRoutes);

// Health Check & Diagnostic Inspection
app.get('/api/health', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  let dbHealth;
  try {
    dbHealth = db.checkHealth
      ? await db.checkHealth()
      : { connected: true, initialized: true, provider: db.engineLabel || 'Configured', persistent: Boolean(db.persistent), status: 'HEALTHY' };
  } catch (err) {
    console.error('[PXTDARVENA Health Route Error]', req.requestId, sanitizeErrorMessage(err));
    dbHealth = {
      connected: false,
      initialized: false,
      mode: db.mode || 'unknown',
      provider: db.engineLabel || 'Unknown',
      persistent: Boolean(db.persistent),
      errorCode: 'DATABASE_HEALTH_CHECK_ERROR',
      status: 'UNHEALTHY'
    };
  }
  const statusCode = dbHealth.connected ? 200 : 503;
  res.status(statusCode).json({
    success: Boolean(dbHealth.connected),
    requestId: req.requestId,
    status: dbHealth.connected ? 'PXTDARVENA Core Engine Online' : 'PXTDARVENA Database Unhealthy',
    api: {
      available: true,
      status: 'ONLINE'
    },
    brand: 'PXTDARVENA',
    attribution: 'PXT sec26',
    provider: 'Provided by Elliot PXT',
    tagline: 'Global Security Intelligence & Technology Platform',
    version: '2.0.0-Production',
    database: dbHealth,
    timestamp: new Date().toISOString()
  });
});

// Central JSON fallback for unmatched /api/* requests (Express 5 compatible)
app.use((req, res, next) => {
  const cleanPath = (req.path || '/').toLowerCase();
  const isApiRequest = cleanPath === '/api' || cleanPath.startsWith('/api/');

  if (isApiRequest) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'API_ROUTE_NOT_FOUND',
        message: `API route not found: ${req.method} ${req.originalUrl.split('?')[0]}`
      },
      requestId: req.requestId,
      status: 'NOT_FOUND'
    });
  }
  next();
});

// Central JSON Error Handling Middleware (ensures Express never returns HTML error pages)
app.use((err, req, res, next) => {
  const requestId = req.requestId || `pxtd-${crypto.randomBytes(6).toString('hex')}`;
  console.error('[PXTDARVENA Server Error]', requestId, sanitizeErrorMessage(err));

  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON_PAYLOAD', message: 'Malformed JSON request body.' },
      requestId,
      status: 'ERROR'
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: { code: 'FILE_TOO_LARGE', message: 'Uploaded file exceeds the 15MB maximum limit.' },
      requestId,
      status: 'ERROR'
    });
  }

  const status = err.status || err.statusCode || 500;
  const safeMessage = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal platform error occurred.'
    : sanitizeErrorMessage(err, 'Internal platform error occurred.');

  res.status(status).json({
    success: false,
    error: { code: err.code || 'SERVER_ERROR', message: safeMessage },
    requestId,
    status: 'ERROR'
  });
});

// Serve frontend static build in production
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
if (require('fs').existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath, {
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  }));
  app.get(/.*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[PXTDARVENA CORE] Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;

