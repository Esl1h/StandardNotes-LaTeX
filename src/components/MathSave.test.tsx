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
