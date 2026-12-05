import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import site from '../src/data/site.json' with { type: 'json' };

const shots = '/tmp/at-mobile-shots';
mkdirSync(shots, { recursive: true });
const base = 'http://127.0.0.1:4173/at-mobile-mechanics/';
const hits = [];

const preview = spawn('npm', ['run', 'preview'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
preview.stdout.on('data', () => {});
preview.stderr.on('data', () => {});

try {
  await waitFor(base);
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--host-resolver-rules=MAP formsubmit.co 127.0.0.1',
    ],
  });
  const page = await browser.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.route('**/*formsubmit.co/**', async (route) => {
    const request = route.request();
    hits.push({
      url: request.url(),
      method: request.method(),
      headers: request.headers(),
      postData: request.postData(),
    });
    await route.abort();
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base, { waitUntil: 'networkidle' });
  await assertNoOverflow(page, 'desktop');
  if (!(await page.getByRole('link', { name: 'Services', exact: true }).isVisible())) {
    throw new Error('Desktop navigation links are hidden');
  }
  await page.screenshot({ path: path.join(shots, 'desktop-hero.png') });
  await page.screenshot({ path: path.join(shots, 'desktop-full.png'), fullPage: true });
  await page.locator('#services').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, 'desktop-services.png') });
  await page.locator('#request').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, 'desktop-form.png') });

  const desktopSticky = await page.locator('.sticky-call').isVisible();
  if (desktopSticky) throw new Error('Sticky call should be mobile-only');

  for (const width of [360, 375, 390]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto(base, { waitUntil: 'networkidle' });
    await assertNoOverflow(page, `width ${width}`);
    const headerHeight = await page.locator('.site-header').evaluate((el) => el.getBoundingClientRect().height);
    if (headerHeight > 88) throw new Error(`Header is ${headerHeight}px at ${width}px`);
    const menu = await page.locator('.menu-toggle').isVisible();
    if (!menu) throw new Error(`Menu button missing at ${width}px`);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(base, { waitUntil: 'networkidle' });
  if (!(await page.locator('.sticky-call').isVisible())) throw new Error('Sticky call missing at 375px');
  await page.screenshot({ path: path.join(shots, 'mobile-hero.png') });
  await page.screenshot({ path: path.join(shots, 'mobile-full.png'), fullPage: true });
  await page.locator('#services').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, 'mobile-services.png') });

  await page.keyboard.press('Tab');
  const skipFocused = await page.evaluate(() => document.activeElement?.classList.contains('skip-link'));
  if (!skipFocused) throw new Error('Skip link was not focused from Tab');

  await page.locator('#request').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(shots, 'mobile-form.png') });
  await page.locator('[data-request-form] [data-next]').click();
  await page.locator('[data-alert]').waitFor({ state: 'visible' });
  const alertText = await page.locator('[data-alert]').innerText();
  if (!alertText.toLowerCase().includes('name')) throw new Error(`Unexpected alert: ${alertText}`);
  await page.screenshot({ path: path.join(shots, 'mobile-validation.png') });

  await fillForm(page);
  const before = hits.length;
  await Promise.all([
    page.waitForRequest((request) => request.url().includes('formsubmit.co')),
    page.locator('[data-request-form] [data-submit]').click(),
  ]);
  if (hits.length !== before + 1) throw new Error(`Expected one intercepted post, saw ${hits.length - before}`);
  assertPayload(hits.at(-1));
  await page.waitForURL(/chrome-error/, { timeout: 8000 }).catch(() => {});

  await page.goto(`${base}thanks/`, { waitUntil: 'domcontentloaded' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: path.join(shots, 'desktop-thanks.png') });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: path.join(shots, 'mobile-thanks.png') });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(base, { waitUntil: 'networkidle' });
  await fillForm(page);
  await page.locator('input[name="_honey"]').fill('http://spam.example');
  const honeypotBefore = hits.length;
  await page.locator('[data-request-form] [data-submit]').click();
  await page.locator('[data-local-success]').waitFor({ state: 'visible' });
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (hits.length !== honeypotBefore) throw new Error('Honeypot submission reached FormSubmit');

  await browser.close();
  console.log(`E2E ok. Screenshots in ${shots}`);
} finally {
  try {
    process.kill(-preview.pid, 'SIGTERM');
  } catch {
    preview.kill('SIGTERM');
  }
}

function assertPayload(hit) {
  if (hit.method !== 'POST') throw new Error(`Expected POST, got ${hit.method}`);
  if (hit.url !== `https://formsubmit.co/${site.form.recipient}`) throw new Error(`Unexpected URL ${hit.url}`);
  if (!hit.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
    throw new Error(`Unexpected content type ${hit.headers['content-type']}`);
  }
  const params = new URLSearchParams(hit.postData || '');
  const services = params.getAll('Services');
  const must = [
    ['Name', 'Test Customer'],
    ['Phone', '(512) 555-0199'],
    ['email', 'customer@example.com'],
    ['_replyto', 'customer@example.com'],
    ['Preferred contact', 'Phone call'],
    ['Vehicle year', '2016'],
    ['Vehicle make', 'Toyota'],
    ['Vehicle model', 'Camry'],
    ['Problem', 'The car pulls to the right and the oil is overdue.'],
    ['Service address', 'Driveway in Manor TX'],
    ['Drivable', 'Yes'],
    ['_template', 'table'],
    ['_next', new URL('thanks/', site.siteUrl).href],
  ];
  for (const [key, value] of must) {
    if (params.get(key) !== value) throw new Error(`${key} was ${params.get(key)}`);
  }
  if (!services.includes('AC') || !services.includes('Brakes')) {
    throw new Error(`Services were ${services.join(', ')}`);
  }
  if (params.get('_honey')) throw new Error('Honeypot was not empty');
  if (params.has('_captcha')) throw new Error('Captcha was disabled');
  if (!(params.get('_autoresponse') || '').includes('(512) 360-7874')) throw new Error('Missing autoresponse');
  if ((hit.postData || '').includes('atmobilemechanics259')) throw new Error('Public inbox was in the payload');
  if (!(params.get('_subject') || '').includes('Test Customer')) throw new Error('Subject missing customer name');
  if (params.get('Mileage') !== '90000') throw new Error(`Mileage was ${params.get('Mileage')}`);
  if (params.get('VIN') !== '1HGCM82633A004352') throw new Error(`VIN was ${params.get('VIN')}`);
  if (params.get('Time window') !== 'Morning (about 8am to 12pm)') {
    throw new Error(`Time window was ${params.get('Time window')}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.get('Preferred date') || '')) {
    throw new Error(`Date was ${params.get('Preferred date')}`);
  }
}

async function fillForm(page) {
  await page.locator('#f-name').fill('Test Customer');
  await page.locator('#f-phone').fill('(512) 555-0199');
  await page.locator('#f-email').fill('customer@example.com');
  await page.locator('input[name="Preferred contact"][value="Phone call"]').check();
  await page.locator('[data-request-form] [data-next]').click();
  await page.locator('#f-year').fill('2016');
  await page.locator('#f-make').fill('Toyota');
  await page.locator('#f-model').fill('Camry');
  await page.locator('#f-mileage').fill('90000');
  await page.locator('#f-vin').fill('1HGCM82633A004352');
  await page.locator('[data-request-form] [data-next]').click();
  await page.locator('input[name="Services"][value="AC"]').check();
  await page.locator('input[name="Services"][value="Brakes"]').check();
  await page.locator('#f-problem').fill('The car pulls to the right and the oil is overdue.');
  await page.locator('[data-request-form] [data-next]').click();
  await page.locator('#f-address').fill('Driveway in Manor TX');
  await page.locator('input[name="Drivable"][value="Yes"]').check();
  const tomorrow = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  });
  await page.locator('#f-date').fill(tomorrow);
  await page.locator('#f-time').selectOption({ index: 2 });
}

async function assertNoOverflow(page, label) {
  const box = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  if (box.scroll > box.client + 1) {
    throw new Error(`${label} overflow ${box.scroll} > ${box.client}`);
  }
}

async function waitFor(url) {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    if (preview.exitCode != null) throw new Error('Preview server exited');
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Preview server did not start');
}
