import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { describe, test, expect } from 'vitest';
import { useTodos } from './useTodos';

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('useTodos', () => {
  test('fetches and returns todos', async () => {
    const { result } = renderHook(
      () => useTodos('project-1', { page: 1, pageSize: 20 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data[0].title).toBe('Test Todo');
    expect(result.current.data?.meta.total).toBe(1);
  });

  test('is disabled when projectId is empty', () => {
    const { result } = renderHook(
      () => useTodos('', { page: 1, pageSize: 20 }),
      { wrapper: makeWrapper() }
    );

    expect(result.current.fetchStatus).toBe('idle');
  });
});
