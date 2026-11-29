import { test, expect } from '@playwright/test';
import { openHost } from './snHost.js';

test('the preview shows a scrollbar when the document overflows', async ({ page }) => {
  const plugin = await openHost(page, {
    text: Array.from({ length: 60 }, (_, i) => `\\section{S${i}}\ntext`).join('\n'),
  });
  await expect(plugin.locator('.preview-content').getByText('S59')).toBeVisible();

  const metrics = await plugin.locator('.preview-scroll').evaluate((el) => ({
    overflow: el.offsetWidth - el.clientWidth,
    scrollable: el.scrollHeight > el.clientHeight,
  }));
  expect(metrics.scrollable).toBe(true);
  expect(metrics.overflow).toBeGreaterThan(0);

  // And the source pane keeps its own bounded scroll.
  const source = await plugin.locator('.cm-scroller').evaluate((el) => ({
    scrollable: el.scrollHeight > el.clientHeight,
  }));
  expect(source.scrollable).toBe(true);
});
