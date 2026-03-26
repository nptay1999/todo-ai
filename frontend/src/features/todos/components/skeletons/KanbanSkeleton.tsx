import { Skeleton } from '@/components/ui/skeleton';

export function KanbanSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-4">
      {Array.from({ length: 3 }).map((_, col) => (
        <div key={col} className="rounded-lg border p-4 space-y-3">
          <Skeleton className="h-5 w-24" />
          {Array.from({ length: 3 }).map((_, row) => (
            <Skeleton key={row} className="h-20 w-full rounded-md" />
          ))}
        </div>
      ))}
    </div>
  );
}
