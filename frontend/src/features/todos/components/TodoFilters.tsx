import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  TodoFilterParams,
  TodoStatus,
  Priority,
} from '../../../types/api.types';

interface TodoFiltersProps {
  filters: TodoFilterParams;
  onChange: (filters: TodoFilterParams) => void;
}

export function TodoFilters({ filters, onChange }: TodoFiltersProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Select
        value={filters.status ?? 'ALL'}
        onValueChange={(value) =>
          onChange({
            ...filters,
            status: value === 'ALL' ? undefined : (value as TodoStatus),
            page: 1,
          })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          <SelectItem value="TODO">To do</SelectItem>
          <SelectItem value="IN_PROGRESS">In progress</SelectItem>
          <SelectItem value="DONE">Done</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.priority ?? 'ALL'}
        onValueChange={(value) =>
          onChange({
            ...filters,
            priority: value === 'ALL' ? undefined : (value as Priority),
            page: 1,
          })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All priorities</SelectItem>
          <SelectItem value="LOW">Low</SelectItem>
          <SelectItem value="MEDIUM">Medium</SelectItem>
          <SelectItem value="HIGH">High</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
