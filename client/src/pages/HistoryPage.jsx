import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { History, Play, Terminal } from 'lucide-react';
import { apiFetchScanHistory } from '../utils/api';

export default function HistoryPage() {
  const [scans, setScans] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await apiFetchScanHistory();
        setScans(res.scans || []);
      } catch (e) {
        setError(e.message || 'Unable to load scan history.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2rem)', marginBottom: '0.4rem', color: 'var(--text-contrast)' }}>Scan History &amp; Audit Logs</h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Complete empirical record of executed security intelligence scans</p>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '1rem 1.25rem', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>{error}</span>
          {/(token|sign in|log in|auth)/i.test(error) && (
            <Link to="/login" className="btn-outline-electric" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
              Sign In to View History →
            </Link>
          )}
        </div>
      )}

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        {loading ? (
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Loading scan telemetry...</p>
        ) : scans.length === 0 ? (
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>No scan records found for your account.</p>
        ) : (
          <div className="table-responsive" tabIndex={0} role="region" aria-label="Scan History Table">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left', minWidth: '620px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-dark)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Scan ID</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Tool Engine</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Target</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Executed Date</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Re-run</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{s.id}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-contrast)', fontWeight: 600 }}>{s.tool_id}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--cyan)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{s.target}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}><span className="badge badge-safe">{s.status}</span></td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{new Date(s.created_at).toLocaleString()}</td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      <Link to={`/tools/${s.tool_id}?target=${encodeURIComponent(s.target)}`} className="btn-secondary" style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}>
                        <Play size={12} /> Re-run
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
