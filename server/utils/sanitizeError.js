/**
 * PXTDARVENA Error Sanitization Utility
 *
 * Redacts database URLs, connection strings, JWT/Bearer tokens, auth tokens,
 * passwords, and sensitive query parameters before logging or returning errors.
 */

const URL_PATTERN = /(?:libsql|postgres(?:ql)?|mysql|sqlite|file|https?):\/\/[^\s"'`<>]+/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{4,})?\b/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const CRED_ASSIGN_PATTERN = /((?:auth_?token|token|password|passwd|secret|api_?key|jwt_?secret|owner_bootstrap_secret|turso_database_url|turso_auth_token)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi;

function sanitizeErrorMessage(input, fallback = 'An internal database or runtime error occurred.') {
  const raw = input instanceof Error ? input.message : String(input || '');
  if (!raw.trim()) return fallback;

  let cleaned = raw
    .replace(URL_PATTERN, '[REDACTED_URL]')
    .replace(BEARER_PATTERN, 'Bearer [REDACTED_TOKEN]')
    .replace(JWT_PATTERN, '[REDACTED_TOKEN]')
    .replace(CRED_ASSIGN_PATTERN, '$1[REDACTED]');

  // Collapse multi-line SQL stack payloads and clamp length
  cleaned = cleaned.replace(/[\r\n]+/g, ' ').trim();
  if (cleaned.length > 260) {
    cleaned = `${cleaned.slice(0, 257)}...`;
  }
  return cleaned || fallback;
}

function sanitizeError(err, fallback) {
  return {
    code: (err && typeof err.code === 'string' && err.code) || 'INTERNAL_ERROR',
    message: sanitizeErrorMessage(err, fallback)
  };
}

module.exports = {
  sanitizeErrorMessage,
  sanitizeError
};
