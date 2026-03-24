# Frontend Plan — Vite + React

## Folder Structure (Hybrid)

```
frontend/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── router.tsx                    # React Router v6 routes
│   │
│   ├── lib/                          # Global singletons & config
│   │   ├── supabase.ts               # Supabase client (auth only)
│   │   ├── query-client.ts           # TanStack Query client config
│   │   ├── axios.ts                  # Axios instance with auth interceptor
│   │   └── sonner.ts                 # Toast config
│   │
│   ├── types/                        # Shared TypeScript types
│   │   ├── api.types.ts              # Response shapes from API
│   │   └── common.types.ts           # Shared enums, utils types
│   │
│   ├── shared/                       # Reusable global components
│   │   ├── components/
│   │   │   ├── PageLayout.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   └── ErrorBoundary.tsx
│   │   └── hooks/
│   │       └── useDebounce.ts
│   │
│   └── features/
│       ├── auth/
│       │   ├── components/
│       │   │   ├── LoginForm.tsx
│       │   │   └── RegisterForm.tsx
│       │   ├── hooks/
│       │   │   └── useAuth.ts
│       │   ├── api/
│       │   │   └── auth.api.ts
│       │   ├── pages/
│       │   │   ├── LoginPage.tsx
│       │   │   └── RegisterPage.tsx
│       │   └── types/
│       │       └── auth.types.ts
│       │
│       ├── projects/
│       │   ├── components/
│       │   │   ├── ProjectList.tsx
│       │   │   ├── ProjectCard.tsx
│       │   │   └── ProjectForm.tsx
│       │   ├── hooks/
│       │   │   ├── useProjects.ts
│       │   │   └── useProjectMutations.ts
│       │   ├── api/
│       │   │   └── projects.api.ts
│       │   └── pages/
│       │       └── ProjectsPage.tsx
│       │
│       └── todos/
│           ├── components/
│           │   ├── TodoList.tsx
│           │   ├── TodoCard.tsx
│           │   ├── TodoForm.tsx
│           │   ├── TodoFilters.tsx
│           │   ├── TodoPagination.tsx
│           │   ├── kanban/
│           │   │   ├── KanbanBoard.tsx
│           │   │   ├── KanbanColumn.tsx
│           │   │   └── KanbanCard.tsx
│           │   └── skeletons/
│           │       ├── TodoListSkeleton.tsx
│           │       └── KanbanSkeleton.tsx
│           ├── hooks/
│           │   ├── useTodos.ts
│           │   ├── useTodoMutations.ts
│           │   └── useTodoView.ts    # list/kanban toggle
│           ├── api/
│           │   └── todos.api.ts
│           └── pages/
│               └── TodosPage.tsx
│
├── index.html
├── vite.config.ts
├── tailwind.config.ts
└── package.json
```

## Key Code Snippets

### `lib/axios.ts` — Auth interceptor

```typescript
import axios from 'axios';
import { supabase } from './supabase';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL + '/api/v1',
});

// Attach fresh access token to every request
apiClient.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

// Handle 401 — session expired
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await supabase.auth.signOut();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);
```

### `lib/query-client.ts`

```typescript
import { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,        // 30 seconds
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: {
      onError: (error: any) => {
        const message =
          error?.response?.data?.message ?? 'Something went wrong';
        toast.error(message);
      },
    },
  },
});
```

### `features/auth/hooks/useAuth.ts`

```typescript
import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session),
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = (email: string, password: string) =>
    supabase.auth.signInWithPassword({ email, password });

  const signUp = (email: string, password: string) =>
    supabase.auth.signUp({ email, password });

  const signOut = () => supabase.auth.signOut();

  return { session, loading, signIn, signUp, signOut };
}
```

### `features/todos/api/todos.api.ts`

```typescript
import { apiClient } from '../../../lib/axios';
import { Todo, TodoFilterParams, PaginatedResponse } from '../../../types/api.types';

export const todosApi = {
  getAll: async (
    projectId: string,
    params: TodoFilterParams,
  ): Promise<PaginatedResponse<Todo>> => {
    const { data } = await apiClient.get(
      `/projects/${projectId}/todos`,
      { params },
    );
    return data;
  },

  create: async (projectId: string, payload: CreateTodoPayload): Promise<Todo> => {
    const { data } = await apiClient.post(
      `/projects/${projectId}/todos`,
      payload,
    );
    return data.data;
  },

  update: async (
    todoId: string,
    payload: Partial<Todo>,
  ): Promise<Todo> => {
    const { data } = await apiClient.patch(`/todos/${todoId}`, payload);
    return data.data;
  },

  remove: async (todoId: string): Promise<void> => {
    await apiClient.delete(`/todos/${todoId}`);
  },
};
```

### `features/todos/hooks/useTodos.ts`

```typescript
import { useQuery } from '@tanstack/react-query';
import { todosApi } from '../api/todos.api';
import { TodoFilterParams } from '../../../types/api.types';

export function useTodos(projectId: string, filters: TodoFilterParams) {
  return useQuery({
    queryKey: ['todos', projectId, filters],
    queryFn: () => todosApi.getAll(projectId, filters),
    enabled: !!projectId,
    placeholderData: (prev) => prev, // keep old data while fetching new page
  });
}
```

### `features/todos/hooks/useTodoMutations.ts`

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { todosApi } from '../api/todos.api';
import { toast } from 'sonner';

export function useTodoMutations(projectId: string) {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['todos', projectId] });

  const createTodo = useMutation({
    mutationFn: (payload: CreateTodoPayload) =>
      todosApi.create(projectId, payload),
    onSuccess: () => {
      invalidate();
      toast.success('Todo created');
    },
  });

  const updateTodo = useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & Partial<Todo>) =>
      todosApi.update(id, payload),
    onSuccess: invalidate,
  });

  const deleteTodo = useMutation({
    mutationFn: todosApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success('Todo deleted');
    },
  });

  return { createTodo, updateTodo, deleteTodo };
}
```

### `features/todos/components/TodoForm.tsx` — react-hook-form + shadcn

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Form, FormControl, FormField, FormItem,
  FormLabel, FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().max(2000).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  dueDate: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function TodoForm({
  onSubmit,
  isLoading,
}: {
  onSubmit: (values: FormValues) => void;
  isLoading: boolean;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM' },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="What needs to be done?" {...field} />
              </FormControl>
              <FormMessage /> {/* inline error */}
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="priority"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Priority</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating...' : 'Create Todo'}
        </Button>
      </form>
    </Form>
  );
}
```

### `features/todos/components/kanban/KanbanBoard.tsx`

```tsx
import {
  DndContext, DragEndEvent, DragOverlay,
  closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { KanbanColumn } from './KanbanColumn';
import { Todo, TodoStatus } from '../../../../types/api.types';
import { useTodoMutations } from '../../hooks/useTodoMutations';

const COLUMNS: TodoStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export function KanbanBoard({
  todos,
  projectId,
}: {
  todos: Todo[];
  projectId: string;
}) {
  const { updateTodo } = useTodoMutations(projectId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const newStatus = over.id as TodoStatus;
    const todo = todos.find((t) => t.id === active.id);
    if (todo && todo.status !== newStatus) {
      updateTodo.mutate({ id: todo.id, status: newStatus });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-3 gap-4">
        {COLUMNS.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            todos={todos.filter((t) => t.status === status)}
          />
        ))}
      </div>
    </DndContext>
  );
}
```

### `features/todos/components/skeletons/TodoListSkeleton.tsx`

```tsx
import { Skeleton } from '@/components/ui/skeleton';

export function TodoListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4 border rounded-lg">
          <Skeleton className="h-4 w-4 rounded" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
```

### `shared/components/ProtectedRoute.tsx`

```tsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { LoadingSpinner } from './LoadingSpinner';

export function ProtectedRoute() {
  const { session, loading } = useAuth();

  if (loading) return <LoadingSpinner />;
  if (!session) return <Navigate to="/login" replace />;

  return <Outlet />;
}
```
