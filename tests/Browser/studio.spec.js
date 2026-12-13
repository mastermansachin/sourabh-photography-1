import { test, expect } from '@playwright/test';

test('desktop studio links each service to a prefilled inquiry', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/about');
    await expect(page.locator('h1')).toHaveText('Crafting Intentional Commercial Imagery');
    await page.locator('#bio img').evaluate(img => img.decode());
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('studio.jpg'), fullPage: true });
    await expect(page.locator('#services article')).toHaveCount(4);
    await expect(page.locator('select option')).toHaveCount(9);
    const categories = ['Business Portraits', 'Fashion', 'Interiors', 'School & College'];
    for (const [index, title] of categories.entries()) {
        await page.getByRole('link', { name: 'Inquire', exact: true }).nth(index).click();
        await expect(page.getByLabel('Photography Category')).toHaveValue(title);
    }
    await expect(page.locator('#booking-form')).toBeInViewport();
});

test('contact opens at the inquiry and retains the brief on validation errors', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByRole('button', { name: 'Send Inquiry' })).toBeInViewport();
    await page.getByLabel('Full Name').fill('Test visitor');
    await page.getByLabel('Email / Phone').fill('invalid@');
    await page.getByLabel('Project Brief').fill('A team portrait in our office.');
    await page.getByRole('button', { name: 'Send Inquiry' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Project Brief')).toHaveValue('A team portrait in our office.');
    await expect(page.getByLabel('Email / Phone')).toBeFocused();
    await expect(page.getByRole('status')).toHaveCount(0);
});
