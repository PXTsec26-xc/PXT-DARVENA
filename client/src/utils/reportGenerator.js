/**
 * PXTDARVENA Professional Security Analysis Report Builder & Multi-Format Exporter
 * Generates evidence-grounded A-K security reports and exports to PDF (A4 print),
 * real OOXML DOCX, Standalone HTML, Markdown, and JSON.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes any completed/diagnostic tool analysis OR saved report record
 * into the canonical 11-section (A-K) PXTDARVENA security report structure.
 */
export function buildReportModel(rawAnalysis, overrides = {}) {
  const analysis = rawAnalysis || {};
  const generatedUtc = new Date().toISOString();
  const analysisId = analysis.analysisId || overrides.analysisId || `PXTD-LOCAL-${Date.now().toString(36).toUpperCase()}`;
  const reportId = overrides.reportId || `REP-${String(analysisId).replace(/^(XEL-|PXTD-)/, '')}`;
  const status = String(analysis.status || overrides.status || 'COMPLETED').toUpperCase();
  const isFailureOrDiagnostic = status === 'UNAVAILABLE' || status === 'BLOCKED' || status === 'FAILED' || status === 'DIAGNOSTIC';

  const toolId = analysis.toolId || overrides.toolId || 'security-analysis';
  const toolName = analysis.toolName || overrides.toolName || String(toolId).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const target = overrides.scope || analysis.input || analysis.normalizedInput || 'Supplied Telemetry';
  const analysisTimestamp = analysis.completedAt || analysis.startedAt || overrides.createdAt || generatedUtc;
  const durationMs = typeof analysis.durationMs === 'number' ? analysis.durationMs : 0;
  const provenance = analysis.provenance || (isFailureOrDiagnostic ? status : 'EMPIRICAL_ANALYSIS');
  const confidence = analysis.confidence || (isFailureOrDiagnostic ? 'INSUFFICIENT_EVIDENCE' : 'HIGH');
  const severity = String(analysis.severity || (isFailureOrDiagnostic ? (status === 'BLOCKED' ? 'CRITICAL' : 'INFO') : 'LOW')).toUpperCase();
  const hasNumericScore = typeof analysis.riskScore === 'number' && !isFailureOrDiagnostic;

  const classifiedObservations = Array.isArray(analysis.classifiedObservations) ? analysis.classifiedObservations : [];
  const verifiedFacts = Array.isArray(analysis.verifiedFacts) ? analysis.verifiedFacts : [];
  const evidenceRaw = Array.isArray(analysis.evidence) ? analysis.evidence : [];
  const riskIndicators = Array.isArray(analysis.riskIndicators) ? analysis.riskIndicators : [];
  const scoreBreakdown = Array.isArray(analysis.scoreBreakdown) ? analysis.scoreBreakdown : [];
  const sources = Array.isArray(analysis.sources) && analysis.sources.length > 0
    ? analysis.sources
    : [{ name: `${toolName} Engine`, status: isFailureOrDiagnostic ? status : 'VERIFIED', timestamp: analysisTimestamp }];

  const reportTitle = overrides.title || (
    isFailureOrDiagnostic
      ? `PXTDARVENA Diagnostic & Analysis Failure Record — ${toolName}`
      : `PXTDARVENA Cybersecurity Analysis Report — ${toolName}`
  );

  // Evidence table normalization
  const evidenceItems = evidenceRaw.length > 0
    ? evidenceRaw.map((ev, idx) => ({
        id: `E-${String(idx + 1).padStart(3, '0')}`,
        category: ev.category || 'Observation',
        value: ev.value || ev.text || String(ev),
        source: ev.source || toolName,
        method: ev.method || provenance,
        status: ev.status || 'VERIFIED'
      }))
    : [
        ...classifiedObservations.map((obs, idx) => ({
          id: `E-${String(idx + 1).padStart(3, '0')}`,
          category: obs.type || 'OBSERVED',
          value: obs.text || String(obs),
          source: toolName,
          method: provenance,
          status: obs.type === 'UNAVAILABLE' || obs.type === 'BLOCKED' ? obs.type : 'OBSERVED'
        })),
        ...verifiedFacts.map((fact, idx) => ({
          id: `E-${String(classifiedObservations.length + idx + 1).padStart(3, '0')}`,
          category: 'VERIFIED_FACT',
          value: String(fact),
          source: toolName,
          method: provenance,
          status: 'VERIFIED'
        }))
      ];

  // Detailed Findings (Section E)
  const rawFindings = riskIndicators.length > 0
    ? riskIndicators
    : (Array.isArray(overrides.findings) ? overrides.findings : []);

  const detailedFindings = rawFindings.map((ind, idx) => {
    const title = typeof ind === 'string' ? ind : (ind.indicator || ind.title || ind.finding || 'Observed Security Indicator');
    const description = typeof ind === 'string' ? ind : (ind.impact || ind.description || 'Observed indicator requiring defensive review.');
    const sev = (typeof ind === 'object' && ind.severity) ? String(ind.severity).toUpperCase() : severity;
    const evRef = (typeof ind === 'object' && ind.evidence) ? ind.evidence : target;
    return {
      findingId: `F-${String(idx + 1).padStart(3, '0')}`,
      title,
      description,
      severity: sev,
      evidence: evRef,
      affectedAsset: target,
      source: (typeof ind === 'object' && ind.source) || toolName,
      verificationStatus: (typeof ind === 'object' && ind.verification) || (isFailureOrDiagnostic ? status : 'OBSERVED'),
      technicalExplanation: description,
      potentialImpact: (typeof ind === 'object' && ind.impact) || 'Exposure or misconfiguration could weaken target defensive posture if left unaddressed.',
      remediation: (Array.isArray(analysis.recommendedActions) && analysis.recommendedActions[idx]) || 'Review and remediate the affected configuration against defensive security standards.'
    };
  });

  // Severity distribution breakdown
  const severityCounts = { CRITICAL: 0, HIGH: 0, ELEVATED: 0, MODERATE: 0, LOW: 0, INFO: 0 };
  detailedFindings.forEach(f => {
    const k = severityCounts[f.severity] !== undefined ? f.severity : 'INFO';
    severityCounts[k]++;
  });

  // Recommendations (Section H)
  const rawRecs = Array.isArray(analysis.recommendedActions) ? analysis.recommendedActions : [];
  const recommendations = {
    immediate: isFailureOrDiagnostic
      ? ['Resolve target connectivity, SSRF policy compliance, or missing external API configuration before re-running this assessment.', ...rawRecs].slice(0, 4)
      : (rawRecs.length > 0 ? rawRecs.slice(0, 2) : ['Verify findings independently within your target environment before applying production changes.']),
    shortTerm: rawRecs.length > 2
      ? rawRecs.slice(2)
      : ['Document observed configuration baselines and schedule periodic defensive re-verification scans.'],
    longTerm: [
      'Integrate continuous configuration verification and least-privilege access governance into change management.',
      'Maintain reproducible security audit records for compliance and incident response readiness.'
    ]
  };

  // Limitations (Section I)
  const unverifiedAspects = Array.isArray(analysis.unverifiedAspects) ? analysis.unverifiedAspects : [];
  const rawLimitations = Array.isArray(analysis.limitations) ? analysis.limitations : [];
  const limitations = [
    ...rawLimitations,
    ...unverifiedAspects.map(u => `Not verified: ${u}`),
    'False-positive and false-negative considerations apply to static heuristic rules and unauthenticated point-in-time probes.'
  ];

  // Overall assessment text
  const executiveOutcome = isFailureOrDiagnostic
    ? (analysis.assessment || `Analysis did not complete successfully (Status: ${status}).`)
    : (detailedFindings.length === 0
        ? 'No findings were identified by the checks performed within the evaluated scope. Absence of findings does not guarantee overall security.'
        : (analysis.assessment || `${detailedFindings.length} finding(s) identified within evaluated scope.`));

  const reportHash = analysis.reportHash || overrides.reportHash || 'SHA256-NOT-COMPUTED';

  return {
    isFailureOrDiagnostic,
    cover: {
      brand: 'PXTDARVENA',
      tagline: 'Global Security Intelligence & Technology Platform · PXT sec26 · Provided by Elliot PXT',
      title: reportTitle,
      reportId,
      analysisId,
      generatedUtc,
      analysisTimestamp,
      classification: isFailureOrDiagnostic ? 'DIAGNOSTIC / INCOMPLETE RECORD' : 'CONFIDENTIAL — DEFENSIVE SECURITY TELEMETRY',
      confidentialityNotice: 'Prepared strictly for authorized defensive evaluation and documentation. Handle telemetry in accordance with organizational data policies.'
    },
    executiveSummary: {
      purpose: `Evaluate ${target} using ${toolName} for empirical defensive security telemetry and indicator verification.`,
      target,
      outcome: executiveOutcome,
      overallStatus: status,
      severity,
      confidence,
      keyObservations: classifiedObservations.slice(0, 5).map(o => `[${o.type || 'OBSERVED'}] ${o.text || o}`),
      keyLimitations: limitations.slice(0, 3)
    },
    scopeAndAuthorization: {
      target,
      scope: overrides.scope || target,
      authorizationConfirmation: overrides.authorizationConfirmed === false
        ? 'Not explicitly recorded (read-only/local check)'
        : 'User-confirmed defensive security assessment authorization',
      excludedAssets: 'Internal private networks, unauthenticated post-login surfaces, and invasive exploitation targets are strictly excluded.',
      testingLimitations: 'Non-destructive public socket probes and deterministic local inspection rules only.'
    },
    methodology: {
      toolName,
      toolId,
      stages: [
        '1. Input normalization & format validation',
        '2. PXTDARVENA SSRF & private-network boundary guard enforcement',
        '3. Deterministic probe / cryptographic / pattern execution',
        '4. Evidence correlation, provenance tagging & SHA-256 sealing'
      ],
      dataSources: sources.map(s => `${s.name} (${s.status || 'VERIFIED'})`),
      processingMethod: provenance,
      externalIntegrations: sources.filter(s => /api|virustotal|hibp|shodan/i.test(s.name)).map(s => `${s.name}: ${s.status}`).join('; ') || 'None configured / Direct probe only',
      analysisTimestamp,
      durationMs
    },
    detailedFindings,
    technicalResults: {
      evidenceItems,
      scoreBreakdown,
      severityCounts,
      metadata: {
        analysisId,
        reportId,
        provenance,
        durationMs,
        reportHash
      }
    },
    riskAssessment: {
      groupedBySeverity: severityCounts,
      overallSeverity: severity,
      heuristicScoreDisplay: hasNumericScore ? `${analysis.riskScore}/100 (Deterministic Rule/Header Heuristic)` : 'Not Assigned (No unsupported numerical risk score generated)',
      methodologyNote: 'PXTDARVENA groups findings directly by verified indicator severity and refuses to extrapolate arbitrary scores for unverified checks.',
      uncertaintyNote: isFailureOrDiagnostic
        ? 'Assessment was interrupted or unavailable; security risk remains undetermined.'
        : 'Point-in-time external probes cannot rule out internal misconfigurations, authenticated flaws, or unconfigured third-party intelligence signals.'
    },
    recommendations,
    limitations,
    conclusion: {
      assessment: executiveOutcome,
      remainingActions: isFailureOrDiagnostic
        ? 'Verify target reachability / environment configuration and re-execute the analysis to obtain complete telemetry.'
        : (detailedFindings.length > 0
            ? 'Prioritize remediation of elevated findings above and re-run PXTDARVENA verification after applying configuration updates.'
            : 'Maintain existing defensive controls and corroborate with authenticated application audits where required.')
    },
    appendix: {
      reportId,
      analysisId,
      reportHash,
      generatedUtc,
      dataSources: sources,
      glossary: [
        { term: 'VERIFIED / OBSERVED', def: 'Telemetry directly returned by a live network socket, DNS lookup, cryptographic hash, or local parser.' },
        { term: 'UNAVAILABLE', def: 'External resource, DNS record, or third-party API key was unreachable or not configured.' },
        { term: 'BLOCKED', def: 'Target was rejected by PXTDARVENA SSRF protection rules (loopback, RFC1918, metadata IPs).' }
      ]
    }
  };
}

export function generateMarkdownReport(model) {
  const lines = [];
  lines.push(`# ${model.cover.brand} — ${model.cover.title}`);
  lines.push(`**Report ID:** \`${model.cover.reportId}\`  `);
  lines.push(`**Analysis ID:** \`${model.cover.analysisId}\`  `);
  lines.push(`**Classification:** \`${model.cover.classification}\`  `);
  lines.push(`**Report Generated (UTC):** \`${model.cover.generatedUtc}\`  `);
  lines.push(`**Analysis Timestamp (UTC):** \`${model.cover.analysisTimestamp}\`  `);
  lines.push(`\n> ${model.cover.confidentialityNotice}\n`);

  lines.push(`## Executive Summary`);
  lines.push(`- **Purpose:** ${model.executiveSummary.purpose}`);
  lines.push(`- **Target:** \`${model.executiveSummary.target}\``);
  lines.push(`- **Overall Status:** \`${model.executiveSummary.overallStatus}\` | **Severity:** \`${model.executiveSummary.severity}\` | **Confidence:** \`${model.executiveSummary.confidence}\``);
  lines.push(`- **Outcome:** ${model.executiveSummary.outcome}\n`);

  lines.push(`## Scope and Authorization`);
  lines.push(`- **Scope:** ${model.scopeAndAuthorization.scope}`);
  lines.push(`- **Authorization:** ${model.scopeAndAuthorization.authorizationConfirmation}`);
  lines.push(`- **Excluded Assets:** ${model.scopeAndAuthorization.excludedAssets}\n`);

  lines.push(`## Methodology`);
  lines.push(`- **Tool:** ${model.methodology.toolName} (\`${model.methodology.toolId}\`)`);
  lines.push(`- **Processing Provenance:** \`${model.methodology.processingMethod}\` (${model.methodology.durationMs}ms)`);
  lines.push(`- **Data Sources:** ${model.methodology.dataSources.join(', ')}\n`);

  lines.push(`## Detailed Findings`);
  if (model.detailedFindings.length === 0) {
    lines.push(`No findings were identified by the checks performed within the evaluated scope. Absence of findings does not guarantee safety.\n`);
  } else {
    model.detailedFindings.forEach(f => {
      lines.push(`### ${f.findingId}: ${f.title} [${f.severity}]`);
      lines.push(`- **Description:** ${f.description}`);
      lines.push(`- **Evidence:** \`${f.evidence}\` (Source: ${f.source} | Status: ${f.verificationStatus})`);
      lines.push(`- **Remediation:** ${f.remediation}\n`);
    });
  }

  lines.push(`## Technical Evidence Inventory`);
  model.technicalResults.evidenceItems.forEach(ev => {
    lines.push(`- \`${ev.id}\` **${ev.category}** [${ev.status}]: ${ev.value} *(Source: ${ev.source})*`);
  });

  lines.push(`\n## Risk Assessment`);
  lines.push(`- **Score / Classification:** ${model.riskAssessment.heuristicScoreDisplay}`);
  lines.push(`- **Uncertainty:** ${model.riskAssessment.uncertaintyNote}\n`);

  lines.push(`## Recommendations`);
  lines.push(`- **Immediate:** ${model.recommendations.immediate.join('; ')}`);
  lines.push(`- **Short-Term:** ${model.recommendations.shortTerm.join('; ')}`);
  lines.push(`- **Long-Term:** ${model.recommendations.longTerm.join('; ')}\n`);

  lines.push(`## Limitations`);
  model.limitations.forEach(l => lines.push(`- ${l}`));

  lines.push(`\n## Conclusion`);
  lines.push(`${model.conclusion.assessment}\n\n**Remaining Actions:** ${model.conclusion.remainingActions}`);

  lines.push(`\n---\n*Appendix Integrity SHA-256 Digest: \`${model.appendix.reportHash}\`*`);
  return lines.join('\n');
}

export function generateStandaloneHtmlReport(model) {
  const findingsHtml = model.detailedFindings.length === 0
    ? `<p><em>No findings were identified by the checks performed within the evaluated scope. Absence of findings does not guarantee safety.</em></p>`
    : model.detailedFindings.map(f => `
      <div class="finding">
        <div class="finding-head"><strong>${escapeHtml(f.findingId)}: ${escapeHtml(f.title)}</strong> <span class="sev">${escapeHtml(f.severity)}</span></div>
        <p>${escapeHtml(f.description)}</p>
        <p class="meta-line"><strong>Evidence:</strong> <code>${escapeHtml(f.evidence)}</code> | <strong>Source:</strong> ${escapeHtml(f.source)} (${escapeHtml(f.verificationStatus)})</p>
        <p class="meta-line"><strong>Remediation:</strong> ${escapeHtml(f.remediation)}</p>
      </div>
    `).join('');

  const evidenceRows = model.technicalResults.evidenceItems.map(ev => `
    <tr>
      <td><code>${escapeHtml(ev.id)}</code></td>
      <td>${escapeHtml(ev.category)}</td>
      <td>${escapeHtml(ev.value)}</td>
      <td>${escapeHtml(ev.source)} (${escapeHtml(ev.status)})</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(model.cover.title)}</title>
<style>
  @page { size: A4 portrait; margin: 15mm; }
  body { font-family: Inter, system-ui, sans-serif; color: #0F172A; background: #FFFFFF; margin: 0 auto; max-width: 900px; padding: 24px; line-height: 1.55; font-size: 13px; }
  .cover { background: #0B0A0F; color: #F2F5F9; padding: 28px; border-radius: 8px; border-left: 6px solid #EF4444; margin-bottom: 24px; }
  .cover h1 { margin: 8px 0; font-size: 22px; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 4px; background: rgba(255, 90, 82,0.18); color: #FF5A52; font-weight: 700; font-size: 11px; }
  h2 { color: #0B0A0F; border-bottom: 2px solid #E2E8F0; padding-bottom: 4px; margin-top: 22px; font-size: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
  th, td { border: 1px solid #CBD5E1; padding: 7px 9px; text-align: left; word-break: break-word; }
  th { background: #F1F5F9; }
  .finding { border: 1px solid #CBD5E1; border-left: 4px solid #EF4444; padding: 10px 14px; border-radius: 6px; margin-bottom: 10px; }
  .finding-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
  .sev { font-weight: 700; font-size: 11px; color: #0F172A; background: #E2E8F0; padding: 2px 7px; border-radius: 4px; }
  .meta-line { font-size: 12px; color: #334155; margin: 4px 0 0 0; }
  code { font-family: monospace; background: #F1F5F9; padding: 1px 4px; border-radius: 3px; }
  footer { margin-top: 28px; padding-top: 12px; border-top: 1px dashed #CBD5E1; font-size: 11px; color: #475569; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="cover">
    <span class="badge">${escapeHtml(model.cover.brand)} · ${escapeHtml(model.cover.classification)}</span>
    <h1>${escapeHtml(model.cover.title)}</h1>
    <p>Report ID: <strong>${escapeHtml(model.cover.reportId)}</strong> | Analysis ID: <strong>${escapeHtml(model.cover.analysisId)}</strong></p>
    <p>Generated (UTC): ${escapeHtml(model.cover.generatedUtc)} | Target: <strong>${escapeHtml(model.executiveSummary.target)}</strong></p>
  </div>
  <h2>A-B. Executive Summary</h2>
  <p><strong>Outcome:</strong> ${escapeHtml(model.executiveSummary.outcome)}</p>
  <p><strong>Status:</strong> ${escapeHtml(model.executiveSummary.overallStatus)} | <strong>Severity:</strong> ${escapeHtml(model.executiveSummary.severity)} | <strong>Confidence:</strong> ${escapeHtml(model.executiveSummary.confidence)}</p>
  <h2>C. Scope &amp; Authorization</h2>
  <p>${escapeHtml(model.scopeAndAuthorization.authorizationConfirmation)} — ${escapeHtml(model.scopeAndAuthorization.excludedAssets)}</p>
  <h2>D. Methodology</h2>
  <p><strong>Tool:</strong> ${escapeHtml(model.methodology.toolName)} | <strong>Provenance:</strong> ${escapeHtml(model.methodology.processingMethod)} (${model.methodology.durationMs}ms)</p>
  <p><strong>Data Sources:</strong> ${escapeHtml(model.methodology.dataSources.join(', '))}</p>
  <h2>E. Detailed Findings</h2>
  ${findingsHtml}
  <h2>F. Technical Results &amp; Evidence Inventory</h2>
  <table><thead><tr><th>ID</th><th>Category</th><th>Value</th><th>Source / Status</th></tr></thead><tbody>${evidenceRows}</tbody></table>
  <h2>G. Risk Assessment</h2>
  <p><strong>Assessment Metric:</strong> ${escapeHtml(model.riskAssessment.heuristicScoreDisplay)}</p>
  <p>${escapeHtml(model.riskAssessment.uncertaintyNote)}</p>
  <h2>H. Recommendations</h2>
  <ul>${[...model.recommendations.immediate, ...model.recommendations.shortTerm, ...model.recommendations.longTerm].map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
  <h2>I. Limitations</h2>
  <ul>${model.limitations.map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
  <h2>J-K. Conclusion &amp; Appendix</h2>
  <p>${escapeHtml(model.conclusion.assessment)} — ${escapeHtml(model.conclusion.remainingActions)}</p>
  <footer><span>PXTDARVENA — PXT sec26 · Provided by Elliot PXT</span><span>SHA-256: ${escapeHtml(model.appendix.reportHash)}</span></footer>
</body>
</html>`;
}

/**
 * Generates a real OOXML Word (.docx) binary file using pure JS Stored-ZIP packaging.
 * Validated in Word, LibreOffice, and Google Docs without external dependencies.
 */
export function generateDocxBytes(model) {
  const encoder = new TextEncoder();

  const p = (text, style = null) => {
    const pPr = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : '';
    return `<w:p>${pPr}<w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
  };

  const bullet = (text) => p(`• ${text}`);

  const bodyParts = [
    p(`${model.cover.brand} — ${model.cover.title}`, 'Title'),
    p(`Classification: ${model.cover.classification}`, 'Subtitle'),
    p(`Report ID: ${model.cover.reportId} | Analysis ID: ${model.cover.analysisId}`),
    p(`Generated (UTC): ${model.cover.generatedUtc} | Analysis Time (UTC): ${model.cover.analysisTimestamp}`),
    p(`Confidentiality Notice: ${model.cover.confidentialityNotice}`),

    p('B. Executive Summary', 'Heading1'),
    p(`Purpose: ${model.executiveSummary.purpose}`),
    p(`Target / Input: ${model.executiveSummary.target}`),
    p(`Status: ${model.executiveSummary.overallStatus} | Severity: ${model.executiveSummary.severity} | Confidence: ${model.executiveSummary.confidence}`),
    p(`Outcome: ${model.executiveSummary.outcome}`),

    p('C. Scope and Authorization', 'Heading1'),
    p(`Scope: ${model.scopeAndAuthorization.scope}`),
    p(`Authorization: ${model.scopeAndAuthorization.authorizationConfirmation}`),
    p(`Excluded Assets: ${model.scopeAndAuthorization.excludedAssets}`),

    p('D. Methodology', 'Heading1'),
    p(`Tool: ${model.methodology.toolName} (${model.methodology.toolId}) | Provenance: ${model.methodology.processingMethod} | Duration: ${model.methodology.durationMs}ms`),
    ...model.methodology.stages.map(s => bullet(s)),
    p(`Data Sources: ${model.methodology.dataSources.join(', ')}`),

    p('E. Detailed Findings', 'Heading1'),
    ...(model.detailedFindings.length === 0
      ? [p('No findings were identified by the checks performed within the evaluated scope. Absence of findings does not guarantee security.')]
      : model.detailedFindings.flatMap(f => [
          p(`${f.findingId}: ${f.title} [${f.severity}]`, 'Heading2'),
          p(`Description: ${f.description}`),
          p(`Evidence: ${f.evidence} | Source: ${f.source} | Verification: ${f.verificationStatus}`),
          p(`Remediation: ${f.remediation}`)
        ])),

    p('F. Technical Results & Evidence', 'Heading1'),
    ...(model.technicalResults.evidenceItems.length === 0
      ? [p('No technical evidence items recorded.')]
      : model.technicalResults.evidenceItems.map(ev => bullet(`${ev.id} [${ev.category} | ${ev.status}]: ${ev.value} (${ev.source})`))),

    p('G. Risk Assessment', 'Heading1'),
    p(`Assessment Metric: ${model.riskAssessment.heuristicScoreDisplay}`),
    p(`Methodology: ${model.riskAssessment.methodologyNote}`),
    p(`Uncertainty: ${model.riskAssessment.uncertaintyNote}`),

    p('H. Recommendations', 'Heading1'),
    ...model.recommendations.immediate.map(r => bullet(`[Immediate] ${r}`)),
    ...model.recommendations.shortTerm.map(r => bullet(`[Short-Term] ${r}`)),
    ...model.recommendations.longTerm.map(r => bullet(`[Long-Term] ${r}`)),

    p('I. Limitations', 'Heading1'),
    ...model.limitations.map(l => bullet(l)),

    p('J. Conclusion', 'Heading1'),
    p(model.conclusion.assessment),
    p(`Remaining Actions: ${model.conclusion.remainingActions}`),

    p('K. Appendix & Cryptographic Verification', 'Heading1'),
    p(`Report SHA-256 Digest: ${model.appendix.reportHash}`),
    p(`Prepared by PXTDARVENA (PXT sec26 · Provided by Elliot PXT) (${model.appendix.generatedUtc})`)
  ];

  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="21"/></w:rPr><w:pPr><w:spacing w:after="120"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:color w:val="06142B"/><w:sz w:val="36"/></w:rPr><w:pPr><w:spacing w:after="160"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:rPr><w:color w:val="1688FF"/><w:sz w:val="22"/></w:rPr><w:pPr><w:spacing w:after="180"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:color w:val="0E70E0"/><w:sz w:val="28"/></w:rPr><w:pPr><w:spacing w:before="240" w:after="100"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:b/><w:color w:val="0F172A"/><w:sz w:val="24"/></w:rPr><w:pPr><w:spacing w:before="160" w:after="80"/></w:pPr></w:style>
</w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n    ')}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>
  </w:body>
</w:document>`
  };

  // Assemble Stored ZIP archive (compression method 0)
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const [fileName, xmlContent] of Object.entries(files)) {
    const nameBytes = encoder.encode(fileName);
    const dataBytes = encoder.encode(xmlContent);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORED
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localChunks.push(localHeader, dataBytes);
    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const entryCount = Object.keys(files).length;
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entryCount, true);
  ev.setUint16(10, entryCount, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const zipBuffer = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of [...localChunks, ...centralChunks, eocd]) {
    zipBuffer.set(chunk, pos);
    pos += chunk.length;
  }
  return zipBuffer;
}

export function triggerFileDownload(blobOrText, mimeType, fileName) {
  const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
