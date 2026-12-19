const http = require('http');
const https = require('https');
const { URL } = require('url');
const { validateTargetWithDns } = require('../middleware/ssrfGuard');

function performHeaderRequest(target, method = 'HEAD') {
  return new Promise((resolve, reject) => {
    const parsed = new URL(target);
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;

    const req = client.request(target, {
      method,
      timeout: 7000,
      headers: { 'User-Agent': 'PXTDARVENA-Header-Inspector/2.0' }
    }, (res) => {
      if (settled) return;
      settled = true;
      const payload = { statusCode: res.statusCode, headers: res.headers };
      res.destroy();
      resolve(payload);
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });

    req.setTimeout(7000, () => {
      if (settled) return;
      settled = true;
      req.destroy();
      reject(new Error('Connection timeout inspecting HTTP headers (7000ms).'));
    });

    req.end();
  });
}

async function analyzeSecurityHeaders(inputUrl) {
  let target = (inputUrl || '').trim();
  if (!/^https?:\/\//i.test(target)) {
    target = `https://${target}`;
  }

  const ssrfCheck = await validateTargetWithDns(target);
  if (!ssrfCheck.valid) {
    return {
      target,
      blockedBySsrf: true,
      error: `Blocked by SSRF Guard: ${ssrfCheck.reason}`,
      timestamp: new Date().toISOString()
    };
  }

  try {
    let response = await performHeaderRequest(target, 'HEAD');
    // Fallback to GET (headers-only read) if server rejects HEAD
    if (response.statusCode === 405 || response.statusCode === 501) {
      response = await performHeaderRequest(target, 'GET');
    }

    const headers = response.headers || {};

    const headerMap = {
      'strict-transport-security': {
        name: 'Strict-Transport-Security (HSTS)',
        present: !!headers['strict-transport-security'],
        value: headers['strict-transport-security'] || null,
        importance: 'High',
        description: 'Enforces HTTPS connections and prevents SSL stripping attacks.',
        recommendation: 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains; preload'
      },
      'content-security-policy': {
        name: 'Content-Security-Policy (CSP)',
        present: !!headers['content-security-policy'],
        value: headers['content-security-policy'] || null,
        importance: 'Critical',
        description: 'Restricts resources (scripts, images, frames) loaded by browser to mitigate XSS.',
        recommendation: "Define default-src 'self'; script-src 'self' trusted-cdn.com;"
      },
      'x-frame-options': {
        name: 'X-Frame-Options',
        present: !!headers['x-frame-options'],
        value: headers['x-frame-options'] || null,
        importance: 'High',
        description: 'Prevents Clickjacking attacks by disabling page embedding in <frame> or <iframe>.',
        recommendation: 'Set X-Frame-Options: DENY or SAMEORIGIN'
      },
      'x-content-type-options': {
        name: 'X-Content-Type-Options',
        present: !!headers['x-content-type-options'],
        value: headers['x-content-type-options'] || null,
        importance: 'Medium',
        description: 'Prevents MIME-type sniffing.',
        recommendation: 'Set X-Content-Type-Options: nosniff'
      },
      'referrer-policy': {
        name: 'Referrer-Policy',
        present: !!headers['referrer-policy'],
        value: headers['referrer-policy'] || null,
        importance: 'Medium',
        description: 'Controls referrer information sent in HTTP headers when navigating away.',
        recommendation: 'Set Referrer-Policy: strict-origin-when-cross-origin'
      },
      'permissions-policy': {
        name: 'Permissions-Policy',
        present: !!headers['permissions-policy'],
        value: headers['permissions-policy'] || null,
        importance: 'Medium',
        description: 'Restricts access to browser features like camera, microphone, geolocation.',
        recommendation: 'Set Permissions-Policy: camera=(), microphone=(), geolocation=()'
      },
      'x-xss-protection': {
        name: 'X-XSS-Protection',
        present: !!headers['x-xss-protection'],
        value: headers['x-xss-protection'] || null,
        importance: 'Low',
        description: 'Legacy filter for cross-site scripting.',
        recommendation: 'Set X-XSS-Protection: 0 or rely on modern CSP.'
      }
    };

    const serverHeader = headers['server'] || null;
    const poweredByHeader = headers['x-powered-by'] || null;

    let presentCount = 0;
    const totalChecked = Object.keys(headerMap).length;
    Object.values(headerMap).forEach(h => {
      if (h.present) presentCount++;
    });

    const score = Math.round((presentCount / totalChecked) * 100);
    let grade = 'F';
    if (score >= 85) grade = 'A+';
    else if (score >= 70) grade = 'A';
    else if (score >= 50) grade = 'B';
    else if (score >= 35) grade = 'C';
    else if (score >= 20) grade = 'D';

    return {
      target,
      statusCode: response.statusCode,
      timestamp: new Date().toISOString(),
      score,
      grade,
      headersEvaluated: headerMap,
      rawHeaders: headers,
      serverFingerprint: {
        server: serverHeader,
        poweredBy: poweredByHeader,
        disclosesVersion: !!(serverHeader && /\d+\.\d+/.test(serverHeader)) || !!poweredByHeader
      },
      summary: {
        present: presentCount,
        missing: totalChecked - presentCount,
        total: totalChecked
      }
    };
  } catch (err) {
    return {
      target,
      error: `Header inspection failed: ${err.message}`,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = {
  analyzeSecurityHeaders,
  inspectHeaders: analyzeSecurityHeaders
};
