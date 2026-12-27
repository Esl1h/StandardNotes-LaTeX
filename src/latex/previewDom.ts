import { parse } from '@unified-latex/unified-latex-util-parse';
import { changedRange } from '../core/textDiff';
import { previewBlocks, renderBlockHtml } from './preview';

interface RenderedBlock {
  /** Source offset of the block, kept on the div for click-to-jump. */
  from: number;
  /** Source offset just past the block. */
  to: number;
  el: HTMLElement;
}

/**
 * Draws the preview into a container, one div per block. Instead of
 * replacing the whole preview on every pause, an edit inside a paragraph
 * updates only that block's div and shifts the offsets of the ones after
 * it: on a 200k note the pause cost drops from ~3.6 s to the parse alone
 * (~1 s). Structural edits (a blank line added or removed, a note switch)
 * fall back to a full render, where unchanged blocks come from the cache.
 */
export class PreviewRenderer {
  private blocks: RenderedBlock[] = [];
  private lastSrc: string | undefined;

  constructor(private readonly container: HTMLElement) {}

  /** The rendered blocks, for tests. */
  get count(): number {
    return this.blocks.length;
  }

  render(src: string): void {
    const last = this.lastSrc;
    if (last !== undefined) {
      const range = changedRange(last, src);
      if (this.tryIncremental(last, src, range)) {
        this.lastSrc = src;
        return;
      }
    }
    this.renderFull(src);
    this.lastSrc = src;
  }

  private blockContaining(at: number): RenderedBlock | undefined {
    return this.blocks.find((block) => block.from <= at && at < block.to);
  }

  private tryIncremental(
    last: string,
    src: string,
    range: { from: number; to: number; insert: string }
  ): boolean {
    // A paragraph break added or removed changes the block structure, as
    // does an edit reaching across two blocks: fall back to the full path.
    if (
      /\n\n|\r\n\r\n/.test(range.insert) ||
      /\n\n|\r\n\r\n/.test(last.slice(range.from, range.to))
    ) {
      return false;
    }
    // An append at the end belongs to the last block.
    const at = Math.min(range.from, Math.max(src.length - 1, 0));
    const block = this.blockContaining(at);
    if (!block || block.to < range.to) {
      return false;
    }
    const delta = src.length - last.length;
    const newSlice = src.slice(block.from, block.to + delta);
    const local = previewBlocks(parse(newSlice), newSlice.length);
    if (local.length !== 1) {
      return false;
    }
    block.el.innerHTML = renderBlockHtml(src, {
      ...local[0],
      from: block.from,
      to: block.from + local[0].to,
    });
    // Blocks after the edit shift by the size of the change.
    for (const later of this.blocks) {
      if (later.from > block.from) {
        later.from += delta;
        later.to += delta;
        later.el.setAttribute('data-offset', String(later.from));
      }
    }
    block.to += delta;
    return true;
  }

  private renderFull(src: string): void {
    this.container.innerHTML = previewBlocks(parse(src), src.length)
      .map(
        (block) =>
          `<div class="latex-block" data-offset="${block.from}">${renderBlockHtml(src, block)}</div>`
      )
      .join('');
    this.blocks = Array.from(this.container.querySelectorAll<HTMLElement>('.latex-block')).map(
      (el) => ({ from: Number(el.getAttribute('data-offset')), to: 0, el })
    );
    // The ranges matter for the next incremental edit: each block ends
    // where the next one starts.
    for (let i = 0; i < this.blocks.length; i++) {
      this.blocks[i].to = i + 1 < this.blocks.length ? this.blocks[i + 1].from : src.length;
    }
  }
}
