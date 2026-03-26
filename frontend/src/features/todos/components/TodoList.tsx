import { Todo } from '../../../types/api.types';
import { TodoCard } from './TodoCard';

interface TodoListProps {
  todos: Todo[];
  onDelete: (id: string) => void;
  deletingId: string | null;
}

export function TodoList({ todos, onDelete, deletingId }: TodoListProps) {
  if (todos.length === 0) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No todos yet. Create one above.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {todos.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onDelete={onDelete}
          isDeleting={deletingId === todo.id}
        />
      ))}
    </div>
  );
}
