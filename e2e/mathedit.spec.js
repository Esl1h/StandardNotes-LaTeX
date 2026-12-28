import { test, expect } from '@playwright/test';
import { openHost, hostLogs } from './snHost.js';

test('a click on an inline formula opens the editor and saves back', async ({ page }) => {
  const plugin = await openHost(page, { text: 'Energia $x^2$ aqui.' });

  await expect(plugin.locator('.preview-content .math[data-latex="x^{2}"]')).toBeVisible();
  await plugin.locator('.preview-content .math[data-latex="x^{2}"]').click();

  const field = plugin.locator('math-field');
  await expect(field).toBeVisible();
  // The editing itself is MathLive's; the flow under test is open, save,
  // and the write-back.
  await field.evaluate((el) => {
    el.value = 'y';
  });
  await plugin.getByRole('button', { name: 'Save' }).click();

  await expect
    .poll(async () => (await hostLogs(page, 'save-items')).map((entry) => entry.text).pop())
    .toBe('Energia $y$ aqui.');
});

test('a formula that belongs to the source only jumps', async ({ page }) => {
  const plugin = await openHost(page, { text: '\\begin{equation}x=1 \\label{e}\\end{equation}' });

  await expect(plugin.locator('.preview-content .math[data-latex]')).toBeVisible();
  await plugin.locator('.preview-content .math[data-latex]').click();

  // No dialog: the block is not pure math (it carries a label).
  await expect(plugin.locator('math-field')).toHaveCount(0);
  await expect(plugin.locator('.cm-content')).toBeFocused();
});

test('cancel leaves the note as it is', async ({ page }) => {
  const plugin = await openHost(page, { text: 'A $x$.' });

  await plugin.locator('.preview-content .math[data-latex="x"]').click();
  await expect(plugin.locator('math-field')).toBeVisible();
  await plugin.getByRole('button', { name: 'Cancel' }).click();

  await expect(plugin.locator('math-field')).toHaveCount(0);
  expect(await hostLogs(page, 'save-items')).toEqual([]);
});

for (const [env, body] of [
  ['equation', 'a = b'],
  ['align', 'a &= b \\\\ c &= d'],
]) {
  test(`saving an unchanged ${env} below edited text keeps it valid`, async ({ page }) => {
    const plugin = await openHost(page, {
      text: `One.\n\n\\begin{${env}}\n  ${body}\n\\end{${env}}\n\nEnd.`,
    });
    await expect(plugin.locator('.preview-content .math')).toBeVisible();
    await plugin.locator('.cm-line').first().click();
    await page.keyboard.press('Home');
    await page.keyboard.type('Number ');
    await expect(plugin.locator('.latex-block').first()).toHaveText('Number One.');

    await plugin.locator('.preview-content .math').click();
    await expect(plugin.locator('math-field')).toBeVisible();
    await plugin.getByRole('button', { name: 'Save' }).click();
    await expect(plugin.locator('math-field')).toHaveCount(0);

    const saved = async () => (await hostLogs(page, 'save-items')).map((entry) => entry.text).pop();
    const squeeze = (text) => text.replace(/\s+/g, '');
    await expect
      .poll(async () => squeeze(await saved()))
      .toBe(squeeze(`Number One.\\begin{${env}}${body}\\end{${env}}End.`));
    await expect(plugin.locator('.preview-content .katex-error')).toHaveCount(0);
  });
}
