import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, Network, Zap, X, Search, ArrowRight } from 'lucide-react';
import XCoreLogo from './XCoreLogo';

export default function XCoreCommandModal({ isOpen, onClose }) {
  const [targetInput, setTargetInput] = useState('');
  const [selectedTool, setSelectedTool] = useState('exposure-map');
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const flagships = [
    {
      id: 'exposure-map',
      name: 'PXTDARVENA EXPOSURE MAP',
      tagline: 'Interactive Exposure Constellation Graph',
      icon: Network,
      color: '#FF5A52',
      placeholder: 'e.g. example.com'
    },
    {
      id: 'link-dna',
      name: 'PXTDARVENA LINK DNA',
      tagline: 'Suspicious-Link & Phishing Fingerprint Analysis',
      icon: Eye,
      color: '#EF4444',
      placeholder: 'e.g. https://verify-security-update.com'
    },
    {
      id: 'shadow-surface',
      name: 'PXTDARVENA SHADOW SURFACE',
      tagline: 'Defensive 5-Layer Attack Surface Visibility',
      icon: Shield,
      color: '#F97316',
      placeholder: 'e.g. targetdomain.org'
    },
    {
      id: 'signal-zero',
      name: 'PXTDARVENA SIGNAL ZERO',
      tagline: 'Early-Warning Multi-Source Security Intelligence',
      icon: Zap,
      color: '#F59E0B',
      placeholder: 'e.g. domain.com'
    }
  ];

  const activeToolObj = flagships.find(f => f.id === selectedTool);

  const handleLaunch = (e) => {
    e.preventDefault();
    if (!targetInput.trim()) return;
    onClose();
    navigate(`/tools/${selectedTool}?target=${encodeURIComponent(targetInput.trim())}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="X-CORE Command Launcher"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 5, 7, 0.84)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '680px',
          backgroundColor: 'var(--dropdown-bg)',
          border: '1px solid var(--border-glow)',
          borderRadius: '22px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8), 0 0 42px rgba(220, 38, 38, 0.18)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.08) 0%, transparent 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <XCoreLogo size={28} />
            <div>
              <h3 style={{ fontSize: '1.08rem', margin: 0, color: 'var(--text-contrast)', fontFamily: 'var(--font-display)' }}>
                X-CORE COMMAND
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>
                Quick-Launch Flagship Security Workstation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close X-CORE Command"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '0.3rem'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleLaunch} style={{ padding: '1.35rem 1.5rem 1rem 1.5rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-glow)',
              borderRadius: '999px',
              padding: '0.45rem 0.55rem 0.45rem 1rem',
              gap: '0.65rem'
            }}
          >
            <Search size={18} color="var(--cyan)" />
            <input
              type="text"
              placeholder={activeToolObj ? activeToolObj.placeholder : 'Enter domain or URL...'}
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              autoFocus
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-contrast)',
                fontSize: '0.94rem',
                width: '100%',
                outline: 'none',
                fontFamily: 'var(--font-mono)'
              }}
            />
            <button type="submit" className="btn-primary" style={{ padding: '0.48rem 1.15rem', fontSize: '0.84rem', flexShrink: 0 }}>
              Launch <ArrowRight size={15} />
            </button>
          </div>
        </form>

        <div style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
          <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.75rem' }}>
            Select Flagship Engine
          </p>
          <div className="two-col-form" style={{ gap: '0.75rem' }}>
            {flagships.map((f) => {
              const IconComp = f.icon;
              const isSelected = selectedTool === f.id;
              return (
                <div
                  key={f.id}
                  onClick={() => setSelectedTool(f.id)}
                  style={{
                    backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255, 255, 255, 0.025)',
                    border: isSelected ? `1px solid ${f.color}` : '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    padding: '0.85rem 1rem',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem'
                  }}
                >
                  <div
                    style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.14)',
                      padding: '0.5rem',
                      borderRadius: '10px',
                      color: f.color
                    }}
                  >
                    <IconComp size={19} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.84rem', margin: 0, color: isSelected ? 'var(--text-contrast)' : 'var(--text-main)' }}>
                      {f.name}
                    </h4>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>{f.tagline}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
            padding: '0.75rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.74rem',
            color: 'var(--text-muted)'
          }}
        >
          <span>Press <kbd style={{ background: 'rgba(255, 255, 255, 0.08)', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>ESC</kbd> to exit</span>
          <span>Shortcut: <kbd style={{ background: 'rgba(255, 255, 255, 0.08)', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>Ctrl + K</kbd></span>
        </div>
      </div>
    </div>
  );
}
