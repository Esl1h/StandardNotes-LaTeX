import { formatLatex } from './format';

test('normalizes spacing and braces, and stays idempotent', async () => {
  const src = '\\section{A}   texto    $x^2$   depois.\n';
  const once = await formatLatex(src);
  expect(once).toContain('texto $x^{2}$ depois.');
  const twice = await formatLatex(once);
  expect(twice).toBe(once);
});

test('keeps verbatim blocks as written', async () => {
  const src = '\\begin{verbatim}\n  keep    me\n\\end{verbatim}\n';
  const formatted = await formatLatex(src);
  // One trailing newline comes from the formatter's own discipline.
  expect(formatted.trim()).toBe(src.trim());
});

test('breaks long lines at the print width', async () => {
  const long = '\\section{A}\n' + 'word '.repeat(40) + '\n';
  const formatted = await formatLatex(long);
  expect(formatted.split('\n').every((line) => line.length <= 80)).toBe(true);
});
