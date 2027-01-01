import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Copy, Check, Send, ShieldAlert, Award, Code2, ArrowRight } from 'lucide-react';

export default function ContactPage() {
  const location = useLocation();
  const [selectedCategory, setSelectedCategory] = useState('General Inquiry');
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [copied, setCopied] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState(null);

  const officialAttribution = 'PXTDARVENA · PXT SEC26 | ELLIOT';

  const categories = [
    'Service Enquiry',
    'Website Development Enquiry',
    'General Inquiry',
    'Technical Support',
    'Security Vulnerability Report',
    'Tool Feedback'
  ];

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const serviceNum = params.get('service');
    const serviceName = params.get('name');
    const serviceCat = params.get('category');
    if (serviceName) {
      setSelectedCategory('Service Enquiry');
      setFormData((prev) => ({
        ...prev,
        subject: serviceNum
          ? `Service Enquiry #${serviceNum}: ${serviceName}`
          : `Service Enquiry: ${serviceName}`,
        message: prev.message || [
          `Requested Service: ${serviceNum ? `#${serviceNum} — ` : ''}${serviceName}`,
          serviceCat ? `Category: ${serviceCat}` : null,
          'Preferred Scope / Context:',
          '(Please describe your goal. Do not share passwords, OTPs, or sensitive credentials.)'
        ].filter(Boolean).join('\n')
      }));
    }
  }, [location.search]);

  const handleCopyAttribution = async () => {
    try {
      await navigator.clipboard.writeText(officialAttribution);
    } catch (e) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setSubmittedStatus({ error: true, text: 'Please complete all required fields (Name, Email, Message).' });
      return;
    }

    const formattedInquiry = [
      `Platform: PXTDARVENA (PXT sec26 · Provided by Elliot PXT)`,
      `Category: ${selectedCategory}`,
      `From: ${formData.name} <${formData.email}>`,
      `Subject: ${formData.subject || 'Platform Inquiry'}`,
      `Timestamp (UTC): ${new Date().toISOString()}`,
      ``,
      formData.message
    ].join('\n');

    try {
      await navigator.clipboard.writeText(formattedInquiry);
      setSubmittedStatus({
        error: false,
        text: 'Structured PXT sec26 inquiry packet generated and copied to clipboard for secure transmission.'
      });
    } catch (err) {
      setSubmittedStatus({
        error: false,
        text: `Structured PXT sec26 inquiry packet prepared (${selectedCategory}) from ${formData.email}.`
      });
    }
  };

  return (
    <div style={{ maxWidth: '1050px', margin: '0 auto', padding: '3rem 2rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
      
      {/* PAGE HEADER */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#EF4444', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            GET IN TOUCH
          </span>
        </div>
        <h1 style={{ fontSize: '2.4rem', color: 'var(--text-contrast)', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
          Contact PXTDARVENA
        </h1>
        <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '0.4rem', maxWidth: '800px', lineHeight: 1.6 }}>
          For platform questions, technical feedback, security-related concerns, responsible vulnerability disclosure, or collaboration inquiries, prepare a structured disclosure packet for the PXT sec26 platform channel.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '2rem' }}>
        
        {/* LEFT COLUMN: OFFICIAL ATTRIBUTION & GOVERNANCE SUMMARY */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* OFFICIAL ATTRIBUTION CARD */}
          <div className="xelavo-card" style={{ padding: '1.75rem', borderLeft: '4px solid #FF5A52' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              OFFICIAL PLATFORM ATTRIBUTION
            </span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem', gap: '1rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '1.05rem',
                  color: '#FF5A52',
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <ShieldCheck size={22} color="#FF5A52" />
                PXT sec26 · Elliot PXT
              </span>
              <button
                type="button"
                onClick={handleCopyAttribution}
                className="btn-outline-electric"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                title="Copy Attribution"
              >
                {copied ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.85rem', margin: '0.85rem 0 0 0', lineHeight: 1.5 }}>
              Global Security Intelligence &amp; Technology Platform · Provided by Elliot PXT.
            </p>
          </div>

          {/* PLATFORM GOVERNANCE CARD */}
          <div className="xelavo-card" style={{ padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--text-contrast)', marginBottom: '1rem', fontWeight: 700 }}>
              PXTDARVENA Governance
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 90, 82, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FF5A52' }}>
                  <Award size={20} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>PXT sec26</h4>
                  <p style={{ fontSize: '0.78rem', color: '#FF5A52', margin: 0 }}>Official Brand &amp; Security Intelligence Program</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EF4444' }}>
                  <Code2 size={20} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.95rem', color: 'var(--text-contrast)', margin: 0, fontWeight: 700 }}>Provided by Elliot PXT</h4>
                  <p style={{ fontSize: '0.78rem', color: '#EF4444', margin: 0 }}>Platform Steward &amp; Technical Provider</p>
                </div>
              </div>
            </div>

            <Link 
              to="/about"
              style={{
                fontSize: '0.86rem',
                color: '#FF5A52',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              Learn more about PXTDARVENA <ArrowRight size={15} />
            </Link>
          </div>

          {/* RESPONSIBLE VULNERABILITY DISCLOSURE */}
          <div className="xelavo-card" style={{ padding: '1.5rem', backgroundColor: 'rgba(249, 115, 22, 0.08)', border: '1px solid rgba(249, 115, 22, 0.3)' }}>
            <h3 style={{ fontSize: '1rem', color: '#F97316', marginBottom: '0.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldAlert size={18} color="#F97316" /> Responsible Vulnerability Disclosure
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              Found a potential security weakness in PXTDARVENA? We encourage responsible defensive research. Use the structured inquiry composer alongside your reproduction steps and avoid destructive testing or accessing unauthorized user data.
            </p>
          </div>

        </div>

        {/* RIGHT COLUMN: INTERACTIVE INQUIRY FORM */}
        <div className="xelavo-card" style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--text-contrast)', marginBottom: '1.25rem', fontWeight: 700 }}>
            Send Platform Inquiry
          </h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* CATEGORY SELECTOR */}
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
                Inquiry Category
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {categories.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: isSelected ? 700 : 500,
                        backgroundColor: isSelected ? 'rgba(255, 90, 82, 0.18)' : 'var(--bg-secondary)',
                        color: isSelected ? 'var(--cyan)' : 'var(--text-secondary)',
                        border: isSelected ? '1px solid rgba(255, 90, 82, 0.5)' : '1px solid rgba(255, 255, 255, 0.2)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NAME & EMAIL */}
            <div className="two-col-form">
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Vance"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    borderRadius: '8px',
                    color: 'var(--text-contrast)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Your Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. alex@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    borderRadius: '8px',
                    color: 'var(--text-contrast)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* SUBJECT */}
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                Subject Title (Optional)
              </label>
              <input
                type="text"
                placeholder="Brief summary of your inquiry..."
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  borderRadius: '8px',
                  color: 'var(--text-contrast)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            {/* MESSAGE */}
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
                Message Content *
              </label>
              <textarea
                rows={5}
                required
                placeholder="Provide detailed information regarding your inquiry or technical feedback..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  borderRadius: '8px',
                  color: 'var(--text-contrast)',
                  fontSize: '0.9rem',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* STATUS NOTIFICATION */}
            {submittedStatus && (
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                backgroundColor: submittedStatus.error ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                border: submittedStatus.error ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                color: submittedStatus.error ? '#EF4444' : '#10B981'
              }}>
                {submittedStatus.text}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="btn-blue-gradient"
              style={{
                padding: '0.8rem 1.75rem',
                fontSize: '0.92rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '0.5rem'
              }}
            >
              <Send size={16} /> Prepare &amp; Copy Inquiry Packet
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
