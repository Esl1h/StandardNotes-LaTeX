import { latex } from 'codemirror-lang-latex';

/**
 * Highlighting, completion, folding and linting for the source pane. The
 * note is a document fragment, so "missing \begin{document}" is not an
 * error; the other checks (unmatched environments, references, labels,
 * duplicate labels) read fragments just as well.
 */
export const latexLanguage = latex({
  fileName: 'note.tex',
  linter: { checkMissingDocumentEnv: false },
});
