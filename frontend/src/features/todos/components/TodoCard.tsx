import { Trash2 } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Todo } from '../../../types/api.types';

const priorityVariant: Record<
  Todo['priority'],
  'default' | 'secondary' | 'destructive'
> = {
  LOW: 'secondary',
  MEDIUM: 'default',
  HIGH: 'destructive',
};

interface TodoCardProps {
  todo: Todo;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

export function TodoCard({ todo, onDelete, isDeleting }: TodoCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <CardTitle className="text-sm font-medium leading-tight">
            {todo.title}
          </CardTitle>
          {todo.description && (
            <CardDescription className="mt-1 line-clamp-2 text-xs">
              {todo.description}
            </CardDescription>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge variant={priorityVariant[todo.priority]} className="text-xs">
              {todo.priority}
            </Badge>
            {todo.dueDate && (
              <Badge variant="outline" className="text-xs">
                {new Date(todo.dueDate).toLocaleDateString()}
              </Badge>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(todo.id)}
          disabled={isDeleting}
          aria-label="Delete todo"
        >
          <Trash2 className="h-3 w-3 text-destructive" />
        </Button>
      </CardHeader>
    </Card>
  );
}
