/** A document that shows what the preview draws. Only what renders well. */
export const SAMPLE_LATEX = String.raw`\documentclass{article}
\title{My first note}
\author{Written in Standard Notes}

\begin{document}
\maketitle

\section{Text}
Words can be \textbf{bold}, \textit{italic} or \emph{emphasized}, and a
\footnote{footnote lands at the bottom of the page} travels with the text.

\subsection{Lists}
\begin{itemize}
  \item bread
  \item coffee
\end{itemize}

\begin{enumerate}
  \item write
  \item compile
\end{enumerate}

\section{Math}
Energy is $E = mc^2$, and inline as in a paper.

\[
  \int_0^1 x^2 \, dx = \frac{1}{3}
\]

\begin{align}
  a &= b \\
  c &= d
\end{align}

\section{Tables and code}
\begin{tabular}{lr}
  \hline
  item & price \\
  \hline
  bread & 2.50 \\
  coffee & 3.00 \\
  \hline
\end{tabular}

\begin{verbatim}
  Everything stays in the note as plain LaTeX.
\end{verbatim}

\end{document}
`;
