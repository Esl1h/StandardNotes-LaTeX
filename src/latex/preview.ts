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
  /** The formulas in the block, in source order, for the formula editor. */
  maths: Array<{ from: number; to: number; kind: 'inline' | 'env'; env?: string }>;
}

/** Nodes that never render on their own; a parbreak closes a block. */
const SPACERS = ['whitespace', 'parbreak', 'comment'];

/** The formulas of a block, in source order, with their ranges. */
function mathRanges(
  nodes: Ast.Node[]
): Array<{ from: number; to: number; kind: 'inline' | 'env'; env?: string }> {
  const ranges: Array<{ from: number; to: number; kind: 'inline' | 'env'; env?: string }> = [];
  const walk = (node: Ast.Node) => {
    if (node.type === 'inlinemath' && node.position) {
      ranges.push({
        from: node.position.start.offset,
        to: node.position.end.offset,
        kind: 'inline',
      });
    } else if (node.type === 'mathenv' && node.position) {
      ranges.push({
        from: node.position.start.offset,
        to: node.position.end.offset,
        kind: 'env',
        env: (node as { env?: string }).env,
      });
    }
    for (const child of [
      ...(((node as Ast.Node & { content?: Ast.Node[] }).content ?? []) as Ast.Node[]),
      ...((node as Ast.Node & { args?: Array<{ content?: Ast.Node[] }> }).args ?? []).flatMap(
        (arg) => arg.content ?? []
      ),
    ]) {
      if (child && typeof child === 'object' && 'type' in child) {
        walk(child);
      }
    }
  };
  for (const node of nodes) {
    walk(node);
  }
  return ranges;
}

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
      current = {
        from: node.position.start.offset,
        to: node.position.end.offset,
        nodes: [node],
        maths: [],
      };
    }
    if (node.type === 'parbreak') {
      blocks.push(current);
      current = null;
    }
  }
  if (current) {
    blocks.push(current);
  }
  const real = blocks.filter((block) => block.nodes.some((node) => !SPACERS.includes(node.type)));
  for (const block of real) {
    block.maths = mathRanges(block.nodes);
  }
  return real;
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
  let blocks: PreviewBlock[];
  try {
    const tree = parse(src);
    blocks = previewBlocks(tree);
    html = blocks
      .map((block) => {
        const rendered = convertToHtml({ type: 'root', content: block.nodes });
        return rendered
          ? `<div class="latex-block" data-offset="${block.from}" data-to="${block.to}">${rendered}</div>`
          : '';
      })
      .join('');
  } catch (error) {
    return { html: '', error: error instanceof Error ? error.message : String(error) };
  }

  // The rendered page lives in an isolated template document, so the math
  // replacement below cannot touch the editor.
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const domBlocks = Array.from(doc.querySelectorAll('.latex-block'));
  const editable = new Map(
    blocks
      .map((block) => ({
        from: block.from,
        maths: block.maths.filter(
          (math) => !/\b(?:label|tag|nonumber)\b/.test(src.slice(math.from, math.to))
        ),
      }))
      .filter((block) => block.maths.length > 0)
      .map((block) => [block.from, block.maths])
  );
  for (const block of domBlocks) {
    // Each formula keeps its source range on the element, so the formula
    // editor hands the edit back to the right spot. Blocks that are not
    // pure math still jump.
    const blockMaths = editable.get(Number(block.getAttribute('data-offset'))) ?? [];
    const formulas = Array.from(block.querySelectorAll<HTMLElement>('.inline-math, .display-math'));
    formulas.forEach((math, index) => {
      const range = blockMaths[index];
      if (range) {
        math.dataset.from = String(range.from);
        math.dataset.to = String(range.to);
        math.dataset.kind = range.kind;
        if (range.env) math.dataset.env = range.env;
      }
    });

    for (const math of formulas) {
      const display = math.classList.contains('display-math');
      const wrap = doc.createElement(display ? 'div' : 'span');
      wrap.className = 'math';
      // The element is replaced wholesale, so its dataset moves over.
      for (const key of ['from', 'to', 'kind', 'env']) {
        if (math.dataset[key] !== undefined) wrap.dataset[key] = math.dataset[key];
      }
      // Kept on the element: clicking the formula hands it to the editor.
      wrap.dataset.latex = (math.textContent ?? '').replace(/\\label\{[^}]*\}/g, '');
      // KaTeX writes the error in red when the formula cannot be parsed.
      wrap.innerHTML = katex.renderToString(wrap.dataset.latex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
      math.replaceWith(wrap);
    }
  }

  return {
    html: DOMPurify.sanitize(doc.body.innerHTML, {
      USE_PROFILES: { html: true, svg: true, mathMl: true },
    }),
  };
}
