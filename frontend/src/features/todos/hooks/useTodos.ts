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
