## Backend Setup

### Requirements
- Docker
- Docker Compose

### Setup

1. Clone the repository.
2. Create your `.env` file using `.env.example`.
3. Start the services:

   ```bash
   docker compose up -d --build
   ```

4. Generate Prisma Client:

   ```bash
   docker compose exec backend npm run db:generate
   ```


### Development

Start full project:

```bash
docker compose up -d --build
```

Start the backend:

```bash
docker compose up -d backend
```

View logs:

```bash
docker compose logs -f backend
```

Validate Prisma schema:

```bash
docker compose exec backend npm run db:validate
```
