# 湃森AI工具 Paisen AI Studio

<div align="center">

**智能营销内容创作平台 V0.1**

一个基于 Next.js 15 + NestJS 的现代化全栈 SaaS 应用

</div>

---

## 项目特点

- 🎨 **潮流电商风格** - 主色 #FF007A，辅色 #00D9FF，深色主题
- 🏗️ **Monorepo 架构** - pnpm workspace 管理多包项目
- 🔐 **完整鉴权系统** - JWT 邮箱密码登录
- 📸 **图片空间** - 瀑布流展示，拖拽上传
- 🐳 **Docker 支持** - 一键启动所有服务
- 💪 **TypeScript 全栈** - 类型安全，开发高效

## 技术栈

### 前端
- **Next.js 15** - React 全栈框架
- **Tailwind CSS** - 原子化 CSS
- **Zustand** - 状态管理
- **Axios** - HTTP 客户端

### 后端
- **NestJS** - 企业级 Node.js 框架
- **Prisma** - 现代化 ORM
- **PostgreSQL** - 关系型数据库
- **Redis** - 缓存服务
- **JWT** - 身份认证

### 基础设施
- **pnpm Workspace** - Monorepo 包管理
- **Docker Compose** - 容器编排
- **ESLint + Prettier** - 代码规范

## 项目结构

```
paisen-ai-studio/
├─ apps/
│  ├─ web/              # Next.js 15 前端应用
│  └─ server/           # NestJS 后端服务
├─ packages/
│  ├─ ui/               # 公共 UI 组件库
│  └─ types/            # 前后端共享类型定义
├─ infra/
│  ├─ docker/           # Docker 配置文件
│  └─ prisma/           # 数据库 Schema 和迁移
├─ uploads/             # 本地文件存储目录
└─ README.md
```

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- Docker & Docker Compose（可选）

### 方式一：本地开发

#### 1. 安装依赖

```bash
cd paisen-ai-studio
pnpm install
```

#### 2. 配置环境变量

```bash
# 复制环境变量模板
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
cp infra/prisma/.env.example infra/prisma/.env
```

#### 3. 启动数据库（使用 Docker）

```bash
# 启动 PostgreSQL 和 Redis
docker run -d \
  --name paisen-postgres \
  -e POSTGRES_USER=paisen \
  -e POSTGRES_PASSWORD=paisen123 \
  -e POSTGRES_DB=paisen_db \
  -p 5432:5432 \
  postgres:16-alpine

docker run -d \
  --name paisen-redis \
  -p 6379:6379 \
  redis:7-alpine
```

#### 4. 初始化数据库

```bash
cd infra/prisma
pnpm install
pnpm generate    # 生成 Prisma Client
pnpm migrate     # 运行数据库迁移
pnpm seed        # 填充种子数据
```

#### 5. 启动开发服务器

```bash
# 在项目根目录
pnpm dev
```

访问：
- 前端：http://localhost:3000
- 后端：http://localhost:3001/api

---

### 方式二：Docker Compose（推荐）

#### 1. 配置环境变量

```bash
cp infra/docker/.env.example infra/docker/.env
```

#### 2. 启动所有服务

```bash
cd infra/docker
docker-compose up -d
```

#### 3. 初始化数据库

```bash
# 进入 server 容器
docker exec -it paisen-server sh

# 运行迁移和种子
cd /app/infra/prisma
npx prisma migrate deploy
npx tsx seed.ts
```

访问：
- 前端：http://localhost:3000
- 后端：http://localhost:3001/api

---

## 测试账号

系统已预置以下测试账号：

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@example.com | Password123 |
| 普通用户 | user@example.com | User123 |

## API 接口

### 认证相关

- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/users/me` - 获取当前用户信息

### 图片管理

- `POST /api/images/upload` - 上传图片
- `GET /api/images` - 获取图片列表（支持分页）
- `GET /api/images/:id` - 获取图片详情
- `DELETE /api/images/:id` - 删除图片

## 数据库模型

### User（用户）
- id, email, password, name, role, status
- 关联：images, aiTasks, postRecords

### Image（图片）
- id, originalPath, processedPath, category, tags
- width, height, size, mimeType
- userId, taskId, status

### AiTask（AI任务）- 预留
- id, type, status, input, output, error
- userId, completedAt

### PostRecord（发布记录）- 预留
- id, platform, status, title, content
- images, tags, userId, publishedAt

## 开发命令

```bash
# 安装依赖
pnpm install

# 开发模式（所有服务）
pnpm dev

# 构建
pnpm build

# 代码检查
pnpm lint

# 格式化代码
pnpm format

# Docker 操作
pnpm docker:up    # 启动 Docker 服务
pnpm docker:down  # 停止 Docker 服务

# Prisma 操作
pnpm prisma:generate  # 生成 Prisma Client
pnpm prisma:migrate   # 运行数据库迁移
pnpm prisma:seed      # 填充种子数据
```

## 功能特性

### V0.1 已实现

- ✅ 用户登录/注册（邮箱+密码）
- ✅ JWT Token 鉴权
- ✅ 图片上传（本地存储）
- ✅ 图片列表瀑布流展示
- ✅ 图片分类标签
- ✅ 图片删除功能
- ✅ 响应式设计
- ✅ Docker 一键部署

### 未来规划

- 🔲 图片编辑功能
- 🔲 AI 图片生成
- 🔲 社交媒体发布
- 🔲 团队协作
- 🔲 数据分析看板
- 🔲 多租户支持

## 目录详情

### apps/web
Next.js 15 前端应用，包含：
- 登录/注册页面
- 图片空间（瀑布流）
- 状态管理（Zustand）
- API 客户端（Axios）

### apps/server
NestJS 后端服务，包含：
- 认证模块（JWT）
- 用户模块
- 图片模块
- Prisma 数据库集成

### packages/ui
公共 UI 组件库：
- Button, Card, Input 等基础组件
- 主题配置
- Tailwind CSS 集成

### packages/types
TypeScript 类型定义：
- User, Image, Auth 等数据模型
- API 请求/响应类型
- 枚举常量

## 部署说明

### 生产环境建议

1. **安全性**
   - 更换 JWT_SECRET 为强密码
   - 配置 HTTPS
   - 启用 CORS 白名单
   - 使用环境变量管理敏感信息

2. **性能优化**
   - 启用 Redis 缓存
   - 配置 CDN 加速
   - 使用对象存储（OSS）替代本地文件存储
   - 启用数据库连接池

3. **监控运维**
   - 日志收集（ELK）
   - 性能监控（APM）
   - 错误追踪（Sentry）
   - 健康检查

## 贡献指南

欢迎提交 Issue 和 Pull Request！

开发前请确保：
1. 代码符合 ESLint 规范
2. 通过 TypeScript 类型检查
3. 补充必要的注释和文档

## 许可证

MIT License

---

## 联系方式

项目负责人：湃森AI团队

---

<div align="center">

**🎉 《湃森AI工具 V0.1 已构建完成》**

Made with ❤️ by Paisen AI Team

</div>
