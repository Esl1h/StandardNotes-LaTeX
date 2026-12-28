import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Workspace from './Workspace';
import { setPreferenceStore } from '../core/preferences';

// The real mathlive needs a browser; the dialog's contract under test is
// open, take the field's value, save back into the note.
vi.mock('mathlive', () => ({}));

const memoryStore = (initial: Record<string, unknown> = {}) => {
  const data: Record<string, unknown> = { ...initial };
  return {
    get: (key: string) => data[key],
    set: (key: string, value: string) => {
      data[key] = value;
    },
  };
};

test('saving a formula works from preview-only mode, where no source pane is mounted', async () => {
  window.localStorage.clear();
  setPreferenceStore(memoryStore({ view: 'preview' }));
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'Energia $x^{2}$ aqui.'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );

  await waitFor(() => expect(document.querySelector('.math[data-from]')).not.toBeNull());
  fireEvent.click(document.querySelector('.math[data-from]')!);
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());

  const field = document.querySelector('math-field') as HTMLElement & { value: string };
  field.value = 'y^{2}';
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => expect(texts.at(-1)).toBe('Energia $y^{2}$ aqui.'));
  // The dialog is gone, and the view came back to split for the next edit.
  expect(screen.queryByRole('dialog')).toBeNull();
});

const openFormula = async (rawText: string) => {
  window.localStorage.clear();
  setPreferenceStore(memoryStore({ view: 'preview' }));
  const texts: string[] = [];
  const ui = (text: string, epoch: number) => (
    <Workspace
      rawText={text}
      epoch={epoch}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );
  const { rerender } = render(ui(rawText, 0));
  await waitFor(() => expect(document.querySelector('.math[data-from]')).not.toBeNull());
  fireEvent.click(document.querySelector('.math[data-from]')!);
  await waitFor(() => expect(document.querySelector('math-field')).not.toBeNull());
  return { texts, show: (text: string, epoch: number) => rerender(ui(text, epoch)) };
};

test('saving an equation keeps its environment', async () => {
  const { texts } = await openFormula('Hi\n\n\\begin{equation}\n  a = b\n\\end{equation}\n');

  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(texts.at(-1)).toBe('Hi\n\n\\begin{equation}a = b\\end{equation}\n');
});

test('opening another note closes the formula editor', async () => {
  const { texts, show } = await openFormula('A $x$.');

  show('Another note.', 1);

  expect(screen.queryByRole('dialog')).toBeNull();
  expect(texts).toEqual([]);
});

test('a formula is not saved over a note that changed under the dialog', async () => {
  const { texts, show } = await openFormula('A $x$.');

  show('Remote words, A $x$.', 0);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(texts).toEqual([]);
  expect(screen.getByRole('status')).toHaveTextContent(/note changed/i);
  // Still open, so the formula can be copied.
  expect(screen.getByRole('dialog')).toBeVisible();
});
