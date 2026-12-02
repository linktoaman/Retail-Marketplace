import { expect, test } from '@jest/globals';

import { validateCheckout } from '../src/checkout/validateCheckout.js';

const validDetails = {
  name: 'Validation Marble Shopper',
  email: 'validation-marble@example.test',
  street: '84 Validation Marble Lane',
  city: 'Validation Marble City',
  country: 'Validation Marble Isles',
};

/** FEAT-004 / TASK-004 / AC-005: Omitted, blank and nonstring values cannot pass validation. */
test.each([
  ['name', 'Enter a fictitious name.'],
  ['email', 'Enter a fictitious email address.'],
  ['street', 'Enter a fictitious street address.'],
  ['city', 'Enter a fictitious city.'],
  ['country', 'Enter a country.'],
])('reports a required error for missing, blank or nonstring %s', (field, message) => {
  const omittedDetails = { ...validDetails };
  delete omittedDetails[field];
  const expected = { [field]: message };

  expect(validateCheckout(omittedDetails)).toEqual(expected);
  expect(validateCheckout({ ...validDetails, [field]: ' \t\n ' })).toEqual(expected);
  expect(validateCheckout({ ...validDetails, [field]: 42 })).toEqual(expected);
});

/** FEAT-004 / TASK-004 / AC-005: Correcting malformed email passes without rewriting input. */
test('accepts corrected fictitious details after reporting a format error', () => {
  const invalidDetails = Object.freeze({ ...validDetails, email: ' validation-marble@example ' });
  expect(validateCheckout(invalidDetails)).toEqual({
    email: 'Enter a valid email format, such as shopper@example.test.',
  });
  expect(invalidDetails.email).toBe(' validation-marble@example ');

  const correctedDetails = { ...invalidDetails, email: ` ${validDetails.email} ` };
  expect(validateCheckout(correctedDetails)).toEqual({});
});
