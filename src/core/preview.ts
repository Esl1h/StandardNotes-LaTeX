/** The LaTeX preview of the note (src/latex/preview.ts) draws this title. */

export const PREVIEW_LIMIT = 160;

// One line, never empty: an empty preview makes the app show the whole text.
export const truncatePreview = (text: string): string => {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat === '') {
    return ' ';
  }
  return flat.length > PREVIEW_LIMIT ? `${flat.slice(0, PREVIEW_LIMIT - 1)}…` : flat;
};

/** The argument of `\title{...}`, with simple one-level braces. */
export const latexTitle = (text: string): string | undefined => {
  const start = /(^|[^\\])\\title\s*\{/.exec(text);
  if (!start) {
    return undefined;
  }
  let depth = 1;
  let title = '';
  for (let i = start.index + start[0].length; i < text.length && depth > 0; i++) {
    const char = text[i];
    if (char === '\\' && text[i + 1] !== undefined) {
      title += text[i + 1];
      i++;
    } else if (char === '{') {
      depth++;
      title += char;
    } else if (char === '}') {
      depth--;
      if (depth === 0) {
        break;
      }
      title += char;
    } else {
      title += char;
    }
  }
  title = title.replace(/\s+/g, ' ').trim();
  return title || undefined;
};

/** The notes list preview: the title when the document sets one. */
export const notePreview = (text: string): string => {
  const title = latexTitle(text);
  return truncatePreview(title ? `${title} · LaTeX` : text);
};
