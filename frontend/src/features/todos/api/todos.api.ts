import { apiClient } from '../../../lib/axios';
import {
  Todo,
  SingleResponse,
  PaginatedResponse,
  TodoFilterParams,
  CreateTodoPayload,
  UpdateTodoPayload,
} from '../../../types/api.types';

export const todosApi = {
  getAll: async (
    projectId: string,
    params: TodoFilterParams
  ): Promise<PaginatedResponse<Todo>> => {
    const { data } = await apiClient.get<PaginatedResponse<Todo>>(
      `/projects/${projectId}/todos`,
      { params }
    );
    return data;
  },

  create: async (
    projectId: string,
    payload: CreateTodoPayload
  ): Promise<Todo> => {
    const { data } = await apiClient.post<SingleResponse<Todo>>(
      `/projects/${projectId}/todos`,
      payload
    );
    return data.data;
  },

  update: async (todoId: string, payload: UpdateTodoPayload): Promise<Todo> => {
    const { data } = await apiClient.patch<SingleResponse<Todo>>(
      `/todos/${todoId}`,
      payload
    );
    return data.data;
  },

  remove: async (todoId: string): Promise<void> => {
    await apiClient.delete(`/todos/${todoId}`);
  },
};
