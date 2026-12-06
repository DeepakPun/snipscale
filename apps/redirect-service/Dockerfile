ARG NODE_VERSION=24-slim

# --- Stage 1: Install Production Dependencies ---
FROM node:${NODE_VERSION} AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

# --- Stage 2: Production Runtime ---
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy only production dependencies and application code
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY index.js ./
COPY server.js ./

# Run as non-root user for container security
USER node

EXPOSE 3001

CMD ["node", "server.js"]
