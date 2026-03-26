import { http, HttpResponse } from 'msw';

const API_BASE = 'http://localhost:3000/api/v1';

export const handlers = [
  http.get(`${API_BASE}/projects`, () => {
    return HttpResponse.json({
      data: [
        {
          id: 'project-1',
          name: 'Test Project',
          description: null,
          userId: 'user-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      meta: { total: 1, page: 1, pageSize: 20, totalPages: 1 },
    });
  }),

  http.get(`${API_BASE}/projects/:projectId/todos`, () => {
    return HttpResponse.json({
      data: [
        {
          id: 'todo-1',
          title: 'Test Todo',
          description: null,
          status: 'TODO',
          priority: 'MEDIUM',
          dueDate: null,
          projectId: 'project-1',
          userId: 'user-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      meta: { total: 1, page: 1, pageSize: 20, totalPages: 1 },
    });
  }),
];
