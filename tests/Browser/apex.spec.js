import { test, expect } from '@playwright/test';

// Read the row in one frame so an in-progress scroll reveal moves both measurements equally.
const rowPositions = locator => locator.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));

test('Industrial opens the full case study and continues to Interiors', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Industrial' }).click();
    await page.getByRole('link', { name: 'View case study' }).click();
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
    const pair = await rowPositions(page.locator('.project-pair figure'));
    expect(pair[0]).toBe(pair[1]);
    await page.getByRole('link', { name: /Next Project/ }).click();
    await expect(page.locator('h1')).toHaveText('Interiors');
});

test.describe('mobile case study', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('drawer leads to the mobile photo sequence and booking', async ({ page }) => {
        await page.goto('/about');
        await page.getByRole('button', { name: 'Open menu' }).tap();
        await page.getByRole('dialog').getByText('Industrial', { exact: true }).tap();
        await expect(page.locator('h1')).toHaveText('Apex Manufacturing');
        await expect(page.locator('.apex-hero img')).toHaveJSProperty('currentSrc',
            'http://localhost:8102/images/portfolio/industrial-small.webp');
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: test.info().outputPath('apex-mobile.jpg') });
        const details = await rowPositions(page.locator('dt'));
        expect(details[0]).toBe(details[1]);
        expect(details[2]).toBeGreaterThan(details[1]);
        expect(details[2]).toBe(details[3]);
        const images = page.locator('figure img');
        await expect(images).toHaveCount(5);
        let bottom = 0;
        for (const image of await images.all()) {
            const box = await image.boundingBox();
            expect(box.y).toBeGreaterThan(bottom);
            bottom = box.y + box.height;
        }
        for (const width of [320, 375, 430, 760, 768, 1024]) {
            await page.setViewportSize({ width, height: 800 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        for (const image of await images.all()) {
            await image.scrollIntoViewIfNeeded();
            await image.evaluate(img => img.decode());
            expect(await image.evaluate(img => img.currentSrc)).toMatch(/-small.webp$/);
        }
        await page.getByRole('navigation', { name: 'Quick navigation' }).getByText('Book a Shoot').tap();
        await expect(page.getByRole('button', { name: 'Send Inquiry' })).toBeVisible();
    });
});
