const http = require('http');
const https = require('https');
const { URL } = require('url');
const { validateTargetWithDns } = require('../middleware/ssrfGuard');

async function traceRedirects(inputUrl, maxHops = 10) {
  let currentUrl = (inputUrl || '').trim();
  if (!currentUrl) {
    return { origin: '', finalDestination: '', totalHops: 0, status: 'invalid', hops: [], error: 'Target URL is required.' };
  }
  if (!/^https?:\/\//i.test(currentUrl)) {
    currentUrl = `https://${currentUrl}`;
  }

  const hops = [];
  const visited = new Set();
  let finalDestination = currentUrl;
  let status = 'completed';
  let ssrfBlocked = false;
  let errorMsg = null;

  for (let step = 0; step < maxHops; step++) {
    // Revalidate EVERY URL / redirect hop against SSRF guard & DNS resolution before opening any socket
    const ssrfCheck = await validateTargetWithDns(currentUrl);
    if (!ssrfCheck.valid) {
      hops.push({
        step: step + 1,
        url: currentUrl,
        statusCode: null,
        error: `Blocked by SSRF Guard: ${ssrfCheck.reason}`
      });
      status = 'blocked_ssrf';
      ssrfBlocked = true;
      errorMsg = `Redirect target blocked by SSRF Guard: ${ssrfCheck.reason}`;
      break;
    }

    if (visited.has(currentUrl)) {
      hops.push({
        step: step + 1,
        url: currentUrl,
        statusCode: null,
        error: 'Redirect Loop Detected'
      });
      status = 'redirect_loop';
      break;
    }
    visited.add(currentUrl);

    let stepInfo;
    try {
      stepInfo = await fetchSingleHop(currentUrl, 'HEAD');
      if (stepInfo.statusCode === 405 || stepInfo.statusCode === 501) {
        stepInfo = await fetchSingleHop(currentUrl, 'GET');
      }
    } catch (err) {
      hops.push({
        step: step + 1,
        url: currentUrl,
        statusCode: null,
        error: err.message
      });
      if (step === 0) {
        status = 'unavailable';
        errorMsg = err.message;
      }
      break;
    }

    hops.push({
      step: step + 1,
      url: currentUrl,
      statusCode: stepInfo.statusCode,
      statusMessage: stepInfo.statusMessage,
      headers: {
        location: stepInfo.location || null,
        server: stepInfo.server || null
      },
      https: currentUrl.startsWith('https://')
    });

    if (stepInfo.location && [301, 302, 303, 307, 308].includes(stepInfo.statusCode)) {
      let resolvedNext;
      try {
        resolvedNext = new URL(stepInfo.location, currentUrl).href;
      } catch (e) {
        resolvedNext = stepInfo.location;
      }
      currentUrl = resolvedNext;
      finalDestination = currentUrl;
    } else {
      finalDestination = currentUrl;
      break;
    }
  }

  // Analyze redirect path risk
  let hasHttpsDowngrade = false;
  let domainChanges = 0;

  for (let i = 0; i < hops.length - 1; i++) {
    if (hops[i].https && hops[i + 1] && hops[i + 1].url && !hops[i + 1].url.startsWith('https://')) {
      hasHttpsDowngrade = true;
    }
    try {
      const h1 = new URL(hops[i].url).hostname;
      const h2 = new URL(hops[i + 1].url).hostname;
      if (h1 !== h2) domainChanges++;
    } catch (e) {}
  }

  return {
    origin: inputUrl,
    finalDestination,
    totalHops: hops.length,
    status,
    ssrfBlocked,
    error: errorMsg,
    hops,
    riskIndicators: {
      hasHttpsDowngrade,
      domainChanges,
      excessiveRedirects: hops.length > 4,
      potentialOpenRedirect: domainChanges > 1
    },
    timestamp: new Date().toISOString()
  };
}

function fetchSingleHop(targetUrl, method = 'HEAD') {
  return new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return reject(new Error(`Disallowed redirect protocol: ${parsed.protocol}`));
    }
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;

    const req = client.request(targetUrl, {
      method,
      timeout: 5000,
      headers: { 'User-Agent': 'PXTDARVENA-Security-Inspector/2.0' }
    }, (res) => {
      if (settled) return;
      settled = true;
      const info = {
        statusCode: res.statusCode,
        statusMessage: res.statusMessage,
        location: res.headers['location'],
        server: res.headers['server']
      };
      res.destroy();
      resolve(info);
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    req.setTimeout(5000, () => {
      if (settled) return;
      settled = true;
      req.destroy();
      reject(new Error('Hop connection timeout (5000ms)'));
    });
    req.end();
  });
}

module.exports = { traceRedirects };
