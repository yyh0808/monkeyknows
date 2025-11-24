# Database Architecture Documentation

## Overview

This project uses a dual-database architecture to optimize for different data types:

- **Authentication Data**: Uses SQL databases (SQLite locally, D1 in production)
- **Application Content**: Uses document databases (JSON files locally, MongoDB in production)

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                      │
└────────────┬────────────────────────────────┬───────────────┘
             │                                │
             ▼                                ▼
┌────────────────────────┐     ┌─────────────────────────────┐
│   Auth Database (SQL)  │     │  Content Database (NoSQL)   │
├────────────────────────┤     ├─────────────────────────────┤
│  Local: SQLite         │     │  Local: JSON Files          │
│  Production: D1        │     │  Production: MongoDB        │
└────────────────────────┘     └─────────────────────────────┘
```

## Database Selection

### Environment Variables

The application uses environment variables to determine which database adapter to use:

```env
# Authentication Database Type
AUTH_DB_TYPE=sqlite  # Options: 'sqlite' | 'd1'
AUTH_DB_PATH=./auth.db  # Only used for SQLite

# Content Database Type
CONTENT_DB_TYPE=json  # Options: 'json' | 'mongodb'
MONGODB_URI=mongodb://localhost:27017/monkey-knows-wiki  # Only used for MongoDB
```

### Database Adapters

#### Authentication Database

**SQLite Adapter** (`server/utils/sqliteDb.ts`)

- Used for local development
- Stored in `auth.db` file
- Fast, serverless, zero-configuration

**D1 Adapter** (`server/utils/d1Db.ts`)

- Used for production on Cloudflare
- Globally distributed SQL database
- Accessed via Cloudflare Workers binding

#### Content Database

**JSON Adapter** (`server/utils/jsonDb.ts`)

- Used for local development and testing
- Stored in `db.json` file
- Simple file-based storage

**MongoDB Adapter** (`server/utils/mongoDb.ts`)

- Used for production
- Flexible schema for entries and versions
- Excellent for document-based data

## Schema Design

### Users Table (SQL)

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### Entries Collection (MongoDB/JSON)

```typescript
interface Entry {
  _id: string
  slug: string
  title: string
  infobox?: any
  sections: { title: string; content: string }[]
  tags?: string[]
  author: string
  latestVersion: number
  createdAt: string
  updatedAt: string
}
```

### Versions Collection (MongoDB/JSON)

```typescript
interface Version {
  _id: string
  entry: string  // Reference to Entry._id
  version: number
  snapshot: any  // Full entry snapshot
  editor: string  // Reference to User.id
  changeLog: string
  createdAt: string
}
```

## API Usage

All API endpoints use the database abstraction layer (`server/utils/dbAdapter.ts`):

```typescript
import { authDb, contentDb, getD1AuthDb } from '~/server/utils/dbAdapter'

// For authentication endpoints
const db = getD1AuthDb(event) || authDb
const user = await db.users.findById(userId)

// For content endpoints
const entry = await contentDb.entries.findOne(e => e.slug === slug)
const versions = await contentDb.versions.find(v => v.entry === entryId)
```

## Migration

To migrate existing users from `db.json` to SQLite:

```bash
npm run migrate
```

This will:

1. Read users from `db.json`
2. Create SQLite database with proper schema
3. Insert all users into SQLite
4. Preserve original `db.json` for entries/versions

## Production Deployment

### Cloudflare D1 Setup

1. Install Wrangler CLI:

   ```bash
   npm install -g wrangler
   ```

2. Run the setup script:

   ```bash
   ./scripts/setup-d1.sh
   ```

3. Or manually:

   ```bash
   # Login to Cloudflare
   wrangler login
   
   # Create D1 database
   wrangler d1 create dev-wiki-auth
   
   # Update wrangler.toml with database_id
   
   # Create schema
   wrangler d1 execute dev-wiki-auth --file=./server/db/schema.sql
   
   # Set secrets
   wrangler secret put JWT_SECRET
   wrangler secret put MONGODB_URI
   ```

### MongoDB Setup

1. Set up MongoDB Atlas or self-hosted MongoDB
2. Configure connection string in environment variables
3. Ensure network access is properly configured

## Security Considerations

1. **Password Hashing**: All passwords are hashed using bcrypt with salt rounds
2. **JWT Tokens**: Secure token generation with configurable expiration
3. **HTTPOnly Cookies**: Auth tokens stored in HTTPOnly cookies to prevent XSS
4. **Database Access**: Separate databases for auth and content limits attack surface
5. **Environment Secrets**: Sensitive data stored in environment variables or secrets

## Performance Optimization

1. **Indexes**: Both users.email and users.username are indexed for fast lookups
2. **Connection Pooling**: MongoDB adapter uses connection pooling
3. **Async Operations**: All database operations are asynchronous
4. **Caching**: Consider adding Redis for session caching (future enhancement)

## Troubleshooting

### SQLite Issues

- Ensure write permissions for `auth.db` file
- Check file path is correct in `AUTH_DB_PATH`

### D1 Issues

- Verify `wrangler.toml` has correct `database_id`
- Ensure D1 binding name matches (`DB`)
- Check Cloudflare Workers logs for errors

### MongoDB Issues

- Verify connection string is correct
- Check network access rules in MongoDB Atlas
- Ensure database exists and user has proper permissions

## Future Enhancements

- [ ] Add Redis for session caching
- [ ] Implement read replicas for MongoDB
- [ ] Add database backup automation
- [ ] Implement audit logging
- [ ] Add database health checks
