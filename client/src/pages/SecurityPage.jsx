import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, AlertTriangle, FileWarning } from 'lucide-react';

export default function SecurityPage() {
  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2.25rem) clamp(0.9rem, 3vw, 1.5rem)', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div>
        <span className="badge badge-info">Security Governance &amp; Acceptable Use</span>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', marginTop: '0.4rem', marginBottom: '0.4rem', color: 'var(--text-contrast)' }}>
          Ethical Security Pledge, Terms &amp; Acceptable Use
        </h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
          PXTDARVENA rules of engagement, authorized defensive testing boundaries, and responsible disclosure (PXT sec26)
        </p>
      </div>

      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1.35rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        <section>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={18} /> 1. Authorized Defensive Testing Only
          </h2>
          <p>
            PXTDARVENA is designed strictly for authorized defensive security analysis, domain exposure review, phishing and scam inspection, and infrastructure hardening. All network workstations perform non-destructive public HTTP, DNS, and TLS checks. By submitting targets, you confirm that you own or hold explicit authorization to inspect those assets.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.15rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileWarning size={18} /> 2. Prohibited Conduct (Acceptable Use Policy)
          </h2>
          <p>
            You may not use PXTDARVENA to probe private/internal networks, cloud metadata endpoints, or third-party targets without permission, conduct denial-of-service floods, bypass access controls, upload active scripts or malware payloads for exploitation, or misrepresent automated scan indicators as formal penetration testing certification.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.15rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--cyan)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} /> 3. Zero Fabricated Findings &amp; Legal Notice
          </h2>
          <p>
            PXTDARVENA strictly adheres to empirical telemetry. Scan outputs distinguish between verified responses, heuristic indicators, and unconfigured external feeds. Results and terms are provided &ldquo;as is&rdquo; for defensive engineering workflows and require formal legal review prior to public commercial Terms of Service enforcement.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.15rem' }}>
          <h2 style={{ fontSize: '1.15rem', color: '#F59E0B', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} /> 4. Responsible Vulnerability Disclosure
          </h2>
          <p>
            Security researchers discovering a potential weakness in PXTDARVENA are encouraged to disclose findings privately through the <Link to="/contact" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>PXTDARVENA Security Contact (PXT sec26)</Link> page with reproducible steps and zero destructive testing against other accounts.
          </p>
        </section>
      </div>
    </div>
  );
}
