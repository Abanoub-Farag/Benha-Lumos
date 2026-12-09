
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./

COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

RUN npm ci --workspace=backend

COPY backend ./backend

WORKDIR /app/backend

RUN DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lumos_db" npm run db:generate

RUN chmod +x /app/backend/docker-entrypoint.sh

EXPOSE 5000

ENTRYPOINT ["/app/backend/docker-entrypoint.sh"]
CMD ["npm", "run", "dev"]
