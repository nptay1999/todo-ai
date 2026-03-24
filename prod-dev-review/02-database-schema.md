# Database Schema

## Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL") // needed for Supabase pgBouncer
}

// ─────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────

enum Role {
  USER
  ADMIN
}

enum TodoStatus {
  TODO
  IN_PROGRESS
  DONE
}

enum Priority {
  LOW
  MEDIUM
  HIGH
}

// ─────────────────────────────────────────────
// Models
// ─────────────────────────────────────────────

model User {
  id        String   @id @db.Uuid          // = Supabase auth UUID
  email     String   @unique
  role      Role     @default(USER)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  projects  Project[]
  todos     Todo[]

  @@map("users")
}

model Project {
  id          String   @id @default(uuid()) @db.Uuid
  name        String
  description String?
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  userId      String   @db.Uuid @map("user_id")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  todos       Todo[]

  @@index([userId])
  @@map("projects")
}

model Todo {
  id          String     @id @default(uuid()) @db.Uuid
  title       String
  description String?
  status      TodoStatus @default(TODO)
  priority    Priority   @default(MEDIUM)
  dueDate     DateTime?  @map("due_date")
  createdAt   DateTime   @default(now()) @map("created_at")
  updatedAt   DateTime   @updatedAt @map("updated_at")

  userId      String     @db.Uuid @map("user_id")
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  projectId   String     @db.Uuid @map("project_id")
  project     Project    @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([projectId])
  @@index([status])
  @@index([priority])
  @@index([dueDate])
  @@map("todos")
}
```

## Indexes — Rationale

| Index | Reason |
|---|---|
| `todos.userId` | Every query filters by the authenticated user |
| `todos.projectId` | Listing todos for a project is the primary read pattern |
| `todos.status` | Filtering by status (kanban columns, list filter) |
| `todos.priority` | Sorting/filtering by priority |
| `todos.dueDate` | Sorting by due date, overdue queries |
| `projects.userId` | Listing user's projects |

## Supabase Trigger (SQL Migration)

Run this as a Supabase migration (`supabase/migrations/00001_user_sync_trigger.sql`):

```sql
-- Function: sync new Supabase auth user to public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    'USER',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Trigger: fires after every INSERT on auth.users
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user();
```

## Migration Strategy

```
# Local development
npx prisma migrate dev --name <description>

# Production (run in CI/CD before app starts)
npx prisma migrate deploy

# Never use migrate dev in production
# migrate deploy only applies pending migrations, never resets
```

### Migration Conventions

1. One migration per logical change (never bundle unrelated changes)
2. Migrations are **irreversible by default** — write a down migration separately if rollback is needed
3. Add `@@index` before going to production for any column used in `WHERE` or `ORDER BY`
4. Use `@db.Uuid` for all IDs — Supabase auth UUIDs must match exactly

## Environment Variables for Prisma + Supabase

```env
# .env (local dev)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

> `DATABASE_URL` uses port 6543 (pgBouncer, transaction mode) for queries.
> `DIRECT_URL` uses port 5432 (direct connection) for migrations only.
