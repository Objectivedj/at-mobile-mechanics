import assert from 'node:assert/strict';
import test from 'node:test';
import { pickPlace, updateRating } from '../scripts/update-rating.mjs';

const listing = {
  id: 'ChIJabc',
  displayName: { text: 'AT Mobile Mechanics' },
  rating: 4.76,
  userRatingCount: 21,
  googleMapsUri: 'https://maps.google.com/?cid=3058889011262328322',
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

test('search picks AT Mobile Mechanics by name and CID', async () => {
  const calls = [];
  const written = [];
  const result = await updateRating({
    apiKey: 'test-key',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        places: [
          { id: 'other', displayName: { text: 'Some Other Shop' }, rating: 5, googleMapsUri: 'https://maps.google.com/?cid=1' },
          listing,
        ],
      });
    },
    readFile: () => ({ value: 4.8, count: null }),
    writeFile: (data) => written.push(data),
    warn: () => {},
  });
  assert.equal(result.changed, true);
  assert.equal(result.value, 4.8);
  assert.equal(result.count, 21);
  assert.deepEqual(written, [{ value: 4.8, count: 21 }]);
  assert.equal(calls[0].url, 'https://places.googleapis.com/v1/places:searchText');
  assert.equal(calls[0].init.headers['X-Goog-Api-Key'], 'test-key');
  assert.match(calls[0].init.headers['X-Goog-FieldMask'], /places\.rating/);
  assert.equal(JSON.parse(calls[0].init.body).textQuery, 'AT Mobile Mechanics Manor TX');
});

test('PLACE_ID uses place details and does not write when nothing changed', async () => {
  const calls = [];
  let wrote = false;
  const result = await updateRating({
    apiKey: 'test-key',
    placeId: 'places/ChIJabc',
    fetchImpl: async (url) => {
      calls.push(url);
      return jsonResponse({ rating: 4.8, userRatingCount: 21, googleMapsUri: listing.googleMapsUri });
    },
    readFile: () => ({ value: 4.8, count: 21 }),
    writeFile: () => {
      wrote = true;
    },
    warn: () => {},
  });
  assert.equal(result.changed, false);
  assert.equal(wrote, false);
  assert.equal(calls[0], 'https://places.googleapis.com/v1/places/ChIJabc');
});

test('API errors keep the existing rating and do not throw', async () => {
  const warnings = [];
  let wrote = false;
  const result = await updateRating({
    apiKey: 'test-key',
    fetchImpl: async () => jsonResponse({ error: 'nope' }, 403),
    readFile: () => ({ value: 4.8, count: null }),
    writeFile: () => {
      wrote = true;
    },
    warn: (message) => warnings.push(message),
  });
  assert.equal(result.changed, false);
  assert.equal(wrote, false);
  assert.match(warnings[0], /403/);
});

test('a missing API key skips without writing', async () => {
  let fetched = false;
  const result = await updateRating({
    apiKey: '',
    fetchImpl: async () => {
      fetched = true;
      return jsonResponse({});
    },
    readFile: () => ({ value: 4.8, count: null }),
    writeFile: () => {
      throw new Error('should not write');
    },
    warn: () => {},
  });
  assert.equal(result.skipped, true);
  assert.equal(fetched, false);
});

test('pickPlace ignores a different business', () => {
  assert.equal(
    pickPlace([{ displayName: { text: 'Quick Lube' }, rating: 4.9, googleMapsUri: 'https://maps.google.com/?cid=9' }]),
    null,
  );
});
