import { missingPackages, packagesInPreamble, preambleInsertOffset } from './packages';

const PRE = '\\documentclass{article}\n\\usepackage[T1]{fontenc}\n\\usepackage{amsmath,hyperref}\n';

test('reads the packages the preamble asks for', () => {
  expect(packagesInPreamble(PRE)).toEqual(new Set(['fontenc', 'amsmath', 'hyperref']));
  expect(packagesInPreamble('')).toEqual(new Set());
});

test('reports the missing packages of a command', () => {
  expect(missingPackages('align', PRE)).toEqual([]);
  expect(missingPackages('align', '\\documentclass{article}\n')).toEqual(['amsmath']);
  expect(missingPackages('section', PRE)).toEqual([]);
  expect(missingPackages(undefined, PRE)).toEqual([]);
});

test('inserts on the line after the last usepackage', () => {
  expect(preambleInsertOffset(PRE)).toBe(PRE.length);
  const trailing = '\\documentclass{article}\n\\usepackage{xcolor} % colors\n\\begin{document}\n';
  expect(preambleInsertOffset(trailing)).toBe(trailing.indexOf('\\begin'));
});

test('a commented-out package, or one in the body, does not count', () => {
  const src =
    '\\documentclass{article}\n% \\usepackage{amsmath}\n\\begin{document}\n\\usepackage{amsmath}\n';
  expect(missingPackages('align', src)).toEqual(['amsmath']);
  expect(preambleInsertOffset(src)).toBe(src.indexOf('%'));
});

test('stays in the preamble when the document starts on the same line', () => {
  const src = '\\documentclass{article}\\begin{document}x\\end{document}\n';
  expect(preambleInsertOffset(src)).toBe(src.indexOf('\\begin'));
});

test('inserts after the class when there is no usepackage', () => {
  const src = '\\documentclass{article}\n\\begin{document}\n';
  expect(preambleInsertOffset(src)).toBe(src.indexOf('\n') + 1);
  expect(preambleInsertOffset('')).toBe(0);
});
