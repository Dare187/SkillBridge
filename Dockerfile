# SkillBridge: production image (used for the hosted team demo). Works on Railway, Render or any Docker host.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
# Build tools are only needed if better-sqlite3 has no prebuilt binary for the platform.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_PATH=/data/skillbridge.db UPLOADS_DIR=/data/uploads
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.ts ./
# /data should be a persistent volume so the database and uploads survive redeploys.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
EXPOSE 3000
# next start reads PORT from the environment (hosts like Railway set it).
CMD ["npm", "start"]
