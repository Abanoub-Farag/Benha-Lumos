# Benha-Lumos

**Lumos** is a community platform that connects people in need with donors, volunteers and charitable campaigns. It supports help requests, money and in-kind donations, fundraising campaigns, volunteer opportunities and admin oversight.

## Tech Stack

- **Frontend**: static HTML, CSS and JavaScript with Bootstrap 5. Pages are generated from Nunjucks templates (`frontend/templates`) by `npm run build` and served by nginx.
- **Backend**: Node.js 22, Express (ES modules), Prisma ORM, Zod validation, JWT authentication
- **Database**: PostgreSQL 16
- **DevOps**: Docker Compose (postgres, backend, nginx) and GitHub Actions CI

## Project Structure

```
Benha-Lumos/
├── docker-compose.yml     # postgres + backend + nginx
├── package.json           # npm workspaces (backend, frontend)
├── nginx/                 # Dockerfile + config (serves frontend, proxies /api and /uploads)
├── .github/workflows/     # CI
├── Design/                # UI/UX mockups
├── frontend/
│   ├── templates/         # Nunjucks layouts and components
│   ├── html/              # Page sources (.njk / .html)
│   ├── scripts/build.js   # Renders pages to frontend/dist
│   ├── js/  css/  images/
└── backend/
    ├── server.js
    ├── docker-entrypoint.sh
    ├── prisma/            # schema, migrations, seed.js
    └── src/
        ├── app.js
        ├── middlewares/   # auth, errors, validation
        ├── routes/index.js
        └── modules/       # auth, campaigns, dashboard, donations,
                           # notifications, profile, requests,
                           # users, volunteers
```

## Quick Start (Docker, recommended)

Requires Docker and Docker Compose.

```bash
git clone git@github.com:Abanoub-Farag/Benha-Lumos.git
cd Benha-Lumos
docker compose up --build
```

- App: http://localhost:3000
- API: http://localhost:3000/api (nginx proxies it to the backend)
- PostgreSQL: localhost:5432 (`lumos_db` / `postgres` / `postgres`)

Stop with `docker compose down` (add `-v` to delete the database volume).

In development mode, Docker runs `backend/prisma/seed.js` when the backend starts. The seed creates the following local demo accounts; all three use the password `P@ssword123`:

| Email | Role | Password |
| :--- | :--- | :--- |
| `admin@lumos.org` | `admin` | `P@ssword123` |
| `member@lumos.orgf` | `user` | `P@ssword123` |
| `donor@lumos.org` | `user` | `P@ssword123` |

These credentials are for local development only. Re-running the seed updates its demo records and does not create revoked tokens.

## Running Without Docker

See [DEVELOPMENT.md](DEVELOPMENT.md) for the full local setup (backend, database, frontend build).

## Environment Variables

Used by the backend (`backend/.env`, copied from `backend/.env.example`). Docker Compose sets them inline.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Backend port |
| `NODE_ENV` | `development` | `development` or `production` |
| `DB_HOST` | `localhost` (`postgres` in Docker) | Database host |
| `DB_PORT` | `5432` | Database port |
| `DB_NAME` | `lumos_db` | Database name |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/lumos_db` | Connection string |
| `JWT_SECRET` | placeholder, 32+ chars | Secret for signing JWTs |
| `JWT_EXPIRES_IN` | `15m` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin |

## API Overview

All endpoints are under `/api`:

| Path | Module | Description |
| :--- | :--- | :--- |
| `/api/auth` | Auth | Register, login, logout, password reset |
| `/api/users` | Users | User management, roles, status (admin) |
| `/api/profile` | Profile | Profile details and preferences |
| `/api/requests` | Requests | Help requests and offers |
| `/api/donations` | Donations | Money and in-kind donations |
| `/api/campaigns` | Campaigns | Fundraising campaigns and images |
| `/api/volunteers` | Volunteers | Opportunities and applications |
| `/api/notifications` | Notifications | Notification feed |
| `/api/dashboard` | Dashboard | User and admin statistics |

## Contributing

1. Branch from `main`: `git checkout -b feature/your-feature-name`
2. Use conventional commits: `git commit -m "feat(module): description"`
3. Push and open a Pull Request to `main`: `git push origin feature/your-feature-name`

More details for developers are in [DEVELOPMENT.md](DEVELOPMENT.md).
