# Environment Setup Guide

## Backend (`backend/.env`)
- `PORT`: Server port (default: 3000)
- `DATABASE_URL`: Pooled PostgreSQL connection string (for runtime queries).
- `DIRECT_URL`: Direct PostgreSQL connection string (for Prisma migrations).
- `CORS_ORIGIN`: Allowed frontend origin URL.
- `JWT_SECRET`: Secret key for signing JWT tokens.
- `COOKIE_SECRET`: Secret key for signing cookies.
- `LOG_LEVEL`: Pino logging level (debug, info, warn, error).

## Frontend (`frontend/.env`)
- `VITE_APP_NAME`: Application title.
- `VITE_API_BASE_URL`: Backend API base URL.
