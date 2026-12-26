import DOMPurify from 'dompurify';
import katex from 'katex';
import { parse } from '@unified-latex/unified-latex-util-parse';
import { convertToHtml } from '@unified-latex/unified-latex-to-hast';
import type * as Ast from '@unified-latex/unified-latex-types';
import 'katex/dist/katex.min.css';

export interface Preview {
  /** Sanitized HTML of the rendered document. Empty when it failed. */
  html: string;
  /** Set when the source could not be rendered. */
  error?: string;
}

/** A run of source between paragraph breaks, with its source range. */
export interface PreviewBlock {
  /** Offset of the block's first command or text, for click-to-jump. */
  from: number;
  to: number;
  nodes: Ast.Node[];
}

/** Nodes that never render on their own; a parbreak closes a block. */
const SPACERS = ['whitespace', 'parbreak', 'comment'];

/**
 * The nodes to render, one block per paragraph break. The document
 * environment expands, so its body becomes the paragraphs; everything
 * outside it is a block of its own.
 */
export function previewBlocks(tree: Ast.Root): PreviewBlock[] {
  const flat: Ast.Node[] = [];
  for (const node of tree.content ?? []) {
    if (node.type === 'environment' && (node as Ast.Environment).env === 'document') {
      flat.push(...((node as Ast.Environment).content ?? []));
    } else {
      flat.push(node);
    }
  }

  const blocks: PreviewBlock[] = [];
  let current: PreviewBlock | null = null;
  for (const node of flat) {
    if (node.position === undefined) {
      continue;
    }
    if (node.type === 'comment' || (node.type === 'whitespace' && !current)) {
      continue;
    }
    if (current) {
      current.to = node.position.end.offset;
      current.nodes.push(node);
    } else {
      current = { from: node.position.start.offset, to: node.position.end.offset, nodes: [node] };
    }
    if (node.type === 'parbreak') {
      blocks.push(current);
      current = null;
    }
  }
  if (current) {
    blocks.push(current);
  }
  return blocks.filter((block) => block.nodes.some((node) => !SPACERS.includes(node.type)));
}

/**
 * Renders LaTeX as HTML: the source is parsed by unified-latex, each
 * paragraph becomes a block that knows its source offset (for
 * click-to-jump), `$...$` and `$$...$$` become KaTeX, and the result is
 * sanitized. Commands with no renderer (figures, tikz, unknown packages)
 * show their argument text; the note always keeps the LaTeX source.
 */
export function buildPreview(src: string): Preview {
  let html: string;
  try {
    const tree = parse(src);
    html = previewBlocks(tree)
      .map((block) => {
        const rendered = convertToHtml({ type: 'root', content: block.nodes });
        return rendered
          ? `<div class="latex-block" data-offset="${block.from}">${rendered}</div>`
          : '';
      })
      .join('');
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
