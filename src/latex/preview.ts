import DOMPurify from 'dompurify';
import katex from 'katex';
import { parse } from '@unified-latex/unified-latex-util-parse';
import { convertToHtml } from '@unified-latex/unified-latex-to-hast';
import 'katex/dist/katex.min.css';

export interface Preview {
  /** Sanitized HTML of the rendered document. Empty when it failed. */
  html: string;
  /** Set when the source could not be rendered. */
  error?: string;
}

/**
 * Renders LaTeX as HTML: the source is parsed by unified-latex, the tree
 * becomes HTML, `$...$` and `$$...$$` become KaTeX, and the result is
 * sanitized. Commands with no renderer (figures, tikz, unknown packages)
 * show their argument text; the note always keeps the LaTeX source.
 */
export function buildPreview(src: string): Preview {
  let html: string;
  try {
    html = convertToHtml(parse(src));
  } catch (error) {
    return { html: '', error: error instanceof Error ? error.message : String(error) };
  }

  // The rendered page lives in an isolated template document, so the math
  // replacement below cannot touch the editor.
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const math of doc.querySelectorAll('.inline-math, .display-math')) {
    const display = math.classList.contains('display-math');
    const wrap = doc.createElement(display ? 'div' : 'span');
    wrap.className = 'math';
    // Labels belong to the source; KaTeX would print them as text.
    const latex = (math.textContent ?? '').replace(/\\label\{[^}]*\}/g, '');
    // KaTeX writes the error in red when the formula cannot be parsed.
    wrap.innerHTML = katex.renderToString(latex, {
      displayMode: display,
      throwOnError: false,
      strict: false,
    });
    math.replaceWith(wrap);
  }

  return {
    html: DOMPurify.sanitize(doc.body.innerHTML, {
      USE_PROFILES: { html: true, svg: true, mathMl: true },
    }),
  };
}
