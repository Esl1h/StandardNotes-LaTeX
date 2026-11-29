import {
  Bold as BoldIcon,
  CaseSensitive,
  Code,
  Equal,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pi,
  Radical,
  Sigma,
  Superscript,
  Table,
  TextQuote,
  type LucideIcon,
} from 'lucide-react';

/**
 * One insertion into the source. A snippet is LaTeX with `|` marking where
 * the caret lands; a wrap pair goes around the selection, or makes an empty
 * one when there is no selection.
 */
export interface ToolDef {
  id: string;
  label: string;
  /** The drawn symbol for the button; the glyph when there is no icon. */
  icon?: LucideIcon;
  glyph?: string;
  /** Toolbar group; tools of one group sit together. */
  group: string;
  snippet?: string;
  wrap?: [string, string];
}

export const TOOLS: ToolDef[] = [
  {
    id: 'section',
    label: 'Section',
    icon: Heading1,
    group: 'Structure',
    snippet: '\\section{|}\n',
  },
  {
    id: 'subsection',
    label: 'Subsection',
    icon: Heading2,
    group: 'Structure',
    snippet: '\\subsection{|}\n',
  },
  {
    id: 'paragraph',
    label: 'Paragraph heading',
    icon: Heading3,
    group: 'Structure',
    snippet: '\\paragraph{|}\n',
  },
  { id: 'bold', label: 'Bold', icon: BoldIcon, group: 'Text', wrap: ['\\textbf{', '}'] },
  { id: 'italic', label: 'Italic', icon: Italic, group: 'Text', wrap: ['\\textit{', '}'] },
  { id: 'emph', label: 'Emphasis', icon: CaseSensitive, group: 'Text', wrap: ['\\emph{', '}'] },
  { id: 'inline-math', label: 'Inline math', icon: Pi, group: 'Math', wrap: ['$', '$'] },
  {
    id: 'display-math',
    label: 'Display math',
    icon: Sigma,
    group: 'Math',
    snippet: '\\[\n  |\n\\]\n',
  },
  {
    id: 'align',
    label: 'Aligned equations',
    icon: Equal,
    group: 'Math',
    snippet: '\\begin{align}\n  | &= \n\\end{align}\n',
  },
  { id: 'frac', label: 'Fraction', glyph: '⁄', group: 'Math', wrap: ['\\frac{', '}{ }'] },
  { id: 'sqrt', label: 'Square root', icon: Radical, group: 'Math', wrap: ['\\sqrt{', '}'] },
  {
    id: 'itemize',
    label: 'Bullet list',
    icon: List,
    group: 'Blocks',
    snippet: '\\begin{itemize}\n  \\item |\n\\end{itemize}\n',
  },
  {
    id: 'enumerate',
    label: 'Numbered list',
    icon: ListOrdered,
    group: 'Blocks',
    snippet: '\\begin{enumerate}\n  \\item |\n\\end{enumerate}\n',
  },
  {
    id: 'tabular',
    label: 'Table',
    icon: Table,
    group: 'Blocks',
    snippet: '\\begin{tabular}{ll}\n  \\hline\n  | & \\\\\n  \\hline\n\\end{tabular}\n',
  },
  {
    id: 'quote',
    label: 'Quotation',
    icon: TextQuote,
    group: 'Blocks',
    snippet: '\\begin{quote}\n  |\n\\end{quote}\n',
  },
  {
    id: 'verbatim',
    label: 'Verbatim block',
    icon: Code,
    group: 'Blocks',
    snippet: '\\begin{verbatim}\n|\n\\end{verbatim}\n',
  },
  {
    id: 'footnote',
    label: 'Footnote',
    icon: Superscript,
    group: 'Blocks',
    wrap: ['\\footnote{', '}'],
  },
];
