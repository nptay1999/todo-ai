import { apiClient } from '../../../lib/axios';
import {
  Project,
  SingleResponse,
  PaginatedResponse,
  CreateProjectPayload,
  UpdateProjectPayload,
} from '../../../types/api.types';

export const projectsApi = {
  getAll: async (): Promise<Project[]> => {
    const { data } =
      await apiClient.get<PaginatedResponse<Project>>('/projects');
    return data.data;
  },

  getOne: async (id: string): Promise<Project> => {
    const { data } = await apiClient.get<SingleResponse<Project>>(
      `/projects/${id}`
    );
    return data.data;
  },

  create: async (payload: CreateProjectPayload): Promise<Project> => {
    const { data } = await apiClient.post<SingleResponse<Project>>(
      '/projects',
      payload
    );
    return data.data;
  },

  update: async (
    id: string,
    payload: UpdateProjectPayload
  ): Promise<Project> => {
    const { data } = await apiClient.patch<SingleResponse<Project>>(
      `/projects/${id}`,
      payload
    );
    return data.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`);
  },
};
