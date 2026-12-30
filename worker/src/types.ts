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

// VPC Service Binding - Fetcher 接口
export interface Fetcher {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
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

    // VPC Service Binding (用于访问 Cloudflare Tunnel 内的服务)
    VPC_SERVICE?: Fetcher

    // Environment variables
    ALLOWED_ORIGINS?: string
    JWT_SECRET?: string
    TUNNEL_DB_URL?: string
    SENDER_EMAIL?: string
    SENDER_NAME?: string
    CONTACT_EMAIL?: string
    EMAIL_FORWARD?: string
    TURNSTILE_SECRET_KEY?: string

    // Webserver API (通过 CF Tunnel 访问内网 MongoDB)
    WEBSERVER_API_URL?: string       // VPC 内部地址，如: http://vpc.monkeyknows.wiki
    WEBSERVER_API_READ_KEY?: string  // 只读 API 密钥
    WEBSERVER_API_WRITE_KEY?: string // 写入 API 密钥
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

