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

/** A formula in the source; `env` names its environment, for kind 'env'. */
interface MathRange {
  from: number;
  to: number;
  kind: 'inline' | 'display' | 'env';
  env?: string;
}

/** A run of source between paragraph breaks, with its source range. */
export interface PreviewBlock {
  /** Offset of the block's first command or text, for click-to-jump. */
  from: number;
  /** Offset just past the block, for slicing it out of the source. */
  to: number;
  nodes: Ast.Node[];
  /** The formulas in the block, in source order, for the formula editor. */
  maths: MathRange[];
}

/** Nodes that never render on their own; a parbreak closes a block. */
const SPACERS = ['whitespace', 'parbreak', 'comment'];

/** The formulas of a block, in source order, with their ranges. */
function mathRanges(nodes: Ast.Node[]): MathRange[] {
  const ranges: MathRange[] = [];
  const walk = (node: Ast.Node) => {
    if (node.type === 'inlinemath' || node.type === 'displaymath' || node.type === 'mathenv') {
      if (node.position) {
        const range = { from: node.position.start.offset, to: node.position.end.offset };
        if (node.type === 'mathenv') {
          // The parser gives the name as a string node, whatever its types say.
          const env = (node as unknown as { env: string | Ast.String }).env;
          const name = typeof env === 'string' ? env : env.content;
          ranges.push({ ...range, kind: 'env', env: name });
        } else {
          ranges.push({ ...range, kind: node.type === 'inlinemath' ? 'inline' : 'display' });
        }
      }
      // What is nested in a formula is drawn as part of it.
      return;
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
 * Where the document body sits in the source, so the \begin{document}
 * and \end{document} lines never render as text: the environment's
 * opening and closing lines sit between its position and its content,
 * and a block slice that swallowed them printed the word "document".
 */
export function documentRanges(src: string): {
  preambleEnd: number;
  bodyStart: number;
  bodyEnd: number;
} {
  const begin = src.indexOf('\\begin{document}');
  if (begin === -1) {
    return { preambleEnd: src.length, bodyStart: src.length, bodyEnd: src.length };
  }
  const newline = src.indexOf('\n', begin);
  const preambleEnd = begin;
  const bodyStart = newline === -1 ? src.length : newline + 1;
  const end = src.lastIndexOf('\\end{document}');
  const bodyEnd = end === -1 || end < bodyStart ? src.length : end;
  return { preambleEnd, bodyStart, bodyEnd };
}

/** The blocks of the whole note: the preamble's, then the body's, with
 * offsets already back in note coordinates. */
export function sourceBlocks(src: string): PreviewBlock[] {
  const { preambleEnd, bodyStart, bodyEnd } = documentRanges(src);
  const preamble = previewBlocks(parse(src.slice(0, preambleEnd)), preambleEnd);
  const body = previewBlocks(parse(src.slice(bodyStart, bodyEnd)), bodyEnd - bodyStart).map(
    (block) => ({
      ...block,
      from: block.from + bodyStart,
      to: block.to + bodyStart,
      maths: block.maths.map((math) => ({
        ...math,
        from: math.from + bodyStart,
        to: math.to + bodyStart,
      })),
    })
  );
  return [...preamble, ...body];
}

/**
 * The nodes to render, one block per paragraph break. The document
 * environment expands, so its body becomes the paragraphs; everything
 * outside it is a block of its own. A block's end is the next block's
 * start: unified-latex reports wrong end offsets for macro nodes (they
 * stop before the last braced argument), so node ends are never trusted.
 */
export function previewBlocks(tree: Ast.Root, totalLength: number): PreviewBlock[] {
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
  // Ends: the next block's start, or the end of the text.
  for (let i = 0; i < blocks.length; i++) {
    blocks[i].to = i + 1 < blocks.length ? blocks[i + 1].from : totalLength;
  }
  const real = blocks.filter((block) => block.nodes.some((node) => !SPACERS.includes(node.type)));
  for (const block of real) {
    block.maths = mathRanges(block.nodes);
  }
  // A run of bare commands (the preamble) has no separators the renderer
  // could show, so each statement becomes its own block and its own line.
  // A parbreak at the run's end is a spacer too, not a text paragraph.
  const COMMAND_ONLY = new Set(['macro', 'whitespace', 'comment', 'parbreak']);
  return real.flatMap((block) => {
    if (block.nodes.length < 2 || !block.nodes.every((node) => COMMAND_ONLY.has(node.type))) {
      return [block];
    }
    return block.nodes
      .filter((node) => node.type === 'macro' && node.position)
      .map((node, index, macros) => ({
        from: node.position!.start.offset,
        to: index + 1 < macros.length ? macros[index + 1].position!.start.offset : block.to,
        nodes: [node],
        maths: mathRanges([node]),
      }));
  });
}

// The rendered HTML of a block, keyed by its exact source text: rendering
// is a pure function of the slice, so a block the edit did not touch is
// reused instead of parsed, converted and typeset again. Capped, since a
// note switch makes every key stale.
const BLOCK_CACHE = new Map<string, string>();
const BLOCK_CACHE_MAX = 2000;

/** Formulas that survive no rewrite keep no range: a label or tag belongs
 * to the source alone. */
const SOURCE_ONLY = /\b(?:label|tag|nonumber)\b/;

/**
 * The sanitized inner HTML of one block, with its formulas typeset by
 * KaTeX and their ranges within the block for the formula editor.
 * Cached by the block's source text.
 */
export function renderBlockHtml(src: string, range: { from: number; to: number }): string {
  const slice = src.slice(range.from, range.to);
  const cached = BLOCK_CACHE.get(slice);
  if (cached !== undefined) {
    return cached;
  }
  const local = previewBlocks(parse(slice), slice.length);
  let html = local.map((part) => convertToHtml({ type: 'root', content: part.nodes })).join('');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const formulas = Array.from(doc.querySelectorAll<HTMLElement>('.inline-math, .display-math'));
  if (formulas.length) {
    const maths = local.flatMap((part) => part.maths);
    if (maths.length === formulas.length) {
      formulas.forEach((math, index) => {
        const spot = maths[index];
        if (SOURCE_ONLY.test(slice.slice(spot.from, spot.to))) {
          return;
        }
        // Relative to the block, which moves as the text above it changes
        // while this HTML is kept; the click adds the block's own offset.
        math.dataset.from = String(spot.from);
        math.dataset.to = String(spot.to);
        math.dataset.kind = spot.kind;
        if (spot.env) math.dataset.env = spot.env;
      });
    }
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
  html = DOMPurify.sanitize(doc.body.innerHTML, {
    USE_PROFILES: { html: true, svg: true, mathMl: true },
  });
  if (BLOCK_CACHE.size >= BLOCK_CACHE_MAX) {
    BLOCK_CACHE.clear();
  }
  BLOCK_CACHE.set(slice, html);
  return html;
}

/**
 * Renders the whole document as blocks: each block is a div tagged with
 * its source offset, for click-to-jump. The fallback path of the
 * incremental renderer (src/components/PreviewPane.tsx).
 */
export function buildPreview(src: string): Preview {
  try {
    return {
      html: sourceBlocks(src)
        .map(
          (block) =>
            `<div class="latex-block" data-offset="${block.from}">${renderBlockHtml(src, block)}</div>`
        )
        .join(''),
    };
  } catch (error) {
    return { html: '', error: error instanceof Error ? error.message : String(error) };
  }
}
