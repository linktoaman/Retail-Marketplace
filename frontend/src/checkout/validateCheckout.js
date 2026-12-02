const requiredMessages = {
  name: 'Enter a fictitious name.',
  email: 'Enter a fictitious email address.',
  street: 'Enter a fictitious street address.',
  city: 'Enter a fictitious city.',
  country: 'Enter a country.',
};

const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function validateCheckout(values) {
  const errors = {};

  Object.entries(requiredMessages).forEach(([field, message]) => {
    const value = values[field];
    const trimmed = typeof value === 'string' ? value.trim() : '';

    if (!trimmed) {
      errors[field] = message;
    } else if (field === 'email' && !emailPattern.test(trimmed)) {
      errors.email = 'Enter a valid email format, such as shopper@example.test.';
    }
  });

  return errors;
}
