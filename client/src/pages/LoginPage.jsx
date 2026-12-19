import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { apiLogin } from '../utils/api';
import XCoreLogo from '../components/XCoreLogo';

export default function LoginPage({ setUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleFillDemo = () => {
    setEmail('analyst@pxtdarvena.io');
    setPassword('pxtdarvena2026');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await apiLogin(email, password);
      if (setUser) setUser(res.user);

      // Intelligent redirect based on role
      if (res.user && (res.user.role === 'owner' || res.user.role === 'developer')) {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem' }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '440px',
        padding: '2.5rem 2rem',
        boxShadow: '0 0 40px rgba(239, 68, 68, 0.1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <XCoreLogo size={44} />
          <h2 style={{ fontSize: '1.5rem', marginTop: '0.75rem', color: 'var(--text-contrast)' }}>Sign In to PXTDARVENA</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Security Intelligence & Threat Workstation</p>
        </div>

        {error && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', padding: '0.75rem', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem' }}>Email Address</label>
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', padding: '0.65rem 0.85rem', gap: '0.6rem' }}>
              <Mail size={18} color="var(--text-muted)" />
              <input
                type="email"
                required
                placeholder="analyst@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', fontSize: '0.9rem', width: '100%', outline: 'none' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem' }}>Password</label>
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px', padding: '0.65rem 0.85rem', gap: '0.6rem' }}>
              <Lock size={18} color="var(--text-muted)" />
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', fontSize: '0.9rem', width: '100%', outline: 'none' }}
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
            {loading ? 'Authenticating...' : 'Access Station'} <ArrowRight size={18} />
          </button>
        </form>

        {/* Development-only Academic Demo Quick-Fill (excluded from production bundles) */}
        {import.meta.env.DEV && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleFillDemo}
              style={{
                background: 'transparent',
                border: '1px dashed var(--border-dark)',
                borderRadius: '6px',
                padding: '0.4rem 0.8rem',
                color: 'var(--cyan)',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <KeyRound size={14} /> Fill Academic Demo Credentials
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', fontSize: '0.82rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>
            Need an account? <Link to="/register" style={{ color: 'var(--cyan)', textDecoration: 'none' }}>Register</Link>
          </span>
          <Link to="/admin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.78rem' }}>
            Admin Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}
