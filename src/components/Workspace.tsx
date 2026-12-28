import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type EditorView } from '@codemirror/view';
import { redo, undo } from '@codemirror/commands';
import { downloadFile, fileNameFor } from '../core/download';
import {
  clampSplit,
  clampZoom,
  readPreferences,
  writePreference,
  type Preferences,
} from '../core/preferences';
import { shortcutFor, SHORTCUT_HELP, type ShortcutAction } from '../core/shortcuts';
import { latexTitle } from '../core/preview';
import { TOOLS, type ToolDef } from '../latex/tools';
import { formatMathReplacement } from '../latex/mathFormat';
import { missingPackages, preambleInsertOffset } from '../latex/packages';
import { formatLatex } from '../latex/format';
import { TEMPLATES } from '../latex/templates';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MenuBar, { type MenuDef, type MenuItem } from './MenuBar';
import Toolbar from './Toolbar';
import SourcePane from './SourcePane';
import PreviewPane from './PreviewPane';
import Outline from './Outline';
import Dialog from './Dialog';
import MathEditor from './MathEditor';
import { type MathEdit } from './PreviewPane';

declare const __APP_VERSION__: string;

interface WorkspaceProps {
  rawText: string;
  /** Bumped on every note switch. */
  epoch: number;
  locked: boolean;
  /** Phones and tablets: bars start collapsed. */
  mobile: boolean;
  onTextChange: (text: string) => void;
}

type DialogName = 'about' | 'shortcuts';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const ctrl = isMac ? '⌘' : 'Ctrl+';
/**
 * The editor: menu bar, toolbar, source and preview. It owns the layout
 * preferences and turns menu, toolbar and keyboard actions into edits in
 * the source pane.
 */
function Workspace({ rawText, epoch, locked, mobile, onTextChange }: WorkspaceProps) {
  const [prefs, setPrefs] = useState<Preferences>(() => readPreferences(mobile));
  const [dialog, setDialog] = useState<DialogName | null>(null);
  // With the bars hidden (phones), a small button brings them back.
  const viewRef = useRef<EditorView | null>(null);
  const editable = !locked;
  const empty = rawText.trim() === '';

  const setPref = useCallback(<K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    setPrefs((current) => ({ ...current, [key]: value }));
    writePreference(key, value);
  }, []);

  /** One or more edits into the source, against the current document. */
  const applyEdits = useCallback(
    (edits: Array<{ from: number; to: number; insert: string; cursor?: number }>) => {
      const view = viewRef.current;
      if (!view) return;
      const last = edits[edits.length - 1];
      // The cursor is given in the old text; what goes in above it moves it.
      const shift = edits
        .slice(0, -1)
        .filter((edit) => edit.from <= last.from)
        .reduce((sum, edit) => sum + edit.insert.length - (edit.to - edit.from), 0);
      view.dispatch({
        changes: edits.map((edit) => ({ from: edit.from, to: edit.to, insert: edit.insert })),
        selection: { anchor: shift + (last.cursor ?? last.from + last.insert.length) },
        scrollIntoView: true,
      });
      view.focus();
    },
    []
  );

  // Kept with the note and text it was read from: its offsets mean nothing
  // in another note, which also closes the dialog.
  const [mathState, setMathEdit] = useState<{ edit: MathEdit; epoch: number; src: string } | null>(
    null
  );
  const mathEdit = mathState?.epoch === epoch ? mathState.edit : null;
  const [notice, setNoticeState] = useState<string | undefined>();
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setNotice = (text: string) => {
    setNoticeState(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNoticeState(undefined), 4000);
  };
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    []
  );
  const openMathEditor = (math: MathEdit) => {
    if (locked) return;
    setMathEdit({ edit: math, epoch, src: rawText });
  };
  const saveMathEdit = (latex: string) => {
    const edit = mathEdit;
    if (!edit) return;
    if (mathState?.src !== rawText) {
      setNotice('The note changed meanwhile: copy the formula, close this and open it again.');
      return;
    }
    setMathEdit(null);
    const insert = formatMathReplacement(edit.kind, edit.env, latex);
    if (viewRef.current) {
      applyEdits([{ from: edit.from, to: edit.to, insert }]);
    } else {
      // Preview-only: no source pane mounted, so the note changes whole.
      onTextChange(rawText.slice(0, edit.from) + insert + rawText.slice(edit.to));
    }
  };

  const applyTool = useCallback(
    (tool: ToolDef) => {
      const view = viewRef.current;
      if (!view) return;
      const { state } = view;
      const { from, to } = state.selection.main;
      let edit: { from: number; to: number; insert: string; cursor?: number };
      if (tool.wrap) {
        const [before, after] = tool.wrap;
        const selected = state.sliceDoc(from, to);
        edit = {
          from,
          to,
          insert: before + selected + after,
          cursor: from + before.length + selected.length,
        };
      } else {
        const at = tool.snippet?.indexOf('|') ?? -1;
        const insert = at >= 0 ? tool.snippet!.replace('|', '') : (tool.snippet ?? '');
        edit = { from, to, insert, cursor: at >= 0 ? from + at : undefined };
      }
      const edits = [edit];
      // The packages the insert needs go to the preamble first, with a
      // status line saying so.
      const missing = missingPackages(tool.id, rawText);
      if (missing.length) {
        const at = preambleInsertOffset(rawText);
        edits.unshift({
          from: at,
          to: at,
          insert:
            (at > 0 && rawText[at - 1] !== '\n' ? '\n' : '') +
            missing.map((name) => `\\usepackage{${name}}\n`).join(''),
        });
        setNotice(`Added \\usepackage{${missing.join(', ')}} to the preamble.`);
      }
      applyEdits(edits);
    },
    [applyEdits, rawText]
  );

  const shown = useRef({ rawText, epoch });
  useLayoutEffect(() => {
    shown.current = { rawText, epoch };
  }, [rawText, epoch]);

  const formatSource = useCallback(async () => {
    if (!editable || empty) return;
    try {
      const formatted = await formatLatex(rawText);
      if (formatted === rawText) return;
      if (viewRef.current) {
        applyEdits([{ from: 0, to: rawText.length, insert: formatted }]);
      } else {
        // No source pane mounted: a whole-note replace, without undo.
        onTextChange(formatted);
      }
    } catch (error) {
      setNotice(`Formatting failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }, [editable, empty, rawText, applyEdits, onTextChange]);

  const download = useCallback(
    () => downloadFile(rawText, fileNameFor(latexTitle(rawText), 'tex')),
    [rawText]
  );

  const zoomBy = (step: number) => setPref('zoom', clampZoom(prefs.zoom + step));

  const runShortcut = useCallback(
    (action: ShortcutAction) => {
      switch (action.type) {
        case 'export':
          return download();
        case 'toggleSplit':
          return setPref('view', prefs.view === 'split' ? 'source' : 'split');
        case 'toggleBars': {
          const show = !(prefs.menuBar || prefs.toolbar);
          setPref('menuBar', show);
          return setPref('toolbar', show);
        }
      }
    },
    [download, setPref, prefs]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || dialog) return;
      const action = shortcutFor(event);
      if (action) {
        event.preventDefault();
        runShortcut(action);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [runShortcut, dialog]);

  const check = (label: string, checked: boolean, onSelect: () => void, shortcut?: string) =>
    ({ label, checked, onSelect, shortcut }) as MenuItem;

  const menus: MenuDef[] = [
    {
      id: 'file',
      label: 'File',
      items: [
        ...TEMPLATES.map((template) => ({
          label: template.label,
          disabled: !editable || !empty,
          onSelect: () => onTextChange(template.body),
        })),
        'separator',
        {
          label: 'Download source (.tex)',
          shortcut: `${ctrl}Shift+E`,
          disabled: empty,
          onSelect: download,
        },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          label: 'Undo',
          shortcut: `${ctrl}Z`,
          disabled: !editable,
          onSelect: () => viewRef.current && undo(viewRef.current),
        },
        {
          label: 'Redo',
          shortcut: `${ctrl}Shift+Z`,
          disabled: !editable,
          onSelect: () => viewRef.current && redo(viewRef.current),
        },
        'separator',
        {
          label: 'Format source',
          disabled: !editable || empty,
          onSelect: () => void formatSource(),
        },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        check('Split', prefs.view === 'split', () => setPref('view', 'split'), `${ctrl}\\`),
        check('Source only', prefs.view === 'source', () => setPref('view', 'source')),
        check('Preview only', prefs.view === 'preview', () => setPref('view', 'preview')),
        'separator',
        check('Side by side', prefs.orientation === 'side', () => setPref('orientation', 'side')),
        check('Stacked', prefs.orientation === 'stacked', () => setPref('orientation', 'stacked')),
        check('Preview first', prefs.swapped, () => setPref('swapped', !prefs.swapped)),
        'separator',
        check('Outline', prefs.outline, () => setPref('outline', !prefs.outline)),
        'separator',
        { label: 'Zoom in', onSelect: () => zoomBy(0.1) },
        { label: 'Zoom out', onSelect: () => zoomBy(-0.1) },
        {
          label: `Reset zoom (${Math.round(prefs.zoom * 100)}%)`,
          onSelect: () => setPref('zoom', 1),
        },
        'separator',
        check('Toolbar', prefs.toolbar, () => setPref('toolbar', !prefs.toolbar)),
        {
          label: 'Hide the bars',
          shortcut: `${ctrl}Shift+M`,
          onSelect: () => runShortcut({ type: 'toggleBars' }),
        },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        { label: 'Keyboard shortcuts', onSelect: () => setDialog('shortcuts') },
        { label: 'About', onSelect: () => setDialog('about') },
      ],
    },
  ];

  // The divider drag: the pointer decides the share, clamped like the
  // preference, and the keyboard moves it by steps of five.
  const draggedSplit = useRef<number | null>(null);
  const onDividerPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggedSplit.current = prefs.split;
  };
  const onDividerPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (draggedSplit.current === null) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = (event.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const across = event.currentTarget.offsetHeight > event.currentTarget.offsetWidth;
    // Side by side: the pointer's x decides the share; stacked: its y.
    const split = across
      ? (event.clientX - box.left) / box.width
      : (event.clientY - box.top) / box.height;
    draggedSplit.current = clampSplit(split);
    setPrefs((current) => ({ ...current, split: clampSplit(split) }));
  };
  const onDividerPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (draggedSplit.current === null) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    writePreference('split', draggedSplit.current);
    draggedSplit.current = null;
  };
  const onDividerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'ArrowDown'
    ) {
      return;
    }
    event.preventDefault();
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const step = horizontal
      ? event.key === 'ArrowRight'
        ? 0.05
        : -0.05
      : event.key === 'ArrowDown'
        ? -0.05
        : 0.05;
    setPref('split', clampSplit(prefs.split + step));
  };
  const divider = (
    <div
      className="pane-divider"
      key="divider"
      role="separator"
      aria-label="Resize the panes"
      aria-orientation={prefs.orientation === 'side' ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(prefs.split * 100)}
      aria-valuemin={15}
      aria-valuemax={85}
      tabIndex={0}
      onPointerDown={onDividerPointerDown}
      onPointerMove={onDividerPointerMove}
      onPointerUp={onDividerPointerUp}
      onKeyDown={onDividerKeyDown}
    />
  );

  /** The outline's jump: the caret goes to the heading's line. */
  const jumpTo = (offset: number) => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ selection: { anchor: offset }, scrollIntoView: true });
    view.focus();
  };

  // From the preview: in preview-only mode the source pane is not mounted,
  // so the jump waits for it to come back with the split view.
  const pendingJump = useRef<number | null>(null);
  const jumpFromPreview = (offset: number) => {
    if (prefs.view === 'preview') {
      pendingJump.current = offset;
      setPref('view', 'split');
      return;
    }
    jumpTo(offset);
  };

  const source = (
    <SourcePane
      rawText={rawText}
      epoch={epoch}
      readOnly={!editable}
      onTextChange={onTextChange}
      onView={(view) => {
        viewRef.current = view;
        if (!view) return;
        // A jump requested from the preview before the pane existed.
        if (pendingJump.current !== null) {
          const offset = pendingJump.current;
          pendingJump.current = null;
          view.dispatch({ selection: { anchor: offset }, scrollIntoView: true });
          view.focus();
        }
      }}
    />
  );

  const preview = (
    <PreviewPane src={rawText} onJump={jumpFromPreview} onEditMath={openMathEditor} />
  );

  const [first, second] = prefs.swapped ? [preview, source] : [source, preview];
  const panes =
    prefs.view === 'split' ? (
      <div
        className={`panes count-2 orientation-${prefs.orientation}`}
        style={
          {
            '--first': `${prefs.split}fr`,
            '--second': `${1 - prefs.split}fr`,
          } as React.CSSProperties
        }
      >
        <div className="pane" key="first">
          {first}
        </div>
        {divider}
        <div className="pane" key="second">
          {second}
        </div>
      </div>
    ) : (
      <div className="panes count-1">
        <div className="pane">{prefs.view === 'source' ? source : preview}</div>
      </div>
    );

  return (
    <div
      className="workspace"
      style={{ '--latex-zoom': String(prefs.zoom) } as React.CSSProperties}
    >
      {locked && (
        <p className="locked-notice" role="status">
          This note is locked: it can be read, not edited.
        </p>
      )}
      {notice && (
        <p className="locked-notice" role="status">
          {notice}
        </p>
      )}
      {(prefs.menuBar || prefs.toolbar) && (
        // The Milkdown-style floating bar: menus and tool groups in one
        // pill, centered, folding away from the button at its right end.
        <div className="top-bar">
          {prefs.menuBar && <MenuBar menus={menus} />}
          {prefs.toolbar && <Toolbar tools={TOOLS} editable={editable} onTool={applyTool} />}
          <button
            type="button"
            className="fold-button"
            aria-label="Hide the bars"
            title="Hide the bars"
            onClick={() => runShortcut({ type: 'toggleBars' })}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {!prefs.menuBar && !prefs.toolbar && (
        <button
          type="button"
          className="unfold-button"
          aria-label="Show the bars"
          title="Show the bars"
          onClick={() => {
            setPref('menuBar', true);
            setPref('toolbar', true);
          }}
        >
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
      )}
      <div className="workspace-body">
        {prefs.outline && <Outline src={rawText} onJump={jumpFromPreview} />}
        {panes}
      </div>
      {dialog === 'about' && (
        <Dialog title="About" onClose={() => setDialog(null)}>
          <p>
            A LaTeX editor for Standard Notes, version {__APP_VERSION__}. The note stays plain
            LaTeX: it remains readable, searchable and exportable, and the editor only changes how
            you write it.
          </p>
          <p>
            Not affiliated with or endorsed by the LaTeX Project. Licensed under the AGPL-3.0 or
            later.
          </p>
        </Dialog>
      )}
      {mathEdit && (
        <MathEditor
          latex={mathEdit.latex}
          onSave={saveMathEdit}
          onCancel={() => setMathEdit(null)}
        />
      )}
      {dialog === 'shortcuts' && (
        <Dialog title="Keyboard shortcuts" onClose={() => setDialog(null)}>
          <dl className="cheatsheet">
            {SHORTCUT_HELP.map((row) => (
              <React.Fragment key={row.keys}>
                <dt>
                  <kbd>{row.keys}</kbd>
                </dt>
                <dd>{row.action}</dd>
              </React.Fragment>
            ))}
          </dl>
        </Dialog>
      )}
    </div>
  );
}

export default Workspace;
