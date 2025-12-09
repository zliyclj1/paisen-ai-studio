FROM node:18-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY apps/server apps/server
COPY packages packages

RUN corepack enable && pnpm install --filter "./apps/server..." --prod

WORKDIR /app/apps/server
EXPOSE 4000
CMD ["npm", "run", "start:prod"]


