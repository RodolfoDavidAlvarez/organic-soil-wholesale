import { subscribeNewsletterContact } from './newsletterEngagement.js';
import { sswFrom, SSW_EMAIL_REPLY_TO } from './sswEmailFrom.js';

const GUIDE_SOURCES = {
  'sonoran-planting-guide': {
    source: 'qr_sonoran_planting_guide',
    title: 'Sonoran Planting Guide',
    path: '/guides/sonoran-planting-guide',
  },
  'vermicompost-guide': {
    source: 'qr_vermicompost_guide',
    title: 'Vermicompost Guide',
    path: '/guides/vermicompost-guide',
  },
  guides: {
    source: 'qr_guides_hub',
    title: 'Soil Seed & Water guides',
    path: '/guides',
  },
};

export function resolveGuide(guideKey) {
  return GUIDE_SOURCES[guideKey] || GUIDE_SOURCES.guides;
}

export async function captureGuideLead({
  db,
  resend,
  email,
  name,
  consent,
  website,
  guideKey,
  clientUrl = 'https://organicsoilwholesale.com',
}) {
  if (website) return { ok: true, bot: true };
  if (!consent) return { ok: false, status: 400, error: 'Please confirm that you want the guide and occasional growing notes.' };

  const normalizedEmail = String(email || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    return { ok: false, status: 400, error: 'Please enter a valid email address.' };
  }

  const guide = resolveGuide(guideKey);
  const result = await subscribeNewsletterContact(db, {
    email: normalizedEmail,
    name: String(name || '').trim(),
    phone: '',
    customerCategory: 'home-gardener',
    source: guide.source,
  });

  if (result.status === 'opted_out') {
    return {
      ok: false,
      status: 409,
      error: 'This address has a previous opt-out. Please contact us if you would like us to review it.',
    };
  }

  let emailSent = false;
  if (resend) {
    try {
      const accessUrl = `${String(clientUrl).replace(/\/$/, '')}${guide.path}?access=1`;
      await resend.emails.send({
        from: sswFrom('Soil Seed & Water'),
        to: normalizedEmail,
        replyTo: SSW_EMAIL_REPLY_TO,
        subject: `Your ${guide.title} is ready`,
        text: `Thanks for requesting the ${guide.title}. Open your digital guide here: ${accessUrl}\n\nOrganic Soil Wholesale\n1634 N 19th Ave, Phoenix, AZ 85009\n(623) 263-3386`,
      });
      emailSent = true;
    } catch (error) {
      console.error('[guides] welcome email failed:', error?.message || error);
    }
  }

  return {
    ok: true,
    emailSent,
    guidePath: `${guide.path}?access=1`,
    message: emailSent
      ? 'Your guide is ready. We also sent the access link to your email.'
      : 'Your guide is ready on this page. Email delivery is unavailable right now, so keep this link.',
  };
}
