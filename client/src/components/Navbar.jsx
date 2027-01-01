import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Moon, Sun, Menu, X, Shield, LogOut, User as UserIcon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ user, onLogout }) {
  const { toggleTheme, isDark } = useTheme();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [pinnedDropdown, setPinnedDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState(null);
  const navRef = useRef(null);
  const location = useLocation();

  const isPrivileged = user && (user.role === 'owner' || user.role === 'developer');

  const navItems = [
    { name: 'Home', href: '/' },
    {
      name: 'Security Tools',
      href: '/security-tools',
      dropdownHeader: 'Security Analysis Services',
      items: [
        { name: 'Security Tools Hub', href: '/security-tools', description: 'Central search & categorized analyzer hub' },
        { name: 'Phishing Analyzer', href: '/security-tools/phishing-analyzer', description: 'Evaluate suspicious URLs, senders & email headers' },
        { name: 'Scam Protection Analyzer', href: '/security-tools/scam-analyzer', description: 'Detect financial fraud, coercion & fake offers' },
        { name: 'Image Manipulation Analyzer', href: '/security-tools/image-analyzer', description: 'Inspect EXIF metadata, headers & compression artifacts' },
        { name: 'All 20 Workstations', href: '/tools', description: 'Complete catalog of specialized security tools' }
      ]
    },
    {
      name: 'Investigation',
      href: '/investigation',
      dropdownHeader: 'Intelligence & Telemetry',
      items: [
        { name: 'Intelligence Center', href: '/investigation', description: 'Correlated threat telemetry & cross-target timeline' },
        { name: 'Operations Dashboard', href: '/dashboard', description: 'Attack surface monitoring & station quick-launch' },
        { name: 'Scan History & Logs', href: '/history', description: 'Empirical record of executed scans & re-run links' }
      ]
    },
    { name: 'Reports', href: '/reports' },
    {
      name: 'Learn',
      href: '/learn',
      dropdownHeader: 'Documentation & Policies',
      items: [
        { name: 'Platform Documentation', href: '/learn', description: 'Technical guide, methodologies & architecture' },
        { name: 'Security & Acceptable Use', href: '/security', description: 'Authorized testing rules & vulnerability disclosure' },
        { name: 'Privacy & Data Governance', href: '/privacy', description: 'Storage, client-only checks & data handling' }
      ]
    },
    { name: 'About', href: '/about' },
    { name: 'Contact', href: '/contact' }
  ];

  const isItemActive = (item) => {
    const path = location.pathname;
    if (item.name === 'Home') return path === '/';
    if (item.name === 'Security Tools') return path.startsWith('/security-tools') || path.startsWith('/tools');
    if (item.name === 'Investigation') return path.startsWith('/investigation') || path.startsWith('/dashboard') || path.startsWith('/history');
    if (item.name === 'Reports') return path.startsWith('/reports');
    if (item.name === 'Learn') return path.startsWith('/learn') || path.startsWith('/documentation') || path.startsWith('/security') || path.startsWith('/privacy');
    if (item.name === 'About') return path.startsWith('/about');
    if (item.name === 'Contact') return path.startsWith('/contact');
    return false;
  };

  useEffect(() => {
    setOpenDropdown(null);
    setPinnedDropdown(null);
    setMobileMenuOpen(false);
    setMobileAccordion(null);
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
        setPinnedDropdown(null);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setPinnedDropdown(null);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleDropdownToggle = (e, itemName) => {
    e.preventDefault();
    e.stopPropagation();
    if (pinnedDropdown === itemName && openDropdown === itemName) {
      setPinnedDropdown(null);
      setOpenDropdown(null);
    } else {
      setPinnedDropdown(itemName);
      setOpenDropdown(itemName);
    }
  };

  return (
    <nav
      ref={navRef}
      aria-label="Primary Navigation"
      style={{
        minHeight: '76px',
        backgroundColor: isDark ? 'rgba(5, 5, 7, 0.72)' : 'rgba(247, 247, 249, 0.84)',
        backdropFilter: 'blur(20px) saturate(140%)',
        WebkitBackdropFilter: 'blur(20px) saturate(140%)',
        borderBottom: '1px solid var(--border-subtle)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        padding: '0.65rem clamp(0.9rem, 3vw, 2.25rem)',
        transition: 'background-color 0.25s ease, border-color 0.25s ease'
      }}
    >
      <style>{`
        @media (max-width: 1120px) {
          .nav-desktop-center { display: none !important; }
          .nav-desktop-auth { display: none !important; }
          .nav-mobile-toggle { display: inline-flex !important; }
        }
        @media (min-width: 1121px) {
          .nav-desktop-center { display: flex !important; }
          .nav-desktop-auth { display: flex !important; }
          .nav-mobile-toggle { display: none !important; }
        }
      `}</style>

      {/* LEFT: PXTDARVENA OFFICIAL EMBLEM & WORDMARK */}
      <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, minWidth: 0 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', textDecoration: 'none' }}>
          <picture style={{ display: 'inline-flex', width: 'clamp(30px, 2.8vw, 36px)', height: 'clamp(30px, 2.8vw, 36px)', flexShrink: 0 }}>
            <source srcSet="/pxtdarvena-logo-256.webp" type="image/webp" />
            <img
              src="/pxtdarvena-logo-192.png"
              alt=""
              aria-hidden="true"
              width={36}
              height={36}
              loading="eager"
              decoding="async"
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                objectFit: 'contain',
                display: 'block',
                filter: 'drop-shadow(0 0 10px rgba(239, 68, 68, 0.42)) drop-shadow(0 0 5px rgba(6, 182, 212, 0.25))'
              }}
            />
          </picture>
          <span
            style={{
              fontSize: 'clamp(0.95rem, 1.45vw, 1.12rem)',
              fontWeight: 700,
              color: 'var(--text-contrast)',
              fontFamily: 'var(--font-display)',
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap'
            }}
          >
            PXTDARVENA
          </span>
        </Link>
      </div>

      {/* CENTER: FLOATING GLASS PILL BAR (REFERENCE HEADER PATTERN) */}
      <div
        className="nav-desktop-center"
        style={{
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.32rem 0.45rem',
          borderRadius: '999px',
          backgroundColor: 'var(--nav-bg)',
          border: '1px solid var(--border-dark)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 8px 24px rgba(0, 0, 0, 0.35)'
        }}
      >
        {navItems.map((item) => {
          const isActive = isItemActive(item);
          const hasDropdown = Boolean(item.items && item.items.length > 0);
          const isDropdownOpen = openDropdown === item.name;

          return (
            <div
              key={item.name}
              style={{ position: 'relative' }}
              onMouseEnter={() => {
                if (hasDropdown) {
                  if (pinnedDropdown && pinnedDropdown !== item.name) {
                    setPinnedDropdown(null);
                  }
                  setOpenDropdown(item.name);
                }
              }}
              onMouseLeave={() => {
                if (hasDropdown && pinnedDropdown !== item.name) {
                  setOpenDropdown(null);
                }
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '999px',
                  background: isActive ? 'linear-gradient(135deg, #FF4D43 0%, #DC2626 60%, #991B1B 100%)' : 'transparent',
                  boxShadow: isActive ? '0 4px 16px rgba(220, 38, 38, 0.4)' : 'none',
                  padding: hasDropdown ? '0.36rem 0.55rem 0.36rem 0.85rem' : '0.36rem 0.9rem',
                  transition: 'background 0.2s ease, box-shadow 0.2s ease'
                }}
              >
                <Link
                  to={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setOpenDropdown(null);
                    setPinnedDropdown(null);
                  }}
                  style={{
                    color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                    textDecoration: 'none',
                    fontSize: '0.84rem',
                    fontWeight: isActive ? 600 : 500,
                    whiteSpace: 'nowrap',
                    transition: 'color 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--text-contrast)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  {item.name}
                </Link>

                {hasDropdown && (
                  <button
                    type="button"
                    onClick={(e) => handleDropdownToggle(e, item.name)}
                    aria-label={`Toggle ${item.name} dropdown`}
                    aria-expanded={isDropdownOpen}
                    aria-haspopup="true"
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0.15rem 0.1rem 0.15rem 0.3rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: isActive ? '#FFFFFF' : isDropdownOpen ? 'var(--cyan)' : 'var(--text-secondary)',
                      transition: 'transform 0.2s ease, color 0.2s ease',
                      transform: isDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                    }}
                  >
                    <ChevronDown size={14} />
                  </button>
                )}
              </div>

              {hasDropdown && isDropdownOpen && (
                <div
                  role="menu"
                  aria-label={`${item.name} Submenu`}
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    left: 0,
                    minWidth: '295px',
                    backgroundColor: 'var(--dropdown-bg)',
                    border: '1px solid var(--border-dark)',
                    borderRadius: '18px',
                    padding: '0.65rem 0',
                    boxShadow: 'var(--dropdown-shadow)',
                    zIndex: 110,
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)'
                  }}
                >
                  <div
                    style={{
                      padding: '0.35rem 1rem 0.5rem 1rem',
                      fontSize: '0.72rem',
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.09em',
                      fontWeight: 600,
                      borderBottom: '1px solid var(--border-subtle)',
                      marginBottom: '0.35rem'
                    }}
                  >
                    {item.dropdownHeader || item.name}
                  </div>

                  {item.items.map((subItem) => {
                    const isSubActive = location.pathname === subItem.href;

                    return (
                      <Link
                        key={subItem.href}
                        to={subItem.href}
                        onClick={() => {
                          setOpenDropdown(null);
                          setPinnedDropdown(null);
                        }}
                        style={{
                          display: 'block',
                          padding: '0.55rem 1rem',
                          color: isSubActive ? 'var(--cyan)' : 'var(--text-main)',
                          backgroundColor: isSubActive ? 'rgba(239, 68, 68, 0.12)' : 'transparent',
                          borderLeft: isSubActive ? '3px solid var(--electric-blue)' : '3px solid transparent',
                          textDecoration: 'none',
                          transition: 'all 0.18s ease'
                        }}
                        onMouseEnter={(e) => {
                          if (!isSubActive) {
                            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                            e.currentTarget.style.color = 'var(--cyan)';
                            e.currentTarget.style.borderLeft = '3px solid var(--cyan)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSubActive) {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'var(--text-main)';
                            e.currentTarget.style.borderLeft = '3px solid transparent';
                          }
                        }}
                      >
                        <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{subItem.name}</div>
                        {subItem.description && (
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.15rem', lineHeight: 1.35 }}>
                            {subItem.description}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* RIGHT: THEME TOGGLE, AUTH PILLS & MOBILE MENU */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-dark)',
            borderRadius: '999px',
            width: '38px',
            height: '38px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--cyan)',
            cursor: 'pointer',
            backdropFilter: 'blur(12px)',
            transition: 'border-color 0.2s ease, transform 0.2s ease'
          }}
        >
          {isDark ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        {user ? (
          <div className="nav-desktop-auth" style={{ alignItems: 'center', gap: '0.5rem' }}>
            {isPrivileged && (
              <Link
                to="/admin"
                className="btn-outline-electric"
                style={{ padding: '0.42rem 0.9rem', fontSize: '0.8rem', borderColor: 'var(--border-glow)', color: 'var(--cyan)' }}
              >
                <Shield size={13} /> Admin
              </Link>
            )}

            <Link
              to="/dashboard"
              className="btn-glass"
              style={{ fontSize: '0.82rem', padding: '0.42rem 0.85rem' }}
            >
              <UserIcon size={13} color="var(--cyan)" />
              <span style={{ maxWidth: '105px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.fullName || user.full_name || 'Station'}
              </span>
            </Link>

            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="btn-glass"
              style={{ width: '38px', height: '38px', padding: 0, color: 'var(--text-muted)' }}
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <div className="nav-desktop-auth" style={{ alignItems: 'center', gap: '0.5rem' }}>
            <Link to="/login" className="btn-outline-electric" style={{ padding: '0.46rem 1.1rem', fontSize: '0.84rem' }}>
              Login
            </Link>
            <Link to="/register" className="btn-blue-gradient" style={{ padding: '0.46rem 1.15rem', fontSize: '0.84rem' }}>
              Sign Up
            </Link>
          </div>
        )}

        <button
          type="button"
          className="nav-mobile-toggle btn-crimson"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close mobile menu' : 'Open mobile menu'}
          aria-expanded={mobileMenuOpen}
          style={{ height: '38px', padding: '0 0.85rem', fontSize: '0.82rem' }}
        >
          <span>Menu</span>
          {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {/* MOBILE / TABLET GLASS DRAWER */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'absolute',
            top: '76px',
            left: '0.75rem',
            right: '0.75rem',
            backgroundColor: isDark ? 'rgba(10, 10, 14, 0.94)' : 'rgba(255, 255, 255, 0.96)',
            border: '1px solid var(--border-dark)',
            borderRadius: '20px',
            padding: '1.25rem',
            maxHeight: 'calc(100dvh - 92px)',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
            boxShadow: 'var(--dropdown-shadow)',
            zIndex: 99,
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontWeight: 600 }}>Theme Mode</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-glass"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem', color: 'var(--cyan)' }}
            >
              {isDark ? <><Moon size={15} /> Dark</> : <><Sun size={15} /> Light</>}
            </button>
          </div>

          {navItems.map((item) => {
            const isActive = isItemActive(item);
            const hasDropdown = Boolean(item.items && item.items.length > 0);
            const isAccordionOpen = mobileAccordion === item.name;

            return (
              <div key={`mobile-${item.name}`} style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.7rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Link
                    to={item.href}
                    onClick={() => {
                      if (!hasDropdown) setMobileMenuOpen(false);
                    }}
                    style={{
                      color: isActive ? 'var(--cyan)' : 'var(--text-main)',
                      fontSize: '0.98rem',
                      fontWeight: isActive ? 700 : 500,
                      textDecoration: 'none'
                    }}
                  >
                    {item.name}
                  </Link>

                  {hasDropdown && (
                    <button
                      type="button"
                      onClick={() => setMobileAccordion((prev) => (prev === item.name ? null : item.name))}
                      style={{ background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', padding: '0.25rem' }}
                      aria-label={`Toggle ${item.name} mobile menu`}
                    >
                      <ChevronDown
                        size={18}
                        style={{
                          transform: isAccordionOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease'
                        }}
                      />
                    </button>
                  )}
                </div>

                {hasDropdown && isAccordionOpen && (
                  <div style={{ marginTop: '0.5rem', paddingLeft: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {item.items.map((subItem) => (
                      <Link
                        key={`mobile-sub-${subItem.href}`}
                        to={subItem.href}
                        onClick={() => setMobileMenuOpen(false)}
                        style={{
                          color: location.pathname === subItem.href ? 'var(--cyan)' : 'var(--text-secondary)',
                          fontSize: '0.86rem',
                          textDecoration: 'none',
                          padding: '0.3rem 0'
                        }}
                      >
                        {subItem.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ marginTop: '0.35rem', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {user ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      {user.fullName || user.full_name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {user.email} · <span className="badge badge-info">{user.role}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="btn-glass"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', color: '#EF4444' }}
                  >
                    Log Out
                  </button>
                </div>
                {isPrivileged && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-glass"
                    style={{ padding: '0.58rem', fontSize: '0.86rem', color: 'var(--cyan)' }}
                  >
                    Admin Console
                  </Link>
                )}
              </>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-outline-electric"
                  style={{ textAlign: 'center', padding: '0.58rem', fontSize: '0.86rem' }}
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-blue-gradient"
                  style={{ textAlign: 'center', padding: '0.58rem', fontSize: '0.86rem' }}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
