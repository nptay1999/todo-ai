# Decision Log

All architectural decisions locked in during the design interview.

## Stack

| Layer | Choice | Rationale |
|---|---|---|
| Frontend framework | Vite + React SPA | Authenticated app — SEO irrelevant. Simpler static deploy. NestJS owns the API surface. |
| Authentication | Supabase Auth (managed) | Zero password hashing, built-in refresh rotation, MFA-ready. Supabase issues JWTs; NestJS verifies via JWKS. |
| API style | REST | Shallow data graph. HTTP caching works naturally. Swagger docs via @nestjs/swagger. |
| RBAC | Simple 2-role: USER / ADMIN | USER owns their data. ADMIN can manage all. Enum on User model + RolesGuard. |
| User sync | Supabase trigger → upsert | Postgres function fires on auth.users INSERT, upserts public.users row. NestJS never calls a register endpoint. |
| Pagination | Offset-based (page / pageSize) | MVP simplicity. `findMany({ skip, take })` + `count({})`. |
| Delete strategy | Hard delete | Simplest queries. No audit trail needed at this stage. |
| Real-time | None (refetchOnWindowFocus + staleTime) | Single-user/device focus. No Supabase channel complexity. |
| FE folder structure | Hybrid | Global layers (`shared/`, `lib/`, `types/`) + feature folders (`features/auth`, `features/todos`, etc.) |
| Todo layout | List + Kanban toggle | @dnd-kit/core for drag-and-drop. View preference in localStorage. |
| Optimistic updates | Server-confirmed only | Simpler mutation code. `invalidateQueries` on success. |
| Error UX | Inline (forms) + Toasts (network) | react-hook-form handles field errors; shadcn Sonner handles server errors. |
| BE folder structure | Domain modules + shared CoreModule | NestJS conventions. PrismaService, guards, interceptors, filters in `core/`. |
| Authorization | Custom PolicyGuard decorator | `@CheckPolicy()` decorator resolves resource and checks ownership. Reusable across modules. |
| BE deployment | Railway | Zero-config Node.js deploy. GitHub auto-deploy. Env vars in Railway dashboard. |
| CI/CD | GitHub Actions | Lint + typecheck + test gate on every PR. Deploy to Railway + Vercel on merge to main. |
| Testing | Unit + Integration (BE) + RTL (FE) + Playwright E2E | Full confidence across all layers. |
| Rate limiting | NestJS ThrottlerModule | Per-route limits. Tight on auth endpoints (3/min), loose on data (60/min). |
| Env var management | @nestjs/config + Joi validation + Railway secrets | Fail-fast on startup if required vars missing. No secrets in code. |
