import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import site from '../src/data/site.json' with { type: 'json' };
import { unexpectedEmailUses } from '../src/lib/email-uses.js';

const root = path.resolve('dist');
const textExt = new Set(['.html', '.js', '.css', '.svg', '.txt', '.xml', '.json']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (textExt.has(path.extname(name))) out.push(full);
  }
  return out;
}

function decode(value) {
  return value
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function inputTag(html, name) {
  return html.match(new RegExp(`<input\\b[^>]*name="${name}"[^>]*>`, 'i'))?.[0] ?? null;
}

function inputValue(html, name) {
  const tag = inputTag(html, name);
  assert.ok(tag, `missing input ${name}`);
  return decode(tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '');
}

test('the built site is present', () => {
  assert.equal(existsSync(path.join(root, 'index.html')), true, 'Run npm run build before npm run test:built.');
});

test('homepage markup, form endpoint, and structured data', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const action = decode(html.match(/<form[^>]*\baction="([^"]+)"/i)?.[1] ?? '');
  assert.equal(action, `https://formsubmit.co/${site.form.recipient}`);
  assert.equal(html.includes('method="POST"') || html.includes("method='POST'"), true);
  assert.equal(inputValue(html, '_template'), 'table');
  assert.equal(inputValue(html, '_subject'), site.form.subject);
  assert.equal(inputValue(html, '_autoresponse'), site.form.autoresponse);
  assert.equal(inputValue(html, '_replyto'), '');
  assert.equal(inputValue(html, '_next'), new URL('thanks/', site.siteUrl).href);
  assert.ok(inputTag(html, '_honey'));
  assert.equal(html.includes('name="_captcha"'), false);
  assert.equal(html.includes('name="_cc"'), false);
  assert.equal(html.includes('formsubmit.co/ajax'), false);
  assert.match(html, /AT Mobile Mechanics \| Mobile auto repair/);
  assert.match(html, /name="description"/);
  assert.match(html, new RegExp(`rel="canonical" href="${site.siteUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.match(html, /property="og:image"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /favicon\.svg/);
  assert.match(html, /4\.8 on Google/);
  assert.match(html, /11zgmmfk4p/);
  assert.equal(html.includes('about 19'), false);
  assert.equal(html.includes('Rated highly on Google'), false);
  assert.match(html, /Austin, Manor &(?:amp;)? surrounding areas/);
  assert.equal(/Manor, Austin/.test(html), false);
  assert.match(html, /href="https:\/\/www\.facebook\.com\/"/);
  assert.match(html, /Skip the tow<br>for most jobs/);
  assert.match(html, /Most repairs done on site/);
  assert.match(html, /Trouble submitting\? Call <a href="tel:\+15123607874">\(512\) 360-7874<\/a>/);
  assert.match(html, /rel="preload"/);
  assert.match(html, /as="font"/);
  assert.match(html, /font-display:\s*optional/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /role="region"/);
  assert.match(html, /aria-label="Customer reviews"/);
  assert.match(html, /aria-controls="site-nav-panel"/);
  assert.match(html, /Placeholder\. Not a real review\./);
  assert.match(html, /Other \/ not sure/);
  for (const name of ['AC', 'Diesel', 'Gas', 'Boat', 'Brakes', 'Performance Tuning', 'Aftermarket Installation', 'Diagnostics', 'Trailer', 'Rebuilds', 'Suspension', 'Electrical']) {
    assert.match(html, new RegExp(`>${name}<`));
  }
  assert.equal(html.includes('Oil change'), false);
  assert.ok((html.match(/tel:\+15123607874/g) || []).length >= 4);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const ld = JSON.parse(blocks[0][1]);
  assert.equal(JSON.stringify(ld).includes('aggregateRating'), false);
  assert.equal(JSON.stringify(ld).includes('streetAddress'), false);
  assert.equal(JSON.stringify(ld).includes('"geo"'), false);
  assert.equal(JSON.stringify(ld).includes('4.8'), false);
  assert.deepEqual(ld.sameAs, [site.rating.mapsUrl]);
  assert.equal(JSON.stringify(ld).includes('aggregateRating'), false);
  assert.deepEqual(
    ld.areaServed.map((place) => place.name),
    ['Austin', 'Manor'],
  );
  for (const offer of ld.hasOfferCatalog.itemListElement) {
    assert.equal(Object.hasOwn(offer.itemOffered, 'description'), false);
    assert.ok(offer.itemOffered.name);
  }

  const urls = [...html.matchAll(/https:\/\/formsubmit\.co\/[^"'\s<]+/g)].map((match) => decode(match[0]));
  assert.ok(urls.length >= 1);
  for (const url of urls) assert.equal(url, `https://formsubmit.co/${site.form.recipient}`);
});

test('the public contact email is never a form endpoint unless it is the configured recipient', () => {
  const issues = [];
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8');
    for (const issue of unexpectedEmailUses(text, site.email, { recipient: site.form.recipient })) {
      issues.push(`${path.relative(root, file)}: ${issue}`);
    }
    if (site.form.recipient !== site.email) {
      assert.equal(text.includes(`formsubmit.co/${site.email}`), false, file);
    }
  }
  assert.deepEqual(issues, []);
});

test('the thank-you page is the success state and does not submit the form', () => {
  const html = readFileSync(path.join(root, 'thanks', 'index.html'), 'utf8');
  assert.match(html, /Request sent/);
  assert.match(html, /noindex/);
  assert.match(html, /tel:\+15123607874/);
  assert.equal(html.includes('formsubmit.co'), false);
});
