/** Gabriela's Dec 9 print-ready card only. Page 1 for Christmas. Page 2 for every other phase and OG. */

const WIDTHS = [640, 960, 1280, 1600, 2400];

export function giftCardArtId(theme) {
  return theme === 'christmas' ? 'christmas' : 'neutral';
}

export function giftCardCreative(theme) {
  const id = giftCardArtId(theme);
  return {
    id,
    src: `/images/gift-card/card-${id}-1280.webp`,
    srcSet: WIDTHS.map((width) => `/images/gift-card/card-${id}-${width}.webp ${width}w`).join(', '),
    sizes: '(min-width: 1280px) 680px, (min-width: 1024px) 520px, 100vw',
    width: 2400,
    height: 1511,
    alt: 'Soil Seed and Water gift card. A gift that grows.',
  };
}

export function giftCardCreativeUrl(theme, origin) {
  const id = giftCardArtId(theme);
  const base = String(origin || 'https://www.organicsoilwholesale.com').replace(/\/$/, '');
  return `${base}/images/gift-card/card-${id}-1280.webp`;
}

export const GIFT_CARD_OG_PATH = '/images/gift-card/og-share.webp';
