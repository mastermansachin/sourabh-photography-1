import { test, expect } from '@playwright/test';

test('desktop visitors can filter, reset, and enter a collection', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Visuals Built for Brands');
    await expect(page.locator('.card')).toHaveCount(9);
    await expect(page.locator('.hero img')).toHaveJSProperty('complete', true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('desktop.jpg') });
    await page.getByRole('link', { name: 'Explore Portfolio' }).click();
    await page.getByRole('button', { name: 'Industrial' }).click();
    await expect(page.locator('.card')).toHaveCount(1);
    await expect(page.locator('.card')).toContainText('Industrial');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.locator('.card')).toHaveCount(9);
    await page.locator('.card').first().click();
    await expect(page).toHaveURL(/gallery\?category=Business(%20|\+)Portraits/);
    await expect(page.locator('figure')).toHaveCount(5);
});
