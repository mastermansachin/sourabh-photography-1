import { test, expect } from '@playwright/test';

async function checkFooter(page) {
    const footer = page.locator('footer');
    await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(0);
    const phone = footer.getByText('096509 39399');
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute('href', 'tel:+919650939399');
    await expect(footer.locator('address')).toContainText('140 A, Pocket C, Mayur Vihar Phase II, Mayur Vihar, New Delhi, Delhi, 110091');
    const directions = footer.getByRole('link', { name: 'Get directions' });
    await expect(directions).toBeVisible();
    await expect(directions).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\/\/Glittering\+Shots,/);
}

test('footer contact links stay accessible on phones and tablets', async ({ page }) => {
    await page.goto('/');
    for (const width of [320, 390, 768, 1024]) {
        await page.setViewportSize({ width, height: 800 });
        await page.locator('footer').scrollIntoViewIfNeeded();
        await checkFooter(page);
        expect(await page.locator('footer').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
});

test('the same desktop navigation and footer appear on every page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 850 });
    for (const path of ['/', '/gallery', '/about', '/contact', '/case-study/apex-manufacturing']) {
        await page.goto(path);
        await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link'))
            .toHaveText(['Home', 'Work', 'Categories', 'About', 'Services', 'Contact']);
        await expect(page.locator('footer .links a')).toHaveCount(6);
        await checkFooter(page);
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

test('Home returns to the homepage from the desktop menu and the mobile drawer', async ({ page }) => {
    for (const width of [861, 1024, 390]) {
        await page.setViewportSize({ width, height: 820 });
        await page.goto('/gallery');
        if (width === 390) await page.getByRole('button', { name: 'Open menu' }).click();
        const home = page.getByRole('link', { name: 'Home', exact: true });
        await expect(home).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await home.click();
        await expect(page.locator('.hero')).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    }
});

test('missing pages return 404 and offer a route back to the portfolio', async ({ page }) => {
    for (const width of [1440, 375]) {
        await page.setViewportSize({ width, height: 820 });
        const response = await page.goto('/missing/project');
        expect(response.status()).toBe(404);
        await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
        await expect(page.locator('main img')).toHaveJSProperty('complete', true);
        await expect(page.getByText('Back to home')).toHaveAttribute('href', '/');
        await page.getByText('View portfolio').click();
        await expect(page.locator('#portfolio')).toBeInViewport();
    }
});

test('drawer motion respects preference and close returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const open = page.getByLabel('Open menu');
    const drawer = page.getByRole('dialog');
    for (const reducedMotion of ['no-preference', 'reduce']) {
        await page.emulateMedia({ reducedMotion });
        await open.click();
        await expect(drawer.locator('nav')).toHaveCSS('animation-name', reducedMotion === 'reduce' ? 'none' : 'portfolio-reveal');
        await expect(drawer).toHaveCSS('opacity', '1');
        await drawer.getByLabel('Close menu').click();
        await expect(open).toBeFocused();
        await expect(page.locator('.drawer')).toBeHidden();
    }
});
