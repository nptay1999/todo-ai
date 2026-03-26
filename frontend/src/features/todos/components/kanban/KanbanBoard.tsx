import {
  DndContext,
  DragEndEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { KanbanColumn } from './KanbanColumn';
import { Todo, TodoStatus } from '../../../../types/api.types';
import { useTodoMutations } from '../../hooks/useTodoMutations';

const COLUMNS: TodoStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

interface KanbanBoardProps {
  todos: Todo[];
  projectId: string;
}

export function KanbanBoard({ todos, projectId }: KanbanBoardProps) {
  const { updateTodo } = useTodoMutations(projectId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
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
