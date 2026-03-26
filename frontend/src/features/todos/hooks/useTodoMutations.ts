import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { todosApi } from '../api/todos.api';
import { CreateTodoPayload, UpdateTodoPayload } from '../../../types/api.types';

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
    mutationFn: ({ id, ...payload }: { id: string } & UpdateTodoPayload) =>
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
