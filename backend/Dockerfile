# ---- Stage 1: Dependency Installation ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- Stage 2: Hardened Production Runtime ----
FROM node:20-alpine AS runtime
ENV NODE_ENV=production \
    PORT=5000

# Patch Alpine OS CVEs; reuse the built-in non-root `node` user (UID/GID 1000)
RUN apk upgrade --no-cache
WORKDIR /app

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

USER node
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/health/live || exit 1

CMD ["node", "src/server.js"]
