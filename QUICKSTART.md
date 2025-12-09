# 快速启动指南

## 🚀 Docker 一键启动（推荐）

```bash
# 1. 给脚本添加执行权限
chmod +x start.sh

# 2. 运行启动脚本
./start.sh
```

启动完成后访问：
- **前端**: http://localhost:3000
- **后端**: http://localhost:3001/api

测试账号：
- **管理员**: admin@example.com / Password123
- **用户**: user@example.com / User123

---

## 💻 本地开发模式

### 前置要求
- Node.js >= 18
- pnpm >= 8
- PostgreSQL 数据库
- Redis 缓存

### 启动步骤

#### 1. 启动数据库（使用 Docker）

```bash
# PostgreSQL
docker run -d \
  --name paisen-postgres \
  -e POSTGRES_USER=paisen \
  -e POSTGRES_PASSWORD=paisen123 \
  -e POSTGRES_DB=paisen_db \
  -p 5432:5432 \
  postgres:16-alpine

# Redis
docker run -d \
  --name paisen-redis \
  -p 6379:6379 \
  redis:7-alpine
```

#### 2. 运行开发脚本

```bash
# 给脚本添加执行权限
chmod +x dev.sh

# 运行开发模式
./dev.sh
```

或者手动启动：

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
cp infra/prisma/.env.example infra/prisma/.env

# 生成 Prisma Client
cd infra/prisma
pnpm generate

# 运行数据库迁移
pnpm migrate

# 填充种子数据
pnpm seed

# 启动开发服务器
cd ../..
pnpm dev
```

---

## 🐳 Docker 命令

```bash
# 启动所有服务
cd infra/docker
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重新构建并启动
docker-compose up -d --build

# 进入容器
docker exec -it paisen-server sh
docker exec -it paisen-web sh
```

---

## 📦 pnpm 命令

```bash
# 安装依赖
pnpm install

# 开发模式（所有服务）
pnpm dev

# 构建
pnpm build

# 代码检查
pnpm lint

# 代码格式化
pnpm format

# Prisma 操作
pnpm prisma:generate  # 生成 Client
pnpm prisma:migrate   # 运行迁移
pnpm prisma:seed      # 填充数据
```

---

## ❓ 常见问题

### 1. 端口冲突

如果 3000 或 3001 端口被占用：

**方式一：修改端口**
- 编辑 `apps/web/.env`，修改端口
- 编辑 `apps/server/.env`，修改 PORT

**方式二：关闭占用端口的进程**
```bash
# macOS/Linux
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### 2. 数据库连接失败

检查：
1. PostgreSQL 是否已启动
2. 数据库连接信息是否正确
3. 防火墙是否允许连接

### 3. Prisma Client 未生成

```bash
cd infra/prisma
pnpm generate
```

### 4. Docker 构建失败

清理缓存重新构建：
```bash
docker-compose down -v
docker system prune -a
docker-compose up -d --build
```

---

## 📚 更多信息

查看完整文档：[README.md](README.md)
