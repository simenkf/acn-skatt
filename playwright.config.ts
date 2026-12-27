import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  reporter: 'list',
  timeout: 30000,
  use: {
    browserName: process.env.ACN_BROWSER === 'webkit' ? 'webkit' : 'chromium',
    locale: 'nb-NO',
    timezoneId: 'Europe/Oslo',
    launchOptions: {
      executablePath:
        process.env.ACN_BROWSER === 'webkit' ? undefined : process.env.ACN_CHROMIUM || undefined,
    },
  },
})
