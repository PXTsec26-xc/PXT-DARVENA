import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  ShieldCheck,
  Code2,
  Search,
  AlertTriangle,
  ArrowRight,
  Layers,
  Ban
} from 'lucide-react';
import catalogue from '../data/serviceCatalogue.json';

function typeBadgeStyle(type) {
  switch (type) {
    case 'Technical Assessment':
      return {
        backgroundColor: 'rgba(239, 68, 68, 0.14)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        color: '#FCA5A5'
      };
    case 'Configuration Assistance':
      return {
        backgroundColor: 'rgba(6, 182, 212, 0.14)',
        border: '1px solid rgba(6, 182, 212, 0.38)',
        color: 'var(--cyan)'
      };
    case 'Public-Info Research':
      return {
        backgroundColor: 'rgba(245, 158, 11, 0.14)',
        border: '1px solid rgba(245, 158, 11, 0.36)',
        color: '#FCD34D'
      };
    case 'Documentation & Guidance':
      return {
        backgroundColor: 'rgba(148, 163, 184, 0.14)',
        border: '1px solid rgba(148, 163, 184, 0.35)',
        color: 'var(--text-contrast)'
      };
    default:
      return {
        backgroundColor: 'rgba(34, 197, 94, 0.12)',
        border: '1px solid rgba(34, 197, 94, 0.32)',
        color: '#86EFAC'
      };
  }
}

export default function OfficialCatalogueSection() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [governanceTab, setGovernanceTab] = useState('conditions');

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return catalogue.categories
      .filter((cat) => selectedCategory === 'all' || String(cat.categoryNumber) === String(selectedCategory))
      .map((cat) => ({
        ...cat,
        services: cat.services.filter((svc) => {
          if (!normalizedQuery) return true;
          return (
            String(svc.number) === normalizedQuery ||
            svc.name.toLowerCase().includes(normalizedQuery) ||
            svc.type.toLowerCase().includes(normalizedQuery) ||
            svc.description.toLowerCase().includes(normalizedQuery)
          );
        })
      }))
      .filter((cat) => cat.services.length > 0);
  }, [selectedCategory, normalizedQuery]);

  const totalMatchingServices = useMemo(
    () => filteredCategories.reduce((sum, c) => sum + c.services.length, 0),
    [filteredCategories]
  );

  return (
    <section
      id="official-services-catalogue"
      className="services-container-shell"
      aria-label="Official Services and Capabilities"
      style={{ marginTop: 'clamp(1.5rem, 3vw, 2.5rem)' }}
    >
      <div className="glass-panel services-showcase-shell" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* HEADER + PROMINENT OFFICIAL PDF DOWNLOAD CARD */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
            gap: '1.5rem',
            alignItems: 'stretch'
          }}
        >
          {/* Left Intro & Identity Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div className="pill-badge">
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#EF4444', flexShrink: 0 }} />
                <span>{catalogue.meta.founder} · Project: {catalogue.meta.project}</span>
              </div>

              <h2
                style={{
                  fontSize: 'clamp(1.75rem, 3.2vw, 2.65rem)',
                  fontWeight: 600,
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-contrast)',
                  fontFamily: 'var(--font-display)',
                  margin: 0
                }}
              >
                OFFICIAL SERVICES &amp; <span className="gradient-text-crimson">CAPABILITIES</span>
              </h2>

              <p style={{ fontSize: '0.94rem', color: 'var(--text-secondary)', lineHeight: 1.62, margin: 0 }}>
                Discover the cybersecurity, digital protection, website development and awareness services offered by PXTDARVENA.
              </p>

              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.55, margin: 0 }}>
                {catalogue.overview.summary} <strong style={{ color: 'var(--text-contrast)' }}>{catalogue.meta.protectionTagline}</strong> {catalogue.meta.mission}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.25rem' }}>
              <span className="badge badge-info">8 Categories</span>
              <span className="badge badge-safe">118 Services</span>
              <span className="badge badge-info">5 INR Packages</span>
              <span className="badge badge-info">Authorised Scope Only</span>
            </div>
          </div>

          {/* Right Prominent Official PDF Download Card */}
          <div
            className="xelavo-card"
            style={{
              padding: 'clamp(1.25rem, 2.6vw, 1.75rem)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.1rem',
              borderColor: 'rgba(6, 182, 212, 0.32)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.95rem' }}>
              <picture style={{ display: 'inline-flex', width: '54px', height: '54px', flexShrink: 0 }}>
                <source srcSet="/pxtdarvena-logo-256.webp" type="image/webp" />
                <img
                  src="/pxtdarvena-logo-192.png"
                  alt="PXTDARVENA Official Emblem"
                  width={54}
                  height={54}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'contain', display: 'block' }}
                />
              </picture>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', letterSpacing: '0.08em', marginBottom: '0.3rem' }}>
                  EDITION {catalogue.meta.edition} · OFFICIAL PDF DOCUMENT
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', lineHeight: 1.28, margin: 0 }}>
                  PXTDARVENA OFFICIAL CYBERSECURITY SERVICE CATALOGUE 2027
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
              Explore our services, introductory pricing, professional service conditions and digital protection capabilities.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <a
                href={catalogue.meta.pdfPublicPath}
                download={catalogue.meta.pdfFilename}
                className="btn-blue-gradient"
                style={{ padding: '0.68rem 1.25rem', fontSize: '0.86rem', flex: '1 1 160px' }}
              >
                <Download size={16} /> Download Official PDF
              </a>
              <a
                href={catalogue.meta.pdfPublicPath}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-electric"
                style={{ padding: '0.68rem 1.25rem', fontSize: '0.86rem', flex: '1 1 160px' }}
              >
                <ExternalLink size={16} /> View Catalogue Online
              </a>
            </div>
          </div>
        </div>

        {/* ORGANISATION & FOUNDER PROFILE + WEBSITE DEVELOPMENT SERVICES */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '1.25rem'
          }}
        >
          {/* Founder & Independent Initiative */}
          <div className="bento-glass" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.65rem)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--cyan)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
              <ShieldCheck size={16} /> FOUNDER &amp; OPERATOR PROFILE
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-contrast)', margin: 0, fontFamily: 'var(--font-display)' }}>
                {catalogue.founderProfile.name}
              </h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--cyan)', marginTop: '0.2rem' }}>
                {catalogue.founderProfile.title} · {catalogue.founderProfile.roleDescription}
              </div>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
              {catalogue.founderProfile.goalStatement}
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.32rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {catalogue.founderProfile.areasOfWork.map((area) => (
                <li key={area}>{area}</li>
              ))}
            </ul>
          </div>

          {/* Website Development Services */}
          <div className="bento-glass" style={{ padding: 'clamp(1.25rem, 2.5vw, 1.65rem)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--cyan)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
              <Code2 size={16} /> WEBSITE DEVELOPMENT SERVICES
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-contrast)', margin: 0, fontFamily: 'var(--font-display)' }}>
              Web Engineering &amp; Foundational Security Setup
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              {catalogue.websiteDevelopment.summary}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {catalogue.websiteDevelopment.capabilities.map((cap) => (
                <span
                  key={cap.title}
                  className="pill-badge"
                  title={cap.detail}
                  style={{ fontSize: '0.74rem', padding: '0.28rem 0.72rem' }}
                >
                  {cap.title}
                </span>
              ))}
            </div>
            <div
              style={{
                marginTop: 'auto',
                padding: '0.72rem 0.9rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.28)',
                fontSize: '0.8rem',
                color: 'var(--text-main)',
                lineHeight: 1.45
              }}
            >
              {catalogue.websiteDevelopment.scopeNotice}
            </div>
          </div>
        </div>

        {/* COMPLETE 118-SERVICE CATALOGUE (ALL 8 CATEGORIES, #1–#118) */}
        <div className="bento-glass" style={{ padding: 'clamp(1.2rem, 2.5vw, 1.75rem)', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', marginBottom: '0.25rem' }}>
                COMPLETE SERVICE DIRECTORY · #1 TO #118
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', margin: 0 }}>
                All 118 Official Cybersecurity &amp; Digital Safety Services
              </h3>
            </div>

            <div style={{ position: 'relative', width: 'min(100%, 300px)' }}>
              <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="search"
                aria-label="Search 118 services"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search service or #..."
                style={{
                  width: '100%',
                  padding: '0.52rem 0.9rem 0.52rem 2.3rem',
                  borderRadius: '999px',
                  border: '1px solid var(--border-dark)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-contrast)',
                  fontSize: '0.84rem',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* 8 Category Filter Tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }} role="tablist" aria-label="Service Categories">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={selectedCategory === 'all' ? 'btn-blue-gradient' : 'btn-outline-electric'}
              style={{ padding: '0.38rem 0.85rem', fontSize: '0.77rem' }}
            >
              All Categories (118)
            </button>
            {catalogue.categories.map((cat) => {
              const active = String(selectedCategory) === String(cat.categoryNumber);
              return (
                <button
                  key={cat.categoryNumber}
                  type="button"
                  onClick={() => setSelectedCategory(String(cat.categoryNumber))}
                  className={active ? 'btn-blue-gradient' : 'btn-outline-electric'}
                  style={{ padding: '0.38rem 0.82rem', fontSize: '0.77rem' }}
                >
                  {cat.categoryNumber}. {cat.shortLabel} ({cat.services.length})
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Showing <strong style={{ color: 'var(--text-contrast)' }}>{totalMatchingServices}</strong> of 118 services across {filteredCategories.length} categories. Guidance and education services are distinct from device/account reviews and do not guarantee malware detection or forensic certification.
          </div>

          {/* Scrollable 118-Service Catalogue Container */}
          <div
            style={{
              maxHeight: '540px',
              overflowY: 'auto',
              paddingRight: '0.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem'
            }}
          >
            {filteredCategories.map((cat) => (
              <div key={cat.categoryNumber} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    padding: '0.55rem 0.85rem',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.25)'
                  }}
                >
                  <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)' }}>
                    {cat.categoryNumber}. {cat.name}
                  </span>
                  <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)' }}>
                    {cat.services.length} services
                  </span>
                </div>

                {cat.categoryNote && (
                  <div style={{ fontSize: '0.8rem', color: '#FCA5A5', paddingLeft: '0.35rem' }}>
                    Policy Notice: {cat.categoryNote}
                  </div>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
                    gap: '0.65rem'
                  }}
                >
                  {cat.services.map((svc) => {
                    const priceMap = catalogue.servicePriceByNumber || {};
                    const exactPrice = priceMap[String(svc.number)];
                    const enquiryUrl = `/contact?service=${svc.number}&name=${encodeURIComponent(svc.name)}&category=${encodeURIComponent(cat.name)}`;
                    return (
                      <div
                        key={svc.number}
                        style={{
                          padding: '0.88rem 0.95rem',
                          borderRadius: '14px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'rgba(255, 255, 255, 0.025)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.45rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.73rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', fontWeight: 700 }}>
                            #{svc.number} · {cat.shortLabel}
                          </span>
                          <span
                            style={{
                              ...typeBadgeStyle(svc.type),
                              fontSize: '0.66rem',
                              fontWeight: 600,
                              padding: '0.16rem 0.5rem',
                              borderRadius: '999px'
                            }}
                          >
                            {svc.type}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.89rem', fontWeight: 600, color: 'var(--text-contrast)', lineHeight: 1.3 }}>
                          {svc.name}
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0, flexGrow: 1 }}>
                          {svc.description}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.2rem', paddingTop: '0.42rem', borderTop: '1px solid var(--border-subtle)' }}>
                          <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: exactPrice ? 'var(--cyan)' : 'var(--text-muted)', fontWeight: exactPrice ? 700 : 500 }}>
                            {exactPrice ? `Intro Price: ${exactPrice}` : 'Scope Confirmed'}
                          </span>
                          <Link
                            to={enquiryUrl}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#FCA5A5',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            Enquire <ArrowRight size={12} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* INTRODUCTORY PRICING (INR) + COMBINED PACKAGES */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '1.25rem',
            alignItems: 'start'
          }}
        >
          {/* Introductory Price List */}
          <div className="bento-glass" style={{ padding: 'clamp(1.2rem, 2.5vw, 1.6rem)', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)' }}>
                INTRODUCTORY SERVICE PRICE LIST ({catalogue.pricing.currency})
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-contrast)', margin: '0.2rem 0 0', fontFamily: 'var(--font-display)' }}>
                Transparent Introductory Pricing
              </h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45, margin: 0 }}>
              {catalogue.pricing.notice}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {catalogue.pricing.groups.map((grp) => (
                <div key={grp.category} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.6rem' }}>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)', fontWeight: 700, marginBottom: '0.35rem' }}>
                    {grp.category}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.26rem' }}>
                    {grp.items.map((item) => (
                      <div key={item.service} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.82rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{item.service}</span>
                        <span style={{ color: 'var(--text-contrast)', fontWeight: 700, fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>{item.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Combined Service Packages */}
          <div className="bento-glass" style={{ padding: 'clamp(1.2rem, 2.5vw, 1.6rem)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--cyan)' }}>
                BUNDLED SERVICE OPTIONS
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-contrast)', margin: '0.2rem 0 0', fontFamily: 'var(--font-display)' }}>
                Combined Service Packages (01–05)
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {catalogue.packages.map((pkg) => (
                <div
                  key={pkg.code}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '14px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'rgba(255, 255, 255, 0.025)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-contrast)' }}>
                      {pkg.code} — {pkg.name}
                    </span>
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--cyan)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                      {pkg.price}
                    </span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
                    {pkg.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SERVICE REQUEST PROCESS, CONDITIONS, LIMITATIONS & DISCLAIMER */}
        <div className="bento-glass" style={{ padding: 'clamp(1.2rem, 2.5vw, 1.65rem)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Layers size={17} color="var(--cyan)" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-contrast)', margin: 0, fontFamily: 'var(--font-display)' }}>
                Governance, Process, Service Conditions &amp; Disclaimer
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {[
                { id: 'conditions', label: 'Conditions (10)' },
                { id: 'process', label: 'Request Process (8)' },
                { id: 'deliverables', label: 'Deliverables (10)' },
                { id: 'excluded', label: 'Not Offered (12)' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGovernanceTab(t.id)}
                  className={governanceTab === t.id ? 'btn-blue-gradient' : 'btn-outline-electric'}
                  style={{ padding: '0.35rem 0.8rem', fontSize: '0.76rem' }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {governanceTab === 'conditions' && (
            <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '0.45rem 1.5rem', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              {catalogue.conditions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}

          {governanceTab === 'process' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.6rem' }}>
                {catalogue.requestProcess.steps.map((s, idx) => (
                  <div key={s} style={{ padding: '0.65rem 0.8rem', borderRadius: '12px', border: '1px solid var(--border-subtle)', backgroundColor: 'rgba(255,255,255,0.025)', fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                    <span style={{ color: 'var(--cyan)', fontFamily: 'var(--font-mono)', fontWeight: 700, marginRight: '0.4rem' }}>{idx + 1}.</span>
                    {s}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#FCD34D' }}>{catalogue.requestProcess.notice}</div>
            </div>
          )}

          {governanceTab === 'deliverables' && (
            <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.45rem 1.5rem', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              {catalogue.deliverables.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}

          {governanceTab === 'excluded' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.45rem 1.5rem', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                {catalogue.notOffered.items.map((item) => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Ban size={13} color="#EF4444" style={{ flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{catalogue.notOffered.note}</div>
            </div>
          )}

          {/* Official Organisational Disclaimer + Request CTA */}
          <div
            style={{
              marginTop: '0.35rem',
              padding: '0.95rem 1.1rem',
              borderRadius: '14px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.28)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div style={{ flex: '1 1 420px', display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <AlertTriangle size={18} color="#FCA5A5" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
              <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--text-contrast)' }}>Official Organisational Disclaimer: </strong>
                {catalogue.disclaimer.join(' ')}
              </div>
            </div>
            <Link to="/contact" className="btn-blue-gradient" style={{ padding: '0.65rem 1.25rem', fontSize: '0.84rem', flexShrink: 0 }}>
              Request Assistance <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
