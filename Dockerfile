FROM node:22-slim AS base

# Install system dependencies for better-sqlite3 and Prisma
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ─── Dependencies ───
FROM base AS deps
COPY package*.json ./
RUN npm ci

# ─── Builder ───
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build Next.js (standalone output)
RUN npm run build

# ─── Runner ───
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy Next.js standalone output
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy Prisma files needed at runtime
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3
COPY --from=builder /app/node_modules/@prisma/adapter-better-sqlite3 ./node_modules/@prisma/adapter-better-sqlite3
COPY --from=builder /app/prisma ./prisma

# Copy prisma CLI for migrations
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma

# Copy DB init script
COPY --from=builder /app/scripts ./scripts

# SQLite data directory — mount a persistent volume at /data
RUN mkdir -p /data && chown nextjs:nodejs /data

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
# Override DATABASE_URL via Coolify env var to point to persistent volume
ENV DATABASE_URL="file:/data/crownchef.db"

# Initialize SQLite DB (create tables if missing) and start
CMD ["sh", "-c", "node scripts/init-db.mjs && node server.js"]
