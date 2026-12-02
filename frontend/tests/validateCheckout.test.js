import { expect, test } from '@jest/globals';

import { validateCheckout } from '../src/checkout/validateCheckout.js';

const validValues = {
  name: 'Sample Shopper',
  email: 'shopper@example.test',
  street: '42 Imaginary Lane',
  city: 'Example City',
  country: 'Example Islands',
};

/** FEAT-004 / TASK-001 / AC-001: Reports only the blank or whitespace-only field. */
test.each([
  ['name', 'Enter a fictitious name.'],
  ['email', 'Enter a fictitious email address.'],
  ['street', 'Enter a fictitious street address.'],
  ['city', 'Enter a fictitious city.'],
  ['country', 'Enter a country.'],
])('requires %s independently of the other fields', (field, message) => {
  expect(validateCheckout({ ...validValues, [field]: '' })).toEqual({ [field]: message });
  expect(validateCheckout({ ...validValues, [field]: ' \t\n ' })).toEqual({ [field]: message });
});

/** FEAT-004 / TASK-001 / AC-001: Rejects malformed email with a format hint. */
test.each([
  'shopper.example.test',
  '@example.test',
  'shopper@',
  'shopper@example',
  'shopper@@example.test',
  'shop per@example.test',
  'shopper@exam\tple.test',
  'shopper@.test',
  'shopper@example.',
  'shopper@example..test',
])('reports an email error for %j', (email) => {
  expect(validateCheckout({ ...validValues, email })).toEqual({
    email: 'Enter a valid email format, such as shopper@example.test.',
  });
});

/** FEAT-004 / TASK-001 / AC-001: Accepts fictitious details with or without outer whitespace. */
test('accepts fictitious details locally and trims only for validation', () => {
  expect(validateCheckout(validValues)).toEqual({});
  expect(validateCheckout({
    name: '  Sample Shopper ',
    email: ' shopper@example.test\t',
    street: ' 42 Imaginary Lane ',
    city: ' Example City ',
    country: ' Example Islands ',
  })).toEqual({});
});

/** FEAT-004 / TASK-001 / AC-001: Leaves raw values intact after a failed validation. */
test('does not rewrite or trim the entered values when validation fails', () => {
  const enteredValues = { ...validValues, email: ' shopper@example ', city: '  ' };
  const values = Object.freeze({ ...enteredValues });

  expect(validateCheckout(values)).toEqual({
    email: 'Enter a valid email format, such as shopper@example.test.',
    city: 'Enter a fictitious city.',
  });
  expect(values).toEqual(enteredValues);
});
