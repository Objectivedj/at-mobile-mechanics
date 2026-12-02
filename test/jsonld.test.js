import assert from 'node:assert/strict';
import test from 'node:test';
import site from '../src/data/site.json' with { type: 'json' };
import { buildJsonLd } from '../src/lib/jsonld.js';

function keys(value, found = new Set()) {
  if (Array.isArray(value)) {
    value.forEach((item) => keys(item, found));
    return found;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      found.add(key);
      keys(child, found);
    }
  }
  return found;
}

test('structured data keeps contact facts and omits rating, reviews, street, and social links', () => {
  const ld = buildJsonLd(site);
  const json = JSON.stringify(ld);
  const names = keys(ld);
  assert.equal(ld['@type'].includes('AutoRepair'), true);
  assert.equal(ld['@type'].includes('LocalBusiness'), true);
  assert.equal(ld.name, 'AT Mobile Mechanics');
  assert.equal(ld.email, site.email);
  assert.equal(ld.telephone, '+15123607874');
  assert.equal(ld.address.addressLocality, 'Manor');
  assert.equal(ld.address.addressRegion, 'TX');
  assert.equal(ld.address.addressCountry, 'US');
  for (const banned of ['aggregateRating', 'review', 'reviewRating', 'streetAddress', 'postalCode', 'sameAs', 'geo']) {
    assert.equal(names.has(banned), false, banned);
    assert.equal(json.includes(banned), false, banned);
  }
  assert.equal(json.includes('4.8'), false);
  assert.equal(json.includes('aggregateRating'), false);
  assert.equal(json.includes('facebook'), false);
  assert.equal(json.includes(site.rating.mapsUrl), false);
  assert.deepEqual(
    ld.areaServed.map((place) => place.name),
    ['Austin', 'Manor'],
  );
  assert.ok(ld.areaServed.every((place) => place.containedInPlace.name === 'Texas'));
  assert.equal(ld.hasOfferCatalog.itemListElement.length, site.services.length);
  for (const offer of ld.hasOfferCatalog.itemListElement) {
    assert.equal(Object.hasOwn(offer.itemOffered, 'description'), false);
  }
});
