#!/bin/bash
set -e

# 配置
MONGO_URI="${MONGO_URI:-mongodb://192.168.10.72:27017}"
MONGO_DB="${MONGO_DB:-dev_wiki}"
PROJECT_ROOT="${1:-.}"

echo "MongoDB URI: $MONGO_URI"
echo "Database: $MONGO_DB"
echo "Project Root: $PROJECT_ROOT"
echo ""

# 检查文件是否存在
if [ ! -f "$PROJECT_ROOT/db.json" ]; then
    echo "Error: db.json not found at $PROJECT_ROOT/db.json"
    exit 1
fi

if [ ! -f "$PROJECT_ROOT/tutorials.json" ]; then
    echo "Error: tutorials.json not found at $PROJECT_ROOT/tutorials.json"
    exit 1
fi

# 导入 entries
echo "Importing entries..."
jq -c '.entries[]' "$PROJECT_ROOT/db.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=entries \
    --drop

# 导入 topics
echo "Importing topics..."
jq -c '.topics[]' "$PROJECT_ROOT/tutorials.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=topics \
    --drop

# 导入 articles
echo "Importing articles..."
jq -c '.articles[]' "$PROJECT_ROOT/tutorials.json" | mongoimport \
    --uri="$MONGO_URI" \
    --db="$MONGO_DB" \
    --collection=articles \
    --drop

echo ""
echo "Import completed!"
echo ""

# 显示统计
echo "Collection counts:"
mongosh "$MONGO_URI/$MONGO_DB" --quiet --eval "
print('entries: ' + db.entries.countDocuments());
print('topics: ' + db.topics.countDocuments());
print('articles: ' + db.articles.countDocuments());
"