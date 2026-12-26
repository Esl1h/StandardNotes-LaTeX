import React, { useEffect, useRef, useState } from 'react';
import Dialog from './Dialog';

interface MathEditorProps {
  /** The formula as it stands in the note. */
  latex: string;
  onSave: (latex: string) => void;
  onCancel: () => void;
}

/** The math-field element once mathlive is loaded; property, not attribute. */
type MathField = HTMLElement & { value: string };

/**
 * The formula editor: a MathLive mathfield in a dialog, loaded in a chunk
 * of its own. The virtual keyboard runs sandboxed, as the plugin's iframe
 * has an opaque origin and shares nothing with the app.
 */
function MathEditor({ latex, onSave, onCancel }: MathEditorProps) {
  const [loaded, setLoaded] = useState(false);
  const fieldRef = useRef<MathField | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('mathlive')
      .then(() => {
        if (!cancelled) setLoaded(true);
      })
      .catch((error) => {
        console.log('MathLive failed to load:', error);
        onCancel();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (loaded && fieldRef.current) {
      // Custom elements take state through properties; React 18 sets
      // attributes only, so the initial formula goes in by hand.
      fieldRef.current.value = latex;
      fieldRef.current.focus();
    }
  }, [loaded, latex]);

  return (
    <Dialog
      title="Edit formula"
      onClose={onCancel}
      actions={
        <>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={() => onSave(fieldRef.current?.value ?? latex)}>
            Save
          </button>
        </>
      }
    >
      {loaded ? (
        <math-field
          ref={fieldRef}
          math-virtual-keyboard-policy="sandboxed"
          style={{ display: 'block', minHeight: '6em', minWidth: '100%' }}
        />
      ) : (
        <p>Loading the formula editor...</p>
      )}
    </Dialog>
  );
}

export default MathEditor;
