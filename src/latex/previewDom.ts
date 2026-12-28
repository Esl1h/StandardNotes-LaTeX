import { parse } from '@unified-latex/unified-latex-util-parse';
import { changedRange } from '../core/textDiff';
import { previewBlocks, renderBlockHtml } from './preview';

interface RenderedBlock {
  /** Source offset of the block, kept on the div for click-to-jump. */
  from: number;
  /** Source offset just past the block. */
  to: number;
  el: HTMLElement;
  /** False while the block is an empty placeholder, drawn when near the viewport. */
  rendered: boolean;
}

/**
 * Draws the preview into a container, one div per block. Three speeds:
 *
 * - An edit inside a paragraph updates only that block's div and shifts
 *   the offsets of the ones after it (the parse of the whole note is the
 *   floor: about 1 s on 200k characters).
 * - Blocks away from the viewport are empty placeholders, drawn by an
 *   IntersectionObserver when they come close, so opening a long note
 *   typesets only what is on screen.
 * - Structural edits (a blank line added or removed, a note switch) fall
 *   back to a full render, where unchanged blocks come from the cache.
 */
export class PreviewRenderer {
  private blocks: RenderedBlock[] = [];
  private elementMap = new Map<HTMLElement, RenderedBlock>();
  private currentSrc = '';
  private previousSrc: string | undefined;
  private observer: IntersectionObserver | undefined;

  constructor(private readonly container: HTMLElement) {
    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const block = this.elementMap.get(entry.target as HTMLElement);
            if (block && !block.rendered) this.renderNow(block);
          }
        },
        {
          // The scroll pane is the root; blocks within a screen of the
          // viewport are drawn before they scroll into it.
          root: container.closest('.preview-scroll'),
          rootMargin: '1200px 0px',
        }
      );
    }
  }

  /** The source the preview shows, and its offsets belong to. */
  get shownSrc(): string | undefined {
    return this.previousSrc;
  }

  /** The rendered blocks, for tests. */
  get count(): number {
    return this.blocks.length;
  }

  render(src: string): void {
    if (this.previousSrc === src) {
      return;
    }
    this.currentSrc = src;
    const previous = this.previousSrc;
    if (previous !== undefined && previous !== '') {
      const range = changedRange(previous, src);
      if (this.tryIncremental(previous, src, range)) {
        this.previousSrc = src;
        return;
      }
    }
    this.renderFull(src);
    this.previousSrc = src;
  }

  private renderNow(block: RenderedBlock): void {
    block.rendered = true;
    block.el.dataset.rendered = '1';
    block.el.innerHTML = renderBlockHtml(this.currentSrc, block);
    this.observer?.unobserve(block.el);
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
    this.renderNow({
      from: block.from,
      to: block.from + local[0].to,
      el: block.el,
      rendered: block.rendered,
    });
    block.rendered = true;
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
    for (const block of this.blocks) this.observer?.unobserve(block.el);
    this.elementMap.clear();
    this.container.innerHTML = '';
    this.blocks = [];

    for (const block of previewBlocks(parse(src), src.length)) {
      const el = document.createElement('div');
      el.className = 'latex-block';
      el.setAttribute('data-offset', String(block.from));
      el.dataset.rendered = '0';
      this.container.append(el);
      const rendered: RenderedBlock = { from: block.from, to: block.to, el, rendered: false };
      this.blocks.push(rendered);
      this.elementMap.set(el, rendered);
      if (this.observer) {
        this.observer.observe(el);
      } else {
        // No observer (tests): everything renders right away.
        this.renderNow(rendered);
      }
    }
  }
}
