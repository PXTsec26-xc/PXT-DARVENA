/**
 * Safe Stage D Environment Check Helper (Strictly Non-Secret Diagnostic Flags Only)
 * Run with: node --env-file=.env.production.local server/scripts/checkStageDEnv.js
 * Never prints secret values, tokens, hostnames, or raw connection URIs.
 */

const fs = require('fs');
const path = require('path');
const { isPlaceholderValue, validateTursoUrl, inspectProductionEnvStatus } = require('../utils/envValidator');

function inspectTursoUrlLineFlags() {
  const envPath = path.join(process.cwd(), '.env.production.local');
  let linePresent = false;
  let hasSurroundingQuotes = false;
  let hasLeadingOrTrailingWhitespace = false;
  if (fs.existsSync(envPath)) {
    const rawLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    const urlLine = rawLines.find((l) => /^\s*TURSO_DATABASE_URL\s*=/.test(l));
    if (urlLine) {
      linePresent = true;
      const right = urlLine.slice(urlLine.indexOf('=') + 1);
      const trimmedRight = right.trim();
      hasLeadingOrTrailingWhitespace = right !== trimmedRight;
      hasSurroundingQuotes =
        (trimmedRight.startsWith('"') && trimmedRight.endsWith('"')) ||
        (trimmedRight.startsWith("'") && trimmedRight.endsWith("'"));
    }
  }

  const parsed = process.env.TURSO_DATABASE_URL;
  const rawStr = typeof parsed === 'string' ? parsed : '';
  const trimmed = rawStr.trim();
  const urlResult = validateTursoUrl(rawStr);
  const libsqlIdx = trimmed.toLowerCase().indexOf('libsql://');
  const prefixBeforeLibsql = libsqlIdx > 0 ? trimmed.slice(0, libsqlIdx) : '';

  const tokRaw = String(process.env.TURSO_AUTH_TOKEN || '').trim();
  const unwrappedUrl = trimmed.replace(/^<(.+)>$/, '$1').replace(/^\[(.+)\]$/, '$1').trim();
  return {
    linePresent,
    empty: trimmed.length === 0,
    hasSurroundingQuotes,
    hasLeadingOrTrailingWhitespace: hasLeadingOrTrailingWhitespace || rawStr !== trimmed,
    hasInternalWhitespace: /\s/.test(trimmed),
    looksLikeJwtToken: /^[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+$/.test(trimmed),
    startsWithEyJ: trimmed.startsWith('eyJ'),
    hasSupportedScheme: /^(libsql:\/\/|https:\/\/|http:\/\/|file:)/i.test(trimmed),
    containsLibsqlAnywhere: /libsql:\/\//i.test(trimmed),
    containsTursoIo: /\.turso\.io/i.test(trimmed),
    libsqlIndex: libsqlIdx,
    prefixLen: prefixBeforeLibsql.length,
    prefixStartsWithQuote: /^["']/.test(prefixBeforeLibsql),
    prefixContainsEquals: prefixBeforeLibsql.includes('='),
    prefixHasTursoVarName: /TURSO_DATABASE_URL/i.test(prefixBeforeLibsql),
    prefixIsZeroWidthOrBom: /^[\u200B-\u200D\uFEFF]$/.test(prefixBeforeLibsql),
    prefixIsNonWhitespaceAscii: /^[\x21-\x7E]$/.test(prefixBeforeLibsql),
    wrappedInAngleBrackets: /^<.*>$/.test(trimmed),
    wrappedInSquareBrackets: /^\[.*\]$/.test(trimmed),
    bracketUnwrappedUrlValid: validateTursoUrl(unwrappedUrl).valid,
    tokenWrappedInAngleOrSquareBrackets: /^<.*>$|^\[.*\]$/.test(tokRaw),
    hasAngleOrSquareBrackets: /[<>[\]]/.test(trimmed),
    endsWithEscapedNewline: /\\n$|\\r$/.test(trimmed),
    validationError: urlResult.reason || null
  };
}

const status = inspectProductionEnvStatus(process.env);
const sanitizedVariables = {};
for (const [name, info] of Object.entries(status.variables || {})) {
  const raw = process.env[name];
  const presentInEnv = typeof raw === 'string' && raw.trim().length > 0;
  const placeholder = isPlaceholderValue(raw);
  const valid = Boolean(info && info.valid);
  let classification = 'VALID';
  if (!presentInEnv) {
    classification = 'MISSING';
  } else if (placeholder) {
    classification = 'PLACEHOLDER';
  } else if (!valid) {
    classification = 'INVALID_FORMAT';
  }
  sanitizedVariables[name] = {
    present: presentInEnv,
    isPlaceholder: placeholder,
    valid,
    status: classification
  };
}

const sanitizedReport = {
  dryRunConfigured: Boolean(status.readyForDryRun),
  productionConfigurationComplete: Boolean(status.readyForProduction),
  variables: sanitizedVariables,
  tursoDatabaseUrlDiagnostics: inspectTursoUrlLineFlags()
};

console.log(JSON.stringify(sanitizedReport, null, 2));
process.exit(sanitizedReport.dryRunConfigured ? 0 : 1);
