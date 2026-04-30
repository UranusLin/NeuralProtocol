FROM node:22-alpine AS base
RUN corepack enable pnpm

WORKDIR /app

# Copy workspace root configs
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY tsconfig.json turbo.json ./

# Copy packages and this app
COPY packages/ ./packages/
COPY apps/agent-node/ ./apps/agent-node/
COPY data/ ./data/

# Install deps
RUN pnpm install --frozen-lockfile

# Build game-engine
RUN pnpm --filter @neural-protocol/game-engine build

# Default deck is baked in — override via bind mount or env
COPY apps/agent-node/deck.example.json ./apps/agent-node/deck.json

WORKDIR /app/apps/agent-node

# WS bridge port (axlPort + 1000 = 9765 by default)
EXPOSE 9765
# AXL stub port
EXPOSE 8765

CMD ["node", "--loader", "tsx/esm", "src/index.ts", "--port", "8765", "--deck", "./deck.json"]
