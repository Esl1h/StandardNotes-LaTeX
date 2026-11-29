/**
 * One insertion into the source. A snippet is LaTeX with `|` marking where
 * the caret lands; a wrap pair goes around the selection, or makes an empty
 * one when there is no selection.
 */
export interface ToolDef {
  id: string;
  label: string;
  /** Short text for the button. */
  glyph: string;
  /** Toolbar group; tools of one group sit together. */
  group: string;
  snippet?: string;
  wrap?: [string, string];
}

export const TOOLS: ToolDef[] = [
  { id: 'section', label: 'Section', glyph: 'H1', group: 'Structure', snippet: '\\section{|}\n' },
  {
    id: 'subsection',
    label: 'Subsection',
    glyph: 'H2',
    group: 'Structure',
    snippet: '\\subsection{|}\n',
  },
  {
    id: 'paragraph',
    label: 'Paragraph heading',
    glyph: 'H3',
    group: 'Structure',
    snippet: '\\paragraph{|}\n',
  },
  { id: 'bold', label: 'Bold', glyph: 'B', group: 'Text', wrap: ['\\textbf{', '}'] },
  { id: 'italic', label: 'Italic', glyph: 'I', group: 'Text', wrap: ['\\textit{', '}'] },
  { id: 'emph', label: 'Emphasis', glyph: 'Em', group: 'Text', wrap: ['\\emph{', '}'] },
  { id: 'inline-math', label: 'Inline math', glyph: '$', group: 'Math', wrap: ['$', '$'] },
  {
    id: 'display-math',
    label: 'Display math',
    glyph: '$$',
    group: 'Math',
    snippet: '\\[\n  |\n\\]\n',
  },
  {
    id: 'align',
    label: 'Aligned equations',
    glyph: '≡',
    group: 'Math',
    snippet: '\\begin{align}\n  | &= \n\\end{align}\n',
  },
  { id: 'frac', label: 'Fraction', glyph: '⁄', group: 'Math', wrap: ['\\frac{', '}{ }'] },
  { id: 'sqrt', label: 'Square root', glyph: '√', group: 'Math', wrap: ['\\sqrt{', '}'] },
  {
    id: 'itemize',
    label: 'Bullet list',
    glyph: '•',
    group: 'Blocks',
    snippet: '\\begin{itemize}\n  \\item |\n\\end{itemize}\n',
  },
  {
    id: 'enumerate',
    label: 'Numbered list',
    glyph: '1.',
    group: 'Blocks',
    snippet: '\\begin{enumerate}\n  \\item |\n\\end{enumerate}\n',
  },
  {
    id: 'tabular',
    label: 'Table',
    glyph: '⊞',
    group: 'Blocks',
    snippet: '\\begin{tabular}{ll}\n  \\hline\n  | & \\\\\n  \\hline\n\\end{tabular}\n',
  },
  {
    id: 'quote',
    label: 'Quotation',
    glyph: '❝',
    group: 'Blocks',
    snippet: '\\begin{quote}\n  |\n\\end{quote}\n',
  },
  {
    id: 'verbatim',
    label: 'Verbatim block',
    glyph: '{ }',
    group: 'Blocks',
    snippet: '\\begin{verbatim}\n|\n\\end{verbatim}\n',
  },
  { id: 'footnote', label: 'Footnote', glyph: '¹', group: 'Blocks', wrap: ['\\footnote{', '}'] },
];
