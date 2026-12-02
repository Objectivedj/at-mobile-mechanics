import assert from 'node:assert/strict';
import test from 'node:test';
import { presentRating } from '../src/lib/rating-display.js';

test('shows one decimal and a review count when the count is known', () => {
  const rating = presentRating({ value: 4.76, count: 21 });
  assert.equal(rating.label, '4.8 on Google');
  assert.equal(rating.countLabel, '(21 reviews)');
  assert.equal(rating.value, 4.8);
});

test('falls back to 4.8 and hides the count when data is missing', () => {
  const rating = presentRating({});
  assert.equal(rating.label, '4.8 on Google');
  assert.equal(rating.countLabel, '');
});
