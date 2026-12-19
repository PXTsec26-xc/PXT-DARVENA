-- Migration 004: Admin Roles, Index, and System Configuration Table
-- Adds role index for efficient role-based queries and a system_config table
-- for tracking one-time bootstrap status.

-- Efficient lookup of users by role (owner/developer admin queries)
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- System configuration key-value store for server-side state flags
CREATE TABLE IF NOT EXISTS system_config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Track whether the owner bootstrap has been completed
INSERT OR IGNORE INTO system_config (key, value) VALUES ('owner_bootstrapped', 'false');
