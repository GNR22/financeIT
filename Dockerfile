FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY api ./api
COPY lib ./lib
COPY server.js ./
COPY FinanceIT/HTML ./FinanceIT/HTML
COPY FinanceIT/CSS ./FinanceIT/CSS
COPY FinanceIT/ASSETS ./FinanceIT/ASSETS

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
