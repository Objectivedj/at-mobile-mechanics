import assert from 'node:assert/strict';
import test from 'node:test';
import site from '../src/data/site.json' with { type: 'json' };
import { validateAll, validateStep } from '../src/lib/validate.js';

const today = new Date(2026, 11, 2);

function ctx() {
  return {
    today,
    contactMethods: site.contactMethods,
    drivableOptions: site.drivableOptions,
    timeWindows: site.timeWindows,
  };
}

function valid(overrides = {}) {
  return {
    name: 'Ada Lopez',
    phone: '(512) 555-0100',
    email: 'customer@example.com',
    contact: 'Phone call',
    year: '2016',
    make: 'Toyota',
    model: 'Camry',
    mileage: '90,000',
    vin: '1HGCM82633A004352',
    services: ['Oil change'],
    problem: 'The car pulls to the right when braking.',
    address: 'Driveway in Manor, TX',
    drivable: 'Yes',
    date: '2026-12-03',
    time: 'Morning (about 8am to 12pm)',
    ...overrides,
  };
}

test('a complete request passes', () => {
  const result = validateAll(valid(), ctx());
  assert.equal(result.ok, true);
});

test('step one asks for contact details before the vehicle', () => {
  const result = validateStep(0, valid({ name: '', phone: '12', email: 'nope', contact: '' }), ctx());
  assert.equal(result.ok, false);
  assert.equal(result.firstKey, 'name');
  assert.equal('year' in result.errors, false);
});

test('phone, email, year, vin, date, and services are checked', () => {
  const result = validateAll(
    valid({
      phone: '512-360',
      email: 'ada@',
      year: '1970',
      vin: 'BAD',
      services: [],
      date: '2026-12-01',
      mileage: 'lots',
    }),
    ctx(),
  );
  assert.equal(result.errors.phone.includes('10-digit'), true);
  assert.equal(result.errors.email.includes('complete'), true);
  assert.equal(result.errors.year.includes('1980'), true);
  assert.ok(result.errors.vin);
  assert.ok(result.errors.services);
  assert.equal(result.errors.date.includes('today'), true);
  assert.ok(result.errors.mileage);
});

test('optional mileage and vin may be blank, and today is a valid date', () => {
  const result = validateAll(valid({ mileage: '', vin: ' ', date: '2026-12-02' }), ctx());
  assert.equal(result.ok, true);
});

test('a leading 1 is a valid US phone', () => {
  const result = validateAll(valid({ phone: '1-512-360-7874' }), ctx());
  assert.equal(result.ok, true);
});
