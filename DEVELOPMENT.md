## Backend Setup

### Requirements
- Docker
- Docker Compose
- Node.js (v20+) & npm (for local development)

### Setup (Docker)

1. Clone the repository.
2. Copy `.env.example` to `.env` in `backend/`:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Start the services (automatically runs Prisma migrations and seeds in development):
   ```bash
   docker compose up -d --build
   ```

### Setup (Local Development)

1. Ensure PostgreSQL is running and `lumos_db` exists.
2. Configure `backend/.env` with your database credentials and `JWT_SECRET`.
3. Install dependencies and initialize Prisma:
   ```bash
   cd backend
   npm install
   npm run db:generate
   npx prisma migrate deploy
   npm run dev
   ```

### Database Management with Prisma

- **Deploy migrations**:
  ```bash
  docker compose exec backend npx prisma migrate deploy
  # or locally:
  npx prisma migrate deploy
  ```

- **Run database seed**:
  ```bash
  docker compose exec backend node prisma/seed.js
  # or locally:
  node prisma/seed.js
  ```

- **Generate Prisma client**:
  ```bash
  docker compose exec backend npm run db:generate
  # or locally:
  npm run db:generate
  ```

- **Validate Prisma schema**:
  ```bash
  docker compose exec backend npm run db:validate
  ```

