import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Search, FileText, Briefcase, UserCheck, ArrowRight } from 'lucide-react';

export default function FeatureCard({ iconType, title, description, linkUrl }) {
  const renderIcon = () => {
    switch (iconType) {
      case 'digital-protection':
        return (
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={30} color="var(--electric-blue)" />
            <UserCheck size={15} color="var(--cyan)" style={{ position: 'absolute' }} />
          </div>
        );
      case 'investigation':
        return <Search size={28} color="var(--electric-blue)" />;
      case 'reports':
        return <FileText size={28} color="var(--electric-blue)" />;
      case 'security-toolkit':
        return <Briefcase size={28} color="#10B981" />;
      default:
        return <Shield size={28} color="var(--electric-blue)" />;
    }
  };

  return (
    <div
      className="xelavo-card"
      style={{
        minHeight: '220px',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative'
      }}
    >
      <div
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid var(--border-dark)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '0.75rem'
        }}
      >
        {renderIcon()}
      </div>

      <div>
        <h3 style={{ fontSize: '1.08rem', color: 'var(--text-contrast)', marginBottom: '0.4rem', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
          {title}
        </h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {description}
        </p>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: '0.65rem' }}>
        <Link
          to={linkUrl || '/'}
          style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            color: 'var(--cyan)',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            transition: 'color 0.2s ease'
          }}
        >
          Learn more <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
