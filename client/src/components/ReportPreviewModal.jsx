import React, { useEffect, useRef, useId } from 'react';
import { X, Printer, Code, FileText, Shield, HelpCircle, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import {
  buildReportModel,
  generateMarkdownReport,
  generateStandaloneHtmlReport,
  generateDocxBytes,
  triggerFileDownload
} from '../utils/reportGenerator';

export default function ReportPreviewModal({ isOpen, onClose, analysis, reportOverrides }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && analysis) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch (e) {}
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, analysis]);

  // Fallback light dismiss for browsers lacking dialog closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => { pressedOutside = isOutside(e); };
    const onUp = (e) => { if (pressedOutside && isOutside(e)) dialog.close(); };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!analysis) {
    return <dialog ref={dialogRef} className="xelovo-report-dialog" />;
  }

  const model = buildReportModel(analysis, reportOverrides);
  const reportId = model.cover.reportId;

  const getSeverityBadge = (sev) => {
    switch (sev) {
      case 'CRITICAL': return { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
      case 'HIGH': return { color: '#F97316', bg: 'rgba(249, 115, 22, 0.15)' };
      case 'ELEVATED': return { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
      case 'MODERATE': return { color: '#EAB308', bg: 'rgba(234, 179, 8, 0.15)' };
      case 'INFO': return { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
      default: return { color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' };
    }
  };

  const sevBadge = model.isFailureOrDiagnostic
    ? { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' }
    : getSeverityBadge(model.executiveSummary.severity);

  const handlePrintPdf = () => window.print();
  const handleDownloadJson = () => triggerFileDownload(JSON.stringify(model, null, 2), 'application/json;charset=utf-8', `${reportId}.json`);
  const handleDownloadMarkdown = () => triggerFileDownload(generateMarkdownReport(model), 'text/markdown;charset=utf-8', `${reportId}.md`);
  const handleDownloadHtml = () => triggerFileDownload(generateStandaloneHtmlReport(model), 'text/html;charset=utf-8', `${reportId}.html`);
  const handleDownloadDocx = () => {
    const bytes = generateDocxBytes(model);
    triggerFileDownload(
      new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      `${reportId}.docx`
    );
  };

  const severityRows = [
    { key: 'CRITICAL', color: '#EF4444', count: model.riskAssessment.groupedBySeverity.CRITICAL },
    { key: 'HIGH', color: '#F97316', count: model.riskAssessment.groupedBySeverity.HIGH },
    { key: 'ELEVATED', color: '#F59E0B', count: model.riskAssessment.groupedBySeverity.ELEVATED },
    { key: 'MODERATE', color: '#EAB308', count: model.riskAssessment.groupedBySeverity.MODERATE },
    { key: 'LOW', color: '#10B981', count: model.riskAssessment.groupedBySeverity.LOW },
    { key: 'INFO', color: '#EF4444', count: model.riskAssessment.groupedBySeverity.INFO }
  ];
  const maxSevCount = Math.max(1, ...severityRows.map(r => r.count));

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => onClose && onClose()}
      className="xelovo-report-dialog"
      style={{
        margin: 'auto',
        padding: 0,
        border: 'none',
        borderRadius: '12px',
        width: 'min(960px, 96dvw)',
        maxHeight: '92dvh',
        backgroundColor: 'transparent',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)'
      }}
    >
      <div
        id="xelavo-printable-report"
        style={{
          backgroundColor: '#FFFFFF',
          color: '#0F172A',
          width: '100%',
          borderRadius: '12px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Top Action Bar (Hidden in Print) */}
        <div
          className="no-print"
          style={{
            backgroundColor: '#0B0A0F',
            padding: '0.9rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.3)',
            position: 'sticky',
            top: 0,
            zIndex: 20
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Shield color="#FF5A52" size={22} />
            <h1 id={titleId} style={{ color: '#F2F5F9', fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '1rem', margin: 0 }}>
              {model.isFailureOrDiagnostic ? 'Diagnostic Failure Record Preview' : 'PXTDARVENA Security Report Preview'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={handlePrintPdf} className="btn-blue-gradient" style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}>
              <Printer size={14} /> PDF / Print
            </button>
            <button type="button" onClick={handleDownloadDocx} className="btn-outline-electric" style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#F2F5F9', backgroundColor: 'rgba(239, 68, 68, 0.14)' }}>
              <FileSpreadsheet size={14} /> DOCX
            </button>
            <button type="button" onClick={handleDownloadHtml} className="btn-outline-electric" style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#F2F5F9', backgroundColor: 'rgba(239, 68, 68, 0.14)' }}>
              <FileText size={14} /> HTML
            </button>
            <button type="button" onClick={handleDownloadMarkdown} className="btn-outline-electric" style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#F2F5F9', backgroundColor: 'rgba(239, 68, 68, 0.14)' }}>
              <FileText size={14} /> MD
            </button>
            <button type="button" onClick={handleDownloadJson} className="btn-outline-electric" style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#F2F5F9', backgroundColor: 'rgba(239, 68, 68, 0.14)' }}>
              <Code size={14} /> JSON
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current && dialogRef.current.close()}
              aria-label="Close report preview"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '6px',
                color: '#F2F5F9',
                cursor: 'pointer',
                width: '34px',
                height: '34px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable A4 Report Body */}
        <div className="report-body-pad" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.65rem', backgroundColor: '#FFFFFF', color: '#0F172A' }}>
          {/* SECTION A: COVER BANNER */}
          <section style={{
            backgroundColor: '#0B0A0F',
            color: '#F2F5F9',
            padding: '1.75rem',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.25rem',
            borderLeft: `6px solid ${sevBadge.color}`
          }}>
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ fontSize: '0.72rem', color: '#FF5A52', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                {model.cover.brand} · {model.cover.classification}
              </div>
              <h2 style={{ fontSize: '1.5rem', margin: '0.35rem 0', fontWeight: 800, color: '#FFFFFF', fontFamily: 'var(--font-display)' }}>
                {model.cover.title}
              </h2>
              <p style={{ fontSize: '0.86rem', color: '#CBD5E1', margin: '0 0 0.5rem 0', wordBreak: 'break-word' }}>
                Target / Scope: <strong style={{ color: '#FFFFFF' }}>{model.executiveSummary.target}</strong>
              </p>
              <p style={{ fontSize: '0.74rem', color: '#94A3B8', margin: 0, lineHeight: 1.45 }}>
                {model.cover.confidentialityNotice}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.3rem', textAlign: 'left' }}>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                color: sevBadge.color,
                backgroundColor: sevBadge.bg,
                padding: '0.3rem 0.75rem',
                borderRadius: '6px',
                border: `1px solid ${sevBadge.color}60`,
                width: 'fit-content'
              }}>
                {model.isFailureOrDiagnostic ? `STATUS: ${model.executiveSummary.overallStatus}` : `SEVERITY: ${model.executiveSummary.severity}`}
              </span>
              <span style={{ fontSize: '0.76rem', color: '#CBD5E1', fontFamily: 'var(--font-mono)' }}>
                Report ID: {reportId}
              </span>
              <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontFamily: 'var(--font-mono)' }}>
                Generated (UTC): {model.cover.generatedUtc.slice(0, 19).replace('T', ' ')}Z
              </span>
            </div>
          </section>

          {model.isFailureOrDiagnostic && (
            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #F59E0B', borderRadius: '8px', padding: '1rem 1.25rem', color: '#92400E', fontSize: '0.86rem', display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <AlertTriangle size={20} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Diagnostic Notice:</strong> This record captures an unavailable, blocked, or incomplete analysis run rather than a verified passing security audit.
              </div>
            </div>
          )}

          {/* Metadata Strip + Table of Contents */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
            gap: '0.85rem',
            backgroundColor: '#F8FAFC',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
            fontSize: '0.8rem'
          }}>
            <div>
              <span style={{ color: '#64748B', display: 'block' }}>Analysis ID:</span>
              <strong style={{ color: '#0F172A', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{model.cover.analysisId}</strong>
            </div>
            <div>
              <span style={{ color: '#64748B', display: 'block' }}>Analysis Timestamp (UTC):</span>
              <strong style={{ color: '#0F172A' }}>{model.cover.analysisTimestamp.slice(0, 19).replace('T', ' ')}Z</strong>
            </div>
            <div>
              <span style={{ color: '#64748B', display: 'block' }}>Confidence:</span>
              <strong style={{ color: '#0E70E0' }}>{model.executiveSummary.confidence}</strong>
            </div>
            <div>
              <span style={{ color: '#64748B', display: 'block' }}>Provenance &amp; Duration:</span>
              <strong style={{ color: '#0F172A', fontFamily: 'var(--font-mono)' }}>{model.methodology.processingMethod} ({model.methodology.durationMs}ms)</strong>
            </div>
          </div>

          <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.9rem 1.1rem', fontSize: '0.78rem', color: '#334155' }}>
            <strong style={{ color: '#0F172A', display: 'block', marginBottom: '0.35rem' }}>Report Sections Index</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.25rem' }}>
              <span>A. Cover &amp; Classification</span>
              <span>B. Executive Summary</span>
              <span>C. Scope &amp; Authorization</span>
              <span>D. Methodology</span>
              <span>E. Detailed Findings</span>
              <span>F. Technical Evidence</span>
              <span>G. Risk Assessment</span>
              <span>H. Recommendations</span>
              <span>I. Limitations</span>
              <span>J. Conclusion</span>
              <span>K. Appendix</span>
            </div>
          </div>

          {/* SECTION B: EXECUTIVE SUMMARY */}
          <section className="report-section">
            <h3 className="report-h3">B. Executive Summary</h3>
            <p style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.6, margin: '0 0 0.5rem 0' }}>
              <strong>Purpose:</strong> {model.executiveSummary.purpose}
            </p>
            <p style={{ fontSize: '0.88rem', color: '#0F172A', lineHeight: 1.6, margin: '0 0 0.65rem 0' }}>
              <strong>Outcome:</strong> {model.executiveSummary.outcome}
            </p>
            {model.executiveSummary.keyObservations.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.84rem', color: '#334155', lineHeight: 1.55 }}>
                {model.executiveSummary.keyObservations.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            )}
          </section>

          {/* SECTION C & D: SCOPE & METHODOLOGY */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem' }}>
            <section className="report-section" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '1rem', borderRadius: '8px' }}>
              <h3 className="report-h3" style={{ marginTop: 0 }}>C. Scope &amp; Authorization</h3>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 0.4rem 0' }}><strong>Target:</strong> {model.scopeAndAuthorization.target}</p>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 0.4rem 0' }}><strong>Authorization:</strong> {model.scopeAndAuthorization.authorizationConfirmation}</p>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: 0 }}><strong>Excluded Assets:</strong> {model.scopeAndAuthorization.excludedAssets}</p>
            </section>

            <section className="report-section" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '1rem', borderRadius: '8px' }}>
              <h3 className="report-h3" style={{ marginTop: 0 }}>D. Methodology</h3>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 0.4rem 0' }}><strong>Tool:</strong> {model.methodology.toolName} (<code>{model.methodology.toolId}</code>)</p>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 0.4rem 0' }}><strong>Sources:</strong> {model.methodology.dataSources.join(', ')}</p>
              <p style={{ fontSize: '0.82rem', color: '#334155', margin: 0 }}><strong>External APIs:</strong> {model.methodology.externalIntegrations}</p>
            </section>
          </div>

          {/* SECTION E: DETAILED FINDINGS */}
          <section className="report-section">
            <h3 className="report-h3">E. Detailed Findings ({model.detailedFindings.length})</h3>
            {model.detailedFindings.length === 0 ? (
              <div style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '8px', padding: '0.9rem 1.1rem', fontSize: '0.85rem', color: '#166534' }}>
                No findings were identified by the checks performed within the evaluated scope. Note: Absence of findings does not constitute a guarantee of security.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {model.detailedFindings.map((f) => {
                  const badge = getSeverityBadge(f.severity);
                  return (
                    <div key={f.findingId} style={{ border: '1px solid #CBD5E1', borderLeft: `4px solid ${badge.color}`, borderRadius: '8px', padding: '0.95rem 1.1rem', pageBreakInside: 'avoid' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>{f.findingId}: {f.title}</strong>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: badge.color, backgroundColor: badge.bg, padding: '0.15rem 0.55rem', borderRadius: '4px' }}>
                          {f.severity} · {f.verificationStatus}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.83rem', color: '#334155', margin: '0 0 0.4rem 0' }}>{f.description}</p>
                      <div style={{ fontSize: '0.78rem', color: '#475569', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.35rem 1rem' }}>
                        <span><strong>Asset:</strong> {f.affectedAsset}</span>
                        <span><strong>Source:</strong> {f.source}</span>
                        <span><strong>Evidence:</strong> <code>{f.evidence}</code></span>
                        <span><strong>Remediation:</strong> {f.remediation}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION F: TECHNICAL RESULTS & EVIDENCE TABLE */}
          <section className="report-section">
            <h3 className="report-h3">F. Technical Results &amp; Evidence Inventory ({model.technicalResults.evidenceItems.length})</h3>
            <div className="table-responsive">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left' }}>
                    <th style={{ padding: '0.55rem 0.7rem', border: '1px solid #CBD5E1', width: '75px' }}>ID</th>
                    <th style={{ padding: '0.55rem 0.7rem', border: '1px solid #CBD5E1' }}>Category &amp; Value</th>
                    <th style={{ padding: '0.55rem 0.7rem', border: '1px solid #CBD5E1' }}>Source &amp; Method</th>
                    <th style={{ padding: '0.55rem 0.7rem', border: '1px solid #CBD5E1', width: '105px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {model.technicalResults.evidenceItems.length === 0 ? (
                    <tr><td colSpan={4} style={{ padding: '0.75rem', border: '1px solid #E2E8F0', color: '#64748B' }}>No evidence records returned.</td></tr>
                  ) : (
                    model.technicalResults.evidenceItems.map((ev) => (
                      <tr key={ev.id}>
                        <td style={{ padding: '0.55rem 0.7rem', border: '1px solid #E2E8F0', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{ev.id}</td>
                        <td style={{ padding: '0.55rem 0.7rem', border: '1px solid #E2E8F0', color: '#0F172A', wordBreak: 'break-word' }}>
                          <strong style={{ color: '#0284C7', display: 'block', fontSize: '0.75rem' }}>{ev.category}</strong>
                          {ev.value}
                        </td>
                        <td style={{ padding: '0.55rem 0.7rem', border: '1px solid #E2E8F0', color: '#475569' }}>{ev.source} ({ev.method})</td>
                        <td style={{ padding: '0.55rem 0.7rem', border: '1px solid #E2E8F0' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: ev.status === 'UNAVAILABLE' ? '#B45309' : '#16A34A', backgroundColor: ev.status === 'UNAVAILABLE' ? '#FEF3C7' : '#DCFCE7', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                            {ev.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION G: RISK ASSESSMENT & VISUAL BREAKDOWN */}
          <section className="report-section">
            <h3 className="report-h3">G. Risk Assessment</h3>
            <p style={{ fontSize: '0.84rem', color: '#334155', margin: '0 0 0.65rem 0' }}>
              <strong>Evaluation Metric:</strong> {model.riskAssessment.heuristicScoreDisplay}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem', backgroundColor: '#F8FAFC', padding: '0.9rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Observed Findings Distribution by Severity</span>
              {severityRows.map(row => (
                <div key={row.key} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 35px', alignItems: 'center', gap: '0.5rem', fontSize: '0.76rem' }}>
                  <span style={{ fontWeight: 700, color: row.color }}>{row.key}</span>
                  <div style={{ height: '8px', backgroundColor: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${row.count > 0 ? Math.max(8, (row.count / maxSevCount) * 100) : 0}%`, height: '100%', backgroundColor: row.color }} />
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right', color: '#0F172A' }}>{row.count}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>{model.riskAssessment.uncertaintyNote}</p>
          </section>

          {/* SECTION H: RECOMMENDATIONS */}
          <section className="report-section">
            <h3 className="report-h3">H. Prioritized Recommendations</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.85rem', fontSize: '0.82rem' }}>
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem' }}>
                <strong style={{ color: '#0F172A', display: 'block', marginBottom: '0.35rem' }}>Immediate Actions</strong>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', color: '#334155' }}>
                  {model.recommendations.immediate.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem' }}>
                <strong style={{ color: '#0F172A', display: 'block', marginBottom: '0.35rem' }}>Short-Term Improvements</strong>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', color: '#334155' }}>
                  {model.recommendations.shortTerm.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem' }}>
                <strong style={{ color: '#0F172A', display: 'block', marginBottom: '0.35rem' }}>Long-Term Governance</strong>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', color: '#334155' }}>
                  {model.recommendations.longTerm.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          </section>

          {/* SECTION I: LIMITATIONS */}
          <section style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '1rem 1.25rem' }}>
            <h3 style={{ fontSize: '0.96rem', color: '#991B1B', margin: '0 0 0.45rem 0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <HelpCircle size={17} color="#991B1B" /> I. Scope Limitations &amp; Unverified Aspects
            </h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.82rem', color: '#7F1D1D', lineHeight: 1.55 }}>
              {model.limitations.map((l, idx) => <li key={idx}>{l}</li>)}
            </ul>
          </section>

          {/* SECTION J & K: CONCLUSION & APPENDIX */}
          <section className="report-section">
            <h3 className="report-h3">J. Conclusion</h3>
            <p style={{ fontSize: '0.85rem', color: '#0F172A', margin: '0 0 0.35rem 0' }}>{model.conclusion.assessment}</p>
            <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0 }}><strong>Next Steps:</strong> {model.conclusion.remainingActions}</p>
          </section>

          <section style={{ borderTop: '2px dashed #CBD5E1', paddingTop: '1rem', fontSize: '0.75rem', color: '#475569', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <strong>K. Appendix:</strong> Prepared by PXTDARVENA Security Intelligence Engine (PXT sec26 · Provided by Elliot PXT) | UTC {model.appendix.generatedUtc}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
              SHA-256 Digest: <strong>{model.appendix.reportHash}</strong>
            </div>
          </section>
        </div>
      </div>
    </dialog>
  );
}
