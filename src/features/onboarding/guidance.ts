import { nigeriaLocations } from '../../lib/nigeria-locations';
import type { CountryCode } from 'libphonenumber-js';
import { normalizePhoneNumber } from '../../lib/phone';
import { validEmail } from '../auth/validation';

export type GuidanceDraft = {
  first: string;
  alternative: string;
  type: string;
  activity: string;
  address: string;
  state: string;
  lga: string;
  owner: string;
  email: string;
  phone: string;
  country: CountryCode;
  consent: boolean;
};
export const blankGuidance: GuidanceDraft = {
  first: '',
  alternative: '',
  type: '',
  activity: '',
  address: '',
  state: '',
  lga: '',
  owner: '',
  email: '',
  phone: '',
  country: 'NG',
  consent: false,
};
const locations = nigeriaLocations;
export const nigeriaStates = locations.map(item => item.state).sort();
export function localGovernments(state: string) {
  return [...(locations.find(item => item.state === state)?.lgas ?? [])].sort();
}
export function guidanceErrors(draft: GuidanceDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  const required: (keyof GuidanceDraft)[] = [
    'first',
    'type',
    'activity',
    'address',
    'state',
    'lga',
    'owner',
  ];
  required.forEach(key => {
    if (!String(draft[key]).trim()) {
      errors[key] = 'Complete this field.';
    }
  });
  if (draft.lga && !localGovernments(draft.state).includes(draft.lga)) {
    errors.lga = 'Choose a local government in your selected state.';
  }
  if (!validEmail(draft.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!normalizePhoneNumber(draft.phone, draft.country)) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (!draft.consent) {
    errors.consent = 'Confirm you are authorised to save these details.';
  }
  return errors;
}
