import { Project } from '../../../types/api.types';
import { ProjectCard } from './ProjectCard';

interface ProjectListProps {
  projects: Project[];
  onDelete: (id: string) => void;
  deletingId: string | null;
}

export function ProjectList({
  projects,
  onDelete,
  deletingId,
}: ProjectListProps) {
  if (projects.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-12">
        No projects yet. Create one to get started.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          onDelete={onDelete}
          isDeleting={deletingId === project.id}
        />
      ))}
    </div>
  );
}
