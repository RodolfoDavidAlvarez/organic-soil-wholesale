import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const files = [
  'client/src/pages/PlantBingoNight.tsx',
  'shared/plantBingoEvent.js',
  'shared/sswEventCatalog.js',
  'server/routes/plantBingo.ts',
];

const banned = [/worm castings/i, /\bmanure\b/i];
const prizeCopyBanned = [/worm castings/i, /\bmanure\b/i, /\bpure\b/i, /\b100%\b/, /50-person/i, /grand opening/i];

function pngSize(filePath) {
  const bytes = readFileSync(filePath);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegSize(filePath) {
  const bytes = readFileSync(filePath);
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    const size = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + size;
  }
  throw new Error(`Could not read JPEG size for ${filePath}`);
}

function webpSize(filePath) {
  const bytes = readFileSync(filePath);
  const chunk = bytes.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8X') {
    return {
      width: 1 + bytes.readUIntLE(24, 3),
      height: 1 + bytes.readUIntLE(27, 3),
    };
  }
  if (chunk === 'VP8 ') {
    return {
      width: bytes.readUInt16LE(26) & 0x3fff,
      height: bytes.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  throw new Error(`Unsupported WebP chunk in ${filePath}`);
}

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
  assert.match(page, /plant-bingo-flyer-ig/);
  assert.match(page, /plant-bingo-flyer-print/);
  assert.match(page, /plant-bingo-flyer-fb/);
  assert.match(page, /plant-bingo-qr\.png/);
  assert.match(page, /Golden Pothos|PLANT_BINGO_PRIZE_PLANTS/);
  assert.match(page, /loading="lazy"/);
  assert.match(page, /Featured Plant Prizes/);
  assert.match(page, /MAIN PRIZE/);
  assert.match(page, /Variegated Monstera/);
  assert.doesNotMatch(page, /lg:row-span-2/);
  assert.match(page, /lg:grid-cols-2/);
  assert.match(page, /semi-hydroponic glass vessel/);
  assert.match(page, /Sabrina Kills Bugs/);
  assert.match(page, /Mikey&apos;s Worm Poop/);
  assert.match(page, /grid-cols-2/);
  assert.match(page, /lg:grid-cols-3/);
  assert.match(page, /object-cover/);
  assert.match(page, /plant-bingo-prizes|PLANT_BINGO_PRIZE_PLANTS/);
  assert.match(page, /verifiedPhoto/);
  assert.match(page, /fetchPriority="high"|loading="eager"/);
  assert.match(page, /SHOWCASE_PRIZE_PLANTS/);
  assert.match(page, /Come enjoy, play Plant Bingo, and learn plants — 11 rounds with a chance to win lush plants in a semi-hydroponic setup\./);
  assert.match(page, /#FAF7F2/);
  assert.match(page, /aspect-\[4\/5\]/);
  assert.match(page, /Download print-ready flyer/);
  assert.match(page, /Download Instagram flyer/);
  assert.match(page, /Download Facebook flyer/);
  assert.match(page, /Download QR/);
  const heroStart = page.indexOf('id="hero"');
  const prizesStart = page.indexOf('id="prizes"');
  const rsvpStart = page.indexOf('id="rsvp"');
  const faqStart = page.indexOf('id="faq"');
  const howStart = page.indexOf('id="how-it-works"');
  const eventsStart = page.indexOf('id="events"');
  const flyerStart = page.indexOf('id="flyer"');
  const followStart = page.indexOf('id="follow-updates"');
  assert.ok(heroStart >= 0 && followStart > heroStart, 'Follow for updates must follow the hero');
  assert.ok(prizesStart > followStart, 'Featured Plant Prizes must follow Follow for updates');
  assert.ok(rsvpStart > prizesStart, 'RSVP must follow Featured Plant Prizes');
  assert.ok(faqStart > rsvpStart, 'Frequently Asked Questions must follow RSVP');
  assert.ok(howStart > faqStart, 'How Plant Bingo works must follow Frequently Asked Questions');
  assert.ok(eventsStart > howStart, 'Upcoming events must follow How Plant Bingo works');
  assert.ok(flyerStart > eventsStart, 'Share & Download Flyer must follow upcoming events');
  const faq = page.slice(faqStart, howStart);
  assert.match(page, /Frequently Asked Questions/);
  assert.match(page, /Can I win more than one plant\?/);
  assert.match(page, /Yes! There's no limit to how many rounds you can play\./);
  assert.match(page, /Are kids allowed\?/);
  assert.match(page, /This is an adults-only event, as we may have alcohol vendors on site\./);
  assert.match(page, /Can I bring a friend\?/);
  assert.match(page, /Yes! Capacity is limited, so share this signup link with them so they can reserve their spot too\./);
  assert.match(faq, /Frequently Asked Questions/);
  assert.match(faq, /PLANT_BINGO_FAQS/);
  assert.match(faq, /Copy signup link/);
  assert.match(faq, /Link copied!/);
  assert.match(faq, /href=\{CANONICAL\}/);
  assert.match(faq, /copySignupLink/);
  assert.match(body, /Frequently Asked Questions/);
  assert.match(body, /Can I win more than one plant\?/);
  assert.match(body, /Are kids allowed\?/);
  assert.match(body, /Can I bring a friend\?/);
  assert.match(body, /Capacity is limited/);
  assert.doesNotMatch(page, /50 spots/i);
  assert.doesNotMatch(page, /50 seats/i);
  assert.doesNotMatch(body, /50 spots/i);
  assert.doesNotMatch(body, /50 seats/i);
  assert.match(page, /Capacity is limited/);
  assert.equal((page.match(/Follow for updates/g) || []).length, 1);
  assert.equal((page.match(/id="follow-updates"/g) || []).length, 1);
  const follow = page.slice(followStart, prizesStart);
  const followLinks = page.slice(page.indexOf('const FOLLOW_FOR_UPDATES'), page.indexOf('const RUN_OF_SHOW'));
  assert.match(follow, /Follow for updates/);
  assert.match(followLinks, /label: "Instagram"/);
  assert.match(followLinks, /label: "Facebook"/);
  assert.match(followLinks, /https:\/\/www\.instagram\.com\/soilseedandwater\//);
  assert.match(followLinks, /https:\/\/www\.facebook\.com\/soilseedandwater/);
  assert.match(follow, /target="_blank"/);
  assert.match(follow, /rel="noopener noreferrer"/);
  assert.match(follow, /InstagramBrandIcon/);
  assert.match(follow, /FacebookBrandIcon/);
  assert.match(page, /function InstagramBrandIcon/);
  assert.match(page, /function FacebookBrandIcon/);
  assert.match(page, /<svg className=\{className\} viewBox="0 0 24 24" aria-hidden="true"/);
  assert.equal((page.match(/aria-hidden="true"/g) || []).length >= 2, true);
  assert.doesNotMatch(followLinks, /tiktok|youtube|nurturingnature/i);
  assert.doesNotMatch(follow, /tiktok|youtube|nurturingnature/i);
  const hero = page.slice(heroStart, followStart);
  assert.match(hero, /plant-bingo-flyer-ig\.webp|FLYER_IG_WEBP/);
  assert.match(hero, /aspect-\[4\/5\]/);
  assert.match(hero, /object-contain/);
  assert.match(hero, /Reserve my free seat/);
  assert.match(hero, /href="#rsvp"/);
  assert.match(hero, /Saturday/);
  assert.match(hero, /January 23, 2027/);
  assert.match(hero, /2–5 PM & 5–8 PM/);
  assert.match(hero, /Free with RSVP/);
  assert.match(hero, /Nurturing Nature storefront/);
  assert.doesNotMatch(hero, /plant-bingo-flyer-sabrina|plant-bingo-flyer-garden|HeroPrizeShowcase/);
  const prizesEnd = rsvpStart;
  const prizes = page.slice(prizesStart, prizesEnd);
  for (const pattern of prizeCopyBanned) {
    assert.doesNotMatch(prizes, pattern, `Featured Plant Prizes copy must not match ${pattern}`);
  }
  assert.doesNotMatch(page, /plant-bingo-flyer-lifestyle|lifestyle flyer|being announced soon/i);
  assert.doesNotMatch(page, /plant-bingo-flyer-sabrina|plant-bingo-flyer-garden|Sabrina Hero flyer|Real Garden Photos flyer/);
  assert.match(catalog, /Golden Pothos/);
  assert.match(catalog, /Snake Plant/);
  assert.match(catalog, /Spider Plant/);
  assert.match(catalog, /Variegated Philodendron/);
  assert.match(catalog, /Dark Alocasia/);
  assert.match(catalog, /Pink Variegated Philodendron/);
  assert.match(catalog, /Pink Cyclamen/);
  assert.match(catalog, /Polka Dot Begonia/);
  assert.match(catalog, /Variegated Monstera/);
  assert.match(catalog, /All 9 plant prizes are living plants in a semi-hydroponic setup/);
  assert.doesNotMatch(catalog, /being announced soon/i);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-lifestyle.png'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-lifestyle.webp'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-sabrina.png'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-sabrina.webp'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-garden.png'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-garden.webp'), false);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-ig.png'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-ig.webp'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-print.png'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-print.webp'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-fb.png'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-flyer-fb.webp'), true);
  assert.equal(existsSync('client/public/images/plant-bingo-og.jpg'), true);
  assert.deepEqual(webpSize('client/public/images/plant-bingo-flyer-ig.webp'), { width: 1080, height: 1350 });
  assert.deepEqual(webpSize('client/public/images/plant-bingo-flyer-print.webp'), { width: 1000, height: 1545 });
  assert.deepEqual(webpSize('client/public/images/plant-bingo-flyer-fb.webp'), { width: 1080, height: 1080 });
  assert.deepEqual(pngSize('client/public/images/plant-bingo-flyer-ig.png'), { width: 2250, height: 2813 });
  assert.deepEqual(pngSize('client/public/images/plant-bingo-flyer-print.png'), { width: 1650, height: 2550 });
  assert.deepEqual(pngSize('client/public/images/plant-bingo-flyer-fb.png'), { width: 2250, height: 2250 });
  assert.deepEqual(jpegSize('client/public/images/plant-bingo-og.jpg'), { width: 1200, height: 630 });
  for (const file of [
    'golden-pothos.jpg',
    'snake-plant.jpg',
    'spider-plant.jpg',
    'dark-alocasia.jpg',
    'pink-variegated-philodendron.jpg',
    'polka-dot-begonia.jpg',
    'variegated-monstera-main-prize.jpg',
  ]) {
    const prizePath = `client/public/images/plant-bingo-prizes/${file}`;
    assert.equal(existsSync(prizePath), true, file);
    const size = jpegSize(prizePath);
    if (file === 'variegated-monstera-main-prize.jpg') {
      assert.deepEqual(size, { width: 600, height: 661 }, file);
    } else {
      assert.deepEqual(size, { width: 480, height: 640 }, file);
    }
  }
  assert.match(catalog, /\/images\/plant-bingo-prizes\/golden-pothos\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/snake-plant\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/spider-plant\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/dark-alocasia\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/pink-variegated-philodendron\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/polka-dot-begonia\.jpg/);
  assert.match(catalog, /\/images\/plant-bingo-prizes\/variegated-monstera-main-prize\.jpg/);
  assert.match(page, /FLYER_IG_WEBP|plant-bingo-flyer-ig/);
  assert.match(page, /plant-bingo-og\.jpg/);
  assert.match(page, /Select \/ Add to RSVP/);
  assert.match(page, /\$3/);
  assert.match(page, /4750 N Central Ave, Suite 100, Phoenix, AZ/);
  assert.match(catalog, /Garden Class #1: Soil Health & Spring Prep/);
  assert.match(catalog, /Saturday, February 6, 2027/);
  assert.match(catalog, /Garden Class #2: Spring Desert Gardening/);
  assert.match(catalog, /Saturday, April 24, 2027/);
  assert.match(catalog, /Fall Garden Class/);
  assert.match(catalog, /Saturday, September 18, 2027/);
  assert.match(catalog, /Valentine's Community Plant Exchange|Valentine\\'s Community Plant Exchange/);
  assert.match(catalog, /Maricopa County Home & Garden Show/);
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
  assert.match(page, /spots remaining/);
  assert.match(page, /Session 1/);
  assert.match(page, /Session 2/);
  assert.match(page, /First 3 bingo cards are complimentary, then \$3 per additional card/);
  assert.match(page, /There is no tiebreaker/);
  assert.match(page, /both win a plant/);
  assert.doesNotMatch(page, /bingo sheets/i);
  assert.doesNotMatch(page, /livestream|live stream/i);
  assert.doesNotMatch(page, /trucking/i);
  assert.match(catalog, /January 15–17, 2027/);
  assert.match(catalog, /Saturday, February 13, 2027/);
  assert.doesNotMatch(catalog, /February 15/);
  assert.doesNotMatch(page, /waitlist/i);
  assert.match(readFileSync('shared/plantBingoEvent.js', 'utf8'), /PLANT_BINGO_SESSION_CAPACITY = 50/);
  assert.doesNotMatch(page, /waitlist/i);
  assert.doesNotMatch(readFileSync('scripts/generate-plant-bingo-assets.mjs', 'utf8'), /50 seats/);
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
