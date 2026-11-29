import React, { useEffect, useRef, useState } from 'react';
import { buildPreview, type Preview } from '../latex/preview';

/** Typing pauses this long before the preview is drawn again. */
export const PREVIEW_DEBOUNCE_MS = 250;

interface PreviewPaneProps {
  src: string;
}

/**
 * The rendered document. Redrawn after a typing pause, keeping the scroll
 * position, and a failing render reports the error instead of breaking the
 * pane.
 */
function PreviewPane({ src }: PreviewPaneProps) {
  const [preview, setPreview] = useState<Preview>({ html: '' });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      let next: Preview;
      try {
        next = buildPreview(src);
      } catch (error) {
        next = { html: '', error: error instanceof Error ? error.message : String(error) };
      }
      if (!stale) setPreview(next);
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
      <div className="preview-scroll" ref={scrollRef}>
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
