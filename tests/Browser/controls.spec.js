import { test, expect } from '@playwright/test';

test('links and filter buttons share focus and theme states across pages', async ({ page }) => {
    await page.goto('/');
    const book = page.getByRole('link', { name: 'Book a Shoot' });
    const theme = page.getByRole('button', { name: 'Use light theme' });
    await theme.focus();
    await page.keyboard.press('Tab');
    await expect(book).toBeFocused();
    await expect(book).toHaveCSS('outline-style', 'solid');
    const portraits = page.getByRole('button', { name: 'Business Portraits' });
    await portraits.focus();
    await page.keyboard.press('Space');
    await expect(portraits).toHaveAttribute('aria-pressed', 'true');
    await expect(portraits).toHaveCSS('background-color', 'rgb(200, 169, 126)');
    await theme.click();
    await expect(portraits).toHaveCSS('background-color', 'rgb(182, 147, 98)');
    await page.getByRole('link', { name: 'View gallery' }).click();
    const active = page.getByRole('link', { name: 'Business Portraits', exact: true }).first();
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveCSS('background-color', 'rgb(182, 147, 98)');
    await page.getByRole('link', { name: 'Book a Shoot' }).click();
    await expect(page.getByRole('button', { name: 'Send Inquiry' })).toHaveCSS('background-color', 'rgb(182, 147, 98)');
});

test('calendar handles keyboard selection, month changes, cancellation and clearing', async ({ page }) => {
    await page.goto('/contact');
    const open = page.getByRole('button', { name: 'Open calendar' });
    const field = page.getByLabel('Estimated Shoot Date');
    const today = await field.getAttribute('min');
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    await open.click();
    await expect(calendar.getByLabel('Previous month')).toBeDisabled();
    await expect(calendar.locator('[tabindex="0"]')).toBeFocused();
    await page.screenshot({ path: test.info().outputPath('calendar.jpg') });
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue(tomorrow.toISOString().slice(0, 10));
    await expect(open).toBeFocused();
    await open.click();
    await calendar.getByLabel('Next month').click();
    await expect(calendar.getByLabel('Previous month')).toBeEnabled();
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue(tomorrow.toISOString().slice(0, 10));
    await open.click();
    await calendar.getByText('Today', { exact: true }).click();
    await expect(field).toHaveValue(today);
    await open.click();
    await calendar.getByText('Clear', { exact: true }).click();
    await expect(field).toHaveValue('');
    await expect(page.getByRole('alert')).toHaveCount(0);
});

test('dropdown selection and field styling follow the active palette', async ({ page }) => {
    await page.goto('/contact');
    const category = page.getByLabel('Service', { exact: true });
    await category.click();
    await page.screenshot({ path: test.info().outputPath('dropdown.jpg') });
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(category).toHaveValue('Kids Photography');
    await page.getByRole('button', { name: 'Use light theme' }).click();
    for (const label of ['Full Name', 'Email / Phone', 'Project Brief', 'Service', 'Estimated Shoot Date']) {
        const control = page.getByLabel(label);
        await control.focus();
        await expect(control).toHaveCSS('border-color', 'rgb(128, 92, 46)');
        await expect(control).toHaveCSS('font-size', '16px');
    }
    await expect(category).toHaveValue('Kids Photography');
});

test.describe('phone controls', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('date sheet and long categories fit narrow screens in light mode', async ({ page }) => {
        await page.goto('/contact');
        await page.getByLabel('Use light theme').tap();
        const category = page.getByLabel('Service', { exact: true });
        await category.selectOption('School & College Photography');
        const open = page.getByRole('button', { name: 'Open calendar' });
        const sheet = page.getByRole('dialog', { name: 'Choose date' });
        const date = page.getByLabel('Estimated Shoot Date');
        const today = await date.getAttribute('min');
        for (const width of [320, 390, 430]) {
            await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
            await open.scrollIntoViewIfNeeded();
            await expect(open).toHaveCSS('height', '44px');
            await expect(category).toHaveValue('School & College Photography');
            await page.screenshot({ path: test.info().outputPath('fields-' + width + '.jpg') });
            await open.tap();
            await expect(sheet).toBeVisible();
            await expect(page.getByRole('navigation', { name: 'Quick navigation' })).toBeHidden();
            await expect(sheet.getByText('Today', { exact: true })).toBeInViewport();
            await expect(sheet.getByLabel('Close calendar')).toBeInViewport();
            expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            await page.screenshot({ path: test.info().outputPath('sheet-' + width + '.jpg') });
            await sheet.locator('[aria-current=date]').tap();
            await expect(date).toHaveValue(today);
            await expect(sheet).toBeHidden();
        }
        await expect(page.getByRole('navigation', { name: 'Quick navigation' })).toBeVisible();
    });

    test('a pending enquiry disables the send button and exposes errors after validation', async ({ page }) => {
        await page.goto('/contact');
        await page.getByLabel('Full Name').fill('Test visitor');
        await page.getByLabel('Email / Phone').fill('invalid@');
        await page.getByLabel('Project Brief').fill('Testing form controls.');
        const send = page.locator('button[type=submit]');
        let resume;
        const pending = new Promise(resolve => { resume = resolve; });
        await page.route('**/contact', async route => {
            if (route.request().method() === 'POST') await pending;
            await route.continue();
        });
        await send.tap();
        try {
            await expect(send).toBeDisabled();
            await expect(send).toHaveAttribute('aria-busy', 'true');
        } finally {
            resume();
        }
        await expect(page.getByRole('alert')).toBeVisible();
        await expect(page.getByLabel('Email / Phone')).toHaveAttribute('aria-describedby', 'reply-error');
        await expect(send).toBeEnabled();
    });
});
