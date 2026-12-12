export type SetupStep =
  | 'business'
  | 'catalogue'
  | 'audience'
  | 'registration'
  | 'registered'
  | 'review';
export type LocalMedia = {
  uri: string;
  name: string;
  size: number;
  type: string;
};
export type ProductDraft = {
  id: string;
  photo: LocalMedia;
  name: string;
  category: string;
  priceMinor: number;
  stock: number;
};
export type SetupDraft = {
  businessName: string;
  category: string;
  logo?: LocalMedia;
  tagline: string;
  voice: string;
  brandColors: string[];
  products: ProductDraft[];
  customers: string[];
  otherCustomers: string;
  goals: string[];
  registration: 'registered' | 'not_registered';
  registeredName: string;
  registrationType: string;
  registrationNumber: string;
  consent: boolean;
};
export const initialDraft: SetupDraft = {
  businessName: '',
  category: '',
  tagline: '',
  voice: 'Warm and confident',
  brandColors: ['#147A38', '#F3EEE6', '#D99A2B'],
  products: [],
  customers: [],
  otherCustomers: '',
  goals: [],
  registration: 'registered',
  registeredName: '',
  registrationType: '',
  registrationNumber: '',
  consent: false,
};
export const businessCategories = [
  'Agriculture and food',
  'Retail and consumer',
  'Fashion and beauty',
  'Health and wellness',
  'Technology and digital',
  'Professional and business services',
  'Education and training',
  'Property and construction',
  'Transport, finance and utilities',
  'Media, entertainment and creative',
  'Manufacturing and industrial',
  'Other',
];
export const productCategories = [
  'Dresses',
  'Tops',
  'Bottoms',
  'Accessories',
  'Beauty',
  'Food and drinks',
  'Home and lifestyle',
  'Services',
  'Other',
];
export const brandVoices = [
  'Warm and confident',
  'Friendly and casual',
  'Professional and clear',
  'Bold and playful',
  'Calm and reassuring',
];
export const customerOptions = [
  'Women',
  'Men',
  'Businesses',
  'Families',
  'Young adults',
  'Others',
];
export const goalOptions = [
  'More customers',
  'Promote a product',
  'More visibility',
  'Sell products',
  'Improve sales',
];
export const stepCopy = {
  review: {
    number: 6,
    title: 'Your business is ready for its next step.',
    description:
      'Take one last look. You can edit any of these details in your workspace later.',
    next: 'Complete setup',
  },
  business: {
    number: 1,
    title: 'Add your business',
    description:
      'Tell us a little about your business to get started. This information helps us set up your business profile and tailor your experience.',
    next: 'Continue to catalogue',
  },
  catalogue: {
    number: 2,
    title: 'Create brand & catalogue',
    description:
      'Set up your brand and catalogue to give your business a unique identity and showcase the products or services you offer.',
    next: 'Continue to audience',
  },
  audience: {
    number: 3,
    title: 'Add audience',
    description:
      'Define your target audience to help us understand who your business serves. You can add audience details to better organize and tailor your business activities.',
    next: 'Continue to registration',
  },
  registration: {
    number: 4,
    title: 'Business registration',
    description:
      'Already registered? Share your business details. Not registered yet? We can help you get started with the registration process.',
    next: 'Continue to review',
  },
  registered: {
    number: 5,
    title: 'Business registration',
    description:
      'Already registered? Share your business details. Not registered yet? We can help you get started with the registration process.',
    next: 'Continue to review',
  },
} as const;
export function toggleValue(values: string[], value: string) {
  return values.includes(value)
    ? values.filter(item => item !== value)
    : [...values, value];
}
export function parsePrice(value: string): number | null {
  const clean = value.replace(/[₦,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) {
    return null;
  }
  const [whole, fraction = ''] = clean.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}
export function registrationReady(draft: SetupDraft): boolean {
  const prefix = draft.registrationType.startsWith('BN')
    ? 'BN'
    : draft.registrationType.startsWith('RC')
    ? 'RC'
    : '';
  const number = draft.registrationNumber
    .trim()
    .toUpperCase()
    .replace(/\s/g, '');
  return !!(
    draft.registeredName.trim() &&
    prefix &&
    new RegExp(`^(?:${prefix})?\\d{1,12}$`).test(number) &&
    draft.consent
  );
}
export function validateMedia(file: {
  name: string;
  size: number | null;
  type: string | null;
}) {
  if (file.size == null || file.size <= 0) {
    throw new Error(
      'This file could not be read. Please choose another image.',
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Choose an image up to 5 MB.');
  }
  if (
    !['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'].includes(
      file.type ?? '',
    ) ||
    !/\.(png|jpe?g|gif|svg)$/i.test(file.name)
  ) {
    throw new Error('Choose an SVG, PNG, JPG or GIF image.');
  }
}
