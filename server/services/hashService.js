const crypto = require('crypto');

function computeHashes(bufferOrText) {
  const isBuffer = Buffer.isBuffer(bufferOrText);
  const data = isBuffer ? bufferOrText : String(bufferOrText);

  const sha256 = crypto.createHash('sha256').update(data).digest('hex');
  const sha1 = crypto.createHash('sha1').update(data).digest('hex');
  const md5 = crypto.createHash('md5').update(data).digest('hex');
  const sha512 = crypto.createHash('sha512').update(data).digest('hex');

  return {
    sha256,
    sha1,
    md5,
    sha512,
    sizeBytes: isBuffer ? bufferOrText.length : Buffer.byteLength(data, 'utf8')
  };
}

function processEncoding(text, mode) {
  if (!text) return { result: '', mode };

  switch (mode) {
    case 'base64_encode':
      return { result: Buffer.from(text).toString('base64'), mode };
    case 'base64_decode':
      try {
        return { result: Buffer.from(text, 'base64').toString('utf8'), mode };
      } catch (e) {
        return { result: 'Error: Invalid Base64 String', mode };
      }
    case 'url_encode':
      return { result: encodeURIComponent(text), mode };
    case 'url_decode':
      try {
        return { result: decodeURIComponent(text), mode };
      } catch (e) {
        return { result: 'Error: Invalid URL Encoded String', mode };
      }
    case 'sha256':
      return { result: crypto.createHash('sha256').update(text).digest('hex'), mode };
    case 'sha512':
      return { result: crypto.createHash('sha512').update(text).digest('hex'), mode };
    case 'md5':
      return { result: crypto.createHash('md5').update(text).digest('hex'), mode };
    default:
      return { result: text, mode };
  }
}

function checkHashReputation(hash) {
  const cleanHash = String(hash || '').trim().toLowerCase();
  const isHex = /^[a-f0-9]+$/.test(cleanHash);
  const hashType = !isHex
    ? 'Text Payload (SHA-256 computed)'
    : cleanHash.length === 64
      ? 'SHA-256'
      : cleanHash.length === 40
        ? 'SHA-1'
        : cleanHash.length === 32
          ? 'MD5'
          : 'Unknown Hash Format';

  const hasVtApiKey = !!process.env.VIRUSTOTAL_API_KEY;
  if (!hasVtApiKey) {
    return {
      hash: cleanHash,
      status: 'UNAVAILABLE',
      configured: false,
      verdict: 'External reputation lookup unavailable (API key not configured).',
      reason: 'External threat intelligence API key is not configured on the PXTDARVENA server.',
      hashes: { hashType }
    };
  }

  return {
    hash: cleanHash,
    status: 'CONFIGURED',
    configured: true,
    hashes: { hashType }
  };
}

/**
 * Queries VirusTotal v3 API when VIRUSTOTAL_API_KEY is configured on server.
 */
async function queryHashReputationLive(hash) {
  const baseInfo = checkHashReputation(hash);
  if (!baseInfo.configured) {
    return baseInfo;
  }

  const cleanHash = baseInfo.hash;
  if (!/^[a-f0-9]{32,64}$/.test(cleanHash)) {
    return {
      ...baseInfo,
      status: 'INVALID_HASH',
      verdict: 'Input must be a valid MD5 (32), SHA-1 (40), or SHA-256 (64) hex digest for remote lookup.'
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`https://www.virustotal.com/api/v3/files/${cleanHash}`, {
      headers: { 'x-apikey': process.env.VIRUSTOTAL_API_KEY },
      signal: controller.signal
    });
    if (res.status === 404) {
      return {
        ...baseInfo,
        status: 'NOT_FOUND',
        verdict: 'Hash was not found in VirusTotal database.'
      };
    }
    if (!res.ok) {
      return {
        ...baseInfo,
        status: 'UNAVAILABLE',
        verdict: `VirusTotal API returned HTTP ${res.status}.`
      };
    }
    const json = await res.json();
    const stats = json?.data?.attributes?.last_analysis_stats || {};
    return {
      ...baseInfo,
      status: 'VERIFIED',
      stats,
      verdict: `VirusTotal analysis: ${stats.malicious || 0} malicious, ${stats.suspicious || 0} suspicious, ${stats.harmless || 0} harmless detections.`
    };
  } catch (err) {
    return {
      ...baseInfo,
      status: 'UNAVAILABLE',
      verdict: `VirusTotal lookup failed: ${err.message}`
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { computeHashes, processEncoding, checkHashReputation, queryHashReputationLive };
