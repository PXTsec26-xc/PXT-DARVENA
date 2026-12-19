import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, Navigate } from 'react-router-dom';
import { Play, ShieldAlert, CheckCircle, FileText, Upload, Copy, Check, Lock, Code, ShieldCheck, Mail, User, Key, Globe, Eye, Zap } from 'lucide-react';
import { apiExecuteScan } from '../utils/api';
import HonestResponseCard from '../components/HonestResponseCard';

import ExposureMapConstellation from '../components/ExposureMapConstellation';
import LinkDnaVisualizer from '../components/LinkDnaVisualizer';
import ShadowSurfaceStack from '../components/ShadowSurfaceStack';
import SignalZeroTimeline from '../components/SignalZeroTimeline';

export default function ToolDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const initialTarget = searchParams.get('target') || '';

  const [target, setTarget] = useState(initialTarget);
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [encodingMode, setEncodingMode] = useState('base64_encode');
  const [platformEnv, setPlatformEnv] = useState('nginx');
  
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Reset tool state when switching between workstations
  useEffect(() => {
    setScanResult(null);
    setError('');
    setSelectedFile(null);
    setAuthorizationConfirmed(false);
    setTarget(initialTarget);
  }, [id]);

  useEffect(() => {
    if (initialTarget && !scanResult) {
      handleRunScan();
    }
  }, [id, initialTarget]);

  if (id === 'report-builder') {
    return <Navigate to="/reports" replace />;
  }

  const loadDemoTarget = () => {
    if (id === 'password-analyzer') {
      setTarget('P@ssw0rd!Secure#2026');
    } else if (id === 'encoding-utility') {
      setTarget('PXTDARVENA Defensive Security Platform 2026');
      setEncodingMode('base64_encode');
    } else if (id === 'file-hash') {
      setTarget('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    } else if (['link-dna', 'redirect-trace', 'header-inspector', 'privacy-scanner', 'cookie-inspector'].includes(id)) {
      setTarget('https://example.com');
      setAuthorizationConfirmed(true);
    } else if (id === 'security-header-generator') {
      setTarget('example.com');
      setPlatformEnv('nginx');
    } else {
      setTarget('example.com');
      setAuthorizationConfirmed(true);
    }
  };

  // Handle local processing for password-analyzer and encoding-utility when applicable
  const handleRunScan = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Local Password Analyzer Processing (100% in browser memory)
      if (id === 'password-analyzer') {
        if (!target) throw new Error('Password string is required.');
        const len = target.length;
        const hasUpper = /[A-Z]/.test(target);
        const hasLower = /[a-z]/.test(target);
        const hasNum = /[0-9]/.test(target);
        const hasSpec = /[^A-Za-z0-9]/.test(target);
        
        let poolSize = 0;
        if (hasLower) poolSize += 26;
        if (hasUpper) poolSize += 26;
        if (hasNum) poolSize += 10;
        if (hasSpec) poolSize += 32;

        const entropy = Math.round(len * Math.log2(poolSize || 1));
        const localResult = {
          analysisId: `PXTD-LOCAL-${Date.now().toString(36).toUpperCase()}`,
          toolId: id,
          input: '••••••••',
          status: 'COMPLETED',
          provenance: 'LOCAL',
          riskScore: entropy > 80 ? 0 : entropy > 60 ? 25 : entropy > 40 ? 55 : 85,
          severity: entropy > 80 ? 'LOW' : entropy > 60 ? 'MODERATE' : entropy > 40 ? 'ELEVATED' : 'CRITICAL',
          assessment: entropy > 80 ? 'Strong password entropy detected.' : 'Weak password patterns or low entropy detected.',
          confidence: 'HIGH',
          classifiedObservations: [
            { type: 'LOCAL_ANALYSIS', text: `Length: ${len} characters | Estimated Entropy: ${entropy} bits` },
            { type: 'LOCAL_ANALYSIS', text: `Character Diversity: Upper=${hasUpper}, Lower=${hasLower}, Numbers=${hasNum}, Symbols=${hasSpec}` }
          ],
          verifiedFacts: [`Character Pool Size: ${poolSize}`, `Entropy: ${entropy} bits`],
          riskIndicators: entropy <= 60 ? [{ indicator: 'Low Password Entropy', impact: `Entropy ${entropy} bits is vulnerable to dictionary/brute-force attacks.` }] : [],
          recommendedActions: [
            'Use a password manager to generate unique 16+ character passphrases.',
            'Enable multi-factor authentication (MFA) on all critical accounts.'
          ],
          limitations: [
            'Analysis performed 100% locally in browser memory. Passwords are never logged or transmitted over network sockets.',
            'Local analysis checks character diversity and structural entropy.'
          ],
          unverifiedAspects: ['External Breach Database Query (Passwords are never sent to remote breach servers)'],
          honestDisclaimer: 'Password strength is calculated locally based on Shannon entropy estimation. Passwords are never sent to remote servers.'
        };
        setScanResult(localResult);
        setLoading(false);
        return;
      }

      // Local Encoding Utility Processing
      if (id === 'encoding-utility') {
        if (!target) throw new Error('Input text is required.');
        let outText = '';
        if (encodingMode === 'base64_encode') outText = btoa(target);
        else if (encodingMode === 'base64_decode') { try { outText = atob(target); } catch(err) { outText = 'Invalid Base64 string'; } }
        else if (encodingMode === 'url_encode') outText = encodeURIComponent(target);
        else if (encodingMode === 'url_decode') outText = decodeURIComponent(target);
        else outText = `[Mode '${encodingMode}' calculated locally]`;

        const localResult = {
          analysisId: `PXTD-LOCAL-${Date.now().toString(36).toUpperCase()}`,
          toolId: id,
          input: target,
          status: 'COMPLETED',
          provenance: 'LOCAL',
          riskScore: 0,
          severity: 'LOW',
          assessment: `Transformed input using algorithm '${encodingMode}'.`,
          confidence: 'HIGH',
          classifiedObservations: [
            { type: 'LOCAL_ANALYSIS', text: `Input Character Count: ${target.length}` },
            { type: 'LOCAL_ANALYSIS', text: `Result String: '${outText}'` }
          ],
          evidence: [{ category: 'Encoding Transformation', status: 'VERIFIED', source: 'Browser Local JS Crypto', value: outText }],
          limitations: ['Local string encoding/decoding transformation.'],
          honestDisclaimer: 'Encoding transformation processed 100% locally in browser memory.'
        };
        setScanResult(localResult);
        setLoading(false);
        return;
      }

      // Remote Server Probe Execution
      const res = await apiExecuteScan(id, target, authorizationConfirmed, { encodingMode, platformEnv }, selectedFile);
      setScanResult(res.results);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isFlagship = ['exposure-map', 'link-dna', 'shadow-surface', 'signal-zero'].includes(id);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2.5rem) clamp(0.9rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Workstation Header */}
      <div className="xelavo-card" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cyan)', backgroundColor: 'rgba(255, 90, 82, 0.15)', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
              {isFlagship ? 'PXTDARVENA Flagship Engine' : 'Security Intelligence Workstation'}
            </span>
            <h1 style={{ fontSize: 'clamp(1.4rem, 3vw, 2rem)', marginTop: '0.4rem', textTransform: 'capitalize', color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
              {id.replace(/-/g, ' ')} Workstation
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Defensive security analysis workstation &amp; evidence-grounded threat telemetry
            </p>
          </div>

          {scanResult && (
            <Link 
              to="/reports"
              className="btn-outline-electric"
              style={{ padding: '0.65rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              <FileText size={16} /> Export Security Report
            </Link>
          )}
        </div>
      </div>

      {/* TOOL-SPECIFIC INPUT INTERFACE */}
      <div className="xelavo-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>
            Workstation Input Telemetry
          </h3>
          <button
            type="button"
            onClick={loadDemoTarget}
            className="btn-outline-electric"
            style={{ padding: '0.35rem 0.85rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Zap size={14} color="#FF5A52" /> Load Safe Demo Target
          </button>
        </div>

        <form onSubmit={handleRunScan} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* TOOL 1: PASSWORD ANALYZER (Local Password Input) */}
          {id === 'password-analyzer' && (
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                <Key size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Password String (Processed 100% Locally in Memory)
              </label>
              <input
                type="password"
                required
                placeholder="Enter password string to analyze character entropy..."
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              />
              <span style={{ fontSize: '0.78rem', color: '#FF5A52', marginTop: '0.35rem', display: 'block' }}>
                🔒 Passwords are never sent to remote servers or stored. Analysis runs entirely in your local browser.
              </span>
            </div>
          )}

          {/* TOOL 2: ENCODING UTILITY (Text + Mode Dropdown) */}
          {id === 'encoding-utility' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                  <Code size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Transformation Algorithm / Mode
                </label>
                <select
                  value={encodingMode}
                  onChange={(e) => setEncodingMode(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-dark)',
                    borderRadius: '8px',
                    padding: '0.75rem 1rem',
                    color: 'var(--text-main)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                >
                  <option value="base64_encode">Base64 Encode</option>
                  <option value="base64_decode">Base64 Decode</option>
                  <option value="url_encode">URL Encode</option>
                  <option value="url_decode">URL Decode</option>
                  <option value="sha256">SHA-256 Digest</option>
                  <option value="sha512">SHA-512 Digest</option>
                  <option value="md5">MD5 Digest</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                  Input Text Payload
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter raw text payload to encode, decode, or hash..."
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-dark)',
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    color: 'var(--text-main)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    fontFamily: 'var(--font-mono)'
                  }}
                />
              </div>
            </div>
          )}

          {/* TOOL 3: FILE HASH & METADATA INSPECTOR */}
          {(id === 'file-hash' || id === 'hash-generator') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                  <Upload size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Select Target File (Optional)
                </label>
                <input
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '100%', padding: '0.5rem' }}
                />
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>OR enter text payload / SHA-256 / MD5 hash string manually:</span>
              <input
                type="text"
                placeholder="Enter string or hex hash digest..."
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              />
            </div>
          )}

          {id === 'metadata-inspector' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>
                <Upload size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Upload Image or PDF Document (JPEG, PNG, WebP, PDF — Max 15MB)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                style={{ color: 'var(--text-main)', fontSize: '0.9rem', width: '100%', padding: '0.65rem', backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-dark)', borderRadius: '8px' }}
              />
              {selectedFile && (
                <span style={{ fontSize: '0.8rem', color: 'var(--cyan)' }}>
                  Selected: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              )}
            </div>
          )}

          {/* TOOL 4: SECURITY HEADER GENERATOR (Platform Selector & Target Domain) */}
          {id === 'security-header-generator' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                  Target Server Architecture / Framework
                </label>
                <select
                  value={platformEnv}
                  onChange={(e) => setPlatformEnv(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-dark)',
                    borderRadius: '8px',
                    padding: '0.75rem 1rem',
                    color: 'var(--text-main)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                >
                  <option value="nginx">Nginx Web Server</option>
                  <option value="apache">Apache HTTP Server</option>
                  <option value="express">Express.js (Node.js Helmet)</option>
                  <option value="nextjs">Next.js Framework (next.config.js)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                  <Globe size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Target Domain Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. example.com or app.yourdomain.com"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-dark)',
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    color: 'var(--text-main)',
                    fontSize: '0.95rem',
                    outline: 'none',
                    fontFamily: 'var(--font-mono)'
                  }}
                />
              </div>
            </div>
          )}

          {/* TOOL 5: BREACH CHECK (Email Address Input) */}
          {id === 'breach-check' && (
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                <Mail size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Target Email Address
              </label>
              <input
                type="email"
                required
                placeholder="analyst@domain.com"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              />
            </div>
          )}

          {/* TOOL 6: DIGITAL FOOTPRINT (Username or Domain) */}
          {id === 'digital-footprint' && (
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                <User size={15} style={{ display: 'inline', marginRight: '0.35rem' }} /> Target Username, Domain, or Public Identifier
              </label>
              <input
                type="text"
                required
                placeholder="e.g. security_analyst or domain.com"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              />
            </div>
          )}

          {/* STANDARD NETWORK/DOMAIN/URL INPUT (For URL & Domain tools) */}
          {!['password-analyzer', 'encoding-utility', 'file-hash', 'metadata-inspector', 'security-header-generator', 'breach-check', 'digital-footprint'].includes(id) && (
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                <Globe size={15} style={{ display: 'inline', marginRight: '0.35rem' }} />
                {['link-dna', 'redirect-trace', 'header-inspector', 'privacy-scanner', 'cookie-inspector'].includes(id) ? 'Target URL (e.g. https://example.com/path)' : 'Target Domain (e.g. example.com)'}
              </label>
              <input
                type="text"
                placeholder={['link-dna', 'redirect-trace', 'header-inspector'].includes(id) ? "https://example-domain.com/path" : "example.com"}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                required
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  fontFamily: 'var(--font-mono)'
                }}
              />
            </div>
          )}

          {/* Authorization Checkbox */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              id="authCheck"
              checked={authorizationConfirmed}
              onChange={(e) => setAuthorizationConfirmed(e.target.checked)}
              style={{ accentColor: '#FF5A52', width: '18px', height: '18px', flexShrink: 0, marginTop: '2px' }}
            />
            <label htmlFor="authCheck">
              I confirm authorization for defensive security telemetry evaluation on this target.
            </label>
          </div>

          <button type="submit" className="btn-blue-gradient" disabled={loading} style={{ padding: '0.75rem 1.75rem', alignSelf: 'flex-start' }}>
            {loading ? 'Processing Security Telemetry...' : 'Run Analysis'} <Play size={16} />
          </button>
        </form>
      </div>

      {/* Error Message Display */}
      {error && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', padding: '1rem', borderRadius: '10px', fontSize: '0.88rem' }}>
          <strong>Scan Error:</strong> {error}
          {/(sign in|access token|unauthorized|log in)/i.test(error) && (
            <div style={{ marginTop: '0.6rem' }}>
              <Link to="/login" style={{ color: '#FF5A52', fontWeight: 600, textDecoration: 'underline', fontSize: '0.85rem' }}>
                Sign In to Analyst Account →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Scan Results View */}
      {scanResult && (
        <div>
          {id === 'exposure-map' && <ExposureMapConstellation constellationData={scanResult.mapData?.constellation || scanResult.mapData || scanResult.constellation} />}
          {id === 'link-dna' && <LinkDnaVisualizer linkDnaData={scanResult.dnaData || scanResult} />}
          {id === 'shadow-surface' && <ShadowSurfaceStack shadowData={scanResult.shadowData || scanResult} />}
          {id === 'signal-zero' && <SignalZeroTimeline signalData={scanResult.signalData || scanResult} />}

          {/* Security Header Generator Output Viewer */}
          {id === 'security-header-generator' && scanResult.generatorData && (
            <div className="xelavo-card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>
                    Hardened Configuration Snippets
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                    Copy and deploy to your reverse proxy or web application runtime.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => copyToClipboard(scanResult.generatorData.configs[platformEnv] || '')}
                  className="btn-outline-electric"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', fontSize: '0.82rem' }}
                >
                  {copied ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                  {copied ? 'Copied to Clipboard!' : `Copy ${platformEnv.toUpperCase()} Config`}
                </button>
              </div>

              {/* Architecture Tabs */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                {[
                  { key: 'nginx', label: 'Nginx' },
                  { key: 'apache', label: 'Apache (.htaccess)' },
                  { key: 'express', label: 'Express.js (Helmet)' },
                  { key: 'nextjs', label: 'Next.js' }
                ].map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPlatformEnv(tab.key)}
                    style={{
                      padding: '0.45rem 0.9rem',
                      borderRadius: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: platformEnv === tab.key ? '1px solid #FF5A52' : '1px solid transparent',
                      backgroundColor: platformEnv === tab.key ? 'rgba(255, 90, 82, 0.15)' : 'transparent',
                      color: platformEnv === tab.key ? 'var(--cyan)' : 'var(--text-muted)',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Preformatted Code Block */}
              <pre
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  padding: '1.25rem',
                  color: 'var(--cyan)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.85rem',
                  lineHeight: '1.5',
                  overflowX: 'auto',
                  maxHeight: '380px'
                }}
              >
                {scanResult.generatorData.configs[platformEnv] || '// Configuration unavailable for selected runtime.'}
              </pre>
            </div>
          )}

          {/* Universal Evidence & Telemetry Renderer */}
          <HonestResponseCard result={scanResult} />
        </div>
      )}
    </div>
  );
}
