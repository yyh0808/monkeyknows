# API Documentation

## Authentication

### Login

- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Body**: `{ "email": "user@example.com", "password": "password" }`
- **Response**: `{ "token": "jwt_token", "user": { ... } }`

### Register

- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Body**: `{ "username": "user", "email": "user@example.com", "password": "password" }`
- **Response**: `{ "token": "jwt_token", "user": { ... } }`

### Get User Profile

- **URL**: `/api/user/profile`
- **Method**: `GET`
- **Headers**: `Cookie: auth_token=...`
- **Response**:

  ```json
  {
    "user": { ... },
    "entries": [ ... ],
    "prs": [ ... ]
  }
  ```

### Upload Avatar

- **URL**: `/api/user/avatar`
- **Method**: `POST`
- **Body**: `FormData` with `avatar` file
- **Response**: `{ "success": true, "avatar_url": "/avatars/..." }`

## Wiki Entries

### Get Entry

- **URL**: `/api/entries/[slug]`
- **Method**: `GET`
- **Response**: Entry object with author details.

### Create Entry

- **URL**: `/api/entries`
- **Method**: `POST`
- **Headers**: `Cookie: auth_token=...`
- **Body**: Entry object
- **Response**:
  - **Admin**: `{ "success": true, "entry": { ... } }`
  - **User**: `{ "success": true, "prUrl": "https://github.com/..." }`

### Update Entry

- **URL**: `/api/entries/[slug]`
- **Method**: `PUT`
- **Headers**: `Cookie: auth_token=...`
- **Body**: Updated Entry object
- **Response**:
  - **Admin**: `{ "success": true, "entry": { ... } }`
  - **User**: `{ "success": true, "pr1Url": "...", "pr2Url": "..." }`

## Database Schema

### Users (SQLite/D1)

- `id`: UUID
- `username`: String
- `email`: String
- `role`: 'admin' | 'user'
- `avatar_url`: String
- ...

### Entries (MongoDB/JSON)

- `_id`: ObjectId/String
- `slug`: String (unique)
- `title`: String
- `sections`: Array of { title, content }
- `authorId`: String (User ID)
- `latestVersion`: Number
- ... (Expanded fields: language, type, etc.)

### User PRs (SQLite/D1)

- `id`: UUID
- `user_id`: String
- `pr_number`: Number
- `pr_url`: String
- `entry_slug`: String
- `action_type`: 'create' | 'update'
- `status`: 'open' | 'closed' | 'merged'
