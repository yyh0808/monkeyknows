/**
 * Authentication utilities for Cloudflare D1 + KV
 */
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'crypto'
import type { H3Event } from 'h3'

// =====================================================
// Types
// =====================================================

// Stub for Cloudflare KVNamespace if not available globally
interface KVNamespace {
  get(key: string, options?: any): Promise<string | null>;
  put(key: string, value: string, options?: any): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface User {
  id: string
  username: string
  email: string
  password: string | null
  role: 'admin' | 'user'
  avatar_url: string | null
  email_verified: number
  oauth_provider: string | null
  oauth_provider_id: string | null
  last_login_at: string | null
  login_count: number
  created_at: string
  updated_at: string
}

export interface RefreshToken {
  id: string
  user_id: string
  token_hash: string
  device_info: string | null
  ip_address: string | null
  expires_at: string
  revoked: number
  created_at: string
  last_used_at: string | null
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface EmailCode {
  code: string
  expires_at: number
  attempts: number
}

export interface OAuthState {
  provider: string
  redirect_url: string
  created_at: number
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Generate UUID v4
 */
export function generateUUID(): string {
  return crypto.randomUUID()
}

/**
 * Hash a string with SHA256
 */
export function sha256(str: string): string {
  return createHash('sha256').update(str).digest('hex')
}

/**
 * Generate a random token
 */
export function generateRandomToken(length = 32): string {
  return randomBytes(length).toString('hex')
}

/**
 * Generate a 6-digit email verification code
 */
export function generateEmailCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * Get client IP address
 */
export function getClientIP(event: H3Event): string {
  const headers = getHeaders(event)
  return headers['cf-connecting-ip'] ||
    headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    headers['x-real-ip'] ||
    '127.0.0.1'
}

/**
 * Get user agent
 */
export function getUserAgent(event: H3Event): string {
  return getHeader(event, 'user-agent') || 'unknown'
}

// =====================================================
// KV Operations
// =====================================================

/**
 * Get Cloudflare KV namespace
 */
export function getKV(event: H3Event): KVNamespace | null {
  try {
    const env = event.context.cloudflare?.env
    return env?.AUTH_KV || null
  } catch {
    return null
  }
}

/**
 * Store email verification code in KV
 */
export async function storeEmailCode(
  kv: KVNamespace,
  email: string,
  ttlSeconds = 600
): Promise<string> {
  const code = generateEmailCode()
  const data: EmailCode = {
    code,
    expires_at: Date.now() + ttlSeconds * 1000,
    attempts: 0
  }
  await kv.put(`email_code:${email}`, JSON.stringify(data), { expirationTtl: ttlSeconds })
  return code
}

/**
 * Verify email code from KV
 */
export async function verifyEmailCode(
  kv: KVNamespace,
  email: string,
  code: string
): Promise<{ valid: boolean; error?: string }> {
  const key = `email_code:${email}`
  const dataStr = await kv.get(key)

  if (!dataStr) {
    return { valid: false, error: 'Code expired or not found' }
  }

  const data: EmailCode = JSON.parse(dataStr)

  // Check expiration
  if (Date.now() > data.expires_at) {
    await kv.delete(key)
    return { valid: false, error: 'Code expired' }
  }

  // Check attempts (max 5)
  if (data.attempts >= 5) {
    await kv.delete(key)
    return { valid: false, error: 'Too many attempts' }
  }

  // Verify code
  if (data.code !== code) {
    data.attempts++
    await kv.put(key, JSON.stringify(data), { expirationTtl: 600 })
    return { valid: false, error: 'Invalid code' }
  }

  // Success - delete the code
  await kv.delete(key)
  return { valid: true }
}

/**
 * Store OAuth state in KV
 */
export async function storeOAuthState(
  kv: KVNamespace,
  provider: string,
  redirectUrl: string,
  ttlSeconds = 600
): Promise<string> {
  const state = generateRandomToken(32)
  const data: OAuthState = {
    provider,
    redirect_url: redirectUrl,
    created_at: Date.now()
  }
  await kv.put(`oauth_state:${state}`, JSON.stringify(data), { expirationTtl: ttlSeconds })
  return state
}

/**
 * Verify and consume OAuth state
 */
export async function verifyOAuthState(
  kv: KVNamespace,
  state: string
): Promise<OAuthState | null> {
  const key = `oauth_state:${state}`
  const dataStr = await kv.get(key)

  if (!dataStr) {
    return null
  }

  // Delete state after verification (one-time use)
  await kv.delete(key)

  return JSON.parse(dataStr) as OAuthState
}

/**
 * Rate limiting using KV
 */
export async function checkRateLimit(
  kv: KVNamespace,
  identifier: string,
  action: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const key = `rate_limit:${identifier}:${action}`
  const dataStr = await kv.get(key)
  const now = Date.now()

  let data = dataStr ? JSON.parse(dataStr) : { count: 0, reset_at: now + windowSeconds * 1000 }

  // Reset if window expired
  if (now > data.reset_at) {
    data = { count: 0, reset_at: now + windowSeconds * 1000 }
  }

  const allowed = data.count < maxAttempts
  const remaining = Math.max(0, maxAttempts - data.count - 1)

  if (allowed) {
    data.count++
    const ttl = Math.ceil((data.reset_at - now) / 1000)
    await kv.put(key, JSON.stringify(data), { expirationTtl: ttl })
  }

  return { allowed, remaining, resetAt: data.reset_at }
}

// =====================================================
// Token Operations
// =====================================================

/**
 * Generate access and refresh token pair
 */
export async function generateTokenPair(
  db: D1Database,
  user: User,
  event: H3Event,
  jwtSecret: string,
  accessExpiresIn = 900,      // 15 minutes
  refreshExpiresIn = 604800   // 7 days
): Promise<TokenPair> {
  // Generate access token
  const accessToken = jwt.sign(
    {
      id: user.id,
      role: user.role,
      email_verified: user.email_verified === 1
    },
    jwtSecret,
    { expiresIn: accessExpiresIn }
  )

  // Generate refresh token
  const refreshToken = generateRandomToken(64)
  const refreshTokenHash = sha256(refreshToken)

  // Store refresh token in D1
  const tokenId = generateUUID()
  const now = new Date().toISOString()
  const expiresAt = new Date(Date.now() + refreshExpiresIn * 1000).toISOString()

  await db.prepare(`
    INSERT INTO refresh_tokens (id, user_id, token_hash, device_info, ip_address, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    tokenId,
    user.id,
    refreshTokenHash,
    getUserAgent(event),
    getClientIP(event),
    expiresAt,
    now
  ).run()

  return {
    accessToken,
    refreshToken,
    expiresIn: accessExpiresIn
  }
}

/**
 * Verify and refresh tokens
 */
export async function refreshTokenPair(
  db: D1Database,
  refreshToken: string,
  event: H3Event,
  jwtSecret: string,
  accessExpiresIn = 900,
  refreshExpiresIn = 604800
): Promise<TokenPair | null> {
  const tokenHash = sha256(refreshToken)
  const now = new Date().toISOString()

  // Find valid refresh token
  const result = (await db.prepare(`
    SELECT rt.*, u.id as user_id, u.username, u.email, u.role, u.email_verified
    FROM refresh_tokens rt
    JOIN users u ON rt.user_id = u.id
    WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > ?
  `).bind(tokenHash, now).first()) as any

  if (!result) {
    return null
  }

  // Revoke old token
  await db.prepare(`
    UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?
  `).bind(tokenHash).run()

  // Generate new token pair
  const user: User = {
    id: result.user_id as string,
    username: result.username as string,
    email: result.email as string,
    password: null,
    role: result.role as 'admin' | 'user',
    avatar_url: null,
    email_verified: result.email_verified as number,
    oauth_provider: null,
    oauth_provider_id: null,
    last_login_at: null,
    login_count: 0,
    created_at: '',
    updated_at: ''
  }

  return generateTokenPair(db, user, event, jwtSecret, accessExpiresIn, refreshExpiresIn)
}

/**
 * Revoke all refresh tokens for a user
 */
export async function revokeAllTokens(db: D1Database, userId: string): Promise<void> {
  await db.prepare(`
    UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?
  `).bind(userId).run()
}

/**
 * Revoke a specific refresh token
 */
export async function revokeToken(db: D1Database, refreshToken: string): Promise<void> {
  const tokenHash = sha256(refreshToken)
  await db.prepare(`
    UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?
  `).bind(tokenHash).run()
}

/**
 * Clean up expired tokens (can be run periodically)
 */
export async function cleanupExpiredTokens(db: D1Database): Promise<number> {
  const now = new Date().toISOString()
  const result = await db.prepare(`
    DELETE FROM refresh_tokens WHERE expires_at < ? OR revoked = 1
  `).bind(now).run()
  return (result as any).meta.changes || 0
}

// =====================================================
// User Operations
// =====================================================

/**
 * Find user by email
 */
export async function findUserByEmail(db: D1Database, email: string): Promise<User | null> {
  return db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first() as Promise<User | null>
}

/**
 * Find user by username
 */
export async function findUserByUsername(db: D1Database, username: string): Promise<User | null> {
  return db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first() as Promise<User | null>
}

/**
 * Find user by OAuth provider
 */
export async function findUserByOAuth(
  db: D1Database,
  provider: string,
  providerId: string
): Promise<User | null> {
  return db.prepare(
    'SELECT * FROM users WHERE oauth_provider = ? AND oauth_provider_id = ?'
  ).bind(provider, providerId).first() as Promise<User | null>
}

/**
 * Create a new user
 */
export async function createUser(
  db: D1Database,
  data: {
    username: string
    email: string
    password?: string
    oauth_provider?: string
    oauth_provider_id?: string
    avatar_url?: string
    email_verified?: boolean
  }
): Promise<User> {
  const id = generateUUID()
  const now = new Date().toISOString()
  const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : null

  await db.prepare(`
    INSERT INTO users (id, username, email, password, role, avatar_url, email_verified, oauth_provider, oauth_provider_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'user', ?, ?, ?, ?, ?, ?)
  `).bind(
    id,
    data.username,
    data.email,
    hashedPassword,
    data.avatar_url || null,
    data.email_verified ? 1 : 0,
    data.oauth_provider || null,
    data.oauth_provider_id || null,
    now,
    now
  ).run()

  return findUserByEmail(db, data.email) as Promise<User>
}

/**
 * Update user's last login
 */
export async function updateLastLogin(db: D1Database, userId: string): Promise<void> {
  const now = new Date().toISOString()
  await db.prepare(`
    UPDATE users SET last_login_at = ?, login_count = login_count + 1, updated_at = ? WHERE id = ?
  `).bind(now, now, userId).run()
}

/**
 * Verify user password
 */
export async function verifyPassword(user: User, password: string): Promise<boolean> {
  if (!user.password) return false
  return bcrypt.compare(password, user.password)
}

/**
 * Update user password
 */
export async function updatePassword(db: D1Database, userId: string, newPassword: string): Promise<void> {
  const hashedPassword = await bcrypt.hash(newPassword, 10)
  const now = new Date().toISOString()
  await db.prepare(`
    UPDATE users SET password = ?, updated_at = ? WHERE id = ?
  `).bind(hashedPassword, now, userId).run()
}

/**
 * Mark email as verified
 */
export async function markEmailVerified(db: D1Database, userId: string): Promise<void> {
  const now = new Date().toISOString()
  await db.prepare(`
    UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?
  `).bind(now, userId).run()
}

// =====================================================
// Admin Check
// =====================================================

/**
 * Check if user is admin
 */
export function isAdmin(user: User): boolean {
  return user.role === 'admin'
}

// =====================================================
// Captcha Verification
// =====================================================

/**
 * Verify slider captcha token
 * In production, you might want to implement more sophisticated verification
 */
export function verifyCaptchaToken(token: string): boolean {
  try {
    const decoded = atob(token)
    const [timestamp, , puzzleX] = decoded.split(':')

    // Check timestamp (valid for 5 minutes)
    const tokenTime = parseInt(timestamp)
    const now = Date.now()
    if (now - tokenTime > 5 * 60 * 1000) {
      return false
    }

    // Check puzzle position is reasonable (30-80%)
    const px = parseInt(puzzleX)
    if (px < 30 || px > 80) {
      return false
    }

    return true
  } catch {
    return false
  }
}
