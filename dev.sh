#!/bin/bash

# 湃森AI工具 - 本地开发启动脚本

set -e

echo "======================================"
echo "  湃森AI工具 - 本地开发模式"
echo "======================================"
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装"
    exit 1
fi

# 检查 pnpm
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm 未安装，请运行: npm install -g pnpm"
    exit 1
fi

echo "✅ Node.js $(node -v)"
echo "✅ pnpm $(pnpm -v)"
echo ""

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    pnpm install
fi

# 检查环境变量
if [ ! -f "apps/server/.env" ]; then
    echo "📝 创建 Server 环境变量..."
    cp apps/server/.env.example apps/server/.env
fi

if [ ! -f "apps/web/.env" ]; then
    echo "📝 创建 Web 环境变量..."
    cp apps/web/.env.example apps/web/.env
fi

if [ ! -f "infra/prisma/.env" ]; then
    echo "📝 创建 Prisma 环境变量..."
    cp infra/prisma/.env.example infra/prisma/.env
fi

echo ""
echo "🗄️  请确保 PostgreSQL 和 Redis 已启动"
echo "   PostgreSQL: localhost:5432"
echo "   Redis: localhost:6379"
echo ""
echo "💡 提示: 可以使用 Docker 快速启动数据库"
echo "   docker run -d --name paisen-postgres -e POSTGRES_USER=paisen -e POSTGRES_PASSWORD=paisen123 -e POSTGRES_DB=paisen_db -p 5432:5432 postgres:16-alpine"
echo "   docker run -d --name paisen-redis -p 6379:6379 redis:7-alpine"
echo ""

read -p "是否继续？(y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 0
fi

# 生成 Prisma Client
echo ""
echo "🔧 生成 Prisma Client..."
cd infra/prisma
pnpm generate
cd ../..

echo ""
echo "🚀 启动开发服务器..."
echo ""
pnpm dev
