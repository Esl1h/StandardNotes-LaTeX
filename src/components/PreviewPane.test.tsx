import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import PreviewPane, { type MathEdit } from './PreviewPane';

test('clicking a block reports its source offset', async () => {
  const jumps: number[] = [];
  render(<PreviewPane src={'\\section{A}\nbody text.'} onJump={(offset) => jumps.push(offset)} />);

  await waitFor(() => expect(document.querySelector('.latex-block h3')).not.toBeNull());
  fireEvent.click(document.querySelector('.latex-block h3')!);

  expect(jumps).toEqual([0]);
});

test('a click outside a block does not jump', async () => {
  const jumps: number[] = [];
  render(<PreviewPane src={'\\section{A}'} onJump={(offset) => jumps.push(offset)} />);

  await waitFor(() => expect(document.querySelector('.latex-block')).not.toBeNull());
  fireEvent.click(document.querySelector('.preview-scroll')!);

  expect(jumps).toEqual([]);
});

test('a formula reports where it is now, after edits above it and in a repeated block', async () => {
  const edits: MathEdit[] = [];
  const pane = (src: string) => <PreviewPane src={src} onEditMath={(math) => edits.push(math)} />;
  const last = () => Array.from(document.querySelectorAll('.math')).at(-1)!;
  const { rerender } = render(pane('One.\n\nSame $k$.\n\nSame $k$.'));
  await waitFor(() => expect(document.querySelectorAll('.math').length).toBe(2));

  const typed = 'One more.\n\nSame $k$.\n\nSame $k$.';
  rerender(pane(typed));
  // The preview still shows the text before the edit: its offsets are stale.
  fireEvent.click(last());
  expect(edits).toEqual([]);

  await waitFor(() =>
    expect(document.querySelector('.latex-block')).toHaveTextContent('One more.')
  );
  fireEvent.click(last());
  expect(edits[0]).toMatchObject({ from: typed.lastIndexOf('$k$'), to: typed.length - 1 });
});
