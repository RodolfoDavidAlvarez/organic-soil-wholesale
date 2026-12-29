/**
 * Shared event signup intake fields for Plant Bingo and the 2027 events hub.
 * Event reminder consent stays separate from optional marketing consent.
 */

export const EVENT_CUSTOMER_TYPES = Object.freeze([
  { value: 'home-gardener', label: 'Home Gardener' },
  { value: 'landscaper-contractor', label: 'Landscaper / Contractor' },
  { value: 'nursery-retailer', label: 'Nursery / Retailer' },
  { value: 'plant-enthusiast-other', label: 'Plant Enthusiast / Other' },
]);

export const EVENT_HEARD_ABOUT = Object.freeze([
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'google', label: 'Google' },
  { value: 'friend-family', label: 'Friend or family' },
  { value: 'nurturing-nature', label: 'Nurturing Nature' },
  { value: 'yard-visit', label: 'Visited the yard' },
  { value: 'flyer-qr', label: 'Flyer or QR code' },
  { value: 'other', label: 'Other' },
]);

export const EVENT_GARDENING_FOCUS = Object.freeze([
  { value: 'indoor-plants', label: 'Indoor Plants' },
  { value: 'veggies-raised-beds', label: 'Veggies & Raised Beds' },
  { value: 'desert-landscaping', label: 'Desert Landscaping' },
  { value: 'bulk-soil-compost', label: 'Bulk Soil & Compost' },
]);

const CUSTOMER_TYPE_VALUES = new Set(EVENT_CUSTOMER_TYPES.map((item) => item.value));
const HEARD_ABOUT_VALUES = new Set(EVENT_HEARD_ABOUT.map((item) => item.value));
const GARDENING_FOCUS_VALUES = new Set(EVENT_GARDENING_FOCUS.map((item) => item.value));

export function labelForEventCustomerType(value) {
  const key = String(value || '').trim();
  return EVENT_CUSTOMER_TYPES.find((item) => item.value === key)?.label
    || (key === 'plant-bingo' ? 'Plant Bingo guest' : '')
    || (key === 'garden-class-1' ? 'Garden class guest' : '')
    || (key === 'garden-class' ? 'Garden class guest' : '')
    || key.replace(/[-_]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
    || 'Not provided';
}

export function labelForHeardAbout(value) {
  const key = String(value || '').trim();
  return EVENT_HEARD_ABOUT.find((item) => item.value === key)?.label || key || 'Not provided';
}

export function labelForGardeningFocus(value) {
  const key = String(value || '').trim();
  return EVENT_GARDENING_FOCUS.find((item) => item.value === key)?.label || key || 'Not provided';
}

export function normalizeZipCode(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 5);
  return digits;
}

export function normalizeEventIntake(input = {}) {
  const customerType = String(input.customerType || input.customerCategory || '').trim();
  const heardAbout = String(input.heardAbout || input.howHeard || '').trim();
  const gardeningFocus = String(input.gardeningFocus || input.gardenFocus || '').trim();
  return {
    customerType: CUSTOMER_TYPE_VALUES.has(customerType) ? customerType : '',
    zipCode: normalizeZipCode(input.zipCode || input.zip),
    heardAbout: HEARD_ABOUT_VALUES.has(heardAbout) ? heardAbout : '',
    gardeningFocus: GARDENING_FOCUS_VALUES.has(gardeningFocus) ? gardeningFocus : '',
  };
}

export function validateEventIntake(intake = {}, { requireCustomerType = true, requireZip = true } = {}) {
  if (requireCustomerType && !intake.customerType) {
    return { ok: false, error: 'Please tell us who you are.' };
  }
  if (requireZip && !/^\d{5}$/.test(intake.zipCode || '')) {
    return { ok: false, error: 'Please enter a 5-digit ZIP code.' };
  }
  return { ok: true };
}

export function intakeColumns(intake = {}) {
  return {
    customer_type: intake.customerType || null,
    zip_code: intake.zipCode || null,
    heard_about: intake.heardAbout || null,
    gardening_focus: intake.gardeningFocus || null,
  };
}

export function isMissingColumnError(error, column) {
  const text = `${error?.code || ''} ${error?.message || ''} ${error?.details || ''}`;
  if (!column) return /column|schema cache|does not exist/i.test(text);
  return new RegExp(column, 'i').test(text) && /column|schema cache|does not exist/i.test(text);
}
