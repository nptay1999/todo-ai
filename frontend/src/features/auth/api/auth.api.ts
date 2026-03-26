import { apiClient } from '../../../lib/axios';
import { SingleResponse, User } from '../../../types/api.types';

export const authApi = {
  me: async (): Promise<User> => {
    const { data } = await apiClient.post<SingleResponse<User>>('/auth/me');
    return data.data;
  },
};
