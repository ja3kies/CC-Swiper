const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test('Oobega boots without uncaught browser errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('body')).not.toBeEmpty();
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: test.info().outputPath('oobega-home.png'), fullPage: true });
  expect(pageErrors, pageErrors.join('\n')).toEqual([]);
});

test('catalogue has no horizontal overflow at the current viewport', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('main page has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  expect(serious.map(v => ({ id: v.id, help: v.help, nodes: v.nodes.length }))).toEqual([]);
});
