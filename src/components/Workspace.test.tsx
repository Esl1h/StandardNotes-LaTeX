import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EditorView } from '@codemirror/view';
import Workspace from './Workspace';
import { setPreferenceStore } from '../core/preferences';

const noop = () => {};

const memoryStore = (initial: Record<string, unknown> = {}) => {
  const data: Record<string, unknown> = { ...initial };
  return {
    get: (key: string) => data[key],
    set: (key: string, value: string) => {
      data[key] = value;
    },
  };
};

beforeEach(() => {
  window.localStorage.clear();
  setPreferenceStore(null);
});

afterEach(() => vi.restoreAllMocks());

test('renders the source and the preview with math', async () => {
  render(
    <Workspace
      rawText={'\\section{A}\n$x^2$'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={noop}
    />
  );

  expect(screen.getByLabelText('LaTeX source')).toBeInTheDocument();
  await waitFor(() => expect(document.querySelector('.preview-content .katex')).not.toBeNull());
});

test('the Align insert adds amsmath to the preamble and says so', () => {
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'\\documentclass{article}\n\\begin{document}\n'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: /Aligned equations/ }));

  // The package goes to the preamble; the snippet lands at the caret.
  expect(texts.at(-1)).toContain('\\documentclass{article}\n\\usepackage{amsmath}\n');
  expect(texts.at(-1)).toContain('\\begin{align}');
  expect(screen.getByRole('status')).toHaveTextContent(/usepackage\{amsmath\}/);
});

test('Edit > Format source rewrites the note and saves it', async () => {
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'\\section{A}   texto    $x^2$   depois.\n'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );

  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Format source' }));

  await waitFor(() => expect(texts.at(-1)).toContain('texto $x^{2}$ depois.'));
});

test('the toolbar inserts LaTeX and reaches onTextChange', () => {
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'word'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );

  // The caret starts collapsed, so the pair is inserted empty at it.
  fireEvent.click(screen.getByRole('button', { name: /Bold/ }));

  expect(texts.at(-1)).toBe('\\textbf{}word');
});

test('a locked note shows the notice and cannot be edited', () => {
  render(
    <Workspace
      rawText={'locked words'}
      epoch={0}
      locked={true}
      mobile={false}
      onTextChange={noop}
    />
  );

  expect(screen.getByRole('status')).toHaveTextContent(/locked/i);
  expect(screen.getByLabelText('LaTeX source')).toHaveAttribute('contenteditable', 'false');
});

test('a formatter failure surfaces in the status line', async () => {
  vi.spyOn(await import('../latex/format'), 'formatLatex').mockRejectedValue(
    new Error('boom at line 3')
  );
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'\\section{A}\ntext'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );

  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Format source' }));

  await screen.findByRole('status');
  expect(screen.getByRole('status')).toHaveTextContent(/Formatting failed: boom at line 3/);
  expect(texts).toEqual([]);
});

test('the outline jump works from preview-only mode', () => {
  setPreferenceStore(memoryStore({ view: 'preview', outline: 'true' }));
  render(
    <Workspace
      rawText={'\\section{One}\ntext\n\\subsection{Two}'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={noop}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: /Two/ }));

  // The jump asked for the split view; the caret lands once it is back.
  expect(document.querySelector('.cm-content')).toHaveFocus();
});

test('the outline lists headings and jumps to one in the split view', () => {
  setPreferenceStore(memoryStore({ outline: 'true' }));
  render(
    <Workspace
      rawText={'\\section{One}\ntext\n\\subsection{Two}'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={noop}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: /Two/ }));

  expect(document.querySelector('.cm-content')).toHaveFocus();
});

test('the view menu switches to the preview alone', () => {
  render(<Workspace rawText={'x'} epoch={0} locked={false} mobile={false} onTextChange={noop} />);

  fireEvent.click(screen.getByRole('menuitem', { name: 'View' }));
  fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Preview only' }));

  expect(screen.queryByLabelText('LaTeX source')).not.toBeInTheDocument();
  expect(document.querySelector('.preview-content')).not.toBeNull();
});

test('the caret lands inside the snippet when a package is added above it', () => {
  const texts: string[] = [];
  render(
    <Workspace
      rawText={'\\documentclass{article}\n'}
      epoch={0}
      locked={false}
      mobile={false}
      onTextChange={(t) => texts.push(t)}
    />
  );
  const view = EditorView.findFromDOM(document.querySelector<HTMLElement>('.cm-editor')!)!;
  view.dispatch({ selection: { anchor: view.state.doc.length } });

  fireEvent.click(screen.getByRole('button', { name: /Aligned equations/ }));

  const before = view.state.sliceDoc(0, view.state.selection.main.head);
  expect(before).toContain('\\usepackage{amsmath}\n\\begin{align}\n');
});

test.each(['split', 'preview'])(
  'formatting never writes into a note opened meanwhile (%s)',
  async (mode) => {
    setPreferenceStore(memoryStore({ view: mode }));
    let finish: (text: string) => void = () => {};
    vi.spyOn(await import('../latex/format'), 'formatLatex').mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const texts: string[] = [];
    const ui = (text: string, epoch: number) => (
      <Workspace
        rawText={text}
        epoch={epoch}
        locked={false}
        mobile={false}
        onTextChange={(t) => texts.push(t)}
      />
    );
    const { rerender } = render(ui('first   note', 0));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Format source' }));
    rerender(ui('the second note, a longer one', 1));
    finish('first note');

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/note changed/i));
    expect(texts).toEqual([]);
  }
);

test('the arrow keys move the divider the way they point', () => {
  render(<Workspace rawText={'x'} epoch={0} locked={false} mobile={false} onTextChange={noop} />);
  const divider = screen.getByRole('separator', { name: 'Resize the panes' });
  const after = (key: string) => {
    fireEvent.keyDown(divider, { key });
    return divider.getAttribute('aria-valuenow');
  };

  expect(after('ArrowDown')).toBe('55');
  expect(after('ArrowUp')).toBe('50');
  expect(after('ArrowRight')).toBe('55');
  expect(after('ArrowLeft')).toBe('50');
});
