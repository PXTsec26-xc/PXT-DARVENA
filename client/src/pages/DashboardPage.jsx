import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Network, Eye, Zap, Activity, Clock, Star, FileText, ArrowRight, Play } from 'lucide-react';
import { apiFetchIntelligenceOverview } from '../utils/api';

export default function DashboardPage({ user, onOpenCommand }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function loadData() {
      setError('');
      try {
        const res = await apiFetchIntelligenceOverview();
        setData(res);
      } catch (e) {
        setError(e.message || 'Unable to load station telemetry.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const flagships = [
    { id: 'exposure-map', name: 'Exposure Map', icon: Network, color: '#FF5A52' },
    { id: 'link-dna', name: 'Link DNA', icon: Eye, color: '#3B82F6' },
    { id: 'shadow-surface', name: 'Shadow Surface', icon: Shield, color: '#8B5CF6' },
    { id: 'signal-zero', name: 'Signal Zero', icon: Zap, color: '#F59E0B' }
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '1.75rem',
        border: '1px solid var(--border-dark)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span className="badge badge-info">Analyst Station</span>
          <h1 style={{ fontSize: 'clamp(1.4rem, 3vw, 1.8rem)', marginTop: '0.4rem', color: 'var(--text-contrast)' }}>
            Welcome back, {user ? user.fullName || user.full_name : 'Security Analyst'}
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Empirical security telemetry &amp; threat intelligence command
          </p>
        </div>
        <button type="button" onClick={onOpenCommand} className="btn-primary" style={{ padding: '0.75rem 1.25rem' }}>
          <Zap size={18} /> Quick-Launch X-CORE COMMAND
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '1rem 1.25rem', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>{error}</span>
          {/(token|sign in|log in|auth)/i.test(error) && (
            <Link to="/login" className="btn-outline-electric" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
              Sign In to Load Account Telemetry →
            </Link>
          )}
        </div>
      )}

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Executed Scans</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--cyan)', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
            {data && data.metrics ? data.metrics.totalScans : 0}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Investigations</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--electric-blue)', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
            {data && data.metrics ? data.metrics.activeInvestigations : 0}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Favorite Tools</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#8B5CF6', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
            {data && data.metrics ? data.metrics.favoriteToolsCount : 0}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Security Posture</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#10B981', marginTop: '0.6rem' }}>
            {data && data.metrics ? data.metrics.securityStatus : (user ? 'Ready' : 'Sign In Required')}
          </div>
        </div>
      </div>

      {/* Flagship Quick Launch Grid */}
      <div>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-contrast)' }}>Flagship Intelligence Launchers</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '1rem' }}>
          {flagships.map((f) => {
            const IconComp = f.icon;
            return (
              <div 
                key={f.id}
                className="glass-panel"
                onClick={() => navigate(`/tools/${f.id}`)}
                style={{
                  padding: '1.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  transition: 'border-color 0.2s ease'
                }}
              >
                <div style={{
                  backgroundColor: `${f.color}22`,
                  padding: '0.75rem',
                  borderRadius: '10px',
                  color: f.color
                }}>
                  <IconComp size={22} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.95rem', margin: 0, color: 'var(--text-contrast)' }}>{f.name}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--cyan)', fontWeight: 500 }}>Launch Workstation &rarr;</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Scans Table */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', margin: 0, color: 'var(--text-contrast)' }}>Recent Security Investigations</h3>
          <Link to="/history" style={{ fontSize: '0.82rem', color: 'var(--cyan)', textDecoration: 'none' }}>View Full Log &rarr;</Link>
        </div>

        {data && data.recentScans && data.recentScans.length > 0 ? (
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left', minWidth: '540px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-dark)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Tool</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Target</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Timestamp</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.recentScans.map((scan) => (
                  <tr key={scan.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-contrast)', fontWeight: 600 }}>{scan.tool_id}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--cyan)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{scan.target}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}><span className="badge badge-safe">{scan.status}</span></td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{new Date(scan.created_at).toLocaleString()}</td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      <Link to={`/tools/${scan.tool_id}?target=${encodeURIComponent(scan.target)}`} className="btn-secondary" style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}>
                        <Play size={12} /> Re-run
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {loading ? 'Loading telemetry...' : 'No security scans recorded yet. Use the launcher above to begin analysis.'}
          </p>
        )}
      </div>
    </div>
  );
}
