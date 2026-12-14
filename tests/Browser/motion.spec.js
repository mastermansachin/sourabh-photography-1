import { test, expect } from '@playwright/test';

test('Fashion previews the hover treatment without changing sibling counts', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const fashion = page.locator('.card').filter({ hasText: 'Fashion' });
    await fashion.scrollIntoViewIfNeeded();
    await fashion.locator('img').evaluate(image => image.decode());
    await expect(fashion).toContainText('Explore 24 Photos');
    await expect(page.locator('.card small')).toHaveCount(8);
    await expect(page.locator('.card').first()).toContainText('10 Shots');
    expect(await fashion.evaluate(el => getComputedStyle(el, '::after').border)).toBe('1px solid rgb(200, 169, 126)');
    await expect(fashion.locator('img')).toHaveCSS('transform', 'matrix(1.04, 0, 0, 1.04, 0, 0)');
    await fashion.screenshot({ path: test.info().outputPath('fashion.jpg') });
    const other = page.locator('.card').first();
    await expect(other.locator('img')).toHaveCSS('transform', 'none');
    await other.hover();
    await expect(other.locator('img')).toHaveCSS('transform', 'matrix(1.04, 0, 0, 1.04, 0, 0)');
    await expect(other.locator('img')).toHaveCSS('transition-duration', '0.45s');
    await expect(other.locator('svg')).toHaveCSS('transition-duration', '0.25s');
    await fashion.click();
    await expect(page.locator('h1')).toHaveText('Fashion');
});
