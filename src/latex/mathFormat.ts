/**
 * How an edited formula is written back into the source: inline math
 * returns to dollar signs, display math to brackets, and an environment
 * keeps its name (equation, align, ...).
 */
export type MathKind = 'inline' | 'display' | 'env';

export function formatMathReplacement(
  kind: MathKind,
  env: string | undefined,
  latex: string
): string {
  const body = latex.trim();
  if (kind === 'inline') {
    return `$${body}$`;
  }
  // MathLive takes and returns an environment whole.
  if (kind === 'env' && body.startsWith(`\\begin{${env}}`) && body.endsWith(`\\end{${env}}`)) {
    return body;
  }
  if (kind === 'display' || env === undefined || env === 'math' || env === 'displaymath') {
    return `\\[\n  ${body}\n\\]`;
  }
  return `\\begin{${env}}\n  ${body}\n\\end{${env}}`;
}
