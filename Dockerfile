# ==========================================
# Stage 1: Base (Dependency Setup)
# ==========================================
# STRICT REQUIREMENT: Node 24
FROM node:24-alpine AS base

# Install libc6-compat (needed for Alpine)
RUN apk add --no-cache libc6-compat
WORKDIR /app

# ==========================================
# Stage 2: Dependencies (Install)
# ==========================================
FROM base AS deps
COPY package.json package-lock.json* ./
# Install production dependencies
RUN npm ci

# ==========================================
# Stage 3: Builder (Build App)
# ==========================================
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build the Next.js application
# This generates the .next/standalone folder
RUN npm run build

# ==========================================
# Stage 4: Runner (Production Image)
# ==========================================
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
# Disable Next.js telemetry
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone output from builder
COPY --from=builder /app/public ./public
# Set permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

EXPOSE 3000

CMD ["node", "server.js"]
