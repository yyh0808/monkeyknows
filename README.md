# Dev Wiki Website

猴子都能懂的开发者百科 - A technical encyclopedia website for developers.

## Features

- 🔐 **User Authentication**: Secure login and registration with JWT tokens
- 📝 **Wiki Entries**: Create, edit, and version-control technical documentation
- 🔍 **Search**: Find entries by title, tags, or content
- 📚 **Version History**: Track changes and revert to previous versions
- 🎨 **Modern UI**: Built with Nuxt UI and Tailwind CSS

## Architecture

This project uses a dual-database architecture:

- **Authentication**: SQLite (local) / Cloudflare D1 (production)
- **Content**: JSON files (local) / MongoDB (production)

See [Database Architecture Documentation](./docs/DATABASE_ARCHITECTURE.md) for details.

## Prerequisites

- Node.js 18+ and npm
- (Optional) MongoDB for production content storage
- (Optional) Cloudflare account for D1 deployment

## Version Compatibility

> [!IMPORTANT]
> This project requires specific versions of Nuxt and Nuxt UI to ensure compatibility with Tailwind CSS v3.

- **Nuxt**: `^3.12.0`
- **Nuxt UI**: `^2.18.0`
- **Tailwind CSS**: `^3.4.1`

Do not upgrade to Nuxt 4 or Nuxt UI 4 without migrating to Tailwind v4 first.

## Getting Started

### 1. Clone and Install

```bash
git clone <repository-url>
cd dev-wiki-website
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# JWT Secret (REQUIRED - change this!)
JWT_SECRET=your-super-secret-jwt-key-change-this

# UI Config
NUXT_UI_COLOR_MODE=dark

# Database Configuration
# For local development, use these defaults:
AUTH_DB_TYPE=sqlite
AUTH_DB_PATH=./auth.db
CONTENT_DB_TYPE=json
```

### 3. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### 4. (Optional) Migrate Existing Data

If you have existing users in `db.json`:

```bash
npm run migrate
```

This will migrate users to SQLite while preserving entries/versions in `db.json`.

## Project Structure

```
.
├── server/
│   ├── api/              # API endpoints
│   │   ├── auth/        # Authentication endpoints
│   │   └── entries/     # Wiki entries endpoints
│   ├── db/              # Database schemas
│   │   └── schema.sql   # SQLite/D1 schema
│   └── utils/           # Database adapters
│       ├── sqliteDb.ts  # SQLite adapter
│       ├── d1Db.ts      # Cloudflare D1 adapter
│       ├── mongoDb.ts   # MongoDB adapter
│       ├── jsonDb.ts    # JSON file adapter
│       └── dbAdapter.ts # Database abstraction layer
├── pages/               # Nuxt pages
├── components/          # Vue components
├── stores/              # Pinia stores
└── docs/                # Documentation
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run migrate` - Migrate users from JSON to SQLite
- `npm run generate` - Generate static site

## Database Configuration

### Local Development (Default)

- **Auth**: SQLite database at `./auth.db`
- **Content**: JSON file at `./db.json`

No configuration required! Just run `npm run dev`.

### Production with MongoDB

Update `.env`:

```env
AUTH_DB_TYPE=sqlite  # or 'd1' for Cloudflare
CONTENT_DB_TYPE=mongodb
MONGODB_URI=mongodb://your-mongodb-uri
```

### Production with Cloudflare D1

See [D1 Deployment Guide](./docs/DATABASE_ARCHITECTURE.md#production-deployment) for instructions.

Quick setup:

```bash
./scripts/setup-d1.sh
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Entries

- `GET /api/entries/:slug` - Get entry by slug
- `POST /api/entries` - Create new entry (requires auth)
- `PUT /api/entries/:slug` - Update entry (requires auth)
- `GET /api/entries/:slug/history` - Get version history

## Deployment

### Cloudflare Pages (Recommended)

1. Build the project:

   ```bash
   npm run build
   ```

2. Set up D1 database:

   ```bash
   ./scripts/setup-d1.sh
   ```

3. Deploy:

   ```bash
   wrangler pages deploy .output/public
   ```

### Traditional Server

1. Build the project:

   ```bash
   npm run build
   ```

2. Start the production server:

   ```bash
   node .output/server/index.mjs
   ```

## Documentation

- [Database Architecture](./docs/DATABASE_ARCHITECTURE.md) - Detailed database design and setup
- [PLAN.md](./PLAN.md) - Original project architecture and planning

## Security Notes

- Always change the `JWT_SECRET` in production
- Use HTTPS in production (automatic with Cloudflare Pages)
- Passwords are hashed with bcrypt (10 salt rounds)
- Auth tokens stored in HTTPOnly cookies

## Troubleshooting

### SQLite Permission Errors

Ensure the application has write permissions:

```bash
chmod 644 auth.db  # If file exists
chmod 755 .        # For creating new file
```

### Database Connection Errors

Check your environment variables:

- Verify `MONGODB_URI` is correct (if using MongoDB)
- Ensure MongoDB server is running
- Check network/firewall settings

### Build Errors

Clear cache and reinstall:

```bash
rm -rf .nuxt node_modules
npm install
npm run dev
```

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.
