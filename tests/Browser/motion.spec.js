import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('all cards reveal the correct photo count on hover and keyboard focus', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const cards = page.locator('.card');
    const collections = JSON.parse(readFileSync('config/photos.json', 'utf8'));
    await expect(cards).toHaveCount(collections.length);
    for (const [index, { title, images }] of collections.entries()) {
        const card = cards.nth(index);
        await expect(card.locator('h3')).toHaveText(title);
        const label = card.locator('.explore');
        await expect(label).toHaveText('Explore ' + images.length + (images.length === 1 ? ' Photo' : ' Photos'));
        await card.hover();
        await expect(label).toHaveCSS('opacity', '1');
        await expect(card.locator('small')).toHaveCSS('opacity', '0');
        expect(await card.evaluate(el => getComputedStyle(el, '::after').border)).toBe('1px solid rgb(200, 169, 126)');
        expect(await card.evaluate(el => getComputedStyle(el, '::after').opacity)).toBe('1');
        await expect(card.locator('img')).toHaveCSS('transform', 'matrix(1.04, 0, 0, 1.04, 0, 0)');
    }
    const fashion = page.locator('.card[data-category="Fashion"]');
    await expect(fashion.locator('.explore')).toHaveCSS('opacity', '0');
    await expect(fashion.locator('img')).toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
    await cards.nth(1).focus();
    await page.keyboard.press('Tab');
    await expect(fashion).toBeFocused();
    await expect(fashion.locator('.explore')).toHaveCSS('opacity', '1');
    await expect(fashion.locator('.explore')).toHaveCSS('transition-duration', '0.25s');
    await expect(fashion.locator('img')).toHaveCSS('transition-duration', '0.45s');
    await fashion.screenshot({ path: test.info().outputPath('fashion.jpg') });
    await page.keyboard.press('Enter');
    await expect(page.locator('h1')).toHaveText('Fashion');
    await expect(page.locator('figure')).toHaveCount(3);
});

test('sections reveal once and filters slide without delaying selection', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
        window.starts = [];
        document.addEventListener('animationstart', event => {
            window.starts.push([event.animationName, event.target.querySelector('h3')?.textContent]);
        });
    });
    await page.goto('/');
    const header = page.locator('header');
    await expect(header).toHaveCSS('backdrop-filter', 'blur(0px)');
    await page.evaluate(() => window.scrollTo({ top: 41, behavior: 'instant' }));
    await expect(header).toHaveCSS('backdrop-filter', 'blur(14px)');
    const grid = page.locator('#portfolio .grid');
    await grid.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    const cards = grid.locator('.card');
    await expect(cards.first()).toHaveCSS('animation-duration', '0.5s');
    await expect(cards.nth(1)).toHaveCSS('animation-delay', '0.06s');
    await expect(cards.first()).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(header).toHaveCSS('backdrop-filter', 'blur(0px)');
    await grid.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    await expect(cards.first()).toHaveCSS('opacity', '1');
    const firstReveals = await page.evaluate(() => window.starts.filter(
        ([name, title]) => name === 'portfolio-reveal' && title === 'Business Portraits'
    ));
    expect(firstReveals).toHaveLength(1);
    const fashion = page.getByRole('button', { name: 'Fashion' });
    await fashion.click();
    await expect(cards).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => window.starts.some(([name]) => name === 'slide-filter'))).toBe(true);
    await expect(page.locator('.card[data-category="Fashion"]')).toBeVisible();
    await cards.first().click();
    await expect(page.locator('h1')).toHaveText('Fashion');
    await expect.poll(() => page.evaluate(() => window.starts.filter(([name]) => name === 'page-enter').length)).toBe(2);
    await page.getByRole('navigation', { name: 'Photography categories' }).getByText('Kids').click();
    await expect(page.locator('h1')).toHaveText('Kids');
    await expect.poll(() => page.evaluate(() => window.starts.filter(([name]) => name === 'slide-filter').length)).toBe(2);
});

test('the palette crossfades, and reduced motion immediately disables movement', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#top')).toHaveCSS('background-color', 'rgb(11, 11, 13)');
    await page.getByLabel('Use light theme').click();
    await expect(page.locator('#top')).toHaveCSS('background-color', 'rgb(249, 248, 246)');
    expect(await page.locator('#top').evaluate(el => getComputedStyle(el).transitionDuration.split(', ')[0])).toBe('0.3s');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('#top')).toHaveCSS('transition-duration', '0s');
    await expect(page.locator('main')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.reveal-pending')).toHaveCount(0);
    await page.getByRole('button', { name: 'Fashion' }).click();
    const card = page.locator('.card[data-category="Fashion"]');
    await card.hover();
    await expect(card).toHaveCSS('opacity', '1');
    await expect(card.locator('img')).toHaveCSS('transform', 'none');
    await expect(page.locator('.sliding')).toHaveCount(0);
    await card.click();
    await page.locator('figure').first().hover();
    await expect(page.locator('figure img').first()).toHaveCSS('transform', 'none');
    await expect(page.locator('.caption').first()).toHaveCSS('transition-duration', '0s');
});

test.describe('phone motion', () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

    test('switched filters settle on the last choice and the Fashion card opens by touch', async ({ page }) => {
        await page.goto('/');
        await page.locator('#categories').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
        await page.getByRole('button', { name: 'Business Portraits' }).tap();
        await page.getByRole('button', { name: 'Corporate Events' }).tap();
        await page.getByRole('button', { name: 'Fashion' }).tap();
        await expect(page.locator('#categories [aria-pressed=true]')).toHaveText('Fashion');
        await expect(page.locator('.sliding')).toHaveCount(0);
        const fashion = page.locator('.card[data-category="Fashion"]');
        await expect(fashion).toHaveCSS('opacity', '1');
        await expect(fashion).toBeInViewport();
        await expect(fashion.locator('.explore')).toHaveText('Explore 3 Photos');
        await expect(fashion.locator('.explore')).toHaveCSS('opacity', '1');
        await fashion.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await fashion.locator('img').evaluate(img => img.decode());
        await page.screenshot({ path: test.info().outputPath('fashion-mobile.jpg') });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
        await fashion.tap();
        await expect(page.locator('h1')).toHaveText('Fashion');
        await page.getByRole('navigation', { name: 'Quick navigation' }).getByText('Portfolio').tap();
        await expect(page.locator('#portfolio h2')).toBeInViewport();
    });
});
