import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';

test('desktop administration is separate from the public portfolio', async ({ page }) => {
    await page.goto('/fffzzz/administration');
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await expect(page.getByText('Latest enquiries')).toHaveCount(0);
    await expect(page.locator('.studio-login img')).toBeVisible();
});

test('first login, gallery publishing, ordering and logout', async ({ page }) => {
    test.skip(!process.env.ADMIN_BROWSER_TOKEN, 'Run scripts/test-admin.sh against a disposable database.');
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1440, height: 940 });
    const base = 'http://127.0.0.1:8104';
    const url = base + '/fffzzz/administration';
    const password = randomBytes(20).toString('hex');
    const credentials = async () => {
        await page.getByLabel('Email address').fill('studio@example.test');
        await page.locator('#password').fill(password);
    };
    await page.goto(url);
    await page.getByLabel('Setup code').fill(process.env.ADMIN_BROWSER_TOKEN);
    await credentials();
    await page.getByLabel('Confirm password').fill(password);
    await page.getByText('Create account').click();
    await expect(page.locator('h1')).toHaveText('Dashboard');
    await expect(page.locator('.admin-row img')).toHaveCount(9);
    await page.screenshot({ path: test.info().outputPath('dashboard.jpg') });
    await page.getByRole('link', { name: 'Categories', exact: true }).click();
    await page.getByLabel('Move Fashion up').click();
    await expect(page.locator('.category-list .admin-row').nth(1)).toContainText('Fashion');
    await page.getByLabel('Move Fashion down').click();
    await expect(page.locator('.category-list .admin-row').nth(2)).toContainText('Fashion');
    await page.getByRole('button', { name: 'New collection' }).click();
    await page.getByLabel('Collection name').fill('Studio tests');
    await page.getByText('Create draft').click();
    await expect(page.getByLabel('Published')).toBeDisabled();
    await page.locator('input[type=file]').setInputFiles(['public/images/portfolio/fashion-2.webp', 'public/images/portfolio/industrial-1.webp']);
    const cards = page.locator('.admin-photos article');
    await expect(cards).toHaveCount(2);
    await cards.last().getByLabel('Photo caption').fill('Machine study');
    await cards.last().getByLabel('Save caption').click();
    await expect(cards.last().locator('img')).toHaveAttribute('alt', 'Machine study');
    await cards.last().getByLabel('Make cover').click();
    await expect(cards.first().locator('img')).toHaveAttribute('alt', 'Machine study');
    await page.getByLabel('Gallery introduction').fill('Inside the workshop.');
    await page.getByLabel('Published').check();
    await page.getByText('Save collection').click();
    await expect(page.getByText('View gallery')).toBeVisible();
    await cards.first().locator('img').evaluate(img => img.decode());
    await page.screenshot({ path: test.info().outputPath('editor.jpg') });
    await page.getByText('Sign out').click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('login.jpg') });
    await page.goto(base);
    await page.locator('.card').filter({ hasText: 'Studio tests' }).click();
    await expect(page.getByText('Inside the workshop.').first()).toBeVisible();
    await expect(page.locator('figure img').first()).toHaveAttribute('alt', 'Machine study');
    await page.locator('figure img').first().evaluate(img => img.decode());
    await page.goto(url);
    await credentials();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.locator('.admin-row').filter({ hasText: 'Studio tests' }).click();
    await page.getByLabel('Published').uncheck();
    await page.getByText('Save collection').click();
    await expect(page.getByText('View gallery')).toHaveCount(0);
    page.once('dialog', dialog => dialog.accept());
    await page.getByText('Delete collection').click();
    await expect(page.locator('h1')).toHaveText('Dashboard');
    await expect(page.getByText('Studio tests')).toHaveCount(0);
    await test.step('Case study publication', () => checkStudies(page, base));
    await test.step('Enquiry inbox and archive', () => checkEnquiries(page, base, url));
    await test.step('Website content', () => checkWebsite(page, base));
});

async function checkEnquiries(page, base, url) {
    for (const [name, reply, service, message] of [
        ['Asha Mehta', 'asha@example.test', 'Business Portrait Photography', 'We need portraits of our leadership team.\nCould you photograph eight people in our Delhi office?'],
        ['Kabir Shah', '+91 98765 43210', 'Corporate Films', 'Please call about our upcoming brand film.'],
    ]) {
        await page.goto(base + '/contact');
        await page.getByLabel('Full Name').fill(name);
        await page.getByLabel('Email / Phone').fill(reply);
        await page.getByLabel('Service', { exact: true }).selectOption(service);
        await page.getByLabel('Project Brief').fill(message);
        await page.getByRole('button', { name: 'Send Inquiry' }).click();
        await expect(page.getByRole('status')).toContainText('Inquiry received');
    }
    await page.goto(url);
    await expect(page.getByText('2 unread')).toBeVisible();
    await page.locator('.recent-enquiries').getByText('Asha Mehta').click();
    const details = page.getByRole('article', { name: 'Enquiry details' });
    await expect(details).toContainText('eight people');
    await expect(details.getByText('asha@example.test')).toHaveAttribute('href', 'mailto:asha@example.test');
    await page.getByText('Mark as read').click();
    await expect(page.getByRole('status')).toHaveText('Marked as read.');
    await page.getByText('Mark as replied').click();
    await expect(page.getByRole('status')).toHaveText('Marked as replied.');
    await page.reload();
    await expect(details.getByText('Replied', { exact: true })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('enquiries.jpg') });
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(details.getByText('+91 98765 43210')).toHaveAttribute('href', 'tel:+919876543210');
    await page.getByRole('link', { name: 'Archived 1' }).click();
    await expect(details).toContainText('Archived · Replied');
    await page.getByText('Restore to inbox').click();
    await expect(page.getByText('No archived enquiries')).toBeVisible();
    await page.getByRole('link', { name: 'Replied 1' }).click();
    await expect(details).toContainText('Asha Mehta');
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page.getByText('1 unread')).toBeVisible();
    await page.getByText('1 unread').click();
    await expect(details).toContainText('Kabir Shah');
    await page.setViewportSize({ width: 1024, height: 768 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1024);
}

async function checkStudies(page, base) {
    await page.getByRole('link', { name: 'Case studies', exact: true }).click();
    await expect(page.locator('.study-row')).toContainText('Apex Manufacturing');
    await page.getByText('New case study').click();
    await page.getByLabel('Project title').fill('Winter Campaign');
    await page.getByLabel('Category', { exact: true }).selectOption({ label: 'Fashion' });
    await page.getByLabel('Client').fill('Studio test');
    await page.getByLabel('Location').fill('New Delhi');
    await page.getByLabel('Deliverables').fill('Three portraits');
    await page.getByLabel('The brief').fill('A winter fashion campaign.');
    await page.getByLabel('Lighting & creative approach').fill('Soft light against a dark backdrop.');
    const choices = page.locator('.study-picker button');
    await expect(choices).toHaveCount(3);
    await page.locator('.study-upload input[type=file]').setInputFiles('public/images/portfolio/hero.webp');
    await expect(choices).toHaveCount(4);
    await expect(page.getByLabel('Project title')).toHaveValue('Winter Campaign');
    await expect(page.getByLabel('The brief')).toHaveValue('A winter fashion campaign.');
    await choices.nth(1).click();
    await choices.nth(0).click();
    await choices.nth(3).click();
    await page.getByLabel('Move earlier').nth(1).click();
    await page.getByText('Save draft').click();
    await expect(page.getByRole('status')).toHaveText('Draft saved.');
    await page.reload();
    await expect(page.locator('.study-photos .admin-row')).toHaveCount(3);
    await page.getByLabel('Published', { exact: true }).check();
    await page.getByLabel('Open this study').check();
    await page.getByText('Save & publish').click();
    await expect(page.getByRole('status')).toHaveText('Case study published.');
    await page.setViewportSize({ width: 1024, height: 768 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1024);
    await page.setViewportSize({ width: 1440, height: 940 });
    await page.screenshot({ path: test.info().outputPath('study.jpg'), fullPage: true });
    const editor = page.url();
    await page.goto(base);
    await page.locator('.card[data-category="Fashion"]').click();
    await expect(page).toHaveURL(base + '/case-study/winter-campaign');
    await expect(page.locator('h1')).toHaveText('Winter Campaign');
    await expect(page.locator('.apex-hero img')).toHaveAttribute('src', '/images/portfolio/fashion-1.webp');
    await expect(page.locator('figure')).toHaveCount(2);
    await expect(page.locator('figure img').last()).toHaveAttribute('src', /gallery-media.*full.jpg/);
    await page.locator('figure img').last().evaluate(img => img.decode());
    await page.getByText('View Fashion gallery').click();
    await expect(page.getByText('View case study — Winter Campaign', { exact: false })).toBeVisible();
    await page.goto(editor);
    page.once('dialog', dialog => dialog.accept());
    await page.getByText('Delete case study').click();
    await expect(page.getByRole('status')).toContainText('Case study deleted');
    await page.getByRole('link', { name: 'Dashboard' }).click();
}

async function checkWebsite(page, base) {
    const save = async () => {
        const button = page.getByRole('button', { name: 'Save changes' });
        await button.click();
        await expect(page.getByRole('status')).toContainText('Website content saved');
        await expect(button).toBeDisabled();
    };
    await page.getByRole('link', { name: 'Website', exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1024);
    await page.setViewportSize({ width: 1440, height: 940 });
    await page.getByLabel('Homepage heading').fill('Delhi studio');
    await page.getByLabel('Value 1').fill('18 years');
    await page.getByLabel('Image alternative text').fill('Fashion portrait');
    for (const slot of ['desktop', 'mobile']) {
        const field = page.locator('.content-image.' + slot);
        await field.locator('input').setInputFiles('public/images/portfolio/fashion-1.webp');
        await expect(field.locator('img')).toHaveAttribute('src', /^blob:/);
    }
    await save();
    await page.reload();
    await expect(page.getByLabel('Homepage heading')).toHaveValue('Delhi studio');
    await page.screenshot({ path: test.info().outputPath('content.jpg') });
    await page.getByRole('link', { name: 'About & clients' }).click();
    await page.getByLabel('Biography').fill('Working in Delhi.');
    await page.getByLabel('About portrait').setInputFiles('public/images/portfolio/fashion-2.webp');
    await expect(page.locator('.content-image img')).toHaveAttribute('src', /^blob:/);
    await page.getByLabel('Clients & collaborations').fill('Atlas\nVista');
    await save();
    await page.getByRole('link', { name: 'Services', exact: true }).click();
    await page.getByText('Add group').click();
    await page.getByLabel('Group name').last().fill('Travel');
    await page.locator('textarea').last().fill('Location portraits');
    await save();
    await page.getByRole('link', { name: 'Contact & footer' }).click();
    await page.getByLabel('Studio hours').fill('Weekdays');
    await page.getByLabel('Footer description').fill('Our Delhi studio');
    await save();
    await page.goto(base);
    await expect(page.locator('h1')).toHaveText('Delhi studio');
    await expect(page.locator('.stats')).toContainText('18 years');
    const hero = page.locator('.hero img');
    await expect(hero).toHaveAttribute('alt', 'Fashion portrait');
    await hero.evaluate(img => img.decode());
    expect(await hero.evaluate(img => img.currentSrc)).toContain('/site-media/home/desktop/');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => hero.evaluate(img => img.currentSrc)).toContain('/site-media/home/mobile/');
    await hero.evaluate(img => img.decode());
    await page.setViewportSize({ width: 1440, height: 940 });
    await expect(page.locator('footer')).toContainText('Our Delhi studio');
    await page.goto(base + '/about');
    await expect(page.locator('#bio')).toContainText('Working in Delhi.');
    await expect(page.locator('#bio img')).toHaveAttribute('src', /site-media\/about\/portrait/);
    await page.locator('#bio img').evaluate(img => img.decode());
    await expect(page.locator('.collaborations li')).toHaveText(['Atlas', 'Vista']);
    await page.getByRole('link', { name: 'Location portraits' }).click();
    await expect(page.getByLabel('Service', { exact: true })).toHaveValue('Location portraits');
    await expect(page.locator('.studio-info')).toContainText('Weekdays');
}
