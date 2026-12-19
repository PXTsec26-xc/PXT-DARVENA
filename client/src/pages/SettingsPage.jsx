import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sliders, Shield, Save, Server, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { apiFetchUserPreferences, apiSaveUserPreferences } from '../utils/api';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [exportFormat, setExportFormat] = useState('markdown');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [providerStatus, setProviderStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [requiresAuth, setRequiresAuth] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPreferences() {
      const token = localStorage.getItem('pxtdarvena_token') || localStorage.getItem('xelovo_token');
      if (!token) {
        if (active) {
          setRequiresAuth(true);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await apiFetchUserPreferences();
        if (!active) return;
        if (res.preferences) {
          if (res.preferences.theme === 'dark' || res.preferences.theme === 'light') {
            setTheme(res.preferences.theme);
          }
          setExportFormat(res.preferences.exportFormat || 'markdown');
          setNotificationsEnabled(Boolean(res.preferences.notificationsEnabled));
        }
        setProviderStatus(res.providerStatus || null);
        setRequiresAuth(false);
      } catch (err) {
        if (!active) return;
        if (/(token|sign in|log in|auth)/i.test(err.message || '')) {
          setRequiresAuth(true);
        } else {
          setError(err.message || 'Unable to load saved preferences.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPreferences();
    return () => { active = false; };
  }, [setTheme]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaveMessage('');
    setSaving(true);

    try {
      const res = await apiSaveUserPreferences({
        theme,
        exportFormat,
        notificationsEnabled
      });
      if (res.preferences) {
        setExportFormat(res.preferences.exportFormat);
        setNotificationsEnabled(Boolean(res.preferences.notificationsEnabled));
      }
      setSaveMessage('Preferences persisted to database.');
    } catch (err) {
      setError(err.message || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const providers = [
    { name: 'VirusTotal Intelligence', configured: providerStatus?.virustotalConfigured },
    { name: 'Shodan Host Enrichment', configured: providerStatus?.shodanConfigured },
    { name: 'AbuseIPDB Threat Reports', configured: providerStatus?.abuseipdbConfigured },
    { name: 'HaveIBeenPwned Domain Feed', configured: providerStatus?.hibpConfigured }
  ];

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginBottom: '0.4rem', color: 'var(--text-contrast)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Sliders size={26} color="var(--cyan)" /> Platform Settings
        </h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
          Manage persisted analyst workspace preferences and review server-side intelligence feed status
        </p>
      </div>

      {requiresAuth && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.35)', color: 'var(--text-contrast)', padding: '1rem 1.25rem', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>Sign in to persist workspace preferences and view authenticated provider integration status.</span>
          <Link to="/login" className="btn-outline-electric" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
            Sign In →
          </Link>
        </div>
      )}

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {saveMessage && (
        <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10B981', padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} /> {saveMessage}
        </div>
      )}

      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-contrast)' }}>Analyst Workspace Preferences</h3>
        {loading ? (
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Loading saved preferences...</p>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            <div>
              <label htmlFor="pref-theme" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Interface Theme
              </label>
              <select
                id="pref-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                disabled={requiresAuth || saving}
                style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', color: 'var(--text-main)' }}
              >
                <option value="dark">Dark Tactical Glass</option>
                <option value="light">High-Contrast Light</option>
              </select>
            </div>

            <div>
              <label htmlFor="pref-export-format" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Default Security Report Export Format
              </label>
              <select
                id="pref-export-format"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                disabled={requiresAuth || saving}
                style={{ width: '100%', padding: '0.7rem 0.85rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', color: 'var(--text-main)' }}
              >
                <option value="markdown">Markdown (.md)</option>
                <option value="html">Standalone HTML (.html)</option>
                <option value="json">Structured JSON (.json)</option>
                <option value="docx">Microsoft Word (.docx)</option>
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-main)', cursor: requiresAuth ? 'not-allowed' : 'pointer' }}>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                disabled={requiresAuth || saving}
              />
              Enable scan completion &amp; security alert notifications
            </label>

            <button type="submit" className="btn-primary" disabled={requiresAuth || saving} style={{ alignSelf: 'flex-start' }}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </form>
        )}
      </div>

      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-contrast)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Server size={18} color="var(--cyan)" /> Server Intelligence Provider Integration Status
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.55 }}>
          Third-party API credentials are managed strictly through server environment variables and are never transmitted to or stored by the browser. When unconfigured, PXTDARVENA runs native empirical socket/cryptographic checks and reports explicit UNAVAILABLE status.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.75rem' }}>
          {providers.map((p) => (
            <div key={p.name} style={{ padding: '0.85rem 1rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.83rem', color: 'var(--text-contrast)', fontWeight: 600 }}>{p.name}</span>
              <span className={`badge ${p.configured ? 'badge-safe' : 'badge-warn'}`} style={{ fontSize: '0.72rem' }}>
                {providerStatus === null ? 'AUTH REQUIRED' : (p.configured ? 'CONFIGURED' : 'UNCONFIGURED')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
