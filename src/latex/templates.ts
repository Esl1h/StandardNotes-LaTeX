/** Ready-made documents for the File menu. Only what renders well. */

export const ARTICLE_TEMPLATE = String.raw`\documentclass{article}
\title{My first note}
\author{Written in Standard Notes}

\begin{document}
\maketitle

\section{Text}
Words can be \textbf{bold}, \textit{italic} or \emph{emphasized}, and a
\footnote{footnote lands at the bottom of the page} travels with the text.

\section{Math}
Energy is $E = mc^2$, and inline as in a paper.

\[
  \int_0^1 x^2 \, dx = \frac{1}{3}
\]

\end{document}
`;

export const BEAMER_TEMPLATE = String.raw`\documentclass{beamer}

\begin{document}

\begin{frame}{First slide}
  \begin{itemize}
    \item one idea
    \item another idea
  \end{itemize}
\end{frame}

\begin{frame}{Math}
  The mass-energy relation is $E = mc^2$.
  \[
    \int_0^1 x^2 \, dx = \frac{1}{3}
  \]
\end{frame}

\end{document}
`;

export const EXERCISES_TEMPLATE = String.raw`\documentclass{article}
\title{Exercise list}

\begin{document}
\maketitle

\begin{enumerate}
  \item Solve the equation $x^2 - 5x + 6 = 0$.
  \item Compute $\int_0^1 2x \, dx$.
  \item Draw the graph of $f(x) = |x|$ for $-2 \leq x \leq 2$.
\end{enumerate}

\section*{Answers}
\begin{enumerate}
  \item $x = 2$ and $x = 3$.
  \item $1$.
\end{enumerate}

\end{document}
`;

export const TEMPLATES: Array<{ id: string; label: string; body: string }> = [
  { id: 'article', label: 'New article', body: ARTICLE_TEMPLATE },
  { id: 'beamer', label: 'New presentation (Beamer)', body: BEAMER_TEMPLATE },
  { id: 'exercises', label: 'New exercise list', body: EXERCISES_TEMPLATE },
];
