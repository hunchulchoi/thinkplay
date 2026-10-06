import { expect, test } from '@playwright/test';

test('brand icons load as square SVG, browser PNG and iPad home-screen PNG', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/favicon.svg');
  await expect(page.locator('link[rel="icon"][type="image/png"]')).toHaveAttribute('href', '/favicon-32.png');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png');
  for (const [path, size] of [['/favicon.svg', 128], ['/favicon-32.png', 32], ['/apple-touch-icon.png', 180]] as const) {
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(path.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
    const dimensions = await page.evaluate(async (src) => {
      const icon = new Image(); icon.src = src; await icon.decode();
      return [icon.naturalWidth, icon.naturalHeight];
    }, path);
    expect(dimensions).toEqual([size, size]);
  }
});
