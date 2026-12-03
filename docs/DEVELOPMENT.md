# Development Guide

## Requirements

- Docker and Docker Compose
- Node.js 22 and npm (for running outside Docker)
- PostgreSQL 16 (only for running outside Docker)

## Run with Docker

No `.env` file is needed, `docker-compose.yml` sets all variables.

```bash
docker compose up --build
```

- App: http://localhost:3000
- API: http://localhost:3000/api
- On start (development mode) the backend runs Prisma migrations and the seed, which creates `admin@lumos.org` / `Admin1234!`.
- The backend folder is mounted into the container and runs with nodemon, so backend edits reload automatically.
- After changing a `package.json`, rebuild: `docker compose up --build`.

## Run the backend locally

1. Make sure PostgreSQL is running and `lumos_db` exists.
2. Set up the environment:
   ```bash
   cd backend
   cp .env.example .env
   ```
   Check that `DATABASE_URL` and `DB_HOST` point to `localhost`, and set `JWT_SECRET`.
3. Install, migrate, seed and start:
   ```bash
   npm install
   npm run db:generate
   npx prisma migrate deploy
   node prisma/seed.js
   npm run dev
   ```
The API runs on http://localhost:5000/api.

## Frontend

Pages are Nunjucks templates:
- `frontend/templates/layouts` and `components`: shared layout, sidebar, etc.
- `frontend/html/**/*.njk`: page sources
- `frontend/scripts/build.js`: renders `.njk` files to `frontend/dist`

Build with:
```bash
npm run build --workspace=frontend
```

In Docker, `nginx/Dockerfile` runs this build and nginx serves the result and proxies `/api` and `/uploads` to the backend. This is the easiest way to work on the frontend.

To add a page: create a `.njk` file under `frontend/html/`, extend a layout, run the build.

## Database (Prisma)

Run these inside the backend (`docker compose exec backend ...` or locally in `backend/`):

| Command | What it does |
| :--- | :--- |
| `npx prisma migrate deploy` | Apply existing migrations |
| `npm run db:migrate` | Create and apply a new migration after a schema change |
| `npm run db:generate` | Regenerate the Prisma client (run after schema changes) |
| `npm run db:validate` | Validate `prisma/schema.prisma` |
| `npm run db:status` | Show migration status |
| `npm run db:reset` | Drop and recreate the database (deletes all data) |
| `npm run db:studio` | Open Prisma Studio |
| `node prisma/seed.js` | Run the seed |

To change the schema: edit `backend/prisma/schema.prisma`, run `npm run db:migrate`, then commit the new folder in `prisma/migrations`.

## Backend Module Layout

Each feature lives in `backend/src/modules/<name>/` with its routes, controller, service and validation schema. Routes are mounted in `backend/src/routes/index.js`. Auth and role checks come from `src/middlewares/auth.middleware.js` (`authenticate`, `authorize('admin')`).

## Tests and CI

- There are no automated tests yet. `supertest` and `pg-mem` are installed for future backend tests.
- CI (`.github/workflows/ci.yml`) runs on pull requests and pushes to `main`. It validates `docker-compose.yml` and builds the backend and nginx images.

## Git Workflow

1. Branch from `main`: `git checkout -b feature/your-feature-name`
2. Use conventional commits: `feat(auth): ...`, `fix(donations): ...`
3. Push and open a Pull Request to `main`.

## Troubleshooting

- **Port 3000 or 5432 already in use**: stop the other process or change the port mapping in `docker-compose.yml`.
- **Reset the database**: `docker compose down -v`, then `docker compose up --build`.
- **Missing dependency in the container**: rebuild with `docker compose up --build`.
- **Prisma client errors after a schema change**: run `npm run db:generate`.
- **Pages missing or outdated locally**: re-run `npm run build --workspace=frontend`.