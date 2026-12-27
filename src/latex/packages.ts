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

/** The packages a preamble already asks for: options are ignored. */
export function packagesInPreamble(src: string): Set<string> {
  return new Set(
    Array.from(src.matchAll(/\\usepackage(?:\[[^\]]*\])?\{([^}]*)\}/g)).flatMap((match) =>
      match[1].split(',').map((name) => name.trim())
    )
  );
}

/** The packages an insert needs and the preamble does not have. */
export function missingPackages(command: string | undefined, src: string): string[] {
  const needed = command ? (COMMAND_PACKAGES[command] ?? []) : [];
  const present = packagesInPreamble(src);
  return needed.filter((name) => !present.has(name));
}

/** The line after which a new \usepackage goes: the last one, or the class. */
export function preambleInsertOffset(src: string): number {
  const uses = Array.from(src.matchAll(/\\usepackage(?:\[[^\]]*\])?\{[^}]*\}/g));
  if (uses.length) {
    const last = uses[uses.length - 1];
    return last.index! + last[0].length;
  }
  const cls = /\\documentclass[^\n]*\n/.exec(src);
  if (cls) {
    return cls.index! + cls[0].length;
  }
  return 0;
}
