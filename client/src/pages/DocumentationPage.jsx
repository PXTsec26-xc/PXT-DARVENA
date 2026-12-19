import React from 'react';
import { BookOpen, Shield, Code, Terminal, Layers } from 'lucide-react';

export default function DocumentationPage() {
  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <span className="badge badge-info">Platform Architecture &amp; Reference</span>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2rem)', marginTop: '0.4rem', color: 'var(--text-contrast)' }}>PXTDARVENA Documentation</h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Technical guide, empirical methodology, integrations, and defensive architecture (PXT sec26)</p>
      </div>

      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <section>
          <h2 style={{ fontSize: '1.3rem', color: 'var(--cyan)', marginBottom: '0.5rem' }}>1. Platform Overview</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            PXTDARVENA is a cybersecurity and ethical threat intelligence platform designed for defensive security analysts, developers, and security auditors. It provides empirical network telemetry, local heuristic analyzers, and structured A–K reports without fabricated vulnerability claims.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
          <h2 style={{ fontSize: '1.3rem', color: 'var(--electric-blue)', marginBottom: '0.5rem' }}>2. Ethical Hacking &amp; Authorization Controls</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            All target-specific security assessments require explicit user authorization confirmation. PXTDARVENA performs defensive, non-destructive public DNS, TLS, HTTP response header, and link structure inspections subject to strict SSRF boundaries.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
          <h2 style={{ fontSize: '1.3rem', color: '#8B5CF6', marginBottom: '0.5rem' }}>3. Flagship Methodologies</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <li><strong style={{ color: 'var(--text-contrast)' }}>PXTDARVENA Exposure Map:</strong> Renders target domains and subdomains as node-link constellation graphs.</li>
            <li><strong style={{ color: 'var(--text-contrast)' }}>PXTDARVENA Link DNA:</strong> Deconstructs URLs across identity, path, redirect, trust, and risk signals.</li>
            <li><strong style={{ color: 'var(--text-contrast)' }}>PXTDARVENA Shadow Surface:</strong> Compares expected organizational exposure vs publicly observable attack surface across 5 structural layers.</li>
            <li><strong style={{ color: 'var(--text-contrast)' }}>PXTDARVENA Signal Zero:</strong> Cross-correlates multi-scanner findings into an early-warning signal timeline.</li>
          </ul>
        </section>

        <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
          <h2 style={{ fontSize: '1.3rem', color: '#F59E0B', marginBottom: '0.5rem' }}>4. Technical Roadmap</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Planned roadmap enhancements include scheduled domain posture monitoring, automated TLS expiration alerts, and expanded threat intelligence feed connectors.
          </p>
        </section>
      </div>
    </div>
  );
}
