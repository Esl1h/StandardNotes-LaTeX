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

test('inserts after the last usepackage', () => {
  const at = preambleInsertOffset(PRE);
  expect(`${PRE.slice(0, at)}\n\\usepackage{xcolor}${PRE.slice(at)}`).toBe(
    `${PRE}\\usepackage{xcolor}\n`
  );
});

test('inserts after the class when there is no usepackage', () => {
  const src = '\\documentclass{article}\n\\begin{document}\n';
  expect(preambleInsertOffset(src)).toBe(src.indexOf('\n') + 1);
  expect(preambleInsertOffset('')).toBe(0);
});
