# R2 Bucket and D1 Database Initialization Guide

## Overview

This guide explains how to initialize the R2 bucket and D1 database for the image upload functionality.

## Prerequisites

- Cloudflare account with R2 and D1 access
- `wrangler` CLI installed and authenticated
- R2 bucket `dev-wiki-file` already created

## Step 1: Apply D1 Migration

Run the following command to create the `entry_images` table in your D1 database:

```bash
wrangler d1 execute dev-wiki-auth --file=server/db/schema-images.sql
```

This will create the table with the following structure:

- `id`: Auto-increment primary key
- `entry_slug`: The wiki entry slug
- `user_id`: Foreign key to users table
- `image_url`: Public URL of the image
- `r2_key`: R2 object key
- `file_name`: Original filename
- `file_size`: File size in bytes
- `mime_type`: MIME type (e.g., image/jpeg)
- `uploaded_at`: Timestamp

## Step 2: Configure R2 Public Access (Optional)

If you want images to be publicly accessible via a custom domain:

1. **Set up R2 custom domain** in Cloudflare dashboard:
   - Go to R2 → `dev-wiki-file` → Settings → Public Access
   - Enable public access and configure custom domain

2. **Update the image URL in the API**:
   - Edit `server/api/entries/upload-image.post.ts`
   - Replace `https://dev-wiki-file.your-domain.com` with your actual R2 public domain

## Step 3: Set CORS Policy (if needed)

If you need to access images from the browser with different origins:

Create `cors.json`:

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

Apply CORS:

```bash
wrangler r2 bucket cors put dev-wiki-file --config cors.json
```

## Step 4: Deploy to Cloudflare Pages

The R2 bucket binding is already configured in `wrangler.toml`:

```toml
[[r2_buckets]]
binding = "IMAGES_BUCKET"
bucket_name = "dev-wiki-file"
```

When you deploy to Cloudflare Pages, the binding will be automatically applied.

## Step 5: Test Image Upload

1. **Local Development**:

   ```bash
   npm run dev
   ```

2. **Navigate to** `/editor` (must be logged in)

3. **Click "Upload Image"** button above any section's textarea

4. **Select an image** (max 5MB)

5. **Verify** the markdown image syntax is inserted

## Verification

### Check D1 Table

```bash
wrangler d1 execute dev-wiki-auth --command "SELECT * FROM entry_images LIMIT 10"
```

### Check R2 Objects

```bash
wrangler r2 object list dev-wiki-file --prefix images/
```

## Troubleshooting

### Issue: "R2 bucket not configured"

- Ensure `wrangler.toml` has the R2 bucket binding
- Redeploy to Cloudflare Pages

### Issue: "Failed to upload image"

- Check file size (must be < 5MB)
- Verify user is authenticated
- Check browser console for detailed error

### Issue: Images not displaying

- Verify R2 public access is enabled
- Check the image URL format in the API response
- Update the domain in `upload-image.post.ts`

## File Structure

```
images/
└── {YYYY}/
    └── {MM}/
        └── {DD}/
            └── {uuid}.{ext}
```

Example: `images/2025/11/27/a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg`
