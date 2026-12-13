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
    await page.locator('.card').click();
    const active = page.getByRole('link', { name: 'Business Portraits', exact: true }).first();
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveCSS('background-color', 'rgb(182, 147, 98)');
    await page.getByRole('link', { name: 'Book a Shoot' }).click();
    await expect(page.getByRole('button', { name: 'Send Inquiry' })).toHaveCSS('background-color', 'rgb(182, 147, 98)');
});
