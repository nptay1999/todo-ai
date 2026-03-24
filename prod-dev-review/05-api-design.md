# API Design — REST

## Base URL

```
Production:  https://api.todo-app.railway.app/api/v1
Local:       http://localhost:3000/api/v1
Docs:        http://localhost:3000/api  (Swagger UI)
```

## Standard Response Envelopes

### Success (single resource)
```json
{ "data": { "id": "uuid", "title": "Fix bug", ... } }
```

### Success (paginated list)
```json
{
  "data": [...],
  "meta": {
    "total": 42,
    "page": 1,
    "pageSize": 20,
    "totalPages": 3
  }
}
```

### Error
```json
{
  "statusCode": 400,
  "message": ["title must not be empty"],
  "timestamp": "2026-03-24T10:00:00.000Z"
}
```

---

## Endpoints

### Auth

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/auth/me` | Get current user profile | JWT |

> Registration and login happen directly on the Supabase Auth client SDK (frontend).
> NestJS `/auth/me` is the only auth endpoint — it reads `req.user` from the verified JWT and returns the public.users profile.

```
POST /auth/me
Authorization: Bearer <supabase_jwt>

Response 200:
{
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "USER",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

---

### Projects

| Method | Path | Description | Auth | Guard |
|--------|------|-------------|------|-------|
| `GET` | `/projects` | List user's projects | JWT | — |
| `POST` | `/projects` | Create project | JWT | — |
| `GET` | `/projects/:id` | Get single project | JWT | ProjectOwner |
| `PATCH` | `/projects/:id` | Update project | JWT | ProjectOwner |
| `DELETE` | `/projects/:id` | Delete project + all todos | JWT | ProjectOwner |

```
GET /projects
Authorization: Bearer <token>

Response 200:
{
  "data": [
    { "id": "uuid", "name": "Work Tasks", "userId": "uuid", ... }
  ],
  "meta": { "total": 3, "page": 1, "pageSize": 20, "totalPages": 1 }
}

POST /projects
{ "name": "Work Tasks", "description": "Optional description" }

Response 201:
{ "data": { "id": "uuid", "name": "Work Tasks", ... } }
```

---

### Todos

| Method | Path | Description | Auth | Guard |
|--------|------|-------------|------|-------|
| `GET` | `/projects/:projectId/todos` | List todos (paginated, filtered) | JWT | — |
| `POST` | `/projects/:projectId/todos` | Create todo | JWT | — |
| `GET` | `/todos/:id` | Get single todo | JWT | TodoOwner |
| `PATCH` | `/todos/:id` | Update todo (any field) | JWT | TodoOwner |
| `DELETE` | `/todos/:id` | Delete todo | JWT | TodoOwner |
| `PATCH` | `/todos/:id/status` | Update status only | JWT | TodoOwner |

```
GET /projects/:projectId/todos
Query params:
  ?page=1
  &pageSize=20
  &status=TODO|IN_PROGRESS|DONE
  &priority=LOW|MEDIUM|HIGH
  &sortBy=createdAt|dueDate|priority|title
  &sortOrder=asc|desc

Response 200:
{
  "data": [
    {
      "id": "uuid",
      "title": "Write tests",
      "description": null,
      "status": "TODO",
      "priority": "HIGH",
      "dueDate": "2026-04-01T00:00:00.000Z",
      "projectId": "uuid",
      "userId": "uuid",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "meta": { "total": 42, "page": 1, "pageSize": 20, "totalPages": 3 }
}

POST /projects/:projectId/todos
{
  "title": "Write tests",
  "description": "Cover auth module",
  "priority": "HIGH",
  "dueDate": "2026-04-01"
}

PATCH /todos/:id
{ "status": "IN_PROGRESS" }      // partial update — only changed fields

DELETE /todos/:id
Response 204: (no body)
```

---

## HTTP Status Code Conventions

| Status | When |
|--------|------|
| `200` | Successful GET or PATCH |
| `201` | Successful POST (resource created) |
| `204` | Successful DELETE (no body) |
| `400` | Validation error (class-validator) |
| `401` | Missing or invalid JWT |
| `403` | Valid JWT but insufficient permissions (ownership or role) |
| `404` | Resource not found (Prisma `findUniqueOrThrow`) |
| `429` | Rate limit exceeded (ThrottlerModule) |
| `500` | Unhandled server error |

---

## Validation Rules (class-validator)

### CreateTodoDto
```
title:        required, string, max 255 chars
description:  optional, string, max 2000 chars
status:       optional, enum: TODO|IN_PROGRESS|DONE, default TODO
priority:     optional, enum: LOW|MEDIUM|HIGH, default MEDIUM
dueDate:      optional, ISO date string (YYYY-MM-DD)
```

### UpdateTodoDto
```
All fields optional (PartialType of CreateTodoDto)
At least one field must be present (validated in service)
```

### CreateProjectDto
```
name:         required, string, max 100 chars
description:  optional, string, max 500 chars
```

---

## Security Headers

Applied via `helmet` in `main.ts`:

```typescript
import helmet from 'helmet';
app.use(helmet());
```

Headers added:
- `Content-Security-Policy`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Strict-Transport-Security` (HSTS)
