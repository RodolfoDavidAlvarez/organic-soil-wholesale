import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';

const url = 'https://www.organicsoilwholesale.com/plant-bingo';
const root = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(root, 'client/public');
const imageDir = path.join(publicDir, 'images');
const assetDir = path.join(publicDir, 'assets');
const igFlyerPath = path.join(imageDir, 'plant-bingo-flyer-ig.png');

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

const wash = await sharp(igFlyerPath)
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .blur(28)
  .modulate({ brightness: 1.04, saturation: 0.92 })
  .toBuffer();

const flyerH = 586;
const flyerW = Math.round(1080 * flyerH / 1350);
const flyer = await sharp(igFlyerPath)
  .resize(flyerW, flyerH, { fit: 'fill', kernel: 'lanczos3' })
  .png()
  .toBuffer();

const shadow = await sharp({
  create: {
    width: flyerW + 24,
    height: flyerH + 24,
    channels: 4,
    background: { r: 23, g: 53, b: 38, alpha: 0.22 },
  },
})
  .blur(10)
  .png()
  .toBuffer();

const left = 32;
const top = Math.round((630 - flyerH) / 2);
const textX = left + flyerW + 40;

const overlay = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect x="${textX - 18}" y="78" width="560" height="474" rx="28" fill="rgba(255,248,236,0.78)"/>
  <text x="${textX}" y="168" fill="#8a6a42" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" letter-spacing="2.2">NURTURING NATURE × SOIL SEED &amp; WATER</text>
  <text x="${textX}" y="262" fill="#35472c" font-family="Georgia, Times, serif" font-size="62" font-weight="700">Plant Bingo</text>
  <text x="${textX}" y="310" fill="#35472c" font-family="Arial, Helvetica, sans-serif" font-size="20" letter-spacing="1.2">A NIGHT OUT FOR PLANT LOVERS!</text>
  <text x="${textX}" y="372" fill="#35472c" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700">Saturday, January 23, 2027</text>
  <text x="${textX}" y="410" fill="#35472c" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700">5:00 to 8:00 PM</text>
  <text x="${textX}" y="456" fill="#3d4f43" font-family="Arial, Helvetica, sans-serif" font-size="18">Nurturing Nature storefront</text>
  <text x="${textX}" y="482" fill="#3d4f43" font-family="Arial, Helvetica, sans-serif" font-size="18">4750 N Central Ave, Suite 100, Phoenix</text>
  <rect x="${textX}" y="508" width="220" height="52" rx="26" fill="#35472c"/>
  <text x="${textX + 110}" y="541" text-anchor="middle" fill="#f3e0c4" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700">Free RSVP</text>
</svg>`);

const og = await sharp(wash)
  .composite([
    { input: shadow, left: left - 6, top: top + 8 },
    { input: flyer, left, top },
    { input: overlay, left: 0, top: 0 },
  ])
  .jpeg({ quality: 88, mozjpeg: true })
  .toBuffer();
await writeFile(path.join(imageDir, 'plant-bingo-og.jpg'), og);

console.log(`Wrote QR ${png.length} bytes and OG ${og.length} bytes for ${url}`);
