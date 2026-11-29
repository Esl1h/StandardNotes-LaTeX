import { test, expect } from '@playwright/test';
import { openHost } from './snHost.js';

// The opaque host may not load localhost: the browser's Local Network
// Access check would block it (in the app the plugin comes from a
// public host, so this relaxes the test environment only).
test.use({ launchOptions: { args: ['--disable-features=LocalNetworkAccessChecks'] } });

// The plugin promises no network of its own: every request must stay on
// the host page's origin, and the rendered note may not trip the CSP,
// in the web host or in the opaque-origin mobile one.
const NOTE = String.raw`\documentclass{article}
\begin{document}
\section{CSP}
Math $E=mc^2$ and \textbf{bold} text.
\end{document}`;

for (const opaqueOrigin of [false, true]) {
  test(`rendering LaTeX trips no CSP rule and leaves the page${opaqueOrigin ? ', opaque origin' : ''}`, async ({
    page,
  }) => {
    const violations = [];
    page.on('console', (message) => {
      if (/Content Security Policy/.test(message.text())) violations.push(message.text());
    });

    const remote = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
      if (!local && !/^(data|blob):$/.test(url.protocol)) remote.push(request.url());
    });

    const plugin = await openHost(page, { text: NOTE, opaqueOrigin });

    await expect(plugin.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
    await expect(plugin.locator('.preview-pane .katex').first()).toBeVisible();
    expect(violations).toEqual([]);
    expect(remote).toEqual([]);
  });
}
