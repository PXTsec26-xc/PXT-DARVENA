const API_BASE = '/api';
const DEFAULT_TIMEOUT_MS = 28000;

function getStoredToken() {
  return localStorage.getItem('pxtdarvena_token') || localStorage.getItem('xelovo_token');
}

function setStoredToken(token) {
  localStorage.setItem('pxtdarvena_token', token);
  localStorage.removeItem('xelovo_token');
}

export function clearStoredToken() {
  localStorage.removeItem('pxtdarvena_token');
  localStorage.removeItem('xelovo_token');
}

function getAuthHeader() {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Safely executes a fetch request, enforces a timeout, checks status & Content-Type,
 * reads the body stream once, and parses JSON only when valid JSON is returned.
 */
async function safeFetchJson(url, options = {}, defaultError = 'Request failed') {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, { ...options, signal: controller.signal });
  } catch (netErr) {
    clearTimeout(timeoutId);
    if (netErr && netErr.name === 'AbortError') {
      throw new Error('Request timed out waiting for server response. Please retry.');
    }
    throw new Error(`Network connection error: ${netErr?.message || 'Unable to reach platform server'}`);
  }
  clearTimeout(timeoutId);

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const requestId = res.headers.get('x-request-id') || null;
  const rawText = await res.text().catch(() => '');
  const trimmedText = rawText.trim();

  let payload = null;
  if (contentType.includes('application/json') && trimmedText) {
    try {
      payload = JSON.parse(trimmedText);
    } catch (parseErr) {
      throw new Error(`Server returned malformed JSON response (HTTP ${res.status}${requestId ? `, Ref: ${requestId}` : ''}).`);
    }
  } else if (!trimmedText) {
    if (!res.ok) {
      throw new Error(`${defaultError} (Empty HTTP ${res.status} response)`);
    }
    return { success: true, requestId };
  } else {
    // Non-JSON response (HTML error page, plain text Vercel 404, gateway error)
    const cleanText = trimmedText.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (res.status === 404) {
      throw new Error('Backend API service endpoint not found (HTTP 404). Please ensure the latest backend deployment is active.');
    }
    if (res.status === 502 || res.status === 504) {
      throw new Error('Backend server is temporarily unavailable or timed out. Please retry.');
    }
    if (!res.ok) {
      throw new Error(
        cleanText ? `Server returned HTTP ${res.status}: ${cleanText}` : `${defaultError} (HTTP ${res.status})`
      );
    }
    throw new Error(`Expected JSON response but server returned ${contentType || 'text/plain'}.`);
  }

  if (!res.ok) {
    const structuredMsg = payload && payload.error && typeof payload.error === 'object' ? payload.error.message : null;
    const rawMsg = payload && typeof payload.error === 'string' ? payload.error : payload?.message;
    const serverReqId = payload?.requestId || requestId;
    const baseMsg = structuredMsg || rawMsg || `${defaultError} (HTTP ${res.status})`;
    throw new Error(serverReqId && res.status >= 500 ? `${baseMsg} [Ref: ${serverReqId}]` : baseMsg);
  }

  if (payload && requestId && !payload.requestId) {
    payload.requestId = requestId;
  }
  return payload;
}

export { safeFetchJson };

export async function apiRegister(email, password, fullName) {
  const data = await safeFetchJson(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, fullName })
  }, 'Registration failed');

  if (data.token) setStoredToken(data.token);
  return data;
}

export async function apiLogin(email, password) {
  const data = await safeFetchJson(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  }, 'Login failed');

  if (data.token) setStoredToken(data.token);
  return data;
}

export async function apiExecuteScan(toolId, target, authorizationConfirmed = false, options = {}, file = null) {
  const headers = { ...getAuthHeader() };
  let body;

  if (file) {
    body = new FormData();
    body.append('toolId', toolId);
    body.append('target', target || '');
    body.append('authorizationConfirmed', authorizationConfirmed);
    body.append('options', JSON.stringify(options));
    body.append('file', file);
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({ toolId, target, authorizationConfirmed, options });
  }

  return safeFetchJson(`${API_BASE}/scans/execute`, {
    method: 'POST',
    headers,
    body
  }, 'Scan execution failed');
}

export async function apiFetchScanHistory() {
  return safeFetchJson(`${API_BASE}/scans/history`, {
    headers: getAuthHeader()
  }, 'Failed to fetch scan history');
}

export async function apiFetchIntelligenceOverview() {
  return safeFetchJson(`${API_BASE}/intelligence/overview`, {
    headers: getAuthHeader()
  }, 'Failed to fetch intelligence overview');
}

export async function apiSaveReport(title, scope, findings, extra = {}) {
  return safeFetchJson(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify({
      title,
      scope,
      findings,
      analysis: extra.analysis || null,
      scanId: extra.scanId || null,
      status: extra.status || undefined
    })
  }, 'Failed to save security report');
}

export async function apiFetchReports() {
  return safeFetchJson(`${API_BASE}/reports`, {
    headers: getAuthHeader()
  }, 'Failed to fetch security reports');
}

export async function apiFetchReportById(reportId) {
  return safeFetchJson(`${API_BASE}/reports/${encodeURIComponent(reportId)}`, {
    headers: getAuthHeader()
  }, 'Failed to fetch security report');
}

export async function apiGetCurrentUser() {
  return safeFetchJson(`${API_BASE}/auth/me`, {
    headers: getAuthHeader()
  }, 'Session invalid or expired');
}

export async function apiLogout() {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: getAuthHeader()
    });
  } catch (e) {}
  clearStoredToken();
  return { success: true };
}

export async function apiFetchBootstrapStatus() {
  return safeFetchJson(`${API_BASE}/auth/bootstrap-status`, {}, 'Failed to query bootstrap status');
}

export async function apiBootstrapOwner(bootstrapSecret, email, password, fullName) {
  const data = await safeFetchJson(`${API_BASE}/auth/bootstrap-owner`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bootstrapSecret, email, password, fullName })
  }, 'Owner bootstrap failed');

  if (data.token) setStoredToken(data.token);
  return data;
}

export async function apiFetchAdminOverview() {
  return safeFetchJson(`${API_BASE}/admin/overview`, {
    headers: getAuthHeader()
  }, 'Failed to fetch admin overview');
}

export async function apiFetchAdminUsers() {
  return safeFetchJson(`${API_BASE}/admin/users`, {
    headers: getAuthHeader()
  }, 'Failed to fetch platform accounts');
}

export async function apiUpdateUserRole(userId, role) {
  return safeFetchJson(`${API_BASE}/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify({ role })
  }, 'Failed to update user role');
}

export async function apiFetchAdminAuditLogs(limit = 50) {
  return safeFetchJson(`${API_BASE}/admin/audit-logs?limit=${limit}`, {
    headers: getAuthHeader()
  }, 'Failed to fetch audit logs');
}

export async function apiFetchUserPreferences() {
  return safeFetchJson(`${API_BASE}/user/preferences`, {
    headers: getAuthHeader()
  }, 'Failed to load user preferences');
}

export async function apiSaveUserPreferences(preferences) {
  return safeFetchJson(`${API_BASE}/user/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(preferences)
  }, 'Failed to save user preferences');
}
