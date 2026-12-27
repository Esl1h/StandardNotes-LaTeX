/**
 * Formats the LaTeX source with prettier, loaded in a chunk of its own
 * with the plugin. Two passes: the printer does not reach a stable
 * spacing inside math on the first one.
 */
export async function formatLatex(src: string): Promise<string> {
  const [prettier, plugin] = await Promise.all([
    import('prettier/standalone'),
    import('@unified-latex/unified-latex-prettier'),
  ]);
  const options = {
    parser: 'latex-parser',
    plugins: [plugin.prettierPluginLatex],
    printWidth: 72,
  };
  return prettier.format(await prettier.format(src, options), options);
}
