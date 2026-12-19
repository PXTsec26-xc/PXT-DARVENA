const http = require('http');
const https = require('https');
const { URL } = require('url');
const { validateTargetWithDns } = require('../middleware/ssrfGuard');

function parseCookieAttributes(rawSetCookie) {
  const parts = String(rawSetCookie).split(';').map(p => p.trim()).filter(Boolean);
  const nameVal = parts[0] || '';
  const eqIdx = nameVal.indexOf('=');
  const name = eqIdx > 0 ? nameVal.slice(0, eqIdx).trim() : nameVal;

  const attrLower = parts.slice(1).map(p => p.toLowerCase());
  const hasSecure = attrLower.some(a => a === 'secure');
  const hasHttpOnly = attrLower.some(a => a === 'httponly');
  const sameSitePart = parts.slice(1).find(a => a.toLowerCase().startsWith('samesite='));
  const sameSite = sameSitePart ? sameSitePart.split('=')[1].trim() : 'Unspecified';
  const hasExpiration = attrLower.some(a => a.startsWith('expires=') || a.startsWith('max-age='));

  const issues = [];
  if (!hasSecure) issues.push('Missing Secure flag (transmissible over plaintext HTTP)');
  if (!hasHttpOnly) issues.push('Missing HttpOnly flag (readable by document.cookie JS)');
  if (sameSite === 'Unspecified') issues.push('Missing SameSite attribute (defaults vary by browser)');
  else if (sameSite.toLowerCase() === 'none' && !hasSecure) issues.push('SameSite=None requires Secure attribute');

  return {
    name,
    hasSecure,
    hasHttpOnly,
    sameSite,
    hasExpiration,
    issues,
    rawPreview: parts.slice(0, 5).join('; ')
  };
}

async function analyzePrivacy(inputUrl) {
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

  return new Promise((resolve) => {
    const parsed = new URL(target);
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;

    const req = client.get(target, {
      timeout: 8000,
      headers: { 'User-Agent': 'PXTDARVENA-Privacy-Inspector/2.0' }
    }, (res) => {
      let body = '';
      const finalize = () => {
        if (settled) return;
        settled = true;
        const headers = res.headers || {};

        const knownTrackers = [
          { name: 'Google Analytics', pattern: /google-analytics\.com|googletagmanager\.com|gtag/i },
          { name: 'Meta Pixel', pattern: /connect\.facebook\.net|fbevents\.js/i },
          { name: 'Hotjar Session Recording', pattern: /static\.hotjar\.com|hotjar/i },
          { name: 'Mixpanel Analytics', pattern: /cdn\.mxpnl\.com|mixpanel/i },
          { name: 'HubSpot Tracking', pattern: /js\.hs-scripts\.com|hubspot/i },
          { name: 'TikTok Pixel', pattern: /analytics\.tiktok\.com/i },
          { name: 'LinkedIn Insight Tag', pattern: /snap\.licdn\.com/i },
          { name: 'Clarity Session Replay', pattern: /clarity\.ms/i }
        ];

        const detectedTrackers = knownTrackers.filter(t => t.pattern.test(body)).map(t => t.name);
        const hasPrivacyPolicyLink = /privacy[-_]?policy|privacy\.html|privacy\.php|\bprivacy\b/i.test(body);

        const rawSetCookie = headers['set-cookie'];
        const setCookieHeaders = Array.isArray(rawSetCookie) ? rawSetCookie : (rawSetCookie ? [rawSetCookie] : []);
        const cookieCount = setCookieHeaders.length;
        const cookieAudit = setCookieHeaders.map(parseCookieAttributes);

        const penalty = detectedTrackers.length * 12 + cookieCount * 5 + (!hasPrivacyPolicyLink ? 20 : 0);
        const score = Math.max(10, 100 - penalty);

        resolve({
          target,
          statusCode: res.statusCode,
          timestamp: new Date().toISOString(),
          privacyScore: score,
          rating: score >= 80 ? 'Excellent Privacy Protection' : score >= 60 ? 'Moderate Privacy Exposure' : 'High Privacy Risk',
          privacyPolicyFound: hasPrivacyPolicyLink,
          detectedTrackers,
          totalTrackersFound: detectedTrackers.length,
          cookiesSetOnLanding: cookieCount,
          rawCookies: setCookieHeaders.map(c => c.split(';')[0]),
          cookieAudit,
          recommendations: [
            !hasPrivacyPolicyLink ? 'Add an explicit link to your Privacy Policy on the landing page.' : null,
            detectedTrackers.length > 3 ? 'Minimize third-party tracking scripts to respect user privacy and reduce exposure.' : null,
            cookieAudit.some(c => !c.hasSecure || !c.hasHttpOnly) ? 'Enforce Secure, HttpOnly, and SameSite=Lax/Strict attributes on cookies.' : null
          ].filter(Boolean)
        });
      };

      res.on('data', chunk => {
        if (body.length < 500000) {
          body += chunk;
        } else {
          res.destroy();
          finalize();
        }
      });

      res.on('end', finalize);
      res.on('error', () => finalize());
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      resolve({
        target,
        error: `Privacy scan failed: ${err.message}`,
        timestamp: new Date().toISOString()
      });
    });

    req.setTimeout(8000, () => {
      if (settled) return;
      settled = true;
      req.destroy();
      resolve({
        target,
        error: 'Privacy scan timed out connecting to host (8000ms).',
        timestamp: new Date().toISOString()
      });
    });
  });
}

module.exports = { analyzePrivacy, parseCookieAttributes };
