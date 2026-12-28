import { blankComments } from './comments';

/**
 * The packages some commands need, added to the preamble when a toolbar
 * insert uses them. Only commands the preview renders get entries.
 */
export const COMMAND_PACKAGES: Record<string, string[]> = {
  align: ['amsmath'],
  pmatrix: ['amsmath'],
  cases: ['amsmath'],
  bmatrix: ['amsmath'],
};

/** The source before the document body, without its comments. */
const preambleOf = (src: string) => blankComments(src).split('\\begin{document}', 1)[0];

/** The packages a preamble already asks for: options are ignored. */
export function packagesInPreamble(src: string): Set<string> {
  return new Set(
    Array.from(preambleOf(src).matchAll(/\\usepackage(?:\[[^\]]*\])?\{([^}]*)\}/g)).flatMap(
      (match) => match[1].split(',').map((name) => name.trim())
    )
  );
}

/** The packages an insert needs and the preamble does not have. */
export function missingPackages(command: string | undefined, src: string): string[] {
  const needed = command ? (COMMAND_PACKAGES[command] ?? []) : [];
  const present = packagesInPreamble(src);
  return needed.filter((name) => !present.has(name));
}

/** Where a new \usepackage line goes: under the last one, or under the class. */
export function preambleInsertOffset(src: string): number {
  const preamble = preambleOf(src);
  const last = Array.from(
    preamble.matchAll(/\\(?:documentclass|usepackage)(?:\[[^\]]*\])?\{[^}]*\}/g)
  ).at(-1);
  if (!last) return 0;
  const lineEnd = preamble.indexOf('\n', last.index + last[0].length);
  return lineEnd === -1 ? preamble.length : lineEnd + 1;
}
