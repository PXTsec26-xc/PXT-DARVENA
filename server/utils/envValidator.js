/**
 * PXTDARVENA Environment & Credential Configuration Validator
 *
 * Strictly validates format and placeholder safety for required production variables
 * without ever returning, logging, or exposing raw secret values.
 */

const PLACEHOLDER_LITERALS = new Set([
  '[sensitive]',
  'changeme',
  'secret',
  'jwt_secret',
  'your_turso_auth_token',
  'libsql://your-database.turso.io',
  'xelovo_secure_jwt_secret_key_change_in_production',
  'pxtdarvena_secure_jwt_secret_key_change_in_production'
]);

function isPlaceholderValue(raw) {
  if (raw === undefined || raw === null) return true;
  const trimmed = String(raw).trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_LITERALS.has(lower)) return true;
  if (lower.startsWith('replace_with_') || lower.startsWith('your_')) return true;
  return false;
}

function validateTursoUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (isPlaceholderValue(trimmed)) {
    return { valid: false, configured: false, reason: 'TURSO_DATABASE_URL is required (missing or uses a placeholder value).' };
  }

  if (trimmed.startsWith('file:')) {
    return {
      valid: true,
      configured: true,
      isLocalFile: true,
      identity: { protocol: 'file:', host: 'local-file' }
    };
  }

  let parsed;
  try {
    // Node URL parses libsql:// cleanly after swapping protocol for validation while preserving original protocol
    const match = /^([a-z][a-z0-9+.-]*):\/\//i.exec(trimmed);
    const scheme = match ? `${match[1].toLowerCase()}:` : '';
    if (!['libsql:', 'https:', 'http:'].includes(scheme)) {
      return { valid: false, configured: true, reason: 'TURSO_DATABASE_URL must use libsql://, https://, or file:.' };
    }
    parsed = new URL(trimmed.replace(/^libsql:\/\//i, 'https://'));
    if (!parsed.hostname || parsed.hostname === 'your-database.turso.io' || parsed.hostname.includes(' ')) {
      return { valid: false, configured: true, reason: 'TURSO_DATABASE_URL hostname is invalid or still a template.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, configured: true, reason: 'TURSO_DATABASE_URL must not embed inline credentials; supply TURSO_AUTH_TOKEN separately.' };
    }
    return {
      valid: true,
      configured: true,
      isLocalFile: false,
      identity: { protocol: scheme, host: parsed.hostname }
    };
  } catch (e) {
    return { valid: false, configured: true, reason: 'TURSO_DATABASE_URL is not a valid URL.' };
  }
}

function validateTursoAuthToken(rawToken, isLocalFile = false) {
  const trimmed = String(rawToken || '').trim();
  if (isLocalFile && !trimmed) {
    return { valid: true, configured: false, required: false };
  }
  if (isPlaceholderValue(trimmed)) {
    return { valid: false, configured: false, reason: 'TURSO_AUTH_TOKEN is required (missing or uses a placeholder value).' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, configured: true, reason: 'TURSO_AUTH_TOKEN must not contain whitespace or line breaks.' };
  }
  if (/[<>[\]"']/.test(trimmed)) {
    return { valid: false, configured: true, reason: 'TURSO_AUTH_TOKEN contains surrounding brackets or quotes.' };
  }
  if (trimmed.length < 16) {
    return { valid: false, configured: true, reason: 'TURSO_AUTH_TOKEN appears truncated (< 16 characters).' };
  }
  return { valid: true, configured: true, required: true };
}

function validateSecretStrength(rawSecret, envName, minLength) {
  const trimmed = String(rawSecret || '').trim();
  if (isPlaceholderValue(trimmed)) {
    return { valid: false, configured: false, reason: `${envName} is missing or uses a placeholder value.` };
  }
  if (/\r|\n/.test(trimmed)) {
    return { valid: false, configured: true, reason: `${envName} contains newline characters.` };
  }
  if (trimmed.length < minLength) {
    return { valid: false, configured: true, reason: `${envName} must be at least ${minLength} characters.` };
  }
  return { valid: true, configured: true };
}

/**
 * Returns non-secret boolean status and safe public DB host identity only.
 */
function inspectProductionEnvStatus(env = process.env) {
  const urlCheck = validateTursoUrl(env.TURSO_DATABASE_URL);
  const tokenCheck = validateTursoAuthToken(env.TURSO_AUTH_TOKEN, Boolean(urlCheck.isLocalFile));
  const jwtCheck = validateSecretStrength(env.JWT_SECRET, 'JWT_SECRET', 32);
  const bootCheck = validateSecretStrength(env.OWNER_BOOTSTRAP_SECRET, 'OWNER_BOOTSTRAP_SECRET', 16);

  const readyForDryRun = Boolean(urlCheck.valid && tokenCheck.valid);
  const readyForProduction = Boolean(urlCheck.valid && tokenCheck.valid && jwtCheck.valid && bootCheck.valid);

  return {
    readyForDryRun,
    readyForProduction,
    variables: {
      TURSO_DATABASE_URL: {
        configured: urlCheck.configured,
        valid: urlCheck.valid,
        ...(urlCheck.identity ? { identity: urlCheck.identity } : {}),
        ...(urlCheck.reason ? { reason: urlCheck.reason } : {})
      },
      TURSO_AUTH_TOKEN: {
        configured: tokenCheck.configured,
        valid: tokenCheck.valid,
        ...(tokenCheck.reason ? { reason: tokenCheck.reason } : {})
      },
      JWT_SECRET: {
        configured: jwtCheck.configured,
        valid: jwtCheck.valid,
        ...(jwtCheck.reason ? { reason: jwtCheck.reason } : {})
      },
      OWNER_BOOTSTRAP_SECRET: {
        configured: bootCheck.configured,
        valid: bootCheck.valid,
        ...(bootCheck.reason ? { reason: bootCheck.reason } : {})
      }
    }
  };
}

module.exports = {
  isPlaceholderValue,
  validateTursoUrl,
  validateTursoAuthToken,
  validateSecretStrength,
  inspectProductionEnvStatus
};
