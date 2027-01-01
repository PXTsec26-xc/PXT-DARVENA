import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const CANONICAL_ORIGIN = 'https://pxt-darvena.vercel.app';

const ROUTE_META = {
  '/': {
    title: 'PXTDARVENA | Cybersecurity, Digital Protection & Web Engineering',
    description: 'PXTDARVENA (PXT SEC26 | ELLIOT) — Official 118-service cybersecurity & digital protection catalogue, introductory INR pricing, 5 service packages, website development, and defensive security tools.',
    robots: 'index, follow'
  },
  '/about': {
    title: 'About PXTDARVENA | PXT SEC26 | ELLIOT · Project XTRACY',
    description: 'Learn about PXTDARVENA, founded and operated by PXT SEC26 | ELLIOT — Building a Safer Digital Future with ethical OSINT, mobile/account security guidance, and website engineering.',
    robots: 'index, follow'
  },
  '/contact': {
    title: 'Contact & Service Enquiries | PXTDARVENA',
    description: 'Submit a structured cybersecurity, digital protection, website development, or responsible disclosure enquiry to PXTDARVENA (PXT SEC26 | ELLIOT).',
    robots: 'index, follow'
  },
  '/security-tools': {
    title: 'Security Tools Hub | PXTDARVENA',
    description: 'Access evidence-first cybersecurity tools for phishing inspection, scam analysis, EXIF metadata review, DNS, TLS, and HTTP header diagnostics.',
    robots: 'index, follow'
  },
  '/security-tools/phishing-analyzer': {
    title: 'Phishing Analyzer | PXTDARVENA Security Tools',
    description: 'Inspect suspicious URLs, email headers, spoofed domains, and credential harvesting patterns safely with PXTDARVENA.',
    robots: 'index, follow'
  },
  '/security-tools/scam-analyzer': {
    title: 'Scam Protection Analyzer | PXTDARVENA Security Tools',
    description: 'Evaluate fraudulent payment requests, impersonation lures, and social engineering indicators with PXTDARVENA.',
    robots: 'index, follow'
  },
  '/security-tools/image-analyzer': {
    title: 'Image Manipulation & EXIF Analyzer | PXTDARVENA',
    description: 'Client-side image metadata, EXIF header, binary signature, and hash verification tool on PXTDARVENA.',
    robots: 'index, follow'
  },
  '/tools': {
    title: 'All 20 Security Workstations | PXTDARVENA',
    description: 'Explore all 20 defensive security workstations, hash utilities, link tracers, and DNS/TLS probes in PXTDARVENA.',
    robots: 'index, follow'
  },
  '/investigation': {
    title: 'Threat Intelligence & Digital Investigation | PXTDARVENA',
    description: 'Correlate public threat telemetry, suspicious indicators, and security findings cleanly inside PXTDARVENA.',
    robots: 'index, follow'
  },
  '/learn': {
    title: 'Cybersecurity Awareness & Documentation | PXTDARVENA',
    description: 'Read PXTDARVENA documentation, cybersecurity awareness methodologies, OSINT boundaries, and defensive guides.',
    robots: 'index, follow'
  },
  '/documentation': {
    title: 'Platform Documentation & Guides | PXTDARVENA',
    description: 'Technical documentation, methodologies, and cybersecurity awareness guides on PXTDARVENA.',
    robots: 'index, follow'
  },
  '/security': {
    title: 'Security Policy, Service Conditions & Disclosure | PXTDARVENA',
    description: 'Authorised testing rules, written consent policy, professional service conditions, and responsible disclosure guidelines.',
    robots: 'index, follow'
  },
  '/privacy': {
    title: 'Privacy Policy & Data Governance | PXTDARVENA',
    description: 'Understand how PXTDARVENA handles client enquiries, browser checks, confidential assessments, and data governance.',
    robots: 'index, follow'
  },
  '/reports': {
    title: 'Security Reports & Verification | PXTDARVENA',
    description: 'View and export SHA-256 integrity-verified defensive security reports on PXTDARVENA.',
    robots: 'noindex, nofollow'
  }
};

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const entry = ROUTE_META[normalizedPath] || {
      title: 'PXTDARVENA | Cybersecurity & Digital Protection',
      description: 'PXTDARVENA (PXT SEC26 | ELLIOT) — Independent Cybersecurity, Digital Protection & Website Development Services.',
      robots: normalizedPath.startsWith('/admin') || normalizedPath.startsWith('/dashboard') || normalizedPath.startsWith('/settings') || normalizedPath.startsWith('/profile') || normalizedPath.startsWith('/history') || normalizedPath === '/login' || normalizedPath === '/register'
        ? 'noindex, nofollow'
        : 'index, follow'
    };

    const canonicalUrl = normalizedPath === '/'
      ? `${CANONICAL_ORIGIN}/`
      : `${CANONICAL_ORIGIN}${normalizedPath === '/documentation' ? '/learn' : normalizedPath}`;

    document.title = entry.title;
    upsertMeta('name', 'description', entry.description);
    upsertMeta('name', 'robots', entry.robots);
    upsertMeta('property', 'og:title', entry.title);
    upsertMeta('property', 'og:description', entry.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', entry.title);
    upsertMeta('name', 'twitter:description', entry.description);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [pathname]);

  return null;
}
