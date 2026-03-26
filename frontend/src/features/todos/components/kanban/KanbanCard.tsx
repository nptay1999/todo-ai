import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Todo } from '../../../../types/api.types';

const priorityVariant: Record<
  Todo['priority'],
  'default' | 'secondary' | 'destructive'
> = {
  LOW: 'secondary',
  MEDIUM: 'default',
  HIGH: 'destructive',
};

interface KanbanCardProps {
  todo: Todo;
}

export function KanbanCard({ todo }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab active:cursor-grabbing"
    >
      <CardHeader className="p-3">
        <CardTitle className="text-sm font-medium leading-tight">
          {todo.title}
        </CardTitle>
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge variant={priorityVariant[todo.priority]} className="text-xs">
            {todo.priority}
          </Badge>
          {todo.dueDate && (
            <Badge variant="outline" className="text-xs">
              {new Date(todo.dueDate).toLocaleDateString()}
            </Badge>
          )}
        </div>
      </CardHeader>
    </Card>
  );
}
