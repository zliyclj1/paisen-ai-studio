#!/bin/bash

# 湃森AI工具 - 快速启动脚本

set -e

echo "======================================"
echo "  湃森AI工具 Paisen AI Studio V0.1   "
echo "======================================"
echo ""

# 检查 Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

echo "✅ Docker 环境检查通过"
echo ""

# 检查环境变量文件
if [ ! -f "infra/docker/.env" ]; then
    echo "📝 创建环境变量文件..."
    cp infra/docker/.env.example infra/docker/.env
    echo "✅ 环境变量文件已创建: infra/docker/.env"
    echo "⚠️  请根据需要修改 JWT_SECRET 等配置"
fi

echo ""
echo "🚀 启动 Docker 服务..."
cd infra/docker
docker-compose up -d

echo ""
echo "⏳ 等待服务启动..."
sleep 10

echo ""
echo "📦 初始化数据库..."

# 检查容器是否运行
if ! docker ps | grep -q paisen-server; then
    echo "❌ Server 容器未运行"
    exit 1
fi

# 进入 server 容器运行数据库迁移
docker exec paisen-server sh -c "cd /app && npx prisma migrate deploy" || true
docker exec paisen-server sh -c "cd /app && npx tsx infra/prisma/seed.ts" || echo "⚠️  种子数据可能已存在"

echo ""
echo "======================================"
echo "  ✅ 启动完成！"
echo "======================================"
echo ""
echo "📍 访问地址："
echo "   前端: http://localhost:3000"
echo "   后端: http://localhost:3001/api"
echo ""
echo "🔑 测试账号："
echo "   管理员: admin@example.com / Password123"
echo "   用户:   user@example.com / User123"
echo ""
echo "📝 查看日志: docker-compose logs -f"
echo "🛑 停止服务: docker-compose down"
echo ""
