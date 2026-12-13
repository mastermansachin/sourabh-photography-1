import { test, expect } from '@playwright/test';

test('the same desktop navigation and footer appear on every page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 850 });
    for (const path of ['/', '/gallery', '/about', '/contact', '/case-study/apex-manufacturing']) {
        await page.goto(path);
        await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link'))
            .toHaveText(['Work', 'Categories', 'About', 'Services', 'Contact']);
        await expect(page.locator('footer .links a')).toHaveCount(6);
        await expect(page.locator('footer a[href^="mailto:"]')).toBeVisible();
        const studio = path === '/about' || path === '/contact';
        await expect(page.locator('header .pill.desktop')).toHaveAttribute('href', studio ? '#inquiry' : /\/contact$/);
    }
});

test('drawer toggles collections, preserves appearance and links to services', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/contact');
    const open = page.getByRole('button', { name: 'Open menu' });
    await open.click();
    const drawer = page.getByRole('dialog');
    const expand = drawer.getByRole('button', { name: 'Toggle categories' });
    await expect(drawer.locator('#drawer-categories a')).toHaveCount(9);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('drawer.jpg') });
    await expand.click();
    await expect(drawer.getByText('Business Portraits')).toBeHidden();
    await expand.click();
    await drawer.getByRole('button', { name: 'Light', exact: true }).click();
    await drawer.getByText('Business Portraits').click();
    await expect(page.locator('h1')).toHaveText('Business Portraits');
    await expect(page.getByLabel('Use dark theme')).toBeVisible();
    await open.click();
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await open.click();
    await drawer.getByText('Services').click();
    await expect(page.locator('#services')).toBeInViewport();
});
