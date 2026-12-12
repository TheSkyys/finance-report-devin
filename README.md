# Finance Report Devin

Professional Full-Stack Financial Reporting and Portfolio Management Web Application.

## Project Structure
- `frontend/`: React + Vite + TypeScript application.
- `backend/`: Node.js + Express + Prisma + PostgreSQL API.
- `docs/`: Architecture and setup documentation.

## Prerequisites
- Node.js (v20+)
- PostgreSQL Database (Supabase, Aiven, or local)

## Installation & Development
```bash
npm run install:all
npm run dev
```

## Build & Type Checking
```bash
npm run build
npm run typecheck
```

## Notification Email Setup

The backend sends an email when a row is inserted into `public.notifications`.
It looks up the recipient's email through Supabase Auth and sends the notification
using Nodemailer.

1. Copy `backend/.env.example` to `backend/.env` and set the Supabase URL,
   server-only `SUPABASE_SECRET_KEY`, a long random `NOTIFICATION_WEBHOOK_SECRET`,
   and your SMTP connection details. Never put these secrets in frontend
   environment variables or commit them.
2. Deploy the backend on a publicly reachable HTTPS URL.
3. In the Supabase Dashboard, create a Database Webhook for `public.notifications`,
   event `INSERT`, with URL `<backend-url>/api/webhooks/notifications`.
   Add the HTTP header `x-notification-webhook-secret` with the same value as
   `NOTIFICATION_WEBHOOK_SECRET`.
4. Insert a test notification and verify the corresponding Auth user's email
   receives it. Database Webhook delivery history is available in the `net`
   schema.
