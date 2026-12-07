# ── Stage 1: build the React app ─────────────────────────────────────────────
FROM node:22-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Empty = call the API on the same origin (/api), which nginx forwards to the server.
# Set a full URL (e.g. https://api.example.com) to call a separate API host instead.
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# ── Stage 2: serve the static files with nginx ───────────────────────────────
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
