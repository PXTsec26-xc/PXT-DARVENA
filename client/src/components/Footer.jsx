import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer
      style={{
        backgroundColor: 'var(--footer-bg)',
        borderTop: '1px solid var(--border-subtle)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        padding: 'clamp(2rem, 4vw, 3.25rem) clamp(1rem, 4vw, 2.5rem) 2rem',
        color: 'var(--text-secondary)',
        fontSize: '0.84rem',
        transition: 'background-color 0.25s ease, border-color 0.25s ease'
      }}
    >
      <div style={{ maxWidth: '1380px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem' }}>
        <div style={{ maxWidth: '340px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <picture style={{ display: 'inline-flex', width: '34px', height: '34px', flexShrink: 0 }}>
              <source srcSet="/pxtdarvena-logo-256.webp" type="image/webp" />
              <img
                src="/pxtdarvena-logo-192.png"
                alt="PXTDARVENA Official Emblem"
                width={34}
                height={34}
                loading="lazy"
                decoding="async"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  objectFit: 'contain',
                  display: 'block',
                  filter: 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.35))'
                }}
              />
            </picture>
            <span
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                color: 'var(--text-contrast)',
                fontFamily: 'var(--font-display)',
                letterSpacing: '0.1em'
              }}
            >
              PXTDARVENA
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Global Security Intelligence &amp; Technology Platform built for evidence-first online safety.
          </p>
          <p style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--cyan)' }}>
            Security Dispatch:{' '}
            <Link to="/contact" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>
              PXT sec26 · Contact &amp; Disclosures
            </Link>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 'clamp(2rem, 5vw, 4rem)', flexWrap: 'wrap' }}>
          <div>
            <h4 style={{ color: 'var(--text-contrast)', marginBottom: '0.75rem', fontSize: '0.88rem', fontWeight: 600 }}>Platform</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem', padding: 0 }}>
              <li><Link to="/security-tools" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Security Services</Link></li>
              <li><Link to="/investigation" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Intelligence Center</Link></li>
              <li><Link to="/reports" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Security Reports</Link></li>
              <li><Link to="/learn" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Documentation</Link></li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: 'var(--text-contrast)', marginBottom: '0.75rem', fontSize: '0.88rem', fontWeight: 600 }}>Governance</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem', padding: 0 }}>
              <li><Link to="/about" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>About PXTDARVENA</Link></li>
              <li><Link to="/contact" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Contact</Link></li>
              <li><Link to="/security" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Security &amp; Terms</Link></li>
              <li><Link to="/privacy" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: '1380px',
          margin: '2rem auto 0',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          color: 'var(--text-muted)',
          fontSize: '0.78rem'
        }}
      >
        <span>&copy; {new Date().getFullYear()} PXTDARVENA — PXT sec26. Provided by Elliot PXT.</span>
        <span>Global Security Intelligence &amp; Technology Platform.</span>
      </div>
    </footer>
  );
}
