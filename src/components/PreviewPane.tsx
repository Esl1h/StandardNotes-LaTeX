import React, { useEffect, useRef, useState } from 'react';
import type { Preview } from '../latex/preview';

/** Typing pauses this long before the preview is drawn again. */
export const PREVIEW_DEBOUNCE_MS = 250;

// The renderer (KaTeX and the LaTeX parser) is a chunk of its own,
// requested at startup like the Milkdown plugin does: the math nodes are
// in the first paint, so it is loaded eagerly, not on a click. A failed
// chunk load is retried on the next use.
type PreviewModule = typeof import('../latex/preview');
let previewModule: Promise<PreviewModule> | null = null;
const loadPreviewModule = (): Promise<PreviewModule> => {
  if (!previewModule) {
    previewModule = import('../latex/preview').catch((error) => {
      previewModule = null;
      throw error;
    });
  }
  return previewModule;
};

export interface MathEdit {
  /** Source offset of the block holding the formula. */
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
 * The rendered document. Redrawn after a typing pause, keeping the scroll
 * position, and a failing render reports the error instead of breaking the
 * pane. A click on a rendered block moves the caret to it in the source.
 */
function PreviewPane({ src, onJump, onEditMath }: PreviewPaneProps) {
  const [preview, setPreview] = useState<Preview>({ html: '' });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      loadPreviewModule()
        .then(({ buildPreview }) => {
          if (stale) return;
          let next: Preview;
          try {
            next = buildPreview(src);
          } catch (error) {
            next = { html: '', error: error instanceof Error ? error.message : String(error) };
          }
          setPreview(next);
        })
        .catch((error) => {
          if (!stale) setPreview({ html: '', error: String(error?.message ?? error) });
        });
    }, PREVIEW_DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [src]);

  // Redrawing resets the scroll: put it back where the reader was.
  useEffect(() => {
    const scroll = scrollRef.current;
    if (scroll && preview.html) {
      scroll.scrollTop = Math.min(scroll.scrollTop, scroll.scrollHeight);
    }
  }, [preview.html]);

  return (
    <div className="preview-pane pane">
      <div
        className="preview-scroll"
        ref={scrollRef}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          const math = target.closest<HTMLElement>('.math[data-from]');
          if (math && onEditMath) {
            onEditMath({
              from: Number(math.getAttribute('data-from')),
              to: Number(math.getAttribute('data-to')),
              latex: math.getAttribute('data-latex') ?? '',
              kind: (math.getAttribute('data-kind') as MathEdit['kind']) ?? 'inline',
              env: math.getAttribute('data-env') ?? undefined,
            });
            return;
          }
          const jumpTarget = target.closest<HTMLElement>('.latex-block[data-offset]');
          const offset = jumpTarget?.getAttribute('data-offset');
          if (offset !== null && offset !== undefined) {
            onJump?.(Number(offset));
          }
        }}
      >
        {preview.error && (
          <p className="preview-status preview-error" role="alert">
            {preview.error}
          </p>
        )}
        {/* The HTML comes sanitized out of buildPreview. */}
        <div className="preview-content" dangerouslySetInnerHTML={{ __html: preview.html }} />
      </div>
    </div>
  );
}

export default PreviewPane;
