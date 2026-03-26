import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Project } from '../../../types/api.types';

interface ProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

export function ProjectCard({
  project,
  onDelete,
  isDeleting,
}: ProjectCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <CardTitle className="truncate">
            <Link
              to={`/projects/${project.id}/todos`}
              className="hover:underline"
            >
              {project.name}
            </Link>
          </CardTitle>
          {project.description && (
            <CardDescription className="mt-1 line-clamp-2">
              {project.description}
            </CardDescription>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(project.id)}
          disabled={isDeleting}
          aria-label="Delete project"
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </CardHeader>
    </Card>
  );
}
