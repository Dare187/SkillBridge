# SkillBridge: production image (used for the hosted team demo). Works on any Docker host.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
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
    PGLITE_DATA_DIR=/data/pglite
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.ts ./
# Set DATABASE_URL for a hosted Postgres, or mount /data as a volume for the embedded one.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
EXPOSE 3000
# next start reads PORT from the environment (most hosts set it).
CMD ["npm", "start"]
