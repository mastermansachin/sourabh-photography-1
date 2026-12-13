import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: 'tests/Browser',
    use: { baseURL: 'http://localhost:8102', channel: 'chrome' },
});
