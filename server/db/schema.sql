-- =====================================================
-- Dev Wiki Authentication Database Schema (Cloudflare D1)
-- Version: 2.0
-- Description: Complete authentication system with OAuth support
-- =====================================================

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                              -- UUID v4
  username TEXT UNIQUE NOT NULL,                    -- Unique username
  email TEXT UNIQUE NOT NULL,                       -- Unique email address
  password TEXT,                                    -- bcrypt hashed password (nullable for OAuth users)
  role TEXT NOT NULL DEFAULT 'user',                -- user | admin | moderator
  avatar_url TEXT,                                  -- User avatar URL
  email_verified INTEGER NOT NULL DEFAULT 0,        -- 0 = not verified, 1 = verified
  oauth_provider TEXT,                              -- github | google | null for email users
  oauth_provider_id TEXT,                           -- Provider's user ID
  last_login_at TEXT,                               -- Last login timestamp ISO8601
  login_count INTEGER NOT NULL DEFAULT 0,           -- Total login count
  created_at TEXT NOT NULL,                         -- Account creation timestamp
  updated_at TEXT NOT NULL                          -- Last update timestamp
);

-- Indexes for users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_oauth ON users(oauth_provider, oauth_provider_id);

-- Refresh tokens table for JWT rotation
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id TEXT PRIMARY KEY,                              -- UUID v4
  user_id TEXT NOT NULL,                            -- Reference to users.id
  token_hash TEXT NOT NULL,                         -- SHA256 hash of refresh token
  device_info TEXT,                                 -- User agent / device identifier
  ip_address TEXT,                                  -- Client IP address
  expires_at TEXT NOT NULL,                         -- Expiration timestamp ISO8601
  revoked INTEGER NOT NULL DEFAULT 0,               -- 0 = active, 1 = revoked
  created_at TEXT NOT NULL,                         -- Token creation timestamp
  last_used_at TEXT,                                -- Last token usage timestamp
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for refresh_tokens table
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);

-- Login attempts table for rate limiting and security
CREATE TABLE IF NOT EXISTS login_attempts (
  id TEXT PRIMARY KEY,                              -- UUID v4
  identifier TEXT NOT NULL,                         -- Email or IP address
  attempt_type TEXT NOT NULL,                       -- email | ip
  success INTEGER NOT NULL DEFAULT 0,               -- 0 = failed, 1 = success
  ip_address TEXT,                                  -- Client IP address
  user_agent TEXT,                                  -- Client user agent
  created_at TEXT NOT NULL                          -- Attempt timestamp
);

-- Index for login_attempts
CREATE INDEX IF NOT EXISTS idx_login_attempts_identifier ON login_attempts(identifier, created_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address, created_at);

-- Password reset tokens table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,                              -- UUID v4
  user_id TEXT NOT NULL,                            -- Reference to users.id
  token_hash TEXT NOT NULL,                         -- SHA256 hash of reset token
  expires_at TEXT NOT NULL,                         -- Expiration timestamp (15 min)
  used INTEGER NOT NULL DEFAULT 0,                  -- 0 = unused, 1 = used
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Index for password_reset_tokens
CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_hash ON password_reset_tokens(token_hash);

-- =====================================================
-- KV Namespace Keys Structure (Reference)
-- =====================================================
--
-- EMAIL_CODES KV:
--   Key: "email_code:{email}"
--   Value: JSON { code: string, expires_at: number, attempts: number }
--   TTL: 10 minutes
--
-- OAUTH_STATE KV:
--   Key: "oauth_state:{state}"
--   Value: JSON { provider: string, redirect_url: string, created_at: number }
--   TTL: 10 minutes
--
-- JWT_PUBLIC_KEYS KV:
--   Key: "jwt_public_key:{kid}"
--   Value: JSON { key: string, algorithm: string }
--   TTL: 24 hours
--
-- RATE_LIMIT KV:
--   Key: "rate_limit:{identifier}:{action}"
--   Value: JSON { count: number, reset_at: number }
--   TTL: 1 hour
--
-- =====================================================
