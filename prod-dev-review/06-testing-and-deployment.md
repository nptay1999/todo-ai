# Testing & Deployment

## Testing Strategy

### Overview

```
Backend (Jest)
├── Unit tests       → services, with PrismaService mocked
├── Integration tests → controllers via supertest + real test DB
└── (no E2E at BE level — covered by Playwright)

Frontend (Vitest + React Testing Library)
├── Component tests  → TodoForm, ProjectCard, etc.
└── Hook tests       → useTodos, useTodoMutations (MSW for API mocks)

E2E (Playwright)
├── login.spec.ts
├── create-todo.spec.ts
└── kanban-drag.spec.ts
```

---

### Backend Unit Test — `todos.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { TodosService } from './todos.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TodoStatus, Priority } from '@prisma/client';

describe('TodosService', () => {
  let service: TodosService;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const prismaMock = {
      todo: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TodosService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TodosService>(TodosService);
    prisma = module.get(PrismaService);
  });

  describe('findAll', () => {
    it('returns paginated todos for the given project and user', async () => {
      const mockTodos = [
        { id: 'todo-1', title: 'Test', status: TodoStatus.TODO },
      ];
      prisma.todo.findMany.mockResolvedValue(mockTodos as any);
      prisma.todo.count.mockResolvedValue(1);

      const result = await service.findAll('project-1', 'user-1', {
        page: 1,
        pageSize: 20,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(result.data).toEqual(mockTodos);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(prisma.todo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { projectId: 'project-1', userId: 'user-1' },
          skip: 0,
          take: 20,
        }),
      );
    });
  });

  describe('create', () => {
    it('creates a todo with the correct userId and projectId', async () => {
      const dto = { title: 'New todo', priority: Priority.HIGH };
      const created = { id: 'new-id', ...dto, projectId: 'p-1', userId: 'u-1' };
      prisma.todo.create.mockResolvedValue(created as any);

      const result = await service.create('p-1', 'u-1', dto as any);
      expect(result).toEqual(created);
      expect(prisma.todo.create).toHaveBeenCalledWith({
        data: { ...dto, projectId: 'p-1', userId: 'u-1' },
      });
    });
  });
});
```

---

### Backend Integration Test — `todos.controller.spec.ts`

```typescript
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../app.module';

// Uses a real test DB — set TEST_DATABASE_URL in .env.test
// Run: DATABASE_URL=$TEST_DATABASE_URL jest --testPathPattern=controller

describe('TodosController (integration)', () => {
  let app: INestApplication;
  let jwtToken: string;
  let projectId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    // Get a test JWT from Supabase test project
    jwtToken = process.env.TEST_JWT_TOKEN;
    projectId = process.env.TEST_PROJECT_ID;
  });

  afterAll(() => app.close());

  it('GET /projects/:id/todos returns 401 without token', () => {
    return request(app.getHttpServer())
      .get(`/api/v1/projects/${projectId}/todos`)
      .expect(401);
  });

  it('GET /projects/:id/todos returns paginated todos', () => {
    return request(app.getHttpServer())
      .get(`/api/v1/projects/${projectId}/todos`)
      .set('Authorization', `Bearer ${jwtToken}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.data).toBeInstanceOf(Array);
        expect(res.body.meta).toHaveProperty('total');
      });
  });

  it('POST /projects/:id/todos creates a todo', () => {
    return request(app.getHttpServer())
      .post(`/api/v1/projects/${projectId}/todos`)
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({ title: 'Integration test todo', priority: 'LOW' })
      .expect(201)
      .expect((res) => {
        expect(res.body.data.title).toBe('Integration test todo');
      });
  });

  it('POST /projects/:id/todos returns 400 with missing title', () => {
    return request(app.getHttpServer())
      .post(`/api/v1/projects/${projectId}/todos`)
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({ priority: 'LOW' }) // missing title
      .expect(400);
  });
});
```

---

### Frontend Component Test — `TodoForm.test.tsx`

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TodoForm } from './TodoForm';

describe('TodoForm', () => {
  it('shows inline error when title is empty on submit', async () => {
    const onSubmit = jest.fn();
    render(<TodoForm onSubmit={onSubmit} isLoading={false} />);

    await userEvent.click(screen.getByRole('button', { name: /create todo/i }));

    await waitFor(() => {
      expect(screen.getByText('Title is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with correct values', async () => {
    const onSubmit = jest.fn();
    render(<TodoForm onSubmit={onSubmit} isLoading={false} />);

    await userEvent.type(
      screen.getByPlaceholderText('What needs to be done?'),
      'Write tests',
    );
    await userEvent.click(screen.getByRole('button', { name: /create todo/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Write tests' }),
      );
    });
  });
});
```

---

### Frontend Hook Test — `useTodos.test.ts` (with MSW)

```typescript
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { queryClient } from '../../../lib/query-client';
import { useTodos } from './useTodos';

const server = setupServer(
  http.get('*/projects/p-1/todos', () => {
    return HttpResponse.json({
      data: [{ id: '1', title: 'MSW todo', status: 'TODO' }],
      meta: { total: 1, page: 1, pageSize: 20, totalPages: 1 },
    });
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const wrapper = ({ children }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

test('fetches and returns todos', async () => {
  const { result } = renderHook(
    () => useTodos('p-1', { page: 1, pageSize: 20 }),
    { wrapper },
  );

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.data[0].title).toBe('MSW todo');
});
```

---

### Playwright E2E — `login.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('user can log in and see projects page', async ({ page }) => {
    await page.goto('/login');

    await page.fill('[name="email"]', process.env.E2E_USER_EMAIL);
    await page.fill('[name="password"]', process.env.E2E_USER_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/projects');
    await expect(page.getByText('My Projects')).toBeVisible();
  });

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[name="email"]', 'wrong@example.com');
    await page.fill('[name="password"]', 'wrongpass');
    await page.click('button[type="submit"]');

    await expect(page.getByText(/invalid/i)).toBeVisible();
  });
});
```

---

## CI/CD Pipeline

### GitHub Actions — `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend:
    name: Backend — Lint, Typecheck, Test
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: todo_test
        ports: ['5432:5432']

    env:
      DATABASE_URL: postgresql://test:test@localhost:5432/todo_test
      DIRECT_URL: postgresql://test:test@localhost:5432/todo_test
      SUPABASE_JWT_SECRET: ${{ secrets.SUPABASE_JWT_SECRET }}
      SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
      FRONTEND_URL: http://localhost:5173

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: backend/package-lock.json
      - run: npm ci
        working-directory: backend
      - run: npx prisma migrate deploy
        working-directory: backend
      - run: npm run lint
        working-directory: backend
      - run: npm run build
        working-directory: backend
      - run: npm run test
        working-directory: backend

  frontend:
    name: Frontend — Lint, Typecheck, Test
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
        working-directory: frontend
      - run: npm run lint
        working-directory: frontend
      - run: npm run typecheck
        working-directory: frontend
      - run: npm run test
        working-directory: frontend

  deploy:
    name: Deploy
    needs: [backend, frontend]
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      # Deploy backend to Railway
      - name: Deploy to Railway
        uses: bervProject/railway-deploy@main
        with:
          railway_token: ${{ secrets.RAILWAY_TOKEN }}
          service: todo-api

      # Deploy frontend to Vercel
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

---

## Deployment Configuration

### Backend — `railway.toml`

```toml
[build]
  builder = "NIXPACKS"

[deploy]
  startCommand = "npx prisma migrate deploy && node dist/main"
  healthcheckPath = "/api/v1/health"
  healthcheckTimeout = 30
  restartPolicyType = "ON_FAILURE"
  restartPolicyMaxRetries = 3
```

> The `startCommand` runs migrations before starting the server.
> This ensures the DB is always up to date before traffic hits the new version.

### Railway Environment Variables

```
DATABASE_URL=<pooler connection string>
DIRECT_URL=<direct connection string>
SUPABASE_JWT_SECRET=<from Supabase dashboard → Settings → API → JWT Secret>
SUPABASE_URL=https://<ref>.supabase.co
FRONTEND_URL=https://<your-app>.vercel.app
NODE_ENV=production
PORT=3000
```

### Frontend — `vercel.json`

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "env": {
    "VITE_API_URL": "@todo-api-url",
    "VITE_SUPABASE_URL": "@supabase-url",
    "VITE_SUPABASE_ANON_KEY": "@supabase-anon-key"
  }
}
```

> The rewrite rule is required for React Router to work on Vercel (SPA fallback).

### Health Check Endpoint

```typescript
// app.controller.ts
@Controller('health')
export class AppController {
  @Get()
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
```
