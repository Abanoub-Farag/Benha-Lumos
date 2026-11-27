# Stage 1: Build frontend
FROM node:22-alpine AS frontend-builder

WORKDIR /build

# Copy workspace manifests and the canonical lockfile.
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json

# Install frontend workspace dependencies only.
RUN npm ci --workspace=frontend --include-workspace-root=false

# Copy frontend source.
COPY frontend/ ./frontend/

# Generate static HTML using Nunjucks.
RUN npm run build --workspace=frontend


# Stage 2: Nginx runtime
FROM nginx:alpine

COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=frontend-builder \
    /build/frontend/dist/ \
    /usr/share/nginx/html/

EXPOSE 80