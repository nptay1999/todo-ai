import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageLayout } from '../../../shared/components/PageLayout';
import { ProjectList } from '../components/ProjectList';
import { ProjectForm } from '../components/ProjectForm';
import { useProjects } from '../hooks/useProjects';
import { useProjectMutations } from '../hooks/useProjectMutations';

export function ProjectsPage() {
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: projects = [], isLoading } = useProjects();
  const { createProject, deleteProject } = useProjectMutations();

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteProject.mutateAsync(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">My Projects</h1>
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="mr-2 h-4 w-4" />
            New project
          </Button>
        </div>

        {showForm && (
          <ProjectForm
            onSubmit={(values) => {
              createProject.mutate(values, {
                onSuccess: () => setShowForm(false),
              });
            }}
            isLoading={createProject.isPending}
            onCancel={() => setShowForm(false)}
          />
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
        ) : (
          <ProjectList
            projects={projects}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
        )}
      </div>
    </PageLayout>
  );
}
