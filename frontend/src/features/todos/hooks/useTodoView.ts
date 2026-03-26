import { useState, useEffect } from 'react';
import { ViewMode } from '../../../types/common.types';

const STORAGE_KEY = 'todo-view-mode';

export function useTodoView() {
  const [view, setView] = useState<ViewMode>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'kanban' ? 'kanban' : 'list';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, view);
  }, [view]);

  return { view, setView };
}
