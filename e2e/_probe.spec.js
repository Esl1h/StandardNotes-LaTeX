import { test, expect } from '@playwright/test';
import { openHost } from './snHost.js';

test('probe dialog', async ({ page }) => {
  const plugin = await openHost(page, { text: 'Energia $x^{2}$ aqui.' });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 200)));
  await expect(plugin.locator('.preview-content .math[data-latex="x^{2}"]')).toBeVisible();
  await plugin.locator('.preview-content .math[data-latex="x^{2}"]').click();
  await page.waitForTimeout(2500);
  console.log('DIALOG', await plugin.locator('.dialog').count(), 'FIELD', await plugin.locator('math-field').count());
  console.log('ERRORS', JSON.stringify(errors.slice(0, 5)));
  console.log('ROOT', await plugin.locator('#root').evaluate((el) => el.innerHTML.slice(-500).replace(/\s+/g, ' ')));
});
