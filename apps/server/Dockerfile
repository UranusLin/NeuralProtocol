FROM node:22-alpine AS base
RUN corepack enable pnpm
# better-sqlite3 needs Python + gcc for native build
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY tsconfig.json turbo.json ./
COPY packages/ ./packages/
COPY apps/server/ ./apps/server/
COPY data/ ./data/

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @neural-protocol/game-engine build

WORKDIR /app/apps/server

EXPOSE 3001

CMD ["node", "--import", "tsx/esm", "src/index.ts"]
