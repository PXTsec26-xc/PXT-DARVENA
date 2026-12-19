# Security Policy & Responsible Disclosure

PXTDARVENA (`PXT sec26`, Provided by Elliot PXT) is dedicated to maintaining high security standards across our application, API services, and network probes.

---

## Supported Versions

| Version | Supported |
| :--- | :---: |
| v2.0.x (Current Main) | :white_check_mark: |

---

## Reporting a Vulnerability

If you discover a security vulnerability or weakness within PXTDARVENA (such as an SSRF bypass, authentication flaw, or data handling issue):

1. **Do Not File a Public Issue**: Please do not publish security vulnerabilities in public GitHub issues or public forums.
2. **Disclosure Channel**: Submit a structured report via the in-app **`/contact`** disclosure composer (`PXT sec26 · Provided by Elliot PXT`) or private repository Security Advisories.
3. **Report Contents**:
   - Description of the vulnerability.
   - Steps to reproduce or Proof-of-Concept (PoC).
   - Potential security impact.
4. **Response Time**: The platform engineering team (`PXT sec26`) will review private security advisories promptly and coordinate remediation updates cleanly.

---

## Defensive Use & Scope

PXTDARVENA network tools enforce built-in Server-Side Request Forgery (SSRF) controls blocking loopback (`127.0.0.0/8`, `::1`), private IPv4 ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and cloud metadata services (`169.254.169.254`). All security assessments must be performed on authorized target infrastructure.
