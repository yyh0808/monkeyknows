#!/bin/bash

# Create tsconfig.app.json before build
echo "Creating .nuxt/tsconfig.app.json..."
mkdir -p .nuxt
cat > .nuxt/tsconfig.app.json << 'EOF'
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "composite": true,
    "types": []
  },
  "include": [
    "../**/*",
    "../.nuxt/nuxt.d.ts"
  ],
  "exclude": [
    "../node_modules",
    "../.nuxt",
    "../dist"
  ]
}
EOF

# Run nuxt build
echo "Running nuxt build..."
npx nuxi build
