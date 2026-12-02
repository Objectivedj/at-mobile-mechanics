import { chromium } from 'playwright';
import path from 'node:path';

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ deviceScaleFactor: 1 });

await page.setViewportSize({ width: 1200, height: 630 });
await page.goto(pathToFile('scripts/og.html'));
await page.screenshot({
  path: 'public/og.png',
  clip: { x: 0, y: 0, width: 1200, height: 630 },
});

await page.setViewportSize({ width: 180, height: 180 });
await page.goto(pathToFile('scripts/icon.html'));
await page.screenshot({
  path: 'public/apple-touch-icon.png',
  clip: { x: 0, y: 0, width: 180, height: 180 },
});

await browser.close();

function pathToFile(relative) {
  return `file://${path.resolve(relative)}`;
}
