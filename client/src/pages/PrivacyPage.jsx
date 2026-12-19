import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Database, Globe, Cookie, FileText, Mail } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2.25rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div>
        <span className="badge badge-info">Transparency &amp; Data Governance</span>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', marginTop: '0.4rem', marginBottom: '0.4rem', color: 'var(--text-contrast)' }}>
          Privacy, Cookies &amp; Data Processing Policy
        </h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
          How PXTDARVENA handles submitted targets, files, analyst credentials, local browser storage, and third-party feeds
        </p>
      </div>

      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        <section>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={18} /> 1. Account &amp; Investigation Data Storage
          </h2>
          <p>
            When you register or sign in, PXTDARVENA stores your account email, display name, role, salted <code>bcryptjs</code> password hash (never plaintext), saved reports, user preferences, and executed backend scan records in our transactional database isolated by your <code>user_id</code>. Authentication and scan events also record source IP addresses in the security <code>audit_logs</code> table for abuse and forensic traceability.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} /> 2. Client-Only &amp; Privacy-Preserving Checks
          </h2>
          <p>
            Passwords evaluated in the Password Analyzer are analyzed strictly in browser memory using Shannon entropy and character-diversity rules. Phishing Analyzer, Scam Protection Analyzer, and Image Scam &amp; Manipulation preview checks execute heuristically in your browser without transmitting sensitive content to generative AI models. Uploaded files for server-side File Hash or Metadata inspection are processed in volatile memory buffers (15 MB cap) and are not permanently written to disk storage.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Globe size={18} /> 3. Third-Party Services &amp; External Lookup Disclosures
          </h2>
          <p>
            Initiating network workstations dispatches standard HTTP, TLS, or DNS queries to the public domain or IP you submit (subject to strict SSRF IP/hostname blocks). When optional external threat intelligence credentials (VirusTotal, Shodan, AbuseIPDB, HaveIBeenPwned) are configured on the server, SHA-256 digests, hosts, or checked emails may be queried against those APIs.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Cookie size={18} /> 4. Cookies &amp; Browser Local Storage
          </h2>
          <p>
            PXTDARVENA does not place advertising or third-party tracking cookies. Browser <code>localStorage</code> stores only your signed session bearer token (<code>pxtdarvena_token</code>) when authenticated and your selected visual theme preference (<code>pxtdarvena_theme</code>).
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} /> 5. Legal Disclaimer, Terms &amp; Regulatory Review Scope
          </h2>
          <p>
            PXTDARVENA provides defensive indicators, empirical telemetry, and heuristic defensive analysis strictly for informational and authorized security evaluation purposes without warranty of completeness. Publishing this operational disclosure does not constitute legal certification under GDPR, India DPDP Act, CCPA, or other statutory regimes; <strong>formal legal review by qualified counsel is required</strong> before commercial or jurisdiction-specific regulated deployment.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Mail size={18} /> 6. Privacy Inquiries &amp; Deletion Requests
          </h2>
          <p>
            To request account information, correction, or removal of stored investigation records, submit a privacy inquiry through the <Link to="/contact" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>PXTDARVENA Contact &amp; Disclosures (PXT sec26)</Link> page.
          </p>
        </section>
      </div>
    </div>
  );
}
