export interface User {
  id: string
  username: string
  email: string
  password_hash?: string
  email_verified?: number
  oauth_provider?: string | null
  oauth_provider_id?: string | null
  avatar_url?: string | null
  role: 'user' | 'editor' | 'admin'
  created_at: string
  updated_at?: string
  last_login_at?: string | null
}

export interface RefreshToken {
  id: string
  user_id: string
  token_hash: string
  expires_at: string
  revoked: number
  created_at: string
}

export interface UserPR {
  id: string
  user_id: string
  pr_number: number
  pr_url: string
  entry_slug: string
  action_type: 'create' | 'edit'
  status: 'open' | 'merged' | 'closed'
  created_at: string
  updated_at?: string
}
