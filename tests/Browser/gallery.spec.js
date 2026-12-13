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
    await expect(preview).toContainText('03 / 10');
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
    await expect(page.locator('figure')).toHaveCount(33);
});
