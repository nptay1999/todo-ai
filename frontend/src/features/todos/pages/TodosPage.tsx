import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, List, LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageLayout } from '../../../shared/components/PageLayout';
import { TodoList } from '../components/TodoList';
import { TodoForm } from '../components/TodoForm';
import { TodoFilters } from '../components/TodoFilters';
import { TodoPagination } from '../components/TodoPagination';
import { TodoListSkeleton } from '../components/skeletons/TodoListSkeleton';
import { KanbanBoard } from '../components/kanban/KanbanBoard';
import { KanbanSkeleton } from '../components/skeletons/KanbanSkeleton';
import { useTodos } from '../hooks/useTodos';
import { useTodoMutations } from '../hooks/useTodoMutations';
import { useTodoView } from '../hooks/useTodoView';
import { TodoFilterParams } from '../../../types/api.types';

const DEFAULT_FILTERS: TodoFilterParams = {
  page: 1,
  pageSize: 20,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export function TodosPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<TodoFilterParams>(DEFAULT_FILTERS);
  const { view, setView } = useTodoView();

  const { data, isLoading } = useTodos(projectId, filters);
  const { createTodo, deleteTodo } = useTodoMutations(projectId);

  const todos = data?.data ?? [];
  const meta = data?.meta;

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteTodo.mutateAsync(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Todos</h1>
          <div className="flex items-center gap-2">
            <Button
              variant={view === 'list' ? 'default' : 'outline'}
              size="icon"
              onClick={() => setView('list')}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant={view === 'kanban' ? 'default' : 'outline'}
              size="icon"
              onClick={() => setView('kanban')}
              aria-label="Kanban view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" />
              New todo
            </Button>
          </div>
        </div>

        {showForm && (
          <TodoForm
            onSubmit={(values) => {
              createTodo.mutate(values, {
                onSuccess: () => setShowForm(false),
              });
            }}
            isLoading={createTodo.isPending}
            onCancel={() => setShowForm(false)}
          />
        )}

        <TodoFilters filters={filters} onChange={setFilters} />

        {isLoading ? (
          view === 'kanban' ? (
            <KanbanSkeleton />
          ) : (
            <TodoListSkeleton />
          )
        ) : view === 'kanban' ? (
          <KanbanBoard todos={todos} projectId={projectId} />
        ) : (
          <>
            <TodoList
              todos={todos}
              onDelete={handleDelete}
              deletingId={deletingId}
            />
            {meta && (
              <TodoPagination
                meta={meta}
                onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
              />
            )}
          </>
        )}
      </div>
    </PageLayout>
  );
}
