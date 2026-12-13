import { test, expect } from '@playwright/test';

test('Industrial opens the full case study and continues to Interiors', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Industrial' }).click();
    await page.locator('.card').click();
    await expect(page).toHaveURL(/\/case-study\/apex-manufacturing$/);
    await expect(page.locator('h1')).toHaveText('Apex Manufacturing');
    await expect(page.locator('dd')).toHaveCount(4);
    await expect(page.locator('figcaption')).toHaveCount(5);
    await page.evaluate(() => document.fonts.ready);
    for (const image of await page.locator('main img').all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(img => img.decode());
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: test.info().outputPath('apex.jpg') });
    await page.screenshot({ path: test.info().outputPath('story.jpg'), fullPage: true });
    const pair = page.locator('.project-pair figure');
    expect((await pair.first().boundingBox()).y).toBe((await pair.last().boundingBox()).y);
    await page.getByRole('link', { name: /Next Project/ }).click();
    await expect(page.locator('h1')).toHaveText('Interiors');
});
