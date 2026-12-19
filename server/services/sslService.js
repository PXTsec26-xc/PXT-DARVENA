const tls = require('tls');
const { validateTargetWithDns } = require('../middleware/ssrfGuard');

async function inspectTLS(targetUrl) {
  let hostname = (targetUrl || '').trim().toLowerCase();
  hostname = hostname.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/:\d+$/, '');

  const ssrfCheck = await validateTargetWithDns(hostname);
  if (!ssrfCheck.valid) {
    return {
      target: hostname,
      valid: false,
      blockedBySsrf: true,
      error: `Blocked by SSRF Guard: ${ssrfCheck.reason}`,
      timestamp: new Date().toISOString()
    };
  }

  return new Promise((resolve) => {
    const port = 443;
    let settled = false;

    const socket = tls.connect(port, hostname, { servername: hostname, rejectUnauthorized: false }, () => {
      if (settled) return;
      settled = true;
      const cert = socket.getPeerCertificate(true);
      const cipher = socket.getCipher();
      const protocol = socket.getProtocol();

      if (!cert || Object.keys(cert).length === 0) {
        socket.end();
        return resolve({
          target: hostname,
          valid: false,
          error: 'No peer certificate returned or TLS connection rejected.',
          timestamp: new Date().toISOString()
        });
      }

      const validFrom = new Date(cert.valid_from);
      const validTo = new Date(cert.valid_to);
      const now = new Date();
      const daysRemaining = Math.floor((validTo - now) / (1000 * 60 * 60 * 24));
      const sans = cert.subjectaltname ? cert.subjectaltname.split(', ').map(s => s.replace(/^DNS:/, '')) : [];
      const isExpired = now > validTo;
      const isSelfSigned = cert.issuer && cert.subject && cert.issuer.CN === cert.subject.CN;

      const result = {
        target: hostname,
        timestamp: new Date().toISOString(),
        valid: !isExpired,
        authorizedByTrustStore: socket.authorized,
        authorizationError: socket.authorizationError || null,
        subject: {
          commonName: cert.subject ? cert.subject.CN : 'N/A',
          organization: cert.subject ? cert.subject.O || 'N/A' : 'N/A',
          country: cert.subject ? cert.subject.C || 'N/A' : 'N/A'
        },
        issuer: {
          commonName: cert.issuer ? cert.issuer.CN : 'N/A',
          organization: cert.issuer ? cert.issuer.O || 'N/A' : 'N/A',
          country: cert.issuer ? cert.issuer.C || 'N/A' : 'N/A'
        },
        validFrom: validFrom.toISOString(),
        validTo: validTo.toISOString(),
        daysRemaining,
        isExpired,
        isSelfSigned,
        fingerprint: cert.fingerprint,
        fingerprint256: cert.fingerprint256,
        serialNumber: cert.serialNumber,
        protocol: protocol || 'TLS',
        cipher: cipher ? { name: cipher.name, version: cipher.version } : null,
        sans,
        keyLength: cert.bits || 2048,
        summary: {
          grade: isExpired ? 'F' : isSelfSigned ? 'C' : daysRemaining < 15 ? 'B' : 'A+',
          status: isExpired ? 'Expired Certificate' : isSelfSigned ? 'Self-Signed Certificate' : 'Valid Trust Anchor',
          recommendation: isExpired ? 'Immediate replacement required.' : daysRemaining < 30 ? 'Renew certificate within 30 days.' : 'TLS configuration healthy.'
        }
      };

      socket.end();
      resolve(result);
    });

    socket.on('error', (err) => {
      if (settled) return;
      settled = true;
      resolve({
        target: hostname,
        valid: false,
        error: `TLS Handshake Error: ${err.message}`,
        timestamp: new Date().toISOString()
      });
    });

    socket.setTimeout(8000, () => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({
        target: hostname,
        valid: false,
        error: 'TLS Handshake Connection Timed Out (8000ms).',
        timestamp: new Date().toISOString()
      });
    });
  });
}

module.exports = {
  inspectTLS,
  inspectSSL: inspectTLS
};
