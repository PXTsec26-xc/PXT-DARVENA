<div align="center">
  <img src="client/public/pxtdarvena-logo.png" alt="PXT DARVENA 3D Shield Logo" width="150" />
  <h1>PXT DARVENA</h1>
  <p><strong>Global Security Intelligence &amp; Technology Platform</strong></p>
  <p>
    <strong>PhantomXTrace (PXT)</strong> · <code>PXT sec26</code> · Provided by Elliot PXT
  </p>
  <p>
    <a href="https://pxt-darvena.vercel.app/"><strong>Live Production Website</strong></a> ·
    <a href="https://github.com/PXTsec26-xc/PXT-DARVENA"><strong>GitHub Repository</strong></a> ·
    <a href="SECURITY.md"><strong>Security Policy</strong></a> ·
    <a href="CONTRIBUTING.md"><strong>Contributing</strong></a>
  </p>
</div>

---

## 1. Project Overview

**PXT DARVENA** is an evidence-driven cybersecurity intelligence, defensive posture assessment, and digital investigation platform engineered under **PhantomXTrace (PXT)** (`PXT sec26`).

Every analytical workflow in PXT DARVENA separates verified network telemetry, deterministic local heuristics, and unconfigured external intelligence feeds transparently—never fabricating open ports, breach hits, or synthetic vulnerability scores.

- **Live Website:** [https://pxt-darvena.vercel.app/](https://pxt-darvena.vercel.app/)
- **GitHub Maintainer:** [@PXTsec26-xc](https://github.com/PXTsec26-xc)

---

## 2. Project Objectives

1. **Evidence-First Telemetry:** Report live HTTP, DNS, TLS/SSL, and redirect inspection outputs directly from socket/resolver responses with explicit `VERIFIED`, `UNAVAILABLE`, or `BLOCKED` provenance.
2. **Zero-Trust Target Validation:** Enforce multi-layer SSRF protection across user-submitted domains and URLs before executing outbound server checks.
3. **Cryptographic Integrity:** Seal reports with deterministic SHA-256 digests across preview and exported Markdown, HTML, JSON, and OOXML `.docx` files.
4. **Full Responsive Coverage:** Deliver consistent dark/light transparent glassmorphism UX across desktop, tablet, and compact `320px` mobile screens.

---

## 3. Screenshots

| Desktop Hero (`1440×900`) | Analyst Authentication (`1440×900`) | Mobile Responsive View (`390×844`) |
| :---: | :---: | :---: |
| ![PXT DARVENA Desktop Hero](screenshots/hero-desktop.png) | ![PXT DARVENA Login](screenshots/login-desktop.png) | ![PXT DARVENA Mobile View](screenshots/hero-mobile.png) |

---

## 4. Features & Analytical Workstations

### Core Flagship Engines
1. **PXTDARVENA Exposure Map** — Constructs domain, DNS, certificate, and header posture relationship graphs.
2. **PXTDARVENA Link DNA** — Deconstructs URLs across identity, path structure, redirect hops, and suspicious indicator rules.
3. **PXTDARVENA Shadow Surface** — Evaluates observable public exposure across Identity, Domain, Web Application, Infrastructure, and Trust layers (authorization-gated).
4. **PXTDARVENA Signal Zero** — Correlates multi-scanner observations into an evidence-linked timeline.

### Specialized Defensive Tools & Workstations
- **Security Header Inspector** — Evaluates CSP, HSTS, `X-Frame-Options`, CORS, and `Referrer-Policy` with explainable rule-level `scoreBreakdown`.
- **TLS / SSL Certificate Inspector** — Inspects handshake certificates, protocol versions, ciphers, and validity windows.
- **Domain & DNS Intelligence** — Queries public `A`, `AAAA`, `MX`, `TXT`, `NS`, `CNAME`, SPF, and DMARC records.
- **URL Redirect & Hops Tracer** — Traces multi-hop HTTP redirect paths safely through SSRF checks.
- **Privacy & Tracker Footprint Scanner** — Inspects response headers and HTML markup for common third-party tracking patterns.
- **Cookie Security Inspector** — Audits `Secure`, `HttpOnly`, and `SameSite` cookie attributes.
- **Digital Footprint & Security Header Generator** — Generates hardened baseline header templates for Nginx, Apache, Express (`helmet`), and Next.js.
- **Phishing, Scam & Image Metadata Analyzers** — Evaluates suspicious messages, URLs, and uploaded image EXIF/binary structure (`15 MB` cap, volatile memory processing).
- **Cryptographic Hash, Breach Check & Password Entropy Utilities** — Computes SHA-256/SHA-512/SHA-1/MD5 digests (`node:crypto`), performs local browser-only Shannon entropy analysis (passwords are never transmitted), and checks external threat intel configuration honestly.
- **X-CORE Command (`Ctrl+K`) & A–K Report Builder** — Quick workstation launcher and 11-section structured report preview/exporter (Print/PDF, OOXML DOCX, Standalone HTML, Markdown, JSON).

---

## 5. Technology Stack (Verified)

- **Frontend:** React `18.2`, React Router DOM `6.22`, Vite `5.1`, Lucide React `0.344`, CSS design tokens (`client/src/index.css`)
- **Backend API:** Node.js, Express `5.1.0`, `cors`, `dotenv`, `multer` (`15 MB` memory upload cap), `jsonwebtoken` (`HS256`), `bcryptjs`
- **Database & Migrations:** Dual-mode abstraction (`server/db.js`) supporting **Turso / libSQL (`@libsql/client`)** in serverless production and **SQLite (`better-sqlite3`, WAL mode)** in local development, with versioned SQL migrations `001`–`004`
- **Deployment & Serverless Edge:** Vercel (`vercel.json` + `api/index.js`) with edge security headers and immutable Vite `/assets/*` caching

---

## 6. Architecture & Repository Structure

```text
PXT-DARVENA/
├── api/
│   └── index.js                  # Vercel serverless Express entrypoint
├── client/
│   ├── index.html                # Canonical metadata, OpenGraph, JSON-LD, preload hints
│   ├── vite.config.js            # Vite build + manual vendor chunk splitting
│   ├── public/                   # Supplied 3D shield icons (WebP/PNG/ICO), robots.txt, sitemap.xml, manifest, theme-init.js
│   └── src/
│       ├── components/           # Navbar, Footer, ShieldVisual, XCoreLogo, ReportPreviewModal, visualizers
│       ├── context/              # ThemeContext (dark/light persistence)
│       ├── pages/                # 20+ routed views (Landing, Tools, Investigation, Reports, Admin, Docs, Auth)
│       └── utils/                # Safe JSON fetch client, A-K report builder/DOCX packer, local analyzers
├── server/
│   ├── index.js                  # Express app, CSP/OWASP headers, Fetch Metadata guard, CORS, /api/health
│   ├── db.js                     # Dual-mode Turso/libSQL + SQLite adapter (fail-closed in Vercel prod without Turso)
│   ├── migrate.js & migrations/  # Version-controlled SQL schema migrations (001-004)
│   ├── middleware/               # JWT auth, RBAC role guards, sliding-window rate limiter, SSRF guard
│   ├── routes/                   # auth, scans, intelligence, reports, user, admin routers
│   ├── services/                 # DNS, TLS, header, redirect, privacy, hash, link DNA, shadow surface, audit logging
│   └── utils/                    # Env/Turso URL validator & credential redaction error sanitizer
├── test/
│   └── runAllTests.js            # Automated unit, security, DB, SSRF & HTTP integration suite (71 assertions)
├── docs/                         # Demonstration, deployment, security audit, and system scope docs
├── screenshots/                  # Verified desktop & mobile application captures
├── .env.example                  # Sanitized environment template (placeholders only)
├── vercel.json                   # Vercel build, SPA rewrites & edge security/cache headers
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE                       # ISC License
```

---

## 7. Security Architecture

- **Strict Content Security Policy (CSP):** Enforces `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'` using externalized `/theme-init.js` (no inline script execution) in both [`vercel.json`](vercel.json) and [`server/index.js`](server/index.js).
- **OWASP & Isolation Headers:** `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, and `Cross-Origin-Resource-Policy: same-origin`.
- **Fetch Metadata CSRF Mitigation:** State-changing `/api/*` requests (`POST`, `PUT`, `PATCH`, `DELETE`) reject `Sec-Fetch-Site: cross-site` with `403 CROSS_SITE_FORBIDDEN` prior to authentication checks.
- **SSRF Boundary Enforcement:** `server/middleware/ssrfGuard.js` blocks loopback (`127.0.0.0/8`, `::1`), RFC1918 private ranges (`10/8`, `172.16/12`, `192.168/16`), link-local metadata (`169.254.169.254`), obfuscated hex/dword IP encodings, internal `.local`/`.internal` hostnames, and verifies DNS resolution targets before socket probes.
- **Authentication & RBAC:** `bcryptjs` password hashing, explicit `HS256` JWT validation, production fail-closed startup when `JWT_SECRET` is weak/missing/placeholder (`< 32` chars), and least-privilege RBAC (`analyst`, `lead_analyst`, `developer`, `owner`).
- **Sensitive Cache & Secret Hygiene:** Private `/api/auth`, `/api/admin`, `/api/user`, `/api/reports`, and `/api/health` responses send `Cache-Control: no-store`. Server error logs strip URIs, bearer tokens, and JWTs via `sanitizeError.js`.

---

## 8. Verified API Endpoints

All API endpoints are mounted under `/api/*` and return structured JSON with `X-Request-Id` correlation headers:

| Group | Method & Path | Purpose |
| :--- | :--- | :--- |
| **System** | `GET /api/health` | Engine status, brand attribution & Turso/SQLite readiness |
| **Auth** | `GET /api/auth/bootstrap-status`, `POST /api/auth/bootstrap-owner` | Initial owner provisioning check & secret-guarded one-time bootstrap |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Analyst registration, JWT issuance & current profile lookup |
| **Scans** | `POST /api/scans/execute`, `GET /api/scans/history`, `GET /api/scans/:scanId` | SSRF-guarded tool execution (`multipart` or JSON) & user-scoped scan history |
| **Intelligence** | `GET /api/intelligence/overview`, `POST /api/intelligence/compare`, `POST /api/intelligence/investigations`, `POST /api/intelligence/favorites/toggle` | Intelligence dashboard summary, target comparison & investigation tracking |
| **Reports** | `GET /api/reports`, `POST /api/reports`, `GET /api/reports/:id`, `GET /api/reports/:id/export?format=json\|md\|html` | Saved forensic reports & SHA-256 stamped exports |
| **User** | `GET /api/user/notifications`, `POST /api/user/notifications/mark-read`, `GET /api/user/audit-logs`, `GET/PUT /api/user/preferences` | User notifications, audit feed, theme/preference sync & provider status flags |
| **Admin** | `GET /api/admin/overview`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `GET /api/admin/audit-logs` | Role-gated (`developer` / `owner`) platform metrics, account governance & audit trail |

---

## 9. Installation & Local Development

### Prerequisites
- Node.js `>= 18.0.0` (verified on Node `v24.19.0`) and npm `>= 9.0.0`

### Setup
```bash
git clone https://github.com/PXTsec26-xc/PXT-DARVENA.git
cd PXT-DARVENA

# Install backend dependencies
npm install

# Install frontend dependencies
npm --prefix client install
```

### Environment Variables
Copy `.env.example` into a Git-ignored `.env` file (never commit `.env*` files):

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` on deploy | Enables strict `JWT_SECRET` enforcement, production CORS & sanitized `500` errors |
| `PORT` | Optional (`5000`) | Local Express server port |
| `JWT_SECRET` | **Required in Production** (`>= 32` chars) | Signs/verifies `HS256` session JWTs; ephemeral CSPRNG key generated in local dev if unset |
| `OWNER_BOOTSTRAP_SECRET` | Required for initial owner setup | Guard secret for one-time `POST /api/auth/bootstrap-owner` |
| `TURSO_DATABASE_URL` | **Required on Vercel** | Remote libSQL connection URI (`libsql://your-database.turso.io`); leave blank in dev for local SQLite |
| `TURSO_AUTH_TOKEN` | **Required with remote Turso** | Turso read/write authentication token |
| `ALLOWED_ORIGINS` | Optional | Comma-separated CORS origin allowlist (`https://pxt-darvena.vercel.app`) |
| `VIRUSTOTAL_API_KEY`, `SHODAN_API_KEY`, `ABUSEIPDB_API_KEY`, `HIBP_API_KEY` | Optional | Enables optional external enrichment; unconfigured feeds report `UNAVAILABLE` honestly |

### Run Locally & Verify
```bash
# Start Express backend + Vite dev client concurrently
npm run dev

# Build production frontend bundle
npm run build

# Run full isolated automated test suite (71 assertions)
npm test
```

---

## 10. Deployment (Vercel)

1. Link your fork/repository to a Vercel project using `vercel.json` (`npm --prefix client run build`, output directory `client/dist`, serverless function `api/index.js`).
2. Configure `NODE_ENV=production`, `JWT_SECRET`, `OWNER_BOOTSTRAP_SECRET`, `TURSO_DATABASE_URL`, and `TURSO_AUTH_TOKEN` directly inside Vercel Project Environment Variables.
3. Deploy via Git integration or `vercel deploy --prod` and verify `/api/health`.

---

## 11. Known Limitations

- Live DNS, TLS, header, privacy, and redirect checks require public network reachability from the server runtime; unreachable or internal/SSRF-blocked hosts return `UNAVAILABLE` or `BLOCKED`.
- Breach Exposure Check and VirusTotal reputation enrichment depend on optional server API keys and report `UNAVAILABLE` when unconfigured.
- Sliding-window rate limiting runs per server instance in memory (serverless cold instances maintain independent window counters).
- Dependency notice: `npm audit --omit=dev` currently reports `semver` (root moderate advisory) and `react-router` / `react-router-dom` v6 advisories whose automated upgrade requires a breaking jump to `v7`.

---

## 12. Responsible Disclosure & Governance

- Security vulnerabilities should be reported privately according to [SECURITY.md](SECURITY.md) rather than public issue trackers.
- Automated tools are strictly intended for defensive evaluation on domains and systems you own or are explicitly authorized to assess.

---

## 13. License & Maintainer

- **License:** Distributed under the **ISC License** — see [`LICENSE`](LICENSE) and [`package.json`](package.json).
- **Organization / Brand:** PhantomXTrace (PXT) — **PXT DARVENA** (`PXT sec26`, Provided by Elliot PXT)
- **GitHub Profile:** [https://github.com/PXTsec26-xc](https://github.com/PXTsec26-xc)
- **Live Website:** [https://pxt-darvena.vercel.app/](https://pxt-darvena.vercel.app/)
