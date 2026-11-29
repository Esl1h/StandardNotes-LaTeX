import fc from 'fast-check';
import { latexTitle, notePreview, PREVIEW_LIMIT, truncatePreview } from './preview';

test('shows the title and the format of a document', () => {
  expect(notePreview('\\documentclass{article}\n\\title{ On Roots }\n\\begin{document}x')).toBe(
    'On Roots · LaTeX'
  );
});

test('the title reading survives escapes and nesting', () => {
  expect(latexTitle('\\title{The \\TeX{} book}')).toBe('The TeX{} book');
  expect(latexTitle('\\title{a{b}c}')).toBe('a{b}c');
  expect(latexTitle('\\title{}')).toBeUndefined();
  expect(latexTitle('\\newtitle{x} \\title{real}')).toBe('real');
});

test('shows the start of the text when there is no title', () => {
  expect(notePreview('\\section{A}\nB')).toBe('\\section{A} B');
});

test('is never empty and never longer than the limit', () => {
  fc.assert(
    fc.property(fc.string(), (text) => {
      const preview = truncatePreview(text);
      expect(preview.length).toBeGreaterThan(0);
      expect(preview.length).toBeLessThanOrEqual(PREVIEW_LIMIT);
    })
  );
});
