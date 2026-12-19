const net = require('net');
const dns = require('dns').promises;
const { URL } = require('url');

/**
 * Validates target domain/IP to prevent Server-Side Request Forgery (SSRF)
 * against internal networks, loopback addresses, and cloud metadata endpoints.
 */
function isPrivateOrLoopbackIp(ip) {
  if (!ip || !net.isIP(ip)) return false;

  // Unwrap IPv4-mapped IPv6 addresses (e.g., ::ffff:127.0.0.1)
  let normalizedIp = ip.trim().toLowerCase();
  if (normalizedIp.startsWith('::ffff:')) {
    const mapped = normalizedIp.slice(7);
    if (net.isIPv4(mapped)) {
      normalizedIp = mapped;
    }
  }

  // IPv4 Checks
  if (net.isIPv4(normalizedIp)) {
    const parts = normalizedIp.split('.').map(Number);

    // 127.0.0.0/8 (Loopback)
    if (parts[0] === 127) return true;

    // 10.0.0.0/8 (Private Class A)
    if (parts[0] === 10) return true;

    // 172.16.0.0/12 (Private Class B)
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;

    // 192.168.0.0/16 (Private Class C)
    if (parts[0] === 192 && parts[1] === 168) return true;

    // 169.254.0.0/16 (Link-Local / Cloud Metadata e.g. 169.254.169.254)
    if (parts[0] === 169 && parts[1] === 254) return true;

    // 100.64.0.0/10 (Carrier-Grade NAT / Shared Address Space)
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;

    // 0.0.0.0/8 (Unspecified / This host)
    if (parts[0] === 0) return true;

    // 224.0.0.0/4+ (Multicast & Reserved)
    if (parts[0] >= 224) return true;
  }

  // IPv6 Checks
  if (net.isIPv6(normalizedIp)) {
    if (
      normalizedIp === '::1' ||
      normalizedIp === '::' ||
      normalizedIp.startsWith('fe80:') ||
      normalizedIp.startsWith('fc00:') ||
      normalizedIp.startsWith('fd') ||
      normalizedIp.startsWith('ff')
    ) {
      return true;
    }
  }

  return false;
}

function validateTargetInput(inputTarget) {
  if (!inputTarget || typeof inputTarget !== 'string') {
    return { valid: false, reason: 'Empty or invalid target input.' };
  }

  let hostname = inputTarget.trim();
  if (/[\s\r\n\t]/.test(hostname)) {
    return { valid: false, reason: 'Target contains whitespace or control characters.' };
  }

  // Block non-HTTP schemes if an explicit scheme is present
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(hostname) && !/^https?:\/\//i.test(hostname)) {
    return { valid: false, reason: 'Only HTTP and HTTPS protocols are permitted for network targets.' };
  }

  // If full URL provided, extract hostname
  if (/^https?:\/\//i.test(hostname)) {
    try {
      const parsed = new URL(hostname);
      if (parsed.username || parsed.password) {
        return { valid: false, reason: 'URL credentials (user:pass@host) are not permitted.' };
      }
      hostname = parsed.hostname;
    } catch (e) {
      return { valid: false, reason: 'Malformed URL format.' };
    }
  } else {
    // Strip path/query if raw domain/path passed without scheme
    hostname = hostname.split('/')[0].split('?')[0].split('#')[0];
  }

  // Handle IPv6 brackets or host:port
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    hostname = hostname.slice(1, -1).toLowerCase();
  } else if ((hostname.match(/:/g) || []).length === 1) {
    hostname = hostname.split(':')[0].toLowerCase();
  } else {
    hostname = hostname.toLowerCase();
  }

  if (!hostname) {
    return { valid: false, reason: 'Target hostname is missing.' };
  }

  // Dword / Decimal / Hexadecimal obfuscated IP checks
  if (/^0x[0-9a-f]+$/i.test(hostname) || /^\d{8,11}$/.test(hostname)) {
    return { valid: false, reason: `Target '${hostname}' uses restricted numeric/hexadecimal IP encoding.` };
  }

  // Octal IP notation checks (e.g. 0177.0.0.1)
  if (/^0\d+(\.0\d+)*$/.test(hostname)) {
    return { valid: false, reason: `Target '${hostname}' uses restricted octal IP notation.` };
  }

  // Check forbidden hostnames
  const forbiddenHostnames = ['localhost', 'loopback', '0.0.0.0', '127.0.0.1', 'metadata.google.internal', 'instance-data', 'metadata.aws.internal'];
  if (
    forbiddenHostnames.includes(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    return { valid: false, reason: `Target '${hostname}' resolves to restricted local/internal infrastructure.` };
  }

  // Check direct IP address
  if (net.isIP(hostname) && isPrivateOrLoopbackIp(hostname)) {
    return { valid: false, reason: `Target IP '${hostname}' is a restricted private/loopback network address.` };
  }

  return { valid: true, hostname };
}

/**
 * Resolves DNS for non-IP hostnames and verifies that none of the returned IPs
 * belong to private, loopback, link-local, or cloud metadata address ranges.
 * Defends against DNS-rebinding and internal DNS record SSRF bypasses.
 */
async function validateTargetWithDns(inputTarget) {
  const syncCheck = validateTargetInput(inputTarget);
  if (!syncCheck.valid) return syncCheck;

  const { hostname } = syncCheck;
  if (net.isIP(hostname)) {
    return syncCheck;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    for (const rec of records) {
      if (isPrivateOrLoopbackIp(rec.address)) {
        return {
          valid: false,
          hostname,
          reason: `Target '${hostname}' resolved to restricted internal IP (${rec.address}).`
        };
      }
    }
    return { valid: true, hostname, resolvedIps: records.map(r => r.address) };
  } catch (err) {
    // Allow callers to report natural DNS lookup failure (NXDOMAIN / unreachable) cleanly
    return { valid: true, hostname, dnsUnresolved: true };
  }
}

module.exports = {
  isPrivateOrLoopbackIp,
  validateTargetInput,
  validateTargetWithDns
};
