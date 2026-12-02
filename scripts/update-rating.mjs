import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TEXT_QUERY = 'AT Mobile Mechanics Manor TX';
export const CID_HEX = '2a71676d2d059e02';
export const CID_DEC = '3058889011262328322';
const SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
const RATING_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/rating.json');

export function placeName(place) {
  const display = place?.displayName;
  if (typeof display === 'string') return display;
  return display?.text || '';
}

export function hasListingCid(place) {
  const uri = String(place?.googleMapsUri || '').toLowerCase();
  return uri.includes(CID_HEX) || uri.includes(CID_DEC);
}

export function pickPlace(places) {
  const list = Array.isArray(places) ? places : [];
  const named = list.filter((place) => /at\s+mobile\s+mechanics/i.test(placeName(place)));
  const namedWithCid = named.filter(hasListingCid);
  if (namedWithCid.length > 0) return namedWithCid[0];
  if (named.length === 1) return named[0];
  const cidOnly = list.filter(hasListingCid);
  return cidOnly[0] || null;
}

export function normalizeRating(raw) {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 1 || value > 5) return null;
  return Math.round(value * 10) / 10;
}

export function normalizeCount(raw) {
  if (raw == null || raw === '') return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) return null;
  return value;
}

async function searchPlaces(apiKey, fetchImpl) {
  const response = await fetchImpl(SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.rating,places.userRatingCount,places.googleMapsUri',
    },
    body: JSON.stringify({ textQuery: TEXT_QUERY }),
  });
  if (!response.ok) throw new Error(`Places search failed (${response.status})`);
  const body = await response.json();
  return body.places || [];
}

async function getPlace(apiKey, placeId, fetchImpl) {
  const id = String(placeId).replace(/^places\//, '');
  const response = await fetchImpl(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri',
    },
  });
  if (!response.ok) throw new Error(`Place details failed (${response.status})`);
  return response.json();
}

export async function updateRating({
  apiKey,
  placeId = '',
  fetchImpl = globalThis.fetch,
  readFile,
  writeFile,
  warn = console.warn,
}) {
  try {
    if (!apiKey) {
      warn('GOOGLE_PLACES_API_KEY is not set. Keeping the current rating.');
      return { changed: false, skipped: true };
    }
    const place = placeId
      ? await getPlace(apiKey, placeId, fetchImpl)
      : pickPlace(await searchPlaces(apiKey, fetchImpl));
    if (!place) {
      warn('No Google place matched AT Mobile Mechanics. Keeping the current rating.');
      return { changed: false };
    }
    const value = normalizeRating(place.rating);
    if (value == null) {
      warn('Google did not return a usable rating. Keeping the current rating.');
      return { changed: false };
    }
    const count = normalizeCount(place.userRatingCount);
    const current = readFile() || {};
    const currentCount = current.count ?? null;
    if (current.value === value && currentCount === count) return { changed: false, value, count };
    writeFile({ value, count });
    return { changed: true, value, count };
  } catch (error) {
    warn(`Rating update skipped: ${error instanceof Error ? error.message : 'unknown error'}`);
    return { changed: false };
  }
}

function readRatingFile() {
  return JSON.parse(readFileSync(RATING_PATH, 'utf8'));
}

function writeRatingFile(data) {
  writeFileSync(RATING_PATH, `${JSON.stringify({ value: data.value, count: data.count }, null, 2)}\n`);
}

const isDirect = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirect) {
  await updateRating({
    apiKey: process.env.GOOGLE_PLACES_API_KEY || '',
    placeId: process.env.PLACE_ID || '',
    readFile: readRatingFile,
    writeFile: writeRatingFile,
  });
}
