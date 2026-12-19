/**
 * PXTDARVENA — Vercel Serverless Function Entrypoint (PXT sec26 · Provided by Elliot PXT)
 *
 * Re-exports the Express application as a Vercel serverless handler.
 * Persistent storage requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN
 * in Vercel Environment Variables; ephemeral /tmp SQLite is disallowed
 * in production by default.
 */

const app = require('../server/index');
module.exports = app;
