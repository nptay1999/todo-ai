import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { projectsApi } from '../api/projects.api';
import {
  CreateProjectPayload,
  UpdateProjectPayload,
} from '../../../types/api.types';

export function useProjectMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['projects'] });

  const createProject = useMutation({
    mutationFn: (payload: CreateProjectPayload) => projectsApi.create(payload),
    onSuccess: () => {
      invalidate();
      toast.success('Project created');
    },
  });

  const updateProject = useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateProjectPayload) =>
      projectsApi.update(id, payload),
    onSuccess: invalidate,
  });

  const deleteProject = useMutation({
    mutationFn: projectsApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success('Project deleted');
    },
  });

  return { createProject, updateProject, deleteProject };
}
