import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const files = [
  'client/src/pages/PlantBingoNight.tsx',
  'shared/plantBingoEvent.js',
  'server/routes/plantBingo.ts',
];

const banned = [/worm castings/i, /\bmanure\b/i];

test('Plant Bingo copy never uses banned product wording', () => {
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    for (const pattern of banned) {
      assert.doesNotMatch(source, pattern, `${file} must not match ${pattern}`);
    }
  }
  const seo = readFileSync('client/scripts/generate-seo-pages.mjs', 'utf8');
  const start = seo.indexOf('path: "/plant-bingo"');
  const end = seo.indexOf('path: "/free-worm-castings"', start);
  const route = seo.slice(start, end);
  const bodyStart = seo.indexOf("route.path === '/plant-bingo'");
  const bodyEnd = seo.indexOf('return body ?', bodyStart);
  const body = seo.slice(bodyStart, bodyEnd);
  for (const pattern of banned) {
    assert.doesNotMatch(route, pattern, `SEO route must not match ${pattern}`);
    assert.doesNotMatch(body, pattern, `SEO body must not match ${pattern}`);
  }
  assert.match(readFileSync('shared/plantBingoEvent.js', 'utf8'), /high-quality vermicompost/);
  const page = readFileSync('client/src/pages/PlantBingoNight.tsx', 'utf8');
  assert.match(page, /high-quality vermicompost/);
  assert.match(page, /\$3/);
  assert.match(page, /4750 N Central Ave, Suite 100, Phoenix, AZ/);
  assert.match(page, /Spring Soil Garden Class/);
  assert.match(page, /Saturday, February 6, 2027/);
  assert.match(page, /Garden Class #2/);
  assert.match(page, /Saturday, April 24, 2027/);
  assert.match(page, /Fall Planting Garden Class/);
  assert.match(page, /Saturday, September 18, 2027/);
  assert.match(page, /Tentative/);
  assert.match(page, /Garden Live/);
  assert.match(page, /2nd Tuesday of each month, 6:30 PM/);
  assert.doesNotMatch(page, /1236 S 11th Ave/);
  assert.doesNotMatch(page, /gift card/i);
  assert.doesNotMatch(page, /spots remaining|50-guest|50 seats|capped at 50|waitlist/i);
  assert.doesNotMatch(readFileSync('shared/plantBingoEvent.js', 'utf8'), /waitlist|capacity: 50/i);
  assert.doesNotMatch(readFileSync('scripts/generate-plant-bingo-assets.mjs', 'utf8'), /50 seats/);
  assert.doesNotMatch(route, /50 seats|50-guest|maximumAttendeeCapacity/);
  assert.doesNotMatch(body, /50-guest|50 seats/);
});

test('Plant Bingo copy never uses grand opening wording', () => {
  const plantBingoFiles = [
    'client/src/pages/PlantBingoNight.tsx',
    'shared/plantBingoEvent.js',
    'server/routes/plantBingo.ts',
    'client/scripts/generate-seo-pages.mjs',
    'scripts/generate-plant-bingo-assets.mjs',
    'test/plant-bingo-rsvp.test.mjs',
  ];
  for (const file of plantBingoFiles) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /grand opening/i, `${file} must not mention grand opening`);
  }
});
