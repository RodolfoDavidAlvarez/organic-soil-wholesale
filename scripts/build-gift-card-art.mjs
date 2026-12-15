/**
 * Build web-sized gift card art from Gabriela's Dec 9 PDF renders only.
 * Page 1 (QR to /giftcard) is the Christmas card. Page 2 (no QR) is every other phase and the OG base.
 * Prices and dates stay in HTML. Do not point this script at any other file.
 */
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const staged = '/cursor/stores/bot/osw-gift-card-assets/originals';
const outDir = path.join(root, 'client/public/images/gift-card');
const widths = [640, 960, 1280, 1600, 2400];

const sources = {
  christmas: path.join(staged, 'card-front-qr-giftcard-link--GiftCardOSW-p1.png'),
  neutral: path.join(staged, 'card-front-no-qr--GiftCardOSW-p2.png'),
};

for (const [name, file] of Object.entries(sources)) {
  for (const width of widths) {
    await sharp(file)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(outDir, `card-${name}-${width}.webp`));
  }
}

const card = await sharp(sources.neutral)
  .resize({ width: 1000, withoutEnlargement: true })
  .toBuffer();
await sharp({
  create: { width: 1200, height: 630, channels: 3, background: '#183a23' },
})
  .composite([{ input: card, gravity: 'centre' }])
  .webp({ quality: 82 })
  .toFile(path.join(outDir, 'og-share.webp'));

console.log('gift card art written');
