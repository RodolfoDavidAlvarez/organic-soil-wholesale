import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const themes = {
  prelaunch: { band: '#183a23', accent: '#b38a58', paper: '#f7f3ea', ink: '#183a23', kicker: 'OPENS DECEMBER 15' },
  christmas: { band: '#6f2430', accent: '#e8d3a8', paper: '#fbf6ee', ink: '#3a1720', kicker: 'MERRY CHRISTMAS' },
  'new-year': { band: '#10261c', accent: '#e8d3a8', paper: '#f6f3ea', ink: '#10261c', kicker: 'HAPPY NEW YEAR' },
  evergreen: { band: '#215330', accent: '#c6a15b', paper: '#f7f4ee', ink: '#183a23', kicker: 'SOIL SEED &amp; WATER' },
  show: { band: '#183a23', accent: '#b38a58', paper: '#f7f3ea', ink: '#183a23', kicker: 'HOME &amp; GARDEN SHOW' },
};

function svg(theme, name) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${theme.paper}"/>
  <rect width="28" height="630" fill="${theme.band}"/>
  <rect x="0" y="0" width="1200" height="12" fill="${theme.accent}"/>
  <text x="88" y="180" fill="${theme.accent}" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="6">${theme.kicker}</text>
  <text x="88" y="290" fill="${theme.ink}" font-family="Georgia, serif" font-size="84">A gift that grows.</text>
  <text x="88" y="370" fill="${theme.band}" font-family="Arial, sans-serif" font-size="32" font-weight="700">A gift card for the ones you love.</text>
  <!-- Prices and dates stay in the live page. Do not bake them into this image. -->
  <text x="88" y="470" fill="${theme.ink}" font-family="Arial, sans-serif" font-size="36">Soil Seed &amp; Water</text>
  <text x="88" y="560" fill="${theme.ink}" font-family="Arial, sans-serif" font-size="24">organicsoilwholesale.com/giftcard</text>
</svg>`;
}

const dir = fileURLToPath(new URL('../client/public/images/gift-card/', import.meta.url));
await mkdir(dir, { recursive: true });
for (const [name, theme] of Object.entries(themes)) {
  const file = path.join(dir, `og-${name}.png`);
  await sharp(Buffer.from(svg(theme, name))).png().toFile(file);
  console.log(file);
}
