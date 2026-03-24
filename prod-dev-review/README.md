# Todo App — Production Design

Full production-ready architecture for a Todo application built with React + NestJS + Supabase + Prisma.

## Documents

| File | Contents |
|------|----------|
| [00-decision-log.md](./00-decision-log.md) | All architectural decisions and rationale |
| [01-architecture.md](./01-architecture.md) | System diagram, request lifecycle, auth flow |
| [02-database-schema.md](./02-database-schema.md) | Prisma schema, indexes, Supabase trigger, migration strategy |
| [03-backend-plan.md](./03-backend-plan.md) | NestJS folder structure + all key code snippets |
| [04-frontend-plan.md](./04-frontend-plan.md) | React folder structure + hooks, forms, Kanban code |
| [05-api-design.md](./05-api-design.md) | REST endpoints, request/response shapes, validation rules |
| [06-testing-and-deployment.md](./06-testing-and-deployment.md) | Jest/Vitest/Playwright tests + GitHub Actions CI/CD |
| [07-development-phases.md](./07-development-phases.md) | 7-phase build plan with ordered checklist |

## Stack

```
Frontend:  Vite + React SPA → Vercel
Backend:   NestJS → Railway
Database:  Supabase (PostgreSQL + Auth)
ORM:       Prisma
Auth:      Supabase Auth (JWT) → verified by NestJS
CI/CD:     GitHub Actions
```

## Key Decisions (quick ref)

- Auth: Supabase managed (no password hashing in NestJS)
- User sync: Postgres trigger on `auth.users` INSERT → upserts `public.users`
- API: REST with standard `{ data, meta }` envelope
- Authorization: `@CheckPolicy()` decorator + `PolicyGuard` per route
- Pagination: offset-based (`page` / `pageSize`)
- Kanban: `@dnd-kit/core` drag-and-drop, status updated via `PATCH /todos/:id`
- Rate limiting: `ThrottlerModule` (3/min auth, 60/min data)
- Env vars: `@nestjs/config` + Joi schema validation on startup
