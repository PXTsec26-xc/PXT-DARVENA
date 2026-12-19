import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Users,
  Activity,
  FileText,
  Server,
  Lock,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  UserCheck,
  Key,
  Database
} from 'lucide-react';
import {
  apiFetchAdminOverview,
  apiFetchAdminUsers,
  apiUpdateUserRole,
  apiFetchAdminAuditLogs,
  apiFetchBootstrapStatus,
  apiBootstrapOwner
} from '../utils/api';

export default function AdminDashboardPage({ user }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [bootstrapStatus, setBootstrapStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Bootstrap form state
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [bootFullName, setBootFullName] = useState('');
  const [bootEmail, setBootEmail] = useState('');
  const [bootPassword, setBootPassword] = useState('');
  const [bootLoading, setBootLoading] = useState(false);

  const navigate = useNavigate();

  const isOwner = user && user.role === 'owner';
  const isDeveloper = user && user.role === 'developer';
  const hasAdminAccess = isOwner || isDeveloper;

  const loadData = async () => {
    setError('');
    setActionSuccess('');
    try {
      const bStatus = await apiFetchBootstrapStatus();
      setBootstrapStatus(bStatus);

      if (hasAdminAccess) {
        const [ovData, uData, lData] = await Promise.all([
          apiFetchAdminOverview(),
          apiFetchAdminUsers(),
          apiFetchAdminAuditLogs(50)
        ]);
        setOverview(ovData);
        setUsersList(uData.users || []);
        setAuditLogs(lData.logs || []);
      }
    } catch (err) {
      setError(err.message || 'Failed loading administration telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleRoleChange = async (targetUserId, newRole) => {
    if (!isOwner) {
      setError('Only the platform Owner can modify account roles.');
      return;
    }
    setError('');
    setActionSuccess('');
    try {
      const res = await apiUpdateUserRole(targetUserId, newRole);
      setActionSuccess(res.message);
      // Reload users & overview
      const [ovData, uData, lData] = await Promise.all([
        apiFetchAdminOverview(),
        apiFetchAdminUsers(),
        apiFetchAdminAuditLogs(50)
      ]);
      setOverview(ovData);
      setUsersList(uData.users || []);
      setAuditLogs(lData.logs || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBootstrapSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setActionSuccess('');
    setBootLoading(true);

    try {
      const res = await apiBootstrapOwner(bootstrapSecret, bootEmail, bootPassword, bootFullName);
      setActionSuccess('Owner account successfully bootstrapped! You are now logged in as platform owner.');
      setBootstrapSecret('');
      setBootPassword('');
      // Reload window or navigate
      window.location.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBootLoading(false);
    }
  };

  // Case 1: Unauthenticated
  if (!user && !loading && bootstrapStatus && bootstrapStatus.bootstrapped) {
    return (
      <div style={{ maxWidth: '600px', margin: '4rem auto', padding: '0 1.5rem' }}>
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <Lock size={48} color="#EF4444" style={{ margin: '0 auto 1rem auto' }} />
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.75rem' }}>Administrative Gateway</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            This administrative station is restricted to authenticated Owners and Developers.
          </p>
          <Link to="/login" className="btn-primary" style={{ display: 'inline-flex', padding: '0.7rem 1.8rem' }}>
            Sign In with Privileged Credentials
          </Link>
        </div>
      </div>
    );
  }

  // Case 2: Platform not bootstrapped yet
  if (bootstrapStatus && !bootstrapStatus.bootstrapped) {
    return (
      <div style={{ maxWidth: '640px', margin: '3rem auto', padding: '0 1.5rem' }}>
        <div className="glass-panel" style={{ padding: '2.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <Key size={44} color="#FF5A52" style={{ margin: '0 auto 0.75rem auto' }} />
            <h2 style={{ fontSize: '1.6rem', color: 'var(--text-contrast)' }}>Initial Owner Bootstrap</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              One-time cryptographic initialization for the primary PXTDARVENA owner.
            </p>
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              {error}
            </div>
          )}

          {actionSuccess && (
            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#10B981', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              {actionSuccess}
            </div>
          )}

          <form onSubmit={handleBootstrapSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Server Bootstrap Secret
              </label>
              <input
                type="password"
                required
                placeholder="Enter pre-shared bootstrap secret from server environment"
                value={bootstrapSecret}
                onChange={(e) => setBootstrapSecret(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Owner Full Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Lead Security Administrator"
                value={bootFullName}
                onChange={(e) => setBootFullName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Owner Email Address
              </label>
              <input
                type="email"
                required
                placeholder="owner@domain.com"
                value={bootEmail}
                onChange={(e) => setBootEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                Owner Password (min. 10 chars, uppercase, lowercase & digits)
              </label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={bootPassword}
                onChange={(e) => setBootPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={bootLoading}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '0.8rem', marginTop: '0.5rem' }}
            >
              {bootLoading ? 'Provisioning Account...' : 'Provision Initial Owner Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Case 3: Logged in but non-admin (analyst)
  if (user && !hasAdminAccess) {
    return (
      <div style={{ maxWidth: '640px', margin: '4rem auto', padding: '0 1.5rem' }}>
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
          <ShieldAlert size={48} color="#EF4444" style={{ margin: '0 auto 1rem auto' }} />
          <h2 style={{ fontSize: '1.6rem', color: '#EF4444', marginBottom: '0.75rem' }}>Access Denied (403)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            Your account role is <strong>{user.role}</strong>. Administrative control and governance endpoints require an elevated <strong>Owner</strong> or <strong>Developer</strong> credential.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/dashboard" className="btn-primary" style={{ padding: '0.65rem 1.4rem' }}>
              Back to Operations Dashboard
            </Link>
            <Link to="/tools" className="btn-secondary" style={{ padding: '0.65rem 1.4rem' }}>
              Explore Security Tools
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 4: Authenticated Admin (Owner or Developer)
  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Banner */}
      <div className="glass-panel" style={{
        padding: '1.75rem 2rem',
        border: '1px solid var(--border-dark)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
            <span className={`badge ${isOwner ? 'badge-primary' : 'badge-info'}`} style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {isOwner ? 'Platform Owner' : 'Developer Admin'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Logged in as {user?.email}
            </span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-contrast)' }}>
            Administration & Governance Console
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Real-time telemetry, least-privilege role orchestration, and security audit verification.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.1rem' }}
        >
          <RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh Telemetry
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', padding: '0.85rem 1.25rem', borderRadius: '8px', fontSize: '0.88rem' }}>
          {error}
        </div>
      )}

      {actionSuccess && (
        <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#10B981', padding: '0.85rem 1.25rem', borderRadius: '8px', fontSize: '0.88rem' }}>
          {actionSuccess}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem', overflowX: 'auto' }}>
        <button
          onClick={() => setActiveTab('overview')}
          style={{
            background: activeTab === 'overview' ? 'var(--electric-blue)' : 'transparent',
            color: activeTab === 'overview' ? '#FFFFFF' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: '6px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            whiteSpace: 'nowrap'
          }}
        >
          <Activity size={16} /> Overview & Health
        </button>

        <button
          onClick={() => setActiveTab('users')}
          style={{
            background: activeTab === 'users' ? 'var(--electric-blue)' : 'transparent',
            color: activeTab === 'users' ? '#FFFFFF' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: '6px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            whiteSpace: 'nowrap'
          }}
        >
          <Users size={16} /> User & Role Management
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          style={{
            background: activeTab === 'audit' ? 'var(--electric-blue)' : 'transparent',
            color: activeTab === 'audit' ? '#FFFFFF' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: '6px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            whiteSpace: 'nowrap'
          }}
        >
          <FileText size={16} /> Audit Trail ({auditLogs.length})
        </button>
      </div>

      {/* TAB 1: OVERVIEW & HEALTH */}
      {activeTab === 'overview' && overview && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Metrics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Registered Accounts</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--cyan)', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                {overview.metrics?.totalUsers || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                {overview.metrics?.roleBreakdown?.owners || 0} Owners · {overview.metrics?.roleBreakdown?.developers || 0} Devs · {overview.metrics?.roleBreakdown?.analysts || 0} Analysts
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Executed Scans</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--electric-blue)', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                {overview.metrics?.totalScans || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Empirical security probe records
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Saved Reports</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10B981', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                {overview.metrics?.totalReports || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Verified forensic deliverables
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Audit Records</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#F59E0B', marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                {overview.metrics?.totalAuditLogs || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Immutable event stream
              </div>
            </div>
          </div>

          {/* System Diagnostics & DB Health Card */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                <Database size={20} color="var(--cyan)" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Database Engine Telemetry</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                  <span style={{ color: overview.database?.status === 'HEALTHY' ? '#10B981' : '#EF4444', fontWeight: 600 }}>
                    {overview.database?.status || 'ONLINE'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Engine:</span>
                  <span>{overview.database?.engine || 'SQLite 3 (better-sqlite3)'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Journal Mode:</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{overview.database?.journalMode || 'wal'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Foreign Key Enforcement:</span>
                  <span>{overview.database?.foreignKeysEnabled ? 'Enabled (ON)' : 'Disabled'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Applied Migrations:</span>
                  <span style={{ fontWeight: 600 }}>{overview.database?.totalMigrations || 4} versioned migrations</span>
                </div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                <Server size={20} color="var(--electric-blue)" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Runtime Environment</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Node.js Runtime:</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{overview.diagnostics?.nodeVersion}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Host Platform:</span>
                  <span>{overview.diagnostics?.platform} ({overview.diagnostics?.release})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Process Uptime:</span>
                  <span>{Math.floor((overview.diagnostics?.uptimeSeconds || 0) / 60)} minutes</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Memory (Heap Used):</span>
                  <span>{overview.diagnostics?.memoryUsageMB?.heapUsed} MB</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Environment Mode:</span>
                  <span style={{ fontWeight: 600, textTransform: 'uppercase' }}>{overview.diagnostics?.environment}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER & ROLE MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Platform Registered Accounts</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {isOwner
                  ? 'Role management enabled: Modify permissions according to least-privilege principles.'
                  : 'Developer read-only view: Only Owners can reassign roles.'}
              </p>
            </div>
            <span className="badge badge-info">{usersList.length} Accounts Found</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-dark)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.6rem' }}>Account</th>
                  <th style={{ padding: '0.75rem 0.6rem' }}>Current Role</th>
                  <th style={{ padding: '0.75rem 0.6rem' }}>Activity</th>
                  <th style={{ padding: '0.75rem 0.6rem' }}>Registered</th>
                  <th style={{ padding: '0.75rem 0.6rem', textAlign: 'right' }}>Role Assignment</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => {
                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '0.8rem 0.6rem' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{u.full_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{u.email}</div>
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem' }}>
                        <span className={`badge ${
                          u.role === 'owner' ? 'badge-primary' :
                          u.role === 'developer' ? 'badge-info' : 'badge-neutral'
                        }`} style={{ textTransform: 'uppercase', fontSize: '0.72rem' }}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem', color: 'var(--text-secondary)' }}>
                        {u.scan_count || 0} scans · {u.report_count || 0} reports
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem', textAlign: 'right' }}>
                        {isOwner ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              color: 'var(--text-main)',
                              border: '1px solid var(--border-dark)',
                              borderRadius: '6px',
                              padding: '0.35rem 0.6rem',
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              outline: 'none'
                            }}
                          >
                            <option value="analyst">analyst</option>
                            <option value="lead_analyst">lead_analyst</option>
                            <option value="developer">developer</option>
                            <option value="owner">owner</option>
                          </select>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Read-only</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Cryptographic & Administrative Audit Trail</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
              Immutable sequence of critical operations, authentication events, and role updates.
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-dark)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Timestamp</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Actor</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Action</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Target Telemetry</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Origin IP</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {log.actor_email || log.user_id || 'System'}
                      </span>
                      {log.actor_role && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--cyan)', display: 'block' }}>
                          [{log.actor_role}]
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.78rem',
                        color: log.action.includes('OWNER') || log.action.includes('ROLE') ? '#F59E0B' : 'var(--text-main)'
                      }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', maxWidth: '280px', wordBreak: 'break-word' }}>
                      {log.target || '—'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {log.ip_address || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
