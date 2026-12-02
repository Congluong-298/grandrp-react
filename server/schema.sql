-- GrandRP Unified SQL Schema (SQLite / PostgreSQL / MySQL compatible)

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(128) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  balance BIGINT NOT NULL DEFAULT 0,
  role VARCHAR(32) NOT NULL DEFAULT 'user',
  created_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS login_history (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  identifier VARCHAR(190),
  status VARCHAR(32) NOT NULL,
  login_source VARCHAR(32) NOT NULL DEFAULT 'web',
  user_agent TEXT,
  ip_address VARCHAR(64),
  created_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS shield_servers (
  id VARCHAR(64) PRIMARY KEY,
  owner_id VARCHAR(64),
  name VARCHAR(128) NOT NULL,
  code VARCHAR(64) NOT NULL UNIQUE,
  cdn_host VARCHAR(190) NOT NULL,
  cdn_url VARCHAR(255) NOT NULL,
  cdn_key VARCHAR(128) NOT NULL,
  master_key VARCHAR(128) NOT NULL,
  sync_secret VARCHAR(128) NOT NULL,
  origin_host VARCHAR(190) NOT NULL,
  origin_port VARCHAR(16) NOT NULL DEFAULT '30120',
  origin_proto VARCHAR(16) NOT NULL DEFAULT 'http',
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  strict_mode INTEGER NOT NULL DEFAULT 1,
  allowlist_mode INTEGER NOT NULL DEFAULT 0,
  require_citizen_token INTEGER NOT NULL DEFAULT 1,
  rate_limit_per_sec INTEGER NOT NULL DEFAULT 60,
  monthly_fee BIGINT NOT NULL DEFAULT 299000,
  valid_requests BIGINT NOT NULL DEFAULT 0,
  cache_hits BIGINT NOT NULL DEFAULT 0,
  blocked_requests BIGINT NOT NULL DEFAULT 0,
  cache_hit_rate DOUBLE PRECISION NOT NULL DEFAULT 100,
  created_at VARCHAR(64) NOT NULL,
  next_billing_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS shield_blocks (
  id VARCHAR(64) PRIMARY KEY,
  server_id VARCHAR(64) NOT NULL,
  ip VARCHAR(64) NOT NULL,
  path TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS topup_orders (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  code VARCHAR(64) NOT NULL UNIQUE,
  amount BIGINT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  provider VARCHAR(32) NOT NULL DEFAULT 'sepay',
  qr_url TEXT,
  created_at VARCHAR(64) NOT NULL,
  paid_at VARCHAR(64)
);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(128) PRIMARY KEY,
  setting_value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id VARCHAR(64) PRIMARY KEY,
  board_id VARCHAR(32) NOT NULL,
  rank_pos INTEGER NOT NULL,
  name VARCHAR(128) NOT NULL,
  sub VARCHAR(128),
  value BIGINT NOT NULL
);
