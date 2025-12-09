FROM node:18-alpine

WORKDIR /app

# Copy root config files
COPY package.json pnpm-workspace.yaml tsconfig.json ./

# Copy monorepo packages
COPY apps/web apps/web
COPY packages packages

RUN corepack enable

# Install only web dependencies
RUN pnpm install --filter "./apps/web..." --prod=false

# Move into web app directory for build context
WORKDIR /app/apps/web

RUN pnpm build

EXPOSE 3000

CMD ["pnpm", "start"]
