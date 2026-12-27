import { test, expect } from '@playwright/test';
import { openHost } from './snHost.js';

// The finding from the audit: the preview re-renders the whole document
// on every typing pause. This test is the measurement and the guard: on
// a 200k note, the pause after a keystroke (250 ms debounce plus the
// render) must stay inside the budget, or a regression in the preview
// cost fails CI instead of hiding in the user's lap.
const BLOCK = '\\section{S}\ntext with $x^2$ inline.\n\n\\begin{itemize}\\item a\\item b\\end{itemize}\n\n';
const NOTE = BLOCK.repeat(Math.ceil(200_000 / BLOCK.length));

test('the preview pause stays inside the budget on a 200k note', async ({ page }) => {
  test.slow();
  test.setTimeout(180_000);
  const plugin = await openHost(page, { text: NOTE });
  // The first render of 200k takes longer than the default 5 s on the
  // slow CI runners.
  await expect(plugin.locator('.preview-content .latex-block').first()).toBeVisible({
    timeout: 30_000,
  });

  // A timestamp for every preview redraw, read by the wait below.
  await plugin.locator('.preview-content').evaluate((el) => {
    window.__lastRender = 0;
    new MutationObserver(() => {
      window.__lastRender = Date.now();
    }).observe(el, { childList: true, subtree: true });
  });

  const samples = [];
  for (let i = 0; i < 3; i++) {
    await plugin.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.waitForTimeout(1200); // let the previous pause settle
    const start = Date.now();
    await plugin.locator('.preview-content').evaluate((_, at) => {
      window.__start = at;
    }, start);
    await page.keyboard.type('x');
    // The wait runs inside the plugin frame, where the observer lives.
    await expect
      .poll(() =>
        plugin.locator('.preview-content').evaluate(() => window.__lastRender >= window.__start)
      )
      .toBe(true);
    samples.push(Date.now() - start);
  }
  samples.sort((a, b) => a - b);
  const median = samples[1];
  console.log(`PERF: pause-to-preview median ${median} ms (samples ${samples.join(', ')})`);
  // Measured at 3.6 to 3.9 s before the incremental renderer, 2.2 to
  // 2.5 s with the block cache, 1.5 to 1.7 s with lazy visible blocks
  // (includes the 800 ms large-note debounce); the remaining cost is the
  // parse of the whole note. The budget only catches catastrophic
  // regressions on slower runners.
  expect(median).toBeLessThan(12_000);
});
