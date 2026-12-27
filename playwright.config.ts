import { defineConfig } from '@playwright/test';

/**
 * Pictures of the web screens, compared with the ones in visual/screens. The first set was taken from the original code.
 * API answers are made up and the clock stands still, so a difference always comes from the code.
 *   npm run visual            compare
 *   npm run visual:update     accept the new look, only after someone approved it
 */
const port = Number(process.env.VISUAL_PORT ?? 39610);
export default defineConfig({
  testDir: 'visual',
  snapshotPathTemplate: '{testDir}/screens/{arg}{ext}',
  outputDir: 'node_modules/.visual-results',
  reporter: 'line',
  fullyParallel: true,
  workers: 6,
  // Chrome sometimes smooths the edges of a few letters differently. That passes on a second try; a real change fails every time.
  retries: 3,
  timeout: 30_000,
  expect: { toHaveScreenshot: { maxDiffPixels: 0, threshold: 0.02, animations: 'disabled', caret: 'hide', scale: 'css' } },
  use: { baseURL: `http://localhost:${port}`, channel: 'chrome', serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'Africa/Cairo', launchOptions: { args: ['--disable-gpu', '--force-color-profile=srgb', '--disable-partial-raster', '--disable-skia-runtime-opts'] } } as any,
  webServer: process.env.VISUAL_PORT ? undefined : { command: `npx vite --port ${port} --strictPort`, port, reuseExistingServer: false },
});
