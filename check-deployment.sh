#!/bin/bash

# Dev Wiki 部署状态检查脚本
# 快速检查所有服务是否正常运行

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "======================================"
echo "Dev Wiki 部署状态检查"
echo "======================================"

# 1. 检查 MongoDB
echo -e "\n${YELLOW}[1/5] 检查 MongoDB${NC}"
if mongosh mongodb://localhost:27017/monkey-knows-wiki --eval "db.tutorials_topics.countDocuments()" --quiet > /dev/null 2>&1; then
    TOPICS_COUNT=$(mongosh mongodb://localhost:27017/monkey-knows-wiki --eval "db.tutorials_topics.countDocuments()" --quiet)
    ARTICLES_COUNT=$(mongosh mongodb://localhost:27017/monkey-knows-wiki --eval "db.tutorials_articles.countDocuments()" --quiet)
    ENTRIES_COUNT=$(mongosh mongodb://localhost:27017/monkey-knows-wiki --eval "db.entries.countDocuments()" --quiet)
    echo -e "${GREEN}✓ MongoDB 运行正常${NC}"
    echo "  - Topics: $TOPICS_COUNT"
    echo "  - Articles: $ARTICLES_COUNT"
    echo "  - Entries: $ENTRIES_COUNT"
else
    echo -e "${RED}✗ MongoDB 连接失败${NC}"
    echo "  请确保 MongoDB 运行在 localhost:27017"
fi

# 2. 检查 Webserver
echo -e "\n${YELLOW}[2/5] 检查 Webserver (本地)${NC}"
if curl -s -f http://localhost:5001/health > /dev/null 2>&1; then
    WEBSERVER_STATUS=$(curl -s http://localhost:5001/health | jq -r '.status // "unknown"')
    echo -e "${GREEN}✓ Webserver 运行正常${NC}"
    echo "  - Status: $WEBSERVER_STATUS"
    echo "  - URL: http://localhost:5001"

    # 测试 API
    WEBSERVER_TUTORIALS=$(curl -s http://localhost:5001/api/tutorials | jq -r '.total // 0')
    echo "  - Tutorials API: $WEBSERVER_TUTORIALS topics"
else
    echo -e "${RED}✗ Webserver 连接失败${NC}"
    echo "  请运行: cd webserver && npm start"
fi

# 3. 检查 Cloudflare Tunnel
echo -e "\n${YELLOW}[3/5] 检查 Cloudflare Tunnel${NC}"
TUNNEL_URL="https://devlab.monkeyknows.wiki"
if curl -s -f --max-time 5 "$TUNNEL_URL/health" > /dev/null 2>&1; then
    TUNNEL_STATUS=$(curl -s --max-time 5 "$TUNNEL_URL/health" | jq -r '.status // "unknown"')
    echo -e "${GREEN}✓ Tunnel 运行正常${NC}"
    echo "  - Status: $TUNNEL_STATUS"
    echo "  - URL: $TUNNEL_URL"

    # 测试 API
    TUNNEL_TUTORIALS=$(curl -s --max-time 5 "$TUNNEL_URL/api/tutorials" | jq -r '.total // 0')
    echo "  - Tutorials API: $TUNNEL_TUTORIALS topics"
else
    echo -e "${RED}✗ Tunnel 连接失败${NC}"
    echo "  请运行: cloudflared tunnel run dev-wiki-tunnel"
fi

# 4. 检查 Cloudflare Worker
echo -e "\n${YELLOW}[4/5] 检查 Cloudflare Worker${NC}"
WORKER_URL="https://api.monkeyknows.wiki"
if curl -s -f --max-time 10 "$WORKER_URL/health" > /dev/null 2>&1; then
    WORKER_STATUS=$(curl -s --max-time 10 "$WORKER_URL/health" | jq -r '.status // "unknown"')
    echo -e "${GREEN}✓ Worker 运行正常${NC}"
    echo "  - Status: $WORKER_STATUS"
    echo "  - URL: $WORKER_URL"

    # 测试 API
    WORKER_TUTORIALS=$(curl -s --max-time 10 "$WORKER_URL/api/tutorials" | jq -r '.total // 0')
    if [ "$WORKER_TUTORIALS" -gt 0 ]; then
        echo -e "  - Tutorials API: ${GREEN}$WORKER_TUTORIALS topics${NC}"
    else
        echo -e "  - Tutorials API: ${RED}$WORKER_TUTORIALS topics (数据为空!)${NC}"
        echo -e "  ${YELLOW}可能原因:${NC}"
        echo "    1. Worker 未设置 WEBSERVER_API_READ_KEY secret"
        echo "    2. Tunnel 或 Webserver 未运行"
    fi
else
    echo -e "${RED}✗ Worker 连接失败${NC}"
    echo "  请检查 Worker 部署状态"
fi

# 5. 检查 Cloudflare Pages
echo -e "\n${YELLOW}[5/5] 检查 Cloudflare Pages${NC}"
PAGES_URL="https://monkeyknows.wiki"
if curl -s -f --max-time 10 "$PAGES_URL/api/tutorials" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Pages 运行正常${NC}"
    echo "  - URL: $PAGES_URL"

    # 测试 API
    PAGES_TUTORIALS=$(curl -s --max-time 10 "$PAGES_URL/api/tutorials" | jq -r '.total // 0')
    if [ "$PAGES_TUTORIALS" -gt 0 ]; then
        echo -e "  - Tutorials API: ${GREEN}$PAGES_TUTORIALS topics${NC}"
    else
        echo -e "  - Tutorials API: ${RED}$PAGES_TUTORIALS topics (数据为空!)${NC}"
        echo -e "  ${YELLOW}可能原因:${NC}"
        echo "    1. Pages 未设置 NUXT_PUBLIC_WORKER_API_URL 环境变量"
        echo "    2. Worker API 返回错误"
    fi
else
    echo -e "${RED}✗ Pages 连接失败${NC}"
    echo "  请检查 Pages 部署状态"
fi

# 总结
echo -e "\n======================================"
echo "检查完成"
echo "======================================"

echo -e "\n${YELLOW}环境变量检查清单:${NC}"
echo "□ Worker Secrets:"
echo "  - WEBSERVER_API_READ_KEY (必需)"
echo "  - WEBSERVER_API_WRITE_KEY (必需)"
echo "  - JWT_SECRET (必需)"
echo ""
echo "□ Pages Environment Variables:"
echo "  - NUXT_PUBLIC_WORKER_API_URL (必需)"
echo "  - JWT_SECRET (必需)"
echo ""
echo "如果数据为空，请运行以下命令设置 secrets:"
echo "  cd worker"
echo "  wrangler secret put WEBSERVER_API_READ_KEY"
echo "  wrangler secret put WEBSERVER_API_WRITE_KEY"
echo ""
echo "详细部署指南请查看: DEPLOYMENT.md"
