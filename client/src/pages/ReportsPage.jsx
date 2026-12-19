import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Printer, Plus, Code, Eye, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { apiFetchReports, apiSaveReport, apiFetchScanHistory } from '../utils/api';
import ReportPreviewModal from '../components/ReportPreviewModal';
import {
  buildReportModel,
  generateMarkdownReport,
  generateDocxBytes,
  triggerFileDownload
} from '../utils/reportGenerator';

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [recentScans, setRecentScans] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedScanId, setSelectedScanId] = useState('');
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewTarget, setPreviewTarget] = useState(null);

  const loadReportsAndScans = async () => {
    setError('');
    setLoading(true);
    try {
      const [repRes, scanRes] = await Promise.all([
        apiFetchReports(),
        apiFetchScanHistory()
      ]);
      setReports(repRes.reports || []);
      const scans = scanRes.scans || [];
      setRecentScans(scans);
      if (scans.length > 0 && !selectedScanId) {
        setSelectedScanId(scans[0].id);
        setTitle(`PXTDARVENA Analysis Report — ${scans[0].tool_id}`);
        setScope(scans[0].target);
      }
    } catch (err) {
      setError(err.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportsAndScans();
  }, []);

  const handleScanSelect = (scanId) => {
    setSelectedScanId(scanId);
    const chosen = recentScans.find(s => s.id === scanId);
    if (chosen) {
      setTitle(`PXTDARVENA Analysis Report — ${chosen.tool_id}`);
      setScope(chosen.target);
    }
  };

  const handleCreateReport = async (e) => {
    e.preventDefault();
    setError('');
    const chosenScan = recentScans.find(s => s.id === selectedScanId);
    if (!chosenScan) {
      setError('Please execute and select a real security scan first before generating a report.');
      return;
    }

    setSaving(true);
    try {
      const realFindings = chosenScan.results?.riskIndicators || [];
      await apiSaveReport(title.trim(), scope.trim() || chosenScan.target, realFindings, {
        scanId: chosenScan.id,
        analysis: chosenScan.results,
        status: chosenScan.status === 'unavailable' || chosenScan.status === 'blocked' ? 'diagnostic' : 'final'
      });
      setShowCreateModal(false);
      await loadReportsAndScans();
    } catch (err) {
      setError(err.message || 'Failed to generate security report.');
    } finally {
      setSaving(false);
    }
  };

  const getReportAnalysisPayload = (rep) => {
    if (rep.analysis && typeof rep.analysis === 'object') {
      return rep.analysis;
    }
    return {
      analysisId: rep.id,
      toolId: 'saved-report',
      toolName: rep.title,
      input: rep.scope,
      completedAt: rep.created_at,
      status: rep.status === 'diagnostic' ? 'UNAVAILABLE' : 'COMPLETED',
      riskIndicators: rep.findings || [],
      classifiedObservations: (rep.findings || []).map(f => ({
        type: 'OBSERVED',
        text: f.indicator || f.title || f.finding || JSON.stringify(f)
      }))
    };
  };

  const handleExportFormat = (rep, format) => {
    const analysisObj = getReportAnalysisPayload(rep);
    const model = buildReportModel(analysisObj, {
      reportId: rep.id,
      title: rep.title,
      scope: rep.scope,
      findings: rep.findings,
      createdAt: rep.created_at,
      status: rep.status
    });

    if (format === 'json') {
      triggerFileDownload(JSON.stringify(model, null, 2), 'application/json;charset=utf-8', `${rep.id}.json`);
    } else if (format === 'md') {
      triggerFileDownload(generateMarkdownReport(model), 'text/markdown;charset=utf-8', `${rep.id}.md`);
    } else if (format === 'docx') {
      const bytes = generateDocxBytes(model);
      triggerFileDownload(
        new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        `${rep.id}.docx`
      );
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--cyan)', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            SECURITY REPORT BUILDER
          </span>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text-contrast)', marginTop: '0.4rem', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
            Multi-Format Security Analysis Reports
          </h1>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
            Compile verified completed scan telemetry into structured A4 PDF, DOCX, HTML, JSON, and Markdown security reports.
          </p>
        </div>
        <button type="button" onClick={() => setShowCreateModal(true)} className="btn-blue-gradient" style={{ padding: '0.65rem 1.4rem' }}>
          <Plus size={18} /> Generate Report from Scan
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '1rem 1.25rem', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} /> {error}
          </span>
          {/(token|sign in|log in|auth)/i.test(error) && (
            <Link to="/login" className="btn-outline-electric" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
              Sign In to Analyst Account →
            </Link>
          )}
        </div>
      )}

      {showCreateModal && (
        <div className="xelavo-card" style={{ padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', color: 'var(--text-contrast)', marginBottom: '1rem', fontWeight: 700 }}>
            Compile Report from Completed Security Scan
          </h3>
          {recentScans.length === 0 ? (
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              No completed security scans exist in your account yet. Execute a scan in{' '}
              <Link to="/tools" style={{ color: 'var(--cyan)', fontWeight: 700 }}>Security Workstations</Link> first to generate an evidence-grounded report.
            </div>
          ) : (
            <form onSubmit={handleCreateReport} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Select Completed Scan Source
                </label>
                <select
                  value={selectedScanId}
                  onChange={(e) => handleScanSelect(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', color: 'var(--text-main)' }}
                >
                  {recentScans.map(s => (
                    <option key={s.id} value={s.id}>
                      [{s.status.toUpperCase()}] {s.tool_id} — {s.target} ({new Date(s.created_at).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>Report Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', color: 'var(--text-main)', outline: 'none' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>Target Scope</label>
                <input
                  type="text"
                  required
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', color: 'var(--text-main)', outline: 'none' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" disabled={saving} className="btn-blue-gradient" style={{ padding: '0.6rem 1.25rem' }}>
                  {saving ? 'Compiling Report...' : 'Save & Build Report'}
                </button>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-outline-electric" style={{ padding: '0.6rem 1.25rem' }}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {!loading && reports.length === 0 && !error && (
        <div className="xelavo-card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <p style={{ marginBottom: '1rem' }}>No saved security reports yet. Run any security workstation scan or select &ldquo;Generate Report from Scan&rdquo; above.</p>
          <Link to="/tools" className="btn-blue-gradient" style={{ padding: '0.6rem 1.25rem' }}>Explore Security Tools</Link>
        </div>
      )}

      {/* Reports Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1.5rem' }}>
        {reports.map((rep) => (
          <div key={rep.id} className="xelavo-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
            <div>
              <span style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                color: rep.status === 'diagnostic' ? '#F59E0B' : '#10B981',
                backgroundColor: rep.status === 'diagnostic' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                padding: '0.2rem 0.6rem',
                borderRadius: '6px'
              }}>
                {rep.status === 'diagnostic' ? 'Diagnostic Record' : 'Verified Audit Report'}
              </span>
              <h3 style={{ fontSize: '1.15rem', marginTop: '0.6rem', color: 'var(--text-contrast)', fontWeight: 700, wordBreak: 'break-word' }}>{rep.title}</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--cyan)', margin: '0.25rem 0 0.7rem 0', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
                Scope: {rep.scope}
              </p>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block' }}>
                ID: {rep.id} | Findings: {(rep.findings || []).length} | {new Date(rep.created_at).toLocaleDateString()}
              </span>
            </div>

            <div style={{ paddingTop: '0.9rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setPreviewTarget(rep)}
                className="btn-blue-gradient"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
              >
                <Eye size={14} /> Preview / PDF
              </button>
              <button type="button" onClick={() => handleExportFormat(rep, 'docx')} className="btn-outline-electric" style={{ padding: '0.4rem 0.7rem', fontSize: '0.76rem' }}>
                <FileSpreadsheet size={13} /> DOCX
              </button>
              <button type="button" onClick={() => handleExportFormat(rep, 'json')} className="btn-outline-electric" style={{ padding: '0.4rem 0.7rem', fontSize: '0.76rem' }}>
                <Code size={13} /> JSON
              </button>
              <button type="button" onClick={() => handleExportFormat(rep, 'md')} className="btn-outline-electric" style={{ padding: '0.4rem 0.7rem', fontSize: '0.76rem' }}>
                <FileText size={13} /> MD
              </button>
            </div>
          </div>
        ))}
      </div>

      <ReportPreviewModal
        isOpen={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        analysis={previewTarget ? getReportAnalysisPayload(previewTarget) : null}
        reportOverrides={previewTarget ? {
          reportId: previewTarget.id,
          title: previewTarget.title,
          scope: previewTarget.scope,
          findings: previewTarget.findings,
          createdAt: previewTarget.created_at,
          status: previewTarget.status
        } : undefined}
      />
    </div>
  );
}
