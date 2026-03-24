# System Architecture

## High-Level Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│   Vite + React SPA                                              │
│   ├── TanStack Query  (server state, caching, refetch)          │
│   ├── react-hook-form (form state + validation)                 │
│   ├── shadcn/ui       (UI components)                           │
│   ├── @dnd-kit/core   (Kanban drag-and-drop)                    │
│   └── supabase-js     (auth only — login/logout/session)        │
│                                                                 │
│   Deployed: Vercel (static CDN)                                 │
└────────────────┬────────────────────┬───────────────────────────┘
                 │                    │
                 │ REST API calls      │ Auth (JWT from Supabase)
                 │ (Bearer token)      │
                 ▼                    ▼
┌────────────────────────────────────────────────────────────────┐
│                     NestJS API (Railway)                        │
│                                                                 │
│  CoreModule                                                     │
│  ├── PrismaService         (DB access layer)                    │
│  ├── JwtAuthGuard          (verifies Supabase JWT via JWKS)     │
│  ├── RolesGuard            (USER / ADMIN enum check)            │
│  ├── PolicyGuard           (@CheckPolicy() decorator)           │
│  ├── TransformInterceptor  (standard response envelope)         │
│  └── HttpExceptionFilter   (standard error shape)               │
│                                                                 │
│  Modules: AuthModule, ProjectsModule, TodosModule, UsersModule  │
│                                                                 │
│  ThrottlerModule: 3/min on auth, 60/min on data endpoints       │
│  @nestjs/config + Joi: startup validation of env vars           │
│  @nestjs/swagger: auto-generated API docs at /api               │
└───────────┬────────────────────────────────────────────────────┘
            │
            │ Prisma ORM (connection pooling via pgBouncer)
            ▼
┌───────────────────────────────────────────────────────────────┐
│                    Supabase (Managed)                          │
│                                                               │
│  PostgreSQL                                                   │
│  ├── public.users      (synced from auth.users via trigger)   │
│  ├── public.projects   (owned by users)                       │
│  └── public.todos      (owned by users, belong to projects)   │
│                                                               │
│  Auth                                                         │
│  └── auth.users        (email/password, OAuth, magic link)    │
│      └── Trigger: on INSERT → upsert public.users             │
│                                                               │
│  JWKS endpoint: used by NestJS JwtAuthGuard to verify tokens  │
└───────────────────────────────────────────────────────────────┘
```

## Request Lifecycle

```
1. User logs in via supabase.auth.signInWithPassword()
2. Supabase returns { access_token, refresh_token }
3. Frontend stores tokens in memory + secure cookie
4. Every API request includes: Authorization: Bearer <access_token>
5. NestJS JwtAuthGuard fetches JWKS from Supabase, verifies token
6. Extracts user.id (= Supabase UUID) from JWT payload
7. Attaches user to request: req.user = { id, email, role }
8. RolesGuard checks @Roles() decorator if present
9. PolicyGuard checks @CheckPolicy() decorator if present
10. Controller delegates to Service → PrismaService → Postgres
11. TransformInterceptor wraps response: { data, meta }
12. HttpExceptionFilter shapes errors: { statusCode, message, error }
```

## Module Dependency Graph

```
AppModule
├── CoreModule (global)
│   ├── PrismaModule
│   ├── ConfigModule (global)
│   └── ThrottlerModule (global)
├── AuthModule
│   └── imports: PassportModule, JwtModule
├── UsersModule
│   └── imports: PrismaModule
├── ProjectsModule
│   └── imports: PrismaModule
└── TodosModule
    └── imports: PrismaModule, ProjectsModule
```

## Authentication Flow Detail

```
Frontend                    Supabase Auth              NestJS API
    │                           │                          │
    │──signInWithPassword()────▶│                          │
    │◀──{ access_token,         │                          │
    │     refresh_token }───────│                          │
    │                           │                          │
    │──GET /projects ──────────────────────────────────────▶
    │   Authorization: Bearer <access_token>               │
    │                                                      │
    │                           │◀──verify JWT (JWKS)──────│
    │                           │──valid ─────────────────▶│
    │                                                      │
    │◀──{ data: [...projects] }────────────────────────────│
    │                           │                          │
    │── (token expires) ────────│                          │
    │──supabase.auth.refreshSession()                       │
    │◀──{ new access_token }────│                          │
```
