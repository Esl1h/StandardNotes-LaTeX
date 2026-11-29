import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openHost } from './snHost.js';

// Automated WCAG 2.1 A and AA checks: names, roles, keyboard reach and the
// contrast of the UI in the default theme and a dark one.
const NOTE = String.raw`\documentclass{article}
\begin{document}
\section{Accessibility}
Math $E=mc^2$, \textbf{bold} and a list:
\begin{itemize}
  \item one
  \item two
\end{itemize}
\end{document}`;

// What a dark theme from the app does: redefine the stylekit variables.
const DARK = `:root {
  --sn-stylekit-background-color: #1c1c20;
  --sn-stylekit-foreground-color: #e6e6e6;
  --sn-stylekit-contrast-background-color: #141418;
  --sn-stylekit-contrast-foreground-color: #e6e6e6;
  --sn-stylekit-secondary-background-color: #2a2a30;
  --sn-stylekit-neutral-color: #a0a0a8;
  --sn-stylekit-border-color: #3a3a40;
  --sn-stylekit-info-color: #6aa9ff;
}`;

const audit = async (page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    // The test host's own page; the app names its frame and document.
    .disableRules(['document-title', 'html-has-lang', 'frame-title'])
    // KaTeX's MathML duplicate of the formula is for screen readers.
    .exclude([['#f', '.katex-mathml']])
    .analyze();
  return violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((node) => node.target.join(' ')).join(', ')})`
  );
};

for (const dark of [false, true]) {
  test(`the editor${dark ? ' on a dark theme' : ''}: no WCAG violations`, async ({ page }) => {
    const plugin = await openHost(page, { text: NOTE });
    await expect(plugin.locator('.preview-pane .katex').first()).toBeVisible();
    if (dark) {
      await plugin.locator('body').evaluate((body, css) => {
        const style = document.createElement('style');
        style.textContent = css;
        body.ownerDocument.head.appendChild(style);
      }, DARK);
    }
    expect(await audit(page)).toEqual([]);

    await plugin.getByRole('menuitem', { name: 'Help' }).click();
    await plugin.getByRole('menuitem', { name: 'About' }).click();
    await expect(plugin.getByRole('dialog')).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
}
