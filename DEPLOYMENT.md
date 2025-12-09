# 湃森AI工具 部署指南

## 目录

1. [系统要求](#系统要求)
2. [快速部署](#快速部署)
3. [手动部署](#手动部署)
4. [环境变量配置](#环境变量配置)
5. [数据库初始化](#数据库初始化)
6. [启动服务](#启动服务)
7. [常见问题](#常见问题)

---

## 系统要求

### 必需软件

| 软件 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | >= 18.0.0 | JavaScript 运行时 |
| pnpm | >= 8.0.0 | 包管理器 |
| Docker | >= 20.0 | 容器运行时（可选） |
| Docker Compose | >= 2.0 | 容器编排（可选） |
| PostgreSQL | >= 14 | 数据库 |
| Redis | >= 6 | 缓存服务 |

### 硬件建议

- CPU: 2核及以上
- 内存: 4GB及以上
- 硬盘: 20GB及以上（根据图片存储需求调整）

---

## 快速部署

### 方式一：使用 Docker Compose（推荐）

```bash
# 1. 解压部署包
tar -xzf paisen-ai-studio-deploy.tar.gz
cd paisen-ai-studio

# 2. 启动所有服务（包含数据库）
docker-compose -f infra/docker/docker-compose.yml up -d

# 3. 初始化数据库（首次部署）
docker exec -it paisen_server sh -c "cd /app/infra/prisma && npx prisma migrate deploy && npx tsx seed.ts"

# 4. 访问应用
# 前端: http://localhost:3000
# 后端: http://localhost:3001/api
```

### 方式二：本地部署

```bash
# 1. 解压部署包
tar -xzf paisen-ai-studio-deploy.tar.gz
cd paisen-ai-studio

# 2. 安装依赖
pnpm install

# 3. 配置环境变量（见下方详细说明）
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
cp infra/prisma/.env.example infra/prisma/.env

# 4. 启动数据库服务（如果没有现成的）
docker run -d --name paisen_db -e POSTGRES_USER=paisen -e POSTGRES_PASSWORD=paisen123 -e POSTGRES_DB=paisen_db -p 5432:5432 postgres:16-alpine
docker run -d --name paisen_redis -p 6379:6379 redis:7-alpine

# 5. 初始化数据库
cd infra/prisma
pnpm install
npx prisma migrate deploy
npx tsx seed.ts
cd ../..

# 6. 构建项目
pnpm build

# 7. 启动生产服务
pnpm start
```

---

## 手动部署

### 步骤 1：准备项目文件

将整个项目目录复制到目标服务器：

```bash
scp -r paisen-ai-studio user@server:/opt/
```

### 步骤 2：安装 Node.js 和 pnpm

```bash
# 安装 Node.js (使用 nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# 安装 pnpm
npm install -g pnpm
```

### 步骤 3：安装项目依赖

```bash
cd /opt/paisen-ai-studio
pnpm install
```

### 步骤 4：配置环境变量

参考下方 [环境变量配置](#环境变量配置) 部分。

### 步骤 5：初始化数据库

参考下方 [数据库初始化](#数据库初始化) 部分。

### 步骤 6：构建并启动

```bash
# 构建
pnpm build

# 启动生产服务
# 后端
cd apps/server && node dist/main.js &

# 前端
cd apps/web && npx next start &
```

---

## 环境变量配置

### 后端配置 (apps/server/.env)

```bash
# 应用配置
NODE_ENV=production
PORT=3001
API_PREFIX=api

# 数据库连接
# 格式: postgresql://用户名:密码@主机:端口/数据库名?schema=public
DATABASE_URL=postgresql://paisen:paisen123@localhost:5432/paisen_db?schema=public

# JWT 配置（生产环境请更换为强密钥）
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# 文件上传配置
UPLOAD_DIR=../../uploads
MAX_FILE_SIZE=10485760
ALLOWED_MIME_TYPES=image/jpeg,image/png,image/webp,image/gif

# 跨域配置
CORS_ORIGIN=http://localhost:3000

# AI 服务 API Keys（根据需要配置）
# Moonshot AI (Kimi) - 推荐用于图片识别和内容生成
MOONSHOT_API_KEY=your-moonshot-api-key

# OpenRouter API (用于 AI 图片生成)
OPENROUTER_API_KEY=your-openrouter-api-key

# ImgBB (图床服务)
IMGBB_API_KEY=your-imgbb-api-key

# 其他 AI 服务（可选）
OPENAI_API_KEY=mock-api-key
FLUX_API_KEY=mock-api-key
```

### 前端配置 (apps/web/.env)

```bash
# 后端 API 地址
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 数据库配置 (infra/prisma/.env)

```bash
DATABASE_URL=postgresql://paisen:paisen123@localhost:5432/paisen_db?schema=public
```

### 重要提示

1. **生产环境安全**：
   - 必须更换 `JWT_SECRET` 为强随机密钥
   - 更换数据库密码
   - 配置 HTTPS
   - 限制 CORS_ORIGIN 为实际域名

2. **API Keys 获取**：
   - Moonshot AI: https://platform.moonshot.cn/
   - OpenRouter: https://openrouter.ai/
   - ImgBB: https://api.imgbb.com/

---

## 数据库初始化

### 使用 Docker 启动数据库

```bash
# PostgreSQL
docker run -d \
  --name paisen_db \
  -e POSTGRES_USER=paisen \
  -e POSTGRES_PASSWORD=paisen123 \
  -e POSTGRES_DB=paisen_db \
  -p 5432:5432 \
  -v paisen_postgres_data:/var/lib/postgresql/data \
  postgres:16-alpine

# Redis
docker run -d \
  --name paisen_redis \
  -p 6379:6379 \
  redis:7-alpine
```

### 运行数据库迁移

```bash
cd infra/prisma

# 安装 Prisma 依赖
pnpm install

# 运行迁移
npx prisma migrate deploy

# 生成 Prisma Client
npx prisma generate

# 填充种子数据（创建测试账号）
npx tsx seed.ts
```

### 测试账号

数据库初始化后，系统会创建以下测试账号：

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@example.com | Password123 |
| 普通用户 | user@example.com | User123 |

---

## 启动服务

### 开发模式

```bash
pnpm dev
```

### 生产模式

#### 方式一：直接启动

```bash
# 构建
pnpm build

# 启动后端（端口 3001）
cd apps/server
node dist/main.js

# 新终端启动前端（端口 3000）
cd apps/web
npx next start
```

#### 方式二：使用 PM2（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 创建 PM2 配置文件
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [
    {
      name: 'paisen-server',
      cwd: './apps/server',
      script: 'dist/main.js',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      }
    },
    {
      name: 'paisen-web',
      cwd: './apps/web',
      script: 'node_modules/.bin/next',
      args: 'start',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
EOF

# 启动所有服务
pm2 start ecosystem.config.js

# 设置开机自启
pm2 save
pm2 startup
```

#### 方式三：使用 Docker Compose

```bash
docker-compose -f infra/docker/docker-compose.yml up -d
```

---

## 目录结构说明

```
paisen-ai-studio/
├── apps/
│   ├── web/                 # Next.js 前端应用
│   │   ├── .next/           # 构建输出
│   │   ├── src/             # 源代码
│   │   └── .env             # 环境变量
│   └── server/              # NestJS 后端服务
│       ├── dist/            # 构建输出
│       ├── src/             # 源代码
│       └── .env             # 环境变量
├── packages/
│   ├── types/               # 共享类型定义
│   └── ui/                  # 共享 UI 组件
├── infra/
│   ├── docker/              # Docker 配置
│   │   └── docker-compose.yml
│   └── prisma/              # 数据库配置
│       ├── schema.prisma    # 数据库模型
│       ├── migrations/      # 迁移文件
│       └── seed.ts          # 种子数据
├── uploads/                 # 文件上传目录
├── package.json             # 根配置
├── pnpm-workspace.yaml      # 工作空间配置
└── DEPLOYMENT.md            # 本文档
```

---

## 常见问题

### Q1: 端口被占用

```bash
# 查找占用端口的进程
lsof -i:3000
lsof -i:3001

# 终止进程
kill -9 <PID>
```

### Q2: 数据库连接失败

1. 检查 PostgreSQL 服务是否运行
2. 验证连接字符串格式
3. 确认用户名和密码正确
4. 检查防火墙设置

```bash
# 测试数据库连接
psql -h localhost -U paisen -d paisen_db
```

### Q3: Redis 连接失败

```bash
# 检查 Redis 服务状态
redis-cli ping  # 应返回 PONG
```

### Q4: 图片上传失败

1. 检查 uploads 目录权限
2. 确认文件大小未超限
3. 验证 MIME 类型支持

```bash
# 设置上传目录权限
chmod 755 uploads
```

### Q5: 构建失败

```bash
# 清理缓存重新构建
rm -rf node_modules
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules
pnpm install
pnpm build
```

### Q6: Prisma 客户端错误

```bash
cd infra/prisma
npx prisma generate
```

---

## 维护命令

```bash
# 查看服务状态
pm2 status

# 查看日志
pm2 logs paisen-server
pm2 logs paisen-web

# 重启服务
pm2 restart all

# 停止服务
pm2 stop all

# 更新后重新部署
git pull
pnpm install
pnpm build
pm2 restart all
```

---

## 备份与恢复

### 数据库备份

```bash
# 备份
pg_dump -h localhost -U paisen -d paisen_db > backup_$(date +%Y%m%d).sql

# 恢复
psql -h localhost -U paisen -d paisen_db < backup_20241114.sql
```

### 上传文件备份

```bash
# 备份上传目录
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz uploads/
```

---

## 联系支持

如有问题，请联系湃森AI团队。

---

**版本**: 0.1.0
**更新日期**: 2024年11月
