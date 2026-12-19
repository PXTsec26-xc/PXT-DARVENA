import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Shield, Eye, Lock, Globe, Terminal, FileText, ArrowRight, ShieldCheck, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';

export default function SecurityToolsHubPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const navigate = useNavigate();

  const toolsList = [
    {
      id: 'phishing-analyzer',
      name: 'Phishing Analyzer',
      category: 'Phishing & Email',
      badge: 'Real-time Rule Engine',
      difficulty: 'Intermediate',
      description: 'Analyze suspicious URLs, email subjects, senders, and messages for phishing indicators, lookalike domain spoofing, and credential harvesting patterns.',
      route: '/security-tools/phishing-analyzer',
      icon: Eye,
      color: '#EF4444'
    },
    {
      id: 'scam-analyzer',
      name: 'Scam Protection Analyzer',
      category: 'Scams & Messages',
      badge: 'Pattern Recognition',
      difficulty: 'Intermediate',
      description: 'Detect financial scams, fake job offers, impersonation tactics, advance payment demands, and emotional manipulation patterns in text & chat messages.',
      route: '/security-tools/scam-analyzer',
      icon: ShieldAlert,
      color: '#FF5A52'
    },
    {
      id: 'image-analyzer',
      name: 'Image Scam & Manipulation Analyzer',
      category: 'Media & Files',
      badge: 'Metadata & Artifacts',
      difficulty: 'Advanced',
      description: 'Inspect uploaded images (JPG, PNG, WEBP) for EXIF metadata headers, compression artifacts, aspect anomalies, and potential visual manipulation indicators.',
      route: '/security-tools/image-analyzer',
      icon: FileText,
      color: '#8B5CF6'
    },
    {
      id: 'header-inspector',
      name: 'Security Header Inspector',
      category: 'Web Security',
      badge: 'HTTP Audit',
      difficulty: 'Beginner',
      description: 'Inspect live HTTP response headers (CSP, HSTS, X-Frame-Options, Referrer-Policy) and check for web server banner disclosures.',
      route: '/tools/header-inspector',
      icon: Lock,
      color: '#10B981'
    },
    {
      id: 'tls-inspector',
      name: 'TLS & Certificate Inspector',
      category: 'Web Security',
      badge: 'Network Protocol',
      difficulty: 'Intermediate',
      description: 'Inspect HTTPS certificate validity, issuer trust chain, Subject Alternative Names (SANs), cipher strength, and expiration timelines.',
      route: '/tools/tls-inspector',
      icon: ShieldCheck,
      color: '#F59E0B'
    },
    {
      id: 'domain-intelligence',
      name: 'Domain & DNS Intelligence',
      category: 'OSINT & DNS',
      badge: 'Public OSINT',
      difficulty: 'Intermediate',
      description: 'Query public DNS records (A, AAAA, MX, TXT, DMARC, NS, SOA) and discover public subdomains for threat assessment.',
      route: '/tools/domain-intelligence',
      icon: Globe,
      color: '#EF4444'
    }
  ];

  const categories = ['All', 'Phishing & Email', 'Scams & Messages', 'Media & Files', 'Web Security', 'OSINT & DNS'];

  const filteredTools = toolsList.filter(tool => {
    const matchesCategory = selectedCategory === 'All' || tool.category === selectedCategory;
    const matchesSearch = tool.name.toLowerCase().includes(searchQuery.toLowerCase()) || tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2.75rem) clamp(0.9rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '2.25rem' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', width: 'fit-content' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--cyan)', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            PXTDARVENA SECURITY ARCHITECTURE
          </span>
        </div>
        <h1 style={{ fontSize: 'clamp(1.65rem, 3.2vw, 2.4rem)', color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
          Security Analysis Tools Hub
        </h1>
        <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '720px', lineHeight: 1.6 }}>
          Practical, transparent security tools designed for threat awareness, phishing detection, scam analysis, and digital exposure evaluation.
        </p>
      </div>

      {/* Search & Category Filter Row */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="xelavo-card" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <Search size={22} color="var(--cyan)" />
          <input
            type="text"
            placeholder="Search tools by capability, keyword, or indicator (e.g. phishing, scam, metadata, headers)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-main)',
              fontSize: '0.95rem',
              width: '100%',
              outline: 'none',
              fontFamily: 'var(--font-sans)'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                backgroundColor: selectedCategory === cat ? 'rgba(239, 68, 68, 0.2)' : 'var(--bg-secondary)',
                border: selectedCategory === cat ? '1px solid var(--cyan)' : '1px solid var(--border-dark)',
                color: selectedCategory === cat ? 'var(--cyan)' : 'var(--text-secondary)',
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tools Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: '1.5rem' }}>
        {filteredTools.map((tool) => {
          const IconComp = tool.icon;
          return (
            <div
              key={tool.id}
              className="xelavo-card"
              onClick={() => navigate(tool.route)}
              style={{
                padding: '1.5rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: `1px solid ${tool.color}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: tool.color,
                    boxShadow: `0 0 15px ${tool.color}33`
                  }}>
                    <IconComp size={26} />
                  </div>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: tool.color,
                    backgroundColor: `${tool.color}1A`,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    border: `1px solid ${tool.color}40`
                  }}>
                    {tool.badge}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-contrast)', margin: '0 0 0.3rem 0', fontWeight: 700 }}>
                    {tool.name}
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Category: {tool.category}
                  </span>
                </div>

                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                  {tool.description}
                </p>
              </div>

              <div style={{
                paddingTop: '0.85rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Level: <strong style={{ color: 'var(--text-contrast)' }}>{tool.difficulty}</strong>
                </span>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  Launch Analysis <ArrowRight size={16} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
