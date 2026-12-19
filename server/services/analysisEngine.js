const crypto = require('crypto');
const { validateTargetInput, validateTargetWithDns } = require('../middleware/ssrfGuard');

const dnsService = require('./dnsService');
const sslService = require('./sslService');
const headerService = require('./headerService');
const redirectService = require('./redirectService');
const linkDnaService = require('./linkDnaService');
const shadowSurfaceService = require('./shadowSurfaceService');
const exposureMapService = require('./exposureMapService');
const signalZeroService = require('./signalZeroService');
const privacyService = require('./privacyService');
const hashService = require('./hashService');
const securityHeaderGeneratorService = require('./securityHeaderGeneratorService');

const TOOL_NAMES = {
  'header-inspector': 'Security Header Inspector',
  'tls-inspector': 'TLS / SSL Certificate Inspector',
  'domain-intelligence': 'Domain & DNS Intelligence',
  'redirect-trace': 'URL Redirect & Hops Tracer',
  'privacy-scanner': 'Privacy & Tracker Footprint Scanner',
  'cookie-inspector': 'Cookie Security Inspector',
  'digital-footprint': 'Digital Footprint & Asset Discovery',
  'security-header-generator': 'Security Header Generator',
  'exposure-map': 'PXTDARVENA Exposure Map',
  'link-dna': 'PXTDARVENA Link DNA',
  'shadow-surface': 'PXTDARVENA Shadow Surface',
  'signal-zero': 'PXTDARVENA Signal Zero',
  'breach-check': 'Breach Exposure Check',
  'file-hash': 'File & Hash Intelligence',
  'hash-generator': 'Cryptographic Hash Generator',
  'metadata-inspector': 'Metadata Inspector & Cleaner',
  'encoding-utility': 'Encoding & Hash Utility',
  'password-analyzer': 'Password Strength Analyzer'
};

/**
 * Generates a unique PXTDARVENA Analysis ID in the format PXTD-YYYYMMDD-XXXXXXXX
 */
function generateAnalysisId() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `PXTD-${dateStr}-${randomHex}`;
}

/**
 * Computes a real SHA-256 integrity digest for the analysis payload
 */
function computeReportHash(payload) {
  const cleanStr = JSON.stringify(payload);
  return crypto.createHash('sha256').update(cleanStr).digest('hex');
}

function deriveHonestAssessment(result) {
  if (result.status === 'BLOCKED') {
    return 'Scan Blocked by PXTDARVENA SSRF Security Policy';
  }
  if (result.status === 'UNAVAILABLE') {
    return result.assessment || 'Analysis Unavailable — Target unreachable or external provider unconfigured';
  }
  if (result.riskIndicators && result.riskIndicators.length > 0) {
    return `Completed — ${result.riskIndicators.length} security indicator(s) observed requiring review`;
  }
  return 'Checks Completed — No suspicious indicator observed in available telemetry (does not guarantee safety)';
}

/**
 * Master Real-Time Analysis Engine Orchestrator
 */
async function runUnifiedAnalysis(toolId, rawInput, options = {}) {
  const startTime = Date.now();
  const analysisId = generateAnalysisId();
  const timestamp = new Date().toISOString();

  const networkTools = [
    'header-inspector', 'tls-inspector', 'domain-intelligence', 'redirect-trace',
    'link-dna', 'shadow-surface', 'exposure-map', 'signal-zero',
    'privacy-scanner', 'cookie-inspector', 'digital-footprint'
  ];
  const isNetworkTool = networkTools.includes(toolId);

  let targetValidation = { valid: true, hostname: rawInput };
  if (isNetworkTool && typeof rawInput === 'string' && rawInput.trim()) {
    targetValidation = await validateTargetWithDns(rawInput);
    if (!targetValidation.valid) {
      const failedPayload = {
        analysisId,
        toolId,
        toolName: TOOL_NAMES[toolId] || toolId,
        input: rawInput,
        startedAt: timestamp,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startTime,
        status: 'BLOCKED',
        provenance: 'BLOCKED',
        riskScore: null,
        assessment: 'Scan Blocked by PXTDARVENA SSRF Security Policy',
        error: targetValidation.reason,
        classifiedObservations: [
          { type: 'BLOCKED', text: `Scan aborted by PXTDARVENA SSRF Guard: ${targetValidation.reason}` }
        ],
        evidence: [],
        sources: [{ name: 'PXTDARVENA SSRF Shield', status: 'BLOCKED', timestamp }],
        riskIndicators: [{ indicator: 'SSRF Violation Attempt', impact: targetValidation.reason, severity: 'CRITICAL' }],
        recommendedActions: ['Submit only authorized public domain names or public URLs. Internal, loopback, and metadata addresses are prohibited.'],
        severity: 'CRITICAL',
        confidence: 'HIGH',
        limitations: ['Target input is restricted by security policy. Internal/loopback targets cannot be scanned.'],
        unverifiedAspects: ['DNS Resolution', 'TLS Certificate Handshake', 'Live HTTP Probe', 'External Reputation Intelligence']
      };
      failedPayload.reportHash = computeReportHash(failedPayload);
      return failedPayload;
    }
  }

  const targetHost = targetValidation.hostname || rawInput;
  const fullTargetUrl = (typeof rawInput === 'string' && rawInput.trim()) ? rawInput.trim() : targetHost;

  const result = {
    analysisId,
    toolId,
    toolName: TOOL_NAMES[toolId] || toolId,
    input: rawInput,
    normalizedInput: targetHost,
    startedAt: timestamp,
    completedAt: null,
    durationMs: 0,
    status: 'COMPLETED',
    provenance: isNetworkTool ? 'LIVE' : (['file-hash', 'hash-generator', 'encoding-utility', 'metadata-inspector', 'password-analyzer'].includes(toolId) ? 'LOCAL' : 'USER_PROVIDED'),
    riskScore: null,
    assessment: '',
    classifiedObservations: [],
    evidence: [],
    sources: [],
    riskIndicators: [],
    recommendedActions: [],
    severity: 'LOW',
    confidence: 'HIGH',
    limitations: [
      'Analysis is strictly based on direct network probes, local cryptanalysis, or supplied telemetry at timestamp of scan.',
      'Absence of findings in checked vectors does not guarantee overall security.'
    ],
    unverifiedAspects: [],
    technicalExplanation: '',
    attackScenarios: [],
    defensiveRecommendations: [],
    reportHash: ''
  };

  try {
    switch (toolId) {
      case 'header-inspector': {
        const headerData = await headerService.analyzeSecurityHeaders(fullTargetUrl);
        result.sources.push({ name: 'Direct HTTP/HTTPS Socket Probe', status: headerData.error ? 'UNAVAILABLE' : 'VERIFIED', timestamp });
        result.headerData = headerData;

        if (headerData.blockedBySsrf) {
          result.status = 'BLOCKED';
          result.provenance = 'BLOCKED';
          result.severity = 'CRITICAL';
          result.classifiedObservations.push({ type: 'BLOCKED', text: headerData.error });
        } else if (headerData.error) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: headerData.error });
          result.assessment = `Header probe unavailable: ${headerData.error}`;
        } else {
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Target responded with HTTP status code ${headerData.statusCode}` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Security Header Coverage: ${headerData.summary.present}/${headerData.summary.total} checks passed (Grade: ${headerData.grade})` });
          result.riskScore = Math.max(0, 100 - headerData.score);

          result.scoreBreakdown = headerData.headersEvaluated
            ? Object.entries(headerData.headersEvaluated).map(([, h]) => ({
                rule: h.name,
                status: h.present ? 'PRESENT' : 'MISSING',
                impact: h.present ? 'Mitigated' : `${h.importance} missing header exposure`
              }))
            : [];

          if (headerData.headersEvaluated) {
            Object.entries(headerData.headersEvaluated).forEach(([, h]) => {
              if (h.present) {
                result.evidence.push({
                  category: 'Security Headers',
                  status: 'VERIFIED',
                  source: 'HTTP Response Header',
                  value: `${h.name}: ${h.value}`,
                  timestamp
                });
              } else {
                if (h.importance === 'Critical' || h.importance === 'High' || h.importance === 'Medium') {
                  result.riskIndicators.push({
                    indicator: `Missing ${h.name}`,
                    impact: h.description,
                    severity: h.importance.toUpperCase()
                  });
                  result.recommendedActions.push(h.recommendation);
                }
              }
            });
          }

          if (headerData.serverFingerprint && headerData.serverFingerprint.server) {
            result.evidence.push({
              category: 'Server Fingerprint',
              status: 'VERIFIED',
              source: 'Server Header',
              value: headerData.serverFingerprint.server,
              timestamp
            });
          }

          result.severity = headerData.score < 40 ? 'HIGH' : headerData.score < 70 ? 'MODERATE' : 'LOW';
        }
        result.unverifiedAspects.push('External Threat Intelligence Feeds', 'Active Penetration Testing / Payload Execution');
        break;
      }

      case 'tls-inspector': {
        const tlsData = await sslService.inspectTLS(targetHost);
        result.sources.push({ name: 'TLS Socket Handshake', status: tlsData.error ? 'UNAVAILABLE' : 'VERIFIED', timestamp });
        result.tlsData = tlsData;

        if (tlsData.blockedBySsrf) {
          result.status = 'BLOCKED';
          result.provenance = 'BLOCKED';
          result.severity = 'CRITICAL';
          result.classifiedObservations.push({ type: 'BLOCKED', text: tlsData.error });
        } else if (tlsData.error) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: tlsData.error });
          result.assessment = `TLS inspection unavailable: ${tlsData.error}`;
        } else if (tlsData.valid !== undefined) {
          const issuerName = (tlsData.issuer && (tlsData.issuer.commonName || tlsData.issuer.organization)) || 'N/A';
          const subjectName = (tlsData.subject && (tlsData.subject.commonName || tlsData.subject.organization)) || 'N/A';

          result.classifiedObservations.push({ type: 'OBSERVED', text: `TLS Certificate Issuer: '${issuerName}'` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `TLS Protocol: '${tlsData.protocol || 'Unknown'}'` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Certificate Valid Until: ${tlsData.validTo || 'Unknown'} (${tlsData.daysRemaining} days remaining)` });

          result.evidence.push({ category: 'TLS/SSL', status: 'VERIFIED', source: 'X.509 Certificate Chain', value: `Subject: ${subjectName}, Issuer: ${issuerName}, ValidTo: ${tlsData.validTo}`, timestamp });

          if (tlsData.sans && tlsData.sans.length > 0) {
            result.evidence.push({ category: 'TLS SANs', status: 'VERIFIED', source: 'Subject Alternative Names', value: tlsData.sans.slice(0, 10).join(', '), timestamp });
          }

          if (tlsData.isExpired) {
            result.riskIndicators.push({ indicator: 'Expired TLS Certificate', impact: 'Connection vulnerable to trust errors and interception.', severity: 'CRITICAL' });
            result.recommendedActions.push('Renew and deploy a valid TLS certificate immediately.');
            result.severity = 'CRITICAL';
          } else if (tlsData.isSelfSigned) {
            result.riskIndicators.push({ indicator: 'Self-Signed Certificate', impact: 'Not signed by a public trusted root Certificate Authority.', severity: 'HIGH' });
            result.recommendedActions.push('Replace self-signed certificate with a publicly trusted CA certificate.');
            result.severity = 'HIGH';
          } else if (tlsData.daysRemaining < 15) {
            result.riskIndicators.push({ indicator: 'Imminent Certificate Expiration', impact: `Certificate expires in ${tlsData.daysRemaining} days.`, severity: 'MODERATE' });
            result.recommendedActions.push('Schedule certificate renewal before expiration.');
            result.severity = 'MODERATE';
          } else {
            result.recommendedActions.push('Maintain automated TLS certificate renewal and disable legacy TLS 1.0/1.1 ciphers.');
          }
        }
        result.unverifiedAspects.push('Private Key Storage Entropy', 'OS/Custom Enterprise Trust Anchors');
        break;
      }

      case 'domain-intelligence': {
        const dnsData = await dnsService.analyzeDomainDNS(targetHost);
        const noRecordsFound = dnsData.error || ((dnsData.summary?.totalRecords || 0) === 0 && (dnsData.subdomains?.length || 0) === 0);
        result.sources.push({ name: 'Node.js Core DNS Resolver (dns.promises)', status: noRecordsFound ? 'UNAVAILABLE' : 'VERIFIED', timestamp });
        result.dnsData = dnsData;

        if (dnsData.error) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: dnsData.error });
          result.assessment = `DNS query failed: ${dnsData.error}`;
        } else if (noRecordsFound) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: `No public DNS records resolved for '${dnsData.domain}'. Domain may not exist or DNS resolver is offline.` });
          result.assessment = `No public DNS records resolved for '${dnsData.domain}'.`;
        } else if (dnsData.records) {
          Object.entries(dnsData.records).forEach(([type, vals]) => {
            if (Array.isArray(vals) && vals.length > 0) {
              const displayVal = vals.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(', ');
              result.classifiedObservations.push({ type: 'OBSERVED', text: `DNS ${type} Records: ${displayVal}` });
              result.evidence.push({ category: 'DNS', status: 'VERIFIED', source: `DNS ${type} Lookup`, value: displayVal, timestamp });
            } else if (vals && typeof vals === 'object' && Object.keys(vals).length > 0) {
              result.classifiedObservations.push({ type: 'OBSERVED', text: `DNS ${type} Record: ${JSON.stringify(vals)}` });
              result.evidence.push({ category: 'DNS', status: 'VERIFIED', source: `DNS ${type} Lookup`, value: JSON.stringify(vals), timestamp });
            }
          });

          if (dnsData.subdomains && dnsData.subdomains.length > 0) {
            result.classifiedObservations.push({ type: 'OBSERVED', text: `Discovered ${dnsData.subdomains.length} active common subdomains.` });
            result.evidence.push({ category: 'Subdomains', status: 'VERIFIED', source: 'DNS A Record Enumeration', value: dnsData.subdomains.map(s => s.subdomain).join(', '), timestamp });
          }

          if (dnsData.summary) {
            if (!dnsData.summary.hasSpf) {
              result.riskIndicators.push({ indicator: 'Missing SPF DNS Record', impact: 'Domain lacks explicit SPF sender policy (spoofing exposure).', severity: 'MODERATE' });
              result.recommendedActions.push('Publish a strict v=spf1 TXT record authorizing legitimate mail servers.');
            }
            if (!dnsData.summary.hasDmarc) {
              result.riskIndicators.push({ indicator: 'Missing DMARC Policy', impact: 'Receiving mail servers cannot enforce anti-spoofing quarantine/reject actions.', severity: 'MODERATE' });
              result.recommendedActions.push('Configure a _dmarc TXT policy (starting with p=none telemetry, advancing to p=quarantine/reject).');
            }
            if (result.riskIndicators.length > 0) result.severity = 'MODERATE';
          }
        }
        result.unverifiedAspects.push('Internal Private DNS Zones', 'Passive DNS Historical Records', 'Full Zone Transfer (AXFR)');
        break;
      }

      case 'redirect-trace': {
        const traceData = await redirectService.traceRedirects(fullTargetUrl);
        result.sources.push({ name: 'HTTP Client Redirect Follower (SSRF-Revalidated)', status: traceData.ssrfBlocked ? 'BLOCKED' : (traceData.error ? 'UNAVAILABLE' : 'VERIFIED'), timestamp });
        result.traceData = traceData;

        if (traceData.ssrfBlocked) {
          result.status = 'BLOCKED';
          result.provenance = 'BLOCKED';
          result.severity = 'CRITICAL';
          result.classifiedObservations.push({ type: 'BLOCKED', text: traceData.error });
          result.riskIndicators.push({ indicator: 'SSRF Redirect Blocked', impact: traceData.error, severity: 'CRITICAL' });
        } else if (traceData.status === 'unavailable' && (!traceData.hops || traceData.hops.every(h => !h.statusCode))) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: traceData.error || 'Unable to connect to origin URL.' });
          result.assessment = `Redirect trace unavailable: ${traceData.error || 'Connection failed'}`;
        } else if (Array.isArray(traceData.hops)) {
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Redirect Hop Count: ${traceData.hops.length} | Final Destination: ${traceData.finalDestination}` });
          traceData.hops.forEach((hop) => {
            result.evidence.push({
              category: 'Redirect Hop',
              status: hop.error ? 'UNAVAILABLE' : 'VERIFIED',
              source: `Hop #${hop.step}`,
              value: hop.statusCode ? `${hop.url} (HTTP ${hop.statusCode}${hop.headers?.location ? ` -> ${hop.headers.location}` : ''})` : `${hop.url} (${hop.error || 'Failed'})`,
              timestamp
            });
          });
          if (traceData.riskIndicators?.hasHttpsDowngrade) {
            result.riskIndicators.push({ indicator: 'HTTPS-to-HTTP Downgrade', impact: 'Redirect chain downgrades encrypted HTTPS to plaintext HTTP.', severity: 'HIGH' });
            result.recommendedActions.push('Ensure all redirect hops enforce HTTPS destinations.');
            result.severity = 'HIGH';
          }
          if (traceData.hops.length > 3) {
            result.riskIndicators.push({ indicator: 'Extended Redirect Chain', impact: `Observed ${traceData.hops.length} sequential hops which can indicate cloaking or tracking.`, severity: 'MODERATE' });
            if (result.severity === 'LOW') result.severity = 'MODERATE';
          }
          if (traceData.riskIndicators?.potentialOpenRedirect) {
            result.riskIndicators.push({ indicator: 'Cross-Domain Redirect Jumps', impact: `Redirect chain crosses ${traceData.riskIndicators.domainChanges} external hostnames.`, severity: 'MODERATE' });
            if (result.severity === 'LOW') result.severity = 'MODERATE';
          }
        }
        result.unverifiedAspects.push('Client-Side JavaScript Redirects', 'HTML Meta Refresh Redirects');
        break;
      }

      case 'privacy-scanner':
      case 'cookie-inspector': {
        const privacyData = await privacyService.analyzePrivacy(fullTargetUrl);
        result.sources.push({ name: 'Direct HTTP Session & Cookie Analyzer', status: privacyData.error ? 'UNAVAILABLE' : 'VERIFIED', timestamp });
        result.privacyData = privacyData;

        if (privacyData.blockedBySsrf) {
          result.status = 'BLOCKED';
          result.provenance = 'BLOCKED';
          result.severity = 'CRITICAL';
          result.classifiedObservations.push({ type: 'BLOCKED', text: privacyData.error });
        } else if (privacyData.error) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: privacyData.error });
          result.assessment = `Inspection unavailable: ${privacyData.error}`;
        } else {
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Privacy Score: ${privacyData.privacyScore}/100 (${privacyData.rating})` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Set-Cookie Headers on Landing: ${privacyData.cookiesSetOnLanding}` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Third-Party Trackers Matched: ${privacyData.totalTrackersFound}` });

          if (toolId === 'privacy-scanner') {
            result.riskScore = Math.max(0, 100 - privacyData.privacyScore);
          }

          if (privacyData.detectedTrackers && privacyData.detectedTrackers.length > 0) {
            result.evidence.push({
              category: 'Tracking Telemetry',
              status: 'VERIFIED',
              source: 'HTML Script Pattern Probe',
              value: privacyData.detectedTrackers.join(', '),
              timestamp
            });
            result.riskIndicators.push({
              indicator: `Third-Party Trackers Detected (${privacyData.detectedTrackers.length})`,
              impact: 'Landing markup references third-party analytics/tracking scripts.',
              severity: 'MODERATE'
            });
          }

          if (privacyData.cookieAudit && privacyData.cookieAudit.length > 0) {
            privacyData.cookieAudit.forEach(c => {
              result.evidence.push({
                category: 'Cookie Attributes',
                status: 'VERIFIED',
                source: 'Set-Cookie Response Header',
                value: `${c.name} | Secure=${c.hasSecure} | HttpOnly=${c.hasHttpOnly} | SameSite=${c.sameSite}`,
                timestamp
              });
              if (c.issues && c.issues.length > 0) {
                result.riskIndicators.push({
                  indicator: `Cookie Hardening Deficit (${c.name})`,
                  impact: c.issues.join('; '),
                  severity: 'MODERATE'
                });
              }
            });
          } else if (toolId === 'cookie-inspector') {
            result.classifiedObservations.push({
              type: 'OBSERVED',
              text: 'Target did not set any Set-Cookie headers on an unauthenticated initial GET request.'
            });
          }

          if (!privacyData.privacyPolicyFound && toolId === 'privacy-scanner') {
            result.riskIndicators.push({
              indicator: 'Privacy Policy Reference Not Observed',
              impact: 'Initial HTML markup did not match an explicit privacy policy link.',
              severity: 'LOW'
            });
          }

          result.recommendedActions = privacyData.recommendations || [];
          result.severity = privacyData.privacyScore < 50 ? 'HIGH' : (result.riskIndicators.length > 0 ? 'MODERATE' : 'LOW');
        }
        result.unverifiedAspects.push('Post-Authentication Persistent Storage (IndexedDB, LocalStorage)', 'Dynamically Injected Tag Manager Payloads');
        break;
      }

      case 'digital-footprint': {
        const [dnsData, tlsData] = await Promise.all([
          dnsService.analyzeDomainDNS(targetHost),
          sslService.inspectTLS(targetHost)
        ]);
        const hasDns = (dnsData.summary?.totalRecords || 0) > 0;
        const hasTls = tlsData && !tlsData.error && tlsData.valid !== undefined;

        result.sources.push({ name: 'Public DNS & TLS Surface Correlator', status: (!hasDns && !hasTls) ? 'UNAVAILABLE' : 'VERIFIED', timestamp });

        const footprintData = {
          domain: targetHost,
          timestamp,
          ipAddresses: (dnsData.records && dnsData.records.A) || [],
          mailServers: (dnsData.records && dnsData.records.MX && dnsData.records.MX.map(m => m.exchange)) || [],
          nameservers: dnsData.nameservers || [],
          subdomains: (dnsData.subdomains || []).map(s => s.subdomain),
          tlsSANs: tlsData.sans || []
        };
        result.footprintData = footprintData;

        if (!hasDns && !hasTls) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: `No public DNS records or TLS certificate resolved for '${targetHost}'.` });
          result.assessment = `Digital footprint discovery unavailable: '${targetHost}' did not resolve.`;
        } else {
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Discovered ${footprintData.ipAddresses.length} IPv4 endpoint(s) and ${footprintData.mailServers.length} MX gateway(s).` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Identified ${footprintData.subdomains.length} active common subdomain(s) and ${footprintData.tlsSANs.length} TLS Subject Alternative Name(s).` });

          footprintData.ipAddresses.forEach(ip => result.evidence.push({ category: 'Infrastructure', status: 'VERIFIED', source: 'DNS A Record', value: ip, timestamp }));
          footprintData.mailServers.forEach(mx => result.evidence.push({ category: 'Mail Gateway', status: 'VERIFIED', source: 'DNS MX Record', value: mx, timestamp }));
          footprintData.subdomains.forEach(sub => result.evidence.push({ category: 'Subdomain Surface', status: 'VERIFIED', source: 'Active DNS Probing', value: sub, timestamp }));
          footprintData.tlsSANs.forEach(san => result.evidence.push({ category: 'Certificate SAN', status: 'VERIFIED', source: 'X.509 Certificate Chain', value: san, timestamp }));
        }

        result.unverifiedAspects.push('Private Cloud Infrastructure (AWS/GCP VPC)', 'WHOIS Registrant PII & Historical Records');
        break;
      }

      case 'security-header-generator': {
        const cleanDomain = (targetHost && targetHost !== 'File Assessment') ? targetHost : 'example.com';
        const generatorConfigs = securityHeaderGeneratorService.generateSecurityHeaderConfigs(cleanDomain, options);
        result.input = cleanDomain;
        result.normalizedInput = cleanDomain;
        result.sources.push({ name: 'PXTDARVENA Security Policy Specification Engine', status: 'VERIFIED', timestamp });
        result.generatorData = generatorConfigs;

        result.classifiedObservations.push({ type: 'LOCAL_ANALYSIS', text: `Generated OWASP-aligned security header rules for Nginx, Apache, Express.js (Helmet), and Next.js for domain '${cleanDomain}'.` });
        result.classifiedObservations.push({ type: 'LOCAL_ANALYSIS', text: 'Included HSTS (31536000s), baseline CSP, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, and Permissions-Policy.' });

        Object.entries(generatorConfigs.headers).forEach(([k, v]) => {
          result.evidence.push({ category: 'Recommended Header Directive', status: 'VERIFIED', source: 'OWASP Hardening Baseline', value: `${k}: ${v}`, timestamp });
        });

        result.recommendedActions.push('Test generated Content-Security-Policy in Report-Only mode before enforcing strict blocks on production assets.');
        result.severity = 'LOW';
        result.unverifiedAspects.push('Live Application Runtime Compatibility (Inline Scripts / Third-Party Assets)');
        break;
      }

      case 'exposure-map': {
        const mapData = await exposureMapService.buildExposureMap(targetHost, options.orgName, options.usernames);
        const nodes = mapData?.constellation?.nodes || [];
        const links = mapData?.constellation?.links || [];
        const hasExternalNodes = nodes.length > 1;

        result.sources.push({ name: 'PXTDARVENA Multi-Layer Attack Surface Graph Engine', status: hasExternalNodes ? 'VERIFIED' : 'UNAVAILABLE', timestamp });
        result.mapData = mapData;

        if (!hasExternalNodes) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: `Could not resolve public DNS, TLS, or HTTP infrastructure nodes for '${targetHost}'.` });
          result.assessment = `Exposure constellation empty — target '${targetHost}' did not respond to DNS/TLS/HTTP probes.`;
        } else {
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Constructed Exposure Constellation with ${nodes.length} nodes and ${links.length} relational vectors.` });
          nodes.forEach(n => {
            if (n.type !== 'target') {
              result.evidence.push({ category: n.category, status: 'VERIFIED', source: 'Exposure Map Probe', value: n.label, timestamp });
            }
            if (n.type === 'exposure') {
              result.riskIndicators.push({ indicator: n.label, impact: `Header grade ${n.details?.grade || 'N/A'} (missing: ${(n.details?.missing || []).join(', ')})`, severity: 'MODERATE' });
              result.severity = 'MODERATE';
            }
          });
        }
        result.unverifiedAspects.push('Darknet Credential Repositories', 'Authenticated Internal Endpoints');
        break;
      }

      case 'link-dna': {
        const dnaData = await linkDnaService.analyzeLinkDNA(fullTargetUrl);
        if (dnaData.error) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.sources.push({ name: 'PXTDARVENA Deep URL Decomposition Engine', status: 'UNAVAILABLE', timestamp });
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: dnaData.error });
          result.assessment = dnaData.error;
        } else {
          result.sources.push({ name: 'PXTDARVENA Deep URL Decomposition Engine', status: 'VERIFIED', timestamp });
          result.dnaData = dnaData;
          const profile = dnaData.linkDnaProfile;
          const rep = profile?.reputation;
          const riskSignals = profile?.riskSignals || [];
          const liveNetworkVerified = profile?.liveNetworkVerified !== false;

          if (!liveNetworkVerified && rep?.score === null) {
            result.status = 'UNAVAILABLE';
            result.provenance = 'UNAVAILABLE';
            result.sources = [{ name: 'PXTDARVENA Deep URL Decomposition Engine', status: 'UNAVAILABLE', timestamp }];
            result.riskScore = null;
            result.assessment = rep.verdict;
            result.classifiedObservations.push({ type: 'UNAVAILABLE', text: rep.verdict });
          } else if (rep) {
            result.riskScore = rep.score;
            result.classifiedObservations.push({ type: 'OBSERVED', text: `Link DNA Evaluation: ${rep.riskLevel} Risk (Heuristic Score: ${rep.score}/100) — ${rep.verdict}` });
          }
          if (profile?.identity) {
            result.evidence.push({ category: 'URL Identity', status: 'VERIFIED', source: 'URL Decomposition', value: `Host=${profile.identity.hostname} | Scheme=${profile.identity.protocol} | TLD=.${profile.identity.tld}`, timestamp });
          }
          if (profile?.redirectBehavior) {
            result.evidence.push({ category: 'Redirect Trajectory', status: liveNetworkVerified ? 'VERIFIED' : 'UNAVAILABLE', source: 'HTTP Redirect Probe', value: profile.redirectBehavior.error ? `Unreachable (${profile.redirectBehavior.error})` : `Hops=${profile.redirectBehavior.totalHops} | Final=${profile.redirectBehavior.finalDestination}`, timestamp });
          }
          riskSignals.forEach(rf => {
            result.riskIndicators.push({ indicator: rf.code, impact: rf.description, severity: (rf.level || 'MODERATE').toUpperCase() });
          });
          if (rep && rep.score !== null) {
            result.severity = rep.riskLevel === 'Critical' ? 'CRITICAL' : rep.riskLevel === 'High' ? 'HIGH' : rep.riskLevel === 'Guarded' ? 'MODERATE' : 'LOW';
          }
        }
        result.unverifiedAspects.push('Dynamic Malware Sandboxing / Payload Detonation');
        break;
      }

      case 'shadow-surface': {
        const shadowData = await shadowSurfaceService.analyzeShadowSurface(targetHost, true);
        const summary = shadowData?.shadowSurfaceSummary;
        const statusFlag = shadowData.unavailable ? 'UNAVAILABLE' : (shadowData.error ? 'BLOCKED' : 'VERIFIED');
        result.sources.push({ name: 'PXTDARVENA 5-Layer Attack Surface Inspector', status: statusFlag, timestamp });
        result.shadowData = shadowData;

        if (shadowData.error) {
          result.status = shadowData.unavailable ? 'UNAVAILABLE' : 'BLOCKED';
          result.provenance = result.status;
          result.riskScore = null;
          result.assessment = shadowData.error;
          result.classifiedObservations.push({ type: result.status, text: shadowData.error });
        } else if (summary) {
          result.riskScore = summary.overallExposureScore;
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Assessed 5 defensive layers: Identity, Domain, Web Application, Infrastructure, and Trust.` });
          result.classifiedObservations.push({ type: 'OBSERVED', text: `Cumulative Exposure Score: ${summary.overallExposureScore}/100 (${summary.exposureLevel})` });

          Object.values(summary.layers || {}).forEach(layer => {
            result.evidence.push({
              category: layer.name,
              status: 'VERIFIED',
              source: 'Shadow Surface Layer Probe',
              value: (layer.observableExposed || []).join(' | '),
              timestamp
            });
            (layer.findings || []).forEach(f => {
              result.riskIndicators.push({ indicator: `${layer.name}: ${f}`, impact: `Exposure Score ${layer.exposureScore}%`, severity: layer.exposureScore >= 65 ? 'HIGH' : 'MODERATE' });
            });
          });
          result.severity = summary.overallExposureScore >= 65 ? 'HIGH' : summary.overallExposureScore >= 40 ? 'MODERATE' : 'LOW';
        }
        result.unverifiedAspects.push('Internal Subnet VLANs', 'Cloud IAM Policies & Private Storage Buckets');
        break;
      }

      case 'signal-zero': {
        const signalData = await signalZeroService.generateSignalZeroTimeline(targetHost, options.targetUrl);
        const signals = signalData?.signalSummary?.signals || [];
        result.signalData = signalData;

        if (signalData.unavailable) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.sources.push({ name: 'PXTDARVENA Threat Telemetry Cross-Correlation Engine', status: 'UNAVAILABLE', timestamp });
          result.assessment = signalData.error || `Telemetry unreachable for '${targetHost}'.`;
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: result.assessment });
        } else {
          result.sources.push({ name: 'PXTDARVENA Threat Telemetry Cross-Correlation Engine', status: 'VERIFIED', timestamp });
          result.classifiedObservations.push({
            type: 'OBSERVED',
            text: `Generated chronological threat timeline with ${signals.length} signal(s) (${signalData.signalSummary?.threats || 0} Threats, ${signalData.signalSummary?.warnings || 0} Warnings).`
          });

          signals.forEach(sig => {
            result.evidence.push({ category: sig.category, status: 'VERIFIED', source: sig.toolRef, value: `${sig.title} — ${sig.evidence}`, timestamp });
            if (sig.classification === 'Threat' || sig.classification === 'Warning') {
              result.riskIndicators.push({ indicator: sig.title, impact: sig.message, severity: sig.classification === 'Threat' ? 'HIGH' : 'MODERATE' });
            }
          });

          result.severity = (signalData.signalSummary?.threats || 0) > 0 ? 'HIGH' : (signalData.signalSummary?.warnings || 0) > 0 ? 'MODERATE' : 'LOW';
        }
        result.unverifiedAspects.push('Active Honeypot Telemetry Feeds', 'Endpoint Detection & Response (EDR) Telemetry');
        break;
      }

      case 'breach-check': {
        const emailCheck = (typeof rawInput === 'string') ? rawInput.trim() : '';
        if (!emailCheck || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailCheck)) {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.classifiedObservations.push({ type: 'UNAVAILABLE', text: 'A valid email address is required for breach exposure verification.' });
          result.assessment = 'Invalid input — Valid email address required.';
        } else {
          result.status = 'UNAVAILABLE';
          result.provenance = 'UNAVAILABLE';
          result.sources.push({ name: 'External Breach Exposure API (HIBP)', status: 'UNAVAILABLE', timestamp });
          result.classifiedObservations.push({
            type: 'UNAVAILABLE',
            text: `Live breach exposure lookup for '${emailCheck}' cannot run because external breach intelligence API credentials are not configured on the PXTDARVENA server.`
          });
          result.assessment = 'External Breach Lookup Unavailable — API key not configured';
          result.recommendedActions.push('Configure an authorized HaveIBeenPwned / threat breach API key in server environment variables, or verify account exposure directly at https://haveibeenpwned.com.');
        }
        result.limitations.push('PXTDARVENA strictly refuses to fabricate or simulate breach records when live external breach APIs are unconfigured.');
        result.unverifiedAspects.push('HaveIBeenPwned API Live Database Query', 'Credential Dump / Stealer Log Feeds');
        break;
      }

      case 'file-hash':
      case 'hash-generator': {
        result.sources.push({ name: 'PXTDARVENA Local Cryptographic Hash Engine (Node crypto)', status: 'VERIFIED', timestamp });
        result.unverifiedAspects.push('VirusTotal Remote Reputation Query (Requires server threat intelligence configuration)');
        break;
      }

      case 'encoding-utility': {
        result.sources.push({ name: 'PXTDARVENA Encoding & Digest Engine', status: 'VERIFIED', timestamp });
        break;
      }

      case 'metadata-inspector': {
        result.sources.push({ name: 'PXTDARVENA Binary & EXIF Header Parser', status: 'VERIFIED', timestamp });
        result.unverifiedAspects.push('Deep-Learning Image Forgery / Steganography Neural Analysis');
        break;
      }

      case 'password-analyzer': {
        result.sources.push({ name: 'PXTDARVENA Entropy Evaluator', status: 'VERIFIED', timestamp });
        result.unverifiedAspects.push('Remote Breach Password Corpus (Passwords are never sent externally)');
        break;
      }

      default: {
        result.status = 'UNAVAILABLE';
        result.provenance = 'UNAVAILABLE';
        result.classifiedObservations.push({ type: 'UNAVAILABLE', text: `Unsupported or unrecognized tool identifier '${toolId}'.` });
        result.assessment = `Unsupported tool '${toolId}'.`;
        break;
      }
    }

    result.completedAt = new Date().toISOString();
    result.durationMs = Date.now() - startTime;
    if (!result.assessment) {
      result.assessment = deriveHonestAssessment(result);
    }
    result.reportHash = computeReportHash(result);
    return result;

  } catch (err) {
    result.completedAt = new Date().toISOString();
    result.durationMs = Date.now() - startTime;
    result.status = 'UNAVAILABLE';
    result.provenance = 'UNAVAILABLE';
    result.assessment = `Live analysis unavailable: ${err.message}`;
    result.classifiedObservations.push({ type: 'UNAVAILABLE', text: `Live verification unavailable: ${err.message}` });
    result.limitations.push(`External network probe failed: ${err.message}`);
    result.unverifiedAspects.push('External Network Server Response', 'Target Connectivity');
    result.reportHash = computeReportHash(result);
    return result;
  }
}

module.exports = {
  TOOL_NAMES,
  generateAnalysisId,
  computeReportHash,
  runUnifiedAnalysis
};
