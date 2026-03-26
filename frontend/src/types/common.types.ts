export type ViewMode = 'list' | 'kanban';

export type SortOrder = 'asc' | 'desc';

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}
