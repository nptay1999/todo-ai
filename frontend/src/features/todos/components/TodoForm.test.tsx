import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TodoForm } from './TodoForm';

describe('TodoForm', () => {
  it('shows inline error when title is empty on submit', async () => {
    const onSubmit = vi.fn();
    render(<TodoForm onSubmit={onSubmit} isLoading={false} />);

    await userEvent.click(screen.getByRole('button', { name: /create todo/i }));

    await waitFor(() => {
      expect(screen.getByText('Title is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with correct values', async () => {
    const onSubmit = vi.fn();
    render(<TodoForm onSubmit={onSubmit} isLoading={false} />);

    await userEvent.type(
      screen.getByPlaceholderText('What needs to be done?'),
      'Write tests'
    );
    await userEvent.click(screen.getByRole('button', { name: /create todo/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ title: 'Write tests' });
    });
  });

  it('disables submit button when loading', () => {
    render(<TodoForm onSubmit={vi.fn()} isLoading={true} />);
    expect(screen.getByRole('button', { name: /creating/i })).toBeDisabled();
  });
});
