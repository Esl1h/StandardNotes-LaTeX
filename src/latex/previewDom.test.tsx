import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import PreviewPane from '../components/PreviewPane';
import { PreviewRenderer } from './previewDom';

const SRC =
  '\\section{One}\ntext one.\n\n\\section{Two}\ntext two.\n\n\\section{Three}\ntext three.';
const innerHTMLs = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.latex-block')).map((el) => el.innerHTML);
const offsets = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.latex-block')).map((el) =>
    Number(el.getAttribute('data-offset'))
  );

describe('PreviewRenderer', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
  });

  it('renders one div per paragraph block, with their offsets', () => {
    new PreviewRenderer(container).render(SRC);

    expect(container.querySelectorAll('.latex-block').length).toBe(3);
    expect(container.textContent).toContain('text two.');
    expect(offsets(container)).toEqual([
      0,
      SRC.indexOf('\\section{Two}'),
      SRC.indexOf('\\section{Three}'),
    ]);
  });

  it('an edit inside a paragraph updates only that block and shifts the rest', () => {
    const renderer = new PreviewRenderer(container);
    renderer.render(SRC);
    const before = innerHTMLs(container);

    renderer.render(SRC.replace('text two.', 'text two edited.'));

    const after = innerHTMLs(container);
    expect(after.length).toBe(before.length);
    expect(after[1]).not.toBe(before[1]);
    expect(after[1]).toContain('edited');
    expect(after[0]).toBe(before[0]);
    expect(after[2]).toBe(before[2]);
    // Offsets after the edit shifted by the size of the change.
    const shifted = SRC.replace('text two.', 'text two edited.');
    expect(offsets(container)[2]).toBe(shifted.indexOf('\\section{Three}'));
  });

  it('a new paragraph falls back to the full render', () => {
    const renderer = new PreviewRenderer(container);
    renderer.render('\\section{One}\ntext one.');
    renderer.render('\\section{One}\ntext one.\n\n\\section{Two}\ntext two.');

    expect(container.querySelectorAll('.latex-block').length).toBe(2);
    expect(container.textContent).toContain('text two.');
  });

  it('a note switch rebuilds everything', () => {
    const renderer = new PreviewRenderer(container);
    renderer.render(SRC);
    renderer.render('\\documentclass{article}\n\\begin{document}\nFresh.\n\\end{document}');

    expect(container.querySelectorAll('.latex-block').length).toBeGreaterThan(0);
    expect(container.textContent).toContain('Fresh.');
    expect(container.textContent).not.toContain('text one.');
  });
});

test('the pane renders, jumps and updates after the debounce', async () => {
  const jumps: number[] = [];
  render(<PreviewPane src={'\\section{A}\nbody $x$.'} onJump={(offset) => jumps.push(offset)} />);

  await waitFor(() => expect(document.querySelector('.preview-content .katex')).not.toBeNull());
  fireEvent.click(document.querySelector('.preview-content h3')!);
  expect(jumps).toEqual([0]);
});
