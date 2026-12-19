import React, { useState } from 'react';
import { Eye, Shield, Play, RotateCcw, Lock, MessageSquare, Mail, Link as LinkIcon, Info } from 'lucide-react';
import { analyzePhishingInput } from '../utils/phishingAnalyzer';
import HonestResponseCard from '../components/HonestResponseCard';

export default function PhishingAnalyzerPage() {
  const [url, setUrl] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailSender, setEmailSender] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  const handleAnalyze = (e) => {
    e.preventDefault();
    setError('');
    if (!url.trim() && !emailSubject.trim() && !emailSender.trim() && !messageContent.trim()) {
      setError('Please enter at least one URL, email header, or message content field to analyze.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const res = analyzePhishingInput({ url, emailSubject, emailSender, messageContent });
      setAnalysisResult({ ...res, toolId: 'phishing-analyzer', toolName: 'Phishing Analyzer', input: url.trim() || emailSender.trim() || 'Submitted Message Telemetry' });
      setLoading(false);
    }, 250);
  };

  const handleReset = () => {
    setUrl('');
    setEmailSubject('');
    setEmailSender('');
    setMessageContent('');
    setError('');
    setAnalysisResult(null);
  };

  const loadSampleSuspicious = () => {
    setUrl('https://example-phishing-test.com/login-verify-bank/auth');
    setEmailSubject('[DEMONSTRATION DATA] URGENT: Your Account Has Been Suspended');
    setEmailSender('security-update@free-mail-provider.com');
    setMessageContent('[DEMONSTRATION DATA] Dear Customer, your bank account is temporarily blocked due to unauthorized attempts. Please click the link immediately and enter your OTP verification code to restore access within 24 hours.');
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: 'clamp(1.25rem, 3vw, 2.5rem) clamp(0.9rem, 3vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Page Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--electric-blue)', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            PXTDARVENA SECURITY TOOLS
          </span>
        </div>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.2rem)', color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Eye color="var(--electric-blue)" size={30} /> Phishing Analyzer Workstation
        </h1>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '0.4rem', maxWidth: '750px' }}>
          Submit suspicious links, email headers, or text message content to detect lookalike domain patterns, credential harvesting triggers, and phishing indicators.
        </p>
      </div>

      {/* Input Form Card */}
      <div className="xelavo-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>
            Input Telemetry Data
          </h3>
          <button type="button" onClick={loadSampleSuspicious} className="btn-outline-electric" style={{ padding: '0.35rem 0.85rem', fontSize: '0.78rem' }}>
            Load Sample Phishing Telemetry
          </button>
        </div>

        <form onSubmit={handleAnalyze} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {error && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', padding: '0.8rem 1rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              {error}
            </div>
          )}
          {/* Suspicious URL */}
          <div>
            <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
              <LinkIcon size={14} style={{ display: 'inline', marginRight: '0.35rem' }} /> Suspicious URL (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. http://192.168.1.1/login-verify-account or suspicious link..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-dark)',
                borderRadius: '8px',
                color: 'var(--text-main)',
                fontSize: '0.9rem',
                outline: 'none',
                fontFamily: 'var(--font-mono)'
              }}
            />
          </div>

          <div className="two-col-form">
            {/* Email Sender */}
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                <Mail size={14} style={{ display: 'inline', marginRight: '0.35rem' }} /> Email Sender Address (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. support@verify-bank.com"
                value={emailSender}
                onChange={(e) => setEmailSender(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            {/* Email Subject */}
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                Email Subject Line (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. URGENT: Action Required on Your Account"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-dark)',
                  borderRadius: '8px',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Message Content */}
          <div>
            <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
              <MessageSquare size={14} style={{ display: 'inline', marginRight: '0.35rem' }} /> Message or Email Body Content (Optional)
            </label>
            <textarea
              rows={4}
              placeholder="Paste email text, SMS message, or chat content to evaluate for phishing patterns..."
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-dark)',
                borderRadius: '8px',
                color: 'var(--text-main)',
                fontSize: '0.9rem',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            <button type="submit" className="btn-blue-gradient" disabled={loading} style={{ padding: '0.75rem 1.75rem', fontSize: '0.92rem' }}>
              {loading ? 'Analyzing Indicators...' : 'Run Phishing Analysis'} <Play size={16} />
            </button>
            {analysisResult && (
              <button type="button" onClick={handleReset} className="btn-outline-electric" style={{ padding: '0.75rem 1.25rem', fontSize: '0.92rem' }}>
                <RotateCcw size={16} /> Clear Inputs
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Analysis Output */}
      {analysisResult && <HonestResponseCard result={analysisResult} />}
    </div>
  );
}
