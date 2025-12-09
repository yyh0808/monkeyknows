/**
 * Type definitions for Dev Wiki Worker
 */

// Cloudflare Email Sending types
export interface EmailAddress {
    email: string
    name?: string
}

export interface EmailMessage {
    to: EmailAddress[]
    from: EmailAddress
    replyTo?: EmailAddress[]
    subject: string
    text?: string
    html?: string
}

export interface EmailSender {
    send(message: EmailMessage): Promise<void>
}

// Environment bindings
export interface Env {
    // KV Namespaces
    CONTENT_KV: KVNamespace
    AUTH_KV: KVNamespace
    
    // D1 Database
    DB: D1Database
    
    // Email Sending
    SEND_EMAIL: EmailSender
    
    // Environment variables
    ALLOWED_ORIGINS?: string
    JWT_SECRET?: string
    TUNNEL_DB_URL?: string
    SENDER_EMAIL?: string
    SENDER_NAME?: string
    CONTACT_EMAIL?: string
    EMAIL_FORWARD?: string
    TURNSTILE_SECRET_KEY?: string
}

// Verification code stored in KV
export interface EmailCode {
    code: string
    purpose: 'register' | 'reset_password'
    expires_at: number
    attempts: number
}

// Rate limit data stored in KV
export interface RateLimitData {
    count: number
    reset_at: number
}

// Contact form submission
export interface ContactFormData {
    name: string
    email: string
    subject: string
    message: string
    turnstileToken?: string
}

