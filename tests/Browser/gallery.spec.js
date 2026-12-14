import { test, expect } from '@playwright/test';

const portraits = '/gallery?category=Business%20Portraits';

test('desktop masonry, preview and keyboard viewer stay in sync', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(portraits);
    const grid = page.getByRole('region', { name: 'Gallery photos' });
    await expect(grid).toHaveCSS('column-count', '3');
    await expect(grid.getByRole('button')).toHaveCount(10);
    await page.evaluate(() => document.fonts.ready);
    await grid.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await page.screenshot({ path: test.info().outputPath('gallery.jpg'), fullPage: true });
    await page.getByRole('button', { name: 'Two-column layout' }).click();
    await expect(grid).toHaveCSS('column-count', '2');
    const preview = page.getByRole('complementary');
    await expect(preview).toHaveCount(0);
    await grid.getByRole('button', { name: 'View Reviewing the brief' }).click();
    await expect(page.getByRole('dialog')).toContainText('03 / 10');
    await page.keyboard.press('Escape');
    await expect(preview).toContainText('03 / 10');
    const photos = await grid.boundingBox();
    expect((await preview.boundingBox()).y).toBeGreaterThanOrEqual(photos.y + photos.height);
    await preview.getByRole('button', { name: 'Previous photo' }).click();
    await preview.getByText('Office portrait in window light').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('02 / 10');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(dialog).toContainText('10 / 10');
    await expect(dialog.locator('img')).toHaveAttribute('src', /portraits-10.webp$/);
    await page.keyboard.press('ArrowRight');
    await expect(dialog).toContainText('01 / 10');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(preview).toContainText('01 / 10');
    await preview.getByRole('button', { name: 'Close preview' }).click();
    await expect(preview).toBeHidden();
});

test('category navigation resets photos and supports browser history', async ({ page }) => {
    await page.goto(portraits);
    const categories = page.getByRole('navigation', { name: 'Photography categories' });
    await categories.getByText('School & College').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('School & College');
    await expect(page.locator('figure')).toHaveCount(3);
    await page.goBack();
    await expect(categories.getByText('Business Portraits')).toHaveAttribute('aria-current', 'page');
    await categories.getByText('All', { exact: true }).click();
    await expect(page.locator('figure')).toHaveCount(36);
});

test.describe('mobile gallery', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('touch controls, swipe, layout and booking work on a phone', async ({ page }) => {
        await page.goto(portraits);
        const grid = page.getByRole('region', { name: 'Gallery photos' });
        const quick = page.getByRole('navigation', { name: 'Quick navigation' });
        await expect(grid).toHaveCSS('column-count', '1');
        await expect(page.getByRole('complementary')).toBeHidden();
        await expect(quick).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await grid.locator('img').first().evaluate(img => img.decode());
        await page.screenshot({ path: test.info().outputPath('portrait-mobile.jpg') });
        await page.getByRole('button', { name: 'Two-column layout' }).tap();
        await expect(grid).toHaveCSS('column-count', '2');
        await grid.getByRole('button').first().tap();
        const viewer = page.getByRole('dialog');
        await expect(quick).toBeHidden();
        await expect(viewer).toContainText('01 / 10');
        const image = viewer.locator('img');
        await image.evaluate(img => img.decode());
        await page.screenshot({ path: test.info().outputPath('viewer-mobile.jpg') });
        await image.dispatchEvent('touchstart', { touches: [{ identifier: 0, clientX: 290, clientY: 300 }] });
        await image.dispatchEvent('touchend', { changedTouches: [{ identifier: 0, clientX: 70, clientY: 302 }] });
        await expect(viewer).toContainText('02 / 10');
        await viewer.getByRole('button', { name: 'Previous photo' }).tap();
        await expect(viewer).toContainText('01 / 10');
        await viewer.getByRole('button', { name: 'Close viewer' }).tap();
        await expect(quick).toBeVisible();
        for (const width of [320, 375, 430]) {
            await page.setViewportSize({ width, height: 740 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
        await quick.getByText('Book a Shoot').tap();
        await expect(page).toHaveURL(/\/contact$/);
    });
});

test('gallery hover softens the preview and leaves the full photograph sharp', async ({page})=>{
    await page.goto(portraits);
    const photo = page.locator('.photo').first();
    await photo.hover();
    await expect(photo.locator('img')).toHaveCSS('filter', /blur\(3px\)/);
    await expect(photo.locator('.caption > span')).toHaveCSS('opacity','1');
    await photo.click();
    await expect(page.locator('.lightbox img')).toHaveCSS('filter','none');
});
