import React, { useEffect, useRef, useState } from 'react';
import { PreviewRenderer } from '../latex/previewDom';

/** Typing pauses this long before the preview is drawn again. Long notes
 * parse for about a second per pause, so they wait longer instead. */
export const PREVIEW_DEBOUNCE_MS = 250;
export const PREVIEW_DEBOUNCE_LARGE_MS = 800;
const LARGE_NOTE = 100_000;

export interface MathEdit {
  /** Source range of the formula. */
  from: number;
  to: number;
  latex: string;
  kind: 'inline' | 'display' | 'env';
  /** The environment name, for kind 'env' (equation, align, ...). */
  env?: string;
}

interface PreviewPaneProps {
  src: string;
  /** A click on a block moves the caret to it in the source. */
  onJump?: (offset: number) => void;
  /** A click on a formula the source can hand back to the editor. */
  onEditMath?: (math: MathEdit) => void;
}

/**
 * The rendered document. Redrawn after a typing pause; an edit inside a
 * paragraph touches only its block, and a failing render reports the
 * error instead of breaking the pane.
 */
function PreviewPane({ src, onJump, onEditMath }: PreviewPaneProps) {
  const [error, setError] = useState<string | undefined>();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<PreviewRenderer | null>(null);
  const handlers = useRef({ onJump, onEditMath });
  useEffect(() => {
    handlers.current = { onJump, onEditMath };
  }, [onJump, onEditMath]);

  useEffect(() => {
    if (contentRef.current && !rendererRef.current) {
      rendererRef.current = new PreviewRenderer(contentRef.current);
    }
  }, []);

  useEffect(() => {
    let stale = false;
    const debounce = src.length > LARGE_NOTE ? PREVIEW_DEBOUNCE_LARGE_MS : PREVIEW_DEBOUNCE_MS;
    const timer = setTimeout(() => {
      if (stale || !rendererRef.current) return;
      try {
        rendererRef.current.render(src);
        setError(undefined);
      } catch (renderError) {
        setError(renderError instanceof Error ? renderError.message : String(renderError));
      }
    }, debounce);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [src]);

  return (
    <div className="preview-pane pane">
      <div
        className="preview-scroll"
        ref={scrollRef}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          const math = target.closest<HTMLElement>('.math[data-from]');
          if (math && handlers.current.onEditMath) {
            // Within the typing pause the offsets belong to the text before it.
            if (rendererRef.current?.shownSrc !== src) return;
            const block = Number(math.closest('.latex-block')?.getAttribute('data-offset'));
            handlers.current.onEditMath({
              from: block + Number(math.getAttribute('data-from')),
              to: block + Number(math.getAttribute('data-to')),
              latex: math.getAttribute('data-latex') ?? '',
              kind: (math.getAttribute('data-kind') as MathEdit['kind']) ?? 'inline',
              env: math.getAttribute('data-env') ?? undefined,
            });
            return;
          }
          const jumpTarget = target.closest<HTMLElement>('.latex-block[data-offset]');
          const offset = jumpTarget?.getAttribute('data-offset');
          if (offset !== null && offset !== undefined) {
            handlers.current.onJump?.(Number(offset));
          }
        }}
      >
        {error && (
          <p className="preview-status preview-error" role="alert">
            {error}
          </p>
        )}
        {/* The blocks are drawn by the renderer, one per pause, so React
            never replaces the container's children wholesale. */}
        <div className="preview-content" ref={contentRef} />
      </div>
    </div>
  );
}

export default PreviewPane;
