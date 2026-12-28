import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';

const url = 'https://www.organicsoilwholesale.com/plant-bingo';
const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'client/public');
const imageDir = path.join(publicDir, 'images');
const assetDir = path.join(publicDir, 'assets');

await mkdir(imageDir, { recursive: true });
await mkdir(assetDir, { recursive: true });

const qrOptions = {
  errorCorrectionLevel: 'H',
  margin: 4,
  color: { dark: '#173526', light: '#fffaf0' },
};

const png = await QRCode.toBuffer(url, { ...qrOptions, type: 'png', width: 1280 });
const svg = await QRCode.toString(url, { ...qrOptions, type: 'svg' });
await writeFile(path.join(assetDir, 'plant-bingo-qr.png'), png);
await writeFile(path.join(assetDir, 'plant-bingo-qr.svg'), svg);

const ogSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#173526"/>
  <rect x="48" y="48" width="1104" height="534" rx="36" fill="none" stroke="#e4c37a" stroke-width="3"/>
  <text x="88" y="150" fill="#e4c37a" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" letter-spacing="4">SOIL SEED &amp; WATER  ×  NURTURING NATURE</text>
  <text x="88" y="270" fill="#ffffff" font-family="Georgia, Times, serif" font-size="86" font-weight="700">Plant Bingo Night</text>
  <text x="88" y="340" fill="#f4efe4" font-family="Arial, Helvetica, sans-serif" font-size="34">Saturday, January 23, 2027  ·  5–8 PM</text>
  <text x="88" y="400" fill="#f4efe4" font-family="Arial, Helvetica, sans-serif" font-size="30">4750 N Central Ave, Suite 100, Phoenix</text>
  <rect x="88" y="450" width="360" height="72" rx="36" fill="#e4c37a"/>
  <text x="268" y="496" text-anchor="middle" fill="#173526" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700">Free RSVP</text>
</svg>`;

const og = await sharp(Buffer.from(ogSvg)).jpeg({ quality: 86 }).toBuffer();
await writeFile(path.join(imageDir, 'plant-bingo-og.jpg'), og);

console.log(`Wrote QR ${png.length} bytes and OG ${og.length} bytes for ${url}`);
