import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const files = [
  'client/src/pages/PlantBingoNight.tsx',
  'shared/plantBingoEvent.js',
  'shared/sswEventCatalog.js',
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
  const catalog = readFileSync('shared/sswEventCatalog.js', 'utf8');
  const page = readFileSync('client/src/pages/PlantBingoNight.tsx', 'utf8');
  assert.match(page, /high-quality vermicompost/);
  assert.match(page, /semi-hydroponic/);
  assert.match(page, /by Soil Seed/);
  assert.match(page, /plant-bingo-flyer-lifestyle/);
  assert.match(page, /plant-bingo-qr\.png/);
  assert.match(page, /Select \/ Add to RSVP/);
  assert.match(page, /\$3/);
  assert.match(page, /4750 N Central Ave, Suite 100, Phoenix, AZ/);
  assert.match(catalog, /Spring Soil Garden Class/);
  assert.match(catalog, /Saturday, February 6, 2027/);
  assert.match(catalog, /Garden Class #2/);
  assert.match(catalog, /Saturday, April 24, 2027/);
  assert.match(catalog, /Fall Planting Garden Class/);
  assert.match(catalog, /Saturday, September 18, 2027/);
  assert.match(catalog, /tentative: true/);
  assert.match(catalog, /Garden Live/);
  assert.match(catalog, /2nd Tuesday of each month, 6:30 PM/);
  assert.match(catalog, /spring-soil-garden-class-2027-02-06/);
  assert.match(catalog, /garden-class-2-2027-04-24/);
  assert.match(catalog, /fall-planting-garden-class-2027-09-18/);
  assert.match(catalog, /garden-live-2027/);
  assert.match(catalog, /high-quality vermicompost/);
  assert.match(catalog, /semi-hydroponic/);
  assert.doesNotMatch(catalog, /TBD|lorem ipsum/i);
  assert.doesNotMatch(page, /1236 S 11th Ave/);
  assert.doesNotMatch(page, /gift card/i);
  assert.doesNotMatch(page, /spots remaining|50-guest|50 seats|capped at 50|waitlist/i);
  assert.doesNotMatch(readFileSync('shared/plantBingoEvent.js', 'utf8'), /waitlist|capacity: 50/i);
  assert.doesNotMatch(catalog, /waitlist|capacity: 50/i);
  assert.doesNotMatch(readFileSync('scripts/generate-plant-bingo-assets.mjs', 'utf8'), /50 seats/);
  assert.doesNotMatch(route, /50 seats|50-guest|maximumAttendeeCapacity/);
  assert.doesNotMatch(body, /50-guest|50 seats/);
});

test('Plant Bingo copy never uses grand opening wording', () => {
  const plantBingoFiles = [
    'client/src/pages/PlantBingoNight.tsx',
    'shared/plantBingoEvent.js',
    'shared/sswEventCatalog.js',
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
