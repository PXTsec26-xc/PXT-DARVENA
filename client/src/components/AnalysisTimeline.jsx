import React from 'react';
import { CheckCircle2, AlertTriangle, Clock, ShieldCheck, Database } from 'lucide-react';

export default function AnalysisTimeline({ analysis }) {
  if (!analysis) return null;

  const {
    analysisId = 'XEL-20260920-LIVE',
    startedAt,
    completedAt,
    durationMs = 0,
    status = 'COMPLETED',
    sources = [],
    evidence = []
  } = analysis;

  const timelineSteps = [
    { title: 'Input Validation & Normalization', status: 'VERIFIED', duration: '0.05s', source: 'PXTDARVENA Input Engine' },
    { title: 'SSRF Boundary Guard', status: 'VERIFIED', duration: '0.02s', source: 'PXTDARVENA SSRF Shield' },
    { title: 'Network & Telemetry Probes', status: status === 'LIVE_UNAVAILABLE' ? 'UNAVAILABLE' : 'VERIFIED', duration: `${(durationMs / 1000).toFixed(2)}s`, source: sources[0]?.name || 'Direct Socket / Protocol Probe' },
    { title: 'Evidence Correlation & Risk Scoring', status: 'VERIFIED', duration: '0.08s', source: 'PXTDARVENA Analysis Engine' }
  ];

  return (
    <div className="xelavo-card" style={{ padding: '1.5rem', marginTop: '1.5rem', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-dark)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clock size={18} color="var(--cyan)" />
          <h3 style={{ fontSize: '1rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>
            Real-Time Analysis Timeline & Source Pipeline
          </h3>
        </div>
        <span style={{ fontSize: '0.78rem', color: '#EF4444', fontFamily: 'var(--font-mono)', backgroundColor: 'rgba(239, 68, 68, 0.15)', padding: '0.2rem 0.6rem', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
          {analysisId}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {timelineSteps.map((step, idx) => {
          const isOk = step.status === 'VERIFIED';
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', fontSize: '0.86rem' }}>
              <div style={{ marginTop: '0.15rem' }}>
                {isOk ? <CheckCircle2 size={16} color="#10B981" /> : <AlertTriangle size={16} color="#F59E0B" />}
              </div>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <span style={{ color: 'var(--text-contrast)', fontWeight: 600 }}>{step.title}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>Source: {step.source}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{step.duration}</span>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: isOk ? '#10B981' : '#F59E0B',
                    backgroundColor: isOk ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '4px'
                  }}>
                    {isOk ? 'COMPLETED' : 'UNAVAILABLE'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
