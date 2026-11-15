# TODO

## Pending
- Implement actual business logic in controllers and services
- Add validation middleware to use Zod schemas
- Set up database migrations once schema is defined
- Implement refresh token rotation
- Add rate limiting middleware
- Add logging middleware
- Implement email notifications

## In Progress

## Completed
- Install Prisma and Zod dependencies
- Create Prisma schema file (prisma/schema.prisma)
- Create Prisma client initialization (src/config/prisma.js)
- Set up JWT authentication with refresh tokens and revocation
- Create Zod validation schemas for all modules:
  - auth.schema.js
  - users.schema.js
  - profile.schema.js
  - requests.schema.js
  - donations.schema.js
  - volunteers.schema.js
  - notifications.schema.js
  - dashboard.schema.js
- Update auth middleware with JWT logic
- Update database config to use Prisma
- Create TODO.md file for task tracking
