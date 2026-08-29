# --- Multi-Stage Production Dockerfile for Abu Twins Web App ---
FROM node:22-alpine AS builder

WORKDIR /app

# Auth.js Edge middleware inlines env at build time. Without these,
# Railway healthchecks fail with UntrustedHost (healthcheck.railway.app).
ENV AUTH_TRUST_HOST=true
ENV AUTH_SECRET=abutwins-enterprise-secret-key-2026-production

# Copy package manifests
COPY package.json package-lock.json* ./
COPY packages/types/package.json ./packages/types/
COPY packages/validation/package.json ./packages/validation/
COPY packages/database/package.json ./packages/database/
COPY apps/web/package.json ./apps/web/

# Install dependencies
RUN npm ci

# Copy source code
COPY packages/ ./packages/
COPY apps/web/ ./apps/web/

# Build Next.js Web App
RUN npm run build --workspace=@abutwins/web

# --- Runner Stage ---
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV AUTH_TRUST_HOST=true
ENV AUTH_SECRET=abutwins-enterprise-secret-key-2026-production
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/package.json ./apps/web/
COPY --from=builder /app/apps/web/next.config.ts ./apps/web/

EXPOSE 3000

CMD ["npm", "run", "start", "--workspace=@abutwins/web"]
