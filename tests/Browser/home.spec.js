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
    await expect(page.locator('figure')).toHaveCount(10);
});

test('mobile menu, theme preference and booking are usable on narrow screens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.hero img')).toHaveJSProperty('currentSrc', 'http://localhost:8102/images/portfolio/hero-mobile.webp');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('mobile.jpg') });
    await page.setViewportSize({ width: 320, height: 568 });
    const explore = await page.getByRole('link', { name: 'Explore Portfolio' }).boundingBox();
    const bar = await page.getByRole('navigation', { name: 'Quick navigation' }).boundingBox();
    expect(explore.y + explore.height).toBeLessThan(bar.y);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Portfolio', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#categories$/);
    await page.getByRole('button', { name: 'Sports' }).click();
    await expect(page.locator('.card')).toHaveCount(1);
    await expect(page.locator('.card')).toContainText('Sports');
    await page.getByRole('button', { name: 'Use light theme' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Use dark theme' })).toBeVisible();
    for (const width of [320, 375, 430, 768, 1024]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('link', { name: 'Book a Shoot' }).click();
    await expect(page).toHaveURL(/\/contact$/);
});
