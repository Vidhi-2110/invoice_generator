# ── Invoice API (Express + MongoDB driver) ───────────────────────────────────
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Install production dependencies first so this layer is cached
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Application code (includes src/assets used for PDFs)
COPY src ./src

USER node
EXPOSE 5001
CMD ["node", "src/index.js"]
