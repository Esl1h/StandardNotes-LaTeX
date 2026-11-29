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

test('an empty document has no headings', () => {
  expect(parseHeadings('')).toEqual([]);
});
