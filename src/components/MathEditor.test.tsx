import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MathEditor from './MathEditor';

// The real mathlive needs a browser; here the field is a plain element
// and the contract under test is open, read the value, hand it back.
vi.mock('mathlive', () => ({}));

test('saving hands the field value to onSave', async () => {
  const saved: string[] = [];
  render(<MathEditor latex="x^{2}" onSave={(l) => saved.push(l)} onCancel={vi.fn()} />);

  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  const field = document.querySelector('math-field') as HTMLElement & { value: string };
  field.value = 'y^{3}';
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(saved).toEqual(['y^{3}']);
});

test('cancel calls onCancel and never onSave', async () => {
  const saved: string[] = [];
  const cancel = vi.fn();
  render(<MathEditor latex="x" onSave={(l) => saved.push(l)} onCancel={cancel} />);

  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(cancel).toHaveBeenCalledTimes(1);
  expect(saved).toEqual([]);
});

test("the field starts with the note's formula", async () => {
  render(<MathEditor latex="a+b" onSave={vi.fn()} onCancel={vi.fn()} />);

  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  const field = document.querySelector('math-field') as HTMLElement & { value: string };
  expect(field.value).toBe('a+b');
});
