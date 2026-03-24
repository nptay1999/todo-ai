# Development Phases

Ordered from foundational to feature-complete. Each phase is independently deployable.

---

## Phase 1 — Foundation (Days 1–3)

**Goal:** Deployable skeleton with auth working end-to-end.

### Backend
- [ ] Init NestJS project (`nest new backend`)
- [ ] Install & configure Prisma + Supabase connection strings
- [ ] Write `prisma/schema.prisma` (User, Project, Todo)
- [ ] Run `prisma migrate dev --name init`
- [ ] Implement `PrismaService`
- [ ] Implement `SupabaseJwtStrategy` + `JwtAuthGuard`
- [ ] Implement `AuthModule` with `/auth/me` endpoint
- [ ] Add `TransformInterceptor` + `HttpExceptionFilter`
- [ ] Add `ConfigModule` with Joi validation
- [ ] Add `ThrottlerModule`
- [ ] Add `helmet`, `cors` in `main.ts`
- [ ] Add health check endpoint
- [ ] Write Supabase trigger SQL migration

### Frontend
- [ ] Init Vite + React project (`npm create vite@latest frontend`)
- [ ] Install shadcn/ui (`npx shadcn@latest init`)
- [ ] Install TanStack Query, react-hook-form, zod, axios, supabase-js
- [ ] Configure `lib/supabase.ts`, `lib/axios.ts`, `lib/query-client.ts`
- [ ] Implement `useAuth` hook
- [ ] Build `LoginPage` + `RegisterPage` with react-hook-form
- [ ] Build `ProtectedRoute`
- [ ] Configure `router.tsx` with public/private routes

**Checkpoint:** User can register, log in, and access a protected page.

---

## Phase 2 — Projects CRUD (Days 4–5)

**Goal:** Users can create and manage projects.

### Backend
- [ ] Implement `ProjectsModule` (controller, service, DTOs)
- [ ] Add `ProjectOwnerPolicy` + apply `@CheckPolicy()` to PATCH, DELETE
- [ ] Add `RolesGuard` + `@Roles()` decorator

### Frontend
- [ ] Implement `projects.api.ts`
- [ ] Implement `useProjects` + `useProjectMutations` hooks
- [ ] Build `ProjectsPage` with list, create form, delete button
- [ ] Add `ProjectCard` skeleton loading state

**Checkpoint:** User can create, list, update, and delete projects.

---

## Phase 3 — Todos CRUD + Filtering (Days 6–8)

**Goal:** Full todo management within projects.

### Backend
- [ ] Implement `TodosModule` (controller, service, DTOs)
- [ ] Implement `findAll` with offset pagination + filtering + sorting
- [ ] Add `TodoOwnerPolicy`
- [ ] Wire `PATCH /todos/:id/status` shortcut endpoint

### Frontend
- [ ] Implement `todos.api.ts`
- [ ] Implement `useTodos` + `useTodoMutations` hooks
- [ ] Build `TodosPage` with list view
- [ ] Build `TodoForm` (create + edit) with react-hook-form + zod
- [ ] Build `TodoFilters` (status, priority dropdowns)
- [ ] Build `TodoPagination` component
- [ ] Build `TodoListSkeleton`

**Checkpoint:** User can create, list (filtered/sorted/paginated), update, and delete todos.

---

## Phase 4 — Kanban Board (Days 9–11)

**Goal:** Add Kanban view with drag-and-drop status changes.

### Frontend
- [ ] Install `@dnd-kit/core` + `@dnd-kit/sortable`
- [ ] Implement `useTodoView` hook (list/kanban toggle, localStorage)
- [ ] Build `KanbanBoard`, `KanbanColumn`, `KanbanCard` components
- [ ] Wire drag-end handler → `updateTodo.mutate({ status: newStatus })`
- [ ] Build `KanbanSkeleton`
- [ ] Add view toggle (List / Kanban) to `TodosPage`

**Checkpoint:** User can switch between list and kanban, drag todos across columns.

---

## Phase 5 — Polish & Security (Days 12–13)

**Goal:** Production hardening.

### Backend
- [ ] Add `@nestjs/swagger` decorators to all DTOs and controllers
- [ ] Verify ThrottlerModule limits on auth vs. data endpoints
- [ ] Add `Prisma.$transaction` to `remove` on projects (cascade check)
- [ ] Write unit tests for all services
- [ ] Write integration tests for all controller endpoints
- [ ] Run `prisma migrate deploy` test in CI

### Frontend
- [ ] Add `ErrorBoundary` wrapper
- [ ] Add 404 page + redirect
- [ ] Audit all forms for accessibility (aria-labels, focus management)
- [ ] Write `TodoForm.test.tsx` + `useTodos.test.ts` with MSW
- [ ] Verify `ProtectedRoute` covers all private routes

---

## Phase 6 — CI/CD & Deployment (Day 14)

**Goal:** Live production app with deploy pipeline.

- [ ] Create Railway project, link GitHub repo, set env vars
- [ ] Create Vercel project, link GitHub repo, set env vars
- [ ] Write `.github/workflows/ci.yml`
- [ ] Write `railway.toml` + `vercel.json`
- [ ] Set all GitHub Actions secrets (RAILWAY_TOKEN, VERCEL_TOKEN, etc.)
- [ ] Verify deploy pipeline: push to main → tests pass → both services deploy
- [ ] Smoke test production: login, create project, create todo, drag to done

---

## Phase 7 — E2E Tests (Day 15)

- [ ] Install Playwright (`npx playwright install`)
- [ ] Write `login.spec.ts`
- [ ] Write `create-todo.spec.ts`
- [ ] Write `kanban-drag.spec.ts`
- [ ] Add Playwright to GitHub Actions (optional: run on schedule, not on every PR)

---

## Dependency Order Summary

```
Phase 1 (Auth)
    └── Phase 2 (Projects)
            └── Phase 3 (Todos CRUD)
                    ├── Phase 4 (Kanban)
                    └── Phase 5 (Polish)
                            └── Phase 6 (Deploy)
                                    └── Phase 7 (E2E)
```

Each phase builds directly on the previous. Phases 4 and 5 can be parallelized if working in a team (separate frontend and backend engineers).

---

## Package List

### Backend (`backend/package.json`)
```json
{
  "dependencies": {
    "@nestjs/common": "^10",
    "@nestjs/core": "^10",
    "@nestjs/config": "^3",
    "@nestjs/passport": "^10",
    "@nestjs/platform-express": "^10",
    "@nestjs/swagger": "^7",
    "@nestjs/throttler": "^5",
    "@prisma/client": "^5",
    "class-transformer": "^0.5",
    "class-validator": "^0.14",
    "helmet": "^7",
    "joi": "^17",
    "passport": "^0.7",
    "passport-jwt": "^4",
    "reflect-metadata": "^0.2",
    "rxjs": "^7"
  },
  "devDependencies": {
    "@nestjs/testing": "^10",
    "@types/jest": "^29",
    "@types/passport-jwt": "^4",
    "jest": "^29",
    "prisma": "^5",
    "supertest": "^6",
    "ts-jest": "^29",
    "typescript": "^5"
  }
}
```

### Frontend (`frontend/package.json`)
```json
{
  "dependencies": {
    "@dnd-kit/core": "^6",
    "@dnd-kit/sortable": "^8",
    "@hookform/resolvers": "^3",
    "@supabase/supabase-js": "^2",
    "@tanstack/react-query": "^5",
    "axios": "^1",
    "react": "^18",
    "react-dom": "^18",
    "react-hook-form": "^7",
    "react-router-dom": "^6",
    "sonner": "^1",
    "zod": "^3"
  },
  "devDependencies": {
    "@playwright/test": "^1",
    "@testing-library/jest-dom": "^6",
    "@testing-library/react": "^14",
    "@testing-library/user-event": "^14",
    "@vitejs/plugin-react": "^4",
    "msw": "^2",
    "typescript": "^5",
    "vite": "^5",
    "vitest": "^1"
  }
}
```
