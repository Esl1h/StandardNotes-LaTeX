import { parseHeadings } from './Outline';

test('reads the headings with their lines and nesting', () => {
  const src = '\\section{One}\ntext\n\\subsection{Two}\n  \\subsubsection*{Three}\n';
  const headings = parseHeadings(src);
  expect(headings.map((h) => [h.level, h.title, h.line])).toEqual([
    ['section', 'One', 1],
    ['subsection', 'Two', 3],
    ['subsubsection', 'Three', 4],
  ]);
});

test('keeps nested braces and drops escapes', () => {
  expect(parseHeadings('\\section{The \\TeX{} book{!}}')[0].title).toBe('The TeX{} book{!}');
});

test('skips comments, verbatim and unmatched braces', () => {
  const src = [
    '% \\section{In a comment}',
    '\\begin{verbatim}',
    '\\section{In verbatim}',
    '\\end{verbatim}',
    '\\section{',
    '\\section{Real}',
    '\\subsection{ }',
  ].join('\n');
  expect(parseHeadings(src).map((h) => h.title)).toEqual(['Real']);
});

test('a commented-out verbatim does not swallow the headings', () => {
  const src = '% \\begin{verbatim}\n\\section{After}\n\\end{verbatim}\n\\section{Kept}';
  // The commented \begin never turns the state on, so {After} is read.
  expect(parseHeadings(src).map((h) => h.title)).toEqual(['After', 'Kept']);
});

test('an empty document has no headings', () => {
  expect(parseHeadings('')).toEqual([]);
});

test('an escaped percent sign is not a comment', () => {
  expect(parseHeadings('\\section{50\\% off} % note').map((h) => h.title)).toEqual(['50% off']);
});
