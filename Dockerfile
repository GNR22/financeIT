# FinanceIT — Budget & Expense Tracker Web Application Container
FROM node:22-alpine

LABEL org.opencontainers.image.title="FinanceIT" \
      org.opencontainers.image.description="Dockerized Budget & Expense Tracker (IT 120 Final Project)" \
      org.opencontainers.image.version="1.0.0"

WORKDIR /app

# Install production dependencies first for optimal Docker layer caching
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy application backend (API routes, design patterns, repositories, controllers)
COPY api ./api
COPY lib ./lib
COPY src ./src
COPY server.js ./

# Copy static frontend assets
COPY FinanceIT/HTML ./FinanceIT/HTML
COPY FinanceIT/CSS ./FinanceIT/CSS
COPY FinanceIT/ASSETS ./FinanceIT/ASSETS

# Run as non-root user for container security
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production \
    PORT=3000

EXPOSE 3000

# Verify application and database connectivity inside the container
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
