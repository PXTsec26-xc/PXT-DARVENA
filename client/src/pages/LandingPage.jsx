import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, ShieldCheck, Search, Eye, Shield } from 'lucide-react';
import ShieldVisual from '../components/ShieldVisual';
import OfficialCatalogueSection from '../components/OfficialCatalogueSection';

export default function LandingPage() {
  const heroStats = [
    {
      label: 'Security Tools',
      value: '20',
      detail: 'Empirical workstations & utilities'
    },
    {
      label: 'Core Engines',
      value: '4',
      detail: 'Map, Link DNA, Surface & Signal Zero'
    },
    {
      label: 'Probe Isolation',
      value: '100%',
      detail: 'SSRF-guarded live socket checks'
    }
  ];

  const capabilities = [
    'SSRF BOUNDARY GUARD',
    'SHA-256 INTEGRITY',
    'DOCX & PDF REPORTS',
    'EXIF METADATA AUDIT',
    'PHISHING & SCAM RULES',
    'DNS & TLS PROBES'
  ];

  const services = [
    {
      number: '01',
      title: 'Suspicious URL & Link DNA',
      description: 'Inspect redirect trajectories, domain entropy, IP-encoded targets, and homograph lookalike signals safely.',
      route: '/tools/link-dna',
      tags: ['Redirect Trace', 'SSRF Guard', 'Domain Entropy'],
      icon: Eye
    },
    {
      number: '02',
      title: 'Phishing & Scam Detection',
      description: 'Evaluate suspicious URLs, spoofed senders, credential harvesting patterns, and social engineering tactics.',
      route: '/security-tools/phishing-analyzer',
      tags: ['Email Headers', 'Fraud Patterns', 'Rule Engine'],
      icon: Shield
    },
    {
      number: '03',
      title: 'Digital Exposure & OSINT Mapping',
      description: 'Inspect live DNS records, TLS certificate chains, security headers, cookie flags, and tracker footprints.',
      route: '/tools/exposure-map',
      tags: ['Public DNS', 'TLS 1.3', 'HTTP Headers'],
      icon: Search
    },
    {
      number: '04',
      title: 'Image Forensics & Evidence Reports',
      description: 'Inspect EXIF headers, binary metadata, cryptographic file hashes, and export verifiable A-K security reports.',
      route: '/security-tools/image-analyzer',
      tags: ['EXIF Forensics', 'SHA-256 Hash', 'DOCX / PDF Export'],
      icon: FileText
    }
  ];

  return (
    <div style={{ position: 'relative', width: '100%', overflowX: 'clip' }}>
      {/* Subtle Architectural Background Matrix */}
      <div className="cyber-grid-bg" />

      {/* A. CINEMATIC HERO COMPOSITION */}
      <section className="hero-cinema-grid" aria-label="PXTDARVENA Hero">
        {/* LEFT COLUMN: OVERSIZED EDITORIAL HEADLINE + CTAS + COMPACT GLASS STATS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', minWidth: 0 }}>
          <div className="pill-badge">
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#EF4444',
                boxShadow: '0 0 10px #EF4444',
                flexShrink: 0
              }}
            />
            <span>Cybersecurity &amp; Digital Investigation</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <h1
              style={{
                fontSize: 'clamp(2.35rem, 4.7vw, 4.15rem)',
                lineHeight: 1.04,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: 'var(--text-contrast)',
                fontFamily: 'var(--font-display)',
                margin: 0
              }}
            >
              Security<br />
              Intelligence<br />
              <span className="gradient-text-crimson">On Demand</span>
            </h1>

            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                paddingTop: '0.45rem'
              }}
            >
              Evidence-First<br />Telemetry
            </span>
          </div>

          <p
            style={{
              fontSize: '0.96rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.62,
              maxWidth: '490px'
            }}
          >
            From suspicious link inspection to live socket diagnostics and cryptographic reporting, PXTDARVENA helps you investigate real digital exposure with clarity.
          </p>

          <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              to="/tools"
              className="btn-outline-electric"
              style={{ height: '44px', padding: '0 1.35rem', fontSize: '0.88rem' }}
            >
              Explore Security Tools <ArrowRight size={16} />
            </Link>
            <Link
              to="/security-tools"
              className="btn-blue-gradient"
              style={{ height: '44px', padding: '0 1.45rem', fontSize: '0.88rem' }}
            >
              Open Security Hub
            </Link>
          </div>

          {/* 3 Compact Transparent Glass Capability Cards */}
          <div className="hero-stats-row" style={{ marginTop: '0.5rem' }}>
            {heroStats.map((stat) => (
              <div key={stat.label} className="stat-glass-card">
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 500 }}>
                  {stat.label}
                </div>
                <div
                  style={{
                    fontSize: '1.55rem',
                    fontWeight: 600,
                    color: 'var(--text-contrast)',
                    fontFamily: 'var(--font-display)',
                    lineHeight: 1.1
                  }}
                >
                  {stat.value}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.35 }}>
                  {stat.detail}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER VISUAL: GLOWING CRIMSON CYBER-INTELLIGENCE SCULPTURE */}
        <div style={{ minWidth: 0 }}>
          <ShieldVisual />
        </div>

        {/* RIGHT COLUMN: FLOATING GLASS PREVIEW & POLICY PANELS */}
        <div className="hero-right-rail" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
          <div className="xelavo-card" style={{ padding: '1.2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              <span>PXTDARVENA Core</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--cyan)' }}>01 / 04</span>
            </div>
            <div
              className="hero-core-mini"
              style={{
                marginBottom: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(239, 68, 68, 0.16)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--cyan)',
                  flexShrink: 0
                }}
              >
                <ShieldCheck size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-contrast)' }}>Verified Probes Only</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Non-fabricated telemetry</div>
              </div>
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)' }}>
              A-K Export
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Tamper-evident Markdown, HTML, JSON &amp; DOCX reports
            </div>
          </div>

          <div className="xelavo-card" style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)' }}>
                Real Verification
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.45 }}>
                Honest separation of empirical socket findings, heuristics, and unavailable external feeds.
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {['DNS', 'TLS 1.3', 'Headers', 'EXIF', 'Link DNA'].map((tag) => (
                <span key={tag} className="badge badge-info" style={{ fontSize: '0.66rem', textTransform: 'none' }}>
                  {tag}
                </span>
              ))}
            </div>

            <Link
              to="/reports"
              className="btn-blue-gradient"
              style={{ width: '100%', height: '38px', fontSize: '0.82rem' }}
            >
              View Security Reports
            </Link>
          </div>
        </div>
      </section>

      {/* B. EDITORIAL INTRODUCTION STATEMENT */}
      <section className="editorial-split" aria-label="Platform Philosophy">
        <div>
          <div className="pill-badge">
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
            <span>About PXTDARVENA</span>
          </div>
        </div>

        <h2
          style={{
            fontSize: 'clamp(1.6rem, 3vw, 2.55rem)',
            fontWeight: 500,
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
            color: 'var(--text-contrast)',
            fontFamily: 'var(--font-display)',
            maxWidth: '820px'
          }}
        >
          We engineer <span className="editorial-highlight">transparent security tools</span> with{' '}
          evidence at the core, helping defenders{' '}
          <span className="editorial-highlight">investigate digital exposure</span> cleanly.
        </h2>
      </section>

      {/* C. ASYMMETRIC PROJECT INFORMATION BENTO GRID */}
      <section className="bento-asymmetric" aria-label="Project Architecture & Identity">
        {/* Left Feature Glass Card */}
        <div className="bento-glass" style={{ padding: 'clamp(1.35rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.25rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center', textAlign: 'center' }}>
            <div className="pill-badge">
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
              <span>Project Identity · PXT sec26</span>
            </div>
            <h3 style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)', fontWeight: 600, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', margin: 0 }}>
              Global Security Intelligence · <span className="editorial-highlight">Provided by Elliot PXT</span>
            </h3>
            <Link to="/about" className="btn-outline-electric" style={{ padding: '0.45rem 1.2rem', fontSize: '0.82rem', marginTop: '0.25rem' }}>
              Platform Story
            </Link>
          </div>

          <div
            className="runtime-feature-box"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', letterSpacing: '0.08em', fontWeight: 600 }}>
                PXTDARVENA CORE RUNTIME
              </span>
              <span className="badge badge-safe">Zero-Trust Probes</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
              Native Node.js DNS resolution, TLS socket inspection, redirect tracing, privacy scanning, and client-side EXIF &amp; phishing analysis working together in one workspace.
            </p>
          </div>
        </div>

        {/* Right Stacked Bento Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="bento-glass" style={{ padding: 'clamp(1.35rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, maxWidth: '340px', margin: 0 }}>
              Unified analytical tools spanning Web Security, Network TLS, OSINT Exposure, Privacy, File Hashing, and Reporting.
            </p>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                VERIFIED WORKSTATIONS
              </span>
              <span style={{ fontSize: 'clamp(2.5rem, 4.5vw, 3.6rem)', fontWeight: 600, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', lineHeight: 1 }}>
                20
              </span>
            </div>
          </div>

          <div className="bento-glass" style={{ padding: 'clamp(1.35rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ fontSize: '1.5rem', color: 'var(--cyan)', lineHeight: 1, fontFamily: 'Georgia, serif' }}>&ldquo;</div>
            <p style={{ fontSize: '0.94rem', color: 'var(--text-main)', lineHeight: 1.55, margin: 0 }}>
              Good security intelligence makes the evidence clear — separating verified findings, potential risks, and unavailable probes honestly.
            </p>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              PXTDARVENA Evidence-First Standard · PXT sec26 · Provided by Elliot PXT
            </div>
          </div>
        </div>
      </section>

      {/* D. MINIMAL CAPABILITY STRIP */}
      <div
        style={{
          maxWidth: '1380px',
          margin: '0 auto clamp(2.5rem, 4vw, 3.75rem)',
          padding: '1rem clamp(1rem, 4vw, 2.5rem)',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', maxWidth: '170px', lineHeight: 1.35 }}>
          Built for verified defensive workflows
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(1rem, 2.5vw, 2.25rem)', alignItems: 'center' }}>
          {capabilities.map((cap) => (
            <span
              key={cap}
              style={{
                fontSize: '0.76rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-secondary)',
                letterSpacing: '0.08em',
                fontWeight: 600
              }}
            >
              {cap}
            </span>
          ))}
        </div>
      </div>

      {/* E. END-TO-END SECURITY SERVICES SHOWCASE CONTAINER */}
      <section className="services-container-shell" aria-label="Security Services">
        <div className="glass-panel services-showcase-shell">
          <div className="services-bento-grid">
            {/* Left Heading Block */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="pill-badge">
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
                <span>Services</span>
              </div>

              <h2
                style={{
                  fontSize: 'clamp(1.9rem, 3.6vw, 3rem)',
                  fontWeight: 600,
                  lineHeight: 1.08,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-contrast)',
                  fontFamily: 'var(--font-display)',
                  margin: 0
                }}
              >
                End-to-End<br />
                Security Services
              </h2>

              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '380px' }}>
                Investigate domains, links, phishing messages, images, and exposure artifacts using verified defensive tools in one coherent workflow.
              </p>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                <Link to="/security-tools" className="btn-blue-gradient" style={{ padding: '0.65rem 1.4rem', fontSize: '0.86rem' }}>
                  Explore All Services <ArrowRight size={15} />
                </Link>
                <Link to="/investigation" className="btn-outline-electric" style={{ padding: '0.65rem 1.35rem', fontSize: '0.86rem' }}>
                  Intelligence Center
                </Link>
              </div>
            </div>

            {/* Right Stack of Transparent Service Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {services.map((svc) => {
                const IconComp = svc.icon;
                return (
                  <Link
                    key={svc.number}
                    to={svc.route}
                    className="xelavo-card"
                    style={{
                      padding: '1.35rem 1.5rem',
                      textDecoration: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.8rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            backgroundColor: 'rgba(239, 68, 68, 0.14)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--cyan)',
                            flexShrink: 0
                          }}
                        >
                          <IconComp size={18} />
                        </div>
                        <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-contrast)', margin: 0, fontFamily: 'var(--font-display)' }}>
                          {svc.title}
                        </h3>
                      </div>
                      <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        ({svc.number})
                      </span>
                    </div>

                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                      {svc.description}
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {svc.tags.map((tag) => (
                        <span key={tag} className="pill-badge" style={{ fontSize: '0.72rem', padding: '0.24rem 0.7rem' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* F. OFFICIAL SERVICES & CAPABILITIES + DOWNLOADABLE 2027 CATALOGUE */}
      <OfficialCatalogueSection />
    </div>
  );
}
