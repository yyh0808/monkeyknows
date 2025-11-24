#!/bin/bash

# Cloudflare D1 Setup Script
# This script helps you set up D1 database for production authentication

echo "🚀 Setting up Cloudflare D1 Database for dev-wiki-website"
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler CLI is not installed."
    echo "📦 Install it with: npm install -g wrangler"
    exit 1
fi

echo "🔐 Logging in to Cloudflare..."
wrangler login

echo ""
echo "🗄️  Creating D1 database..."
wrangler d1 create dev-wiki-auth

echo ""
echo "📋 Please copy the database_id from the output above and update wrangler.toml"
echo ""
read -p "Press Enter after updating wrangler.toml with the database_id..."

echo ""
echo "🏗️  Creating users table..."
wrangler d1 execute dev-wiki-auth --file=./server/db/schema.sql

echo ""
echo "✅ D1 database setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Set secrets:"
echo "   wrangler secret put JWT_SECRET"
echo "   wrangler secret put MONGODB_URI"
echo "2. Deploy to Cloudflare Pages:"
echo "   npm run build"
echo "   wrangler pages deploy .output/public"
echo ""
