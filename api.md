# API Documentation

This document describes all API endpoints for the Dev Wiki website.

## Architecture

The API is split into two deployments:

- **Page Functions** (Nuxt server routes): Authentication and GitHub integration
- **Worker** (`dev-wiki-worker`): Database queries and content operations

**Worker Base URL**: Configure via `NUXT_PUBLIC_WORKER_API_URL` environment variable.

---

## Worker API (Database Operations)

### List Entries

- **URL**: `{WORKER_URL}/api/entries`
- **Method**: `GET`
- **Query Parameters**:
  - `locale`: Filter by language (default: `en`)
  - `category`: Filter by category
  - `tag`: Filter by tag
- **Response**: Array of entry objects

### Get Entry

- **URL**: `{WORKER_URL}/api/entries/:slug`
- **Method**: `GET`
- **Response**: Single entry object

### Search Entries

- **URL**: `{WORKER_URL}/api/entries/search`
- **Method**: `GET`
- **Query Parameters**:
  - `q`: Search query
  - `locale`: Filter by language
  - `category`: Filter by category
  - `tag`: Filter by tag
- **Response**: Array of search result objects with excerpts

### Create Entry

- **URL**: `{WORKER_URL}/api/entries`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:

  ```json
  {
    "title": "Entry Title",
    "slug": "entry-slug",
    "language": "en",
    "category": "Library",
    "tags": ["tag1", "tag2"],
    "sections": [
      {
        "id": "intro",
        "type": "introduction",
        "title": "Introduction",
        "content": "Markdown content...",
        "order": 1
      }
    ],
    "type": "Library",
    "license": "MIT",
    "version": "1.0.0",
    "documentationUrl": "https://...",
    "officialWebsiteUrl": "https://...",
    "authorId": "user-id"
  }
  ```

- **Response**:

  ```json
  {
    "success": true,
    "entry": { "_id": "...", "slug": "...", ... },
    "message": "Entry created successfully"
  }
  ```

### Edit Entry

- **URL**: `{WORKER_URL}/api/entries/:slug`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:

  ```json
  {
    "title": "Updated Title",
    "sections": [...],
    "tags": ["updated-tag"],
    "changeLog": "Description of changes",
    "editorId": "user-id"
  }
  ```

- **Response**:

  ```json
  {
    "success": true,
    "entry": { "_id": "...", "slug": "...", ... },
    "message": "Entry updated successfully"
  }
  ```

### Get Categories

- **URL**: `{WORKER_URL}/api/categories`
- **Method**: `GET`
- **Response**:

  ```json
  [
    { "slug": "library", "name": "Library", "count": 42 },
    { "slug": "framework", "name": "Framework", "count": 28 }
  ]
  ```

---

## Page Functions API (Authentication)

### Login

- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Body**:

  ```json
  {
    "email": "user@example.com",
    "password": "password"
  }
  ```

- **Response**:

  ```json
  {
    "token": "jwt_token",
    "user": { "id": "...", "username": "...", "email": "...", "role": "user" }
  }
  ```

### Register

- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Body**:

  ```json
  {
    "username": "user",
    "email": "user@example.com",
    "password": "password"
  }
  ```

- **Response**:

  ```json
  {
    "token": "jwt_token",
    "user": { "id": "...", "username": "...", "email": "...", "role": "user" }
  }
  ```

### Get User Profile

- **URL**: `/api/user/profile`
- **Method**: `GET`
- **Headers**: `Cookie: auth_token=...` or `Authorization: Bearer <token>`
- **Response**:

  ```json
  {
    "user": {
      "id": "...",
      "username": "...",
      "email": "...",
      "role": "user|admin",
      "avatar_url": "..."
    },
    "entries": [ ... ],
    "prs": [
      {
        "id": "...",
        "pr_number": 123,
        "pr_url": "https://github.com/...",
        "entry_slug": "...",
        "action_type": "create",
        "status": "open|closed|merged"
      }
    ]
  }
  ```

### Upload Avatar

- **URL**: `/api/user/avatar`
- **Method**: `POST`
- **Headers**: `Cookie: auth_token=...`
- **Body**: `FormData` with `avatar` file
- **Response**:

  ```json
  {
    "success": true,
    "avatar_url": "/avatars/..."
  }
  ```

---

## Wiki Entries

### List Entries

- **URL**: `/api/entries`
- **Method**: `GET`
- **Query Parameters**:
  - `language`: Filter by language (e.g., `en`, `zh`)
  - `category`: Filter by category
  - `tags`: Filter by tags (comma-separated)
  - `search`: Search query
- **Response**: Array of entry objects

### Get Entry

- **URL**: `/api/entries/[slug]`
- **Method**: `GET`
- **Response**: Entry object with author details

### Create Entry

- **URL**: `/api/entries`
- **Method**: `POST`
- **Headers**: `Cookie: auth_token=...` or `Authorization: Bearer <token>`
- **Body**: Entry object (see schema below)
- **Behavior**:
  - **Admin users**: Entry is created immediately in KV/database
  - **Regular users**: GitHub PR is created for review
- **Response**:
  - **Admin**:

    ```json
    {
      "success": true,
      "entry": { "_id": "...", "slug": "...", ... },
      "message": "Entry created successfully"
    }
    ```

  - **User**:

    ```json
    {
      "success": true,
      "prUrl": "https://github.com/.../pull/123",
      "message": "Pull Request created for review"
    }
    ```

### Update Entry (Not Currently Implemented)

- **URL**: `/api/entries/[slug]`
- **Method**: `PUT`
- **Note**: Entry editing is currently not in scope. Only creation is supported.

---

## GitHub Integration

### Webhook (GitHub Actions Callback)

- **URL**: `/api/github/webhook`
- **Method**: `POST`
- **Headers**:
  - `X-GitHub-Webhook-Secret`: Webhook secret for authentication
- **Body**:

  ```json
  {
    "pr_number": 123,
    "pr_url": "https://github.com/.../pull/123",
    "action": "create",
    "merged_by": "github_username",
    "entry_data": { ... },
    "merged_at": "2025-11-28T12:00:00Z"
  }
  ```

- **Purpose**: Called by GitHub Actions after a PR is merged to update PR status in database
- **Note**: KV updates are now handled directly by GitHub Actions workflow

---

## Database Schemas

### Users (SQLite/D1)

```typescript
interface User {
  id: string                    // UUID
  username: string
  email: string
  password_hash: string
  role: 'admin' | 'user'        // User role
  avatar_url?: string           // Avatar URL (from R2)
  created_at: string            // ISO date
  updated_at: string
  last_login?: string
}
```

### Entries (KV/MongoDB)

```typescript
interface Entry {
  _id?: string                  // Auto-generated
  slug: string                  // Unique identifier
  title: string
  language: string              // e.g., 'en', 'zh', 'fr'
  category: string              // e.g., 'General', 'Library'
  tags: string[]
  
  // Structured metadata
  type?: string                 // e.g., 'Library', 'Framework'
  author?: string               // Original author name
  license?: string              // e.g., 'MIT', 'Apache-2.0'
  version?: string
  stars?: number
  documentationUrl?: string
  officialWebsiteUrl?: string
  forumUrl?: string
  tutorialVideoUrl?: string
  reliabilityIndex?: number     // 1-10
  securityRisk?: string         // 'Low', 'Medium', 'High'
  applicableScenarios?: string[]
  comparison?: string[]         // Similar tools
  dependencyTopology?: string[]
  
  // Content sections
  sections: Section[]
  
  // Meta
  authorId: string              // User ID who created
  views: number
  latestVersion: number
  createdAt: string
  updatedAt: string
}

interface Section {
  id: string
  type: 'introduction' | 'features' | 'installation' | 'usage' | 
        'api' | 'examples' | 'troubleshooting' | 'faq' | 'custom'
  title: string
  content: string               // Markdown
  order: number
  required?: boolean
}
```

### User PRs (SQLite/D1)

```typescript
interface UserPR {
  id: string                    // UUID
  user_id: string               // User ID
  pr_number: number             // GitHub PR number
  pr_url: string                // Full PR URL
  entry_slug: string            // Associated entry slug
  action_type: 'create' | 'update'
  status: 'open' | 'closed' | 'merged'
  created_at: string
  updated_at: string
}
```

### Versions (KV/MongoDB)

```typescript
interface Version {
  _id?: string
  entry: string                 // Entry ID
  version: number
  snapshot: any                 // Full entry snapshot
  editor: string                // User ID
  changeLog?: string
  createdAt: string
}
```

---

## Workflow Diagrams

### Creating a New Entry

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │
       │ POST /api/entries
       │ (with entry data)
       ▼
┌──────────────────┐
│  Check user role │
└────────┬─────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐  ┌────────┐
│ Admin  │  │  User  │
└───┬────┘  └───┬────┘
    │           │
    │           │ Create PR via
    │           │ GitHubService
    │           ▼
    │      ┌──────────┐
    │      │ GitHub PR│
    │      └────┬─────┘
    │           │
    │           │ Wait for review
    │           │ & merge
    │           ▼
    │      ┌──────────┐
    │      │  Action  │
    │      │ Workflow │
    │      └────┬─────┘
    │           │
    ▼           ▼
┌─────────────────────┐
│  Update KV Data     │
└─────────────────────┘
```

---

## Environment Variables

See `.env.example` for all required environment variables.

### Critical Variables for GitHub Integration

- `GITHUB_PAT`: Personal Access Token (needs `repo` + `workflow` scopes)
- `GITHUB_REPO_OWNER`: GitHub username or organization
- `GITHUB_REPO_NAME`: Repository name (e.g., `monkeyknows`)
- `GITHUB_WEBHOOK_SECRET`: Secret for webhook authentication

---

## Error Codes

| Status Code | Meaning |
|------------|---------|
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists (e.g., duplicate slug) |
| 500 | Internal Server Error - Server-side error |
