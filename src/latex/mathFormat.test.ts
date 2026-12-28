import { formatMathReplacement } from './mathFormat';

test('inline math goes back to dollars', () => {
  expect(formatMathReplacement('inline', undefined, 'x^2')).toBe('$x^2$');
});

test('display math goes back to brackets', () => {
  expect(formatMathReplacement('display', undefined, '\\frac{1}{2}')).toBe(
    '\\[\n  \\frac{1}{2}\n\\]'
  );
});

test('a named environment keeps its name', () => {
  expect(formatMathReplacement('env', 'equation', 'x = 1')).toBe(
    '\\begin{equation}\n  x = 1\n\\end{equation}'
  );
  expect(formatMathReplacement('env', 'align', 'a &= b')).toBe(
    '\\begin{align}\n  a &= b\n\\end{align}'
  );
});

test('anonymous display environments become brackets', () => {
  expect(formatMathReplacement('env', 'math', 'y')).toBe('\\[\n  y\n\\]');
  expect(formatMathReplacement('env', 'displaymath', 'y')).toBe('\\[\n  y\n\\]');
});

test('the body is trimmed', () => {
  expect(formatMathReplacement('inline', undefined, '  x  ')).toBe('$x$');
});

test('an environment the editor hands back whole is not wrapped again', () => {
  const equation = '\\begin{equation}x = 1\\end{equation}';
  expect(formatMathReplacement('env', 'equation', equation)).toBe(equation);
});
