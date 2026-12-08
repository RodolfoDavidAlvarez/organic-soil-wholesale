import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RESELLER_APPLICANT_EMAIL_TEXT,
  RESELLER_DEFAULT_NOTIFY_EMAIL,
  RESELLER_OPENING_MINIMUM_LABEL,
  RESELLER_PROGRAM_REQUIREMENTS,
  ResellerApplicationError,
  buildApplicantResellerEmail,
  buildResellerCatalog,
  buildStaffResellerEmail,
  isResellerHoneypot,
  normalizeResellerApplication,
  resellerNotifyRecipients,
  resellerStaffSubject,
} from '../shared/resellerApplications.js';

const products = [
  {
    id: 1007,
    name: "Seriokai's Secret Blend",
    category: 'Soil amendment',
    product_type: 'Citrus & Avocado Amendment',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [
      { size: '9lb Bag', price: '$7.35', msrp: '$20.58' },
      { size: 'Pallet (144 x 9lb)', price: '$1,058.40' },
      { size: '1CF Bag', price: '$12.45', msrp: '$24.90' },
      { size: 'Tote', price: '$459.00' },
    ],
  },
  {
    id: 1006,
    name: 'Bacchus Blend',
    category: 'Soil amendment',
    product_type: 'Vineyard Amendment',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [
      { label: '9lb Bag', price: 7.35 },
      { label: '1CF Bag', price: 12.45 },
      { label: 'Truckload (~24 tons)', price: 1000 },
    ],
  },
  {
    id: 137,
    name: 'Soil Craft',
    category: 'Potting soil',
    product_type: 'Premium Potting Soil',
    active: true,
    is_hidden: false,
    is_catalog_enabled: false,
    product_status: 'archived',
    size_price_options: [{ label: '1.5CF Bag', price: 15.99 }, { label: '7.5 qt Bag', price: 4 }],
  },
  {
    id: 111,
    name: 'PlantPal Plus',
    category: 'Potting soil',
    product_type: 'All-Stage Nursery Mix',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ key: '1.5CF Bag', label: '1.5CF Bag', price: 10.99, isActive: true }],
  },
  {
    id: 1000,
    name: "Simon's Gold",
    category: 'Soil amendment',
    product_type: 'Dairy Compost',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ label: '9lb Bag', price: 6.95 }, { label: '1CF Bag', price: 14.95 }, { label: 'Bulk Pickup', price: 75 }],
  },
  {
    id: 1001,
    name: "Mikey's Worm Poop",
    category: 'Soil amendment',
    product_type: 'Worm Castings',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ label: '9lb Bag', price: 18.1 }, { label: '1CF Bag', price: 34.9 }],
  },
  {
    id: 3000,
    name: "Nature's Blanket Premium",
    category: 'Mulch',
    product_type: 'Premium Dark Mulch',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ label: '2CF Bag', price: 10.99 }, { label: 'Pallet (25 x 2CF)', price: 219.8, discountPercent: 20 }],
  },
  {
    id: 1034,
    name: 'Sabrina Kills Bugs',
    category: 'Specialty',
    product_type: 'All-Organic Insecticide',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ label: '32 oz Bottle', price: 18.99, msrp: '$18.99' }, { label: '1 Gallon', price: 89.99 }],
  },
  {
    id: 9001,
    name: 'Future Quart Blend',
    category: 'Soil amendment',
    product_type: 'Specialty Blend',
    active: true,
    is_hidden: false,
    is_catalog_enabled: true,
    product_status: 'active',
    size_price_options: [{ label: '7.5 qt Bag', price: 9.5 }],
  },
];

const catalog = buildResellerCatalog(products);

function validBody(overrides = {}) {
  return {
    businessName: "MIKE'S ACE HARDWARE LLC",
    dba: '',
    businessType: 'hardware-store',
    contactName: 'Mia Chen',
    title: 'Owner',
    email: 'mia@example.com',
    phone: '(623) 555-0199',
    storeAddress: '100 Main St, Phoenix, AZ 85009',
    locationCount: 2,
    website: 'example.com',
    tptLicense: '12345678',
    ein: '12-3456789',
    productKeys: ['1007:9lb', '1006:1cf'],
    includeOther: false,
    estimatedFirstOrder: '24 bags of 1 CF products',
    displaySpace: 'One endcap',
    heardAbout: 'Sales representative',
    fulfillment: 'either',
    notes: '',
    authorizedSigner: 'Mia Chen',
    agreeToTerms: true,
    understandsOpeningMinimum: true,
    ...overrides,
  };
}

test('catalog groups live bag sizes and leaves prices out', () => {
  const titles = catalog.groups.map((group) => group.title);
  assert.deepEqual(titles, ['Specialty blends', 'Bagged soils', 'Compost', 'Worm castings', 'Mulch', 'Add-ons']);

  const blends = catalog.groups[0].products;
  const avocado = blends.find((product) => product.name.includes('Seriokai'));
  const vineyard = blends.find((product) => product.name.includes('Bacchus'));
  assert.equal(avocado.detail, 'Citrus & Avocado Amendment');
  assert.deepEqual(avocado.sizes.map((size) => size.label), ['9 lb bag', '1 CF bag']);
  assert.equal(vineyard.detail, 'Vineyard Amendment');
  assert.equal(catalog.groups.find((group) => group.title === 'Bagged soils').products[0].sizes[0].label, '1.5 CF bag');
  assert.equal(catalog.groups.find((group) => group.title === 'Mulch').products[0].sizes[0].label, '2 CF bag');
  assert.deepEqual(
    catalog.groups.find((group) => group.title === 'Add-ons').products[0].sizes.map((size) => size.label),
    ['32 oz bottle', '1 gallon'],
  );
  assert.equal(catalog.groups[0].products.some((product) => product.name === 'Future Quart Blend'), true);
  assert.equal(JSON.stringify(catalog).includes('Soil Craft'), false);
  assert.equal(JSON.stringify(catalog).includes('$'), false);
  assert.equal(JSON.stringify(catalog).includes('price'), false);
  assert.equal(JSON.stringify(catalog).includes('20'), false);
});

test('program copy states the opening minimum without prices', () => {
  assert.match(RESELLER_PROGRAM_REQUIREMENTS, /4 cases of 7\.5 qt bags \(16 bags\)/);
  assert.match(RESELLER_PROGRAM_REQUIREMENTS, /24 bags of 1 to 2 CF products/);
  assert.match(RESELLER_PROGRAM_REQUIREMENTS, /Arizona resale \/ TPT license/);
  assert.equal(RESELLER_OPENING_MINIMUM_LABEL, 'I understand the opening order minimum.');
  assert.equal(/\$|%|discount/i.test(RESELLER_PROGRAM_REQUIREMENTS), false);
});

test('validation requires the opening-minimum checkbox, terms, and a real product', () => {
  assert.throws(
    () => normalizeResellerApplication(validBody({ understandsOpeningMinimum: false }), catalog),
    (error) => error instanceof ResellerApplicationError && /opening order minimum/.test(error.message),
  );
  assert.throws(
    () => normalizeResellerApplication(validBody({ agreeToTerms: false }), catalog),
    /authorized/,
  );
  assert.throws(
    () => normalizeResellerApplication(validBody({ productKeys: ['137:1.5cf'] }), catalog),
    /current list/,
  );
  const record = normalizeResellerApplication(validBody({ includeOther: false, productsOther: 'ignore me' }), catalog);
  assert.equal(record.products_other, null);
  assert.deepEqual(record.products_of_interest, [
    "Seriokai's Secret Blend — 9 lb bag",
    'Bacchus Blend — 1 CF bag',
  ]);
  assert.equal(record.ein, '12-3456789');
  assert.equal(record.phone, '(623) 555-0199');
});

test('honeypot and recipient list stay in one place', () => {
  assert.equal(isResellerHoneypot({ company_fax: '555-0100' }), true);
  assert.equal(isResellerHoneypot({ company_fax: '   ' }), false);
  assert.deepEqual(resellerNotifyRecipients({}), [RESELLER_DEFAULT_NOTIFY_EMAIL]);
  assert.deepEqual(
    resellerNotifyRecipients({ RESELLER_APPLICATION_NOTIFY_EMAILS: 'ralvarez@soilseedandwater.com, buyer@soilseedandwater.com' }),
    ['ralvarez@soilseedandwater.com', 'buyer@soilseedandwater.com'],
  );
});

test('emails use a title-case subject and a plain applicant confirmation', () => {
  const record = {
    ...normalizeResellerApplication(validBody(), catalog),
    id: '4f3c2b10-6a1e-4d2a-9c55-0d0e1f223344',
  };
  const staff = buildStaffResellerEmail(record);
  const applicant = buildApplicantResellerEmail(record);
  assert.equal(staff.subject, "New Reseller Application: Mike's Ace Hardware LLC");
  assert.match(staff.text, /Arizona TPT \/ resale license: 12345678/);
  assert.match(staff.text, /EIN: 12-3456789/);
  assert.match(staff.text, /Citrus|Seriokai/);
  assert.equal(staff.text.includes('$'), false);
  assert.equal(applicant.text, RESELLER_APPLICANT_EMAIL_TEXT);
  assert.equal(applicant.html.includes('tel:'), false);
  assert.equal((applicant.html.match(/<p/g) || []).length, 1);
});
