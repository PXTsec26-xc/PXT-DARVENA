import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetchIntelligenceOverview } from '../utils/api';

export default function IntelligenceCenterPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetchIntelligenceOverview();
        setOverview(data);
      } catch (e) {
        setError(e.message || 'Unable to load intelligence overview.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <span className="badge badge-info">Intelligence Center</span>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginTop: '0.4rem', color: 'var(--text-contrast)' }}>Central Security Intelligence Command</h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Correlated threat telemetry, security trends, and multi-scan comparisons</p>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '1rem 1.25rem', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>{error}</span>
          {/(token|sign in|log in|auth)/i.test(error) && (
            <Link to="/login" className="btn-outline-electric" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
              Sign In to Analyst Account →
            </Link>
          )}
        </div>
      )}

      {/* Grid Overview */}
      <div className="split-aside-grid">
        {/* Main Timeline Card */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-contrast)' }}>Cross-Target Security Timeline</h3>
          {loading ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Loading correlated timeline telemetry...</p>
          ) : overview && overview.recentScans && overview.recentScans.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {overview.recentScans.map((scan) => (
                <div key={scan.id} style={{ padding: '0.85rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', borderLeft: '3px solid var(--cyan)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-contrast)' }}>{scan.tool_id}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--cyan)', marginLeft: '0.75rem', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{scan.target}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(scan.created_at).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No timeline events recorded yet.</p>
          )}
        </div>

        {/* Saved Investigations Card */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-contrast)' }}>Saved Investigations</h3>
          {loading ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Loading investigations...</p>
          ) : overview && overview.investigations && overview.investigations.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {overview.investigations.map(inv => (
                <div key={inv.id} style={{ padding: '0.75rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px' }}>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-contrast)' }}>{inv.title}</strong>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>{inv.description || 'No description'}</p>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>No saved investigations yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
