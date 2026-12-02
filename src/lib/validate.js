const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIN = /^[A-HJ-NPR-Z0-9]{17}$/i;

export const FIELD_ORDER = [
  'name',
  'phone',
  'email',
  'contact',
  'year',
  'make',
  'model',
  'mileage',
  'vin',
  'services',
  'problem',
  'address',
  'drivable',
  'date',
  'time',
];

export const STEP_OF = {
  name: 0,
  phone: 0,
  email: 0,
  contact: 0,
  year: 1,
  make: 1,
  model: 1,
  mileage: 1,
  vin: 1,
  services: 2,
  problem: 2,
  address: 3,
  drivable: 3,
  date: 3,
  time: 3,
};

export function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'));
}

function trim(value) {
  return String(value ?? '').trim();
}

export function validateAll(values, ctx) {
  const errors = {};
  const fail = (key, message) => {
    if (!errors[key]) errors[key] = message;
  };

  if (trim(values.name).length < 2) fail('name', 'Add your name so we know who to ask for.');
  else if (trim(values.name).length > 80) fail('name', 'That name is too long.');

  if (!trim(values.phone)) fail('phone', 'Add a phone number so we can reach you.');
  else if (!isValidPhone(values.phone)) fail('phone', 'Use a 10-digit phone number, with the area code.');

  if (!trim(values.email)) fail('email', 'Add an email so we can send a confirmation.');
  else if (!EMAIL.test(trim(values.email)) || trim(values.email).length > 120) {
    fail('email', 'That email doesn’t look complete.');
  }

  if (!ctx.contactMethods.includes(values.contact)) fail('contact', 'Choose phone, text, or email.');

  const year = Number(trim(values.year));
  const maxYear = ctx.today.getFullYear() + 1;
  if (!trim(values.year)) fail('year', 'Add the vehicle year.');
  else if (!Number.isInteger(year) || String(year) !== trim(values.year) || year < 1980 || year > maxYear) {
    fail('year', `Use a four-digit year from 1980 to ${maxYear}.`);
  }

  if (trim(values.make).length < 2) fail('make', 'Add the make, such as Toyota or Ford.');
  else if (trim(values.make).length > 40) fail('make', 'That make is too long.');

  if (trim(values.model).length < 1) fail('model', 'Add the model.');
  else if (trim(values.model).length > 40) fail('model', 'That model is too long.');

  const mileage = trim(values.mileage);
  if (mileage) {
    const numeric = Number(mileage.replace(/,/g, ''));
    if (!/^\d[\d,]*$/.test(mileage) || !Number.isFinite(numeric) || numeric < 0 || numeric > 2000000) {
      fail('mileage', 'Mileage should be a number, or leave it blank.');
    }
  }

  const vin = trim(values.vin);
  if (vin && !VIN.test(vin)) fail('vin', 'A VIN is 17 letters and numbers, or leave it blank.');

  const services = Array.isArray(values.services) ? values.services.map((item) => trim(item)).filter(Boolean) : [];
  if (services.length === 0) fail('services', 'Pick at least one service, or choose Not sure / diagnose.');

  if (trim(values.problem).length < 12) {
    fail('problem', 'Tell us a bit more about what the vehicle is doing.');
  } else if (trim(values.problem).length > 2000) {
    fail('problem', 'Please shorten that description to under 2,000 characters.');
  }

  if (trim(values.address).length < 6) fail('address', 'Where should we come? Add an address or a landmark.');
  else if (trim(values.address).length > 300) fail('address', 'Shorten the location a little.');

  if (!ctx.drivableOptions.includes(values.drivable)) fail('drivable', 'Let us know if the vehicle drives.');

  const date = trim(values.date);
  const today = localDateString(ctx.today);
  const latest = new Date(ctx.today.getTime());
  latest.setDate(latest.getDate() + 365);
  const latestText = localDateString(latest);
  if (!date) fail('date', 'Pick a preferred date.');
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('date', 'That date doesn’t look right.');
  else if (date < today) fail('date', 'Pick today or a later date.');
  else if (date > latestText) fail('date', 'Pick a date within the next year.');

  if (!ctx.timeWindows.includes(values.time)) fail('time', 'Choose a time window.');

  const firstKey = FIELD_ORDER.find((key) => errors[key]) ?? null;
  return {
    ok: firstKey === null,
    errors,
    firstKey,
    firstStep: firstKey === null ? 0 : STEP_OF[firstKey],
  };
}

export function stepErrors(errors, step) {
  const out = {};
  for (const key of FIELD_ORDER) {
    if (errors[key] && STEP_OF[key] === step) out[key] = errors[key];
  }
  return out;
}

export function validateStep(step, values, ctx) {
  const all = validateAll(values, ctx);
  const errors = stepErrors(all.errors, step);
  const firstKey = FIELD_ORDER.find((key) => errors[key]) ?? null;
  return { ok: firstKey === null, errors, firstKey };
}
