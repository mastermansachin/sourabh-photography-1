import { test, expect } from '@playwright/test';

test('desktop visitors can filter, reset, and enter a collection', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Visuals Built for Brands');
    await expect(page.locator('.card')).toHaveCount(9);
    await expect(page.locator('.hero img')).toHaveJSProperty('complete', true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('desktop.jpg') });
    await page.getByRole('link', { name: 'Explore Portfolio' }).click();
    await page.getByRole('button', { name: 'Industrial' }).click();
    const photos = page.locator('.album .photo');
    await expect(photos).toHaveCount(6);
    await photos.nth(2).click();
    await expect(page.getByRole('dialog')).toContainText('03 / 06');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.locator('.card')).toHaveCount(9);
    await page.locator('.card').first().click();
    await expect(page).toHaveURL(/gallery\?category=Business(%20|\+)Portraits/);
    await expect(page.locator('figure')).toHaveCount(10);
});

test('mobile menu, theme preference and booking are usable on narrow screens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.hero img')).toHaveJSProperty('currentSrc', 'http://localhost:8102/images/portfolio/hero-mobile.webp');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('mobile.jpg') });
    await page.setViewportSize({ width: 320, height: 568 });
    const explore = await page.getByRole('link', { name: 'Explore Portfolio' }).boundingBox();
    const bar = await page.getByRole('navigation', { name: 'Quick navigation' }).boundingBox();
    expect(explore.y + explore.height).toBeLessThan(bar.y);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Portfolio', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#categories$/);
    await page.getByRole('button', { name: 'Sports' }).click();
    await expect(page.locator('.album .photo')).toHaveCount(3);
    await expect(page.locator('.album-heading')).toContainText('Sports');
    await page.getByRole('button', { name: 'Use light theme' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Use dark theme' })).toBeVisible();
    for (const width of [320, 375, 430, 768, 1024]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('link', { name: 'Book a Shoot' }).click();
    await expect(page).toHaveURL(/\/contact$/);
});

test('slideshow controls, phone crops and both themes fit the viewport', async ({ page }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const theme of ['dark', 'light']) {
        if (theme === 'light') await page.getByLabel('Use light theme').click();
        for (const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[430,932],[390,844],[375,812],[320,568]]) {
            await page.setViewportSize({width,height});
            await page.locator('.cinema img').evaluate(img=>img.decode());
            expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
            const controls = await page.locator('.cinema-bar').boundingBox();
            if (width<=760) expect(controls.y + controls.height).toBeLessThanOrEqual((await page.locator('.quick').boundingBox()).y);
            await page.screenshot({path:test.info().outputPath(theme+width+'.jpg')});
        }
    }
    await page.getByLabel('Next slide').click();
    await expect(page.locator('.plate-label')).toHaveText('Industrial');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.plate-label')).toHaveText('Business Portraits');
    await page.getByLabel('Go to slide 3').click();
    await expect(page.locator('.plate-label')).toHaveText('Fashion');
    await expect(page.getByLabel('Pause slideshow')).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('autoplay skips broken covers and keeps a decoded image through rapid changes', async ({ page }) => {
    await page.route('**/industrial-1.webp', route => route.abort());
    await page.goto('/');
    const active = page.locator('.cinema picture[aria-hidden=false] img');
    await expect(active).toHaveAttribute('src', /hero.webp$/);
    await expect(page.locator('.pagination button')).toHaveCount(4);
    await expect(page.locator('.plate-label')).toHaveText('Fashion', {timeout:10000});
    await page.getByLabel('Pause slideshow').click();
    await page.getByLabel('Next slide').click();
    await page.getByLabel('Next slide').click();
    await expect(page.locator('.plate-label')).toHaveText('Corporate Events');
    await expect(active).toHaveJSProperty('complete',true);
    await expect(page.locator('.outgoing')).toHaveCount(0);
    await page.screenshot({path:test.info().outputPath('events.jpg')});
    await page.locator('.cinema').dispatchEvent('touchstart',{touches:[{identifier:0,clientX:230,clientY:140}]});
    await page.locator('.cinema').dispatchEvent('touchend',{changedTouches:[{identifier:0,clientX:310,clientY:149}]});
    await expect(page.locator('.plate-label')).toHaveText('Interiors');
});

test('category photos load on demand, recover from errors and reuse previews', async ({page}) => {
    let requests = 0;
    await page.route('**/api/v1/galleries/*/photos?*', route => {
        requests++;
        return requests === 1 ? route.abort() : route.continue();
    });
    await page.goto('/');
    const tabs = page.locator('#categories');
    const industrial = tabs.getByText('Industrial', {exact:true});
    await expect(industrial).toBeVisible();
    expect(requests).toBe(0);
    await industrial.click();
    await page.getByRole('button', {name:'Try again'}).click();
    const photos = page.locator('.album .photo img');
    await expect(photos).toHaveCount(6);
    await photos.evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
    await tabs.evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await expect(page.locator('.album figure').last()).toHaveCSS('opacity','1');
    await page.screenshot({path:test.info().outputPath('industrial-tab.jpg')});
    await tabs.getByText('Business Portraits').click();
    await expect(photos).toHaveCount(10);
    await industrial.click();
    await expect(photos).toHaveCount(6);
    expect(requests).toBe(3);
});
