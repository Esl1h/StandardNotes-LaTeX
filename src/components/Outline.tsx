import React, { useMemo } from 'react';
import { blankComments } from '../latex/comments';

/** The heading commands the outline lists, deepest last. */
const LEVELS = [
  'part',
  'chapter',
  'section',
  'subsection',
  'subsubsection',
  'paragraph',
  'subparagraph',
] as const;
const HEADING = new RegExp(`^\\s*\\\\(${LEVELS.join('|')})\\*?\\s*\\{`);

export interface Heading {
  /** The command name, without the backslash. */
  level: string;
  /** The braces' content, with escape sequences resolved. */
  title: string;
  /** The 0-based offset of the command in the source. */
  offset: number;
  /** The 1-based line the command starts on. */
  line: number;
}

/** The content of the braces that open at `start` (the index of `{`). */
function bracesArgument(src: string, start: number): string | undefined {
  let depth = 1;
  let title = '';
  for (let i = start + 1; i < src.length && depth > 0; i++) {
    const char = src[i];
    if (char === '\\') {
      const next = src[i + 1];
      if (next === undefined) return undefined;
      // The escape's backslash is dropped and the character kept, so
      // \&, \{ and \TeX read as they typeset.
      title += next;
      i++;
    } else if (char === '{') {
      depth++;
      title += char;
    } else if (char === '}') {
      depth--;
      if (depth > 0) title += char;
    } else {
      title += char;
    }
  }
  return depth === 0 ? title : undefined;
}

/**
 * The document's headings, in source order. Lines inside verbatim blocks
 * and comments are skipped; starred and nested titles are read as written.
 */
export function parseHeadings(src: string): Heading[] {
  const headings: Heading[] = [];
  let inVerbatim = false;
  let line = 1;
  let offset = 0;
  for (const raw of src.split('\n')) {
    const withoutComment = inVerbatim ? raw : blankComments(raw);
    // The verbatim state reads the line without its comment too: a
    // commented-out \begin{verbatim} must not swallow the headings.
    if (/^\s*\\begin\{(verbatim|lstlisting|minted)\}/.test(withoutComment)) {
      inVerbatim = true;
    } else if (/^\s*\\end\{(verbatim|lstlisting|minted)\}/.test(withoutComment)) {
      inVerbatim = false;
    } else if (!inVerbatim) {
      const match = HEADING.exec(withoutComment);
      if (match) {
        const title = bracesArgument(withoutComment, match[0].length - 1);
        if (title !== undefined && title.trim() !== '') {
          headings.push({ level: match[1], title: title.trim(), offset, line });
        }
      }
    }
    offset += raw.length + 1;
    line++;
  }
  return headings;
}

interface OutlineProps {
  src: string;
  onJump: (offset: number) => void;
}

/** The side panel of headings, to jump around long documents. */
function Outline({ src, onJump }: OutlineProps) {
  const headings = useMemo(() => parseHeadings(src), [src]);
  const depthOf = (level: string) => LEVELS.indexOf(level as (typeof LEVELS)[number]);

  return (
    <nav className="outline" aria-label="Document outline">
      <p className="outline-title">Outline</p>
      {headings.length === 0 ? (
        <p className="outline-empty">No sections yet.</p>
      ) : (
        <ul>
          {headings.map((heading) => (
            <li key={heading.offset} style={{ paddingLeft: `${depthOf(heading.level) * 12}px` }}>
              <button type="button" onClick={() => onJump(heading.offset)} title={heading.title}>
                <span className="outline-level">{heading.level}</span>
                {heading.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

export default Outline;
