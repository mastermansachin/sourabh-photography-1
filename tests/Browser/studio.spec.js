import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

async function checkContact(page) {
    const email = 'contact@commercialphotographybysaurabh.com';
    const info = page.locator('.studio-info');
    await expect(info.getByText(email)).toHaveAttribute('href', 'mailto:' + email);
    await expect(page.locator('footer a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:' + email);
    await expect(info.getByText('096509 39399')).toHaveAttribute('href', 'tel:+919650939399');
    const address = info.locator('address');
    await expect(address).toContainText('140 A, Pocket C, Mayur Vihar Phase II, Mayur Vihar, New Delhi, Delhi, 110091');
    const directions = address.getByRole('link', { name: 'Get directions' });
    await expect(directions).toBeVisible();
    await expect(directions).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\/\/Glittering\+Shots,.*!1d77\.3057906!2d28\.61757/);
}

test('desktop studio links each service to a prefilled inquiry', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/about');
    await expect(page.locator('h1')).toHaveText('Crafting Intentional Commercial Imagery');
    await page.locator('#bio img').evaluate(img => img.decode());
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('studio.jpg'), fullPage: true });
    await expect(page.locator('#services article')).toHaveCount(4);
    const services = [
        'Business Portrait Photography', 'Corporate Event Photography', 'Corporate Films', 'Interview Bytes', 'Podcast Shoots',
        'Fashion Photography', 'Food Photography', 'Blog Photography', 'Art Photography',
        'Interior & Exterior Photography', 'Architectural Photography', 'Industrial Photography',
        'School & College Photography', 'Sports Photography', 'Kids Photography',
    ];
    await expect(page.locator('#services li a')).toHaveText(services);
    await expect(page.locator('#project_type option')).toHaveText(services);
    await page.getByRole('link', { name: 'Podcast Shoots' }).click();
    await expect(page.locator('#project_type')).toHaveValue('Podcast Shoots');
    const categories = ['Business Portrait Photography', 'Fashion Photography', 'Interior & Exterior Photography', 'School & College Photography'];
    for (const [index, title] of categories.entries()) {
        await page.getByRole('link', { name: 'Inquire', exact: true }).nth(index).click();
        await expect(page.getByLabel('Service', { exact: true })).toHaveValue(title);
    }
    await expect(page.locator('#booking-form')).toBeInViewport();
});

test('contact opens at the inquiry and retains the brief on validation errors', async ({ page }) => {
    await page.goto('/contact');
    await checkContact(page);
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

test.describe('mobile studio', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('single-column services and form stay usable on small phones', async ({ page }) => {
        await page.goto('/about');
        await expect(page.getByRole('heading', { name: 'Commercial Services' })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: test.info().outputPath('studio-mobile.jpg'), fullPage: true });
        for (const width of [320, 375, 390, 430, 760, 768, 1024]) {
            await page.setViewportSize({ width, height: 800 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await checkContact(page);
        const cards = page.locator('#services article');
        expect((await cards.nth(1).boundingBox()).y).toBeGreaterThan((await cards.first().boundingBox()).y);
        await cards.nth(2).getByText('Interior & Exterior Photography').tap();
        await expect(page.getByLabel('Service', { exact: true })).toHaveValue('Interior & Exterior Photography');
        await expect(page.locator('#inquiry')).toBeInViewport();
        await page.getByLabel('Full Name').tap();
        await expect(page.getByRole('navigation', { name: 'Quick navigation' })).toBeHidden();
        await page.getByLabel('Full Name').fill('Phone visitor');
        await page.getByLabel('Email / Phone').fill('+91 98765 43210');
        await page.getByLabel('Project Brief').fill('Office interiors.');
        await page.getByLabel('Estimated Shoot Date').fill('2000-01-01');
        await expect(page.getByLabel('Estimated Shoot Date')).toHaveJSProperty('willValidate', true);
        expect(await page.getByLabel('Estimated Shoot Date').evaluate(input => input.validity.rangeUnderflow)).toBe(true);
        await page.getByLabel('Estimated Shoot Date').fill('');
        await page.getByLabel('Estimated Shoot Date').blur();
        await expect(page.getByRole('navigation', { name: 'Quick navigation' })).toBeVisible();
    });
});
