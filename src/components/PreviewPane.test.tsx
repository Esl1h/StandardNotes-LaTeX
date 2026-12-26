import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import PreviewPane from './PreviewPane';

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
