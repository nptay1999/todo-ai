import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { cn } from '@/lib/utils';
import { KanbanCard } from './KanbanCard';
import { Todo, TodoStatus } from '../../../../types/api.types';

const COLUMN_LABELS: Record<TodoStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

interface KanbanColumnProps {
  status: TodoStatus;
  todos: Todo[];
}

export function KanbanColumn({ status, todos }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex flex-col gap-3 rounded-lg border p-4 min-h-[200px]',
        isOver && 'bg-muted/50'
      )}
    >
      <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
        {COLUMN_LABELS[status]}{' '}
        <span className="text-foreground">{todos.length}</span>
      </h3>
      <SortableContext
        items={todos.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        {todos.map((todo) => (
          <KanbanCard key={todo.id} todo={todo} />
        ))}
      </SortableContext>
    </div>
  );
}
