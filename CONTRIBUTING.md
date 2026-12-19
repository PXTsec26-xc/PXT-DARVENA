# Contributing to PXTDARVENA

Thank you for your interest in contributing to **PXTDARVENA** (`PXT sec26 · Provided by Elliot PXT`)! We welcome bug reports, feature enhancements, documentation improvements, and security research.

---

## 1. Code of Conduct & Principles

When contributing to PXTDARVENA, please adhere to our core project principles:
- **Evidence-First**: All security analysis features must rely on verified empirical telemetry. Never introduce fake metrics or simulated vulnerability findings.
- **Defensive & Responsible**: Features must support authorized security assessment, privacy research, and defensive threat modeling.
- **SSRF Safety**: Ensure network probe services enforce strict input validation via `ssrfGuard.js`.

---

## 2. Getting Started

1. **Fork & Clone**:
   ```bash
   git clone https://github.com/PXTsec26-xc/PXT-DARVENA.git
   cd PXT-DARVENA
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   cd client
   npm install
   cd ..
   ```

3. **Create a Feature Branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

---

## 3. Pull Request Guidelines

Before submitting a Pull Request (PR):
1. **Verify Production Build**: Ensure `npm run build` inside `client/` completes with zero errors.
2. **Verify Server Initialization**: Ensure Express server initializes cleanly (`npm run server`).
3. **Check Security**: Do not commit `.env` files, API keys, credentials, or local SQLite database files (`server/data/*.db`).
4. **Descriptive Commit Messages**: Use clear commit messages (e.g. `feat: add DNSSEC verification to dnsService`).

---

## 4. Platform Attribution

**PXTDARVENA** · **PXT sec26** · **Provided by Elliot PXT**

For platform inquiries or disclosures, use the in-app **`/contact`** channel.
