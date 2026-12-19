import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, HelpCircle, CheckCircle2, FileText, Download, Code, Eye, Save, FileSpreadsheet } from 'lucide-react';
import AnalysisTimeline from './AnalysisTimeline';
import ReportPreviewModal from './ReportPreviewModal';
import { apiSaveReport } from '../utils/api';
import {
  buildReportModel,
  generateMarkdownReport,
  generateDocxBytes,
  triggerFileDownload
} from '../utils/reportGenerator';

export default function HonestResponseCard({ result }) {
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [saveState, setSaveState] = useState({ saving: false, savedId: null, error: '' });

  if (!result) return null;

  const {
    analysisId = 'XEL-LOCAL-LIVE',
    toolId = 'security-analysis',
    toolName = '',
    input = 'Supplied Input',
    status = 'COMPLETED',
    riskScore = null,
    assessment = 'Analysis completed',
    confidence = 'HIGH',
    classifiedObservations = [],
    verifiedFacts = [],
    riskIndicators = [],
    scoreBreakdown = [],
    recommendedActions = [],
    limitations = [],
    unverifiedAspects = [],
    evidence = [],
    severity = 'LOW'
  } = result;

  const normalizedStatus = String(status).toUpperCase();
  const isUnavailableOrBlocked = normalizedStatus === 'UNAVAILABLE' || normalizedStatus === 'BLOCKED' || normalizedStatus === 'FAILED';

  const getScoreColor = () => {
    if (normalizedStatus === 'BLOCKED') return '#EF4444';
    if (normalizedStatus === 'UNAVAILABLE') return '#F59E0B';
    if (severity === 'CRITICAL' || (typeof riskScore === 'number' && riskScore >= 80)) return '#EF4444';
    if (severity === 'HIGH' || (typeof riskScore === 'number' && riskScore >= 60)) return '#F97316';
    if (severity === 'ELEVATED' || (typeof riskScore === 'number' && riskScore >= 40)) return '#F59E0B';
    if (severity === 'MODERATE' || (typeof riskScore === 'number' && riskScore >= 20)) return '#EAB308';
    return '#10B981';
  };

  const scoreColor = getScoreColor();
  const model = buildReportModel(result);

  const downloadJsonReport = () => {
    triggerFileDownload(JSON.stringify(model, null, 2), 'application/json;charset=utf-8', `${analysisId}.json`);
  };

  const downloadMarkdownReport = () => {
    triggerFileDownload(generateMarkdownReport(model), 'text/markdown;charset=utf-8', `${analysisId}.md`);
  };

  const downloadDocxReport = () => {
    const bytes = generateDocxBytes(model);
    triggerFileDownload(
      new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      `${analysisId}.docx`
    );
  };

  const handleSaveToReports = async () => {
    setSaveState({ saving: true, savedId: null, error: '' });
    try {
      const title = model.cover.title;
      const scope = String(input || result.normalizedInput || toolId);
      const res = await apiSaveReport(title, scope, model.detailedFindings, {
        analysis: result,
        status: isUnavailableOrBlocked ? 'diagnostic' : 'final'
      });
      setSaveState({ saving: false, savedId: res.id, error: '' });
    } catch (err) {
      setSaveState({ saving: false, savedId: null, error: err.message });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
      {/* VERDICT & ANALYSIS ID HEADER CARD */}
      <div className="xelavo-card" style={{
        padding: '1.5rem',
        borderLeft: `5px solid ${scoreColor}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.25rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flexWrap: 'wrap', flex: '1 1 300px' }}>
          <div style={{
            width: '74px',
            height: '74px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-secondary)',
            border: `3px solid ${scoreColor}`,
            boxShadow: `0 0 18px ${scoreColor}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            flexShrink: 0
          }}>
            <span style={{ fontSize: typeof riskScore === 'number' && !isUnavailableOrBlocked ? '1.45rem' : '0.85rem', fontWeight: 800, color: scoreColor, fontFamily: 'var(--font-mono)' }}>
              {isUnavailableOrBlocked ? normalizedStatus.slice(0, 5) : (typeof riskScore === 'number' ? riskScore : severity.slice(0, 4))}
            </span>
            <span style={{ fontSize: '0.58rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              {isUnavailableOrBlocked ? 'Status' : (typeof riskScore === 'number' ? 'Score' : 'Severity')}
            </span>
          </div>

          <div style={{ flex: '1 1 220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                color: scoreColor,
                backgroundColor: `${scoreColor}1F`,
                padding: '0.2rem 0.6rem',
                borderRadius: '6px',
                border: `1px solid ${scoreColor}40`
              }}>
                {isUnavailableOrBlocked ? `STATUS: ${normalizedStatus}` : `SEVERITY: ${severity}`}
              </span>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--cyan)',
                backgroundColor: 'rgba(255, 90, 82, 0.14)',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                border: '1px solid rgba(255, 90, 82, 0.3)'
              }}>
                Confidence: {confidence}
              </span>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--electric-blue)',
                fontFamily: 'var(--font-mono)',
                backgroundColor: 'rgba(239, 68, 68, 0.14)',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                border: '1px solid rgba(239, 68, 68, 0.3)'
              }}>
                {analysisId}
              </span>
            </div>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--text-contrast)', marginTop: '0.45rem', fontWeight: 800, lineHeight: 1.3 }}>
              {assessment}
            </h2>
          </div>
        </div>

        {/* Multi-Format Export & Preview Controls */}
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setShowPreviewModal(true)} className="btn-blue-gradient" style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}>
            <Eye size={15} /> {isUnavailableOrBlocked ? 'Diagnostic Record' : 'Generate & Preview Report'}
          </button>
          <button type="button" onClick={handleSaveToReports} disabled={saveState.saving} className="btn-outline-electric" style={{ padding: '0.45rem 0.8rem', fontSize: '0.78rem' }}>
            <Save size={14} /> {saveState.saving ? 'Saving...' : 'Save Report'}
          </button>
          <button type="button" onClick={() => setShowPreviewModal(true)} className="btn-outline-electric" style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}>
            <Download size={14} /> PDF
          </button>
          <button type="button" onClick={downloadDocxReport} className="btn-outline-electric" style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}>
            <FileSpreadsheet size={14} /> DOCX
          </button>
          <button type="button" onClick={downloadJsonReport} className="btn-outline-electric" style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}>
            <Code size={14} /> JSON
          </button>
          <button type="button" onClick={downloadMarkdownReport} className="btn-outline-electric" style={{ padding: '0.45rem 0.75rem', fontSize: '0.78rem' }}>
            <FileText size={14} /> MD
          </button>
        </div>
      </div>

      {saveState.savedId && (
        <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10B981', padding: '0.8rem 1rem', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>Report saved to your history (ID: <code>{saveState.savedId}</code>).</span>
          <Link to="/reports" style={{ color: 'var(--cyan)', fontWeight: 700, textDecoration: 'underline' }}>Open Reports Archive →</Link>
        </div>
      )}

      {saveState.error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '0.8rem 1rem', borderRadius: '8px', fontSize: '0.85rem' }}>
          Could not save report: {saveState.error}{' '}
          {/(token|sign in|log in|auth)/i.test(saveState.error) && (
            <Link to="/login" style={{ color: 'var(--cyan)', fontWeight: 700, textDecoration: 'underline', marginLeft: '0.4rem' }}>
              Sign In →
            </Link>
          )}
        </div>
      )}

      {/* ANALYSIS TIMELINE */}
      <AnalysisTimeline analysis={result} />

      {/* SCORE BREAKDOWN TABLE (If Deterministic Risk Calculation Present) */}
      {scoreBreakdown.length > 0 && (
        <div className="xelavo-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-contrast)', marginBottom: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={18} color={scoreColor} /> Risk Score Contribution Breakdown (+{riskScore} Total Pts)
          </h3>
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', color: 'var(--text-main)' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
                  <th style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--border-dark)' }}>Indicator Name</th>
                  <th style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--border-dark)' }}>Trigger Evidence Quote</th>
                  <th style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--border-dark)', width: '90px' }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {scoreBreakdown.map((sb, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.65rem 0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>{sb.indicator}</td>
                    <td style={{ padding: '0.65rem 0.85rem', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--cyan)' }}>"{sb.quote}"</td>
                    <td style={{ padding: '0.65rem 0.85rem', fontWeight: 800, color: '#EF4444' }}>+{sb.points} pts</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLASSIFIED OBSERVATIONS & RISK INDICATORS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem' }}>
        <div className="xelavo-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--cyan)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={18} color="var(--cyan)" /> Classified Empirical Observations ({classifiedObservations.length || verifiedFacts.length})
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {(classifiedObservations.length > 0 ? classifiedObservations : verifiedFacts.map(f => ({ type: 'USER_PROVIDED', text: f }))).map((obs, idx) => (
              <li key={idx} style={{ fontSize: '0.85rem', color: 'var(--text-main)', backgroundColor: 'rgba(255, 90, 82, 0.08)', padding: '0.65rem 0.85rem', borderRadius: '6px', borderLeft: '3px solid var(--cyan)', wordBreak: 'break-word' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--cyan)', fontWeight: 700, display: 'block', marginBottom: '0.15rem' }}>{obs.type || 'OBSERVED'}</span>
                {obs.text || obs}
              </li>
            ))}
          </ul>
        </div>

        <div className="xelavo-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: scoreColor, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={18} color={scoreColor} /> Concrete Risk Indicators ({riskIndicators.length})
          </h3>
          {riskIndicators.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {riskIndicators.map((ind, idx) => (
                <li key={idx} style={{ fontSize: '0.85rem', color: 'var(--text-main)', backgroundColor: `${scoreColor}14`, padding: '0.65rem 0.85rem', borderRadius: '6px', borderLeft: `3px solid ${scoreColor}` }}>
                  <strong style={{ color: scoreColor, display: 'block' }}>{ind.indicator || ind}</strong>
                  {ind.impact && <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ind.impact}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ padding: '0.75rem', backgroundColor: isUnavailableOrBlocked ? 'rgba(245, 158, 11, 0.12)' : 'rgba(16, 185, 129, 0.1)', borderRadius: '6px', color: isUnavailableOrBlocked ? '#F59E0B' : '#10B981', fontSize: '0.86rem' }}>
              {isUnavailableOrBlocked
                ? 'Analysis did not complete; risk indicators cannot be determined without successful telemetry.'
                : 'No matching suspicious indicator was observed in the checks performed (does not guarantee safety).'}
            </div>
          )}
        </div>
      </div>

      {/* MANDATORY SECTION: WHAT WAS NOT VERIFIED */}
      <div className="xelavo-card" style={{ padding: '1.5rem', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
        <h3 style={{ fontSize: '1rem', color: '#EF4444', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
          <HelpCircle size={18} color="#EF4444" /> Mandatory Disclosure: WHAT WAS NOT VERIFIED
        </h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {(unverifiedAspects.length > 0 ? unverifiedAspects : limitations).map((u, idx) => (
            <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
              <span style={{ color: '#EF4444', fontWeight: 800 }}>•</span> {u}
            </li>
          ))}
        </ul>
      </div>

      {/* RECOMMENDATIONS & LIMITATIONS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem' }}>
        {recommendedActions.length > 0 && (
          <div className="xelavo-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-contrast)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="var(--electric-blue)" /> Actionable Defensive Guidance
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {recommendedActions.map((act, idx) => (
                <li key={idx} style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--electric-blue)', fontWeight: 800 }}>•</span> {act}
                </li>
              ))}
            </ul>
          </div>
        )}

        {limitations.length > 0 && (
          <div className="xelavo-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <HelpCircle size={18} color="var(--text-muted)" /> Technical Limitations
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {limitations.map((lim, idx) => (
                <li key={idx} style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  • {lim}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* REPORT PREVIEW MODAL COMPONENT */}
      <ReportPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        analysis={result}
      />
    </div>
  );
}
